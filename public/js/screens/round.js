// The screens of one round: role reveal -> question/discussion -> countdown -> reveal -> points.
// The phone only counts down and keeps the score: what is revealed (the answer, the impostors) is said out loud.

import { html, useEffect, useRef, useState } from '../vendor/htm-preact.js';
import { t } from '../i18n/lang.js';
import { actions } from '../net.js';
import { serverNow } from '../net.js';
import { impostorCount, joinNames, matesOf, summaryImpostors } from '../impostors.js';
import { asset } from '../paths.js';
import { requestNextRound } from '../pay/gate.js';
import { setStore } from '../store.js';
import { Avatar, Button, GearIcon, RoleStrip, Scoreboard, Timer, TrophyIcon } from '../ui.js';
import { rich } from '../i18n/rich.js';
import { cx, letter, playerById, useRemaining, vibrate } from '../util.js';
import { CarStrip } from './carstrip.js';
import { Roll, TimeField, useEqualHold, useEqualStyles } from './equal.js';
import { CategoryReveal } from './catreveal.js';

/** The reminder of your role above the game screens. In bilturmodus the phone is everybody's, so it asks "Glemt rollen din?" instead (carstrip.js). */
const Strip = ({ view }) => (view.mode === 'car' ? html`<${CarStrip} />` : html`<${RoleStrip} you=${view.you} impostors=${impostorCount(view)} />`);

/** Round number + score shortcut, shown above the in-round screens. The host also has the gear with the host's options. */
export function GameBar({ view }) {
  const round = view.turn?.number ?? view.summary?.round ?? view.round;
  return html`<header class="gamebar row row--between">
    <span class="chip">${t('Runde {round}', { round })}</span>
    <div class="row gamebar__actions">
      <${Button} variant="ghost" size="small" onClick=${() => setStore({ sheet: 'scores' })} aria-label=${t('Se poengtavle')}><${TrophyIcon} /> ${t('Poeng')}</${Button}>
      ${view.you.isHost && html`<${Button} variant="ghost" size="small icon" onClick=${() => setStore({ sheet: 'host' })} aria-label=${t('Vertsvalg')}><${GearIcon} /></${Button}>`}
    </div>
  </header>`;
}

// ------------------------------------------------------------------ 1. role reveal (8 s)

// Nothing about the role is on the screen until a finger holds the button, and it is gone when the finger lifts. The rest of
// the time every phone shows the same thing, so a neighbour who glances at your screen learns nothing from it.

const EYES = { impostor: 'assets/art/eye-impostor.svg', loyal: 'assets/art/eye-loyal.svg' };

/**
 * The card that appears while the button is held. A loyal player has nothing to look up, so the card is only the role. The
 * impostor's has the right answer too, and with two impostors a third part, "Imposterne": who they are.
 */
function RoleCard({ you, count }) {
  const impostor = you.role === 'impostor';
  const mates = matesOf(you);
  const head = html`<div class="rolecard__head">
    <img class="rolecard__eye" src=${asset(EYES[you.role])} alt="" width="400" height="300" />
    <h1 class=${cx('rolecard__word', impostor ? 'rolecard__word--impostor' : 'rolecard__word--loyal')}>${impostor ? t('Imposter') : t('Lojal')}</h1>
  </div>`;
  // «Du er» in small type above the big word. The imposter's card is there at once; a loyal player's picture and word wait a little and roll in from the left
  // (the same for the eye and the word: the two pictures would otherwise tell the role at once; screens/equal.js)
  return html`<article class=${cx('rolecard eq-card pop-in', impostor && count > 1 && 'rolecard--duo', !impostor && 'rolecard--loyal')}>
    <div class="eq-card__top">
      <p class="eq-card__lead">${t('Du er')}</p>
      ${impostor ? head : html`<${Roll} block>${head}</${Roll}>`}
    </div>
    ${impostor &&
    html`<div class="rolecard__answer">
      <span class="rolecard__label">${t('Riktig svar')}</span>
      <p class="rolecard__pill"><span class="rolecard__dot">${you.secret.letter}</span>${you.secret.text}</p>
    </div>`}
    ${impostor &&
    count > 1 &&
    html`<div class="rolecard__answer">
      <span class="rolecard__label">${t('Imposterne')}</span>
      <p class="rolecard__pill">
        ${mates.length > 0 && html`<${Avatar} id=${mates[0].avatar} size="xs" class="rolecard__mate" label=${mates[0].name} />`}
        ${joinNames([t('Du'), ...mates.map((m) => m.name)])}
      </p>
    </div>`}
  </article>`;
}

