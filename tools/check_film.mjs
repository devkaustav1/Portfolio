// Draws every moment of the translated film onto a pen that only writes down what it is told.
// Used by check_film.py:  node tools/check_film.mjs OUT_DIR FILM
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dice, spline, mod } from '../src/film/numbers.ts';

let m = [1, 0, 0, 1, 0, 0], stack = [], points = [], numbers = [], words = [];
const times = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const on = (x, y) => points.push(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]);
const say = (word) => { words.push(word + ':' + points.length); numbers.push(...points); };
// Rounded to a billionth on both sides: a paper whose flight starts over at exactly this moment must not depend on the last digit.
const rounded = (rows) => { const at = spline(rows); return (x) => at(x).map((v) => Math.round(v * 1e9) / 1e9); };
const pen = {
  dice, spline: rounded, mod, half: 'half', fine: 'fine',
  whole: (v) => { const r = Math.round(v); return Math.abs(v % 1) === .5 && r % 2 ? r - 1 : r; },
  g(x = 0, y = 0, r = 0, z = 1, h = z) { stack.push(m); const a = r * Math.PI / 180; m = times(times(times(m, [1, 0, 0, 1, x, y]), [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]), [z, 0, 0, h, 0, 0]); },
  back() { m = stack.pop(); }, stretch(x, y) { m = times(m, [x, 0, 0, y, 0, 0]); },
  moveTo: on, lineTo: on, curveTo(...v) { for (let i = 0; i < 6; i += 2) on(v[i], v[i + 1]); }, closePath() {},
  paint(f = '#0b0b0f', l = null, w = 2) { if (f) say('f' + f.replace('#', '')); if (l) { points.push(w, m[0], m[1], m[2], m[3]); say('s' + l.replace('#', '')); } points = []; },
  clip() { say('c'); points = []; },
  rect(x, y, w, h, ...p) { on(x, y); on(x + w, y); on(x + w, y + h); on(x, y + h); pen.paint(...p); },
  full(f) { pen.rect(-2500, -2500, 6280, 5720, f); },
  ell(x, y, a, b, ...p) { if (a <= 0 || b <= 0) return; on(x, y); on(x + a, y); on(x, y + b); if (p[0] !== null || p[1]) pen.paint(...p); },
  pol(p, ...q) { for (const [x, y] of p) on(x, y); pen.paint(...q); },
  line(p, f = '#0b0b0f', w = 2) { for (const [x, y] of p) on(x, y); pen.paint(null, f, w); },
  path(d, ...p) { const v = d.match(/-?[\d.]+/g).map(Number); for (let i = 0; i < v.length; i += 2) on(v[i], v[i + 1]); pen.paint(...p); },
  label(x, y, h, text, f = '#0b0b0f') { on(x, y); points.push(h); say('t' + f.replace('#', '') + text.replaceAll(' ', '_').replaceAll(':', ';')); points = []; },
  outline(draw) { say('o'); draw(); say('e'); }
};
const { drawings } = await import(pathToFileURL(process.argv[3])), film = drawings(pen), LAYERS = ['behind', 'props', 'figure', 'front'], out = process.argv[2], frames = [];
for (let j = 0; j < 72; j++) frames.push([j, true]);
for (let j = 0; j < 552; j++) frames.push([j, false]);
const index = [], all = [];
for (const [j, loop] of frames) for (const layer of LAYERS) {
  film.at(j, loop); numbers = []; words = []; film[layer]();
  if (stack.length) throw new Error(`frame ${j} ${layer}: ${stack.length} places left open`);
  index.push([j, loop, layer, words.join(' '), numbers.length]); all.push(Float64Array.from(numbers));
}
writeFileSync(out + '/film.json', JSON.stringify(index)); writeFileSync(out + '/film.bin', Buffer.concat(all.map((a) => Buffer.from(a.buffer))));
