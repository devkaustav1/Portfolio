import { CREAM, HALF, K, letter, shaded } from '../stage/blocks';
import { flat } from '../stage/flat';
import { createSpace, FLAT, INK, arc, at, disc, hole, move, rect, size, turnX, turnY, turnZ, type Pen, type Place, type Point, type Ring, type Tones } from '../stage/space';

/**
 * The fourteen things in Skills, made of the same blocks as the landing. Each lies within 90 of its middle and looks along z.
 * `t` runs only while somebody points at it, `h` says how much they do.
 */
export const NAMES = ['Figma', 'Photoshop', 'After Effects', 'Pinterest', 'Logo design', 'Motion design', 'Animation', 'Web design', 'App design', 'Documentation', 'Frontend dev', 'Design engineer', 'Design systems', 'Data analysis'];
/** Where a part is, so that what is further away gets drawn first, however far the whole thing has been turned. */
type Part = [x: number, y: number, z: number, draw: () => void];
type Icon = (k: Pen, t: number, h: number, seen: boolean) => Part[];
const { sin, cos, abs, max, PI } = Math, O = move(0, 0, 0), Y = shaded('#ffd21f'), R = shaded('#ef3f2f'), P = shaded('#ff86b8'), B = shaded('#2f42ff'), W = '#fffdf7';
const round = (w: number, h: number, r: number): Ring => [...arc(r, -PI / 2, 0, 4, w / 2 - r, -h / 2 + r), ...arc(r, 0, PI / 2, 4, w / 2 - r, h / 2 - r), ...arc(r, PI / 2, PI, 4, -w / 2 + r, h / 2 - r), ...arc(r, PI, PI * 1.5, 4, -w / 2 + r, -h / 2 + r)] as Point[];

/* Outlines that are used over and over */
const S = 23, LEFT: Ring[] = [[[S, -S], [S, S], ...arc(S, PI / 2, PI * 1.5, 11)] as Point[]], RIGHT: Ring[] = [[...arc(S, -PI / 2, PI / 2, 11), [-S, S], [-S, -S]] as Point[]], WHOLE: Ring[] = [disc(S, 22)], LEAF: Ring[] = [[[S, S], ...arc(S, PI / 2, PI * 2, 15)] as Point[]];
const TILE: Ring[] = [round(116, 116, 22)], COIN: Ring[] = [disc(74, 34)], PAGE: Ring[] = [round(156, 118, 10)], PHONE: Ring[] = [round(82, 152, 15)], GLASS: Ring[] = [round(70, 138, 9)], CAP: Ring[] = [round(130, 104, 18)], TOP: Ring[] = [round(122, 96, 18)];
const FLOWER: Ring[] = [Array.from({ length: 56 }, (_, i): Point => { const a = i / 56 * PI * 2, r = 41 + 17 * abs(sin(a * 4)); return [cos(a) * r, sin(a) * r]; })], CORE: Ring[] = [disc(25, 20)], DOT: Ring[] = [disc(1, 14)], DIAMOND: Ring[] = [rect(17, 17)];
const GEAR: Ring[] = [Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return [[-.2, 53], [-.13, 70], [.13, 70], [.2, 53]].map(([d, r]): Point => [cos(a + d) * r, sin(a + d) * r]); }).flat(), hole(disc(23, 20))];
const PLAY: Ring[] = [[[-11, -14], [15, 0], [-11, 14]]], ARROW: Ring[] = [[[0, 0], [9, -21], [16, -34], [24, -30], [17, -17], [31, -15]] as Point[]].map((ring) => [...ring].reverse()), STRIPE: Ring[] = [0, 1, 2, 3].map((i) => { const x = -52 + i * 34; return [[x, -9], [x + 15, -9], [x + 25, 9], [x + 10, 9]] as Point[]; });
const LESS: Ring[] = [[[-15, 0], [10, -29], [18, -22], [18, -12], [6, 0], [18, 12], [18, 22], [10, 29]] as Point[]], MORE: Ring[] = [LESS[0].map(([x, y]): Point => [-x, y]).reverse()], SLASH: Ring[] = [[[-13, -32], [-1, -32], [13, 32], [1, 32]]];
/** The bowl and the stem of the P of Pinterest. */
const BOWL: Ring[] = [[...arc(39, -2.0, 3.55, 26, 3, 8), ...arc(24, 3.3, -1.75, 22, 3, 8)] as Point[]], STEM: Ring[] = [[[-7, 14], [8, 17], [-12, -56], [-25, -49]]];

