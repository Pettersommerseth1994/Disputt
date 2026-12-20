// The host's step «Hvem velger spørsmålene?» (screens/categories.js): two cards, random is chosen from the start, a tap on the other one sends the choice and back again.
import assert from 'node:assert/strict';

/** The step is on the screen. (`bodyText()` and `clickButton(name)` are the test's own.) Leaves «Tilfeldig» chosen. */
export async function checkCategoryModeStep(page, bodyText, clickButton) {
  const chosen = () => page.$eval('.mc-card.is-chosen .mc-title', (e) => e.textContent.trim()).catch(() => null);
  assert.match(await bodyText(), /Hvem velger spørsmålene\?/);
  const cards = await page.$$eval('.mc-card', (els) => els.map((el) => el.innerText.replace(/\s+/g, ' ').trim()));
  assert.equal(cards.length, 2, 'two cards');
  assert.match(cards[1], /Tilfeldig.*Spørsmål fra alle ti kategoriene\./);
  assert.match(cards[0], /Dere velger kategorier.*Alle velger tre av ti kategorier/);
  assert.equal(await chosen(), 'Tilfeldig', 'random is chosen from the start');
  await clickButton('Dere velger');
  await page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Dere velger kategorier', { timeout: 5000 });
  await clickButton('Tilfeldig');
  await page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Tilfeldig', { timeout: 5000 });
}
