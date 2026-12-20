// Flyers and table cards (marketing): four ideas, for two places, in three languages.
//   node tools/flyers/build.mjs [--only=1|2|3|4] [--lang=no|da|sv] [--set=nr3]   (nr3: five refinements of idea 3, in markedsforing/flyers-nr3)
// Writes markedsforing/flyers/<language>/<idea>-<place>.png and .pdf, and an overview (oversikt-*.png) of each language.
//   hytte = the table card for rented cabins (A6, 105 × 148 mm), about Hytteturmodus: a phone each
//   ferje = the flyer for the tables of ferry kiosks (A5, 148 × 210 mm), about Bilturmodus: one phone for the whole car
// Everything is drawn in HTML with the app's own pictures, fonts and textures and printed by Chrome. All sizes are in `u`: 1 u = 1 mm on A6 and
// 1.41 mm on A5, so the same layout fills both.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { qrSvg } from '../../public/js/qr.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PUB = (p) => pathToFileURL(path.join(ROOT, 'public', p)).href;
let OUT = path.join(ROOT, 'markedsforing', SETDIR());
function SETDIR() {
  return process.argv.includes('--set=bord') ? 'flyers-bord' : process.argv.includes('--set=final') ? 'flyers-final' : process.argv.includes('--set=nr3e') ? 'flyers-nr3e' : process.argv.includes('--set=nr3') ? 'flyers-nr3' : 'flyers';
}
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_SHOWN = 'disputt.site';
const URL_QR = 'https://disputt.site/';

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const SET = process.argv.find((a) => a.startsWith('--set='))?.slice(6) ?? 'first'; // first = the four ideas, nr3 = the five refinements of the third
const onlyLang = process.argv.find((a) => a.startsWith('--lang='))?.slice(7);

// ------------------------------------------------------------------------------------------------ the words
const WORDS = {
  no: {
    scan: 'Skann og spill',
    foot: 'Gratis å prøve · ingen app · ingen konto',
    slogan: 'Et quizspill med uenighetsgaranti',
    cabinMode: 'Hytteturmodus · 2–10 spillere',
    carMode: 'Bilturmodus · 2–5 spillere',
    cabinHow: 'Alle spiller på sin egen telefon.',
    carHow: 'Alle spiller på én telefon som sendes rundt.',
    question: 'Spørsmål',
    cabin: {
      head1: 'Spillkveld på hytta?',
      head2: 'Garantert uenige før kvelden er over.',
      steps: ['Skann koden', 'Opprett spill og del koden', 'Én av dere er imposter'],
      q: 'Hvem på hytta vet mest?',
      opts: ['Du, selvfølgelig', 'Mamma vet best', 'Svigerfar', 'Ingen. Skann og finn ut.'],
      liar: 'Én av dere på hytta lyver.',
    },
    ferry: {
      head1: 'Venter på ferja?',
      head2: 'Garantert uenige før ferja legger til.',
      steps: ['Skann koden', 'Velg Bilturmodus', 'Send telefonen rundt'],
      q: 'Hvem i bilen vet mest?',
      opts: ['Sjåføren', 'Mamma vet best', 'Barna i baksetet', 'Ingen. Skann og finn ut.'],
      liar: 'Én i bilen lyver.',
    },
    table: {
      q: 'Hvem rundt bordet vet mest?',
      opts: ['Du, selvfølgelig', 'Han i svart', 'Hun med briller', 'Ingen. Skann og finn ut.'],
    },
    knowWho: 'Vet du hvem?',
    imp: {
      explain: 'Én av dere er imposter: vet svaret og prøver å lure resten.',
      collected: 'Én av dere er imposteren som vet svaret og prøver å lure resten.',
      tag: 'Imposter',
      bubble: 'Det er B. Stol på meg.',
      loyal: 'Lojal',
      loyalText: 'Finn riktig svar',
      imp: 'Imposter',
      impText: 'Vet svaret, lurer dere',
      alarm: '1 imposter blant dere',
      ask: 'Én av dem vet svaret. Hvem?',
      eye: 'Imposteren vet svaret og lurer resten.',
    },
    imposterLine: 'Bløff, diskusjon og en imposter.',
  },
  da: {
    scan: 'Scan og spil',
    foot: 'Gratis at prøve · ingen app · ingen konto',
    slogan: 'Et quizspil med uenighedsgaranti',
    cabinMode: 'Sommerhus-tilstand · 2–10 spillere',
    carMode: 'Biltur-tilstand · 2–5 spillere',
    cabinHow: 'Alle spiller på hver sin telefon.',
    carHow: 'Alle spiller på én telefon, der sendes rundt.',
    question: 'Spørgsmål',
    cabin: {
      head1: 'Spilleaften i sommerhuset?',
      head2: 'Garanteret uenige, før aftenen er omme.',
      steps: ['Scan koden', 'Opret spil og del koden', 'Én af jer er imposter'],
      q: 'Hvem i sommerhuset ved mest?',
      opts: ['Dig, selvfølgelig', 'Mor ved bedst', 'Svigerfar', 'Ingen. Scan og find ud af det.'],
      liar: 'Én af jer i sommerhuset lyver.',
    },
    ferry: {
      head1: 'Venter på færgen?',
      head2: 'Garanteret uenige, før færgen lægger til.',
      steps: ['Scan koden', 'Vælg Biltur-tilstand', 'Send telefonen rundt'],
      q: 'Hvem i bilen ved mest?',
      opts: ['Chaufføren', 'Mor ved bedst', 'Børnene på bagsædet', 'Ingen. Scan og find ud af det.'],
      liar: 'Én i bilen lyver.',
    },
    table: {
      q: 'Hvem rundt om bordet ved mest?',
      opts: ['Dig, selvfølgelig', 'Ham i sort', 'Hende med brillerne', 'Ingen. Scan og find ud af det.'],
    },
    knowWho: 'Ved du hvem?',
    imp: {
      explain: 'Én af jer er imposter: ved svaret og prøver at narre resten.',
      collected: 'Én af jer er imposteren, som ved svaret og prøver at narre resten.',
      tag: 'Imposter',
      bubble: 'Det er B. Stol på mig.',
      loyal: 'Loyal',
      loyalText: 'Find det rigtige svar',
      imp: 'Imposter',
      impText: 'Ved svaret, narrer jer',
      alarm: '1 imposter blandt jer',
      ask: 'Én af dem ved svaret. Hvem?',
      eye: 'Imposteren ved svaret og narrer resten.',
    },
    imposterLine: 'Bluf, diskussion og en imposter.',
  },
  sv: {
    scan: 'Skanna och spela',
    foot: 'Gratis att prova · ingen app · inget konto',
    slogan: 'Ett frågespel med osämjegaranti',
    cabinMode: 'Stugläge · 2–10 spelare',
    carMode: 'Bilresa-läge · 2–5 spelare',
    cabinHow: 'Alla spelar på sin egen telefon.',
    carHow: 'Alla spelar på en telefon som skickas runt.',
    question: 'Fråga',
    cabin: {
      head1: 'Spelkväll i stugan?',
      head2: 'Garanterat oeniga innan kvällen är slut.',
      steps: ['Skanna koden', 'Skapa spel och dela koden', 'En av er är impostor'],
      q: 'Vem i stugan vet mest?',
      opts: ['Du, förstås', 'Mamma vet bäst', 'Svärfar', 'Ingen. Skanna och ta reda på det.'],
      liar: 'En av er i stugan ljuger.',
    },
    ferry: {
      head1: 'Väntar på färjan?',
      head2: 'Garanterat oeniga innan färjan lägger till.',
      steps: ['Skanna koden', 'Välj Bilresa-läge', 'Skicka telefonen runt'],
      q: 'Vem i bilen vet mest?',
      opts: ['Föraren', 'Mamma vet bäst', 'Barnen i baksätet', 'Ingen. Skanna och ta reda på det.'],
      liar: 'En i bilen ljuger.',
    },
    table: {
      q: 'Vem runt bordet vet mest?',
      opts: ['Du, förstås', 'Han i svart', 'Hon med glasögon', 'Ingen. Skanna och ta reda på det.'],
    },
    knowWho: 'Vet du vem?',
    imp: {
      explain: 'En av er är impostor: vet svaret och försöker lura de andra.',
      collected: 'En av er är impostorn som vet svaret och försöker lura de andra.',
      tag: 'Impostor',
      bubble: 'Det är B. Lita på mig.',
      loyal: 'Lojal',
      loyalText: 'Hitta rätt svar',
      imp: 'Impostor',
      impText: 'Vet svaret, lurar er',
      alarm: '1 impostor bland er',
      ask: 'En av dem vet svaret. Vem?',
      eye: 'Impostorn vet svaret och lurar de andra.',
    },
    imposterLine: 'Bluff, diskussion och en impostor.',
  },
};

