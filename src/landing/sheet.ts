import { turned } from '../film/air';
import type { Camera } from '../film/cameras';
import { COLORS, FLOORS, LETTER_H, LOW, TALL, blend, letter, shaded, white } from '../stage/blocks';
import { reach, shadeFloor, touches, type Shade } from '../stage/ground';
import type { Picture } from '../stage/ink';
import type { Projector } from '../stage/projector';
import { FLAT, INK, at, clamp, createSpace, mix, move, size, soft, type Point } from '../stage/space';

/**
 * The landing. The floor is a grey spreadsheet. Wherever he flies, the flat cells spring up and become a playground,
 * and behind him they turn back into numbers. The pointer wakes the cells under it as well; he falls by himself and only leans a little to its side.
 * Scrolling opens a shaft under him and he falls into the dark, which is where the film of the first fall begins.
 */
const Q = 64, PAGE = '#f1eee8', EMPTY = '#f5f3ee', RULE = '#d2cdc4', HEAD = '#e2ded6', HEAD_RULE = '#b9b3a8', NAME = '#2f42ff', HOLE = '#ef3f2f', DARK = '#242424';
const WORDS = ['1,204', '0.00', 'N/A', '#REF!', 'TOTAL', 'Q3', '12.5%', 'TBD', '4,096', 'Draft', 'FYI', 'ASAP', '98.1', 'VAT 18%', 'Sync?', '42', '=B7+C7', '0.00'];
const ABC = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)), COLUMNS = 8;
/** How high he hovers, and the point of the film that is the middle of him. */
const HOVER = 206, CHEST = { x: 916.3, y: 364 };
/** Where he is on his own artwork: his width in film units. */
const WIDE = 222.2;
/** An arrow that points at the viewer: the way on. */
const ARROW: Point[][] = [[[-5.5, 17], [-5.5, -1], [-16, -1], [0, -18], [16, -1], [5.5, -1], [5.5, 17]]];

interface Cell {
  x: number; z: number; i: number; j: number; letter: string; q: number;
  base: number; a: number; b: number; kind: number; high: boolean; tall: number; plain: boolean; cue: boolean;
  /** How far it is up, and how fast it moves. */ up: number; speed: number; on: boolean; late: number; word: number;
}
export interface Moment {
  /** Seconds that have passed for whatever moves by itself, and since the last picture. */ t: number; dt: number;
  /** How far he has fallen, from 0 to 1. */ p: number;
  /** Seconds since the landing was let in. */ born: number; /** The loader has shown the sheet already, so it is simply there. */ ready?: boolean;
  /** Where the falling loop is, in frames. */ clock: number;
  /** He comes from above: how much of the way is still to go. */ above: number;
}
export interface Listener { /** A cell sprang up under the pointer. */ cell(note: number): void; /** Somebody clicked on the floor. */ wave(): void }

/** The same number for the same cell every time. */
const rand = (a: number, b: number, c = 0) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); };

const rowsOf = (tall: boolean) => tall ? [['KAUSTAV', 1], ['DEV', 3]] as const : [['KAUSTAV DEV', 2]] as const;
/** When a letter of the name stands up, and the arrow: seconds after the landing is let in. */
const lateOf = (i: number, row: number, tall: boolean) => .55 + i * .05 + (tall && row === 3 ? .16 : 0), CUE_LATE = 1.5;
/** How the camera stands over a floor of that size: its angle, dots per unit, and the line on the screen it looks at. */
const view = (W: number, H: number) => { const tall = H > W; return { tall, tip: tall ? .86 : .8, u: tall ? Math.min(W / (Q * 8.7), H / (Q * 13.4)) : Math.min(W / (Q * 14), H / (Q * 7.6)), cy: H * .6 }; };
const DIST = 1250;
/** Where the letters of the name come up, and at last the arrow: the middle of each tile on the screen, how wide it is there, and when. */
export function tiles(W: number, H: number) {
  const { tall, tip, u, cy } = view(W, H), spot = (x: number, z: number, late: number) => { const k = u * DIST / (DIST - Math.cos(tip) * z * Q); return { x: W / 2 + x * Q * k, y: cy + Math.sin(tip) * z * Q * k, wide: Q * k, late }; };
  return [...rowsOf(tall).flatMap(([text, z]) => [...text].flatMap((c, i) => c === ' ' ? [] : [spot(i - (text.length - 1) / 2, z, lateOf(i, z, tall))])), spot(0, tall ? 5 : 3, CUE_LATE)];
}

