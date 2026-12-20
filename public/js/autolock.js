// What the «Sett Autolås til Aldri» card in the lobby (screens/autolock.js) needs to know: whom it is for, and whether it has been done.
// (No screens here, so that the tests can load it.)

import { isApple } from './wake.js';

const KEY = 'disputt:autolock';

/** Has the person said they have done it? (Kept on the phone.) */
export function autolockDone(storage = typeof localStorage === 'undefined' ? null : localStorage) {
  try {
    return storage?.getItem(KEY) === 'done';
  } catch {
    return false;
  }
}

export function rememberAutolockDone(storage = typeof localStorage === 'undefined' ? null : localStorage) {
  try {
    storage?.setItem(KEY, 'done');
  } catch {
    /* private mode: it comes back next time */
  }
}

/** Should the guide be shown? Only on an iPhone or iPad, and not when it has been done. (`nav` and `storage` are for the tests.) */
export const showAutolockGuide = (nav = typeof navigator === 'undefined' ? null : navigator, storage) => isApple(nav) && !autolockDone(storage);