// ------------------------------------------------------------------------------------------------ the pieces
const qr = (cls = '') => `<div class="qr ${cls}">${qrSvg(URL_QR)}</div>`;
const logo = (cream = false) => `<img class="logo" src="${PUB(cream ? 'assets/logo/disputt-logo-cream.svg' : 'assets/logo/disputt-logo.svg')}" alt="Disputt">`;
const sticker = () => `<div class="sticker">${logo()}</div>`;
const avatar = (id, cls, style = '') => `<span class="av ${cls}" style="${style}"><img src="${PUB(`assets/avatars/${id}.svg`)}" alt=""></span>`;
const art = (name, cls, style = '') => `<img class="art ${cls}" style="${style}" src="${PUB(`assets/art/${name}.svg`)}" alt="">`;

const BASE_CSS = `
@font-face { font-family: 'D'; src: url('${PUB('assets/fonts/fraunces-italic.woff2')}') format('woff2'); font-weight: 600 900; }
@font-face { font-family: 'L'; src: url('${PUB('assets/fonts/lora.woff2')}') format('woff2'); font-weight: 400 700; }
@font-face { font-family: 'L'; src: url('${PUB('assets/fonts/lora-italic.woff2')}') format('woff2'); font-weight: 400 700; font-style: italic; }
:root { --burgundy: #6a1428; --burgundy-d: #3d0a18; --cream: #f8e6b8; --cream-dim: #dcc592; --ink: #3a2012; --yellow: #fae025; --yellow-deep: #d7b800;
  --lime: #7eba2d; --orange: #f8852c; --pink: #f48b8f; --blue-light: #88c6db; --coral: #e55666; --edge: rgb(32 12 6 / .36);
  --grain: url('${PUB('assets/textures/grain-soft.png')}'); --crayon-dark: url('${PUB('assets/textures/crayon-dark.png')}'); --crayon-light: url('${PUB('assets/textures/crayon-light.png')}');
  --crayon-light-soft: url('${PUB('assets/textures/crayon-light-soft.png')}'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: var(--page-bg, #6a1428); }
.card { position: relative; width: calc(105 * var(--u)); height: calc(148 * var(--u)); overflow: hidden; font-family: 'L', Georgia, serif; color: var(--cream); }
.card > * { position: absolute; }
.d { font-family: 'D', 'Cooper Black', Georgia, serif; font-weight: 900; line-height: .98; letter-spacing: -.005em; }
.center { left: 0; right: 0; text-align: center; }
.logo { display: block; width: 100%; height: auto; }
.sticker { padding: calc(2.4 * var(--u)) calc(4.6 * var(--u)) calc(3 * var(--u)); border-radius: 46% 54% 49% 51% / 58% 46% 54% 42%; background: var(--grain), var(--crayon-light), var(--yellow);
  box-shadow: 0 calc(1.1 * var(--u)) 0 var(--yellow-deep), 0 calc(1.1 * var(--u)) 0 calc(.25 * var(--u)) var(--edge); transform: rotate(-3deg); }
.av { display: block; border-radius: 52% 48% 55% 45% / 48% 54% 46% 52%; background: var(--grain), var(--crayon-light), var(--yellow); box-shadow: 0 calc(.7 * var(--u)) 0 var(--edge); }
.av img { position: absolute; left: 50%; top: 50%; width: 118%; height: 118%; max-width: none; transform: translate(-50%, -52%); }
.av { overflow: visible; }
.qr { background: var(--cream); border-radius: calc(3 * var(--u)); padding: calc(2.2 * var(--u)); box-shadow: 0 calc(1 * var(--u)) 0 var(--edge); }
.qr svg { display: block; width: 100%; height: auto; border-radius: calc(1 * var(--u)); }
.chip { display: inline-block; padding: calc(.9 * var(--u)) calc(3 * var(--u)); border-radius: 999px; font-weight: 700; font-size: calc(3 * var(--u)); letter-spacing: .01em; }
.url { font-family: 'D'; font-weight: 800; letter-spacing: .01em; }
.art { display: block; }
`;

