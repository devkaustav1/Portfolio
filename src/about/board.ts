import { CREAM, K as BLACK, LOW, TALL, deep, letter, shaded, white } from '../stage/blocks';
import type { Paper } from '../stage/ink';
import { FLAT, INK, arc, at, clamp, createSpace, disc, hole, mix, move, rect, size, turnX, turnY, turnZ, type Pen, type Place, type Ring, type Tones } from '../stage/space';
import { drawHim, type Pose } from './him';
import { BALL, GOAL, ROUND, SPOT, type Kick } from './kick';
import { TABLE, type Pong } from './pong';
import { HIGH, SIDE, type Stack } from './stack';
import { GRASS, boards, corners, cup, lights, pitch as lawn, ticker } from './stadium';
import { props } from './trouble';

/**
 * The games of About stand side by side on one board without an end, made of the blocks of the landing. The camera goes from one to the next, and on the
 * way into Skills it draws back until the whole board is one small thing among the others there.
 */
export type Game = 0 | 1 | 2;
/** The story in three panels: the kid, the keeper, and the analyst. */
export const PONG: Game = 0, KICK: Game = 1, STACK: Game = 2, MANY = 3, ALL: Game[] = [0, 1, 2];
/** How far it is from one panel to another in the endless row, the short way round. */
export const ways = (from: number, to: number) => { const d = ((to - from) % MANY + MANY) % MANY; return d > MANY / 2 ? d - MANY : d; };
const PITCH = 940, CLOSE = 690, DEEP = 560, MID = -22, FLOORS = ['#ffd21f', GRASS, '#ff86b8'], SIGNS = [shaded('#ef3f2f'), shaded('#ffd21f'), shaded('#ffd21f')], PAPER = '#fffaf0', STEEL = '#141414', ORIGIN = move(0, 0, 0);
const Y = shaded('#ffd21f'), R = shaded('#ef3f2f'), B = shaded('#2f42ff'), P = shaded('#ff86b8'), GREEN = shaded('#27b85a'), LILAC = shaded('#b99af0'), NAVY = shaded('#1b2358'), STEELY = shaded('#c9c2d6'), WOOD = shaded('#e3a35c');
export const PARCELS = [shaded('#e3a35c'), Y, B, R, CREAM];
/** The colour itself lies on top, and only its sides are darker. */
const full = (colour: string): Tones => { const [, a, b] = shaded(colour); return [colour, a === colour ? b : a, b]; };
const { sin, cos, PI } = Math, TAU = PI * 2;

/* ---- The sign ---- */
interface Glyph { c: string; x: number; y: number; u: number; v: number; late: number; gone: boolean; w: number; h: number }
/** A line of solid letters. New words push the old ones down, letter by letter. */
export function createSign(tall: () => boolean) {
  let glyphs: Glyph[] = [], clock = 0; let text = '';
  return {
    get text() { return text; }, get glyphs() { return glyphs; },
    set(next: string, wait = 0) {
      if (next === text) return; text = next; glyphs.forEach((o, i) => { if (!o.gone) { o.gone = true; o.late = clock + i * .02; } });
      const rows = tall() ? next.split(' ') : [next], broad = tall() ? 100 : 80;
      rows.forEach((row, r) => { const pitch = Math.min(broad, 590 / row.length), w = pitch * .87, h = Math.min(tall() ? 112 : 104, w * 1.45); [...row].forEach((c, i) => { if (c !== ' ') glyphs.push({ c, x: (i - (row.length - 1) / 2) * pitch, y: (rows.length - 1 - r) * (h + 14), u: 0, v: 0, late: clock + wait + .12 + (i + r * 3) * .045, gone: false, w, h }); }); });
    },
    step(dt: number) { clock += dt; for (const o of glyphs) { const to = o.gone ? clock < o.late ? 1 : 0 : clock > o.late ? 1 : 0; o.v += ((to - o.u) * (o.gone ? 420 : 210) - o.v * (o.gone ? 34 : 14)) * dt; o.u = Math.max(0, o.u + o.v * dt); } glyphs = glyphs.filter((o) => !o.gone || o.u > .02 || clock < o.late); },
    hop(force: number) { glyphs.forEach((o, i) => { o.v += force * (.6 + .4 * sin(i * 2.4)); }); },
    settle() { for (const o of glyphs) o.u = o.gone ? 0 : 1; glyphs = glyphs.filter((o) => !o.gone); }
  };
}
export type Sign = ReturnType<typeof createSign>;

