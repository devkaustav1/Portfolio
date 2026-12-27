import { gsap, $, $$, calm, clamp } from '../../../_kit/common.js';
import { STOPS, TYPES, way, price, rupee } from './box.js';
import logo from '../../logo/logo.svg';
import full from '../../logo/full.svg';
$('.logo').innerHTML = full + logo; const q = new URLSearchParams(location.search), from = $('#from'), to = $('#to'), vol = $('#vol'), kg = $('#kg'), canvas = $('canvas'), c = canvas.getContext('2d');
const names = Object.entries(STOPS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join(''); from.innerHTML = to.innerHTML = names; from.value = STOPS[q.get('from')] ? q.get('from') : 'nhava'; to.value = STOPS[q.get('to')] ? q.get('to') : 'pune'; if (from.value === to.value) to.value = from.value === 'pune' ? 'delhi' : 'pune';
/* The smallest box that takes both the room and the weight. */
const fits = (v, w) => TYPES.findIndex(([, , room, most]) => v <= room && w <= most); const state = { fill: 0, len: 12.19, sum: 0 }; let type = 0, amount = 0;
function set(who) {
  if (from.value === to.value) { const l = Object.keys(STOPS); (who === from ? to : from).value = l.find((k) => k !== from.value); }
  const v = +vol.value, w = +kg.value; for (const r of [vol, kg]) r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'); $('#volo').textContent = `${v} m³`; $('#kgo').textContent = `${w.toLocaleString('en-IN')} kg`; vol.setAttribute('aria-valuetext', `${v} cubic metres`); kg.setAttribute('aria-valuetext', `${w} kilograms`);
  type = fits(v, w); const [name, , room, most] = TYPES[type], { km, days } = way(from.value, to.value); amount = price(km, type, w);
  $('#type').textContent = type ? `A ${name} box` : 'A shared box'; $('#left').textContent = type ? w / most > v / room ? `${Math.round(w / most * 100)}% of the weight used` : `${Math.round(v / room * 100)}% full` : 'You pay for your part only'; $('#days').textContent = `${km.toLocaleString('en-IN')} km, ${days === 1 ? 'one day' : days + ' days'}`;
  gsap.to(state, { fill: v, len: type === 2 ? 12.19 : 6.06, duration: calm ? 0 : .7, ease: 'power3.out', overwrite: 'auto', onUpdate: paint }); gsap.to(state, { sum: amount, duration: calm ? 0 : .6, ease: 'power2.out', onUpdate: () => { $('#sum').textContent = rupee(state.sum); } }); $('.said').hidden = true;
}
/* An open box, drawn from a corner; cartons drop in from the back. */
const U = .605, HIGH = 2.42, DEEP = 2.42;
function paint() {
  const W = canvas.clientWidth, H = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = W * d; canvas.height = H * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  const L = state.len, X = [.866, .36], Y = [-.62, .4], wide = L * X[0] + DEEP * -Y[0], high = L * X[1] + DEEP * Y[1] + HIGH, k = Math.min((W - 24) / wide, (H - 24) / high), ox = (W - wide * k) / 2 + DEEP * -Y[0] * k, oy = (H - high * k) / 2 + HIGH * k;
  const P = (x, y, z) => [ox + (x * X[0] + y * Y[0]) * k, oy + (x * X[1] + y * Y[1] - z) * k], face = (pts, fill, line = '#12191f', w = 1.4) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(...p))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } };
  face([[0, 0, 0], [L, 0, 0], [L, DEEP, 0], [0, DEEP, 0]], '#8b6f4e'); face([[0, 0, 0], [L, 0, 0], [L, 0, HIGH], [0, 0, HIGH]], '#aebfc9'); face([[0, 0, 0], [0, DEEP, 0], [0, DEEP, HIGH], [0, 0, HIGH]], '#96aab6');
  c.globalAlpha = .28; for (let x = .3; x < L; x += .3) face([[x, 0, 0], [x, 0, HIGH]], '', '#12191f', 1); for (let y = .3; y < DEEP; y += .3) face([[0, y, 0], [0, y, HIGH]], '', '#12191f', 1); c.globalAlpha = 1;
  const nx = Math.floor(L / U), per = 16, cells = nx * per, whole = type === 2 ? 57 : 28, n = Math.max(.5, state.fill / whole * cells);
  // column by column from the back wall, each column from the floor up
  const list = []; for (let i = 0; i < Math.ceil(n); i++) { const x = Math.floor(i / per), r = i % per; list.push([x, r % 4, Math.floor(r / 4), clamp(n - i)]); } list.sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2]);
  if (!type) for (let i = 0; i < (nx - 1) * per; i++) { const x = nx - 1 - Math.floor(i / per), r = i % per; if (x * per <= n + per) break; list.push([x, r % 4, Math.floor(r / 4), 1, 1]); } list.sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2]);
  for (const [x, y, z, a, other] of list) { const g = .03, x0 = x * U + g, x1 = (x + 1) * U - g, y0 = y * U + g, y1 = (y + 1) * U - g, z0 = z * U + (1 - a) * .7, z1 = z0 + U - g; c.globalAlpha = Math.min(1, a * 2); const [t, s, f] = other ? ['#dfe6e8', '#c3cfd4', '#d2dcdf'] : ['#e0ff4a', '#a9c714', '#cdf02a']; face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], t); face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], s); face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], f); } c.globalAlpha = 1;
  const edge = (a, b) => face([a, b], '', '#12191f', 3); edge([L, 0, 0], [L, 0, HIGH]); edge([L, 0, HIGH], [0, 0, HIGH]); edge([0, 0, HIGH], [0, DEEP, HIGH]); edge([0, DEEP, HIGH], [0, DEEP, 0]); edge([0, DEEP, 0], [L, DEEP, 0]); edge([L, DEEP, 0], [L, 0, 0]); c.globalAlpha = .5; edge([L, DEEP, 0], [L, DEEP, HIGH]); edge([L, DEEP, HIGH], [0, DEEP, HIGH]); edge([L, DEEP, HIGH], [L, 0, HIGH]); c.globalAlpha = 1;
}
[from, to, vol, kg].forEach((el) => el.addEventListener('input', () => set(el))); addEventListener('resize', paint); $('#book').addEventListener('click', () => { const s = $('.said'); s.hidden = false; s.focus(); });
document.fonts.ready.then(() => { state.fill = 0; set(); });
