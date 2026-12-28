import { afloat, type Air } from '../film/air';
import { createAntics, type Beat, type Trick } from './antics';
import { boxOf, secondCamera, span } from '../film/cameras';
import type { View } from '../film/pen';
import { COLORS, LOW, TALL, blend, letter, shaded, white } from '../stage/blocks';
import type { Projector } from '../stage/projector';
import { INK, arc, at, clamp, createSpace, mix, move, rect, size, turnY, type Point, type Ring } from '../stage/space';

/**
 * The end of the fall. Out of the portal he drops onto a city: it stands behind him and in front of him, a sign rises out
 * of the middle of it, and the edge of the ground is the footer. The camera swings from above down to his height as he comes.
 */
const SKY = '#2f42ff', RINGS = ['#3b4dff', '#4a5bff', '#5b6bff'], FLOOR = '#2434e0', LINE = '#4355ff', SHADE = '#1824ad', STEEL = '#141c86', SLAB = '#fffaf0', RIM = '#d9c9a8', PAPER_SHADE = '#e6dac1', Q = 64;
/** Frames of the second fall: the one in which the page of Services fills the screen, the one in which he touches the ground, and the last one, in which he holds out the letter. */
export const FIRST = 9, TOUCHDOWN = 182, LAST = 239;
/** Where this place takes over from the film's dark, and the point of the film that stands on the ground here. */
export const OPENS = 142.8;
const FEET: Point = [954.7, 637];
/** Dots between his feet and the edge of the ground, at least. */
const FRONT = 62;
/** The three toy blocks at his feet that ask him for his tricks. Real buttons lie over them (Closing.tsx), in the same order. Sizes in dots: a block, from one to the next, and from the edge. */
const BLOCK = 32, NEXT = 44, RIM_GAP = 9;
/** A line with round ends, as an outline. */
const bar = (x: number, y: number, X: number, Y: number, r: number): Ring => { const a = Math.atan2(Y - y, X - x); return [...arc(r, a - Math.PI / 2, a + Math.PI / 2, 5, X, Y), ...arc(r, a + Math.PI / 2, a + Math.PI * 1.5, 5, x, y)] as Point[]; };
/** What is printed on them, on a face of 1 by 1: a hand, somebody going over backwards, a letter. The second part is cut out of the first. */
const SIGNS: [Ring[], Ring[]][] = [
  [[[...arc(.1, Math.PI, Math.PI * 1.5, 4, -.13, -.23), ...arc(.1, -Math.PI / 2, 0, 4, .13, -.23), [.23, .03], [-.23, .03]] as Point[], bar(-.18, 0, -.2, .17, .053), bar(-.06, 0, -.066, .28, .053), bar(.06, 0, .066, .27, .053), bar(.18, 0, .195, .16, .053), bar(-.14, -.16, -.315, .0, .055)], []],
  [[[...arc(.31, -.5, Math.PI * 1.12, 22), ...arc(.19, Math.PI * 1.12, -.5, 22)] as Point[], [[-.46, -.06], [-.25, -.33], [-.08, -.03]]], []],
  [[rect(.66, .46)], [bar(-.3, .2, 0, -.045, .028), bar(.3, .2, 0, -.045, .028)]]
];
const WORDS = ['CONNECT', 'COLLAB', 'BUILD', 'TALK'], HOLD = 4.4;

