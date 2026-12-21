// The category of the round, shown before the role is: a card on the role screen where the ten categories roll past like a fruit machine and stop on the one the
// question is in (CategoryReel), and a small line of the same in the car, where the phone goes round (CategoryLine). The category is no secret: it says nothing about
// the answer or the roles, and everybody sees it at once. (A file of its own with a style sheet of its own, css/catreel.css, that it loads itself: pages are cached for ten
// minutes, and a module that imports something an older cached copy of another module does not have would not load.)

import { html, useEffect, useState } from '../vendor/htm-preact.js';
import { t, getLang } from '../i18n/lang.js';
import { useStylesheet } from '../css-loader.js';
import { asset } from '../paths.js';
import { cx } from '../util.js';
import { CATEGORIES, categoryName } from '../../shared/categories.mjs';

const ROLL_MS = 2300;
const PRELOAD_MS = 1200; // (the ten pictures are some 200 KB: a phone that is slow to get them shows the card without the roll)
export const picture = (category) => asset(`assets/art/kat-${category}.svg`);
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The order the categories roll past in: the others, twice over, and the right one last (a different start each round). */
export function strip(category, round = 0) {
  const others = CATEGORIES.filter((c) => c !== category);
  const k = ((round % others.length) + others.length) % others.length;
  const turn = [...others.slice(k), ...others.slice(0, k)];
  return [...turn, ...turn.slice().reverse(), category];
}

/** Loads the ten pictures; `ok` is true when they are all there (or false after a moment, when the roll is left out). */
export function usePictures() {
  const [ok, setOk] = useState(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => live && setOk((v) => (v === null ? false : v)), PRELOAD_MS);
    Promise.all(
      CATEGORIES.map(
        (c) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = img.onerror = resolve;
            img.src = picture(c);
          }),
      ),
    ).then(() => live && setOk((v) => (v === null ? true : v)));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  return ok;
}

const Row = ({ category, lang }) => html`<div class="reel__row"><img class="reel__pic" src=${picture(category)} alt="" width="200" height="200" decoding="async" /><span class="reel__name display">${categoryName(category, lang)}</span></div>`;

/** The roll: `round` only decides where it starts. Nothing when the question has no category. `held`: the role card is open (on a short phone it needs the room). */
export function CategoryReel({ category, round = 0, held = false }) {
  const css = useStylesheet(asset('css/catreel.css'));
  const ok = usePictures();
  const [landed, setLanded] = useState(false);
  const roll = ok === true && !reduced();
  useEffect(() => {
    if (ok === null) return undefined;
    if (!roll) {
      setLanded(true);
      return undefined;
    }
    const timer = setTimeout(() => setLanded(true), ROLL_MS);
    return () => clearTimeout(timer);
  }, [ok, roll]);
  if (!category) return null;
  const lang = getLang();
  if (!css || ok === null) return html`<div class="reel reel--wait" aria-hidden="true"></div>`;
  const rows = roll ? strip(category, round) : [category];
  return html`<div class=${cx('reel', landed && 'is-landed', held && 'reel--held')} role="status" aria-label=${`${t('Kategori')}: ${categoryName(category, lang)}`}>
    <span class="reel__lab" aria-hidden="true">${t('Kategori')}</span>
    <div class="reel__win" aria-hidden="true">
      <div class=${cx('reel__strip', roll && 'is-rolling')} style=${`--stop:${rows.length - 1}`}>
        ${rows.map((c, i) => html`<${Row} key=${i} category=${c} lang=${lang} />`)}
      </div>
    </div>
  </div>`;
}

/** The same in one line, for the screen the phone goes round from (bilturmodus): a small picture and the name. */
export function CategoryLine({ category }) {
  const css = useStylesheet(asset('css/catreel.css'));
  if (!category || !css) return null;
  return html`<span class="catline"><img class="catline__pic" src=${picture(category)} alt="" width="200" height="200" decoding="async" /><span>${t('Kategori')}: <strong>${categoryName(category, getLang())}</strong></span></span>`;
}
