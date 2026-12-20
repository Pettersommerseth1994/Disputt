// «Sett Autolås til Aldri»: on an iPhone or iPad the browser cannot be trusted to keep the screen on (the wake lock and the silent video of
// wake.js both give way to Low Power Mode, and to Chrome), and a page can neither open the phone's settings (Apple blocks every link there)
// nor change the setting. So the lobby shows the way there, step by step, once; «Jeg har gjort det» hides it for good on that phone.
// (A file of its own: pages are cached for ten minutes, and a module that imports something an older cached copy of another module does not have
// would not load.)

import { html, useState } from '../vendor/htm-preact.js';
import { t } from '../i18n/lang.js';
import { Button } from '../ui.js';
import { rememberAutolockDone, showAutolockGuide } from '../autolock.js';

/** A card in the lobby: what to do in the iPhone's settings so that the screen never locks while the game is on. */
export function AutolockGuide() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(() => !showAutolockGuide());
  if (done) return null;
  return html`<div class="card card--deep autolock" role="group" aria-label=${t('Skjermen må ikke låse seg')}>
    <div class="autolock__head">
      <div class="awake__text">
        <strong>${t('Skjermen må ikke låse seg')}</strong>
        <span class="small muted">${t('På iPhone holder ikke nettleseren skjermen på. Sett den selv, så mister ingen forbindelsen.')}</span>
      </div>
      <${Button} size="small" variant="ghost" onClick=${() => setOpen(!open)} aria-expanded=${open}>${open ? t('Skjul') : t('Vis hvordan')}</${Button}>
    </div>
    ${open &&
    html`<ol class="autolock__steps small">
        <li>${t('Åpne Innstillinger på telefonen.')}</li>
        <li>${t('Velg Skjerm og lysstyrke, så Autolås.')}</li>
        <li>${t('Velg Aldri.')}</li>
        <li>${t('Slå av Lavstrømmodus (Innstillinger, Batteri). Den slår av alt annet.')}</li>
      </ol>
      <p class="small muted">${t('Sett Autolås tilbake etter spillet, ellers tømmes batteriet.')}</p>
      <div class="row row--center">
        <${Button}
          size="small"
          variant="cream"
          onClick=${() => {
            rememberAutolockDone();
            setDone(true);
          }}
          >${t('Jeg har gjort det')}</${Button}
        >
      </div>`}
  </div>`;
}
