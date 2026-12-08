// "Start Disputt" / "Start spillet" on the host's phone: start the game, or show the packages first when this phone has used up its free rounds (pay/free.js).
// (A file of its own: pages are cached for ten minutes ...)

import { actions } from '../net.js';
import { setStore, store } from '../store.js';
import { freeUsedUp, noteRoundStarted } from './free.js';
import { whenReady } from './payments.js';

export async function requestStart() {
  await whenReady();
  const phone = { payments: store.payments, pass: store.pass };
  if (freeUsedUp(phone)) return setStore({ paywall: true });
  noteRoundStarted(phone);
  actions.start();
}
