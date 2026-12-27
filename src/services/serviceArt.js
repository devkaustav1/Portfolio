import { BLUE as B, BOLD, CREAM as W, INK as K, LIME, PINK as P, RED as R, YELLOW as Y, at as put, box as fill, dot as spot, face, flower as bloom, line, word } from '../core/flat';
import { app } from '../core/logos';
/** The four services. Each is one flat picture that goes from 0 to 1: by itself while scrolling, and by the mouse when it is there. */
let g, t;
// The visitor's hand (hands.ts), and how far it leads: 0 leaves everything as it plays by itself.
let H = null, N = 0, carried = [];
const SPARKS = [W, K, '#18aaff', P];
const mix = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const e = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const pop = (x) => e(x * 4) * (1 + .12 * Math.sin(15 * x) * Math.exp(-3 * Math.max(0, x)));
const box = (...a) => fill(g, ...a), dot = (...a) => spot(g, ...a), at = (...a) => put(g, ...a);
/** Every click gives the next colour. */
const hue = (list) => list[(H ? H.clicks : 0) % list.length], ring = () => H ? 1 + (H.boing - 1) * .45 : 1;
/** Where a face has to look to see the mouse. */
const look = (x, y, far) => { if (!H || N < .01) return [0, 0]; const X = H.x - x, Z = H.y - y, d = Math.hypot(X, Z) || 1, k = Math.min(1, d / 160) * far * N / d; return [X * k, Z * k]; };

/** An app that floats beside the picture and can be picked up and thrown. The higher `depth`, the nearer it is. */
function tool(i, x, y, size, depth, late, u) {
  const id = 'tool' + i, s = pop(u - late), draw = () => {
    const o = H ? H.piece(id) : { x: 0, y: 0, r: 0 }, dx = o.x + (H ? (H.x - 370) * depth * N : 0), dy = o.y + (H ? (H.y - 370) * depth * N : 0) + Math.sin(t * 1.3 + i * 2) * 7;
    if (H && s > .5) H.put(id, x + dx, y + dy, size, size);
    at(x + dx, y + dy, s, o.r + (i % 2 ? .1 : -.1) + Math.sin(t * .9 + i) * .04, () => {
      const hot = H && H.hot === id; g.save(); g.scale(size / 100, size / 100); app(g, i); g.restore();
      if (hot) frame(-size / 2 - 7, -size / 2 - 7, size + 14, size + 14, '#18aaff', 3, 10);
    });
  };
  // One that is carried around, or on its way back, passes in front of everything.
  if (H && Math.hypot(H.piece(id).x, H.piece(id).y) > 3) carried.push(draw); else draw();
}
/** A selection, with its four handles. */
function frame(x, y, w, h, colour, thick, knob) { g.strokeStyle = colour; g.lineWidth = thick; g.strokeRect(x, y, w, h); for (const a of [x, x + w]) for (const b of [y, y + h]) { g.fillStyle = 'white'; g.fillRect(a - knob / 2, b - knob / 2, knob, knob); g.strokeRect(a - knob / 2, b - knob / 2, knob, knob); } }
const TIP = new Path2D('M0 0L10 42L18 26L37 23Z');
function pointer(x, y, name, f) { at(x, y, 1, 0, () => { g.fillStyle = f; g.fill(TIP); g.strokeStyle = 'white'; g.lineWidth = 2.5; g.stroke(TIP); const dx = x > 620 ? -94 : 20; box(dx, 33, 92, 32, f, 5); word(g, name, dx + 46, 55, 16, 'white', 'center', BOLD); }); }
function note(text) { g.font = BOLD(21); const w = g.measureText(text).width + 44; box(370 - w / 2, 640, w, 46, K, 23); word(g, text, 370, 670, 21, W, 'center', BOLD); }
/** How far the mouse has gone across. */
const across = () => lim(H ? (H.x - 110) / 520 : 0, 0, 1);

