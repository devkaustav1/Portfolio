/**
 * The stickers of the first loader: toys out of the town, drawn once with the site's own pen and written into index.html as
 * small pictures, so that they are there before any script is. Run it again after a change here or in src/core/toys.ts, and
 * tools/security.mjs after it.
 *   node tools/stickers.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../tests/bundle.mjs';

const { TOYS, COLORS, HALF, LOW, INK, shaded, letter, white, at, createSpace, disc, hole, move, rect, size, turnX, turnY, turnZ } = await bundle(`
  export { TOYS } from './src/core/toys.ts'; export { COLORS, HALF, LOW, shaded, letter, white } from './src/stage/blocks.ts';
  export { INK, at, createSpace, disc, hole, move, rect, size, turnX, turnY, turnZ } from './src/stage/space.ts';`);
const SIDE = 200, LINE = 6, RIM = 20, [YELLOW, RED, PINK, CREAM, BLUE] = COLORS.map((colour) => shaded(colour)), O = move(0, 0, 0), up = (y) => move(0, y, 0);

/** Takes down what the pen draws: one path for every colour in a row, and all of it once more as the pale edge around. */
function record(draw) {
  const parts = [], edge = []; let now = '', n = (v) => Math.round(v), whole = '';
  const add = (d, how) => { const last = parts[parts.length - 1]; if (last && last.how === how) last.d += d; else parts.push({ d, how }); };
  const g = {
    tight: false, fillStyle: '', strokeStyle: '', lineWidth: 1, beginPath() { now = ''; }, moveTo(x, y) { now += `M${n(x)} ${n(y)}`; whole = `${n(x)} ${n(y)}`; },
    lineTo(x, y) { const to = `${n(x)} ${n(y)}`; if (to !== whole) now += `L${to}`; whole = to; }, closePath() { now += 'Z'; whole = ''; },
    ellipse(x, y, a, b) { now += `M${n(x - a)} ${n(y)}a${n(a)} ${n(b)} 0 1 0 ${n(2 * a)} 0a${n(a)} ${n(b)} 0 1 0 ${n(-2 * a)} 0Z`; },
    fill(rule) { edge.push(now); add(now, `fill="${g.fillStyle}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}`); },
    stroke() { if (g.lineWidth >= 1) add(now, `fill="none" stroke="${g.strokeStyle}" stroke-width="${+g.lineWidth.toFixed(1)}"`); },
    sides(p, count, colour) { let d = ''; for (let i = 0; i < count * 8; i += 8) d += `M${n(p[i])} ${n(p[i + 1])}L${n(p[i + 2])} ${n(p[i + 3])}L${n(p[i + 4])} ${n(p[i + 5])}L${n(p[i + 6])} ${n(p[i + 7])}Z`; edge.push(d); add(d, `fill="${colour}" stroke="${colour}" stroke-width="1"`); },
    lines(p, count, width, colour) { let d = ''; for (let i = 0; i < count * 4; i += 4) d += `M${n(p[i])} ${n(p[i + 1])}L${n(p[i + 2])} ${n(p[i + 3])}`; add(d, `fill="none" stroke="${colour}" stroke-width="${+width.toFixed(1)}"`); }
  };
  draw(g);
  return `<path fill="#fffaf0" stroke="#fffaf0" stroke-width="${RIM}" d="${edge.join('')}"/>${parts.map(({ d, how }) => `<path ${how} d="${d}"/>`).join('')}`;
}
/** A toy of toys.ts, or one that is drawn like them, turned a little. */
const toy = (paint, tip = .42, turn = -.5, roll = 0, scale = 1) => record((g) => {
  const space = createSpace(g); space.look({ cx: SIDE / 2, cy: SIDE / 2, f: 400 * (SIDE / 2 - RIM / 2) / 38, dist: 400, tip: 0, x: 0, y: 0, z: 0 });
  white(0); paint(space.pen(at(turnX(tip), turnY(turn), turnZ(roll), size(scale)), LINE), LINE);
});
/** A block of the town, on its foot. */
const block = (i, c, d, middle, scale) => toy((k) => { const down = move(0, -middle, 0); LOW[i]({ draw: (m, ...a) => k.draw(at(down, m), ...a), solid: (m, ...a) => k.solid(at(down, m), ...a), box: (m, ...a) => k.box(at(down, m), ...a), can: (m, ...a) => k.can(at(down, m), ...a), ball: (x, y, ...a) => k.ball(x, y - middle, ...a) }, 0, c, d, .1); }, .42, -.5, 0, scale);
const word = (text, tones, ink) => toy((k) => {
  k.solid(O, [disc(33, 44)], 7, tones); k.draw(move(0, 0, 3.8), [disc(28, 40), hole(disc(26.5, 40))], ink, 0);
  [...text].forEach((c, i) => k.draw(at(move((i - (text.length - 1) / 2) * 12.6, 0, 3.9), size(1)), letter(c, 11, 20), ink, 0));
}, .2, -.25, .22);
const duck = record((g) => {
  const path = (points, fill, close = true) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = INK; g.lineWidth = LINE; g.stroke(); };
  const curve = (list, steps = 9) => list.flatMap((p, i) => { const q = list[(i + 1) % list.length], a = list[(i + list.length - 1) % list.length], b = list[(i + 2) % list.length]; return Array.from({ length: steps }, (_, j) => { const t = j / steps; return [0, 1].map((k) => .5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t ** 3)); }); });
  path(curve([[28, 108], [50, 122], [80, 112], [112, 100], [150, 116], [166, 146], [140, 176], [92, 182], [48, 166]]), '#ffd21f'); path(curve([[82, 134], [112, 128], [140, 138], [116, 160], [90, 154]]), '#ffe98a');
  path(curve([[106, 22], [140, 24], [160, 52], [152, 88], [118, 104], [84, 88], [78, 52]]), '#ffd21f'); path(curve([[150, 66], [178, 62], [190, 72], [174, 86], [148, 86]]), '#ef3f2f');
  path([[86, 46], [164, 46], [160, 66], [146, 72], [134, 64], [130, 54], [124, 64], [110, 72], [96, 66], [92, 54], [86, 54]], INK);
});
const football = record((g) => {
  const shape = (points, fill, w = LINE) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } };
  const on = (r, a) => [100 + Math.cos(a) * r, 100 + Math.sin(a) * r], turn = Math.PI * 2 / 5, first = -1.35; shape(disc(80, 44, 100, 100), '#fffdf7');
  for (let i = 0; i < 5; i++) { const a = first + i * turn; g.beginPath(); g.moveTo(...on(27, a)); g.lineTo(...on(56, a)); g.strokeStyle = INK; g.lineWidth = LINE; g.stroke(); shape([on(55, a), on(68, a - .3), on(79, a - .26), on(80, a), on(79, a + .26), on(68, a + .3)], INK, 0); }
  shape(Array.from({ length: 5 }, (_, i) => on(29, first + i * turn)), INK);
});
const eyes = (k) => { const m = move(0, 3, 25.4); for (const x of [-11, 11]) { k.draw(at(m, move(x, 4, 0)), [disc(8.5, 16)], '#fffdf7', LINE * .6); k.draw(at(m, move(x + 2.4, 3, .2)), [disc(4.2, 10)], INK, 0); } k.draw(at(m, move(0, -8, 0), size(9)), [HALF], INK, 0); };
/** From the tail to the head. */
const STICKERS = [
  toy(TOYS[5]), block(7, PINK, CREAM, 34), toy(TOYS[2]), word('ASAP', RED, '#fffaf0'), toy(TOYS[4]), block(9, BLUE, CREAM, 27, 1.02), toy(TOYS[1], .42, -.5, 0, 1.12), football, toy(TOYS[3]), duck,
  toy((k) => { k.box(O, 0, 0, 0, 52, 52, 50, YELLOW); eyes(k); }, .34, -.42)
];
const html = STICKERS.map((art) => `<b><svg viewBox="0 0 ${SIDE} ${SIDE}">${art}</svg></b>`).join('');
const page = new URL('../index.html', import.meta.url), old = readFileSync(page, 'utf8'), next = old.replace(/(<div id="train"[^>]*>).*?(<\/div>)/s, (_, a, b) => a + html + b);
if (process.argv[2]) writeFileSync(process.argv[2], html); else if (next === old && !old.includes(html)) throw new Error('index.html has no train'); else writeFileSync(page, next);
console.log(`${STICKERS.length} stickers, ${(html.length / 1024).toFixed(1)} KB`);
