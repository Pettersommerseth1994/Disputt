import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autolockDone, rememberAutolockDone, showAutolockGuide } from '../public/js/autolock.js';

const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};
const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' };
const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 14)' };

test('the autolock guide is for iPhone and iPad only', () => {
  assert.equal(showAutolockGuide(IPHONE, memory()), true);
  assert.equal(showAutolockGuide({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 }, memory()), true); // an iPad that says it is a Mac
  assert.equal(showAutolockGuide(ANDROID, memory()), false);
  assert.equal(showAutolockGuide(null, memory()), false);
});

test('«Jeg har gjort det» hides the guide for good on that phone', () => {
  const storage = memory();
  assert.equal(autolockDone(storage), false);
  rememberAutolockDone(storage);
  assert.equal(autolockDone(storage), true);
  assert.equal(showAutolockGuide(IPHONE, storage), false);
});

test('a phone that will not keep anything still gets the guide', () => {
  const broken = { getItem: () => { throw new Error('no storage'); }, setItem: () => { throw new Error('no storage'); } };
  assert.equal(showAutolockGuide(IPHONE, broken), true);
  assert.doesNotThrow(() => rememberAutolockDone(broken));
});