export function createSheet(stage: Projector, still: boolean, hear: Listener) {
  const g = stage.paper, w = createSpace(g), film = stage.film;
  const L = { W: 0, H: 0, tall: false, tip: 0, dist: DIST, u: 1, f: 1, cy: 0, r: 0, line: 1, X: 0, Z0: 0, Z1: 0, cue: 0, head: 99, back: 0 }, home = -Q;
  const he = { x: 0, z: 0, vx: 0, vz: 0, y: HOVER, vy: 0, /** How he swings. */ w: 0, vw: 0 }, waves: { x: number; z: number; r: number }[] = [], pointer = { x: -1, y: -1, idle: 9 },
    /** The cells the pointer wakes: around which place on the floor, and how far. `cell` is the one right under it. */ touch = { x: 0, z: 0, r: 0, cell: '' };
  let cells: Cell[] = [], words: Picture | null = null, sang = 0, press = 0;

  function layout() {
    const { W, H } = stage, { tall, tip, u, cy } = view(W, H); L.W = W; L.H = H; L.tall = tall; L.tip = tip; L.u = u; L.f = u * L.dist; L.cy = cy; L.r = Q * (tall ? 4.5 : 3.7); L.line = clamp(L.u * 1.05, .9, 2.1);
    L.X = tall ? 6 : Math.ceil(W / (Q * L.u) / 2) + 3; L.Z0 = tall ? -17 : -8; L.Z1 = tall ? 7 : 5;
    const place = new Map<string, [string, number]>();
    for (const [text, z] of rowsOf(tall)) [...text].forEach((c, i) => { if (c !== ' ') place.set(`${i - (text.length - 1) / 2},${z}`, [c, i]); });
    // Nothing stands right in front of the name. The first tile there is the way on.
    const end = tall ? 3 : 2; L.cue = end + (tall ? 2 : 1); cells = [];
    for (let z = L.Z0; z <= L.Z1; z++) for (let x = -L.X; x <= L.X; x++) {
      const own = place.get(`${x},${z}`), cue = x === 0 && z === L.cue, q = rand(x, z), base = Math.floor(rand(x, z, 1) * 5), a = (base + 1 + Math.floor(rand(x, z, 2) * 4)) % 5; let b = Math.floor(rand(x, z, 3) * 5); if (b === a) b = (b + 1) % 5;
      // Out there more tiles stay flat: they are only seen for a moment, and every block takes its time to draw.
      const outer = Math.abs(x) > 5 || z < (tall ? -6 : -3);
      const front = z > end, lane = !own && z >= (tall ? 0 : 1) && z <= end + 1, high = !front && !own && !lane && (z < -1 || Math.abs(x) > (tall ? 9 : 5)) && q > .62;
      cells.push({ x: x * Q, z: z * Q, i: x, j: z, letter: own?.[0] || '', q, base, a, b, high, kind: Math.floor(rand(x, z, 4) * (high ? TALL : LOW).length), tall: front ? .6 : high ? .94 : .8, plain: !own && !cue && (lane || rand(x, z, 7) < (outer ? .55 : high ? 0 : .3)), cue, up: 0, speed: 0, on: false,
        late: own ? lateOf(own[1], z, tall) : cue ? CUE_LATE : 0, word: rand(x, z, 5) < .6 ? Math.floor(rand(x, z, 6) * WORDS.length) : -1 });
    }
    cells.sort((a, b) => a.z - b.z || Math.abs(b.x) - Math.abs(a.x));
    // How far back he may fly with his raised hand still in the picture.
    look(0, HOVER); L.back = home - Q * 3; while (L.back < home) { const m = w.see(0, HOVER + 14, L.back); if (m[1] - 112 * (tall ? 152 : 150) * m[2] / WIDE > 6) break; L.back += Q * .1; }
    if (words) g.forget(words); words = null;
  }
  /** Every number and word of the sheet, once, on one picture. */
  function print(): Picture {
    const up = Math.min(5, L.u * 1.5 * stage.K), all = [...WORDS, ...ABC], c = document.createElement('canvas'); c.width = Math.ceil(COLUMNS * Q * up); c.height = Math.ceil(Math.ceil(all.length / COLUMNS) * Q / 2 * up);
    const p = c.getContext('2d')!; p.scale(up, up); p.font = "500 15px 'Space Grotesk', system-ui, sans-serif"; p.textBaseline = 'middle';
    all.forEach((text, i) => { const one = text.length === 1, x = i % COLUMNS * Q, y = Math.floor(i / COLUMNS) * Q / 2; p.fillStyle = one ? '#77736b' : text === '#REF!' ? '#c2574b' : '#98938a'; p.textAlign = one ? 'center' : 'right'; p.fillText(text, x + (one ? Q / 2 : Q - 7), y + Q / 4); });
    return { width: COLUMNS * Q, height: Math.ceil(all.length / COLUMNS) * Q / 2, source: c };
  }
  const across = (x0: number, z0: number, x1: number, z1: number) => { const a = w.see(x0, 0, z0), b = w.see(x1, 0, z1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); };
  const square = (x: number, y: number, z: number, h: number, v = h) => [w.see(x - h, y, z - v), w.see(x + h, y, z - v), w.see(x + h, y, z + v), w.see(x - h, y, z + v)];

  /** The dull sheet: its rules, its column heads and what is written in it. */
  function sheet(solid: number, busy: boolean) {
    const { W, H, tall, X, Z0, Z1 } = L, from = Z0 - (tall ? 9.5 : 4.5), K = stage.K;
    g.globalAlpha = solid; g.lineWidth = 1; g.strokeStyle = RULE; g.beginPath();
    for (let i = -X - 6; i <= X + 7; i++) across((i - .5) * Q, from * Q, (i - .5) * Q, (Z1 + .5) * Q);
    for (let j = from; j <= Z1 + .5; j++) across(-(X + 6.5) * Q, j * Q, (X + 6.5) * Q, j * Q);
    g.stroke();
    // The heads lie in the first row that the buttons at the top leave free.
    L.head = 99; for (let j = Z0; j < Z1; j++) if (w.see(0, 0, (j - .5) * Q)[1] > (tall ? 84 : 80)) { L.head = j; break; }
    g.beginPath(); w.trace(square(0, 0, L.head * Q, (X + 6) * Q, Q / 2)); g.fillStyle = HEAD; g.fill(); g.strokeStyle = HEAD_RULE; g.stroke();
    words ||= print(); const list: number[][] = [];
    for (const o of cells) {
      const n = o.j === L.head ? WORDS.length + (o.i + L.X) % 26 : o.word; if (n < 0 || o.j !== L.head && (o.letter || o.cue || o.up > .6) || busy && tall && o.j < -6) continue;
      const z = o.z - Q * .25, a = w.see(o.x - Q / 2, 0, z), b = w.see(o.x + Q / 2, 0, z), c = w.see(o.x + Q / 2, 0, z + Q / 2), d = w.see(o.x - Q / 2, 0, z + Q / 2); if (b[0] < 0 || a[0] > W || a[1] > H || d[1] < 0) continue;
      const x = n % COLUMNS * Q, y = Math.floor(n / COLUMNS) * Q / 2; list.push([a[0] * K, a[1] * K, b[0] * K, b[1] * K, c[0] * K, c[1] * K, d[0] * K, d[1] * K, x, y, x + Q, y + Q / 2]);
    }
    g.pieces(words, list); g.globalAlpha = 1;
  }
  /** A square shaft where the middle of the sheet was. */
  function pit(open: number) {
    const h = Q * 1.5 * open, inside = w.v.y + w.v.s * w.v.dist < 40; g.save();
    if (!inside) { g.beginPath(); w.trace(square(0, 0, home, h)); g.clip(); }
    g.fillStyle = HOLE; g.fillRect(0, 0, L.W, L.H);
    for (let i = 0; i < 13; i++) { const y = -30 - i * 40; g.fillStyle = blend(HOLE, DARK, clamp((i + 1) / 10)); if (w.far(0, y, home) < 60) g.fillRect(0, 0, L.W, L.H); else { g.beginPath(); w.trace(square(0, y, home, h)); g.fill(); } }
    g.restore(); if (!inside) { g.beginPath(); w.trace(square(0, 0, home, h)); w.stroke(L.line * 1.4); }
  }
  /** The air he falls through. */
  function rush(y: number, t: number, solid: number) {
    if (solid <= 0) return; g.strokeStyle = '#ffffff';
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, f = (t * (.7 + i % 4 * .16) + i * .37) % 1, Y = y - 520 + f * 900, x = Math.sin(a) * 82, z = home + Math.cos(a) * 82; if (w.far(x, Y + 60, z) < 60) continue;
      const p = w.see(x, Y, z), q = w.see(x, Y + 60, z); g.globalAlpha = solid * Math.min(1, f * 5, (1 - f) * 5) * .5; g.lineWidth = clamp(p[2] * 1.7, 1.2, 4); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
    }
    g.globalAlpha = 1;
  }
  const last = () => (L.tall ? 152 : 150) * .74 * L.f / (L.tall ? 620 : 520) / WIDE;

  return {
    layout,
    /** What the film's camera has to see in its first frame to go on where this ends. */
    camera: (): Camera => ({ ...CHEST, s: last() }),
    /** The arrow on the floor, for a real button to lie on: its middle and its size on the screen, in dots. */
    cue() { look(0, HOVER); const [x, y, k] = w.see(0, 0, L.cue * Q); return { x, y, size: Q * k }; },
    /** The fonts have come, so everything in the sheet is written again. */
    write() { if (words) g.forget(words); words = null; },
    point(x: number, y: number) { pointer.x = x; pointer.y = y; pointer.idle = 0; },
    leave() { pointer.idle = 9; },
    /** The arrow gives way under a finger. */
    press(on: boolean) { press = on ? 1 : 0; },
    /** A click on the floor sends a wave through the cells, and lifts him. */
    hit(x: number, y: number) { const [X, Z] = w.floor(x, y); pointer.x = x; pointer.y = y; pointer.idle = 0; waves.push({ x: X, z: Z, r: 0 }); if (waves.length > 4) waves.shift(); he.vy += 90; he.vw += he.w < 0 ? -2.4 : 2.4; hear.wave(); },
    /** Draws one picture with all of it standing, for nobody to see. */
    rehearse(p: number, part = -1) { const kept = cells.map((o) => o.up); cells.forEach((o, i) => { o.up = part < 0 || i % 4 === part ? 1 : 0; }); draw({ t: 0, dt: 0, p, born: 99, clock: 0, above: 0 }); cells.forEach((o, i) => { o.up = kept[i]; o.on = false; }); },
    draw
  };

  function look(p: number, y: number) {
    const q = soft(p / .45); w.look({ cx: L.W / 2, cy: mix(L.cy, L.H * .5, q), f: L.f, dist: mix(L.dist, L.tall ? 620 : 520, soft((p - .04) / .5)), tip: mix(L.tip, 1.46, q), x: 0, y: mix(0, y, soft((p - .02) / .36)), z: mix(0, home, q) });
  }
  function draw({ t, dt, p, born, clock, above, ready }: Moment) {
    const { W, H, tall } = L, K = stage.K, q = soft(p / .45), free = 1 - soft(p / .14), firm = 1 - soft((p - .08) / .3), night = soft((p - .62) / .26), wide = (tall ? 152 : 150) * mix(1, .74, q); pointer.idle += dt; sang -= dt;

    // He wanders by himself, and leans to the side where the pointer is. Scrolling brings him over the middle.
    let X = tall ? Math.sin(t * .34 + .5) * Q * 2.3 : Math.sin(t * .42) * Q * 3.4, Z = tall ? home + Q * (.1 - 1.9 * Math.sin(t * .23)) : home + Math.sin(t * .61) * Q * .9;
    if (still) { X = 0; Z = home; }
    const here = pointer.idle < 3.5 && p < .06 && above < .01, floor = here ? w.floor(pointer.x, pointer.y) : null;
    if (floor && !still) { X = X * .6 + clamp(floor[0], -Q * 7, Q * 7) * .3; Z = Z + (clamp(floor[1], -Q * 4, Q * 3) - home) * .16; }
    Z = Math.max(Z, L.back);
    // Coming down, he keeps to the middle.
    const settled = free * (1 - above) * soft((born - .9) / 1.6); X *= settled; Z = mix(home, Z, settled);
    if (floor) { const k = touch.r < Q * .2 ? 1 : 1 - Math.exp(-dt * 16); touch.x += (floor[0] - touch.x) * k; touch.z += (floor[1] - touch.z) * k; }
    touch.r += ((floor && settled > .5 ? Q * 1.55 : 0) - touch.r) * (1 - Math.exp(-dt * (floor ? 7 : 3)));
    // Whatever stands under the pointer gives a hop as it comes over it.
    let hop = ''; if (floor && settled > .5) { const at = w.floor(pointer.x, pointer.y, 44); hop = `${Math.round(at[0] / Q)},${Math.round(at[1] / Q)}`; }
    const fresh = hop !== touch.cell && !!hop; touch.cell = hop;
    if (still) { he.x = X; he.z = Z; he.y = HOVER; }
    else {
      he.vx += ((X - he.x) * 5 - he.vx * 4.2) * dt; he.vz += ((Z - he.z) * 5 - he.vz * 4.2) * dt; he.x += he.vx * dt; he.z += he.vz * dt;
      he.vy += ((HOVER + Math.sin(t * 1.3) * 10 - he.y) * 16 - he.vy * 3) * dt; he.y += he.vy * dt;
      he.vw += ((clamp(he.vx * .0011, -.35, .35) - he.w) * 62 - he.vw * 5) * dt; he.w += he.vw * dt;
    }
    const x = he.x * firm, z = mix(home, he.z, firm), y = he.y - clamp((p - .16) / .74) ** 1.75 * 1250, lean = he.w * firm;
    look(p, y);
    const outside = w.v.y + w.v.s * w.v.dist > 60, open = soft((p - .08) / .13), shown = ready ? 1 : soft(born / .6);
    const m = w.see(x, y, z);
    const figure = () => {
      const s = wide * m[2] / WIDE * K;
      film.view(turned([s, 0, 0, s, m[0] * K - CHEST.x * s, (m[1] - above * (m[1] + wide * m[2])) * K - CHEST.y * s], CHEST.x, CHEST.y, 0, 0, lean, 1)); film.film.at(clock % 72, true); film.film.figure(); g.setTransform(K, 0, 0, K, 0, 0);
    };
    if (night >= 1) { g.wash(DARK); trail(); figure(); rush(y, t, 1 - soft((p - .8) / .2)); return; }

    g.wash(blend(EMPTY, PAGE, shown));
    // The edge of the playground is wet: it wobbles and it lags behind him.
    // It grows as he falls, but not much further than the picture will be: everything that stands has to be drawn.
    const grow = soft(p / .26) * (tall ? 220 : 300), spread = soft((born - .8) / 1.1), step = Math.min(dt, .034), beat = still ? 0 : Math.max(0, Math.sin(t * 2.6)) ** 3;
    for (let i = waves.length; i--;) { waves[i].r += dt * 780; if (waves[i].r > 1500) waves.splice(i, 1); }
    for (const o of cells) {
      const dx = o.x - he.x, dz = (o.z - he.z) * 1.08, turn = Math.atan2(dz, dx), r = L.r * (1 + .1 * Math.sin(turn * 3 + t * 1.1) + .07 * Math.sin(turn * 5 - t * 1.6)) * spread + grow; let to = clamp((r - Math.hypot(dx, dz)) / (Q * .9));
      if (touch.r > 1) to = Math.max(to, clamp((touch.r - Math.hypot(o.x - touch.x, (o.z - touch.z) * 1.08)) / (Q * .7)));
      for (const f of waves) { const e = Math.hypot(o.x - f.x, o.z - f.z); if (e < f.r && e > f.r - 330) to = 1; }
      if (o.j === L.head && !grow) to = 0;
      if (o.letter) to = born > o.late ? 1 + to * .12 * Math.sin(t * 5 + o.i * .8) : 0;
      if (o.cue) to = born > o.late ? 1 : 0;
      if (Math.abs(o.i) < 2 && Math.abs(o.z - home) < Q * 1.2) to *= 1 - soft((p - .05) / .06);
      if (fresh && o.up > .7 && `${o.i},${o.j}` === hop) { if (!still) o.speed += o.letter ? 3.2 : 3.8; if (sang <= 0) { hear.cell(o.a + o.kind); sang = .11; } }
      if (still) o.up = to; else { o.speed += ((to - o.up) * 130 - o.speed * 12) * step; o.up += o.speed * step; }
      if (o.up > .5 && !o.on) { o.on = true; if (sang <= 0 && pointer.idle < 2 && !o.letter && Math.hypot(o.x - touch.x, o.z - touch.z) < Q * 2.2) { hear.cell(o.a + o.kind); sang = .11; } } else if (o.up < .3) o.on = false;
    }
    // What is under him lies in his shade: every floor and every block turns to the deeper shade of its own colour.
    const lift = clamp((he.y + above * 900 - HOVER) / 200, -.3, 1), shade: Shade = { x: x + 34, z: z + 12, w: 104 * (1 + lift * .4), d: 66 * (1 + lift * .4), e: outside ? (1 - open) * (1 - lift * .4) * (1 - above) * shown : 0 };
    if (outside) {
      if (shown > 0) sheet(shown, p > .01);
      for (const o of cells) {
        const under = touches(o.x, o.z, Q, shade); if (o.up <= .02 && !under) continue; const colour = o.letter ? '#fffdf7' : o.cue ? '#fffaf0' : FLOORS[o.base];
        if (under && o.up < .98) shadeFloor(g, w, o.x, o.z, Q, PAGE, shade);
        if (o.up > .02) { const h = Q / 2 * Math.min(1, o.letter || o.cue ? o.up * 1.25 : o.up), edge = square(o.x, 0, o.z, h); g.beginPath(); w.trace(edge); g.fillStyle = colour; g.fill(); if (under) shadeFloor(g, w, o.x, o.z, h * 2, colour, shade); g.beginPath(); w.trace(edge); w.stroke(L.line * .8); }
      }
    }
    if (open > 0) pit(open);

    // From the back to the front, and he between the rows, so that whatever stands in front of him hides him.
    let drawn = night > 0;
    if (outside) for (const o of cells) {
      if (!drawn && o.z > z + Q) { figure(); drawn = true; }
      if (o.up <= .02 || o.plain || open > .02 && Math.abs(o.i) < 2 && Math.abs(o.z - home) < Q * 1.2 || w.far(o.x, 100, o.z) < 90) continue;
      // From its foot to its top, does any of it show?
      const e = w.see(o.x, 0, o.z), r = Q * .62, h = Math.max(.5, o.up) * o.tall * (o.high ? 212 : o.letter ? LETTER_H : 96), top = w.see(o.x, h, o.z), a = e[2] * r, b = top[2] * r;
      if (Math.max(e[0] + a, top[0] + b) < 0 || Math.min(e[0] - a, top[0] - b) > W || Math.max(e[1] + a, top[1] + b) < 0 || Math.min(e[1] - a, top[1] - b) > H) continue;
      const dark = touches(o.x, o.z, Q, shade) ? reach(o.x, o.z, shade) : 0, s = Math.min(1, .5 + o.up * .5), pen = w.pen(at(move(o.x, 0, o.z), size(s, Math.max(.02, o.up) * o.tall, s)), clamp(L.line * e[2] / L.u, .7, 6));
      if (o.letter) pen.solid(move(0, LETTER_H / 2, 0), letter(o.letter, 55, LETTER_H), 24, shaded(NAME, dark));
      else if (o.cue) { const h = 20 - 9 * Math.max(beat, press); pen.box(move(0, 0, 0), 0, h / 2, 0, 52, h, 50, shaded(COLORS[0], dark)); pen.draw(at(move(0, h + .3, 0), FLAT), ARROW, INK, 0); }
      else { white(dark); (o.high ? TALL : LOW)[o.kind](pen, t, shaded(COLORS[o.a], dark), shaded(COLORS[o.b], dark), o.q); }
    }
    white(0);
    if (!drawn) figure();
    if (night > 0) { g.globalAlpha = night; g.fillStyle = DARK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; trail(); }
    if (night > 0) figure();
    if (p > .22) rush(y, t, soft((p - .22) / .05) * (1 - soft((p - .8) / .2)));

    /** The film's own wind comes up at the end, so that its first frame looks like this one. */
    function trail() {
      const solid = soft((p - .7) / .3); if (solid <= 0) return; const s = last() * K; g.globalAlpha = solid;
      for (const down of [-1080, 0, 1080]) { film.view([s, 0, 0, s, W / 2 * K - CHEST.x * s, H / 2 * K - (CHEST.y - down) * s]); film.film.at(clock % 72, true); film.film.trail(); }
      g.globalAlpha = 1; g.setTransform(K, 0, 0, K, 0, 0);
    }
  }
}
export type SheetScene = ReturnType<typeof createSheet>;