/* ---- The ball: twelve dark spots, the corners of an icosahedron ---- */
const GOLD = (1 + Math.sqrt(5)) / 2, SPOTS = [[0, 1, GOLD], [0, -1, GOLD], [1, GOLD, 0], [-1, GOLD, 0], [GOLD, 0, 1], [-GOLD, 0, 1]].flatMap(([a, b, c]) => [[a, b, c], [-a, -b, -c]]).map((v) => { const l = Math.hypot(...v); return v.map((n) => n / l); });
const FIVE = [disc(1, 5)];
/** A football, rolled `roll` towards the viewer and turned `side` about. */
export function football(k: Pen, x: number, y: number, z: number, r: number, roll: number, side = 0, sees: [number, number] = [.35, .94]) {
  k.ball(x, y, z, r, '#fffdf7', '#e3d2b8'); const m = at(turnY(side), turnX(roll));
  for (const [a, b, c] of SPOTS) {
    const n = [m[0] * a + m[1] * b + m[2] * c, m[4] * a + m[5] * b + m[6] * c, m[8] * a + m[9] * b + m[10] * c], out = n[1] * sees[0] + n[2] * sees[1]; if (out < .3) continue;
    let u = [n[2], 0, -n[0]]; const l = Math.hypot(u[0], u[2]) || 1; u = [u[0] / l, 0, u[2] / l]; const v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], s = r * .34, d = r * .94;
    k.draw([u[0] * s, v[0] * s, n[0] * s, x + n[0] * d, u[1] * s, v[1] * s, n[1] * s, y + n[1] * d, u[2] * s, v[2] * s, n[2] * s, z + n[2] * d], FIVE, INK, 0);
  }
}

export interface Bit { game: Game; x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; w: number; colour: string }
export interface Scene {
  t: number; /** Which game, as a number in between while the camera moves. */ at: number; /** How far the camera is up. */ up: number; /** From the page to the thing in Skills, 0 to 1, and where that hangs. */ k: number; card: { x: number; y: number; w: number; turn: number };
  /** How large the screen is on the sheet while that comes up, and where its middle is then. */ sheet: { s: number; x: number; y: number };
  /** Seconds since the board came. */ born: number; kick: Kick; pong: Pong; stack: Stack; him: Pose[]; signs: Sign[]; bits: Bit[]; active: Game; hop: number[]; /** What the hand has drawn for the ball: points of the picture, and how hard it is by now. */ swipe: { path: readonly (readonly number[])[]; power: number } | null; /** Shows how it is done. */ hint: number;
  /** The cup, what runs along the edge, and how much the ground shakes. */ cup: number; words: string; quake: number; /** How high he stands beside the tower. */ stand: number;
}
const BLUE_FLOOR = '#2f42ff', CIRCLE: Ring[] = [disc(62, 30), hole(disc(56, 30))], BOX: Ring[] = [rect(452, 150, 0, 77), hole(rect(440, 138, 0, 77))], DOT: Ring[] = [disc(1, 18)], LINES: Ring[] = [rect(4, TABLE.l * 2 - 8)], EDGE: Ring[] = [rect(TABLE.w * 2, TABLE.l * 2), hole(rect(TABLE.w * 2 - 9, TABLE.l * 2 - 9))];
const BLADE: Ring[] = [disc(31, 22)], CLOUD: Ring[] = [[...arc(23, -PI / 2, PI * .42, 7, 40, 2), ...arc(34, PI * .1, PI * .86, 9, 0, 18), ...arc(20, PI * .62, PI * 1.5, 7, -42, -1)]];

