// The host's step «Spørsmålene skal være:» (screens/categories.js): two cards, picking is chosen from the start, a tap on the other one sends the choice and back again.
import assert from 'node:assert/strict';

/** The step is on the screen. (`bodyText()` and `clickButton(name)` are the test's own.) «Kategorier vi velger» is chosen from the start; this taps «Helt tilfeldige» and leaves it chosen (the other tests play with drawn questions). */
export async function checkCategoryModeStep(page, bodyText, clickButton) {
  const chosen = () => page.$eval('.mc-card.is-chosen .mc-title', (e) => e.textContent.trim()).catch(() => null);
  assert.match(await bodyText(), /Spørsmålene skal være:/);
  const cards = await page.$$eval('.mc-card', (els) => els.map((el) => el.innerText.replace(/\s+/g, ' ').trim()));
  assert.equal(cards.length, 2, 'two cards');
  assert.match(cards[0], /Kategorier vi velger.*Hver av oss velger tre av ti kategorier\./);
  assert.match(cards[1], /Helt tilfeldige.*over 300 spørsmål/);
  assert.equal(await chosen(), 'Kategorier vi velger', 'picking is chosen from the start, and is the first card');
  await clickButton('Helt tilfeldige');
  await page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Helt tilfeldige', { timeout: 5000 });
  await clickButton('Kategorier vi velger');
  await page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Kategorier vi velger', { timeout: 5000 });
  await clickButton('Helt tilfeldige');
  await page.waitForFunction(() => document.querySelector('.mc-card.is-chosen .mc-title')?.textContent.trim() === 'Helt tilfeldige', { timeout: 5000 });
}