type Kind = number | `t${number}`;
/** What stands where: kind (`t` for the tall ones), across, depth, size, its two colours, height, and how much air is in between. */
type Row = [Kind, number, number, number, string, string, number, number];
const [Y, R, P, C, B] = COLORS;
/** Behind the sign: only a skyline. */
const FAR = -640, SIGN = -430, HAZE = .16;
/** In front of the footer itself, wherever its edge is. Across is a part of the width here, from the middle, so that they keep clear of its words. */
const BEFORE = 1e4;
const WIDE: Row[] = [
  ...([['t0', -860, 1.5], ['t1', -610, 1.3], ['t4', -335, 1.15], ['t0', -60, 1.25], ['t2', 215, 1.2], ['t0', 560, 1.2], ['t4', 830, 1.35]] as [Kind, number, number][]).map(([k, x, h], i): Row => [k, x, FAR, 1.4, [B, P, C][i % 3], [C, B, P][i % 3], h, .68]),
  // The two that stand in front of the word, the high ones at both ends of it, and the lower town between them.
  ...([['t0', -742, 2, R, C], ['t4', -608, 1.5, C, P], ['t3', -462, .88, P, B], ['t1', -292, 1.3, R, C], ['t0', -160, .72, Y, R], ['t0', 186, .95, B, Y], ['t4', 318, .84, C, B], ['t0', 440, 1.24, P, R], ['t3', 606, 1.6, R, B], ['t0', 742, 2.02, P, Y]] as [Kind, number, number, string, string][]).map(([k, x, h, a, b]): Row => [k, x, -330, 1.18, a, b, h, HAZE]),
  ...([['t0', -520, P, R, .62], [1, -345, R, Y], [7, 500, C, P]] as [Kind, number, string, string, number?][]).map(([k, x, a, b, h = 1]): Row => [k, x, -170, 1.12, a, b, h, .08]),
  ...([[7, -500, P, Y], [0, 560, C, Y]] as [Kind, number, string, string, number?][]).map(([k, x, a, b, h = 1]): Row => [k, x, -66, 1.1, a, b, h, 0]),
  [8, -352, 74, 1.1, P, Y, 1, 0], [10, -222, 84, .8, Y, R, .8, 0], [2, 150, 92, .92, R, Y, .8, 0], [8, 330, 80, 1.1, Y, R, 1, 0],
  [9, -.345, BEFORE, 1, C, R, 1, 0], [3, .435, BEFORE, 1.06, R, C, 1, 0]
];
const TIGHT: Row[] = [
  ...([['t0', -350, 1.4], ['t1', -205, 1.15], ['t4', -45, 1.2], ['t0', 130, 1.1], ['t2', 300, 1.25]] as [Kind, number, number][]).map(([k, x, h], i): Row => [k, x, FAR, 1.3, [B, P, C][i % 3], [C, B, P][i % 3], h, .68]),
  ...([['t0', -318, 1.8, R, C], ['t1', -146, 1.16, R, C], ['t3', -232, .9, P, B], ['t0', 96, .72, Y, R], ['t0', 192, .98, P, R], ['t1', 322, 1.85, R, C]] as [Kind, number, number, string, string][]).map(([k, x, h, a, b]): Row => [k, x, -300, 1.1, a, b, h, HAZE]),
  [9, 262, -130, 1, C, R, 1, .08], [8, -205, 72, 1, P, Y, 1, 0], [10, -108, 92, .76, Y, R, .8, 0], [2, 92, 94, .84, R, Y, .8, 0], [3, .37, BEFORE, .92, R, C, 1, 0]
];

interface Thing { /** Where it is across the footer, if it stands in front of that. */ before?: number; tall: boolean; kind: number; x: number; z: number; e: number; a: string; b: string; h: number; haze: number; q: number; turn: number; /** When it rises. */ late: number; /** How far it is up. */ u: number; v: number; /** Off the ground. */ y: number; vy: number; on: boolean }
interface Key { x: number; turn: number; tones: string; /** How far it is up. */ u: number; v: number; /** Off the ground. */ y: number; vy: number; /** Pressed flat. */ s: number; vs: number; /** On the canvas: the middle of its face. */ at: number[] }
interface Glyph { c: string; i: number; first: boolean; x: number; to: number; y: number; u: number; v: number; late: number; gone: boolean; dead: boolean; on: boolean }
export interface Scene {
  /** Seconds that have passed for whatever moves by itself, and since the last picture. */ t: number; dt: number;
  /** The frame of the second fall, from where this place opens. */ frame: number;
  /** The pointer, in dots on the canvas and from -1 to 1, or below 0 when there is none. */ px: number; py: number; lean: number; tilt: number;
  /** How freely he hangs in the air. */ free: number;
}
export interface Audience { /** Something hops under the pointer. */ hop(note: number): void; /** A letter of the sign. */ letter(note: number): void; /** He jumps, and he is back. */ jump(): void; lands(): void; /** One of his tricks, or what comes of too many taps. */ trick(beat: Beat): void }

const ORIGIN = move(0, 0, 0);
const rand = (a: number, b = 0) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Colours through that much air, each worked out once. */
const airs = new Map<number, (colour: string) => string>();
const through = (haze: number) => {
  if (!haze) return null; let to = airs.get(haze);
  if (!to) { const known = new Map<string, string>(); airs.set(haze, to = (colour) => { let c = known.get(colour); if (!c) known.set(colour, c = blend(colour, SKY, haze)); return c; }); }
  return to;
};
/** He is drawn in greys. Here they take on some of the blue around him. */
const inBlue = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); if (Math.max(r, g, b) - Math.min(r, g, b) >= 40) return c;
  const k = r > 240 ? [.955, .95, .985] : [.78, .82, 1.06]; return `#${[r, g, b].map((v, i) => Math.min(255, Math.round(v * k[i])).toString(16).padStart(2, '0')).join('')}`;
};

