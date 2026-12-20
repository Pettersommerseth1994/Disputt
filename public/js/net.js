// Talking to whoever runs the game: auto-reconnect with backoff, session resume, heartbeat and clock sync.
//
// Underneath sits a "link": one live channel with { send(text), close(), isOpen() }. There are three kinds, and the
// rest of the app neither knows nor cares which one it has:
//   - server mode:      a WebSocket to the Node server                        (config.mode === 'server')
//   - p2p, as a guest:  a WebRTC data channel to the host's phone             (config.mode === 'p2p')
//   - p2p, as the host: an in-page loopback to the engine running in this page
//   - bilturmodus (everybody on ONE phone), in p2p mode: the same loopback, with an engine that needs no network at all

import { getLang, t, tServer } from './i18n/lang.js';
import { goHome } from './paths.js';
import { loadHostSnapshot } from './p2p/snapshot.js';
import { setAwayAnnouncer } from './pay/away.js';
import { openGuestLink, resetGuest } from './p2p/guest.js';
import { config, isP2P } from './settings.js';
import { saveSession, setStore, store, toast } from './store.js';

let link = null;
let linkState = 'idle'; // idle | connecting | open
let generation = 0; // bumped for every new link, so a link we gave up on can no longer change anything
let host = null; // p2p: the host controller, only while this page runs the game
let lastMessageAt = Date.now();
let retry = 0;
let unreachable = 0; // p2p: consecutive times the host's phone could not be found
let retryTimer = null;
let pingTimer = null;
let stopped = false;
let wantedMode = null; // the way to play that the host asked for, until the game that was made for it answers
const outbox = [];

const UNREACHABLE_LIMIT = 15; // ~1 minute of backoff: long enough for a host who is reloading, short enough to give up
const AWAY_MAX_MS = 15 * 60_000; // ...unless the host said it was going away (to pay): then as long as the host asked for, within reason
/** p2p host: its own line to the signalling server went down (true: it is back). Makes «Mistet forbindelsen» come up on the host's phone too. */
const hostSignal = (up) => setStore({ hostOffline: !up });
const hostIsAway = () => store.hostAwayUntil > Date.now();

// serverNow() = Date.now() + clockOffset. Refined by ping round-trips (lowest RTT wins).
let clockOffset = 0;
let bestRtt = Infinity;
export const serverNow = () => Date.now() + clockOffset;

// the payment page can tell the guests that this host is going away for a while (pay/away.js)
setAwayAnnouncer((msg) => host?.announce?.(msg) ?? 0);

// ------------------------------------------------------------------ links

function openSocketLink(handlers) {
  const url = config.serverUrl ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  const ws = new WebSocket(url);
  ws.onopen = () => handlers.onopen();
  ws.onmessage = (e) => handlers.onmessage(e.data);
  ws.onclose = () => handlers.onclose({});
  ws.onerror = () => {};
  return {
    isOpen: () => ws.readyState === WebSocket.OPEN,
    send: (text) => ws.send(text),
    close: () => {
      try {
        ws.close();
      } catch {
        /* already gone */
      }
    },
  };
}

const handlersFor = (gen) => ({
  onopen: () => gen === generation && handleOpen(),
  onmessage: (text) => {
    if (gen !== generation) return;
    lastMessageAt = Date.now();
    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      return;
    }
    onMessage(msg);
  },
  onclose: (info = {}) => gen === generation && handleClose(info),
});

function handleOpen() {
  linkState = 'open';
  retry = 0;
  unreachable = 0;
  bestRtt = Infinity;
  setStore({ conn: 'open', everOpened: true, stuck: 0, hostAwayUntil: 0 });
  if (store.session) rawSend({ t: 'resume', ...store.session });
  // A join sent on a link that died before the welcome arrived is sent again, exactly once.
  for (let i = outbox.length - 1; i >= 0; i--) if (outbox[i].t === 'join') outbox.splice(i, 1);
  if (store.joining && !store.session) outbox.unshift({ t: 'join', code: store.joining });
  ping();
  clearInterval(pingTimer);
  pingTimer = setInterval(ping, 15000);
  while (outbox.length) rawSend(outbox.shift());
}

