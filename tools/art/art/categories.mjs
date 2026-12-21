// The ten quiz categories as pictures in the same oil-pastel hand as the rest: a light bulb, a globe, a scroll, a flask, a basketball, two notes,
// a clapperboard, a television, a palette and a slice of pizza. Each one has a small eye somewhere in it, as everything in the game does.
// They roll past on the role screen before the role is revealed (public/js/screens/categories.js), so they are small files (a few shapes each).
import { Shape } from '../lib/shape.mjs';
import { paint, render, G_OPEN } from '../lib/pastel.mjs';
import { blobPoints, lerpP } from '../lib/geom.mjs';
import { Canvas } from '../lib/svg.mjs';
import { Rng } from '../lib/rng.mjs';
import { pastelSpec, PAPER } from '../lib/recipes.mjs';

const YELLOW = { base: '#fdf435', mid: '#fae025', dark: '#f8c42a', deep: '#f8a42c', light: '#fff6c0', pale: '#fffbe6', rim: '#e0622a', rim2: '#f8a42c', rimDeep: '#c4452a' };
const ORANGE = { base: '#f8852c', mid: '#fa9a3a', dark: '#e0622a', deep: '#c43d2a', alt: '#e55666', light: '#fbb04a', pale: '#fdd27a', warm: '#fae54f', rim: '#b8321f', rim2: '#d4552a', rimDeep: '#8e2420' };
const RED = { base: '#d94a52', mid: '#e55666', dark: '#b8323f', deep: '#8e2430', alt: '#f48b8f', light: '#f07a82', pale: '#f9b0b0', warm: '#fdd27a', rim: '#7e1f2c', rim2: '#a62f38', rimDeep: '#5a1220' };
const PINK = { base: '#f48b8f', mid: '#f6a0a4', dark: '#e55666', deep: '#c4364a', alt: '#b170b4', light: '#f9c6cc', pale: '#fde4e6', warm: '#fdd27a', rim: '#a62f38', rim2: '#d04a5a', rimDeep: '#7e1f2c' };
const VIOLET = { base: '#9a5aae', mid: '#b170b4', dark: '#7b3f9e', deep: '#5a2a80', alt: '#2e7ece', light: '#c99ad0', pale: '#e8c8ec', warm: '#f48b8f', rim: '#3e1460', rim2: '#6a3592', rimDeep: '#2a0a44' };
const BLUE = { base: '#4a9ad6', mid: '#5aa8e0', dark: '#2e7ece', deep: '#2230c8', alt: '#1b838c', light: '#88c6db', pale: '#c2e2ee', rim: '#1d3f7e', rim2: '#2e5f9e', rimDeep: '#141f60' };
const CYAN = { base: '#c2e2ee', mid: '#9ad0e2', dark: '#88c6db', deep: '#53a0c0', light: '#e8f6fa', pale: '#ffffff', warm: '#fff6e3', rim: '#2e5f9e', rim2: '#4a86c4' };
const TEAL = { base: '#2a98a0', mid: '#1b838c', dark: '#136a72', deep: '#0e4f5a', alt: '#2e7ece', light: '#53a0a7', pale: '#89b3b5', rim: '#0b3f48', rim2: '#136a72', rimDeep: '#06282f' };
const LIME = { base: '#7eba2d', mid: '#8cc63a', dark: '#4f9a24', deep: '#2e7a2a', alt: '#1b838c', light: '#c4d74a', pale: '#eef3a0', warm: '#fae54f', rim: '#2b6e1e', rim2: '#3f8a22', rimDeep: '#1f5a1a' };
const CREAM = { base: '#fff0cc', mid: '#fff6e3', dark: '#f0d89a', deep: '#e8c27a', light: '#ffffff', pale: '#ffffff', rim: '#c9a050', rim2: '#e8c27a' };
const WOOD = { base: '#4a2f24', mid: '#5a3a2c', dark: '#30211e', deep: '#1c0a10', light: '#7a5444', pale: '#9a7260', rim: '#1c0a10', rim2: '#30211e' };
const STONE = { base: '#89b3b5', mid: '#9ec0c2', dark: '#53a0a7', deep: '#1b838c', light: '#c2d2d4', pale: '#e8f0f0', rim: '#1b6a72', rim2: '#3a8a92' };
const PALETTE = { base: '#e8b878', mid: '#f0c488', dark: '#c98e4e', deep: '#a8703a', light: '#fadca8', pale: '#fff0d0', warm: '#fdd27a', rim: '#8a5226', rim2: '#a8703a' };
const CRUST = { base: '#e8a040', mid: '#f0b050', dark: '#c47a2a', deep: '#a0561e', light: '#f8cc80', pale: '#fde4b0', rim: '#8a4418', rim2: '#c47a2a' };
const INK = '#30211e';