/** First the category of the round for everybody (the first `revealMs` of the role phase), then the role screen. A phone that comes back later, or one with an older host, goes straight to the role. */
export function RoleReveal({ view }) {
  const { revealMs = 0, roleMs } = view.timings;
  const revealEnd = view.roleEndsAt - (roleMs - revealMs); // (the phase began `roleMs` before it ends)
  const [showing, setShowing] = useState(() => revealMs > 0 && !!view.turn.category && revealEnd - serverNow() > 300);
  useEffect(() => {
    if (!showing) return undefined;
    const timer = setTimeout(() => setShowing(false), Math.max(0, revealEnd - serverNow()));
    return () => clearTimeout(timer);
  }, []);
  return showing
    ? html`<${CategoryReveal} category=${view.turn.category} round=${view.round} lasts=${revealEnd - serverNow()} />`
    : html`<${RoleScreen} view=${view} />`;
}

function RoleScreen({ view }) {
  const { you } = view;
  const asker = playerById(view, view.turn.askerId);
  const total = view.timings.roleMs - (view.timings.revealMs || 0);
  const left = useRef(Math.max(0, Math.min(total, view.roleEndsAt - serverNow())));
  const styled = useEqualStyles();
  const [early, setEarly] = useState(false);
  // everybody holds the same time (4 s): a finger that lifts too soon hides the role, and the bar starts again
  const hold = useEqualHold({ onSeen: () => setEarly(false), onEarly: () => setEarly(true) });
  const { held, bind } = hold;
  const count = impostorCount(view);
  // the same short buzz for everybody: a different pattern per role would give the role away to whoever feels or hears it
  useEffect(() => vibrate(70), []);
  // fetch the picture on the card now, so that the first hold does not show a half-drawn card
  useEffect(() => {
    new Image().src = asset(EYES[you.role]);
  }, [you.role]);

  if (!styled) return null;
  return html`<main class="screen role">
    <p class="eyebrow role__eyebrow">${t('Din rolle')}</p>
    <${TimeField} hold=${hold} early=${early} />
    <div class="role__mid">
      <div class="slot" role="status">
        ${held
          ? html`<${RoleCard} you=${you} count=${count} />`
          : html`<div class="slot__closed">
              <img class="slot__eye" src=${asset('assets/art/eye-wait.svg')} alt="" width="300" height="200" />
              <p>${early ? t('For tidlig! Hold hele tiden') : t('Rollen din er skjult')}</p>
            </div>`}
      </div>
    </div>
    <div class="role__hold">
      <p class="role__hint">${t('Skjul rollen din godt!')}</p>
      <button type="button" class=${cx('btn btn--block hold-btn', held && 'is-held', hold.done && 'eq-done')} ...${bind} aria-label=${t('Hold inne for å se rollen din')}>
        ${hold.done ? t('Slipp for å skjule') : held ? t('Hold inne …') : t('Hold for å se rollen din')}
      </button>
      <p class="role__next">${asker ? rich(t('{name} får spørsmålet …'), { name: html`<strong>${asker.name}</strong>` }) : ''}</p>
    </div>
    <div class="role__bar" aria-hidden="true">
      <div class="bar bar--countdown" style=${`--dur:${total}ms;--delay:-${total - left.current}ms;--fill:var(--cream)`}><div class="bar__fill"></div></div>
    </div>
  </main>`;
}

// ------------------------------------------------------------------ 2. question (asker) and discussion (everyone else)

