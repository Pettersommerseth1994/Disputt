// The category of the round as a screen of its own, before the role screen: a big picture that flickers past like a fruit machine, slows down and stops on the category
// the question is in, and the name pops up under it. It is the first part of the role phase (the engine's `revealMs`), so every phone shows it at the same moment and for
// the same time, and it says nothing about the answer or the roles. The pictures and the order they roll in come from catreel.js; the style sheet is css/catreveal.css
// (a file of its own, because pages are cached for ten minutes).

import { html, useEffect, useState } from '../vendor/htm-preact.js';
import { t, getLang } from '../i18n/lang.js';
import { useStylesheet } from '../css-loader.js';
import { asset } from '../paths.js';
import { cx } from '../util.js';
import { categoryName } from '../../shared/categories.mjs';
import { picture, strip, usePictures } from './catreel.js';

const ROLL_MS = 2200;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

const LEAVE_MS = 300; // css/motion.css: the screen bows out this long before it is taken away

/** `round` only decides where the roll starts. `lasts`: how long the screen has left, so that it can bow out at the end of it. */
export function CategoryReveal({ category, round = 0, lasts }) {
  const css = useStylesheet(asset('css/catreveal.css'));
  const ok = usePictures();
  const [landed, setLanded] = useState(false);
  const [leave] = useState(() => (lasts > LEAVE_MS ? Math.round(lasts - LEAVE_MS) : null)); // (taken once: the animation must not start over on a redraw)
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
  if (!css) return null;
  const name = categoryName(category, getLang());
  const rows = roll ? strip(category, round) : [category];
  return html`<main class=${cx('screen reveal', landed && 'is-landed', leave !== null && 'is-leaving')} style=${leave !== null ? `--leave:${leave}ms` : ''}>
    <p class="eyebrow reveal__eyebrow">${t('Kategorien er …')}</p>
    <div class="reveal__stage" role="status" aria-label=${`${t('Kategori')}: ${name}`}>
      <div class="reveal__blob">
        <div class="reveal__win" aria-hidden="true">
          <div class=${cx('reveal__strip', roll && ok && 'is-rolling')} style=${`--stop:${rows.length - 1}`}>
            ${rows.map((c, i) => html`<img class="reveal__pic" key=${i} src=${picture(c)} alt="" width="200" height="200" decoding="async" />`)}
          </div>
        </div>
        ${SPARKS.map((a) => html`<span class="reveal__spark" key=${a} style=${`--a:${a}deg`} aria-hidden="true">✦</span>`)}
      </div>
      <h2 class="reveal__name display" aria-hidden="true">${name}</h2>
    </div>
    <div class="reveal__foot">
      <p class="reveal__next">${t('Så får du rollen din')}</p>
    </div>
  </main>`;
}