const word = (k: Pen, m: Place, text: string, w: number, h: number, step: number, tones: Tones, deep = 9) => [...text].forEach((c, i) => k.solid(at(m, move((i - (text.length - 1) / 2) * step, 0, 0)), letter(c, w, h), deep, tones));

const ICONS: Icon[] = [
  // Figma: its five pieces
  (k, t, h) => ([[-1, 1, LEFT, '#f24e1e'], [1, 1, RIGHT, '#ff7262'], [-1, 0, LEFT, '#a259ff'], [1, 0, WHOLE, '#1abcfe'], [-1, -1, LEAF, '#0acf83']] as const).map(([x, y, ring, c], i): Part => { const z = h * 16 * sin(t * 5 - i * .9); return [x * 24, y * 47, 0, () => k.solid(move(x * 23.4, y * 47, z), ring, 36, shaded(c))]; }),
  // Photoshop: layers, one behind the other
  (k, t, h, seen) => [2, 1, 0].map((i): Part => { const gap = 25 + h * 13, z = 24 - i * gap, m = move(i * 9, i * 9 + h * i * 4, z); return [0, 0, z, () => { k.solid(m, TILE, 15, i ? shaded(i === 1 ? '#31a8ff' : '#ffd21f') : ['#0f4166', '#0a2c49', '#061c30']); if (!i && seen) word(k, at(m, move(0, -2, 11)), 'Ps', 40, 58, 45, shaded('#31a8ff')); }]; }),
  // After Effects: keys on a line of time
  (k, t, h, seen) => [[0, 12, 0, () => { k.solid(move(0, 13, 0), TILE, 44, ['#3a2a8c', '#251a63', '#170f42']); if (seen) word(k, move(0, 11, 27), 'Ae', 40, 58, 45, shaded('#b3a4ff')); }], [0, -66, 30, () => k.box(O, 0, -62, 34, 150, 7, 9, K)], ...[-1, 0, 1].map((i): Part => { const x = i * 48 + h * 20 * sin(t * 4 + i); return [x, -50, 44, () => k.solid(at(move(x, -58, 42), turnZ(PI / 4)), DIAMOND, 12, i === 0 ? R : Y)]; })],
  // Pinterest: a coin
  (k, _, __, seen) => [[0, 0, 0, () => { k.solid(O, COIN, 34, ['#ff4a58', '#e60023', '#a30019'], { top: '#e60023' }); if (seen) { const f = at(move(0, 0, 17.4), size(1.02)); k.draw(f, STEM, W, 0); k.draw(f, BOWL, W, 0); } }]],
  // Logo design: a mark that somebody is just pulling into shape
  (k, t, h, seen) => { const s = 1 + h * .1 * sin(t * 5), e = 72 * s, bar = '#2f42ff'; return [[0, 0, 0, () => { k.solid(at(turnZ(t * .7), size(s)), FLOWER, 24, P); if (seen) { const m = move(0, 0, 17); k.solid(m, CORE, 11, Y); const f = at(m, move(0, 0, 5.8)); for (const x of [-9, 9]) k.draw(at(f, move(x, 5, 0), size(3.4)), DOT, INK, 0); k.draw(at(f, move(0, -5, 0), size(9)), [HALF], INK, 0); } }], ...[-1, 1].flatMap((a): Part[] => [[a * e, 0, 2, () => k.box(O, a * e, 0, 2, 3.5, e * 2, 3.5, shaded(bar), { w: 0 })], [0, a * e, 2, () => k.box(O, 0, a * e, 2, e * 2, 3.5, 3.5, shaded(bar), { w: 0 })]]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]): Part => [a * e, b * e, 9, () => k.box(O, a * e, b * e, 2, 15, 15, 15, CREAM)])]; },
  // Motion design: one ball, and where it has been
  (k, t, h) => { const go = h ? (t * .8) % 1 : 0; return [[0, -64, 0, () => k.box(O, 0, -62, 0, 166, 16, 50, B)], ...[0, 1, 2, 3].map((i): Part => { const s = (i / 3 * .82 + .09 + go * .82) % 1, x = -76 + s * 152, y = -54 + 104 * abs(sin(s * PI * 1.5)) * (1 - s * .35), r = 11 + s * 15, last = !h && i === 3; return [x, y + r, i, () => k.ball(x, y + r, 0, r, last || h && s > .7 ? '#ff6d5e' : s > .45 ? '#ffb0d0' : '#ffe58a', last || h && s > .7 ? '#ef3f2f' : s > .45 ? '#ff86b8' : '#ffd21f')]; })]; },
  // Animation: a clapper
  (k, t, h, seen) => { const open = .34 + h * .2 * sin(t * 7), hinge = at(move(-70, 20, 0), turnZ(open)), arm = at(hinge, move(70, 12, 0)); return [[0, -20, 0, () => { k.box(O, 0, -26, 0, 142, 86, 34, K); if (seen) { const f = move(0, 0, 17.4); k.draw(at(f, move(0, 6, 0)), STRIPE, W, 0); k.draw(at(f, move(0, -32, 0), size(23)), DOT, '#ffd21f'); k.draw(at(f, move(0, -32, .3), size(.86)), PLAY, INK, 0); } }], [0, 40, 1, () => { k.box(arm, 0, 0, 0, 142, 20, 34, K); if (seen) k.draw(at(arm, move(0, 0, 17.4)), STRIPE, W, 0); }], [-70, 20, 30, () => k.can(at(move(-66, 18, 17), turnX(PI / 2)), 0, 0, 0, 7, 8, Y)]]; },
  // Web design: a page whose parts stand out
  (k, t, h, seen) => { const up = (i: number) => 7 + 9 * h * max(0, sin(t * 5 - i)); return [[0, 0, 0, () => { k.solid(O, PAGE, 18, CREAM); if (!seen) return; const f = move(0, 0, 9.4); k.draw(at(f, move(0, 47, 0)), [rect(154, 22)], '#2f42ff'); for (const [i, c] of ['#ef3f2f', '#ffd21f', '#fffdf7'].entries()) k.draw(at(f, move(-64 + i * 15, 47, .3), size(4.6)), DOT, c, 1); }], ...(seen ? [[-36, 6, 12, 66, 46, Y], [38, 18, 12, 62, 22, P], [38, -8, 12, 62, 14, CREAM], [0, -38, 12, 138, 20, R]] as const : []).map(([x, y, z, w, d, c], i): Part => [x, y, z, () => k.box(O, x, y, 9 + up(i) / 2, w, d, up(i), c)]), [64, -40, 44, () => k.solid(at(move(48 + 12 * h * sin(t * 4), -14 + 8 * h * cos(t * 4), 38), size(1.35)), ARROW, 9, K)]]; },
  // App design: a phone with its keys
  (k, t, h, seen) => [[0, 0, 0, () => { k.solid(O, PHONE, 20, K); if (seen) { k.draw(move(0, 0, 10.3), GLASS, '#fffaf0', .8); k.draw(move(0, 60, 10.6), [rect(20, 5)], INK, 0); } }], ...(seen ? [B, Y, P, R, CREAM, B] : []).map((c, i): Part => { const x = (i % 2 ? 1 : -1) * 16, y = 36 - Math.floor(i / 2) * 32, up = 9 + 10 * h * max(0, sin(t * 6 - i * .9)); return [x, y, 12, () => k.box(O, x, y, 10 + up / 2, 25, 25, up, c)]; }), ...(seen ? [[0, -56, 13, () => k.box(O, 0, -56, 15, 57, 15, 10, R)] as Part] : [])],
  // Documentation: a book
  (k, t, h, seen) => { const lid = at(move(-50, 0, 15), turnY(-h * (.5 + .12 * sin(t * 3)))); return [[0, 0, -20, () => k.box(O, 0, 0, -18, 106, 136, 7, R)], [2, 0, 0, () => k.box(O, 2, 0, -1, 96, 126, 29, CREAM)], [-52, 0, -1, () => k.box(O, -52, 0, -1, 7, 136, 41, R)], [0, 0, 22, () => { k.box(lid, 53, 0, 4, 106, 136, 7, R); if (seen) { word(k, at(lid, move(54, 30, 10)), 'SPEC', 18, 26, 21, CREAM, 5); for (const [i, w] of [70, 54, 62].entries()) k.draw(at(lid, move(53 - (70 - w) / 2, -12 - i * 15, 7.9)), [rect(w, 5)], '#fffaf0', 0); } }], [34, -72, 0, () => k.box(O, 34, -72, 0, 13, 24, 3, Y)]]; },
  // Frontend: a key with what one types all day
  (k, t, h) => { const down = h * 11 * max(0, sin(t * 6)); return [[0, -56, 0, () => k.solid(at(move(0, -52, 0), FLAT), CAP, 30, K)], [0, -30, 1, () => k.solid(at(move(0, -20 - down, 0), FLAT), TOP, 34, Y, { s: .86 })], ...([[-46, LESS, B], [0, SLASH, R], [46, MORE, B]] as const).map(([x, ring, c], i): Part => [x, 30, 2, () => k.solid(at(move(x, 33 - down + 6 * h * sin(t * 6 - i), 0), size(1.06)), ring, 20, c)])]; },
  // Design engineer: a wheel and a pencil
  (k, t, h) => { const m = at(move(6, 2, 38), turnZ(-.7 + h * .12 * sin(t * 8))); return [[0, 0, 0, () => k.solid(turnZ(.16 + t * .9), GEAR, 30, shaded('#ff86b8'))], [6, 2, 40, () => { k.solid(at(m, move(0, -70, 0), turnX(PI / 2)), [rect(19, 19)], 32, shaded('#f3d9a8'), { s: .1 }); k.box(m, 0, 8, 0, 19, 124, 19, Y); k.box(m, 0, 74, 0, 20, 9, 20, CREAM); k.box(m, 0, 86, 0, 19, 16, 19, R); }]]; },
  // Design systems: the box of bricks all of this is made of
  (k, t, h) => { const up = (i: number) => h * 22 * max(0, sin(t * 5 - i * 1.1)); return [[0, -60, 0, () => k.box(O, 0, -58, 0, 158, 14, 116, CREAM)], [-38, -20, -28, () => k.box(O, -38, -24 + up(0), -28, 54, 54, 48, B)], [38, -20, -28, () => { k.ball(38, -21 + up(1), -28, 30, '#ff6d5e', '#ef3f2f'); }], [-38, -30, 28, () => k.solid(at(move(-38, -26 + up(2), 30), FLAT), [rect(50, 46)], 50, Y, { s: .04 })], [38, -30, 28, () => k.can(O, 38, -30 + up(3), 30, 24, 42, P)]]; },
  // Data analysis: towers with windows, as in the town
  (k, t, h, seen) => { const rows = [[-54, 46, P], [-18, 78, Y], [18, 104, B], [54, 138, R]] as const; return [[0, -76, 0, () => k.box(O, 0, -76, 0, 166, 12, 58, CREAM)], ...rows.map(([x, full, c], i): Part => { const high = full * (1 - h * .3 * (.5 + .5 * sin(t * 4 + i * 1.7))); return [x, 0, 0, () => { k.box(O, x, -70 + high / 2, 0, 31, high, 38, c); if (seen) { const all: Ring[] = []; for (let y = 16; y < high - 8; y += 21) for (const s of [-6.5, 6.5]) all.push(rect(7, 10, x + s, -70 + y)); if (all.length) k.draw(move(0, 0, 19.4), all, i === 1 ? '#ef3f2f' : '#ffe58a', .9); } }]; })]; }
];
/** Draws thing `i` at the place of the pen, turned by `yaw`. */
export function drawIcon(pen: (place: Place) => Pen, i: number, yaw: number, lean: number, t: number, h: number) {
  const c = cos(yaw), s = sin(yaw), k = pen(at(turnX(lean), turnY(yaw)));
  ICONS[i](k, t, h, c > .08).map((part) => ({ part, far: part[2] * c - part[0] * s })).sort((a, b) => a.far - b.far || a.part[1] - b.part[1]).forEach(({ part }) => part[3]());
}
/** One still picture of a thing, for whoever wants nothing to move. */
export function printIcon(canvas: HTMLCanvasElement, i: number) {
  const g = flat(canvas, true), w = createSpace(g), n = canvas.width; g.begin(true); w.look({ cx: n / 2, cy: n / 2, f: n / 216 * 640, dist: 640, tip: .3, x: 0, y: 0, z: 0 }); drawIcon((place) => w.pen(place, n / 110), i, .42, 0, 0, 0);
}
