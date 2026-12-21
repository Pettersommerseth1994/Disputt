// The categories (shared/categories.mjs) and a game where the players pick them (shared/game.js: setCategoryMode, setPicks, drawDeck).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AVATAR_IDS } from '../shared/avatars.mjs';
import { CATEGORIES, categoryName, categoryOf } from '../shared/categories.mjs';
import { CATEGORY_MODE, GameError, PHASE, Room } from '../shared/game.js';
import { QUESTIONS } from '../shared/questions.js';
import { QUESTIONS_DA } from '../shared/questions-da.js';
import { QUESTIONS_SV } from '../shared/questions-sv.js';
import { defaultRandom } from '../shared/util.js';

const BANKS = { no: QUESTIONS, da: QUESTIONS_DA, sv: QUESTIONS_SV };

function lobby(n = 4, opts = {}) {
  const room = new Room({ code: 'TEST', rand: defaultRandom, ...opts });
  const players = [];
  for (let i = 0; i < n; i++) {
    const p = room.addPlayer({ asHost: i === 0 });
    room.setProfile(p.id, { name: i === 0 ? 'Vert' : `Spiller${i}`, avatar: AVATAR_IDS[i] });
    room.connect(p.id);
    players.push(p);
  }
  return { room, players, host: players[0] };
}
const throwsCode = (fn, code) => assert.throws(fn, (e) => e instanceof GameError && e.code === code, `expected GameError ${code}`);

describe('the categories', () => {
  it('there are ten, each with a name in every language', () => {
    assert.equal(CATEGORIES.length, 10);
    for (const c of CATEGORIES) for (const lang of ['no', 'da', 'sv']) assert.ok(categoryName(c, lang).length > 1, `${c} ${lang}`);
  });

  for (const [lang, bank] of Object.entries(BANKS)) {
    it(`every question of the ${lang} bank has a category, and every category has questions`, () => {
      const missing = bank.filter((q) => !categoryOf(q)).map((q) => q.id);
      assert.deepEqual(missing, [], 'questions without a category: add them to shared/categories.mjs');
      for (const c of CATEGORIES) assert.ok(bank.filter((q) => categoryOf(q) === c).length >= 10, `${lang}: too few questions in ${c}`);
    });
  }
});

describe('the category of the round', () => {
  it('every phone is told it before the role, and it is the question\'s own; the car too; there is a picture for each', async () => {
    for (const opts of [{}, { mode: 'car' }]) {
      const { room, host } = lobby(opts.mode ? 1 : 4, opts);
      if (opts.mode) { room.addLocalPlayer(host.id, { name: 'A', avatar: AVATAR_IDS[2] }); room.addLocalPlayer(host.id, { name: 'B', avatar: AVATAR_IDS[3] }); }
      if (!opts.mode) room.setCategoryMode(host.id, 'random');
      room.start(host.id);
      assert.equal(room.phase, PHASE.ROLE);
      const want = categoryOf(room.current.question);
      assert.ok(CATEGORIES.includes(want));
      for (const id of room.players.keys()) assert.equal(room.viewFor(id).turn.category, want);
    }
    const { existsSync } = await import('node:fs');
    for (const c of CATEGORIES) assert.ok(existsSync(new URL(`../public/assets/art/kat-${c}.svg`, import.meta.url)), `public/assets/art/kat-${c}.svg`);
  });
});

