// Connects rooms to WebSockets: message routing, identity (resume/claim), broadcasting and cleanup.

import { GameError, PHASE, Room } from './game.js';
import { defaultRandom, makeRoomCode, normalizeCode } from './util.js';

const MAX_ROOMS = 500;
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
const ABANDONED_TTL_MS = 30 * 60 * 1000;
const EMPTY_LOBBY_TTL_MS = 5 * 60 * 1000; // a lobby nobody is in and nobody has joined is not worth keeping
const MAX_ROOMS_PER_SOCKET = 3;

const send = (ws, msg) => {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
};

export class Hub {
  constructor({ rand = defaultRandom, now = Date.now, timings = {}, questions } = {}) {
    this.rand = rand;
    this.clock = now;
    this.timings = timings;
    this.questions = questions;
    this.rooms = new Map(); // code -> { room, sockets: Map<playerId, ws> }
    this.onChange = null; // optional hook: called with the room entry after every broadcast (the P2P host persists from it)
  }

  // ---------------------------------------------------------------- transport entry points

  /** Called for every parsed JSON message. `conn` is per-socket mutable state: { ws, code, playerId }. */
  handle(conn, msg) {
    try {
      if (!msg || typeof msg.t !== 'string') return;
      switch (msg.t) {
        case 'ping':
          return send(conn.ws, { t: 'pong', c: msg.c, s: this.clock() });
        case 'create':
          return this.create(conn, msg);
        case 'join':
          return this.join(conn, msg);
        case 'resume':
          return this.resume(conn, msg);
        case 'claim':
          return this.claim(conn, msg);
        default:
          return this.game(conn, msg);
      }
    } catch (err) {
      if (err instanceof GameError) {
        // A tap on a screen that is already out of date (double tap, slow network): not the player's fault.
        // Say nothing, just bring their screen up to date.
        if (err.code === 'bad_phase' && this.resync(conn)) return;
        send(conn.ws, { t: 'error', code: err.code, message: err.message, ...err.extra });
      } else {
        console.error('[hub] unexpected error', err);
        send(conn.ws, { t: 'error', code: 'server', message: 'Noe gikk galt på serveren.' });
      }
    }
  }

  close(conn) {
    const entry = this.rooms.get(conn.code);
    if (!entry || !conn.playerId) return;
    if (entry.sockets.get(conn.playerId) === conn.ws) {
      entry.sockets.delete(conn.playerId);
      entry.room.disconnect(conn.playerId);
      this.broadcast(entry);
    }
  }

  /** Drives time-based phases; call ~10x/second. */
  tick() {
    const now = this.clock();
    for (const entry of this.rooms.values()) {
      try {
        if (entry.room.tick(now)) this.afterChange(entry);
      } catch (err) {
        console.error(`[hub] tick failed for room ${entry.room.code}`, err);
      }
    }
  }

  /** Sends one player their current view (used when their screen is stale). */
  resync(conn) {
    const entry = this.rooms.get(conn.code);
    if (!entry || !conn.playerId || !entry.room.players.has(conn.playerId)) return false;
    send(conn.ws, { t: 'state', view: entry.room.viewFor(conn.playerId) });
    return true;
  }

  /** Drops finished or abandoned rooms. */
  sweep() {
    const now = this.clock();
    for (const [code, entry] of this.rooms) {
      const age = now - entry.room.lastActivity;
      const sparseLobby = entry.room.phase === PHASE.LOBBY && entry.room.readyPlayers().length < 2;
      // (a game on one phone has nobody else to come back to it, and a phone that is locked for a long stop drops its connection: it keeps as long as any room does)
      const abandonedFor = sparseLobby ? EMPTY_LOBBY_TTL_MS : entry.room.mode === 'car' ? ROOM_TTL_MS : ABANDONED_TTL_MS;
      if (age > ROOM_TTL_MS || (entry.room.empty && age > abandonedFor)) {
        for (const ws of entry.sockets.values()) {
          send(ws, { t: 'closed', reason: 'expired' });
          ws.close(1000, 'expired');
        }
        this.rooms.delete(code);
      }
    }
  }

  // ---------------------------------------------------------------- identity