// 1. «Bordkortet»: the look of the game, burgundy, with the headline big and the code on a cream card.
function idea1(c, w, place) {
  const t = place === 'hytte' ? c.cabin : c.ferry;
  const how = place === 'hytte' ? w.cabinHow : w.carHow;
  const mode = place === 'hytte' ? w.cabinMode : w.carMode;
  const picture = place === 'hytte' ? art('hytte', 'p1pic') : art('bil', 'p1pic');
  return {
    css: `
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .p1logo { left: calc(7 * var(--u)); top: calc(7 * var(--u)); width: calc(31 * var(--u)); }
    .p1mode { right: calc(6 * var(--u)); top: calc(8.5 * var(--u)); background: var(--cream); color: var(--ink); transform: rotate(2deg); }
    .p1head { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(25 * var(--u)); font-size: calc(13.2 * var(--u)); color: var(--cream); }
    .p1pic { left: calc(64 * var(--u)); top: calc(50 * var(--u)); width: calc(36 * var(--u)); transform: rotate(4deg); }
    .p1sub { left: calc(7 * var(--u)); width: calc(52 * var(--u)); top: calc(57 * var(--u)); font-size: calc(3.5 * var(--u)); line-height: 1.32; color: var(--cream); }
    .p1qr { left: calc(25 * var(--u)); top: calc(78 * var(--u)); width: calc(37 * var(--u)); transform: rotate(-2deg); }
    .p1scan { left: calc(62 * var(--u)); top: calc(84 * var(--u)); background: var(--yellow); color: var(--ink); transform: rotate(5deg); font-family: 'D'; font-weight: 900; font-size: calc(4.6 * var(--u)); display: block; width: calc(37 * var(--u)); text-align: center; white-space: nowrap; padding: calc(1.5 * var(--u)) 0; box-shadow: 0 calc(.8 * var(--u)) 0 var(--yellow-deep); }
    .p1av1 { left: calc(5 * var(--u)); top: calc(88 * var(--u)); width: calc(15 * var(--u)); height: calc(15 * var(--u)); transform: rotate(-12deg); }
    .p1av2 { right: calc(5 * var(--u)); top: calc(106 * var(--u)); width: calc(15 * var(--u)); height: calc(15 * var(--u)); transform: rotate(10deg); }
    .p1steps { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(120 * var(--u)); display: flex; gap: calc(2.6 * var(--u)); }
    .p1steps li { list-style: none; flex: 1; font-size: calc(3 * var(--u)); line-height: 1.22; color: var(--cream); }
    .p1steps b { display: grid; place-items: center; width: calc(5.4 * var(--u)); height: calc(5.4 * var(--u)); margin-bottom: calc(1 * var(--u)); border-radius: 50%; background: var(--cream); color: var(--ink); font-family: 'D'; font-size: calc(3.5 * var(--u)); }
    .p1foot { left: 0; right: 0; bottom: calc(4.5 * var(--u)); text-align: center; font-size: calc(2.7 * var(--u)); color: rgb(248 230 184 / .85); }
    .p1foot strong { color: var(--yellow); font-family: 'D'; font-size: calc(3.6 * var(--u)); }`,
    html: `
    <div class="p1logo">${sticker()}</div>
    <div class="p1mode chip">${mode}</div>
    <h1 class="p1head d" data-fit="31">${t.head1}</h1>
    ${picture}
    <p class="p1sub">${w.slogan}.<br>${how}</p>
    ${qr('p1qr')}
    <div class="p1scan chip d" data-fit="12">${w.scan}</div>
    ${avatar('lime', 'p1av1')}${avatar('mandarin', 'p1av2')}
    <ol class="p1steps">${t.steps.map((s, i) => `<li><b>${i + 1}</b>${s}</li>`).join('')}</ol>
    <p class="p1foot"><strong>${URL_SHOWN}</strong><br>${w.foot}</p>`,
    bg: '#6a1428',
  };
}

// 2. «Garantert uenige»: yellow, one sentence in big ink letters (the slogan's promise), the code on a burgundy card.
function idea2(c, w, place) {
  const t = place === 'hytte' ? c.cabin : c.ferry;
  const how = place === 'hytte' ? w.cabinHow : w.carHow;
  return {
    css: `
    .card { background: var(--grain), var(--crayon-light), var(--yellow); color: var(--ink); }
    .p2text { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(8 * var(--u)); }
    .p2head { font-size: calc(11.8 * var(--u)); color: var(--ink); }
    .p2under { width: calc(58 * var(--u)); margin: calc(1 * var(--u)) 0 calc(3 * var(--u)); opacity: .9; }
    .p2sub { width: calc(60 * var(--u)); font-size: calc(3.5 * var(--u)); line-height: 1.32; }
    .p2sub b { font-family: 'D'; font-size: calc(4 * var(--u)); }
    .p2av { right: calc(8 * var(--u)); top: calc(56 * var(--u)); width: calc(20 * var(--u)); height: calc(20 * var(--u)); transform: rotate(8deg); }
    .p2panel { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(83 * var(--u)); height: calc(46 * var(--u)); border-radius: calc(5 * var(--u)) calc(6 * var(--u)) calc(5.5 * var(--u)) calc(6.5 * var(--u)); background: var(--grain), var(--crayon-dark), var(--burgundy); box-shadow: 0 calc(1.4 * var(--u)) 0 var(--edge); transform: rotate(-1deg); }
    .p2qr { left: calc(13 * var(--u)); top: calc(86.5 * var(--u)); width: calc(39 * var(--u)); transform: rotate(-3deg); }
    .p2scan { left: calc(56 * var(--u)); top: calc(92 * var(--u)); width: calc(38 * var(--u)); color: var(--cream); font-size: calc(7.4 * var(--u)); transform: rotate(3deg); }
    .p2url { left: calc(56 * var(--u)); top: calc(115 * var(--u)); color: var(--yellow); font-size: calc(4.1 * var(--u)); transform: rotate(3deg); }
    .p2foot { left: 0; right: 0; bottom: calc(4.5 * var(--u)); text-align: center; font-size: calc(2.9 * var(--u)); font-weight: 600; }
    .p2logo { left: calc(7 * var(--u)); top: calc(133 * var(--u)); width: calc(26 * var(--u)); opacity: .0; }`,
    html: `
    <div class="p2text"><h1 class="p2head d" data-fit="38">${t.head2}</h1>
    ${art('scribble-underline', 'p2under')}
    <p class="p2sub"><b>Disputt</b>, ${w.slogan.charAt(0).toLowerCase()}${w.slogan.slice(1)}.<br>${how}</p></div>
    ${avatar('sol', 'p2av')}
    <div class="p2panel"></div>
    ${qr('p2qr')}
    <div class="p2scan d">${w.scan}</div>
    <div class="p2url url">${URL_SHOWN}</div>
    <p class="p2foot">${w.foot}</p>`,
    bg: '#fae025',
  };
}

// 3. «Spørsmålskortet»: made like a card of the game itself: the question, four answers in the game's colours, and the right one is the code.
function idea3(c, w, place) {
  const t = place === 'hytte' ? c.cabin : c.ferry;
  const colours = ['var(--lime)', 'var(--orange)', 'var(--pink)', 'var(--blue-light)'];
  return {
    css: `
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .p3top { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(7 * var(--u)); display: flex; justify-content: space-between; align-items: center; }
    .p3top .logo { width: calc(25 * var(--u)); }
    .p3top .chip { background: var(--cream); color: var(--ink); }
    .p3q { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(24 * var(--u)); font-size: calc(10.4 * var(--u)); color: var(--cream); }
    .p3opts { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(49 * var(--u)); display: grid; gap: calc(2.4 * var(--u)); }
    .p3o { display: flex; align-items: center; gap: calc(3 * var(--u)); padding: calc(2 * var(--u)) calc(3.4 * var(--u)); border-radius: calc(3.2 * var(--u)) calc(4 * var(--u)) calc(3.4 * var(--u)) calc(4.2 * var(--u)); color: var(--ink); font-weight: 700; font-size: calc(3.9 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--edge); background: var(--grain), var(--crayon-light), var(--c); }
    .p3o i { display: grid; place-items: center; flex: none; width: calc(6.4 * var(--u)); height: calc(6.4 * var(--u)); border-radius: 50%; background: var(--cream); font-family: 'D'; font-style: normal; font-weight: 900; font-size: calc(4 * var(--u)); }
    .p3o:nth-child(odd) { transform: rotate(-.6deg); } .p3o:nth-child(even) { transform: rotate(.5deg); }
    .p3o.right { outline: calc(.9 * var(--u)) solid var(--yellow); outline-offset: calc(.5 * var(--u)); }
    .p3qr { left: calc(7 * var(--u)); top: calc(105 * var(--u)); width: calc(32 * var(--u)); transform: rotate(-3deg); }
    .p3scan { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(106 * var(--u)); white-space: nowrap; font-size: calc(6.4 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .p3url { left: calc(44 * var(--u)); top: calc(132 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); }
    .p3foot { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(119 * var(--u)); font-size: calc(2.7 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .85); }
    .p3arrow { left: calc(33 * var(--u)); top: calc(92 * var(--u)); width: calc(10 * var(--u)); }`,
    html: `
    <div class="p3top">${logo(true)}<span class="chip">${w.question} 1</span></div>
    <h1 class="p3q d" data-fit="23">${t.q}</h1>
    <div class="p3opts">${t.opts.map((o, i) => `<div class="p3o${i === 3 ? ' right' : ''}" style="--c:${colours[i]}"><i>${'ABCD'[i]}</i>${o}</div>`).join('')}</div>
    ${qr('p3qr')}
    <div class="p3scan d" data-fit="12">${w.scan}</div>
    <p class="p3foot">${w.slogan}.<br>${place === 'hytte' ? w.cabinHow : w.carHow}</p>
    <div class="p3url url">${URL_SHOWN}</div>`,
    bg: '#6a1428',
  };
}