/** "Can you make it pop?" The flower leaves its phone. */
function phone(v) {
  const s = mix(.88, 2.1, v) * ring(), x = mix(370, 345, v), y = mix(374, 300, v);
  at(370, 370, 1, .07 * v, () => {
    box(-146, -292, 292, 584, K, 50); box(-133, -279, 266, 558, W, 38); box(-34, -264, 68, 17, K, 9);
    word(g, 'GOOD DAY!', 0, -168, 78, K, 'center'); box(-112, -142, 224, 262, hue([Y, LIME, '#a8ccff', P]), 26);
    box(-112, 146, 132, 14, K, 7); box(-112, 176, 224, 62, K, 31); g.fillStyle = W; g.beginPath(); g.moveTo(-8, 193); g.lineTo(18, 207); g.lineTo(-8, 221); g.fill();
  });
  if (v > .02) [[-290, 90, 26, LIME], [236, -262, 20, W], [250, 60, 34, Y], [-190, -270, 16, '#18aaff'], [40, 296, 22, R]].forEach(([a, b, r, f], i) => { const k = e((v - .12 - i * .05) / .6); dot(370 + a * k, 370 + b * k + Math.sin(t * 1.4 + i) * 6 * k, r * k, f); });
  bloom(g, x, y, s, t * .25 + v * 2, hue([P, R, Y, LIME]), look(x, y, 12));
}
/** "Can you make it 69.69% bigger?" The window is drawn wider, and the page in it finds its new layout. */
function page(v) {
  const w = 318 * (1 + .6969 * v), h = mix(478, 400, v), x = 370 - w / 2, y = 366 - h / 2, z = mix(134, 176, v);
  box(x, y, w, h, W, 26); [R, Y, '#0acf83'].forEach((c, i) => dot(x + 28 + i * 23, y + 28, 7.5, c)); if (v > .1) { g.globalAlpha = e((v - .1) / .4); box(x + 116, y + 19, w - 140, 18, '#e8e0d2', 9); g.globalAlpha = 1; }
  g.save(); g.beginPath(); g.roundRect(x + 13, y + 55, w - 26, h - 68, 15); g.clip(); g.fillStyle = B; g.fillRect(x, y, w, h);
  word(g, 'NEW', x + 34, y + 55 + z * .92, z, W); word(g, 'DROP', x + 34, y + 55 + z * 1.76, z, W);
  const X = x + w * mix(.52, .785, e(v * 1.3)), Z = y + mix(h - 100, 55 + (h - 68) / 2, e((v - .15) / .7)); bloom(g, X, Z, mix(.76, 1, v) * ring(), t * .3 + v * 3, hue([Y, LIME, P, W]), look(X, Z, 10)); g.restore();
  frame(x - 13, y - 13, w + 26, h + 26, B, 4, 17); return [x + w + 13, y + h + 13];
}
/** "Faster, but also slower?" A line with a loop, and a ball that has the speed its height gives it. */
const RIDE = (() => {
  const p = [], curve = (a, b, c, d) => { for (let i = 0; i < 160; i++) { const u = i / 160, v = 1 - u; p.push([0, 1].map((k) => a[k] * v * v * v + 3 * b[k] * v * v * u + 3 * c[k] * v * u * u + d[k] * u * u * u)); } };
  curve([48, 150], [170, 150], [110, 594], [370, 594]); for (let i = 0; i < 260; i++) { const a = Math.PI / 2 - i / 260 * Math.PI * 2; p.push([370 + Math.cos(a) * 124, 470 + Math.sin(a) * 124]); } curve([370, 594], [630, 594], [556, 310], [692, 310]); p.push([692, 310]);
  const way = new Path2D(); p.forEach((q, i) => way[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
  const time = [0], far = [0]; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); far.push(far[i - 1] + d); time.push(time[i - 1] + d / Math.sqrt(26 + Math.max(0, p[i][1] - 128))); }
  const end = time[time.length - 1], R0 = 46;
  return { way, R0, at(u) { const goal = lim(u, 0, 1) * end; let a = 1, b = p.length - 1; while (a < b) { const m = (a + b) >> 1; if (time[m] < goal) a = m + 1; else b = m; } const q = p[a], o = p[a - 1], k = lim((goal - time[a - 1]) / (time[a] - time[a - 1]), 0, 1), dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy); return [o[0] + dx * k + dy / d * (R0 + 11), o[1] + dy * k - dx / d * (R0 + 11), (far[a - 1] + d * k) / R0]; } };
})();
function loop(v) {
  line(g, RIDE.way, B, 23); const u = mix(.03, .97, v), f = hue([P, R, B, K]);
  // Where it has just been: far apart where it is fast.
  for (let i = 5; i > 0; i--) if (u - i * .028 > .03) { const [x, y] = RIDE.at(u - i * .028); g.globalAlpha = .34 - i * .055; dot(x, y, RIDE.R0, f); } g.globalAlpha = 1;
  const [x, y, a] = RIDE.at(u); at(x, y, ring(), a % (Math.PI * 2), () => { dot(0, 0, RIDE.R0, f); face(g, f === K ? W : K); });
}
/** "Can we make the logo bigger?" A brand board, on which the logo needs more and more room. */
function board(v) {
  const w = mix(556, 604, v), h = mix(470, 506, v), x = 370 - w / 2, y = 366 - h / 2, gap = 12, wide = mix(.5, .9, v), high = mix(.6, .87, v), a = w * wide - gap / 2, b = h * high - gap / 2, r = 24;
  const tile = (X, Z, W0, H0, f, draw) => { if (W0 < 4 || H0 < 4) return; g.save(); g.beginPath(); g.roundRect(X, Z, W0, H0, Math.min(r, W0 / 2, H0 / 2)); g.clip(); g.fillStyle = f; g.fillRect(X, Z, W0, H0); if (draw) draw(X + W0 / 2, Z + H0 / 2, W0, H0); g.restore(); };
  const X = x + a + gap, side = w - a - gap, Z = y + b + gap, foot = h - b - gap, half = (b - gap) / 2, third = (w - 2 * gap) / 3;
  tile(X, y, side, half, W, (cx, cy, q, p) => { const z = Math.min(p * .86, q * 1.05); word(g, 'Aa', cx, cy + z * .35, z, K, 'center'); });
  tile(X, y + half + gap, side, half, B, (cx, cy, q, p) => { const z = Math.min(p, q * .95), up = q < p; for (let i = 0; i < 3; i++) dot(cx + (up ? 0 : (i - 1) * z * .3), cy + (up ? (i - 1) * z * .8 : 0), z * (up ? .3 : .22), [P, Y, W][i]); });
  tile(x, Z, third, foot, P); tile(x + third + gap, Z, third, foot, K, (cx, cy, q, p) => { const z = Math.min(p * .62, q * .4); word(g, 'HELLO!', cx, cy + z * .35, z, LIME, 'center'); }); tile(x + 2 * (third + gap), Z, third, foot, Y, (cx, cy, q, p) => { for (let i = -4; i < 5; i++) for (let k = -2; k < 3; k++) dot(cx + i * 26 + (k % 2 ? 13 : 0), cy + k * 26, 6, K); });
  // The logo itself: the mark and its name, as large as its tile allows.
  tile(x, y, a, b, W, (cx, cy, q, p) => { const s = Math.min(q / 300, p / 300) * ring(), up = 34 * s; bloom(g, cx, cy - up, .98 * s, t * .3 + v * 3, hue([P, B, R, Y]), look(cx, cy, 10)); word(g, 'OH, DAISY', cx, cy + 124 * s, 74 * s, K, 'center'); });
  frame(x - 2, y - 2, a + 4, b + 4, B, 4, 15); return [x + a + 2, y + b + 2];
}