  /** `msg.mode` is the way to play: 'car' (one phone), or anything else for the cabin (a phone each, as it always was). `msg.lang` is the language of the game ('no', 'da' or 'sv'). */
  create(conn, msg = {}) {
    this.openRoom(conn, null, msg.mode, msg.lang);
  }

  /** Like `create`, but the caller chooses the code (the peer-to-peer host reserves it with the signalling server first). */
  createWithCode(conn, code, mode, lang) {
    if (!/^[A-Z]{4}$/.test(code) || this.rooms.has(code)) throw new GameError('busy', 'Den koden er opptatt.');
    this.openRoom(conn, code, mode, lang);
  }

  openRoom(conn, wantedCode, mode, lang) {
    if ((conn.created ?? 0) >= MAX_ROOMS_PER_SOCKET) {
      throw new GameError('busy', 'Du har startet for mange spill på rad. Last inn siden på nytt.');
    }
    if (this.rooms.size >= MAX_ROOMS) throw new GameError('busy', 'Serveren er full akkurat nå. Prøv igjen om litt.');
    this.leaveCurrent(conn);
    conn.created = (conn.created ?? 0) + 1;
    const code = wantedCode ?? makeRoomCode(this.rand, (c) => this.rooms.has(c));
    const room = new Room({ code, rand: this.rand, now: this.clock, timings: this.timings, questions: this.questions, mode, lang });
    const entry = { room, sockets: new Map() };
    this.rooms.set(code, entry);
    const player = room.addPlayer({ asHost: true });
    this.attach(entry, conn, player);
  }

  /** Tells everybody the game is over and forgets every room (used when a peer-to-peer host leaves). */
  closeAll(reason = 'expired') {
    for (const entry of this.rooms.values()) {
      for (const ws of entry.sockets.values()) {
        send(ws, { t: 'closed', reason });
        ws.close(1000, reason);
      }
    }
    this.rooms.clear();
  }

  /** The room as plain JSON (see Room#toJSON), or null if there is no such room. */
  exportRoom(code) {
    return this.rooms.get(code)?.room.toJSON() ?? null;
  }

  /** Brings a saved room back; players reconnect with `resume`. Returns the room code. */
  importRoom(snapshot) {
    const room = Room.fromJSON(snapshot, { rand: this.rand, now: this.clock, timings: this.timings, questions: this.questions });
    this.rooms.set(room.code, { room, sockets: new Map() });
    return room.code;
  }

  join(conn, msg) {
    const entry = this.find(msg.code);
    // A second "join" on a connection that already sits in this room (a double tap, a retry) is the same seat again,
    // not a new placeholder.
    const mine = conn.code === entry.room.code && conn.playerId ? entry.room.players.get(conn.playerId) : null;
    if (mine) return this.attach(entry, conn, mine);
    this.leaveCurrent(conn);
    const player = entry.room.addPlayer();
    this.attach(entry, conn, player);
  }

  resume(conn, msg) {
    const entry = this.find(msg.code);
    const player = entry.room.authenticate(msg.playerId, msg.token);
    this.attach(entry, conn, player);
  }

  claim(conn, msg) {
    const entry = this.find(msg.code);
    const player = entry.room.claimSeat(msg.playerId);
    this.attach(entry, conn, player);
    // Claiming a seat needs no secret (the phone that lost its browser data has none), so it must at least be visible:
    // everybody else is told, which is what keeps a friend from quietly peeking at somebody's role.
    for (const [pid, ws] of entry.sockets) {
      if (pid !== player.id) send(ws, { t: 'notice', text: `Plassen til ${player.name} ble tatt over av en ny telefon.` });
    }
  }

  find(rawCode) {
    const entry = this.rooms.get(normalizeCode(rawCode));
    if (!entry) throw new GameError('room_not_found', 'Fant ikke dette spillet. Sjekk koden og prøv igjen.');
    return entry;
  }

  attach(entry, conn, player) {
    const { room, sockets } = entry;
    // A connection speaks for one player at a time. Without this, a connection that takes over a second seat (resume or
    // claim) would keep the first one "connected" for good.
    if (conn.playerId && (conn.code !== room.code || conn.playerId !== player.id)) this.detach(conn);
    const previous = sockets.get(player.id);
    if (previous && previous !== conn.ws) {
      send(previous, { t: 'closed', reason: 'replaced' });
      previous.close(4000, 'replaced');
    }
    sockets.set(player.id, conn.ws);
    conn.code = room.code;
    conn.playerId = player.id;
    room.connect(player.id);
    send(conn.ws, { t: 'welcome', code: room.code, playerId: player.id, token: player.token, view: room.viewFor(player.id) });
    this.broadcast(entry, { except: player.id });
  }

