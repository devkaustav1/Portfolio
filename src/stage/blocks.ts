import { FLAT, INK, arc, at, clamp, disc, hole, move, rect, size, turnY, turnZ, type Pen, type Place, type Point, type Ring, type Tones } from './space';

/**
 * What a cell of the sheet can become. A block stands on 0 in a cell 64 wide and looks along z. `c` and `d` are its two
 * colours in three tones, `q` is its own number between 0 and 1.
 */
export type Block = (k: Pen, t: number, c: Tones, d: Tones, q: number) => void;
const { sin, cos, abs, PI } = Math, TAU = PI * 2;

/* ---- Colours ---- */
const parts = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const blend = (a: string, b: string, t: number) => { const p = parts(a), q = parts(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const COLORS = ['#ffd21f', '#ef3f2f', '#ff86b8', '#fbf3e4', '#2f42ff'], FLOORS = ['#ffd21f', '#ff86b8', '#fffaf0', '#ffc9de', '#ffe58a'];
/** The deeper shade of every colour. Shade is never grey: yellow turns to amber, pink to raspberry, cream to sand. */
const DEEP: Record<string, string> = { '#ffd21f': '#d99300', '#ffe58a': '#e3ae3f', '#ff86b8': '#d4467f', '#ffc9de': '#e887b0', '#fffaf0': '#d8c7a9', '#fffdf7': '#d8c7a9', '#fbf3e4': '#cdb995', '#ef3f2f': '#a91b14', '#2f42ff': '#161f9c', '#f1eee8': '#c6bfb1', '#242424': '#101010' };
export const deep = (c: string) => DEEP[c] || blend(c, '#1a1030', .3);
const made = new Map<string, Tones>();
/** Three tones of a colour, `e` of the way into the shade. */
export function shaded(c: string, e = 0): Tones {
  const n = Math.round(clamp(e) * 12), key = c + n; let tones = made.get(key);
  if (!tones) { const [a, b, d] = [blend(c, '#ffffff', .26), c, blend(c, '#1a1030', .26)].map((tone) => n ? blend(tone, deep(c), n / 12 * .74) : tone); made.set(key, tones = [a, b, d]); }
  return tones;
}
let W = '#fffdf7';
const whites = Array.from({ length: 13 }, (_, n) => blend('#fffdf7', '#d6c8b0', n / 12));
/** White parts of a block. They get darker with the rest of it when something is above. */
export const white = (e: number) => { W = whites[Math.round(clamp(e) * 12)]; };

/* ---- Pieces that many of them share. What never moves is only worked out once. ---- */
export const O = move(0, 0, 0), K: Tones = ['#4a4652', '#2b2830', '#17151b'], CREAM: Tones = ['#fffdf7', '#f7ecd8', '#dccbb0'];
export const up = (y: number) => at(O, move(0, y, 0), FLAT), kept = new Map<string, Ring>();
const round = (r: number, n: number) => { const key = `${r} ${n}`; let ring = kept.get(key); if (!ring) kept.set(key, ring = disc(r, n)); return ring; };
const arch = (w: number, h: number, r: number): Ring => ([[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0], [r, 0], ...arc(r, 0, PI, 9, 0, h - r - 10), [-r, 0]] as Point[]).reverse();
const eyes = (k: Pen, m: Place, gap: number, r: number, t: number, q: number) => {
  const shut = (t * .31 + q * 3) % 1 > .955, dx = sin(t * .8 + q * 9) * r * .32;
  for (const x of [-gap, gap]) { k.draw(at(m, move(x, 0, 0), size(1, shut ? .1 : 1, 1)), [round(r, 14)], W); if (!shut) k.draw(at(m, move(x + dx, -r * .12, 0)), [round(r * .5, 9)], INK, 0); }
};
export const HALF = Array.from({ length: 10 }, (_, i): Point => { const a = PI + i / 9 * PI; return [cos(a), sin(a) * .9]; });
const smile = (k: Pen, m: Place, r: number, y: number) => k.draw(at(m, move(0, y, 0), size(r)), [HALF], INK);
const windows = (k: Pen, w: number, h: number, z: number, colour: string) => { const all: Ring[] = []; for (let y = 20; y < h - 10; y += 22) for (const i of [-.5, .5]) all.push(rect(8, 12, i * w / 2.3, y)); if (all.length) k.draw(move(0, 0, z), all, colour, .9); };

const LOW_ARCH = [arch(56, 52, 17)], HILL: Ring[] = [[[-27, 0], ...arc(54, PI, PI / 2, 9, 27, 0), [27, 0]]];
const RING = [disc(32, 26), hole(disc(13, 16))], STUDS = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU + .3; return rect(7, 3, cos(a) * 22, sin(a) * 22); });
const FLOWER = [Array.from({ length: 48 }, (_, i): Point => { const a = i / 48 * TAU, r = 19 + 10 * abs(sin(a * 4)); return [cos(a) * r, sin(a) * r]; })];
const FIVE = [disc(5, 12, -14, -14), disc(5, 12, 14, 14), disc(5, 12, 0, 0)], FOUR = [disc(5, 12, -13, -13), disc(5, 12, 13, 13), disc(5, 12, -13, 13), disc(5, 12, 13, -13)];
const DOORS = [[arch(46, 40, 13)], [arch(56, 62, 17)], [arch(44, 50, 13)], [arch(32, 38, 9)]];

