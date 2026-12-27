import { CREAM, known, letter, shaded } from '../stage/blocks';
import { FLAT, INK, arc, at, disc, hole, move, rect, size, turnX, turnY, turnZ, type Pen, type Point, type Ring } from '../stage/space';
import { GOAL } from './kick';

/** Where the penalties are shot: a mown pitch, boards in white, purple and gold, floodlights, and a running line of lights along the edge. */
export const GRASS = '#23a455'; const MOWN = '#33b967', PAPER = '#fffaf0';
const { sin, cos, PI, max } = Math, O = move(0, 0, 0), PURPLE = shaded('#6a35c9'), GOLD = shaded('#ffd21f'), WHITE = shaded('#fffdf7'), BLACK = shaded('#2b2830'), WOOD = shaded('#e3a35c');
const LAMPS: Ring[] = [-1, 0, 1].flatMap((x) => [-1, 1].map((y) => disc(5, 10, x * 14, y * 7))), QUARTER: Ring[] = [[...arc(26, 0, PI / 2, 8), ...arc(22, PI / 2, 0, 8)]];

/** Stripes of the mower, and the lines at the goal. */
export function pitch(k: Pen, deep: number, middle: number) {
  const n = 8, d = deep / n; for (let i = 0; i < n; i += 2) k.draw(at(move(0, .2, middle - deep / 2 + (i + .5) * d), FLAT), [rect(638, d)], MOWN, 0);
  k.draw(at(move(0, .35, GOAL.z), FLAT), [rect(610, 4)], PAPER, 0); for (const s of [-1, 1]) k.draw(at(move(s * 303, .4, GOAL.z), turnX(PI / 2), size(-s, 1, 1)), QUARTER, PAPER, 0);
}
/** Low boards behind the goal, in the colours of his club, and two flags. */
export function boards(k: Pen, t: number, up: number, rough: boolean) {
  const n = 7, w = 616 / n; for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, c = [WHITE, PURPLE, GOLD, PURPLE][i % 4]; k.box(O, x, 19 * up, -236, w, 38 * up, 10, c); if (rough || up < .9) continue;
    if (c === PURPLE) { const word = i === 1 ? 'BEND' : i === 3 ? 'IT' : 'VAMOS'; [...word].forEach((o, j) => { if (known(o)) k.draw(move(x + (j - (word.length - 1) / 2) * 12.5, 19, -230.6), letter(o, 10.5, 16), PAPER, 0); }); } else k.draw(at(move(x, 19, -230.6), turnZ(.79)), [rect(13, 13)], c === GOLD ? PURPLE[1] : GOLD[1], .8);
  }
  if (!rough && up > .5) { flag(k, -262, 0, -248, 128 * up, 50, 34, PURPLE, t, 1); flag(k, 262, 0, -248, 128 * up, 50, 34, GOLD, t + 1, -1); }
}
function flag(k: Pen, x: number, y: number, z: number, high: number, w: number, h: number, colour: readonly [string, string, string], t: number, side: number) {
  k.box(O, x, y + high / 2, z, 4, high, 4, WOOD); const n = 5, ring: Point[] = [], under: Point[] = []; for (let i = 0; i <= n; i++) { const q = i / n, wave = sin(t * 6 - q * 4) * 5 * q; ring.push([side * q * w, wave]); under.unshift([side * q * w, wave - h]); }
  k.draw(move(x + side * 2, y + high, z + 2), [[...ring, ...under]], colour[0]); k.draw(at(move(x + side * 2, y + high - h / 2 + 2.5, z + 2.3)), [[...ring.map(([a, b]): Point => [a, b]), ...ring.slice().reverse().map(([a, b]): Point => [a, b - 7])]], colour === GOLD ? PURPLE[0] : GOLD[0], 0);
}
/** Lights on the masts of the sign, and the flags of the corners. */
export function lights(k: Pen, h: number, z: number, t: number, up: number) {
  for (const s of [-1, 1]) {
    const m = at(move(s * 338, h - 4 * up, z), turnY(-s * .35), turnX(.25), size(max(.01, up))); k.box(O, s * 306, h - 8, z - 4, 46, 6, 6, BLACK); k.box(m, 0, 0, 0, 52, 34, 12, BLACK); k.draw(at(m, move(0, 0, 6.4)), LAMPS, '#fff6b8', 0);
  }
}
export function corners(k: Pen, t: number, up: number) { if (up > .5) for (const s of [-1, 1]) flag(k, s * 303, 0, GOAL.z, 58 * up, 24, 17, s < 0 ? PURPLE : GOLD, t + s, -s); }
/** The words that run along the front edge. They come out of one end and go into the other. */
export function ticker(k: Pen, words: string, t: number, z: number, wide: number, rough: boolean) {
  k.box(O, 0, -23, z, wide, 23, 6, BLACK); if (rough) return; const step = 15.5, long = words.length * step, from = -((t * 46) % long); let i = Math.floor((-from) / step); const face = move(0, -23, z + 3.4);
  for (let x = from + i * step; x < wide - 22; x += step, i++) { const c = words[i % words.length], X = x - wide / 2 + 11; if (c === ' ' || X < -wide / 2 + 14) continue; if (known(c)) k.draw(at(face, move(X, 0, 0)), letter(c, 11, 13), '#ffd21f', 0); else k.draw(at(face, move(X, 0, 0)), [disc(3.4, 8)], '#b99af0', 0); }
}
/** The cup for whoever wins. It stands on 0. */
const BOWL: Ring[] = [[[-10, 0], [10, 0], [24, 26], [27, 58], [-27, 58], [-24, 26]]], EAR: Ring[] = [disc(15, 16), hole(disc(9, 14))];
export function cup(k: Pen, x: number, z: number, grow: number, t: number) {
  if (grow <= .02) return; const m = at(move(x, 0, z), turnY(sin(t * 1.6) * .5), size(grow)); k.box(m, 0, 7, 0, 46, 14, 34, BLACK); k.box(m, 0, 20, 0, 14, 14, 12, GOLD); for (const s of [-1, 1]) k.solid(at(m, move(s * 30, 64, 0)), EAR, 6, GOLD); k.solid(at(m, move(0, 26, 0)), BOWL, 26, GOLD); k.box(m, 0, 86, 0, 60, 7, 32, GOLD);
  k.draw(at(m, move(0, 56, 13.4), turnZ(0)), [Array.from({ length: 10 }, (_, i): Point => { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? 5 : 12; return [cos(a) * r, sin(a) * r]; })], CREAM[0], 0);
}