/** A polygon with rounded corners, as control points for a closed smooth curve (k: how far from each corner the curve starts). */
function roundedPoly(rng, verts, k = 0.14, wob = 1.2) {
  const n = verts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const v = verts[i], p = verts[(i + n - 1) % n], q = verts[(i + 1) % n];
    out.push(lerpP(v, p, k), lerpP(v, q, k), lerpP(v, q, 0.5));
  }
  return out.map((pt) => [pt[0] + rng.range(-wob, wob), pt[1] + rng.range(-wob, wob)]);
}
const disc = (rng, cx, cy, rx, ry = rx, n = 9, rot = 0) => blobPoints(rng, { cx, cy, rx, ry, n, rot, jitter: 0.035, harmonics: [[2, 0.03]] });

/** One painted shape. */
function shape(cv, rng, key, pts, pal, o = {}) {
  const sh = new Shape(pts, { tension: o.tension ?? 1 });
  return paint(cv, sh, rng.fork(key), pastelSpec(pal, { sc: 0.45, follow: 1, band: 99, scratch: { n: 4, dots: 2, len: [4, 8] }, ...o })).svg;
}
/** Strokes in one colour: `lines` are lists of points. */
function lines(rng, key, list, c, w, op = 0.95) {
  return G_OPEN + render(list.map((poly) => ({ poly })), { c, w, op, split: 1, prec: 1, rng: rng.fork(key) }) + '</g>';
}

/** The small eye: cream white, a coloured iris that looks off to one side, a dark pupil and a highlight. */
function eye(cv, rng, x, y, r, iris = '#2e7ece', gaze = [0.28, 0.12]) {
  const er = rng.fork(`eye${x}-${y}`);
  let s = shape(cv, er, 'w', disc(er.fork('a'), x, y, r * 1.12, r * 0.95, 8), { ...CREAM, rim: '#7e1f2c', rim2: '#a62f38' }, { sc: 0.22, scratch: false });
  const ix = x + gaze[0] * r, iy = y + gaze[1] * r;
  s += shape(cv, er, 'i', disc(er.fork('b'), ix, iy, r * 0.58, r * 0.58, 8), { base: iris, mid: iris, dark: iris, light: '#c2e2ee', pale: '#e8f6fa', rim: '#1d1652', rim2: '#1d1652' }, { sc: 0.16, scratch: false });
  s += shape(cv, er, 'p', disc(er.fork('c'), ix + gaze[0] * r * 0.2, iy, r * 0.27, r * 0.27, 6), { base: '#1d1652', mid: '#1d1652', dark: '#1d1652', light: '#3340c8', rim: '#1d1652', rim2: '#1d1652' }, { sc: 0.1, scratch: false });
  s += `<circle cx="${(ix - r * 0.16).toFixed(1)}" cy="${(iy - r * 0.2).toFixed(1)}" r="${(r * 0.12).toFixed(1)}" fill="#fffdf4"/>`;
  return s;
}

const make = (id, seed, draw) => () => {
  const cv = new Canvas(id, 200, 200);
  const rng = new Rng(id);
  const s = draw(cv, rng);
  const f = cv.paperFilter({ ...PAPER, seed });
  return cv.render(s, { filter: f });
};