export const LOW: Block[] = [
  // Stairs
  (k, t, c) => { for (let i = 3; i >= 0; i--) k.box(O, 0, (i + 1) * 7.5, 21 - i * 14, 52, (i + 1) * 15, 14, c); },
  // A gate
  (k, t, c) => k.solid(O, LOW_ARCH, 50, c),
  // A ball that hops
  (k, t, c, d, q) => { k.box(O, 0, 11, 0, 50, 22, 50, c); k.ball(0, 44 + abs(sin(t * 2.4 + q * 9)) * 16, 0, 22, d[0], d[1]); },
  // Somebody
  (k, t, c, d, q) => { k.box(O, 0, 28, 0, 52, 56, 48, c); const m = move(0, 36, 24.4); eyes(k, m, 11, 9, t, q); smile(k, m, 9, -13); },
  // A quarter pipe
  (k, t, c) => k.solid(O, HILL, 48, c),
  // A target
  (k, t, c, d) => { k.can(O, 0, 18, 0, 27, 36, c); for (const [r, f] of [[20, W], [13, d[1]], [6, W]] as const) k.draw(up(36.4), [round(r, 18)], f); },
  // An equaliser
  (k, t, c, d, q) => { for (const [x, h, e] of [[-18, 30, d], [0, 46, c], [18, 62, d]] as const) { const H = h * (.7 + .3 * sin(t * 4 + x + q * 9)); k.box(O, x, H / 2, 0, 17, H, 40, e); } },
  // A doughnut
  (k, t, c, d, q) => { const m = at(move(0, 34, 0), turnY(sin(t + q * 9) * .4)), front = at(m, move(0, 0, 10.3)); k.solid(m, RING, 20, c); k.draw(front, STUDS, W, .6); },
  // A flower that turns
  (k, t, c, d, q) => { k.can(O, 0, 5, 0, 22, 10, d); k.solid(up(34), [rect(5, 5)], 50, K); k.solid(at(move(0, 64, 3), turnZ(t * .9 + q * 5)), FLOWER, 5, c); k.solid(move(0, 64, 8), [round(10, 16)], 5, d); },
  // A die
  (k, t, c) => { k.box(O, 0, 27, 0, 52, 54, 52, c); k.draw(up(54.4), FIVE, W); k.draw(move(0, 27, 26.4), FOUR, W); },
  // A pyramid
  (k, t, c, d) => { k.box(O, 0, 8, 0, 54, 16, 54, d); k.solid(up(44), [rect(44, 44)], 56, c, { s: .04 }); },
  // Four pistons
  (k, t, c, d, q) => { k.box(O, 0, 7, 0, 54, 14, 54, c); for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { const h = 14 + 12 * Math.max(0, sin(t * 3 + x + z * 2 + q * 9)); k.can(O, x, 14 + h / 2, z, 10, h, d); } }
];
export const TALL: Block[] = [
  // A house with a spire
  (k, t, c, d, q) => { const h = 118 + q * 60; k.box(O, 0, h / 2, 0, 48, h, 46, c); windows(k, 48, h, 23.4, d[0]); k.solid(up(h + 15), [rect(40, 40)], 30, d, { s: .04 }); },
  // A lighthouse
  (k, t, c, d) => { for (let i = 0; i < 5; i++) k.can(O, 0, 14 + i * 27, 0, 25 - i * 2.4, 27, i % 2 ? [W, CREAM[1], CREAM[2]] : c); k.can(O, 0, 143, 0, 10, 16, d); k.solid(up(160), [round(15, 14)], 18, c, { s: .05 }); },
  // Blocks with a ball on top
  (k, t, c, d, q) => { k.box(O, 0, 24, 0, 50, 48, 46, c); k.can(O, 0, 66, 0, 22, 36, d); k.solid(move(0, 84, 0), DOORS[0], 36, c); k.ball(0, 144 + abs(sin(t * 2.6 + q * 9)) * 9, 0, 19, d[0], d[1]); },
  // Somebody tall
  (k, t, c, d, q) => { const h = 112 + 8 * sin(t * 2 + q * 9), m = move(0, h - 26, 22.4); k.box(O, 0, h / 2, 0, 50, h, 44, c); eyes(k, m, 11, 10, t, q); smile(k, m, 11, -16); for (const x of [-14, 14]) k.solid(at(move(x, h + 9, 0), FLAT), [round(6, 8)], 18, d, { s: .1 }); windows(k, 50, h - 52, 22.4, d[0]); },
  // Gates on gates
  (k, t, c, d) => { k.solid(O, DOORS[1], 46, c); k.solid(move(0, 62, 0), DOORS[2], 38, d); k.solid(move(0, 112, 0), DOORS[3], 30, c); }
];

