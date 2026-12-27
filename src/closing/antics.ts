import type { Body } from '../film/film.js';
import type { Paper } from '../stage/ink';
import { clamp, mix } from '../stage/space';

/**
 * What he does on the ground at the end: he says hi, turns a backflip and tosses the letter. Whoever taps him too often knocks him out, each time in
 * another way. All places are those of the film, in which he stands at 637; his joints are places in his own frame, whose middle is his chest.
 */
export type Trick = 'wave' | 'flip' | 'toss';
export type Knockout = 'flop' | 'flat' | 'nail' | 'dizzy';
/** What can be heard of it, and felt by the city around him. */
export type Beat = 'wave' | 'leap' | 'spin' | 'throw' | 'catch' | 'land' | 'slam' | 'fall' | 'crush' | 'hop' | 'hit' | 'pop' | 'whirl' | 'stars' | 'up';
type Pair = [number, number];
interface Pose {
  x: number; y: number; r: number; /** Seen from the side at 0, from behind below that. */ sx: number; head: number; tie: number;
  e0: Pair; h0: Pair; e1: Pair; h1: Pair; k0: Pair; f0: Pair; k1: Pair; f1: Pair; toe: Pair;
  /** At 1 his feet stay where they are on the ground, whatever the rest of him does. */ lock: number;
  /** How far he is off the ground, pressed flat, and in it. */ up: number; flat: number; sink: number;
  /** At 1 the letter is on its own, at `free`: across, down, turn. */ loose: number; free: [number, number, number];
}
type Ease = 'in' | 'out' | 'both' | 'line' | 'back';
type Key = [at: number, pose: Partial<Pose>, ease?: Ease];
interface Act { long: number; keys: Key[]; beats?: [number, Beat][]; more?(p: Pose, t: number): void }

const SIZE = .859, GROUND = 637, RAD = Math.PI / 180, INK = '#0b0b0f', CREAM = '#fffaf0', RED = '#ef3f2f', YELLOW = '#ffd21f';
/** The last picture of the film. */
const REST: Pose = { x: 921.916, y: 505.09, r: -23.056, sx: 1, head: 32, tie: -25.491, e0: [-92, -63], h0: [-141, -86], e1: [104, -5], h1: [151, 18], k0: [-107, 28], f0: [-130, 91.616], k1: [28, 158.864], f1: [144, 208.236], toe: [19.056, 19.056], lock: 0, up: 0, flat: 0, sink: 0, loose: 0, free: [743.5, 490.5, -6] };
const HOME: Partial<Pose> = { ...REST, r: undefined }, DOWN = 594;
const TUCK: Partial<Pose> = { e0: [-84, -8], h0: [-66, 34], e1: [84, -8], h1: [62, 34], k0: [-66, 2], f0: [-40, 84], k1: [62, 2], f1: [38, 84], toe: [30, -30], lock: 0, head: 26 };
const STAND: Partial<Pose> = { x: 930, y: 402, r: 0, head: 0, tie: 4, e0: [-62, 22], h0: [-58, 78], e1: [62, 22], h1: [58, 78], k0: [-24, 157], f0: [-26, 254], k1: [24, 157], f1: [26, 254], toe: [0, 0], lock: 0 };
/** On his belly, head to the left, and on his back, head to the right. */
const BELLY: Partial<Pose> = { x: 940, y: DOWN, head: 14, tie: 60, e0: [-58, -92], h0: [-46, -150], e1: [66, -84], h1: [22, -146], k0: [-32, 152], f0: [-34, 250], k1: [38, 146], f1: [6, 236], toe: [58, 40], lock: 0 };
const BACK: Partial<Pose> = { x: 900, y: DOWN, r: 90, head: -14, tie: -70, e0: [-20, 26], h0: [36, 62], e1: [78, -78], h1: [44, -138], k0: [-74, 116], f0: [2, 178], k1: [34, 154], f1: [40, 250], toe: [-20, -50], lock: 0 };