export function createBoard(g: Paper) {
  const w = createSpace(g), /** What does not lie on the board has a camera of its own: hands are looked up with the other one. */ apart = createSpace(g), L = { W: 0, H: 0, tall: false, u: 1, dist: 1150, tip: .34, cy: 0, y: 96, line: 1 }; let root: Place = ORIGIN, yaw = 0, pitch = PITCH, reachable = PITCH, rough = false, here = 1;
  const spot = (x: number, y: number, z: number) => { const m = at(root, move(x, y, z)); return w.see(m[3], m[7], m[11]); };
  const pen = (place: Place, line = L.line) => w.pen(at(root, place), line);
  const shadow = (k: Pen, x: number, z: number, a: number, b: number, colour: string) => k.draw(at(move(x + a * .25, .6, z - b * .1), FLAT, size(a, b, 1)), DOT, deep(colour), 0);
  const slots = [0, 1, 2], offset = (game: number) => (slots[game] - 1) * pitch;

  return {
    w, apart, L, /** Where a field is on the board. */ offset,
    layout(W: number, H: number, bar: number, top: number, /** How far the words reach that stand beside the sign. */ said = 0) {
      const tall = H > W * 1.05; Object.assign(L, { W, H, tall, tip: tall ? .7 : .34, dist: tall ? 1250 : 1150 }); const low = H < 480;
      // As large as the height and the width allow, between the buttons at the top and the line below.
      const from = top, to = H - bar - (low ? 48 : 108); w.look({ cx: 0, cy: 0, f: L.dist, dist: L.dist, tip: L.tip, x: 0, y: L.y, z: 0 });
      const a = w.see(0, tall ? 436 : 296, -240)[1], b = w.see(0, -34, 256)[1]; L.u = Math.min((to - from) / (b - a), W / (tall ? 590 : 760), said ? (W / 2 - said) / -w.see(-300, 200, -200)[0] : 9); L.cy = (from + to) / 2 - L.u * (a + b) / 2 + (to - from - L.u * (b - a)) * (tall ? .12 : .2); L.line = clamp(L.u * 1.35, .9, 2.4);
      // The next game shows a corner of itself, but its sign stays out of the picture: words stand there.
      reachable = Math.max(PITCH, W / (2 * L.u * .8) + 300);
    },
    /** What the camera has to do for this picture. */
    aim(s: Scene) {
      const e = s.k * s.k * (3 - 2 * s.k), { W } = L; pitch = mix(reachable, CLOSE, e); 
      // On the way into Skills the panel that is on and its neighbours are the whole board.
      for (const i of ALL) slots[i] = s.k ? 1 + ways(s.active, i) : i + MANY * Math.round((s.at - i) / MANY); here = s.k ? 1 + s.at - s.active : s.at; const X = (here - 1) * pitch * (1 - e), far = s.card.w / (CLOSE * 3 + 60), zoom = L.u * Math.pow(far / L.u, e), way = (L.u - zoom) / (L.u - far) || 0;
      yaw = s.card.turn * e - .5 * sin(PI * e) * e; root = turnY(yaw); rough = zoom < (s.k > .2 ? .5 : .4);
      w.look({ cx: s.sheet.x + (mix(W / 2, s.card.x, way) - W / 2) * s.sheet.s, cy: s.sheet.y + (mix(L.cy, s.card.y, way) + s.quake * L.u - L.H / 2) * s.sheet.s, f: zoom * mix(L.dist, 3600, e) * s.sheet.s, dist: mix(L.dist, 3600, e), tip: mix(L.tip, .5, e), x: X, y: mix(L.y + s.up, 60, e), z: 0 }); L.line = clamp(zoom * s.sheet.s * 1.35, .75, 2.4);
    },
    /** The point on the upright wall at `z` in a game, under a point of the picture. */
    wall(game: Game, x: number, y: number, z: number): [number, number] { const [X, V] = w.wall(x, y, z); return [X - offset(game), V]; },
    /** Where something of a game is on the picture. */
    seen: (game: Game, x: number, y: number, z: number) => spot(offset(game) + x, y, z),
    draw
  };

  /** Solid things on the ground come up one after another when the board arrives. */
  function rise(born: number, late: number) { const t = clamp((born - late) / .5); return t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; }

  function draw(s: Scene) {
    const e = s.k; { const k = pen(ORIGIN), grow = rise(s.born, 0); if (grow <= 0) return; const mid = (here - 1) * pitch, q = clamp(s.k / .15), a = mix(mid - 2.5 * pitch, -1.5 * pitch - 10, q), b = mix(mid + 2.5 * pitch, 1.5 * pitch + 10, q); k.box(ORIGIN, (a + b) / 2, -8 - 15 * grow, MID, b - a, 30 * grow, DEEP + 40, CREAM); }
    // From the sides towards the camera, so that nothing near is hidden by something further away.
    const order = ALL.filter((i) => !s.k || Math.abs(slots[i] - 1) < 1.5).sort((a, b) => Math.abs(slots[b] - here) - Math.abs(slots[a] - here));
    between(s); for (const game of order) { const x = offset(game), p = spot(x, 0, 0); if (p[0] + 420 * p[2] < 0 || p[0] - 420 * p[2] > L.W) continue; field(s, game, x); }
    for (const o of s.bits) { const m = spot(offset(o.game) + o.x, o.y, o.z), q = 7 * m[2], c = cos(o.a) * q, n = sin(o.a) * q, f = .35 + .65 * Math.abs(sin(o.w * s.t)); g.sides([m[0] - c - n * f, m[1] - n + c * f, m[0] + c - n * f, m[1] + n + c * f, m[0] + c + n * f, m[1] + n - c * f, m[0] - c + n * f, m[1] - n - c * f], 1, o.colour); }
  }
  /** Toys of the landing between the games. Which ones depends on the panel beside them. */
  function between(s: Scene) {
    const list: [boolean, number, number, number, string, string, number][] = []; for (let g = s.k ? 0 : Math.floor(s.at) - 1; g <= (s.k ? 1 : Math.floor(s.at) + 1); g++) {
      const x = g - .5, kind = ((((s.k ? g + s.active - 1 : g) % MANY) + MANY) % MANY) % 3; if (!kind) list.push([true, 1, x, -215, '#ef3f2f', '#ffd21f', .1], [false, 8, x, 60, '#ff86b8', '#ffd21f', .4]); else if (kind === 1) list.push([true, 0, x, -215, '#ffd21f', '#ef3f2f', .2], [false, 9, x, 70, '#2f42ff', '#ffd21f', .5]); else list.push([true, 1, x, -215, '#2f42ff', '#ff86b8', .3], [false, 7, x, 60, '#ff86b8', '#fffaf0', .6]);
    }
    white(0); for (const [high, kind, x, z, a, b, q] of list) { const X = x * pitch, m = spot(X, 0, z), up = rise(s.born, .3 + q); if (up < .02 || m[0] < -90 * m[2] || m[0] > L.W + 90 * m[2]) continue; if (high && L.H < 480) continue; const n = high ? 1.1 : 1.3; (high ? TALL : LOW)[kind](pen(at(move(X, -8, z), size(n, n * up, n))), s.t, shaded(a), shaded(b), q); }
  }
  function field(s: Scene, game: Game, X: number) {
    const here = move(X, 0, 0), k = pen(here), up = rise(s.born, .08), colour = FLOORS[game]; k.box(ORIGIN, 0, -4, MID, 640 * Math.max(.02, up), 8, DEEP * Math.max(.02, up), full(colour)); if (game === KICK) ticker(k, s.words, s.t, MID + (DEEP + 40) / 2 + 3, 604, s.k > .3 || rough); if (up < .9) return;
    if (game === KICK) kick(s, k, X); else if (game === PONG) pong(s, k, X); else stack(s, k, X);
  }
  /** Two masts, a girder, and the words on it. */
  function sign(s: Scene, X: number, game: Game, base: number, Z: number) {
    const up = rise(s.born, .25), h = base * up, half = 285; if (up <= 0) return;
    const line = (list: number[][]) => { g.beginPath(); for (const [x, y, x2, y2] of list) { const a = spot(X + x, y, Z), b = spot(X + x2, y2, Z); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.strokeStyle = STEEL; g.lineWidth = L.line * 1.5; g.stroke(); };
    const n = 6, step = half * 2 / n, list = [[-half, 0, -half, h], [half, 0, half, h], [-half - 14, h - 4, half + 14, h - 4], [-half, h - 26, half, h - 26]]; if (!rough) for (let i = 0; i < n; i++) list.push([-half + i * step, h - 26, -half + (i + .5) * step, h - 4], [-half + (i + .5) * step, h - 4, -half + (i + 1) * step, h - 26]); line(list);
    for (const o of s.signs[game].glyphs) if (o.u > .02) pen(at(move(X + o.x, h + o.y, Z), size(1, Math.min(1.25, o.u), 1))).solid(move(0, o.h / 2, 0), letter(o.c, o.w, o.h), 34, SIGNS[game]);
  }
  function kick(s: Scene, k: Pen, X: number) {
    const { kick: o } = s, b = o.ball, up = rise(s.born, .2); lawn(k, DEEP, MID); k.draw(at(move(0, .4, GOAL.z), turnX(PI / 2)), BOX, PAPER, 0); k.draw(at(move(0, .4, SPOT), FLAT), CIRCLE, PAPER, 0);
    boards(k, s.t, up, rough); sign(s, X, KICK, 176, GOAL.z - 76); if (!rough) { lights(k, 176 * up, GOAL.z - 72, s.t, up); corners(k, s.t, up); }
    // The net: a slanted back and two sides.
    const T = GOAL.h * up, F = GOAL.z - 50, N = rough ? 7 : 16, M = rough ? 3 : 7; g.beginPath(); const seg = (a: number[], c: number[]) => { const p = spot(X + a[0], a[1], a[2]), q = spot(X + c[0], c[1], c[2]); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
    const give = (x: number, y: number) => o.net.push ? o.net.push * Math.exp(-((x - o.net.x) ** 2 + (y - o.net.y) ** 2) / 4200) : 0, back = (x: number, v: number) => [x, T * (1 - v), mix(GOAL.z - 18, F, v) - give(x, T * (1 - v))]; const bent = Math.abs(o.net.push) > .6, rows = bent ? 5 : 1, cols = bent ? N : 1; for (let i = 0; i <= N; i++) { const x = mix(-GOAL.w, GOAL.w, i / N); for (let j = 0; j < rows; j++) seg(back(x, j / rows), back(x, (j + 1) / rows)); } for (let j = 0; j <= M; j++) { for (let i = 0; i < cols; i++) seg(back(mix(-GOAL.w, GOAL.w, i / cols), j / M), back(mix(-GOAL.w, GOAL.w, (i + 1) / cols), j / M)); for (const x of [-GOAL.w, GOAL.w]) seg(back(x, j / M), [x, T * (1 - j / M), GOAL.z]); }
    g.globalAlpha = .55; g.strokeStyle = INK; g.lineWidth = L.line * .6; g.stroke(); g.globalAlpha = 1;
    const inNet = b.z < GOAL.z - 6; if (inNet) ball(); for (const x of [-GOAL.w - 5, GOAL.w + 5]) k.box(ORIGIN, x, T / 2, GOAL.z, 10, T, 10, CREAM); k.box(ORIGIN, 0, T + 5, GOAL.z, GOAL.w * 2 + 20, 10, 10, CREAM);
    if (o.trail.length > 3) streak(X, o.trail, BALL, '#fffdf7'); const him = s.him[KICK]; shadow(k, him.x, him.z, 46, 22, FLOORS[1]); drawHim(k, him, s.t, yaw, rough);
    // Five blocks for five shots.
    for (let i = 0; i < ROUND; i++) { const done = o.shots[i], y = s.hop[i] || 0, x = L.tall ? 96 + i * 28 : 178 + i * 30; k.box(ORIGIN, x, 12 + y, 222, 24, 24, 24, done === undefined ? CREAM : done ? Y : BLACK); if (done !== undefined && !rough) { const m = move(x, 12 + y, 234.4); if (done) { k.draw(at(m, move(-5, 3, 0), size(2.4)), DOT, INK, 0); k.draw(at(m, move(5, 3, 0), size(2.4)), DOT, INK, 0); k.draw(at(m, move(0, -4, 0)), [rect(9, 2.4)], INK, 0); } else for (const a of [.78, -.78]) k.draw(at(m, turnZ(a)), [rect(14, 3)], PAPER, 0); } }
    cup(k, -150, 190, s.cup, s.t); if (!inNet) ball();
    // Until the first shot: dots that show how a bent one goes.
    if (s.hint > .02 && !s.k) for (let i = 0; i < 9; i++) { const q = ((i + s.t * 1.6) % 9 + .6) / 9.6, r = 5.4 * s.hint * Math.min(1, q * 5, (1 - q) * 6); if (r > 1.6) k.draw(at(move(150 * q - 95 * 4 * q * (1 - q), BALL + (92 - BALL) * q + 60 * q * (1 - q), mix(SPOT, GOAL.z, q)), size(r)), DOT, '#ffd21f', 1.2); }
    if (s.swipe && !s.k) drawn(s.swipe);
    function ball() { const hop = o.phase === 'aim' && !s.swipe ? Math.max(0, sin(s.t * 2.2)) ** 4 * 9 : 0; shadow(k, b.x, b.z, BALL * 1.1, BALL * .7, FLOORS[1]); football(k, b.x, b.y + hop, b.z, BALL, b.roll * -1, .5 + b.side * o.time * 9); }
  }
  /** Where a ball has just been. */
  function streak(X: number, trail: number[][], r: number, colour: string) {
    const n = trail.length; if (n < 3) return; g.globalAlpha = .75; g.strokeStyle = colour; let a = spot(X + trail[0][0], trail[0][1], trail[0][2]);
    for (let i = 1; i < n; i++) { const b = spot(X + trail[i][0], trail[i][1], trail[i][2]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = Math.max(.5, r * 1.5 * b[2] * i / n); g.stroke(); a = b; } g.globalAlpha = 1;
  }
  /** What the hand draws: thin where it began, thick where it is, and redder the harder it gets. */
  function drawn({ path, power }: { path: readonly (readonly number[])[]; power: number }) {
    const n = path.length, wide = 4 + 7 * L.u; if (n < 2) return; for (const [more, colour] of [[L.line * 2.4, INK], [0, power > .9 ? '#ef3f2f' : power > .45 ? '#ffd21f' : PAPER]] as const) { g.strokeStyle = colour; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(path[i - 1][0], path[i - 1][1]); g.lineTo(path[i][0], path[i][1]); g.lineWidth = wide * (.3 + .7 * i / n) + more; g.stroke(); } }
    const [x, y] = path[n - 1], [u, v] = path[Math.max(0, n - 5)], a = Math.atan2(y - v, x - u), r = wide * 1.7; g.beginPath(); for (const [d, q] of [[r, 0], [r, 2.3], [r * .2, PI], [r, -2.3]]) g.lineTo(x + cos(a + q) * d, y + sin(a + q) * d); g.closePath(); g.fillStyle = power > .9 ? '#ef3f2f' : power > .45 ? '#ffd21f' : PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = L.line * 1.2; g.stroke();
  }
  function pong(s: Scene, k: Pen, X: number) {
    const o = s.pong, b = o.ball, up = rise(s.born, .2), h = TABLE.y * up; sign(s, X, PONG, 176, -270); const him = s.him[PONG]; shadow(k, him.x, him.z, 46, 22, FLOORS[0]); drawHim(k, him, s.t, yaw, rough);
    const ball = () => { if (o.trail.length > 4 && (b.how === 'smash' || b.how === 'top' || Math.abs(b.bend) > 60)) streak(X, o.trail, 8, b.how === 'smash' ? '#ef3f2f' : '#fffdf7'); if (o.phase === 'done' && b.y < 9) { k.ball(b.x, b.y, b.z, 8.5, '#fffdf7', '#e3d2b8'); return; } const on = Math.abs(b.x) < TABLE.w && Math.abs(b.z) < TABLE.l; if (on || Math.abs(b.x) < 312 && Math.abs(b.z + 22) < 272) k.draw(at(move(b.x + 5, (on ? TABLE.y : 0) + .8, b.z), FLAT, size(8, 5, 1)), DOT, on ? deep(BLUE_FLOOR) : deep(FLOORS[0]), 0); k.ball(b.x, b.y, b.z, 8.5, '#fffdf7', '#e3d2b8'); };
    const behind = b.z < -TABLE.l; if (behind) ball(); k.draw(at(move(26, .5, 0), FLAT), [rect(TABLE.w * 2, TABLE.l * 2)], deep(FLOORS[0]), 0);
    for (const z of [-TABLE.l + 26, TABLE.l - 26]) for (const x of [-TABLE.w + 20, TABLE.w - 20]) k.box(ORIGIN, x, h / 2, z, 14, h, 14, CREAM);
    k.box(ORIGIN, 0, h - 6, 0, TABLE.w * 2, 12, TABLE.l * 2, B); const top = at(move(0, h + .3, 0), FLAT); k.draw(top, EDGE, PAPER, 0); k.draw(top, LINES, PAPER, 0);
    const half = b.z < 0 && !behind; if (half) ball();
    // The net.
    g.beginPath(); const n = rough ? 8 : 18, H = TABLE.y + TABLE.net; for (let i = 0; i <= n; i++) { const x = X + mix(-TABLE.w - 8, TABLE.w + 8, i / n), a = spot(x, TABLE.y, 0), c = spot(x, H, 0); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } for (const y of [TABLE.y + 6, TABLE.y + 13]) { const a = spot(X - TABLE.w - 8, y, 0), c = spot(X + TABLE.w + 8, y, 0); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } g.globalAlpha = .6; g.strokeStyle = INK; g.lineWidth = L.line * .6; g.stroke(); g.globalAlpha = 1;
    k.box(ORIGIN, 0, H, 0, TABLE.w * 2 + 16, 5, 4, CREAM); for (const x of [-TABLE.w - 9, TABLE.w + 9]) k.box(ORIGIN, x, TABLE.y + 8, 0, 6, 30, 8, BLACK);
    const over = Math.abs(o.me.x) < TABLE.w && o.me.z < TABLE.l; if (!s.k) k.draw(at(move(o.me.x + 8, (over ? TABLE.y : 0) + .7, o.me.z), FLAT, size(24, 9, 1)), DOT, over ? deep(BLUE_FLOOR) : deep(FLOORS[0]), 0); if (!half && !behind && b.z < o.me.z) ball();
    if (!s.k) { const swing = Math.max(0, 1 - o.me.hit / .24), how = o.me.how, far = how === 'smash' ? 54 : how === 'top' ? 34 : how === 'back' ? 12 : 24, m = at(move(o.me.x, o.me.y + (how === 'top' ? 26 * swing : how === 'smash' ? -22 * swing : 0), o.me.z + 8 - swing * far), turnZ(clamp(-o.me.x / 420, -.35, .35)), turnX(-.25 - swing * (how === 'smash' ? 1.05 : how === 'top' ? .8 : how === 'back' ? -.75 : .5))); k.box(m, 0, -42, 0, 12, 30, 9, WOOD); k.solid(m, BLADE, 8, R, { top: '#ef3f2f' }); }
    if (!half && !behind && b.z >= o.me.z) ball();
  }
  /** What there is up there: clouds, and in the end the moon. */
  function sky(s: Scene, k: Pen) {
    if (s.up < 60 || s.k) return; const drift = sin(s.t * .3) * 14;
    for (const [x, y, n] of [[-430, 520, 1.1], [420, 640, 1.3], [-400, 830, 1.25], [440, 960, 1], [-450, 1090, .9]]) { const [, p] = spot(offset(STACK) + x, y, -240); if (p < -90 || p > L.H + 90) continue; const m = at(move(x + drift * Math.sign(x), y, -240), size(n)); k.solid(m, CLOUD, 30, CREAM); }
    const m = at(move(410, 1180, -240), turnZ(-.25 + sin(s.t) * .05)); if (spot(offset(STACK) + 410, 1120, -240)[1] > -40) { k.solid(m, [disc(56, 26)], 22, Y); for (const [a, b, r] of [[-22, 20, 9], [20, -26, 12], [28, 14, 6]]) k.draw(at(m, move(a, b, 11.4)), [disc(r, 14)], '#e0a913', 0); }
  }
  function stack(s: Scene, k: Pen, X: number) {
    const o = s.stack, up = rise(s.born, .2); sky(s, k); sign(s, X, STACK, 176 + s.up, -220); const him = s.him[STACK], X0 = L.tall ? -168 : -236; if (s.stand > 1) k.box(ORIGIN, X0, s.stand / 2, him.z, 74, s.stand, 60, CREAM); else shadow(k, him.x, him.z, 46, 22, FLOORS[2]); drawHim(k, him, s.t, yaw, rough);
    k.draw(at(move(30, .5, -8), FLAT), [rect(SIDE + 30, SIDE + 20)], deep(FLOORS[2]), 0); for (const z of [-46, 0, 46]) k.box(ORIGIN, 0, 4, z, SIDE + 18, 8, 16, WOOD); k.box(ORIGIN, 0, 11, 0, SIDE + 22, 6, SIDE + 22, WOOD);
    const parcel = (x: number, y: number, z: number, wide: number, long: number, n: number, m: Place = ORIGIN, v = 1) => { const c = PARCELS[n % 5], q = at(m, move(x, 14 + y, z), size(1, v, 1)); k.box(q, 0, HIGH / 2, 0, wide, HIGH - 1, long, c); if (rough) return; const tape = n % 5 === 4 ? '#ffc9de' : c[0] === PARCELS[0][0] ? '#fbf3e4' : c[2]; if (wide > 24) k.draw(at(q, move(0, HIGH / 2, long / 2 + .3)), [rect(Math.min(16, wide * .3), HIGH - 2)], tape, 0); if (wide > 24) k.draw(at(q, move(0, HIGH - .3, 0), FLAT), [rect(Math.min(16, wide * .3), long - 1)], tape, 0); if (wide > 60) k.draw(at(q, move(wide / 2 - 17, HIGH / 2 - 1, long / 2 + .4)), [rect(20, 13)], '#fffdf7', .8); };
    for (const c of o.scraps) if (c.z < 0 || c.x < -40) parcel(0, 0, 0, c.w, c.d, c.n, at(move(c.x, c.y, c.z), turnZ(-c.turn * Math.sign(c.vx)), turnX(c.turn * Math.sign(c.vz))));
    let from = 0; while (from < o.tower.length - 1 && spot(X, from * HIGH + 44, 60)[1] > L.H + 30) from++; o.tower.forEach((c, i) => { if (i < from) return; const last = i === o.tower.length - 1, q = last ? 1 - .16 * Math.exp(-o.since * 9) * cos(o.since * 26) : 1; parcel(c.x, i * HIGH, c.z, c.w, c.d, c.n, ORIGIN, i ? q : up); });
    if (o.phase === 'play' && s.k < .3) { const y = o.tower.length * HIGH, c = o.next; parcel(c.x, y + 3, c.z, c.w, c.d, c.n); }
    for (const c of o.scraps) if (!(c.z < 0 || c.x < -40)) parcel(0, 0, 0, c.w, c.d, c.n, at(move(c.x, c.y, c.z), turnZ(-c.turn * Math.sign(c.vx)), turnX(c.turn * Math.sign(c.vz))));
    if (o.phase === 'trouble' && !s.k) props(o.level, o.show, k, X0, s.stand, him.z, L.tall ? 96 : 146, L.tall ? 176 : 222);
  }
}
export type Board = ReturnType<typeof createBoard>;