function handleClose(info) {
  linkState = 'idle';
  link = null;
  clearInterval(pingTimer);
  if (stopped) return;
  if (info.unavailable) {
    // p2p: nobody is hosting that room right now
    unreachable++;
    if (!store.session) return forget(t('Fant ikke dette spillet. Sjekk koden, og at verten har siden åpen.'));
    if (unreachable > UNREACHABLE_LIMIT && !hostIsAway()) return forget(t('Verten er ikke å nå lenger, så spillet er trolig avsluttet.'));
  }
  // p2p: the host was found but no line could be set up (timeout), or the introduction service did not answer (offline)
  setStore({ conn: 'closed', stuck: info.timeout || info.offline ? store.stuck + 1 : store.stuck });
  scheduleRetry();
}

function rawSend(msg) {
  try {
    link.send(JSON.stringify(msg));
    return true;
  } catch {
    return false;
  }
}

/** Throws away the current link and everything hanging off it (the p2p host's engine and peer connection). */
function teardown() {
  generation++; // whatever the old link still says is ignored from now on
  clearInterval(pingTimer);
  clearTimeout(retryTimer);
  linkState = 'idle';
  try {
    link?.close();
  } catch {
    /* already gone */
  }
  link = null;
  if (host) {
    host.stop();
    host = null;
  }
  setStore({ hostOffline: false });
  resetGuest();
  outbox.length = 0;
}

// ------------------------------------------------------------------ connecting

export function connect() {
  if (stopped) return;
  clearTimeout(retryTimer);
  if (linkState !== 'idle') return;
  if (isP2P) return void connectP2P();
  setStore({ conn: store.everOpened ? 'closed' : 'connecting' });
  linkState = 'connecting';
  try {
    link = openSocketLink(handlersFor(++generation));
  } catch {
    linkState = 'idle';
    scheduleRetry();
  }
}

/** p2p mode connects per room: there is nothing to connect to until we have a room code. */
async function connectP2P() {
  const session = store.session;
  // (the "game has started, pick your seat" screen has neither a session nor `joining`, but it does have a room to go back to)
  const code = session?.code ?? store.joining ?? store.seats?.code;
  if (!code) {
    setStore({ conn: 'open', everOpened: true }); // idle on the start screen
    return;
  }
  setStore({ conn: store.everOpened ? 'closed' : 'connecting' });
  linkState = 'connecting';
  const gen = ++generation;
  try {
    const snapshot = session ? loadHostSnapshot(session.code) : null;
    if (host?.code === code || snapshot) {
      // this page hosts the game (it was reloaded, or the browser threw the tab away): bring the room back
      if (!host) {
        const started =
          snapshot?.room?.mode === 'car'
            ? (await import('./p2p/local.js')).startLocalHost({ restore: snapshot }) // (a game on one phone: no network to set up)
            : await (await import('./p2p/host.js')).startHost({ restore: snapshot, onSignal: hostSignal });
        if (gen !== generation) return started.stop();
        host = started;
      }
      link = host.openLink(handlersFor(gen));
    } else {
      link = openGuestLink(code, handlersFor(gen), config);
    }
  } catch (err) {
    if (gen !== generation) return;
    handleClose({ offline: true, error: err });
  }
}

async function createP2PRoom(mode) {
  teardown();
  const gen = ++generation;
  linkState = 'connecting';
  setStore({ creating: true, conn: 'connecting' });
  try {
    let started;
    if (mode === 'car') {
      started = (await import('./p2p/local.js')).startLocalHost(); // everybody on this phone: nothing to reserve, nothing to connect to
    } else {
      const { startHost } = await import('./p2p/host.js');
      started = await startHost({ onSignal: hostSignal });
    }
    if (gen !== generation) return started.stop();
    host = started;
    link = host.openLink(handlersFor(gen), { create: true, mode, lang: getLang() }); // creates the room and answers with `welcome`
  } catch (err) {
    if (gen !== generation) return;
    linkState = 'idle';
    setStore({ creating: false, conn: 'open', modeStep: true }); // (back to where the way to play is chosen: another try is two taps)
    toast(
      mode === 'car'
        ? t('Kunne ikke starte spillet. Prøv igjen.') // (a game on one phone asks the network for nothing but the page's own files)
        : err?.kind === 'busy'
          ? t('Fant ingen ledig spillkode akkurat nå. Prøv igjen.')
          : t('Får ikke kontakt med tjenesten som kobler telefonene sammen. Prøv igjen. Hjelper det ikke: skru av Wi‑Fi og bruk mobildata (5G), eller bytt nettleser.'),
      mode === 'car' || err?.kind === 'busy' ? 3500 : 10000, // (the longer text with the tip needs time to be read)
    );
  }
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  const delay = Math.min(4000, 400 * 2 ** retry++);
  retryTimer = setTimeout(connect, delay);
}