export function Question({ view }) {
  const { question } = view;
  const [sel, setSel] = useState(view.selected); // restored from the server after a reload, then local
  const ms = useRemaining(view.discussion.endsAt);

  const pick = (i) => {
    setSel(i);
    actions.select(i);
  };

  return html`<main class="screen question">
    <${GameBar} view=${view} />
    <${Strip} view=${view} />

    <div class="timebar">
      <${Timer} endsAt=${view.discussion.endsAt} small />
    </div>
    ${ms <= 0 && html`<p class="timeup">${t('Tiden er ute, bli enige og lås svaret!')}</p>`}

    <section class="card card--paper stack stack--tight question__card">
      <p class="eyebrow" style="color:var(--ink);opacity:.78">${t('Les høyt for de andre')}</p>
      <h2 class="question__text">${question.text}</h2>
    </section>

    <fieldset class="options" aria-label=${t('Svaralternativer')}>
      <legend class="sr-only">${t('Svaralternativer')}</legend>
      ${question.options.map(
        (text, i) => html`<label class=${cx('option', sel === i && 'is-selected')} key=${i}>
          <input type="radio" name="answer" value=${i} checked=${sel === i} onChange=${() => pick(i)} />
          <span class="option__letter">${letter(i)}</span>
          <span class="option__text">${text}</span>
          <span class="option__check" aria-hidden="true"></span>
        </label>`,
      )}
    </fieldset>

    <div class="dock dock--compact">
      <${Button} block variant="lime" disabled=${sel === null || sel === undefined} onClick=${() => actions.lock(sel)}>
        ${sel === null || sel === undefined ? t('Velg svar') : t('Lås svaret')}
      </${Button}>
    </div>
  </main>`;
}

export function Discussion({ view }) {
  const asker = playerById(view, view.turn.askerId);
  const ms = useRemaining(view.discussion.endsAt);
  return html`<main class="screen discussion">
    <${GameBar} view=${view} />
    <${Strip} view=${view} />

    <section class="center stack" style="align-items:center;margin-top:var(--s-4)">
      <${Avatar} id=${asker?.avatar} size="lg" alive offline=${asker && !asker.connected} />
      <h2>${t('{name} har spørsmålet', { name: asker?.name ?? '' })}</h2>
      <p class="muted discussion__hint">${t('Lytt når {name} leser det opp, og diskuter dere frem til riktig svar.', { name: asker?.name ?? '' })}</p>
    </section>

    <section class="timer-block center stack stack--tight">
      <p class="eyebrow">${t('Tid til å diskutere')}</p>
      <${Timer} endsAt=${view.discussion.endsAt} />
      ${ms <= 0 && html`<p class="timeup">${t('Tiden er ute, bli enige! {name} låser svaret.', { name: asker?.name ?? '' })}</p>`}
    </section>

    <p class="card card--deep center discussion__tip">${t('Diskuter, og bli enige før tiden går ut.')}</p>
  </main>`;
}

// ------------------------------------------------------------------ 3. locked: the 5-4-3-2-1

/** The same on every phone, and it says what the group locked. (A host that has not been updated does not send it: then only the asker knows.) */
export function Countdown({ view }) {
  const ms = useRemaining(view.countdown.endsAt, 10);
  const n = Math.max(1, Math.min(9, Math.ceil(ms / 1000)));
  useEffect(() => vibrate(35), [n]);
  const locked = view.countdown.chosen ?? (view.you.isAsker && view.question && view.selected != null ? { letter: letter(view.selected), text: view.question.options[view.selected] } : null);

  return html`<main class="screen countdown">
    <div class="countdown__body grow">
      <p class="eyebrow">${t('Svaret er låst')}</p>
      <div class="countdown__n" key=${n} aria-live="polite">${n}</div>
      <p class="lead">${locked && html`${rich(t('Dere låste {svar}.'), { svar: html`<strong>${locked.letter}: ${locked.text}</strong>` })}<br />`}${t('Se på hverandre!')}</p>
    </div>
  </main>`;
}

// ------------------------------------------------------------------ 4. the reveal: spoken, not shown

/**
 * Nothing is revealed on a screen. The impostors say the right answer out loud, and so out themselves, while everybody looks
 * at each other. The phones are the same for everybody (a different screen would give the impostors away); only the host, who
 * has the button on every screen that moves on, presses it when it has been said. (`asker`: the host's screen.)
 */