export function createCity(stage: Projector, still: boolean, hear: Audience) {
  const g = stage.paper, w = createSpace(g), { film: pen, air } = stage, { film } = pen, small = matchMedia('(max-width: 700px), (max-height: 520px)');
  const L = { W: 0, H: 0, top: 0, screen: 0, tall: false, dist: 900, tip: .27, u: 1, f: 1, line: 1, edge: 142, cy: 0, pitch: 92, lw: 80, lh: 116, low: 192, first: 0, feet: [] as number[], over: [] as number[], key: 28, keyZ: 100 };
  const antics = createAntics((beat) => {
    // The ground carries it on: whatever stands near him jumps, and the letters behind him too.
    const force = beat === 'slam' ? 330 : beat === 'crush' ? 420 : beat === 'hit' ? 210 : beat === 'land' ? 230 : 0;
    if (force) { for (const o of things) if (o.haze < .5) hop(o, Math.max(0, force - (Math.abs(o.x - him.X) + Math.abs(o.z) * .6) * .22)); if (force > 300) for (const o of sign) o.v += 3 + (o.i % 3) * 1.4; }
    if (beat === 'land' || beat === 'slam') me.vs = beat === 'slam' ? -6.5 : -5; hear.trick(beat);
  });
  const him = { w: 376, k: .8, X: 6 }, me = { y: 0, v: 0, squash: 0, vs: 0 };
  const keys: Key[] = [[-.16, Y], [.1, P], [-.06, C]].map(([turn, tones], i) => ({ x: i - 1, turn: turn as number, tones: tones as string, u: 0, v: 0, y: 0, vy: 0, s: 0, vs: 0, at: [0, 0] }));
  /** Whether there are buttons for them, which of them is pointed at and which held down, and when they hop next to be noticed: not any more once one has been used. */
  let playable = false, hot = -1, held = -1, beckon = 2.5, known = false;
  let things: Thing[] = [], sign: Glyph[] = [], end = { x: 0, y: 0 }, dot = { x: 0, y: 0 }, lit = false, word = 0, next = 0;
  /** Seconds since he touched the ground; -1 while he is in the air. */
  let since = -1, busy = 1, sang = 0, settled = false, head = [0, 0];

  const place = (n: number, i: number) => (i - (n - 1) / 2) * L.pitch - (L.tall ? 0 : 14);
  /** Puts a word on the sign: its letters stand up from `late` on, and "LET'S" moves over so that the line stays in the middle. */
  function write(text: string, up: boolean, late: number) {
    const before = L.tall ? 0 : 6, n = text.length + before; for (const o of sign) if (o.first) o.to = place(L.tall ? 5 : n, o.i);
    [...text].forEach((c, i) => { const to = place(n, i + before); sign.push({ c, i, first: false, x: to, to, y: L.low, u: up ? 1 : 0, v: 0, late: late + i * .045, gone: false, dead: false, on: false }); });
    end = { x: place(n, n - 1) + L.pitch * .66, y: L.low }; next = late + text.length * .045 + HOLD;
  }
  function rebuild(up: boolean) {
    sign = [...'LET’S'].map((c, i) => ({ c, i, first: true, x: 0, to: 0, y: L.first, u: up ? 1 : 0, v: 0, late: .1 + i * .04, gone: false, dead: false, on: false }));
    write(WORDS[word], up, up ? since : .34); for (const o of sign) o.x = o.to; dot = { ...end }; lit = up;
  }
  /** `top` is where the footer begins, `screen` how much of the canvas can be seen at a time. */
  function layout(top: number, screen: number) {
    const { W, H } = stage, tall = W < 600 || top > W * .72; L.W = W; L.H = H; L.top = top; L.screen = screen; L.tall = tall; L.dist = tall ? 820 : 900;
    L.pitch = tall ? 82 : 92; L.lw = L.pitch * .87; L.lh = tall ? 96 : 130; L.low = tall ? 172 : 172; L.first = tall ? 288 : L.low;
    // As large as the width allows, and low enough to leave the buttons at the top free.
    L.u = Math.min(W / (tall ? 446 : 1230), (top - (tall && W > 599 ? 136 : tall ? 106 : screen <= 520 ? 92 : 98 + Math.max(0, 330 - top) * .6)) / (tall ? 404 : 352)); L.f = L.u * L.dist;
    // The ground reaches as far in front of his feet as the panel with his tricks is high.
    L.edge = Math.max(142, FRONT * L.dist / (Math.sin(L.tip) * L.f + Math.cos(L.tip) * FRONT)); L.line = clamp(L.u * 1.5, 1, 2.6);
    L.cy = top - Math.sin(L.tip) * L.edge * L.f / (L.dist - Math.cos(L.tip) * L.edge) - 2;
    const near = L.f / (L.dist - Math.cos(L.tip) * L.edge); L.key = clamp(L.u * 25, BLOCK, 37) / near; L.keyZ = L.edge - L.key / 2 - RIM_GAP / near / Math.sin(L.tip);
    const up = since >= 0, kept = things.length === (tall ? TIGHT : WIDE).length;
    if (!kept) things = (tall ? TIGHT : WIDE).map(([k, x, z, e, a, b, h, haze], i) => ({ tall: typeof k === 'string', kind: typeof k === 'string' ? +k.slice(1) : k, before: z === BEFORE ? x : undefined, x, z, e, a, b, h, haze, q: rand(i, 3), turn: z < -250 ? 0 : (rand(i, 7) - .5) * .5, late: 0, u: up ? 1 : 0, v: 0, y: 0, vy: 0, on: false })).sort((a, b) => a.z - b.z);
    // Their feet come so far down over the footer: past its edge, and not as far as its large line.
    const S = Math.sin(L.tip), D = L.dist, X = Math.cos(L.tip), low = S * L.edge * L.f / (D - X * L.edge) + clamp(screen * .05, 28, 46);
    for (const o of things) if (o.before !== undefined) { o.z = low * D / (S * L.f + X * low) - 27 * o.e; o.x = o.before * W * (D - X * o.z) / L.f; o.turn = -.42 * Math.sign(o.before); }
    const spots = (n: number) => Array.from({ length: n }, (_, i) => place(n, i)); L.feet = spots(tall ? 7 : 13).filter((_, i) => tall || i !== 5); L.over = tall ? spots(5) : [];
    him.w = tall ? 330 : 376; him.k = him.w / 466.7; him.X = tall ? 18 : 6; rebuild(up); busy = 1;
  }

  const over = (x: number, y: number) => { const m = w.see(him.X, me.y, 0); return Math.abs(x - m[0]) < 130 * m[2] && y < m[1] && y > m[1] - 238 * him.k * m[2]; };
  const hit = (o: Thing, x: number, y: number) => { const p = w.see(o.x, 0, o.z), h = (o.tall ? 150 : 56) * o.h * o.e * p[2]; return Math.abs(x - p[0]) < 30 * o.e * p[2] && y < p[1] + 6 && y > p[1] - h; };
  const hop = (o: Thing, v: number) => { if (o.y < 2) o.vy = v; };
  /** He jumps on the spot. */
  const jump = () => { if (still || since < 0 || me.y > 4) return; me.v = 640; me.vs = 5; hear.jump(); };

  return {
    layout, jump, antics, keys,
    /** There are buttons over the three blocks. */ play() { playable = !still; },
    /** Which block is pointed at, and which is held down; -1 for none. */
    touch(over: number, down: number) { if (over !== hot && over >= 0) { hop(keys[over] as unknown as Thing, 150); } hot = over; held = down; },
    /** Asks him for a trick; `null` is only a poke. */
    ask(trick: Trick | null) { if (trick) known = true; if (settled && antics.ask(trick) && !trick) jump(); },
    /** Where the top of his head is on the canvas. */ get head() { return head; },
    /** Whether he stands on the ground. */
    get down() { return since >= 0; },
    /** Nothing moves any more except what always moves a little. */
    get quiet() { return busy < .02 && since > 2.5 && !antics.on; },
    /** He touches the ground, and the city stands up around him. With `at once`, all of it has long happened. */
    land(atOnce = false) {
      if (since >= 0) return; since = atOnce ? 99 : 0; word = 0; me.y = me.v = me.squash = me.vs = 0; busy = 1;
      for (const o of things) { const d = Math.abs(o.x - him.X) + Math.abs(o.z) * .6; o.late = atOnce ? -1 : d * .00095; if (atOnce) { o.u = 1; o.v = 0; } }
      rebuild(atOnce); if (atOnce) next = since + HOLD; else { me.vs = -3; }
    },
    /** He is in the air again, and everything folds back into the ground. */
    lift() { antics.stop(); settled = false; since = -1; me.y = me.v = 0; busy = 1; },
    /** A click or a tap; says whether there was something. */
    click(x: number, y: number) {
      if (since < 0) return false; if (over(x, y)) { if (settled) this.ask(null); else jump(); return true; }
      for (let i = things.length; i--;) { const o = things[i]; if (hit(o, x, y)) { hop(o, 420); hear.hop(o.kind + 2); return true; } } return false;
    },
    draw,
    /** Draws one picture of the city with everything in it, for nobody to see. `bare`: only him and the ground. */
    rehearse(frame: number, bare: boolean) {
      const kept = since, all = things; if (bare) things = []; for (const o of things) o.u = 1; for (const o of sign) o.u = 1; since = 99; next = 1e9; draw({ t: 0, dt: 0, frame, px: -1, py: -1, lean: 0, tilt: 0, free: .5 });
      since = kept; things = all; word = 0; if (since < 0) for (const o of things) o.u = 0; rebuild(since >= 0);
    }
  };

  function draw({ t, dt, frame, px, py, lean, tilt, free }: Scene) {
    const { W, H, tall, screen } = L, K = stage.K, step = Math.min(dt, .034), land = still ? 1 : span(frame, 140, 180), rise = still ? 0 : 1 - span(frame, 148, 178); sang -= dt; if (since >= 0) since += dt;
    // Until he is nearly down, the footer waits below the edge of the screen.
    const top = L.top + rise * (H - L.top + 40), look = lean * 46; busy = still || since < 0 ? 1 : Math.abs(me.vs) + me.y;
    w.look({ cx: W / 2 + look * L.u * .72, cy: L.cy + (top - L.top) - (1 - land) * L.top * .12, f: L.f, dist: L.dist, tip: mix(1.02, L.tip, land) + tilt * .018, x: look, y: 0, z: 0 });

    // His feet, his weight and his jump.
    if (!still && since >= 0) {
      me.v -= 2300 * step; me.y += me.v * step;
      if (me.y <= 0) { if (me.v < -200) { me.vs = -Math.min(9, -me.v / 210); for (const o of things) { const d = Math.abs(o.x - him.X) + Math.abs(o.z) * .6; if (o.haze < .5) hop(o, Math.max(0, 230 - d * .24)); } hear.lands(); } me.y = me.v = 0; }
    }
    settled = !still && since >= 0 && frame >= LAST; if (settled) antics.step(dt); const pose = settled ? antics.body() : null, flat = pose ? antics.flat : 0;
    me.vs += (-me.squash * 190 - me.vs * 13) * step; me.squash += me.vs * step;

    // Sky, and the ground: the sheet again, with its streets running to the horizon.
    g.wash(SKY); const far = w.see(0, 0, -900)[1], sun = w.see(him.X + 14, 92, -700);
    if (far > 0) RINGS.forEach((c, i) => { const r = [330, 262, 200][i] * sun[2] * (tall ? .92 : 1.18); g.beginPath(); g.ellipse(sun[0], sun[1], r, r, 0, 0, 7); g.fillStyle = c; g.fill(); });
    g.fillStyle = FLOOR; g.fillRect(0, far, W, top - far); g.beginPath();
    for (let i = tall ? -14 : -24; i <= (tall ? 14 : 24); i++) { const a = w.see((i + .5) * Q, 0, -900), b = w.see((i + .5) * Q, 0, L.edge + 40); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
    for (let z = L.edge; z > -900; z -= Q) { const y = w.see(0, 0, z)[1]; g.moveTo(0, y); g.lineTo(W, y); } g.strokeStyle = LINE; g.lineWidth = 1.2; g.stroke();

    // Everything goes on by one step.
    const pointed = !small.matches && px >= 0 && py < top;
    for (const o of things) {
      const to = since > o.late && since >= 0 ? 1 : 0;
      if (!still) { o.v += ((to - o.u) * (since < 0 ? 260 : 150) - o.v * (since < 0 ? 28 : 12)) * step; o.u = Math.max(0, o.u + o.v * step); o.vy -= 1500 * step; o.y = Math.max(0, o.y + o.vy * step); if (!o.y) o.vy = 0; busy = Math.max(busy, Math.abs(o.v), o.y); }
      const on = pointed && since > .5 && o.haze < .5 && !over(px, py) && hit(o, px, py); if (on && !o.on) { hop(o, 260); if (sang <= 0) { hear.hop(o.kind + 1); sang = .08; } } o.on = on;
    }
    // Everything throws its shade the same way: back and to the right. Drawn as one shape, so shades never add up.
    g.beginPath();
    for (const o of things) { if (o.u < .05 || o.haze > .5 || o.before !== undefined) continue; const r = 27 * o.e * Math.min(1, o.u), l = (o.tall ? 150 : 56) * Math.min(1.3, o.h) * o.e * .55 * o.u; w.trace(([[-r, r], [r, r], [r + l, r - l * .42], [r + l, -r - l * .42], [-r + l, -r - l * .42], [-r, -r]] as Point[]).map(([x, z]) => w.see(o.x + x, 0, o.z + z))); }
    if (playable) {
      const there = settled && !antics.out; beckon -= dt; if (!there) beckon = Math.max(beckon, 2.5); if (beckon < 0 && !known && hot < 0) { beckon = 7; keys.forEach((o, i) => { o.vy = 110 + i * 40; }); }
      const n = L.key; for (const [i, o] of keys.entries()) {
        o.v += ((there ? 1 : 0) - o.u) * (there ? 190 : 240) * step - o.v * (there ? 14 : 26) * step; o.u = Math.max(0, o.u + o.v * step);
        o.vs += ((i === held ? .42 : 0) - o.s) * 620 * step - o.vs * (i === held ? 40 : 17) * step; o.s += o.vs * step; o.vy -= 1100 * step; o.y = Math.max(0, o.y + o.vy * step); if (!o.y) o.vy = 0;
        busy = Math.max(busy, Math.abs(o.v), Math.abs(o.vs), o.y); const x = o.x * n * NEXT / BLOCK, z = L.keyZ; o.at = w.see(x, n / 2, z + n / 2); if (o.u < .05) continue;
        const r = n / 2, l = n * .5 * o.u * (1 - o.s); w.trace(([[-r, r], [r, r], [r + l, r - l * .42], [r + l, -r - l * .42], [-r + l, -r - l * .42], [-r, -r]] as Point[]).map(([a, b]) => w.see(x + a, 0, z + b)));
      }
    }
    g.fillStyle = SHADE; g.fill();

    // The film: first through its own camera, then as somebody who lives here.
    film.at(312 + frame); film.pose(pose); const chest = film.track(), m = w.see(him.X, me.y, 0), k = him.k * m[2], q = clamp(me.squash, -.3, .3) + (still || since < 0 ? 0 : Math.sin(t * 2.1) * .006), home = still ? 1 : span(frame, 148, 157);
    // He comes down from a little above the middle of the screen, so he can always be seen, however wide or high that is.
    const glide = still ? 0 : (1 - clamp((frame - 149) / 27)) ** 1.7, high = glide * Math.max(0, m[1] - (screen * .4 + (FEET[1] - chest[1]) * k)); m[1] -= high;
    const wide = (1 - q * .5) * (1 + flat * .42), tallness = (1 + q) * (1 - flat), own: [number, number, number, number] = [k * wide, k * tallness, m[0] - FEET[0] * k * wide, m[1] + 4 * m[2] - FEET[1] * k * tallness]; let view: View;
    if (pose) { chest[0] = antics.x; chest[1] -= antics.up; }
    if (home >= 1) view = [own[0] * K, 0, 0, own[1] * K, own[2] * K, own[3] * K];
    else {
      const c = secondCamera(frame, W, screen, film), s = c.s * (k / c.s) ** home, X = mix(W / 2 + (chest[0] - c.x) * c.s, own[2] + chest[0] * own[0], home), Y = mix(screen / 2 + (chest[1] - c.y) * c.s, own[3] + chest[1] * own[1], home);
      view = [s * K, 0, 0, s * K, (X - chest[0] * s) * K, (Y - chest[1] * s) * K];
    }
    {
      // His own shade, wider and darker the lower he is.
      const e = clamp(1 - (Math.max(0, 500 - chest[1]) * him.k + high / m[2] + me.y) / 620) * home, l = him.w * mix(.55, 1, span(frame, 178, 200)), x0 = him.X + (chest[0] - 922) * him.k;
      if (e > .01) { g.globalAlpha = e; g.beginPath(); w.trace(([[-.3, 8], [-.2, 14], [.12, 6], [.4, 10], [.52, -14], [.5, -46], [.3, -74], [.04, -80], [-.12, -40]] as Point[]).map(([x, z]) => w.see(x0 + x * l, 0, z))); g.fillStyle = SHADE; g.fill(); g.globalAlpha = 1; }
    }
    if (frame < 166) { pen.view(view); film.exitportal(); g.setTransform(K, 0, 0, K, 0, 0); }
    const wind: Air = frame < 154 ? 'portal' : 'sky', box = boxOf({ x: (W / 2 * K - view[4]) / view[0], y: (screen / 2 * K - view[5]) / view[3], s: view[0] / K }, W, screen);
    if (free > 0) { air(view, box, wind, t, free, film.eye(), 'under'); air(view, box, wind, t, free, film.eye(), 'papers'); g.setTransform(K, 0, 0, K, 0, 0); }

    const thing = (o: Thing) => {
      if (o.u < .02) return; const e = w.see(o.x, 0, o.z); if (Math.abs(e[0] - W / 2) > W / 2 + 70 * e[2]) return;
      const n = Math.min(1, .5 + o.u * .5) * o.e; w.air(through(o.haze)); white(0);
      (o.tall ? TALL : LOW)[o.kind](w.pen(at(move(o.x, o.y, o.z), turnY(o.turn), size(n, Math.max(.02, o.u) * o.h * o.e, n)), clamp(L.line * e[2] / L.u, .8, 5)), t, shaded(o.a), shaded(o.b), o.q); w.air(null);
    };
    const figure = () => {
      if (settled && antics.on) { playful(); return; }
      pen.tint(inBlue); pen.view(afloat(view, chest, free, t, frame > 148)); film.figure(); film.joke(); pen.tint(null);
      if (frame < 212) { const s = view[0], shift = (tall ? 405 : 92) * home * him.k * m[2] * K; pen.view([s, 0, 0, s, view[4] + shift, view[5]]); film.props(); }
      if (free > 0) air(view, box, wind, t, free, film.eye(), 'near'); g.setTransform(K, 0, 0, K, 0, 0);
    };
    /** With his tricks: a stage of its own, as large as he is and not pressed flat with him. */
    const playful = () => {
      const plain: View = [k * K, 0, 0, k * K, (m[0] - FEET[0] * k) * K, (m[1] + 4 * m[2] - FEET[1] * k) * K]; g.setTransform(...plain); antics.behind(g);
      if (antics.sink > 1) { g.save(); g.beginPath(); g.moveTo(0, -4000); g.lineTo(1860, -4000); g.lineTo(1860, FEET[1]); g.lineTo(1008, FEET[1]); g.bezierCurveTo(1004, FEET[1] + 22, 856, FEET[1] + 22, 852, FEET[1]); g.lineTo(0, FEET[1]); g.closePath(); g.clip(); }
      pen.tint(inBlue); pen.view(view); film.figure(); film.joke(); pen.tint(null); if (antics.sink > 1) g.restore();
      const high = antics.house();
      if (high >= 0) { g.setTransform(K, 0, 0, K, 0, 0); const e = tall ? 1.5 : 1.75; white(0); TALL[3](w.pen(at(move(him.X, 22 + high * 230, 6), size(e, e * (high ? 1.04 : 1), e)), L.line * 1.3), t, shaded(P), shaded(B), .3); }
      g.setTransform(...plain); antics.front(g, small.matches || matchMedia('(pointer: coarse)').matches); g.setTransform(K, 0, 0, K, 0, 0);
    };
    { const [x, y] = antics.head; head = [m[0] + (x - FEET[0]) * k, m[1] + (y - FEET[1]) * k]; }
    let n = 0; const until = (z: number) => { for (; n < things.length && things[n].z <= z; n++) thing(things[n]); };

    // From the back to the front: a skyline, the sign, the town in front of the sign, him, and what is closest.
    until(SIGN); frameOf(); letters(px, py, pointed, step); until(0); figure();
    // The edge of the ground is the footer: a thick slab. What stands at the very front reaches over it.
    until(L.edge); if (playable) blocks(); const rim = Math.max(8, 12 * L.u); g.fillStyle = SLAB; g.fillRect(0, top, W, H - top + 2); g.fillStyle = RIM; g.fillRect(0, top, W, rim); g.beginPath(); g.moveTo(0, top); g.lineTo(W, top); g.moveTo(0, top + rim); g.lineTo(W, top + rim); w.stroke(L.line);
    // The two in front of it throw their shade on its paper.
    g.save(); g.beginPath(); g.rect(0, top + rim, W, H); g.clip(); g.beginPath();
    for (const o of things) if (o.before !== undefined && o.u > .05) { const r = 27 * o.e * Math.min(1, o.u), l = 46 * o.e * o.u; w.trace(([[-r, r], [r, r], [r + l, r - l * .42], [r + l, -r - l * .42], [-r + l, -r - l * .42], [-r, -r]] as Point[]).map(([x, z]) => w.see(o.x + x, 0, o.z + z))); }
    g.fillStyle = PAPER_SHADE; g.fill(); g.restore();
    until(1e9); film.pose(null); return top - L.top;
  }

  /** The three blocks: one for each of his tricks. */
  function blocks() {
    const n = L.key; white(0);
    keys.forEach((o, i) => {
      if (o.u < .03) return; const tones = shaded(o.tones), tall = Math.max(.03, o.u * (1 - o.s)), broad = Math.min(1, .5 + o.u * .5) * (1 + o.s * .16);
      const p = w.pen(at(move(o.x * n * NEXT / BLOCK, o.y, L.keyZ), turnY(o.turn * (1 - (i === hot ? 1 : 0))), size(broad, tall, broad)), L.line * .95); p.box(ORIGIN, 0, n / 2, 0, n, n, n, tones);
      const face = at(move(0, n / 2, n / 2 + .3), size(n)), [sign, cut] = SIGNS[i]; for (const ring of sign) p.draw(face, [ring], INK, 0); for (const ring of cut) p.draw(face, [ring], tones[1], 0);
    });
  }
  /** The steel that carries the sign. It stays as wide as the longest line; the words on it change and settle in the middle. */
  function frameOf() {
    const up = still ? 1 : clamp((since + .15) / .5); if (since < 0 || !up) return; const base = L.low - 6, { feet } = L; g.beginPath();
    const beam = (x: number, y: number, X: number, Y: number) => { const a = w.see(x, y * up, SIGN), b = w.see(X, Y * up, SIGN); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); };
    feet.forEach((x, i) => { beam(x, 0, x, base); const n = feet[i + 1]; if (n !== undefined) { beam(x, 0, n, base); beam(n, 0, x, base); } }); beam(feet[0] - 50, base, feet[feet.length - 1] + 84, base); L.over.forEach((x) => beam(x, base, x, L.first - 6));
    g.strokeStyle = STEEL; g.lineWidth = L.line * 1.7; g.stroke();
  }
  function letters(px: number, py: number, pointed: boolean, step: number) {
    let read = false;
    for (const o of sign) {
      if (!still) {
        const to = since >= 0 && (o.gone ? since < o.late : since > o.late) ? 1 : 0, firm = o.gone || since < 0; o.v += ((to - o.u) * (firm ? 260 : 170) - o.v * (firm ? 26 : 13)) * step; o.u = Math.max(0, o.u + o.v * step); o.x += (o.to - o.x) * (1 - Math.exp(-step * 9));
        busy = Math.max(busy, Math.abs(o.v), Math.abs(o.to - o.x), !o.gone && since < o.late ? 1 : 0); if (o.gone && since > o.late && o.u < .02) o.dead = true;
      }
      if (o.u < .02) continue;
      const p = w.see(o.x, o.y + L.lh / 2, SIGN), on = pointed && Math.abs(px - p[0]) < L.lw / 2 * p[2] && Math.abs(py - p[1]) < L.lh / 2 * p[2]; read ||= on; if (on && !o.on) { o.v += 5; if (sang <= 0) { hear.letter(Math.round(o.x / 100) + 7); sang = .08; } } o.on = on;
      w.pen(at(move(o.x, o.y, SIGN), size(1, o.u, 1)), L.line).solid(move(0, L.lh / 2, 0), letter(o.c, L.lw, L.lh), 34, shaded('#ef3f2f'), { top: '#fffaf0' });
    }
    if (sign.some((o) => o.dead)) sign = sign.filter((o) => !o.dead);
    if (!still && since >= 0) {
      // Whoever has the pointer on it is still reading.
      if (read) next = Math.max(next, since + 1.2);
      if (since > next) { for (const o of sign) if (!o.first && !o.gone) { o.gone = true; o.late = since + o.i * .03; } word = (word + 1) % WORDS.length; write(WORDS[word], false, since + .34); }
    }
    const full = sign[sign.length - 1]; dot.x += still ? 0 : (end.x - dot.x) * (1 - Math.exp(-step * 9)); lit = since >= 0 && (lit || full.u > .4);
    if (lit) w.pen(at(move(dot.x, dot.y, SIGN), size(1)), L.line).box(move(0, 0, 0), 0, 13, 0, 26, 26, 26, shaded('#ffd21f'));
  }
}
export type City = ReturnType<typeof createCity>;