/**
 * Phones drop connections when they sleep; reconnect the moment the page is visible / online again.
 * `force` (the button «Koble til igjen»): a link that is still being set up, or that does not answer at once, is thrown away together with the
 * signalling connection it hangs on, and a new one is made from nothing. (Called as an event handler too: the event has no `force`.)
 */
export function reconnectNow({ force = false } = {}) {
  if (stopped) return;
  if (force) host?.refreshSignalling?.(); // p2p host: new and returning guests need the signalling server (the button: a fresh socket)
  else host?.ensureOnline();
  const restart = (fresh) => {
    generation++; // its callbacks now ignore everything
    const dead = link;
    link = null;
    linkState = 'idle';
    try {
      dead?.close();
    } catch {
      /* already gone */
    }
    if (fresh && !host) resetGuest(); // (the button: a fresh signalling connection too, for the old one can look open and be dead)
    retry = 0;
    connect();
  };
  if (linkState === 'idle') {
    retry = 0;
    connect();
  } else if (linkState === 'connecting' && force) {
    restart(true);
  } else if (linkState === 'open' && link?.isOpen()) {
    // After a long sleep a link can look open while being dead. Ask for a pong; if none arrives, start over.
    const asked = Date.now();
    ping();
    setTimeout(() => {
      if (stopped || lastMessageAt >= asked || linkState !== 'open' || !link?.isOpen()) return;
      restart(force);
    }, force ? 1500 : 2500);
  }
}

export function send(msg) {
  if (linkState === 'open' && link?.isOpen() && rawSend(msg)) return true;
  if (msg.t !== 'ping') outbox.push(msg);
  return false;
}

function ping() {
  if (linkState === 'open' && link?.isOpen()) rawSend({ t: 'ping', c: Date.now() });
}

// ------------------------------------------------------------------ messages from the game

function onMessage(msg) {
  switch (msg.t) {
    case 'pong': {
      const rtt = Date.now() - msg.c;
      if (rtt <= bestRtt + 30) {
        bestRtt = Math.min(bestRtt, rtt);
        clockOffset = msg.s + rtt / 2 - Date.now();
      }
      break;
    }
    case 'welcome': {
      const wanted = wantedMode;
      wantedMode = null;
      // (a page whose game engine is an older copy from the browser's cache makes a game on one phone as an ordinary one that nobody can join: better to say so)
      if (wanted === 'car' && msg.view.mode !== 'car') return forget(t('Siden er ikke ferdig oppdatert. Last inn siden på nytt og prøv igjen.'));
      const session = { code: msg.code, playerId: msg.playerId, token: msg.token };
      saveSession(session);
      syncClock(msg.view.now);
      goHome();
      setStore({ session, view: msg.view, joining: null, seats: null, notice: null, creating: false, route: { page: 'home' } });
      break;
    }
    case 'state': {
      syncClock(msg.view.now);
      // A new round starts with the role reveal: nothing (rules, QR, scoreboard) may be open on top of it.
      const newRound = msg.view.phase === 'role' && store.view?.phase !== 'role';
      setStore({ view: msg.view, editing: msg.view.phase === 'lobby' ? store.editing : false, sheet: newRound ? null : store.sheet });
      break;
    }
    case 'removed': {
      saveSession(null);
      if (isP2P) teardown(); // the room is gone for us; the link to its host must not linger
      const why =
        msg.reason === 'left'
          ? null // you chose to leave: no explanation needed
          : msg.reason === 'kicked'
            ? t('Verten fjernet deg fra spillet.')
            : msg.reason === 'not_ready'
              ? t('Spillet startet før du var klar.')
              : t('Du er ikke lenger med i spillet.');
      setStore({ session: null, view: null, notice: why, route: { page: 'home' }, conn: isP2P ? 'open' : store.conn });
      break;
    }
    case 'closed':
      if (msg.reason === 'replaced') {
        stopped = true;
        setStore({ replaced: true });
      } else {
        saveSession(null);
        if (isP2P) teardown();
        setStore({ session: null, view: null, notice: t('Spillet er avsluttet.'), route: { page: 'home' }, conn: isP2P ? 'open' : store.conn });
      }
      break;
    case 'notice':
      if (typeof msg.text === 'string') toast(tServer(msg.text.slice(0, 120)), 7000);
      break;
    case 'away': {
      // p2p: the host is leaving the page for a while (to pay) and will be back: wait for them instead of giving up
      const ms = Number(msg.ms);
      if (Number.isFinite(ms) && ms > 0) setStore({ hostAwayUntil: Date.now() + Math.min(ms, AWAY_MAX_MS) });
      break;
    }
    case 'error':
      onError(msg);
      break;
    default:
  }
}

