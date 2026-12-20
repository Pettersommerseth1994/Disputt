// Who chooses the questions: the host's step «Hvem velger spørsmålene?» (two cards: the game draws them from every category, or everybody picks three), the screen where
// a player picks their three, and the line in the lobby that says what was picked. (A file of its own with a style sheet of its own, css/categories.css, that it loads itself:
// pages are cached for ten minutes, and a module that imports something an older cached copy of another module does not have would not load.)

import { html, useState } from '../vendor/htm-preact.js';
import { t, tx, getLang } from '../i18n/lang.js';
import { useStylesheet } from '../css-loader.js';
import { actions } from '../net.js';
import { asset } from '../paths.js';
import { setStore } from '../store.js';
import { Button } from '../ui.js';
import { cx } from '../util.js';
import { categoryName } from '../../shared/categories.mjs';
import { SetupHeader, Steps } from './setup.js';

export const CHOICES = [
  { id: 'pick', title: tx('Dere velger kategorier'), text: tx('Alle velger tre av ti kategorier, og Disputt trekker spørsmålene derfra.'), hint: tx('Alle velger tre. Flere som velger samme, gir flere spørsmål derfra'), blob: 'blob-5', art: 'star', tone: 'each' },
  { id: 'random', title: tx('Tilfeldig'), text: tx('Spørsmål fra alle ti kategoriene.'), hint: tx('Disputt trekker blant over 300 spørsmål'), blob: 'blob-1', art: 'sparkle', tone: 'one' },
];

/** The host's step after «how long»: random or picked categories. A tap sends the choice to the game; «Neste» goes on to the invitation. */
export function CategoryModeStep({ view }) {
  const ready = useStylesheet(asset('css/mode-cards.css'));
  const cat = useStylesheet(asset('css/categories.css'));
  if (!ready || !cat) return null;
  const chosen = view.categories?.mode ?? 'random';
  return html`<main class="screen setup mc-root">
    <${SetupHeader} />
    <${Steps} current=${5} total=${6} onBack=${() => setStore({ step: 2 })} />
    <h1 class="setup__title rise-in">${t('Hvem velger spørsmålene?')}</h1>
    <div class="mc-stack" role="radiogroup" aria-label=${t('Hvem velger spørsmålene?')}>
      ${CHOICES.map(
        (c) => html`<button type="button" role="radio" class=${cx('mc-card', `mc-card--${c.tone}`, chosen === c.id && 'is-chosen', chosen !== c.id && 'is-other')} key=${c.id} aria-checked=${chosen === c.id} onClick=${() => actions.categoryMode(c.id)}>
          <span class=${cx('mc-pic', `mc-pic--${c.tone}`)} aria-hidden="true">
            <img class="mc-pic__blob" src=${asset(`assets/art/${c.blob}.svg`)} alt="" decoding="async" />
            <img class="cat-art" src=${asset(`assets/art/${c.art}.svg`)} alt="" decoding="async" />
          </span>
          <span class="mc-body">
            <span class="mc-title display">${t(c.title)}</span>
            <span class="mc-text cat-text">${t(c.text)}</span>
            <span class="cat-hint">${t(c.hint)}</span>
          </span>
          <span class="mc-check mc-corner" aria-hidden="true"></span>
        </button>`,
      )}
    </div>
    <div class="dock">
      <${Button} block onClick=${() => setStore({ step: 4 })}>${t('Neste')}</${Button}>
    </div>
  </main>`;
}

/** Pick your categories: exactly three. Shown to everybody who has not picked (the host too, after the invitation step; somebody who comes in later), and when «Endre» is tapped in the lobby. */
export function CategoryPicker({ view }) {
  const cat = useStylesheet(asset('css/categories.css'));
  const need = view.categories?.picks ?? 3;
  const [chosen, setChosen] = useState(() => view.you.picks ?? []);
  const [busy, setBusy] = useState(false);
  if (!cat) return null;
  const again = (view.you.picks ?? []).length > 0; // (changing: there is a way back)
  const lang = getLang();
  const toggle = (id) => setChosen((now) => (now.includes(id) ? now.filter((c) => c !== id) : now.length < need ? [...now, id] : now));
  const done = () => {
    if (chosen.length !== need || busy) return;
    setBusy(true);
    setTimeout(() => setBusy(false), 2500); // (a rejection does not change the view: never stay locked)
    actions.picks(chosen);
    setStore({ picking: false });
  };
  return html`<main class="screen setup cat-root">
    <${SetupHeader} />
    <header class="stack stack--tight">
      ${again && html`<div><${Button} variant="text" onClick=${() => setStore({ picking: false })}>${t('‹ Tilbake')}</${Button}></div>`}
      <h1 class="setup__title rise-in">${t('Velg tre kategorier')}</h1>
      <p class="lead muted">${t('Spørsmålene kommer fra det dere velger. Velger flere den samme, kommer den oftere.')}</p>
    </header>
    <div class="cat-grid" role="group" aria-label=${t('Velg tre kategorier')}>
      ${view.categories.list.map((id) => {
        const on = chosen.includes(id);
        return html`<button type="button" class=${cx('cat-chip', on && 'is-on', !on && chosen.length >= need && 'is-off')} key=${id} aria-pressed=${on} onClick=${() => toggle(id)}>
          <span class="cat-chip__box" aria-hidden="true"></span>
          <span class="cat-chip__name">${categoryName(id, lang)}</span>
        </button>`;
      })}
    </div>
    <p class="small center cat-count" role="status">${t('{n} av {max} valgt', { n: chosen.length, max: need })}</p>
    <div class="dock">
      <${Button} block variant="lime" onClick=${done} disabled=${chosen.length !== need || busy}>${t('Ferdig')}</${Button}>
    </div>
  </main>`;
}

/** The lobby: «Dere velger kategoriene», what you picked, a way to change it, and who has not picked yet. Nothing when the questions are drawn. */
export function CategoryNote({ view }) {
  if (view.categories?.mode !== 'pick') return null;
  const lang = getLang();
  const mine = (view.you.picks ?? []).map((c) => categoryName(c, lang)).join(', ');
  const waiting = view.players.filter((p) => p.picked === false).map((p) => p.name);
  return html`<div class="cat-note stack stack--tight center">
    <p class="small"><strong>${t('Dere velger kategoriene')}</strong>${mine ? html` · ${mine}` : ''}</p>
    ${mine && html`<div class="row row--center"><${Button} variant="text" onClick=${() => setStore({ picking: true })}>${t('Endre mine kategorier')}</${Button}></div>`}
    ${waiting.length > 0 && html`<p class="small muted">${t('Venter på kategoriene til {names}', { names: waiting.join(', ') })}</p>`}
  </div>`;
}