describe('who chooses the questions', () => {
  it('the players pick until the host says otherwise (the car draws), and only the host can say it, in the lobby', () => {
    const { room, host, players } = lobby(3);
    assert.equal(room.categoryMode, CATEGORY_MODE.PICK);
    assert.equal(lobby(1, { mode: 'car' }).room.categoryMode, CATEGORY_MODE.RANDOM);
    throwsCode(() => room.setCategoryMode(players[1].id, 'random'), 'not_host');
    throwsCode(() => room.setCategoryMode(host.id, 'whatever'), 'bad_value');
    room.setCategoryMode(host.id, 'random');
    assert.equal(room.viewFor(host.id).categories.mode, 'random');
    room.start(host.id);
    throwsCode(() => room.setCategoryMode(host.id, 'pick'), 'bad_phase');
  });

  it('is not offered in the car', () => {
    const { room, host } = lobby(1, { mode: 'car' });
    throwsCode(() => room.setCategoryMode(host.id, 'pick'), 'bad_mode');
    assert.equal(room.viewFor(host.id).categories, undefined);
  });

  it('a player picks three different categories, no more and no fewer', () => {
    const { room, host, players } = lobby(3);
    room.setCategoryMode(host.id, 'random');
    throwsCode(() => room.setPicks(players[1].id, ['sport', 'film', 'tv']), 'bad_phase'); // (the questions are drawn)
    room.setCategoryMode(host.id, 'pick');
    throwsCode(() => room.setPicks(players[1].id, ['sport', 'film']), 'bad_value');
    throwsCode(() => room.setPicks(players[1].id, ['sport', 'sport', 'film']), 'bad_value');
    throwsCode(() => room.setPicks(players[1].id, ['sport', 'film', 'finnes-ikke']), 'bad_value');
    room.setPicks(players[1].id, ['sport', 'film', 'tv']);
    assert.deepEqual(room.viewFor(players[1].id).you.picks, ['sport', 'film', 'tv']);
    assert.equal(room.viewFor(host.id).players.find((p) => p.id === players[1].id).picked, true);
    assert.equal(room.viewFor(host.id).players.find((p) => p.id === players[2].id).picked, false);
    room.setPicks(players[1].id, ['geo', 'film', 'tv']); // (they change their mind in the lobby)
    assert.deepEqual(room.viewFor(players[1].id).you.picks, ['geo', 'film', 'tv']);
  });

  it('after the start only somebody who has not picked can pick', () => {
    const { room, host, players } = lobby(3);
    room.setCategoryMode(host.id, 'pick');
    room.setPicks(host.id, ['sport', 'film', 'tv']);
    room.start(host.id);
    throwsCode(() => room.setPicks(host.id, ['geo', 'film', 'tv']), 'bad_phase');
    room.setPicks(players[2].id, ['geo', 'hist', 'mat']); // (nobody had picked for them yet)
    assert.deepEqual(room.players.get(players[2].id).picks, ['geo', 'hist', 'mat']);
  });

  it('with random questions nothing changes: the whole bank, shuffled', () => {
    const { room, host } = lobby(3);
    const seen = new Set();
    room.start(host.id);
    for (let i = 0; i < room.questions.length; i++) seen.add(room.nextQuestion().id);
    assert.ok(seen.size >= room.questions.length - 1); // (the first is already drawn by start)
  });

  it('only asks questions from the categories somebody picked', () => {
    const { room, host, players } = lobby(3);
    room.setCategoryMode(host.id, 'pick');
    room.setPicks(host.id, ['sport', 'film', 'tv']);
    room.setPicks(players[1].id, ['sport', 'film', 'mat']);
    room.setPicks(players[2].id, ['sport', 'tv', 'mat']);
    const allowed = new Set(['sport', 'film', 'tv', 'mat']);
    for (let i = 0; i < 60; i++) assert.ok(allowed.has(categoryOf(room.nextQuestion())), 'a question from a category nobody picked');
  });

  it('asks more from the categories that more players picked', () => {
    const { room, host, players } = lobby(4);
    room.setCategoryMode(host.id, 'pick');
    // sport: 4 picks, film: 2, mat: 1 (the rest of the picks fill up to three each)
    room.setPicks(host.id, ['sport', 'film', 'mat']);
    room.setPicks(players[1].id, ['sport', 'film', 'geo']);
    room.setPicks(players[2].id, ['sport', 'geo', 'hist']);
    room.setPicks(players[3].id, ['sport', 'hist', 'geo']);
    // (geo 3, hist 2, film 2, sport 4, mat 1) The first twelve questions of many decks: the share follows the picks.
    const counts = {};
    let total = 0;
    for (let deck = 0; deck < 400; deck++) {
      room.deck = [];
      room.asked.clear();
      for (let i = 0; i < 10; i++) {
        const c = categoryOf(room.nextQuestion());
        counts[c] = (counts[c] ?? 0) + 1;
        total++;
      }
    }
    const share = (c) => counts[c] / total;
    assert.ok(share('sport') > share('geo') && share('geo') > share('hist') && share('hist') > share('mat'), JSON.stringify(counts));
    assert.ok(Math.abs(share('sport') / share('mat') - 4) < 1.2, `sport against mat: ${share('sport') / share('mat')}`);
  });

  it('does not repeat a question until the chosen categories are used up, also when somebody new picks halfway', () => {
    const { room, host, players } = lobby(3);
    room.setCategoryMode(host.id, 'pick');
    room.setPicks(host.id, ['sport', 'film', 'tv']);
    room.setPicks(players[1].id, ['sport', 'film', 'tv']);
    const asked = [];
    for (let i = 0; i < 20; i++) asked.push(room.nextQuestion().id);
    room.setPicks(players[2].id, ['sport', 'mat', 'geo']); // (the deck is drawn again, without what has been asked)
    for (let i = 0; i < 20; i++) asked.push(room.nextQuestion().id);
    assert.equal(new Set(asked).size, asked.length);
  });

  it('draws from the whole bank when nobody has picked', () => {
    const { room, host } = lobby(3);
    room.setCategoryMode(host.id, 'pick');
    assert.equal(room.categoryWeights(), null);
    assert.ok(room.nextQuestion());
  });

  it('is kept in a saved game', () => {
    const { room, host, players } = lobby(3);
    room.setCategoryMode(host.id, 'pick');
    room.setPicks(players[1].id, ['sport', 'film', 'tv']);
    room.nextQuestion();
    const copy = Room.fromJSON(JSON.parse(JSON.stringify(room)));
    assert.equal(copy.categoryMode, 'pick');
    assert.deepEqual(copy.players.get(players[1].id).picks, ['sport', 'film', 'tv']);
    assert.deepEqual([...copy.asked], [...room.asked]);
    assert.equal(copy.phase, PHASE.LOBBY);
  });

  it('a game saved before the host could choose is random', () => {
    const { room } = lobby(3);
    const data = JSON.parse(JSON.stringify(room));
    delete data.categoryMode;
    delete data.asked;
    assert.equal(Room.fromJSON(data).categoryMode, 'random');
  });
});