/** allmenn: a light bulb with rays */
const allmenn = make('kat-allmenn', 601, (cv, rng) => {
  let s = lines(rng, 'rays', [[[100, 14], [100, 28]], [[44, 36], [54, 48]], [[156, 36], [146, 48]], [[22, 86], [36, 88]], [[178, 86], [164, 88]]], '#f8852c', 7, 0.9);
  s += shape(cv, rng, 'base2', roundedPoly(rng.fork('b2'), [[80, 156], [120, 156], [116, 174], [84, 174]], 0.2), STONE);
  s += shape(cv, rng, 'base', roundedPoly(rng.fork('b1'), [[76, 132], [124, 132], [120, 154], [80, 154]], 0.2), STONE, { angle: 0 });
  s += shape(cv, rng, 'bulb', blobPoints(rng.fork('bulb'), { cx: 100, cy: 84, rx: 54, ry: 58, n: 10, jitter: 0.03, harmonics: [[2, 0.03]] }), YELLOW, { sc: 0.6, scratch: { n: 6, dots: 3, len: [5, 10] } });
  s += lines(rng, 'fil', [[[86, 128], [90, 112], [100, 120], [110, 112], [114, 128]]], '#c4452a', 5, 0.8);
  s += eye(cv, rng, 100, 76, 17, '#2e7ece');
  return s;
});

/** geo: a globe with two continents */
const geo = make('kat-geo', 611, (cv, rng) => {
  let s = lines(rng, 'stand', [[[44, 178], [100, 184], [156, 178]], [[100, 164], [100, 184]]], '#7b3f9e', 8, 0.9);
  s += shape(cv, rng, 'sea', disc(rng.fork('sea'), 100, 98, 74, 74, 12), BLUE, { sc: 0.7, scratch: { n: 8, dots: 4 } });
  s += shape(cv, rng, 'c1', blobPoints(rng.fork('c1'), { cx: 66, cy: 70, rx: 24, ry: 20, n: 8, jitter: 0.1, harmonics: [[3, 0.12]] }), LIME);
  s += shape(cv, rng, 'c2', blobPoints(rng.fork('c2'), { cx: 134, cy: 128, rx: 26, ry: 22, n: 8, jitter: 0.1, harmonics: [[3, 0.14]], rot: 1 }), LIME);
  s += eye(cv, rng, 108, 82, 18, '#7eba2d');
  return s;
});

/** hist: a scroll with a few lines and an eye */
const hist = make('kat-hist', 621, (cv, rng) => {
  let s = shape(cv, rng, 'page', roundedPoly(rng.fork('pg'), [[48, 46], [152, 46], [152, 154], [48, 154]], 0.06, 1.4), CREAM, { sc: 0.5, angle: 0, scratch: false });
  s += shape(cv, rng, 'top', disc(rng.fork('t'), 100, 44, 62, 17, 10), PALETTE, { sc: 0.4, scratch: false });
  s += shape(cv, rng, 'bot', disc(rng.fork('b'), 100, 156, 62, 17, 10), PALETTE, { sc: 0.4, scratch: false });
  s += lines(rng, 'txt', [[[66, 84], [100, 88], [134, 84]], [[66, 124], [96, 128], [134, 124]], [[66, 138], [90, 141], [112, 138]]], '#a8703a', 6, 0.85);
  s += eye(cv, rng, 100, 106, 15, '#2e7ece');
  return s;
});