/** How far the demonstration has got, from 0 to 1. */
let done = 0;
const PLAY = [
  (u) => { const v = mix(e((u - 1.15) / 1), across(), N); tool(0, 72, 136, 100, .05, .55, u); phone(v); done = v; tool(3, 652, 596, 96, .07, .75, u); pointer(mix(mix(570, 520, e((u - 1.1) / .8)), lim(H ? H.x + 64 : 0, 10, 690), N * .9), mix(150 + 40 * e((u - 1.1) / .8), lim(H ? H.y + 46 : 0, 10, 660), N * .9), 'Client', R); },
  // The window is as wide as the mouse is far from its middle.
  (u) => { const v = mix(e((u - 1) / 1.1), lim(H ? (Math.abs(H.x - 370) - 60) / 250 : 0, 0, 1), N), [x, y] = page(v); done = v; tool(0, 78, 112, 92, .05, .5, u); tool(1, 92, 632, 88, .07, .7, u); if (u > .95) pointer(x, y, 'Kaustav', B); note(`Scale ${(100 + 69.69 * v).toFixed(2)}%`); },
  // Fast, slow round the loop, and fast again.
  (u) => { const v = mix(e((u - .5) / 2.4) * .4 + lim((u - .5) / 2.4, 0, 1) * .6, across(), N); tool(2, 560, 142, 104, .05, .45, u); loop(v); done = v; note(`${(v * 2.4).toFixed(2)} s`); },
  (u) => { const v = mix(.2 * e((u - 1) / .3) + .3 * e((u - 1.85) / .32) + .5 * e((u - 2.7) / .47), across(), N), [x, y] = board(v); done = v; tool(1, 66, 630, 84, .05, .5, u); tool(3, 652, 92, 84, .07, .7, u); if (u > .95) pointer(x, y, 'Kaustav', B); }
];

/** Draws on 740 by 740, whatever the canvas measures. */
export function drawServiceDemo(ctx, index, seconds, progress, hand) {
  g = ctx; t = seconds; H = hand || null; N = H ? H.near : 0; carried = [];
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.scale(g.canvas.width / 740, g.canvas.width / 740);
  PLAY[index](Math.max(0, progress)); carried.forEach((draw) => draw());
  if (H) for (const s of H.sparks) at(s.x, s.y, 1 - (s.age / .9) ** 3, s.age * 7, () => box(-s.r, -s.r / 2, s.r * 2, s.r, SPARKS[s.hue % 4], s.hue % 3 ? 2 : s.r / 2));
  g.restore(); return done;
}