// 4. «Én lyver»: nearly black burgundy, one big eye, one sentence that makes you want to know.
function idea4(c, w, place) {
  const t = place === 'hytte' ? c.cabin : c.ferry;
  const mode = place === 'hytte' ? w.cabinMode : w.carMode;
  return {
    css: `
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy-d); }
    .p4av { left: calc(29.5 * var(--u)); top: calc(7 * var(--u)); width: calc(46 * var(--u)); height: calc(46 * var(--u)); transform: rotate(-4deg); }
    .p4text { left: calc(8 * var(--u)); right: calc(8 * var(--u)); top: calc(60 * var(--u)); text-align: center; }
    .p4head { font-size: calc(9.6 * var(--u)); color: var(--cream); }
    .p4who { margin-top: calc(2.4 * var(--u)); font-size: calc(9 * var(--u)); color: var(--yellow); transform: rotate(-2deg); }
    .p4qr { left: calc(31 * var(--u)); top: calc(97 * var(--u)); width: calc(27 * var(--u)); transform: rotate(2deg); }
    .p4scan { left: calc(60 * var(--u)); top: calc(102 * var(--u)); width: calc(35 * var(--u)); font-size: calc(5.6 * var(--u)); color: var(--cream); transform: rotate(3deg); line-height: 1.02; }
    .p4logo { left: calc(7 * var(--u)); top: calc(103 * var(--u)); width: calc(21 * var(--u)); }
    .p4sub { left: calc(9 * var(--u)); right: calc(9 * var(--u)); top: calc(128 * var(--u)); text-align: center; font-size: calc(2.9 * var(--u)); line-height: 1.34; color: rgb(248 230 184 / .88); }
    .p4sub b { color: var(--yellow); font-family: 'D'; font-size: calc(3.4 * var(--u)); }`,
    html: `
    ${avatar('blabaer', 'p4av')}
    <div class="p4text"><h1 class="p4head d" data-fit="24">${t.liar}</h1>
    <div class="p4who d">${w.knowWho}</div></div>
    ${qr('p4qr')}
    <div class="p4scan d">${w.scan}</div>
    <div class="p4logo">${sticker()}</div>
    <p class="p4sub"><b>${URL_SHOWN}</b> · ${mode}<br>${w.slogan}. ${w.foot}</p>`,
    bg: '#3d0a18',
  };
}


// ---- «nr 3» in five refinements: the question card with the yellow logo of idea 1 at the top left, «Mamma vet best» as answer B, «i baksetet».
const COLOURS = ['var(--lime)', 'var(--orange)', 'var(--pink)', 'var(--blue-light)'];
const optionsHtml = (opts, classes = []) => `<div class="v-opts">${opts.map((o, i) => `<div class="v-o${i === 3 ? ' right' : ''} ${classes[i] ?? ''}" style="--c:${COLOURS[i]}"><i>${'ABCD'[i]}</i><span>${o}</span></div>`).join('')}</div>`;
const topHtml = (w) => `<div class="v-logo">${sticker()}</div><span class="v-chip chip">${w.question} 1</span>`;
const V_CSS = `
    .v-logo { left: calc(7 * var(--u)); top: calc(7 * var(--u)); width: calc(31 * var(--u)); }
    .v-chip { right: calc(7 * var(--u)); top: calc(10 * var(--u)); background: var(--cream); color: var(--ink); transform: rotate(2deg); }
    .v-q { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(27 * var(--u)); font-size: calc(10.4 * var(--u)); color: var(--cream); }
    .v-opts { display: grid; gap: calc(2.4 * var(--u)); }
    .v-o { display: flex; align-items: center; gap: calc(3 * var(--u)); padding: calc(2 * var(--u)) calc(3.4 * var(--u)); border-radius: calc(3.2 * var(--u)) calc(4 * var(--u)) calc(3.4 * var(--u)) calc(4.2 * var(--u)); color: var(--ink); font-weight: 700; font-size: calc(3.9 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--edge); background: var(--grain), var(--crayon-light), var(--c); position: relative; }
    .v-o i { display: grid; place-items: center; flex: none; width: calc(6.4 * var(--u)); height: calc(6.4 * var(--u)); border-radius: 50%; background: var(--cream); font-family: 'D'; font-style: normal; font-weight: 900; font-size: calc(4 * var(--u)); }
    .v-o:nth-child(odd) { transform: rotate(-.6deg); } .v-o:nth-child(even) { transform: rotate(.5deg); }
    .v-o.right { outline: calc(.9 * var(--u)) solid var(--yellow); outline-offset: calc(.5 * var(--u)); }`;
const pick = (w, place) => (place.startsWith('bord') ? w.table : place === 'hytte' ? w.cabin : w.ferry);
const howOf = (w, place) => (place === 'ferje' ? w.carHow : w.cabinHow); // (round a table everybody has a phone each, as in the cabin)