function syncClock(serverTime) {
  if (bestRtt === Infinity) clockOffset = serverTime - Date.now(); // good enough until the first ping answers
}

function onError(msg) {
  switch (msg.code) {
    case 'bad_token':
    case 'room_not_found':
      forget(store.session ? t('Fant ikke spillet ditt igjen. Start et nytt eller skann koden på nytt.') : tServer(msg.message));
      break;
    case 'full':
    case 'busy':
    case 'single_phone': // (a game that is played on one phone has no seat for anybody else)
      forget(msg.message);
      break;
    case 'started':
      setStore({ joining: null, seats: { code: store.joining ?? store.route.code, seats: msg.seats ?? [] } });
      break;
    case 'no_session':
      break;
    default:
      if (!isP2P && store.creating && !store.view) setStore({ creating: false, modeStep: true }); // a game that could not be made: back to where the way to play is chosen
      toast(tServer(msg.message) || t('Noe gikk galt.'));
  }
}

// ------------------------------------------------------------------ actions used by the screens

export const actions = {
  /** `mode` is the way to play: 'car' (everybody on one phone) or 'cabin' (a phone each, as it always was). */
  create: (mode = 'cabin') => {
    wantedMode = mode;
    if (isP2P) {
      setStore({ modeStep: false, readyStep: false, step: null }); // (a new game starts at its first step)
      return void createP2PRoom(mode);
    }
    setStore({ modeStep: false, readyStep: false, step: null, creating: true }); // (so that the start screen does not show for a moment while the server answers)
    return send({ t: 'create', mode, lang: getLang() });
  },
  join: (code) => {
    setStore({ joining: code, stuck: 0 });
    if (isP2P) {
      teardown();
      connect(); // p2p connects to this particular room
    } else {
      send({ t: 'join', code });
    }
  },
  claim: (code, playerId) => send({ t: 'claim', code, playerId }),
  profile: (name, avatar, id, points) => send({ t: 'profile', name, avatar, ...(id ? { id } : {}), ...(points ? { points } : {}) }), // (`id`: in the car, a player on the host's phone; `points`: what somebody who comes into a game that has started begins with)
  addPlayer: (name, avatar, points) => send({ t: 'player.add', name, avatar, ...(points ? { points } : {}) }), // (`points`: what somebody put in after the start begins with)
  seen: (id) => send({ t: 'seen', id }), // the car: a player has seen their role
  begin: () => send({ t: 'begin' }), // the car: everybody has, on to the question
  target: (value) => send({ t: 'target', value }),
  categoryMode: (value) => send({ t: 'categoryMode', value }), // 'random' or 'pick': who chooses the questions (the host, before the start)
  picks: (value) => send({ t: 'picks', value }), // the three categories a player picks
  start: () => send({ t: 'start' }),
  select: (index) => send({ t: 'select', index }),
  lock: (index) => send({ t: 'lock', index }),
  proceed: () => send({ t: 'continue' }),
  next: () => send({ t: 'next' }),
  skip: () => send({ t: 'skip' }),
  end: () => send({ t: 'end' }),
  again: () => send({ t: 'again' }),
  kick: (id) => send({ t: 'kick', id }),
  leave: () => {
    send({ t: 'leave' });
    forget();
  },
};

/** Forget the stored identity but stay on the current route (used when a QR link points at another room). */
export function dropSession() {
  saveSession(null);
  if (isP2P) teardown();
  setStore({ session: null, view: null });
}

/** Drop the local identity and go back to the start screen. */
export function forget(notice = null) {
  wantedMode = null;
  saveSession(null);
  if (isP2P) {
    // leaving a room means letting go of its link; a hosting page also ends the game for everybody
    teardown();
    setStore({ conn: 'open', everOpened: true });
  }
  setStore({ session: null, view: null, joining: null, seats: null, notice, route: { page: 'home' }, sheet: null, creating: false, stuck: 0 });
  goHome();
}