const hill = (t: number, a: number, b: number, high: number) => { const u = clamp((t - a) / (b - a)); return 4 * u * (1 - u) * high; };
const inside = (t: number, a: number, b: number) => t >= a && t < b;
const EASE: Record<Ease, (u: number) => number> = { line: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2, both: (u) => u * u * (3 - 2 * u), back: (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 };
/** The letter sails down like a sheet of paper: from where and when, to where and when. */
const sail = (p: Pose, t: number, [a, x, y]: number[], [b, X, Y]: number[], turn = 0) => { const u = clamp((t - a) / (b - a)), k = 1 - (1 - u) ** 1.6; p.free = [mix(x, X, u) + Math.sin(u * 11) * 46 * (1 - u), mix(y, Y, k), mix(-40, turn, u) + Math.sin(u * 11 + 1) * 30 * (1 - u)]; };

const ACTS: Record<Trick | Knockout, Act> = {
  wave: {
    long: 1.75, beats: [[.1, 'wave']],
    keys: [[0, { lock: 1 }], [.2, { y: 499, r: -17, head: 12, e1: [88, -84], h1: [66, -138] }, 'back'], [.38, { h1: [124, -122] }, 'both'], [.56, { h1: [58, -140] }, 'both'], [.74, { h1: [126, -120], y: 502 }, 'both'], [.92, { h1: [58, -140], y: 499 }, 'both'], [1.1, { h1: [122, -124] }, 'both'], [1.28, { h1: [80, -136] }, 'both'], [1.75, { ...HOME, r: REST.r, lock: 1 }, 'both']]
  },
  flip: {
    long: 1.32, beats: [[.12, 'leap'], [.3, 'spin'], [1.02, 'land']],
    keys: [[0, { lock: 1 }], [.2, { y: 541, r: -34, head: 40, e1: [92, 28], h1: [112, 82] }, 'out'], [.3, { ...STAND, r: -8, y: 440, e1: [80, -80], h1: [96, -140] }, 'out'], [.46, { ...TUCK, r: 60, y: 480, x: 925 }, 'both'], [.8, { r: 262 }, 'line'], [1.02, { ...HOME, r: REST.r + 360 }, 'both'], [1.32, {}]],
    more: (p, t) => { p.up = hill(t, .25, 1.02, 168); }
  },
  toss: {
    long: 1.5, beats: [[.22, 'throw'], [1.1, 'catch']],
    keys: [[0, { lock: 1 }], [.18, { h0: [-128, -34], e0: [-88, -34], y: 512, head: 38 }, 'out'], [.32, { h0: [-118, -134], e0: [-88, -88], y: 497, head: 6, loose: 1 }, 'out'], [.9, { h0: [-132, -104], head: 4 }, 'both'], [1.08, { h0: REST.h0, e0: REST.e0, head: 26, loose: 1 }, 'both'], [1.1, { loose: 0 }], [1.2, { h0: [-138, -60], e0: [-90, -48], y: 511, head: 38 }, 'out'], [1.5, { ...HOME, r: REST.r, lock: 1 }, 'both']],
    more: (p, t) => { const u = clamp((t - .26) / .84); p.free = [743.5 + Math.sin(u * Math.PI) * 14, 490.5 - 4 * u * (1 - u) * 178, -6 - 720 * u]; }
  },
  // Two turns are too many: he lands on his belly.
  flop: {
    long: 4.5, beats: [[.12, 'leap'], [.3, 'spin'], [.7, 'whirl'], [1.3, 'slam'], [1.75, 'stars'], [3.25, 'up'], [3.85, 'land']],
    keys: [[0, { lock: 1 }], [.2, { y: 545, r: -36, head: 40, e1: [92, 28], h1: [112, 82] }, 'out'], [.3, { ...STAND, r: -8, y: 440, e1: [80, -80], h1: [96, -140] }, 'out'], [.46, { ...TUCK, r: 90, y: 480 }, 'both'], [.9, { r: 470, x: 935 }, 'line'], [1.12, { ...BELLY, r: 590, y: 540, k0: [-60, 140], f0: [-96, 214], k1: [60, 130], f1: [104, 200], loose: 1 }, 'line'], [1.3, { ...BELLY, r: 630 }, 'in'],
      [1.42, { k1: [50, 130], f1: [96, 176] }, 'out'], [1.6, { k1: BELLY.k1, f1: BELLY.f1 }, 'in'], [2.55, {}], [2.75, { head: -16 }, 'out'], [2.95, { head: 4 }, 'both'], [3.1, { head: -14 }, 'both'], [3.25, { y: 578, r: 640, e0: [-70, -60], h0: [-60, -98] }, 'both'], [3.5, { ...TUCK, r: 672, y: 500, x: 930 }, 'out'], [3.6, { loose: 1 }], [3.85, { ...HOME, r: REST.r + 720 }, 'both'], [4.5, {}]],
    more: (p, t) => { p.up = hill(t, .25, 1.3, 292) + hill(t, 1.3, 1.52, 13) + hill(t, 3.25, 3.85, 96); sail(p, t, [1.0, 760, 330], [2.7, 716, 572], -8); if (t > 3.45) { const u = EASE.both(clamp((t - 3.45) / .4)); p.free = [mix(716, 743.5, u), mix(572, 490.5, u) - 60 * Math.sin(u * Math.PI), mix(-8, -6, u)]; } if (t > 3.85) p.loose = 0; }
  },
  // A house of the city sits down on him.
  flat: {
    long: 4.3, beats: [[.05, 'fall'], [.62, 'crush'], [1.62, 'hop'], [2.75, 'pop'], [3.1, 'land']],
    keys: [[0, { lock: 1 }], [.22, { head: -20, y: 509 }, 'out'], [.5, { head: -30, e1: [84, -66], h1: [70, -120], h0: [-120, -110], e0: [-84, -78] }, 'both'], [.62, { ...STAND, r: 0, y: 402, e0: [-94, -36], h0: [-146, -30], e1: [94, -36], h1: [146, -30], k0: [-60, 132], f0: [-104, 214], k1: [60, 132], f1: [104, 214], flat: .4 }, 'in'], [.66, { y: 436, flat: .8, head: 0 }], [2.62, {}], [2.75, { flat: .88 }, 'both'], [2.88, { ...STAND, flat: -.3, e0: [-80, -80], h0: [-92, -138], e1: [80, -80], h1: [92, -138] }, 'out'], [3.02, { ...HOME, r: REST.r, flat: .16 }, 'both'], [3.2, { flat: -.05 }, 'both'], [3.4, { flat: 0 }, 'both'], [4.3, {}]],
    more: (p, t) => { p.up = hill(t, 2.76, 3.1, 60); if (inside(t, 1.7, 2.6)) p.flat += Math.sin((t - 1.7) * 22) * .03 * (1 - (t - 1.7) / .9); }
  },
  // Knocked into the ground like a nail. What is left holds up the letter.
  nail: {
    long: 5.1, beats: [[.7, 'hit'], [1.2, 'hit'], [1.7, 'hit'], [3.3, 'pop'], [3.5, 'whirl'], [4.25, 'land']],
    keys: [[0, { lock: 1 }], [.12, { y: 535, head: 40 }, 'out'], [.34, { ...STAND, h0: [-64, 70], h1: [64, 70] }, 'both'], [.5, { head: -18 }, 'both'], [.7, { head: -4 }], [.75, { sink: 112, head: 16 }, 'out'], [1.0, { head: -8 }, 'both'], [1.2, {}], [1.25, { sink: 212, head: 16 }, 'out'], [1.4, { e0: [-84, -84], h0: [-84, -142] }, 'both'], [1.7, {}], [1.75, { sink: 286, head: 6 }, 'out'],
      [2.0, { h0: [-96, -160] }, 'back'], [2.25, { h0: [-72, -164] }, 'both'], [2.5, { h0: [-96, -160] }, 'both'], [2.75, { h0: [-72, -164] }, 'both'], [3.1, { sink: 294, h0: [-84, -150] }, 'both'], [3.3, { sink: 298 }, 'in'], [3.42, { sink: 0, e1: [80, -80], h1: [92, -138] }, 'line'], [3.6, { ...TUCK, r: 40, y: 480 }, 'both'], [4.0, { r: 270 }, 'line'], [4.25, { ...HOME, r: REST.r + 360 }, 'both'], [5.1, {}]],
    more: (p, t) => { p.up = hill(t, .14, .36, 26) + hill(t, 3.36, 4.25, 236); }
  },
  // Round and round, until he falls over.
  dizzy: {
    long: 5.2, beats: [[.05, 'leap'], [.35, 'whirl'], [1.1, 'whirl'], [2.72, 'slam'], [2.9, 'stars'], [4.2, 'up'], [4.72, 'land']],
    keys: [[0, { lock: 1 }], [.12, { y: 535, head: 40 }, 'out'], [.34, { ...STAND, e0: [-96, -40], h0: [-148, -44], e1: [96, -40], h1: [148, -44], k1: [40, 120], f1: [0, 190], toe: [34, 30], y: 398 }, 'both'], [1.95, {}], [2.12, { r: -11, x: 920, k1: STAND.k1, f1: [40, 250], toe: [6, 0], y: 404, h0: [-140, -80] }, 'both'], [2.34, { r: 10, x: 938, h1: [140, -90] }, 'both'], [2.46, { r: 6, loose: 1 }, 'both'], [2.72, { ...BACK, k0: [-60, 130], f0: [-96, 216] }, 'in'], [2.86, { k0: [-86, 90], f0: [-120, 170], k1: [-10, 150], f1: [-64, 226] }, 'out'], [3.1, { ...BACK }, 'in'],
      [3.5, { f0: [-20, 184] }, 'both'], [3.62, { f0: [2, 178] }, 'in'], [4.2, { r: 84 }, 'both'], [4.45, { ...TUCK, r: 20, y: 500, x: 930 }, 'out'], [4.72, { ...HOME, r: REST.r }, 'both'], [5.2, {}]],
    more: (p, t) => {
      p.up = hill(t, .14, .36, 26) + hill(t, 2.72, 2.92, 12) + hill(t, 4.2, 4.72, 92); if (inside(t, .3, 1.96)) { const u = (t - .3) / 1.66, turn = Math.cos((u < .8 ? u * u * 6.25 : 4 + (u - .8) * 5) * Math.PI * 2); p.sx = Math.abs(turn) < .07 ? .07 * Math.sign(turn || 1) : turn; p.tie = 4 + 60 * Math.sin(Math.min(1, u) * Math.PI); }
      sail(p, t, [2.4, 800, 330], [3.6, 898, 536], 8); if (t > 4.3) { const u = EASE.both(clamp((t - 4.3) / .42)); p.free = [mix(898, 743.5, u), mix(536, 490.5, u) - 70 * Math.sin(u * Math.PI), mix(8, -6, u)]; } if (t > 4.72) p.loose = 0;
    }
  }
};
/** Each moment holds the whole pose, not only what is new in it. */
const whole = (keys: Key[]): [number, Pose, Ease][] => { let last = REST; return keys.map(([at, pose, ease = 'line']) => { last = { ...last }; for (const [name, v] of Object.entries(pose)) if (v !== undefined) (last as unknown as Record<string, unknown>)[name] = v; return [at, last, ease]; }); };
const READY = Object.fromEntries(Object.entries(ACTS).map(([name, act]) => [name, whole(act.keys)])) as Record<Trick | Knockout, ReturnType<typeof whole>>;
const between = (a: Pose, b: Pose, u: number): Pose => { const to = {} as Record<string, unknown>; for (const name of Object.keys(a) as (keyof Pose)[]) { const p = a[name], q = b[name]; to[name] = typeof p === 'number' ? mix(p, q as number, u) : p.map((v, i) => mix(v, (q as number[])[i], u)); } return to as unknown as Pose; };
const posed = (name: Trick | Knockout, t: number): Pose => { const keys = READY[name]; let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const [a, from] = keys[i], [b, to, ease] = keys[i + 1], p = between(from, to, EASE[ease](clamp((t - a) / (b - a)))); ACTS[name].more?.(p, t); return p; };

const place = (p: Pose, [x, y]: readonly number[]): Pair => { const c = Math.cos(p.r * RAD), s = Math.sin(p.r * RAD), a = x * SIZE * p.sx, b = y * SIZE; return [p.x + a * c - b * s, p.y - p.up + p.sink + a * s + b * c]; };
const back = (p: Pose, [x, y]: Pair): Pair => { const c = Math.cos(p.r * RAD), s = Math.sin(p.r * RAD), a = x - p.x, b = y - p.y; return [(a * c + b * s) / SIZE, (b * c - a * s) / SIZE]; };
const FEET = (['k0', 'f0', 'k1', 'f1'] as const).map((name) => place(REST, REST[name]));
/** In his hand the letter turns with him. */
const HELD = (() => { const [x, y] = place(REST, REST.h0), [a, b] = back({ ...REST }, [x - 44, y + 6]); return [a - REST.h0[0], b - REST.h0[1]]; })();
function body(p: Pose): Body {
  const legs = [p.k0, p.f0, p.k1, p.f1].map((v, i): Pair => { if (p.lock < .001) return v; const [x, y] = back(p, FEET[i]); return [mix(v[0], x, p.lock), mix(v[1], y, p.lock)]; }), held = place(p, [p.h0[0] + HELD[0], p.h0[1] + HELD[1]]);
  const free = p.free, u = p.loose;
  return { x: p.x, y: p.y - p.up + p.sink, r: p.r, sx: SIZE * p.sx, sy: SIZE, head: p.head, tie: p.tie, elbow: [p.e0, p.e1], hand: [p.h0, p.h1], knee: [legs[0], legs[2]], foot: [legs[1], legs[3]], shoe: p.toe.map((v) => mix(v, -p.r - 4, p.lock)), holds: true, mail: [mix(held[0], free[0], u), mix(held[1], free[1], u), mix(-6 + p.r - REST.r, free[2], u), 1.12] };
}

const HI = ['Hi!', 'Hello!', 'Hey you!'], ENOUGH = ['Easy.', 'Stop it.', 'Last warning.'], AFTER: Record<Knockout, [number, string]> = { flop: [2.1, 'Ouch.'], flat: [3.3, 'Rude.'], nail: [2.1, 'I give up.'], dizzy: [3.3, 'Is it Monday?'] };
/** After so many taps in a row he is knocked out; one of them is forgotten in so many seconds. */
const PATIENCE = 5.4, FORGETS = 1.5;
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number; long: number; star: boolean }