  /** Lets go of the player this connection speaks for (they show as disconnected), without touching the room itself. */
  detach(conn) {
    if (conn.code) this.close(conn);
    conn.code = null;
    conn.playerId = null;
  }

  /** A connection that creates/joins a different room first lets go of the one it had. */
  leaveCurrent(conn) {
    const oldCode = conn.code;
    this.detach(conn);
    // A lobby that has just lost its only visitor is dropped at once instead of lingering for half an hour.
    const old = oldCode && this.rooms.get(oldCode);
    if (old && old.room.empty && old.room.phase === PHASE.LOBBY && old.room.readyPlayers().length < 2) this.rooms.delete(oldCode);
  }

  // ---------------------------------------------------------------- game messages

  game(conn, msg) {
    const entry = this.rooms.get(conn.code);
    if (!entry || !conn.playerId) throw new GameError('no_session', 'Du er ikke med i noe spill.');
    const { room } = entry;
    const pid = conn.playerId;
    switch (msg.t) {
      case 'profile':
        room.setProfile(pid, { name: msg.name, avatar: msg.avatar, points: msg.points }, msg.id ?? pid); // (`id`: in the car the host sets the profile of a player on the host's phone)
        this.welcomeNewcomer(entry, room, pid);
        break;
      case 'player.add':
        room.addLocalPlayer(pid, { name: msg.name, avatar: msg.avatar, points: msg.points });
        break;
      case 'seen':
        room.roleSeen(pid, msg.id);
        break;
      case 'begin':
        room.startQuestion(pid);
        break;
      case 'target':
        room.setTarget(pid, msg.value);
        break;
      case 'categoryMode':
        room.setCategoryMode(pid, msg.value);
        break;
      case 'picks':
        room.setPicks(pid, msg.value);
        break;
      case 'start':
        room.start(pid);
        break;
      case 'select':
        room.select(pid, msg.index ?? null);
        break;
      case 'lock':
        room.lock(pid, msg.index);
        break;
      case 'continue':
        room.continueRound(pid);
        break;
      case 'next':
        room.nextRound(pid);
        break;
      case 'skip':
        room.skipRound(pid);
        break;
      case 'end':
        room.endGame(pid);
        break;
      case 'again':
        room.playAgain(pid);
        break;
      case 'kick':
        room.kick(pid, msg.id);
        break;
      case 'leave':
        room.leave(pid);
        break;
      default:
        throw new GameError('bad_message', 'Ukjent melding.');
    }
    this.afterChange(entry);
  }

  /** Somebody has come into a game that was already going: everybody is told, with the points they come in with. */
  welcomeNewcomer(entry, room, pid) {
    const p = room.players.get(pid);
    if (!p?.joinedMidGame) return;
    delete p.joinedMidGame;
    const text = `${p.name} ble med i spillet${p.score > 0 ? ` med ${p.score} poeng` : ''}. ${p.name} spiller fra neste runde.`;
    for (const [id, ws] of entry.sockets) if (id !== pid) send(ws, { t: 'notice', text });
  }

  // ---------------------------------------------------------------- broadcasting

  afterChange(entry) {
    for (const { id, reason } of entry.room.drainRemoved()) {
      const ws = entry.sockets.get(id);
      if (ws) {
        send(ws, { t: 'removed', reason });
        entry.sockets.delete(id);
      }
    }
    this.broadcast(entry);
    // a game on one phone whose phone has left it (the host, in the lobby) has nobody to go on with: it is not kept for hours
    if (entry.room.mode === 'car' && entry.room.hostId === null) this.rooms.delete(entry.room.code);
  }

  broadcast(entry, { except } = {}) {
    for (const [pid, ws] of entry.sockets) {
      if (pid === except) continue;
      send(ws, { t: 'state', view: entry.room.viewFor(pid) });
    }
    this.onChange?.(entry);
  }

  get stats() {
    let players = 0;
    for (const { room } of this.rooms.values()) players += room.players.size;
    return { rooms: this.rooms.size, players };
  }
}
