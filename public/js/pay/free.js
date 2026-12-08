// The free rounds are counted on the host's phone, over every game it hosts: 3 rounds (or what the shop is set to), and the count starts over 72 hours after
// the first of them. Without this, ending a game and starting a new one gave three more free rounds every time. There are no accounts, so it is the phone that
// remembers: a host who clears the site's data, uses a private window or lets somebody else host gets a fresh count, and that is how it has to be.
// (A file of its own: pages are cached for ten minutes, and a module that imports something an older cached copy of another module does not have would not load.)

import { isActive } from './pass.js';

const KEY = 'disputt:free';
export const FREE_WINDOW_MS = 72 * 3600_000;
let held = null; // (also held here, so that a private window, which keeps nothing, still counts for this visit)

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && Number.isInteger(v.n) && v.n >= 0 && Number.isFinite(v.since)) return v;
  } catch {
    /* no memory, or not ours: the copy held here is the count */
  }
  return held;
};

const write = (v) => {
  held = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private window: the count holds for this visit only */
  }
};

/** How many free rounds this phone has started in the last 72 hours (a clock that went backwards counts as a fresh start). */
export function freeUsed(now = Date.now()) {
  const v = read();
  return v && v.since <= now + 3600_000 && now - v.since < FREE_WINDOW_MS ? v.n : 0;
}

/** Has this phone used up its free rounds, so that even the first round of a new game needs the host to have paid? Never while payments are off or a pass is running. */
export const freeUsedUp = ({ payments, pass, now = Date.now() }) => Boolean(payments?.enabled) && !isActive(pass, now) && freeUsed(now) >= payments.freeRounds;

/** A round is started without a pass: it is counted. (The first one after 72 hours starts a new count.) */
export function noteRoundStarted({ payments, pass, now = Date.now() }) {
  if (!payments?.enabled || isActive(pass, now)) return;
  const v = read();
  const fresh = !v || v.since > now + 3600_000 || now - v.since >= FREE_WINDOW_MS;
  write(fresh ? { n: 1, since: now } : { n: v.n + 1, since: v.since });
}