export function createAntics(beat: (what: Beat) => void) {
  let act: Trick | Knockout | null = null, t = 0, from: Pose | null = null, now: Pose = REST, anger = 0, said = '', until = 0, clock = 0, greeting = 0, round: Knockout[] = ['flop', 'flat', 'nail', 'dizzy'], last: Knockout | null = null, puffs: Puff[] = [];
  const out = () => act !== null && act in AFTER;
  const say = (text: string, long: number) => { said = text; until = clock + long; };
  const start = (name: Trick | Knockout) => { from = act ? { ...now, r: ((now.r + 180) % 360 + 360) % 360 - 180 } : null; act = name; t = 0; };
  const dust = (x: number, y: number, n: number, force: number) => { for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, k = .35 + (i * 37 % 10) / 14; puffs.push({ x: x + side * (20 + i * 6), y, vx: side * 420 * k * force, vy: -90 * k * force, r: 11 + (i * 53 % 9), age: 0, long: .42 + k * .3, star: i % 5 === 4 }); } };
  return {
    /** Something is going on with him. */ get on() { return act !== null || puffs.length > 0 || clock < until; },
    /** He is knocked out, and nothing can be asked of him. */ get out() { return out(); },
    get up() { return now.up; }, get x() { return now.x; }, get flat() { return act ? now.flat : 0; }, get sink() { return act ? now.sink : 0; },
    /** What he says. */ get words() { return clock < until ? said : ''; }, get head(): Pair { const at = act ? place(now, [-2, -128]) : place(REST, [-2, -128]); return act === 'flat' && now.flat > .3 ? [at[0], 560] : now.up < 30 && Math.abs(now.r % 180) > 60 ? [at[0], at[1] - 74] : [at[0], Math.min(at[1], GROUND - 60)]; },
    /** Somebody asks for something, or pokes him. Says whether he still puts up with it. */
    ask(name: Trick | null) {
      if (out()) return false; anger++;
      if (anger >= PATIENCE) { anger = 0; until = 0; last = round.shift()!; start(last); if (!round.length) { round = (Object.keys(AFTER) as Knockout[]).sort(() => Math.random() - .5); if (round[0] === last) round.reverse(); } return false; }
      if (anger >= 3) say(ENOUGH[Math.min(2, Math.floor(anger - 3))], 1.3); else if (name === 'wave') say(HI[greeting++ % HI.length], 1.7);
      if (name) start(name); return true;
    },
    stop() { act = null; now = REST; anger = 0; until = 0; puffs = []; },
    step(dt: number) {
      clock += dt; anger = Math.max(0, anger - dt / FORGETS); for (const p of puffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 4.5); p.vy += 190 * dt; } if (puffs.length) puffs = puffs.filter((p) => p.age < p.long);
      if (!act) return; const before = t; t += dt; const passed = (at: number) => before < at && t >= at, name = act;
      for (const [at, what] of ACTS[name].beats || []) if (passed(at)) { beat(what); if (what === 'slam') dust(905, GROUND - 6, 16, 1.15); else if (what === 'crush') dust(930, GROUND - 6, 18, 1.4); else if (what === 'land') dust(915, GROUND - 6, 8, .7); else if (what === 'hit') dust(930, GROUND - 4, 8, .8); else if (what === 'pop' && name === 'nail') dust(930, GROUND - 4, 14, 1); }
      if (name in AFTER) { const [at, text] = AFTER[name as Knockout]; if (passed(at)) say(text, 1.5); }
      if (t >= ACTS[name].long) { act = null; now = REST; return; } now = posed(name, t); if (from && t < .14) now = between(from, now, EASE.both(t / .14)); else from = null;
    },
    body: () => (act ? body(now) : null),
    /** How far above the ground the house is that comes down on him, in his own heights, or -1. */
    house: () => { if (act !== 'flat' || t > 2.3) return -1; if (t < .62) return 3.4 * (1 - (t / .62) ** 2); if (t < 1.62) return hill(t, .62, .86, .13) + hill(t, 1.1, 1.24, .05); return ((t - 1.62) / .42) ** 1.7 * 2.6; },
    /** Behind him: the far half of the stars, and the hole. */
    behind(g: Paper) { if (act === 'nail' && t > .72 && t < 4) { const k = clamp((t - .72) / .06) * (1 - clamp((t - 3.5) / .3)); g.beginPath(); g.ellipse(930, GROUND, 78 * k, 17 * k, 0, 0, 7); g.fillStyle = '#0d1470'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } stars(g, false); },
    /** In front of him: stars, dust, and what knocks on his head. */
    front(g: Paper, touch: boolean) {
      stars(g, true);
      for (const p of puffs) { const u = p.age / p.long, r = p.r * (u < .2 ? .5 + u * 2.5 : 1 - (u - .2) * .8) ; g.fillStyle = p.star ? YELLOW : CREAM; g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); if (p.star) star(g, p.x, p.y - 26, r * 1.1, p.age * 5); else g.ellipse(p.x, p.y, r * 1.25, r, 0, 0, 7); g.fill(); g.stroke(); }
      if (act !== 'nail' || t > 2.3) return;
      // It hangs over his head, goes up, and comes down three times. A mouse sees its own arrow, a finger sees a finger.
      const top = GROUND - 343 + now.sink, hits = [.7, 1.2, 1.7], next = hits.find((h) => t < h), last = [...hits].reverse().find((h) => t >= h); let lift: number;
      if (next === undefined) lift = 640 * clamp((t - 1.84) / .42) ** 2; else if (last === undefined) lift = t < .5 ? mix(560, 150, EASE.out(clamp(t / .5))) : 150 * (1 - ((t - .5) / .2) ** 2); else { const u = (t - last) / (next - last); lift = u < .2 ? 0 : u < .62 ? 170 * EASE.out((u - .2) / .42) : 170 * (1 - ((u - .62) / .38) ** 2); }
      if (t < 1.84 || next === undefined) pusher(g, 930, top - lift + (last !== undefined && t - last < .06 ? 4 : 0), touch);
    }
  };

  function star(g: Paper, x: number, y: number, r: number, turn: number) { for (let i = 0; i < 10; i++) { const a = turn - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); }
  function stars(g: Paper, near: boolean) {
    const span = act === 'flop' ? [1.7, 3.2] : act === 'dizzy' ? [2.86, 4.15] : null; if (!span || !inside(t, span[0], span[1])) return;
    const k = Math.min(1, (t - span[0]) * 6, (span[1] - t) * 6), [x, y] = place(now, [-2, -96]);
    for (let i = 0; i < 4; i++) { const a = t * 4.6 + i * Math.PI / 2, s = Math.sin(a); if (s > 0 !== near) continue; g.beginPath(); star(g, x + Math.cos(a) * 82 * k, y - 34 + s * 21 * k, (12 + s * 3) * k, a * .6); g.fillStyle = i % 2 ? CREAM : YELLOW; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); }
  }
  /** Its tip is at `x`, `y`. */
  function pusher(g: Paper, x: number, y: number, touch: boolean) {
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath();
    if (touch) {
      g.moveTo(x - 33, y - 700); g.lineTo(x - 33, y - 34); g.bezierCurveTo(x - 33, y + 10, x + 33, y + 10, x + 33, y - 34); g.lineTo(x + 33, y - 700); g.closePath(); g.fillStyle = CREAM; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 19, y - 52); g.lineTo(x - 19, y - 24); g.bezierCurveTo(x - 19, y - 2, x + 19, y - 2, x + 19, y - 24); g.lineTo(x + 19, y - 52); g.closePath(); g.fillStyle = '#ff9dba'; g.fill(); g.lineWidth = 2.6; g.stroke();
      for (const d of [96, 104]) { g.beginPath(); g.moveTo(x - 16, y - d); g.lineTo(x + 16, y - d - 2); g.stroke(); } return;
    }
    // The arrow of this section, on its head.
    const a = 197 * RAD, c = Math.cos(a) * 5.4, s = Math.sin(a) * 5.4; [[2, 2], [12, 39], [19, 25], [33, 22]].forEach(([u, v], i) => { const X = x + (u - 2) * c - (v - 2) * s, Y = y + (u - 2) * s + (v - 2) * c; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); g.fillStyle = RED; g.fill(); g.stroke();
  }
}
export type Antics = ReturnType<typeof createAntics>;
