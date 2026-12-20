// UI end-to-end for a game where the players pick the categories (screens/categories.js), with three phones, and for the card «Skjermen må ikke låse seg» that an iPhone shows
// in the lobby (screens/autolock.js). Checks that
//   - the host keeps «Kategorier vi velger» (chosen from the start) in the step after «how long», then picks three categories too (only three can be on at once)
//   - a guest who joins is asked for three categories before the lobby; the host's lobby says who has not picked yet and what the host picked
//   - every question that comes up belongs to a category somebody picked
//   - somebody who comes in after the start picks three too, before the wait for the next round
//   - the iPhone card shows only on an iPhone, opens the steps, and «Jeg har gjort det» hides it for good
//     node tools/qa/pick.mjs [--shots=dir]
// Needs Google Chrome (CHROME_PATH to override). Exits non-zero on the first thing that does not behave.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { categoryName, categoryOf } from '../../shared/categories.mjs';
import { QUESTIONS } from '../../shared/questions.js';
import { startP2PSite } from './sites.mjs';
import { quiet } from './quiet.mjs';
import { passReady } from './ready.mjs';
import { setTarget } from './length.mjs';

const SHOTS = process.argv.find((a) => a.startsWith('--shots='))?.slice('--shots='.length);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

const site = await startP2PSite();
const base = site.base;
log(`peer-to-peer build at ${base}`);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const problems = [];

async function newPhone(name, { ua } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await quiet(page);
  if (ua) await page.setUserAgent(ua);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => ({ release: async () => {}, addEventListener() {} }) } });
  });
  page.on('pageerror', (e) => {
    problems.push(`[${name}] page error: ${e.message}`);
    console.error(`[${name}] PAGE ERROR:`, e.message);
  });
  return { name, ctx, page };
}
const bodyText = (p) => p.page.evaluate(() => document.body.innerText);
const waitText = (p, re, timeout = 12000) =>
  p.page.waitForFunction((src, flags) => new RegExp(src, flags).test(document.body.innerText), { timeout }, re.source, re.flags).catch(async () => {
    throw new Error(`[${p.name}] timed out waiting for ${re}. Screen says:\n${(await bodyText(p)).slice(0, 600)}`);
  });
