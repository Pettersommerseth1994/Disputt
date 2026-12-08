// The free rounds are counted on the host's phone over every game, and the count starts over 72 hours after the first of them (pay/free.js).
import assert from 'node:assert/strict';
import test from 'node:test';

const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
const HOUR = 3600_000;
const NOW = Date.UTC(2026, 11, 10, 12);
const on = { enabled: true, freeRounds: 3 };

/** A fresh copy of free.js, with a phone memory that holds `stored` (or nothing, or nothing that works). */
async function start({ stored, broken = false } = {}) {
  const memory = new Map(stored ? [['disputt:free', JSON.stringify(stored)]] : []);
  define(
    'localStorage',
    broken
      ? { getItem: () => { throw new Error('no memory'); }, setItem: () => { throw new Error('no memory'); } }
      : { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) },
  );
  return { mod: await import(`../public/js/pay/free.js?${Math.random()}`), memory };
}

test('three rounds started in a row use up the free rounds, in any number of games', async () => {
  const { mod } = await start();
  assert.equal(mod.freeUsedUp({ payments: on, pass: null, now: NOW }), false);
  for (let i = 0; i < 2; i++) mod.noteRoundStarted({ payments: on, pass: null, now: NOW + i * HOUR });
  assert.equal(mod.freeUsed(NOW + 2 * HOUR), 2);
  assert.equal(mod.freeUsedUp({ payments: on, pass: null, now: NOW + 2 * HOUR }), false);
  mod.noteRoundStarted({ payments: on, pass: null, now: NOW + 2 * HOUR });
  assert.equal(mod.freeUsedUp({ payments: on, pass: null, now: NOW + 3 * HOUR }), true, 'a new game on this phone meets the packages before its first round');
});

test('the count is kept on the phone, and starts over 72 hours after the first free round', async () => {
  const first = await start();
  first.mod.noteRoundStarted({ payments: on, pass: null, now: NOW });
  const saved = JSON.parse(first.memory.get('disputt:free'));
  assert.deepEqual(saved, { n: 1, since: NOW });
  const later = await start({ stored: { n: 3, since: NOW } });
  assert.equal(later.mod.freeUsedUp({ payments: on, pass: null, now: NOW + 71 * HOUR }), true);
  assert.equal(later.mod.freeUsedUp({ payments: on, pass: null, now: NOW + 72 * HOUR }), false, 'exactly 72 hours on: free again');
  later.mod.noteRoundStarted({ payments: on, pass: null, now: NOW + 80 * HOUR });
  assert.deepEqual(JSON.parse(later.memory.get('disputt:free')), { n: 1, since: NOW + 80 * HOUR }, 'the first round after the window starts a new count');
});

test('nothing is counted, and nothing is stopped, while payments are off or a pass is running', async () => {
  const { mod, memory } = await start({ stored: { n: 9, since: NOW } });
  assert.equal(mod.freeUsedUp({ payments: { enabled: false, freeRounds: 3 }, pass: null, now: NOW }), false);
  const pass = { plan: 'evening', paidAt: NOW, issuedAt: NOW, expiresAt: NOW + 12 * HOUR };
  assert.equal(mod.freeUsedUp({ payments: on, pass, now: NOW + HOUR }), false);
  mod.noteRoundStarted({ payments: on, pass, now: NOW + HOUR });
  mod.noteRoundStarted({ payments: { enabled: false, freeRounds: 3 }, pass: null, now: NOW + HOUR });
  assert.deepEqual(JSON.parse(memory.get('disputt:free')), { n: 9, since: NOW }, 'the count did not move');
  assert.equal(mod.freeUsedUp({ payments: on, pass, now: NOW + 13 * HOUR }), true, 'when the pass has run out the count still stands');
});

test('a phone that keeps nothing still counts for this visit, and a clock that went backwards starts fresh', async () => {
  const { mod } = await start({ broken: true });
  for (let i = 0; i < 3; i++) mod.noteRoundStarted({ payments: on, pass: null, now: NOW });
  assert.equal(mod.freeUsedUp({ payments: on, pass: null, now: NOW }), true);
  const odd = await start({ stored: { n: 3, since: NOW + 30 * 24 * HOUR } });
  assert.equal(odd.mod.freeUsed(NOW), 0, 'a count from the far future is not trusted');
  const junk = await start({ stored: { n: 'x', since: 'y' } });
  assert.equal(junk.mod.freeUsed(NOW), 0);
});

test('the number of free rounds follows the shop setting', async () => {
  const { mod } = await start({ stored: { n: 2, since: NOW } });
  assert.equal(mod.freeUsedUp({ payments: { enabled: true, freeRounds: 2 }, pass: null, now: NOW }), true);
  assert.equal(mod.freeUsedUp({ payments: { enabled: true, freeRounds: 4 }, pass: null, now: NOW }), false);
});