/* ---- Letters on a grid of 5 by 6 ---- */
type Grid = readonly (readonly Point[])[];
const LETTERS: Record<string, Grid> = {
  A: [[[0, 0], [1.8, 0], [1.8, 1.4], [3.2, 1.4], [3.2, 0], [5, 0], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8]], [[1.8, 3], [1.8, 4.3], [3.2, 4.3], [3.2, 3]]],
  B: [[[0, 0], [3.8, 0], [5, 1.2], [5, 2.5], [4.4, 3.1], [5, 3.7], [5, 4.8], [3.8, 6], [0, 6]], [[1.8, 1.4], [1.8, 2.5], [3.2, 2.5], [3.2, 1.4]], [[1.8, 3.6], [1.8, 4.6], [3.2, 4.6], [3.2, 3.6]]],
  C: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 2.3], [3.2, 2.3], [3.2, 1.6], [1.8, 1.6], [1.8, 4.4], [3.2, 4.4], [3.2, 3.7], [5, 3.7], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 1.2]]],
  D: [[[0, 0], [3.6, 0], [5, 1.4], [5, 4.6], [3.6, 6], [0, 6]], [[1.8, 1.8], [1.8, 4.2], [3.2, 4.2], [3.2, 1.8]]],
  E: [[[0, 0], [5, 0], [5, 1.6], [1.8, 1.6], [1.8, 2.3], [4.2, 2.3], [4.2, 3.7], [1.8, 3.7], [1.8, 4.4], [5, 4.4], [5, 6], [0, 6]]],
  I: [[[.7, 0], [4.3, 0], [4.3, 1.4], [3.4, 1.4], [3.4, 4.6], [4.3, 4.6], [4.3, 6], [.7, 6], [.7, 4.6], [1.6, 4.6], [1.6, 1.4], [.7, 1.4]]],
  K: [[[0, 0], [1.8, 0], [1.8, 2], [3.1, 0], [5.2, 0], [3.3, 3], [5.1, 6], [3, 6], [1.8, 4], [1.8, 6], [0, 6]]],
  L: [[[0, 0], [5, 0], [5, 1.6], [1.8, 1.6], [1.8, 6], [0, 6]]],
  N: [[[0, 0], [1.8, 0], [1.8, 3], [3.2, 0], [5, 0], [5, 6], [3.2, 6], [3.2, 3], [1.8, 6], [0, 6]]],
  O: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 1.2]], [[1.8, 1.8], [1.8, 4.2], [3.2, 4.2], [3.2, 1.8]]],
  S: [[[0, 0], [3.8, 0], [5, 1.2], [5, 2.6], [4, 3.7], [1.8, 3.7], [1.8, 4.4], [5, 4.4], [5, 6], [1.2, 6], [0, 4.8], [0, 3.4], [1, 2.3], [3.2, 2.3], [3.2, 1.6], [0, 1.6]]],
  T: [[[1.6, 0], [3.4, 0], [3.4, 4.4], [5, 4.4], [5, 6], [0, 6], [0, 4.4], [1.6, 4.4]]],
  U: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 6], [3.2, 6], [3.2, 1.8], [1.8, 1.8], [1.8, 6], [0, 6], [0, 1.2]]],
  V: [[[1.7, 0], [3.3, 0], [5.1, 6], [3.2, 6], [2.5, 2.7], [1.8, 6], [-.1, 6]]],
  F: [[[0, 0], [1.8, 0], [1.8, 2.2], [4.2, 2.2], [4.2, 3.6], [1.8, 3.6], [1.8, 4.4], [5, 4.4], [5, 6], [0, 6]]],
  G: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 3.3], [2.7, 3.3], [2.7, 2], [3.3, 2], [3.3, 1.5], [1.8, 1.5], [1.8, 4.5], [5, 4.5], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 1.2]]],
  H: [[[0, 0], [1.8, 0], [1.8, 2.3], [3.2, 2.3], [3.2, 0], [5, 0], [5, 6], [3.2, 6], [3.2, 3.7], [1.8, 3.7], [1.8, 6], [0, 6]]],
  M: [[[-.2, 0], [1.4, 0], [1.4, 3.2], [2.5, 1.5], [3.6, 3.2], [3.6, 0], [5.2, 0], [5.2, 6], [3.8, 6], [2.5, 3.9], [1.2, 6], [-.2, 6]]],
  P: [[[0, 0], [1.8, 0], [1.8, 1.7], [3.8, 1.7], [5, 2.9], [5, 4.8], [3.8, 6], [0, 6]], [[1.8, 3], [1.8, 4.6], [3.2, 4.6], [3.2, 3]]],
  R: [[[0, 0], [1.8, 0], [1.8, 1.7], [2.3, 1.7], [3.1, 0], [5.1, 0], [4.1, 2], [5, 2.9], [5, 4.8], [3.8, 6], [0, 6]], [[1.8, 3], [1.8, 4.6], [3.2, 4.6], [3.2, 3]]],
  W: [[[.7, 0], [1.9, 0], [2.5, 1.9], [3.1, 0], [4.3, 0], [5.3, 6], [3.8, 6], [3.4, 2.9], [2.9, 4.4], [2.1, 4.4], [1.6, 2.9], [1.2, 6], [-.3, 6]]],
  Y: [[[1.6, 0], [3.4, 0], [3.4, 2.3], [5.1, 6], [3.2, 6], [2.5, 4], [1.8, 6], [-.1, 6], [1.6, 2.3]]],
  Z: [[[0, 0], [5, 0], [5, 1.5], [2.4, 1.5], [5, 4.7], [5, 6], [0, 6], [0, 4.5], [2.6, 4.5], [0, 1.3]]],
  '!': [[[1.6, 0], [3.4, 0], [3.4, 1.5], [1.6, 1.5]], [[1.6, 2.2], [3.4, 2.2], [3.8, 6], [1.2, 6]]], '.': [[[1.6, 0], [3.4, 0], [3.4, 1.7], [1.6, 1.7]]],
  ':': [[[1.6, .8], [3.4, .8], [3.4, 2.4], [1.6, 2.4]], [[1.6, 3.6], [3.4, 3.6], [3.4, 5.2], [1.6, 5.2]]],
  s: [[[0, 0], [3.8, 0], [5, 1], [5, 1.9], [4, 2.8], [1.8, 2.8], [1.8, 3.2], [5, 3.2], [5, 4.4], [1.2, 4.4], [0, 3.5], [0, 2.6], [1, 1.7], [3.2, 1.7], [3.2, 1.3], [0, 1.3]]],
  e: [[[1.2, 0], [5, 0], [5, 1.2], [1.8, 1.2], [1.8, 1.7], [5, 1.7], [5, 3.4], [3.8, 4.4], [1.2, 4.4], [0, 3.4], [0, 1.2]], [[1.8, 2.6], [1.8, 3.4], [3.2, 3.4], [3.2, 2.6]]],
  0: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 1.2]], [[1.8, 1.6], [1.8, 4.4], [3.2, 4.4], [3.2, 1.6]]],
  1: [[[.8, 0], [4.4, 0], [4.4, 1.4], [3.5, 1.4], [3.5, 6], [1.9, 6], [.6, 5], [.6, 3.8], [1.7, 3.8], [1.7, 1.4], [.8, 1.4]]],
  2: [[[0, 0], [5, 0], [5, 1.5], [2.6, 1.5], [5, 3.6], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 3.9], [1.8, 3.9], [1.8, 4.5], [3.2, 4.5], [3.2, 4.1], [0, 1.3]]],
  3: [[[0, 0], [3.8, 0], [5, 1.2], [5, 2.5], [4.4, 3.1], [5, 3.7], [5, 4.8], [3.8, 6], [0, 6], [0, 4.5], [3.2, 4.5], [3.2, 3.8], [1.4, 3.8], [1.4, 2.4], [3.2, 2.4], [3.2, 1.5], [0, 1.5]]],
  4: [[[2.8, 0], [4.5, 0], [4.5, 1.4], [5.1, 1.4], [5.1, 2.8], [4.5, 2.8], [4.5, 6], [2.6, 6], [0, 2.7], [0, 1.4], [2.8, 1.4]], [[1.8, 2.8], [2.8, 4.1], [2.8, 2.8]]],
  5: [[[0, 0], [3.8, 0], [5, 1.2], [5, 2.9], [3.8, 4], [1.8, 4], [1.8, 4.5], [5, 4.5], [5, 6], [0, 6], [0, 2.6], [3.2, 2.6], [3.2, 1.5], [0, 1.5]]],
  6: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 2.7], [3.8, 3.8], [1.8, 3.8], [1.8, 4.5], [4.6, 4.5], [4.6, 6], [1.2, 6], [0, 4.8], [0, 1.2]], [[1.8, 1.4], [1.8, 2.5], [3.2, 2.5], [3.2, 1.4]]],
  7: [[[1, 0], [2.9, 0], [5, 4.5], [5, 6], [0, 6], [0, 4.4], [3, 4.4]]],
  8: [[[1.2, 0], [3.8, 0], [5, 1.2], [5, 2.5], [4.4, 3.1], [5, 3.7], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 3.7], [.6, 3.1], [0, 2.5], [0, 1.2]], [[1.8, 1.4], [1.8, 2.5], [3.2, 2.5], [3.2, 1.4]], [[1.8, 3.6], [1.8, 4.6], [3.2, 4.6], [3.2, 3.6]]],
  9: [[[.4, 0], [3.8, 0], [5, 1.2], [5, 4.8], [3.8, 6], [1.2, 6], [0, 4.8], [0, 3.3], [1.2, 2.2], [3.2, 2.2], [3.2, 1.5], [.4, 1.5]], [[1.8, 3.5], [1.8, 4.6], [3.2, 4.6], [3.2, 3.5]]],
  '’': [[[1.7, 3.6], [2.6, 3.6], [3.5, 4.6], [3.5, 6], [1.7, 6]]]
};
export const LETTER_H = 88;
const cast = new Map<string, Ring[]>();
export const known = (c: string) => c in LETTERS;
/** A letter `w` wide and `h` high, with its middle at 0, 0. */
export function letter(c: string, w: number, h: number): Ring[] {
  const key = `${c} ${w} ${h}`; let rings = cast.get(key);
  if (!rings) cast.set(key, rings = LETTERS[c].map((ring) => ring.map(([x, y]): Point => [(x - 2.5) * w / 5, (y - 3) * h / 6])));
  return rings;
}