const clickButton = async (p, label, timeout = 10000) => {
  await p.page
    .waitForFunction((l) => [...document.querySelectorAll('button')].some((b) => b.innerText.trim().includes(l) && !b.disabled), { timeout }, label)
    .catch(async () => {
      throw new Error(`[${p.name}] no enabled button "${label}". Screen says:\n${(await bodyText(p)).slice(0, 600)}`);
    });
  await p.page.evaluate((l) => [...document.querySelectorAll('button')].find((b) => b.innerText.trim().includes(l) && !b.disabled).click(), label);
};
const shot = async (p, name) => {
  if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/${name}.png` });
};
async function register(p, name, button = 'Klar!') {
  await p.page.waitForSelector('#name', { timeout: 10000 });
  await p.page.type('#name', name);
  await p.page.evaluate(() => document.querySelector('.picker__item:not([disabled])').click());
  await clickButton(p, button);
}
/** The screen «Velg tre kategorier»: tries a fourth (it must not count), takes three, and is done. */
async function pickThree(p, ids) {
  await waitText(p, /Velg tre kategorier/);
  assert.equal(await p.page.$eval('.dock .btn', (b) => b.disabled), true, 'Ferdig waits for three');
  const names = ids.map((id) => categoryName(id, 'no'));
  for (const n of names) await clickButton(p, n);
  await waitText(p, /3 av 3 valgt/);
  const other = categoryName(['geo', 'hist', 'vit', 'mat', 'allmenn', 'musikk'].find((c) => !ids.includes(c)), 'no');
  await p.page.evaluate((l) => [...document.querySelectorAll('.cat-chip')].find((b) => b.innerText.trim() === l).click(), other);
  await waitText(p, /3 av 3 valgt/); // (a fourth is not taken)
  assert.equal(await p.page.$$eval('.cat-chip.is-on', (els) => els.length), 3, 'three are on, never four');
  await shot(p, `picker-${p.name}`);
  await clickButton(p, 'Ferdig');
}

try {
  const host = await newPhone('Petter');
  const mari = await newPhone('Mari');
  const ola = await newPhone('Ola', { ua: IPHONE });
  await host.page.goto(`${base}/`);
  await waitText(host, /Diskuter,?\s+manipuler\s+og\s+vinn/);
  await clickButton(host, 'Opprett spill');
  await clickButton(host, 'På hver sin telefon');
  await clickButton(host, 'Neste');
  await passReady(host.page);
  await register(host, 'Petter', 'Neste');
  await waitText(host, /Steg 4 av 6/);
  await setTarget(host.page, 50);
  await clickButton(host, 'Neste');
  await waitText(host, /Steg 5 av 6/);
  await host.page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Kategorier vi velger', { timeout: 5000 }); // (chosen from the start)
  await shot(host, 'step-categories');
  await clickButton(host, 'Neste');
  // the host picks too, before the invitation
  await pickThree(host, ['sport', 'film', 'tv']);
  await waitText(host, /Steg 6 av 6/);
  await waitText(host, /Dere velger kategoriene.*Sport, Film, TV og serier/);
  assert.doesNotMatch(await bodyText(host), /Skjermen må ikke låse seg/, 'a phone that is not an iPhone has no card about the auto-lock');
  const code = await host.page.$eval('.lobby__code', (el) => el.textContent.trim());
  log(`game ${code}: the host picked sport, film and tv`);

  // Mari joins, and is asked for her categories before the lobby; the host sees that she has not picked yet
  await mari.page.goto(`${base}/?j=${code}`);
  await register(mari, 'Mari');
  await waitText(mari, /Velg tre kategorier/);
  await waitText(host, /Venter på kategoriene til Mari/);
  await pickThree(mari, ['sport', 'geo', 'mat']);
  await waitText(mari, /Du er med/);
  await waitText(mari, /Dere velger kategoriene.*Sport, Geografi, Mat og drikke/);
  await waitText(host, /Spillere\s+2\/10/);
  assert.doesNotMatch(await bodyText(host), /Venter på kategoriene/, 'nobody is waited for any more');

  // Ola, on an iPhone: the same, and the card about the auto-lock
  await ola.page.goto(`${base}/?j=${code}`);
  await register(ola, 'Ola');
  await pickThree(ola, ['sport', 'film', 'mat']);
  await waitText(ola, /Du er med/);
  await waitText(ola, /Skjermen må ikke låse seg/);
  assert.doesNotMatch(await bodyText(ola), /Åpne Innstillinger/, 'the steps are shut until they are asked for');
  await clickButton(ola, 'Vis hvordan');
  await waitText(ola, /Velg Skjerm og lysstyrke, så Autolås\.[\s\S]*Velg Aldri\.[\s\S]*Lavstrømmodus/);
  await shot(ola, 'lobby-iphone');
  await clickButton(ola, 'Jeg har gjort det');
  await ola.page.waitForFunction(() => !/Skjermen må ikke låse seg/.test(document.body.innerText), { timeout: 3000 });
  await ola.page.reload();
  await waitText(ola, /Du er med/, 20000);
  await sleep(400);
  assert.doesNotMatch(await bodyText(ola), /Skjermen må ikke låse seg/, 'once it is done it does not come back');
  // changing: «Endre mine kategorier» opens the picker with the three that were picked, and «Tilbake» leaves it
  await clickButton(ola, 'Endre mine kategorier');
  await waitText(ola, /3 av 3 valgt/);
  await clickButton(ola, 'Tilbake');
  await waitText(ola, /Du er med/);
  await waitText(host, /Spillere\s+3\/10/);
  log('three phones are in, everybody has picked');

  // the questions that come up all belong to a category somebody picked
  const picked = new Set(['sport', 'film', 'tv', 'geo', 'mat']);
  await clickButton(host, 'Start Disputt');
  const all = [host, mari, ola];
  const seen = [];
  for (let round = 1; round <= 3; round++) {
    await Promise.all(all.map((p) => waitText(p, /din rolle/i, 15000)));
    await Promise.all(all.map((p) => p.page.waitForFunction(() => document.querySelector('.question__text') || /har spørsmålet/i.test(document.body.innerText), { timeout: 15000 })));
    const askerIndex = (await Promise.all(all.map(async (p) => (await p.page.$('.question__text')) !== null))).indexOf(true);
    assert.ok(askerIndex >= 0, `round ${round}: somebody has the question`);
    const asker = all[askerIndex];
    const text = await asker.page.$eval('.question__text', (el) => el.textContent.trim());
    const q = QUESTIONS.find((x) => x.text === text);
    assert.ok(q, `known question: ${text}`);
    seen.push(categoryOf(q));
    assert.ok(picked.has(categoryOf(q)), `round ${round}: «${text}» is ${categoryOf(q)}, which nobody picked`);
    await asker.page.evaluate((i) => document.querySelectorAll('.option')[i].click(), q.correct);
    await sleep(200);
    await clickButton(asker, 'Lås svaret');
    await Promise.all(all.map((p) => waitText(p, /avslører seg/i, 12000)));
    await clickButton(host, 'Det er sagt');
    await Promise.all(all.map((p) => waitText(p, /Poengene/, 12000)));
    if (round < 3) await clickButton(host, 'Neste runde');
  }
  log(`the questions came from: ${seen.map((c) => categoryName(c, 'no')).join(', ')}`);

  // a newcomer after the start: a profile, then the three categories, then the wait for the next round
  const kari = await newPhone('Kari');
  await kari.page.goto(`${base}/?j=${code}`);
  await register(kari, 'Kari', 'Hopp inn');
  await waitText(kari, /Velg tre kategorier/);
  await pickThree(kari, ['hist', 'vit', 'musikk']);
  await waitText(kari, /spiller fra neste runde|Neste runde|Poengene|Venter/i, 15000);
  picked.add('hist').add('vit').add('musikk');
  log('a newcomer after the start picked three, and waits for the next round');
  assert.deepEqual(problems, [], 'no page errors');
  log('\nPICK END-TO-END: OK');
} catch (err) {
  console.error('\nPICK END-TO-END FAILED:', err.message);
  if (err.name !== 'AssertionError') console.error(String(err.stack).split('\n').slice(1, 7).join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  await Promise.race([site.stop(), sleep(4000)]);
  process.exit(process.exitCode ?? 0);
}