/** vit: a flask with a violet brew */
const vit = make('kat-vit', 631, (cv, rng) => {
  let s = shape(cv, rng, 'glass', roundedPoly(rng.fork('g'), [[82, 30], [118, 30], [118, 84], [164, 160], [36, 160], [82, 84]], 0.1, 1.2), CYAN, { sc: 0.55, angle: 90, scratch: { n: 5, dots: 2 } });
  s += shape(cv, rng, 'brew', roundedPoly(rng.fork('br'), [[66, 120], [134, 120], [158, 158], [42, 158]], 0.12, 1), VIOLET, { sc: 0.45, angle: 0, scratch: { n: 4, dots: 2 } });
  s += shape(cv, rng, 'cork', roundedPoly(rng.fork('ck'), [[78, 20], [122, 20], [120, 34], [80, 34]], 0.2), ORANGE, { sc: 0.3, scratch: false });
  s += shape(cv, rng, 'b1', disc(rng.fork('b1'), 98, 58, 7, 7, 6), CYAN, { sc: 0.15, scratch: false });
  s += shape(cv, rng, 'b2', disc(rng.fork('b2'), 108, 98, 5, 5, 6), CYAN, { sc: 0.12, scratch: false });
  s += eye(cv, rng, 100, 140, 14, '#7eba2d');
  return s;
});

/** sport: a basketball */
const sport = make('kat-sport', 641, (cv, rng) => {
  let s = shape(cv, rng, 'ball', disc(rng.fork('ball'), 100, 100, 76, 76, 12), ORANGE, { sc: 0.7, scratch: { n: 6, dots: 3 } });
  const L = rng.fork('l');
  s += lines(L, 'seams', [
    [[100, 26], [101, 66], [101, 134], [100, 174]],
    [[26, 100], [66, 101], [134, 101], [174, 100]],
    [[48, 44], [70, 68], [74, 100], [70, 132], [48, 156]],
    [[152, 44], [130, 68], [126, 100], [130, 132], [152, 156]],
  ], INK, 6, 0.9);
  s += eye(cv, rng, 100, 100, 15, '#2e7ece', [0.3, 0.1]);
  return s;
});

/** musikk: two joined notes */
const musikk = make('kat-musikk', 651, (cv, rng) => {
  let s = shape(cv, rng, 'beam', roundedPoly(rng.fork('bm'), [[66, 36], [162, 18], [162, 44], [66, 62]], 0.2), WOOD, { sc: 0.3, scratch: false });
  s += lines(rng, 'stems', [[[70, 54], [70, 150]], [[158, 36], [158, 134]]], INK, 9, 1);
  s += shape(cv, rng, 'h1', disc(rng.fork('h1'), 50, 156, 30, 23, 9, -0.35), PINK, { sc: 0.4, scratch: { n: 3, dots: 1 } });
  s += shape(cv, rng, 'h2', disc(rng.fork('h2'), 138, 140, 30, 23, 9, -0.35), CORAL(), { sc: 0.4, scratch: { n: 3, dots: 1 } });
  s += eye(cv, rng, 50, 156, 11, '#7eba2d');
  return s;
});
function CORAL() { return { ...RED, base: '#e55666', mid: '#f07a82' }; }

/** film: a clapperboard with striped clapper */
const film = make('kat-film', 661, (cv, rng) => {
  let s = shape(cv, rng, 'body', roundedPoly(rng.fork('bd'), [[34, 92], [166, 92], [166, 170], [34, 170]], 0.06, 1.3), WOOD, { sc: 0.5, angle: 0, scratch: { n: 3, dots: 1 } });
  s += lines(rng, 'rows', [[[48, 154], [152, 154]]], '#fff0cc', 5, 0.6);
  const clap = shape(cv, rng, 'clap', roundedPoly(rng.fork('cl'), [[30, 62], [168, 34], [174, 60], [36, 88]], 0.08, 1), CREAM, { sc: 0.4, scratch: false });
  s += clap;
  // the diagonal black stripes of the clapper
  const stripes = [];
  for (let i = 0; i < 5; i++) {
    const x = 44 + i * 27;
    stripes.push([[x, 84], [x + 14, 52]]);
  }
  s += lines(rng, 'stripes', stripes, INK, 11, 0.95);
  s += eye(cv, rng, 100, 130, 16, '#f8852c');
  return s;
});

