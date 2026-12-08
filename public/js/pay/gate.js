// The paywall: after the free rounds the host has to have paid before the next round can start. Only the host's phone is asked;
// the others just wait at the points, as they always do between rounds.
// (A file of its own: pages are cached for ten minutes ...)

import { actions } from '../net.js';
import { setStore, store } from '../store.js';
import { needsPayment } from './pass.js';
import { freeUsedUp, noteRoundStarted } from './free.js';
import { whenReady } from './payments.js';

/** What "Neste runde" does on the host's points screen: start the round, or show the packages first. */
export async function requestNextRound(view) {
  await whenReady();
  const phone = { payments: store.payments, pass: store.pass };
  if (needsPayment({ ...phone, round: view.round }) || freeUsedUp(phone)) setStore({ paywall: true });
  else {
    noteRoundStarted(phone); // (the free rounds are counted on this phone, over every game: pay/free.js)
    actions.next();
  }
}