// a. as it was, with the changes: the code at the bottom left, the call at its side.
function v3a(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .v-q { }
    .v-opts { position: absolute; left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(51 * var(--u)); }
    .a-qr { left: calc(7 * var(--u)); top: calc(105 * var(--u)); width: calc(32 * var(--u)); transform: rotate(-3deg); }
    .a-scan { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(106 * var(--u)); white-space: nowrap; font-size: calc(6.4 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .a-foot { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(119 * var(--u)); font-size: calc(2.7 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .85); }
    .a-url { left: calc(44 * var(--u)); top: calc(132 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>${optionsHtml(t.opts).replace('class="v-opts"', 'class="v-opts" style="position:absolute;left:calc(7*var(--u));right:calc(7*var(--u));top:calc(51*var(--u))"')}
    ${qr('a-qr')}<div class="a-scan d" data-fit="12">${w.scan}</div>
    <p class="a-foot">${w.slogan}.<br>${howOf(w, place)}</p><div class="a-url url">${URL_SHOWN}</div>`,
    bg: '#6a1428',
  };
}

// b. a hand points at the right answer, which has a ring drawn round it, and the code sits big in the middle at the bottom.
function v3b(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .b-opts { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(50 * var(--u)); }
    .b-ring { left: calc(2.5 * var(--u)); top: calc(85 * var(--u)); width: calc(100 * var(--u)); height: calc(17 * var(--u)); overflow: visible; z-index: 2; }
    .b-opts .v-o.right { outline: none; }
    .b-hand { right: calc(5 * var(--u)); top: calc(101 * var(--u)); width: calc(19 * var(--u)); height: calc(19 * var(--u)); transform: rotate(-24deg); z-index: 3; }
    .b-qr { left: calc(12 * var(--u)); top: calc(106 * var(--u)); width: calc(34 * var(--u)); transform: rotate(-2deg); }
    .b-scan { left: calc(52 * var(--u)); top: calc(114 * var(--u)); width: calc(34 * var(--u)); font-size: calc(6.6 * var(--u)); color: var(--yellow); transform: rotate(3deg); line-height: 1.02; }
    .b-url { left: calc(52 * var(--u)); top: calc(130 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); transform: rotate(3deg); }
    .b-foot { left: 0; right: 0; bottom: calc(2.4 * var(--u)); text-align: center; font-size: calc(2.6 * var(--u)); color: rgb(248 230 184 / .85); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>
    <div class="b-opts" style="position:absolute">${optionsHtml(t.opts)}</div>
    <svg class="b-ring" viewBox="0 0 200 34" preserveAspectRatio="none" fill="none" stroke="#fae025" stroke-width="2.3" stroke-linecap="round" vector-effect="non-scaling-stroke"><path d="M16 6 C60 1 150 1 186 6 C199 10 199 25 184 29 C140 34 52 34 14 29 C1 25 1 11 18 5 C34 2 60 2 92 2" vector-effect="non-scaling-stroke"/></svg>${avatar('hand', 'b-hand')}
    ${qr('b-qr')}<div class="b-scan d">${w.scan}</div><div class="b-url url">${URL_SHOWN}</div>
    <p class="b-foot">${w.slogan} · ${howOf(w, place)}</p>`,
    bg: '#6a1428',
  };
}

// c. blue like the «lojal» screen of the game: the yellow logo stands out best on it.
function v3c(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), #2261c6; }
    .v-o.right { outline-color: var(--yellow); }
    .c-opts { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(51 * var(--u)); }
    .c-panel { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(104 * var(--u)); height: calc(37 * var(--u)); border-radius: calc(5 * var(--u)) calc(6 * var(--u)) calc(5.5 * var(--u)) calc(6.5 * var(--u)); background: var(--grain), var(--crayon-dark), var(--burgundy); box-shadow: 0 calc(1.2 * var(--u)) 0 var(--edge); transform: rotate(-1deg); }
    .c-qr { left: calc(12 * var(--u)); top: calc(106 * var(--u)); width: calc(31 * var(--u)); transform: rotate(-3deg); }
    .c-scan { left: calc(48 * var(--u)); top: calc(108 * var(--u)); width: calc(46 * var(--u)); font-size: calc(6.2 * var(--u)); color: var(--yellow); transform: rotate(2deg); line-height: 1.02; }
    .c-foot { left: calc(48 * var(--u)); top: calc(121 * var(--u)); width: calc(46 * var(--u)); font-size: calc(2.6 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .88); }
    .c-url { left: calc(48 * var(--u)); top: calc(131 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>
    <div class="c-opts" style="position:absolute">${optionsHtml(t.opts)}</div>
    <div class="c-panel"></div>${qr('c-qr')}<div class="c-scan d" data-fit="14">${w.scan}</div>
    <p class="c-foot">${w.slogan}.<br>${howOf(w, place)}</p><div class="c-url url">${URL_SHOWN}</div>`,
    bg: '#2261c6',
  };
}

// d. the right answer is the code: the last option grows into a big card with the code in it.
function v3d(c, w, place) {
  const t = pick(w, place);
  const [a, b, cc, d] = t.opts;
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .d-opts { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(49 * var(--u)); }
    .d-big { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(88 * var(--u)); height: calc(46 * var(--u)); border-radius: calc(4 * var(--u)) calc(5 * var(--u)) calc(4.4 * var(--u)) calc(5.4 * var(--u)); background: var(--grain), var(--crayon-light), var(--blue-light); outline: calc(1 * var(--u)) solid var(--yellow); outline-offset: calc(.6 * var(--u)); box-shadow: 0 calc(1 * var(--u)) 0 var(--edge); color: var(--ink); transform: rotate(-.6deg); }
    .d-letter { left: calc(11 * var(--u)); top: calc(91 * var(--u)); width: calc(6.6 * var(--u)); height: calc(6.6 * var(--u)); border-radius: 50%; background: var(--cream); display: grid; place-items: center; font-family: 'D'; font-weight: 900; font-size: calc(4.2 * var(--u)); color: var(--ink); z-index: 2; }
    .d-qr { left: calc(12 * var(--u)); top: calc(98 * var(--u)); width: calc(32 * var(--u)); transform: rotate(-2deg); }
    .d-text { left: calc(48 * var(--u)); right: calc(10 * var(--u)); top: calc(99 * var(--u)); color: var(--ink); }
    .d-text .answer { font-weight: 700; font-size: calc(3.9 * var(--u)); line-height: 1.2; }
    .d-text .scan { margin-top: calc(2 * var(--u)); font-size: calc(6 * var(--u)); color: var(--burgundy); line-height: 1.02; }
    .d-text .url { margin-top: calc(2.4 * var(--u)); font-size: calc(3.6 * var(--u)); }
    .d-foot { left: 0; right: 0; bottom: calc(3.4 * var(--u)); text-align: center; font-size: calc(2.6 * var(--u)); color: rgb(248 230 184 / .85); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>
    <div class="d-opts" style="position:absolute">${optionsHtml([a, b, cc]).replace(/<\/div><\/div>$/, '</div></div>')}</div>
    <div class="d-big"></div><div class="d-letter">D</div>${qr('d-qr')}
    <div class="d-text"><div class="answer">${d}</div><div class="scan d">${w.scan}</div><div class="url">${URL_SHOWN}</div></div>
    <p class="d-foot">${w.slogan} · ${howOf(w, place)}</p>`,
    bg: '#6a1428',
  };
}

// e. the creatures of the game as the ones who answer: one beside each answer, and the one with the blue eye looks at the code.
function v3e(c, w, place) {
  const t = pick(w, place);
  const who = ['lime', 'mandarin', 'drue', 'blabaer'];
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .e-opts { left: calc(7 * var(--u)); right: calc(20 * var(--u)); top: calc(51 * var(--u)); }
    .e-av { width: calc(13 * var(--u)); height: calc(13 * var(--u)); right: calc(5 * var(--u)); }
    .e-qr { left: calc(7 * var(--u)); top: calc(105 * var(--u)); width: calc(32 * var(--u)); transform: rotate(-3deg); }
    .e-scan { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(106 * var(--u)); white-space: nowrap; font-size: calc(6.4 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .e-foot { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(119 * var(--u)); font-size: calc(2.7 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .85); }
    .e-url { left: calc(44 * var(--u)); top: calc(132 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>
    <div class="e-opts" style="position:absolute">${optionsHtml(t.opts)}</div>
    ${who.map((id, i) => avatar(id, 'e-av', `top:calc(${50.5 + i * 13.3}*var(--u));transform:rotate(${[8, -9, 7, -7][i]}deg)`)).join('')}
    ${qr('e-qr')}<div class="e-scan d" data-fit="12">${w.scan}</div>
    <p class="e-foot">${w.slogan}.<br>${howOf(w, place)}</p><div class="e-url url">${URL_SHOWN}</div>`,
    bg: '#6a1428',
  };
}

// ---- «E» with the imposter: the question card with the creatures beside the answers, and now it also says that one of them is an imposter
// who knows the answer and tries to fool the rest. Five ways of saying it, in words and in pictures.
const W_CSS = `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .w-q { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(26 * var(--u)); font-size: calc(9.8 * var(--u)); color: var(--cream); }
    .w-explain { left: calc(7 * var(--u)); right: calc(8 * var(--u)); top: calc(45 * var(--u)); font-size: calc(3.8 * var(--u)); line-height: 1.28; font-weight: 700; color: var(--yellow); }
    .w-opts { left: calc(7 * var(--u)); right: calc(20 * var(--u)); top: calc(56.5 * var(--u)); }
    .w-opts .v-o { padding: calc(1.5 * var(--u)) calc(3 * var(--u)); font-size: calc(3.7 * var(--u)); gap: calc(2.6 * var(--u)); }
    .w-opts .v-o i { width: calc(5.4 * var(--u)); height: calc(5.4 * var(--u)); font-size: calc(3.4 * var(--u)); }
    .w-opts .v-opts { gap: calc(2.2 * var(--u)); }
    .w-av { width: calc(11.5 * var(--u)); height: calc(11.5 * var(--u)); right: calc(5.5 * var(--u)); }
    .w-qr { left: calc(7 * var(--u)); top: calc(104 * var(--u)); width: calc(30 * var(--u)); transform: rotate(-3deg); }
    .w-scan { left: calc(42 * var(--u)); right: calc(6 * var(--u)); top: calc(106 * var(--u)); white-space: nowrap; font-size: calc(6.2 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .w-foot { left: calc(42 * var(--u)); right: calc(6 * var(--u)); top: calc(119 * var(--u)); font-size: calc(2.7 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .85); }
    .w-url { left: calc(42 * var(--u)); top: calc(131 * var(--u)); font-size: calc(3.8 * var(--u)); color: var(--cream); }
    .w-red { background: #c61a2b; color: var(--cream); }
    .av.redtile { background: var(--grain), var(--crayon-light), #c61a2b; }
    .av.redtile img { width: 92%; height: 92%; transform: translate(-50%, -50%); }`;
const WHO = ['lime', 'mandarin', 'drue', 'blabaer'];
const avY = (i) => 56.5 + i * 10.8 - 1.45;
const wAvatars = (impostorAt = -1, extra = '') =>
  WHO.map((id, i) => (i === impostorAt
    ? `<span class="av redtile w-av" style="top:calc(${avY(i)}*var(--u));transform:rotate(${[8, -9, 7, -7][i]}deg)"><img src="${PUB('assets/art/eye-impostor.svg')}" alt=""></span>`
    : avatar(id, 'w-av', `top:calc(${avY(i)}*var(--u));transform:rotate(${[8, -9, 7, -7][i]}deg)`))).join('') + extra;
const wTail = (w, place, extraHtml = '') => `${qr('w-qr')}<div class="w-scan d" data-fit="12">${w.scan}</div>
    <p class="w-foot">${w.slogan}.<br>${howOf(w, place)}</p><div class="w-url url">${URL_SHOWN}</div>${extraHtml}`;
const wHead = (w, t, chip = `<span class="v-chip chip">${w.question} 1</span>`) => `<div class="v-logo">${sticker()}</div>${chip}<h1 class="w-q d" data-fit="19">${t.q}</h1>`;
const wOpts = (t) => `<div class="w-opts" style="position:absolute">${optionsHtml(t.opts)}</div>`;

// f. a red creature among the others, with a red tag, and the sentence that says it.
function w1(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${W_CSS}
    .w1-tag { right: calc(19 * var(--u)); top: calc(${avY(2) + 3.2}*var(--u)); padding: calc(.8 * var(--u)) calc(2.6 * var(--u)); font-weight: 800; font-size: calc(3 * var(--u)); transform: rotate(-4deg); box-shadow: 0 calc(.6 * var(--u)) 0 var(--edge); z-index: 3; }`,
    html: `${wHead(w, t)}<p class="w-explain">${w.imp.explain}</p>${wOpts(t)}${wAvatars(2, `<span class="w1-tag chip w-red">${w.imp.tag}</span>`)}${wTail(w, place)}`,
    bg: '#6a1428',
  };
}

// g. the imposter whispers the wrong answer: a speech bubble from the creature beside B.
function w2(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${W_CSS}
            .w2-bubble { right: calc(21.5 * var(--u)); top: calc(${avY(1) + 1.4}*var(--u)); white-space: nowrap; padding: calc(1.2 * var(--u)) calc(2.2 * var(--u)); border-radius: calc(3.4 * var(--u)) calc(3.4 * var(--u)) calc(3.4 * var(--u)) calc(3.4 * var(--u)); background: var(--cream); color: var(--ink); font-family: 'D'; font-weight: 800; font-size: calc(2.8 * var(--u)); line-height: 1.1; transform: rotate(-2deg); box-shadow: 0 calc(.8 * var(--u)) 0 var(--edge); z-index: 4; }
    .w2-bubble::after { content: ''; position: absolute; right: calc(-2.4 * var(--u)); top: 50%; margin-top: calc(-1.4 * var(--u)); border-left: calc(2.8 * var(--u)) solid var(--cream); border-top: calc(1.4 * var(--u)) solid transparent; border-bottom: calc(1.4 * var(--u)) solid transparent; }
    .w2-eye { right: calc(3.5 * var(--u)); top: calc(${avY(1) + 8.2}*var(--u)); width: calc(8 * var(--u)); z-index: 3; }`,
    html: `${wHead(w, t)}<p class="w-explain">${w.imp.explain}</p>${wOpts(t)}${wAvatars(1)}
    <div class="w2-bubble">${w.imp.bubble}</div>${wTail(w, place)}`,
    bg: '#6a1428',
  };
}

// h. the two roles of the game, side by side, in the colours of the game: blue «lojal» and red «imposter».
function w3(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .w-q { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(27 * var(--u)); font-size: calc(10.4 * var(--u)); color: var(--cream); }
    .h-opts { left: calc(7 * var(--u)); right: calc(20 * var(--u)); top: calc(50.5 * var(--u)); }
    .w-av { width: calc(13 * var(--u)); height: calc(13 * var(--u)); right: calc(5 * var(--u)); }
    .h-roles { left: calc(7 * var(--u)); right: calc(7 * var(--u)); top: calc(102 * var(--u)); display: grid; grid-template-columns: 1fr 1fr; gap: calc(3 * var(--u)); }
    .h-role { display: flex; align-items: center; gap: calc(2 * var(--u)); padding: calc(2 * var(--u)) calc(2.4 * var(--u)); border-radius: calc(3 * var(--u)) calc(3.6 * var(--u)) calc(3.2 * var(--u)) calc(3.8 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--edge); color: var(--cream); background: var(--grain), var(--crayon-dark), var(--bg); }
    .h-role img { width: calc(9 * var(--u)); flex: none; }
    .h-role b { display: block; font-family: 'D'; font-size: calc(4 * var(--u)); line-height: 1; }
    .h-role span { display: block; margin-top: calc(.6 * var(--u)); font-size: calc(2.7 * var(--u)); line-height: 1.2; }
    .h-qr { left: calc(7 * var(--u)); top: calc(119 * var(--u)); width: calc(25 * var(--u)); transform: rotate(-3deg); }
    .h-scan { left: calc(37 * var(--u)); right: calc(6 * var(--u)); top: calc(121 * var(--u)); white-space: nowrap; font-size: calc(5.8 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .h-foot { left: calc(37 * var(--u)); right: calc(6 * var(--u)); top: calc(131.5 * var(--u)); font-size: calc(2.5 * var(--u)); line-height: 1.35; color: rgb(248 230 184 / .85); }
    .h-url { left: calc(37 * var(--u)); top: calc(139 * var(--u)); font-size: calc(3.4 * var(--u)); color: var(--cream); }`,
    html: `<div class="v-logo">${sticker()}</div><span class="v-chip chip">${w.question} 1</span><h1 class="w-q d" data-fit="22">${t.q}</h1>
    <div class="h-opts" style="position:absolute">${optionsHtml(t.opts)}</div>
    ${WHO.map((id, i) => avatar(id, 'w-av', `top:calc(${50.5 + i * 13.3}*var(--u));transform:rotate(${[8, -9, 7, -7][i]}deg)`)).join('')}
    <div class="h-roles"><div class="h-role" style="--bg:#2261c6"><img src="${PUB('assets/art/eye-loyal.svg')}" alt=""><div><b>${w.imp.loyal}</b><span>${w.imp.loyalText}</span></div></div>
    <div class="h-role" style="--bg:#c61a2b"><img src="${PUB('assets/art/eye-impostor.svg')}" alt=""><div><b>${w.imp.imp}</b><span>${w.imp.impText}</span></div></div></div>
    ${qr('h-qr')}<div class="h-scan d" data-fit="12">${w.scan}</div><p class="h-foot">${w.slogan}.</p><div class="h-url url">${URL_SHOWN}</div>`,
    bg: '#6a1428',
  };
}

// i. the eye of the imposter, big, watching the question.
function w4(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${W_CSS}
    .w-q { right: calc(40 * var(--u)); }
    .i-eye { right: calc(2 * var(--u)); top: calc(21 * var(--u)); width: calc(38 * var(--u)); transform: rotate(7deg); }
    .i-glint { right: calc(11 * var(--u)); top: calc(18 * var(--u)); width: calc(6 * var(--u)); }
    .w-explain { right: calc(8 * var(--u)); }`,
    html: `${wHead(w, t)}${art('eye-impostor', 'i-eye')}<p class="w-explain">${w.imp.eye}</p>${wOpts(t)}${wAvatars()}${wTail(w, place)}`,
    bg: '#6a1428',
  };
}

// j. an alarm: a red label «1 imposter among you», a ring round the creatures, and the question «who?».
function w5(c, w, place) {
  const t = pick(w, place);
  return {
    css: `${W_CSS}
    .j-ring { right: calc(2.5 * var(--u)); top: calc(53.5 * var(--u)); width: calc(18 * var(--u)); height: calc(48 * var(--u)); overflow: visible; z-index: 2; }
    .v-chip.w-red { right: calc(7 * var(--u)); top: calc(10 * var(--u)); transform: rotate(2deg); }`,
    html: `${wHead(w, t, `<span class="v-chip chip w-red">${w.imp.alarm}</span>`)}<p class="w-explain">${w.imp.ask}</p>${wOpts(t)}${wAvatars()}
    <svg class="j-ring" viewBox="0 0 36 96" preserveAspectRatio="none" fill="none" stroke="#fae025" stroke-width="3.2" stroke-linecap="round"><path d="M18 3 C32 3 35 14 34 48 C34 82 31 93 17 93 C4 93 2 80 2 48 C2 14 5 4 20 2 C26 2 29 4 30 8" vector-effect="non-scaling-stroke"/></svg>${wTail(w, place)}`,
    bg: '#6a1428',
  };
}

// k. «E» as it was, with the yellow sentence about the imposter under «Skann og spill».
function v3k(c, w, place) {
  const t = pick(w, place);
  const who = ['lime', 'mandarin', 'drue', 'blabaer'];
  return {
    css: `${V_CSS}
    .card { background: var(--grain), var(--crayon-dark), var(--burgundy); }
    .e-opts { left: calc(7 * var(--u)); right: calc(20 * var(--u)); top: calc(51 * var(--u)); }
    .e-av { width: calc(13 * var(--u)); height: calc(13 * var(--u)); right: calc(5 * var(--u)); }
    .e-qr { left: calc(7 * var(--u)); top: calc(105 * var(--u)); width: calc(32 * var(--u)); transform: rotate(-3deg); }
    .e-scan { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(105.5 * var(--u)); white-space: nowrap; font-size: calc(6.4 * var(--u)); color: var(--yellow); transform: rotate(2deg); }
    .e-text { left: calc(44 * var(--u)); right: calc(6 * var(--u)); top: calc(115.5 * var(--u)); }
    .e-imp { font-size: calc(3.4 * var(--u)); line-height: 1.24; font-weight: 700; color: var(--yellow); }
    .e-foot { margin-top: calc(1.6 * var(--u)); font-size: calc(2.6 * var(--u)); line-height: 1.3; color: rgb(248 230 184 / .88); }
    .e-url { margin-top: calc(2 * var(--u)); font-size: calc(3.5 * var(--u)); color: var(--cream); }`,
    html: `${topHtml(w)}<h1 class="v-q d" data-fit="22">${t.q}</h1>
    <div class="e-opts" style="position:absolute">${optionsHtml(t.opts)}</div>
    ${who.map((id, i) => avatar(id, 'e-av', `top:calc(${50.5 + i * 13.3}*var(--u));transform:rotate(${[8, -9, 7, -7][i]}deg)`)).join('')}
    ${qr('e-qr')}<div class="e-scan d" data-fit="12">${w.scan}</div>
    <div class="e-text"><p class="e-imp">${w.imp.collected}</p>
    <p class="e-foot">${w.slogan}. ${howOf(w, place)}</p><div class="e-url url">${URL_SHOWN}</div></div>`,
    bg: '#6a1428',
  };
}

const IDS = SET === 'final' || SET === 'bord' ? ['k'] : SET === 'nr3e' ? ['f', 'g', 'h', 'i', 'j'] : SET === 'nr3' ? ['a', 'b', 'c', 'd', 'e'] : ['1', '2', '3', '4'];
const IDEAS = { 1: ['Bordkortet', idea1], 2: ['Garantert uenige', idea2], 3: ['Spørsmålskortet', idea3], 4: ['Én lyver', idea4], a: ['Slik er den', v3a], b: ['Hånden peker', v3b], c: ['Blå', v3c], d: ['Koden er svaret', v3d], e: ['Skapningene svarer', v3e], f: ['Den røde skapningen', w1], g: ['Imposteren hvisker', w2], h: ['Rollene', w3], i: ['Øyet', w4], j: ['Alarm', w5], k: ['E med imposter', v3k] };
const SLUG = { 1: 'bordkortet', 2: 'garantert-uenige', 3: 'sporsmalskortet', 4: 'en-lyver', a: 'slik-er-den', b: 'handen-peker', c: 'bla', d: 'koden-er-svaret', e: 'skapningene-svarer', f: 'rod-skapning', g: 'hvisker', h: 'rollene', i: 'oyet', j: 'alarm', k: 'e-med-imposter' };
const PLACES = { hytte: { name: 'Utleiehytte', w: 105, h: 148, u: 1 }, ferje: { name: 'Ferjekiosk', w: 148, h: 210, u: 148 / 105 }, bord6: { name: 'Rundt bordet, A6', w: 105, h: 148, u: 1 }, bord5: { name: 'Rundt bordet, A5', w: 148, h: 210, u: 148 / 105 } };
const PLACE_KEYS = SET === 'bord' ? ['bord6', 'bord5'] : ['hytte', 'ferje'];

const BLEED = 3; // mm
const page = (idea, lang, place, bleed = false) => {
  const w = WORDS[lang];
  const spec = IDEAS[idea][1](w, w, place);
  const u = PLACES[place].u;
  return `<!doctype html><html lang="${lang === 'no' ? 'nb' : lang}"><meta charset="utf-8"><style>
    :root { --u: ${u}mm; --page-bg: ${spec.bg}; }
    @page { size: ${PLACES[place].w + (bleed ? 2 * BLEED : 0)}mm ${PLACES[place].h + (bleed ? 2 * BLEED : 0)}mm; margin: 0; }
    ${BASE_CSS}${spec.css}
    ${bleed ? `.sheet { padding: ${BLEED}mm; width: ${PLACES[place].w + 2 * BLEED}mm; height: ${PLACES[place].h + 2 * BLEED}mm; overflow: hidden; }` : ''}</style><body>${bleed ? '<div class="sheet">' : ''}<div class="card">${spec.html}</div>${bleed ? '</div>' : ''}
    <script>
    // a headline in another language may be longer: it shrinks until it fits its words and its room (data-fit = the most height it may take, in u)
    document.fonts.ready.then(() => {
      const sheet = document.querySelector('.sheet');
      if (sheet) sheet.style.background = getComputedStyle(document.querySelector('.card')).background;
      const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) * 96 / 25.4;
      for (const el of document.querySelectorAll('[data-fit]')) {
        const max = Number(el.dataset.fit) * px;
        let size = parseFloat(getComputedStyle(el).fontSize);
        while ((el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().height > max) && size > 4 * px) { size *= 0.97; el.style.fontSize = size + 'px'; }
      }
    });
    </script></body></html>`;
};

// ------------------------------------------------------------------------------------------------ rendering
const MM = 96 / 25.4; // CSS pixels per millimetre
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const tab = await browser.newPage();
const done = [];
for (const lang of ['no', 'da', 'sv']) {
  if (onlyLang && onlyLang !== lang) continue;
  fs.mkdirSync(path.join(OUT, lang), { recursive: true });
  for (const idea of IDS) {
    if (only && only !== idea) continue;
    for (const place of PLACE_KEYS) {
      const P = PLACES[place];
      const base = path.join(OUT, lang, `${idea}-${SLUG[idea]}-${place}`);
      fs.writeFileSync(`${base}.html`, page(idea, lang, place));
      await tab.setViewport({ width: Math.round(P.w * MM), height: Math.round(P.h * MM), deviceScaleFactor: 1240 / (105 * MM) }); // (A6 at 300 dpi; A5 comes out bigger)
      await tab.goto(pathToFileURL(`${base}.html`).href, { waitUntil: 'networkidle0' });
      await tab.evaluate(() => document.fonts.ready);
      await tab.screenshot({ path: `${base}.png` });
      await tab.pdf({ path: `${base}.pdf`, width: `${P.w}mm`, height: `${P.h}mm`, printBackground: true, pageRanges: '1' });
      if (SET === 'final' || SET === 'bord') {
        fs.writeFileSync(`${base}.html`, page(idea, lang, place, true));
        await tab.goto(pathToFileURL(`${base}.html`).href, { waitUntil: 'networkidle0' });
        await tab.evaluate(() => document.fonts.ready);
        await tab.pdf({ path: `${base}-trykk-3mm-beskjaering.pdf`, width: `${P.w + 2 * BLEED}mm`, height: `${P.h + 2 * BLEED}mm`, printBackground: true, pageRanges: '1' });
      }
      fs.unlinkSync(`${base}.html`);
      done.push(`${base}.png`);
    }
  }
}

// an overview of each language: the four ideas side by side, the table card above and the ferry flyer below
for (const lang of ['no', 'da', 'sv']) {
  if (onlyLang && onlyLang !== lang) continue;
  if (only) continue;
  const files = fs.readdirSync(path.join(OUT, lang)).filter((f) => f.endsWith('.png')).sort();
  const cell = (f, label) => `<figure><img src="${pathToFileURL(path.join(OUT, lang, f)).href}"><figcaption>${label}</figcaption></figure>`;
  const row = (place, name) => `<h2>${name}</h2><div class="row">${IDS.map((i) => cell(files.find((f) => f.startsWith(`${i}-`) && f.endsWith(`-${place}.png`)), `${i}. ${IDEAS[i][0]}`)).join('')}</div>`;
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:36px 40px;background:#efe6d2;font-family:Georgia,serif;color:#3a2012;width:1760px}
    h1{font-size:34px;margin:0 0 6px}h2{font-size:22px;margin:30px 0 12px}.row{display:flex;gap:24px;align-items:flex-start}figure{margin:0}img{display:block;height:${'ferje' ? 560 : 560}px;width:auto;border-radius:6px;box-shadow:0 4px 16px rgb(0 0 0/.25)}figcaption{margin-top:8px;font-size:18px;font-weight:700}
    .row.a6 img{height:520px}</style><h1>Disputt: flyers og bordkort (${lang})</h1>${SET === 'bord' ? row('bord6', 'Rundt bordet: bordkort, A6 (105 × 148 mm)').replace('class="row"', 'class="row a6"') + row('bord5', 'Rundt bordet: flyer, A5 (148 × 210 mm)') : row('hytte', 'Utleiehytte: bordkort, A6 (105 × 148 mm)').replace('class="row"', 'class="row a6"') + row('ferje', 'Ferjekiosk: flyer, A5 (148 × 210 mm)')}`;
  fs.writeFileSync(path.join(OUT, `_${lang}.html`), html);
  const sheet = await browser.newPage();
  await sheet.setViewport({ width: 1840, height: 1200 });
  await sheet.goto(pathToFileURL(path.join(OUT, `_${lang}.html`)).href, { waitUntil: 'networkidle0' });
  await sheet.screenshot({ path: path.join(OUT, `oversikt-${lang}.png`), fullPage: true });
  await sheet.close();
  fs.unlinkSync(path.join(OUT, `_${lang}.html`));
}
await browser.close();
console.log(`${done.length} designs in ${path.relative(ROOT, OUT)}`);