/** tv: a set with antenna, the screen as the eye's home */
const tv = make('kat-tv', 671, (cv, rng) => {
  let s = lines(rng, 'ant', [[[100, 56], [66, 18]], [[100, 56], [134, 18]]], INK, 7, 0.95);
  s += lines(rng, 'legs', [[[56, 162], [50, 180]], [[144, 162], [150, 180]]], INK, 9, 0.95);
  s += shape(cv, rng, 'set', roundedPoly(rng.fork('st'), [[28, 56], [172, 56], [172, 162], [28, 162]], 0.1, 1.4), TEAL, { sc: 0.6, angle: 0, scratch: { n: 4, dots: 2 } });
  s += shape(cv, rng, 'screen', roundedPoly(rng.fork('sc'), [[42, 70], [124, 70], [124, 148], [42, 148]], 0.14, 1.2), CYAN, { sc: 0.45, scratch: { n: 4, dots: 2 } });
  s += shape(cv, rng, 'k1', disc(rng.fork('k1'), 148, 92, 11, 11, 7), YELLOW, { sc: 0.18, scratch: false });
  s += shape(cv, rng, 'k2', disc(rng.fork('k2'), 148, 126, 11, 11, 7), ORANGE, { sc: 0.18, scratch: false });
  s += eye(cv, rng, 83, 110, 22, '#7b3f9e');
  return s;
});

/** kunst: a painter's palette whose thumb hole is the eye */
const kunst = make('kat-kunst', 681, (cv, rng) => {
  let s = shape(cv, rng, 'pal', blobPoints(rng.fork('pal'), { cx: 100, cy: 104, rx: 84, ry: 68, n: 11, jitter: 0.04, harmonics: [[2, 0.1], [3, 0.08]], rot: 0.15 }), PALETTE, { sc: 0.7, angle: -20, scratch: { n: 6, dots: 3 } });
  s += shape(cv, rng, 'd1', disc(rng.fork('d1'), 56, 84, 13, 12, 7), RED, { sc: 0.2, scratch: false });
  s += shape(cv, rng, 'd2', disc(rng.fork('d2'), 90, 58, 12, 12, 7), YELLOW, { sc: 0.2, scratch: false });
  s += shape(cv, rng, 'd3', disc(rng.fork('d3'), 134, 62, 12, 12, 7), BLUE, { sc: 0.2, scratch: false });
  s += shape(cv, rng, 'd4', disc(rng.fork('d4'), 160, 100, 11, 11, 7), LIME, { sc: 0.2, scratch: false });
  s += eye(cv, rng, 108, 128, 21, '#2e7ece', [0.3, -0.05]);
  return s;
});

/** mat: a slice of pizza, one pepperoni is the eye */
const mat = make('kat-mat', 691, (cv, rng) => {
  let s = shape(cv, rng, 'slice', roundedPoly(rng.fork('sl'), [[26, 48], [174, 48], [100, 182]], 0.1, 1.2), YELLOW, { sc: 0.6, angle: 60, scratch: { n: 5, dots: 2 } });
  s += shape(cv, rng, 'crust', roundedPoly(rng.fork('cr'), [[20, 36], [180, 36], [178, 58], [22, 58]], 0.3, 1.2), CRUST, { sc: 0.4, angle: 0, scratch: false });
  s += shape(cv, rng, 'p1', disc(rng.fork('p1'), 70, 84, 15, 14, 8), RED, { sc: 0.22, scratch: false });
  s += shape(cv, rng, 'p2', disc(rng.fork('p2'), 128, 82, 14, 14, 8), RED, { sc: 0.22, scratch: false });
  s += shape(cv, rng, 'p3', disc(rng.fork('p3'), 100, 142, 11, 11, 8), RED, { sc: 0.2, scratch: false });
  s += eye(cv, rng, 100, 108, 17, '#2e7ece', [0.2, 0.1]);
  return s;
});

export const CATEGORY_ART = {
  'kat-allmenn': allmenn,
  'kat-geo': geo,
  'kat-hist': hist,
  'kat-vit': vit,
  'kat-sport': sport,
  'kat-musikk': musikk,
  'kat-film': film,
  'kat-tv': tv,
  'kat-kunst': kunst,
  'kat-mat': mat,
};