function RevealStage({ view, asker = false }) {
  const count = impostorCount(view);
  useEffect(() => vibrate(60), []); // (the same for everybody)
  return html`<main class="screen stage">
    <${GameBar} view=${view} />
    <${Strip} view=${view} />
    <div class="stage__body grow">
      <img class="stage__art" src=${asset('assets/art/lips.svg')} alt="" width="300" height="200" />
      <h1 class="stage__title">${count > 1 ? t('Imposterne avslører seg!') : t('Imposteren avslører seg!')}</h1>
      <p class="lead">${count > 1 ? t('Imposterne sier riktig svar sammen.') : t('Imposteren sier riktig svar høyt.')}</p>
    </div>
    ${asker
      ? html`<div class="dock"><${Button} block variant="cream" onClick=${() => actions.proceed()}>${t('Det er sagt, vis poengene')}</${Button}></div>`
      : html`<div class="foot center">
          <p class="muted" role="status">${t('Verten trykker videre når det er sagt.')}</p>
        </div>`}
  </main>`;
}

// (the two names are kept: the app opens them by these names; the host's screen is the first)
export const RevealAsker = ({ view }) => html`<${RevealStage} view=${view} asker />`;
export const WaitReveal = ({ view }) => html`<${RevealStage} view=${view} />`;

// ------------------------------------------------------------------ 5. the points

/**
 * «Visste du det?»: what backs the right answer up. Closed it shows the first lines of the text (so the group sees what it is about
 * without a tap); a tap on the card opens the rest and the source. A new round gets a new box (key), closed again.
 */
const Why = ({ answer }) => {
  const [open, setOpen] = useState(false);
  return html`<aside class=${cx('card card--paper why rise-in', open && 'why--open')} aria-label=${t('Visste du det?')} onClick=${() => setOpen(!open)}>
    <button type="button" class="why__head" aria-expanded=${open}>
      <span class="eyebrow">${t('Visste du det?')}</span>
      <svg class="why__chevron" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>
    <p class="why__text">${answer.why}</p>
    ${open && answer.source && html`<p class="why__source">${t('Kilde:')} ${answer.source}</p>`}
  </aside>`;
};

/**
 * The points, and one line on how the round went. Who the impostors were, and the answer, have been said out loud; for when
 * the group disagrees about it, "Se fasit" (fasit.js) has them.
 */
export function Summary({ view }) {
  const s = view.summary;
  const many = summaryImpostors(view).length > 1; // (an impostor may have been removed since)
  const none = Boolean(s.noImpostor) && !s.skipped; // (a round of two players may have no impostor: the points say so)
  const recap = s.skipped
    ? t('Runden ble hoppet over. Ingen fikk poeng.')
    : none
      ? t('Ingen var imposter denne runden.')
      : s.correct
        ? t('Gruppa hadde rett!')
        : many
          ? t('Imposterne lurte dere!')
          : t('Imposteren lurte dere!');

  return html`<main class="screen summary">
    <${GameBar} view=${view} />
    <header class="center stack stack--tight summary__head">
      <h1 class="rise-in">${t('Poengene')}</h1>
      <p class="lead muted">${recap}</p>
    </header>

    ${none && html`<p class="chip chip--yellow center" role="status" style="align-self:center">${s.correct ? t('Dere svarte riktig sammen!') : t('Dere svarte feil. Ingen fikk poeng.')}</p>`}
    ${s.tiebreak && html`<p class="chip chip--yellow center" role="status" style="align-self:center">${t('Uavgjort i teten, én runde til!')}</p>`}

    ${s.answer?.why && html`<${Why} key=${s.answer.why} answer=${s.answer} />`}

    <section class="card stack">
      <${Scoreboard} view=${view} gains=${s.gained} />
      ${!s.skipped && html`<div class="row row--center"><${Button} variant="text" onClick=${() => setStore({ sheet: 'fasit' })}>${t('Uenige? Se fasit')}</${Button}></div>`}
    </section>

    ${view.mode === 'car' && html`<p class="small muted center">${t('Neste runde får dere nye roller: send telefonen rundt igjen.')}</p>`}
    ${view.you.isHost
      ? html`<div class="dock">
          <${Button} block variant="lime" onClick=${() => requestNextRound(view)}>${t('Neste runde')}</${Button}>
        </div>`
      : html`<p class="foot center muted" role="status">${t('Venter på at verten starter neste runde …')}</p>`}
  </main>`;
}
