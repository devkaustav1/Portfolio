import { clamp, mix } from '../stage/space';

/**
 * Penalties against him. A swipe is the shot: it ends where the ball goes, its bend is the bend of the ball, and a quick one is a hard one.
 * He shuffles on his line, sees the ball a little late, and trusts his eyes: a bent ball starts out for somewhere else. Nothing here knows about drawing.
 */
export const GOAL = { w: 200, h: 150, z: -150 }, SPOT = 165, BALL = 17, ROUND = 5;
export type KickEvent = 'shot' | 'bounce' | 'goal' | 'saved' | 'post' | 'wide' | 'ready' | 'won' | 'lost';
export interface Kick {
  phase: 'aim' | 'fly' | 'after'; /** Seconds in it. */ time: number; ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; roll: number; side: number }; power: number; /** How far the ball swings out half way. */ bend: number;
  keeper: { x: number; y: number; lean: number; hand: [number, number]; reach: number }; /** True for every goal of this round, false for the others. */ shots: boolean[]; last: KickEvent | '';
  /** Where the net gives way, and how far. */ net: { x: number; y: number; push: number; v: number }; /** Where the ball has been, for its streak. */ trail: number[][];
  /** Through this point of the goal, swinging out by `bend` on the way, as hard as `power` from 0 to 1. */ shoot(x: number, y: number, bend: number, power: number): void;
  step(dt: number): void; reset(): void; /** He is out for that long. */ stun(seconds: number): void;
}
export function createKick(tell: (event: KickEvent, force: number) => void, rand: () => number = Math.random): Kick {
  const bell = () => (rand() + rand() + rand() - 1.5) * 1.15;
  let clock = rand() * 9, flight = 1, target = [0, 0], sees = [0, 0], bias = 0, late = .2, daze = 0, turned = false, hopped = false;
  const from = { x: 0, y: BALL, z: SPOT }, rest = { vx: 0, vy: 0, vz: 0, side: 0 };
  const k: Kick = {
    phase: 'aim', time: 0, ball: { ...from, ...rest, roll: 0 }, power: 0, bend: 0, keeper: { x: 0, y: 0, lean: 0, hand: [0, 50], reach: 0 }, shots: [], last: '', net: { x: 0, y: 0, push: 0, v: 0 }, trail: [],
    stun(seconds) { daze = Math.max(daze, seconds); },
    reset() { k.phase = 'aim'; k.time = 0; k.shots = []; k.last = ''; k.trail = []; Object.assign(k.ball, from, rest); },
    shoot(x, y, bend, power) {
      if (k.phase !== 'aim') return; const p = k.power = clamp(power), over = Math.max(0, p - .9) / .1, level = k.shots.filter(Boolean).length; k.bend = clamp(bend, -150, 150); k.phase = 'fly'; k.time = 0; turned = hopped = false; k.trail = []; flight = 1.04 - .5 * p;
      // Whoever only hits it hard sends it over the bar.
      target = [clamp(x, -430, 430) + bell() * (5 + 26 * over), Math.max(BALL, clamp(y, 0, 330) + bell() * (4 + 12 * over) + 34 * over)];
      late = .225 - .014 * level; const guess = rand() < .16; sees = guess ? [(rand() < .5 ? -1 : 1) * 130, 60] : [clamp(target[0] + k.bend * 1.35 + bell() * (62 - level * 6) + bias * 20, -190, 190), target[1] + bell() * 24]; k.keeper.reach = 0; k.ball.side = k.bend / 40; tell('shot', .5 + .5 * p);
    },
    step(dt) {
      clock += dt; k.time += dt; daze -= dt; const { keeper: he, ball: b, net } = k, level = k.shots.filter(Boolean).length;
      net.v += (-net.push * 190 - net.v * 9) * dt; net.push += net.v * dt;
      if (k.phase === 'fly') {
        // He dives where he thinks it goes. The longer he watches, the better he knows.
        const s = k.time / flight; if (k.time > late && daze <= 0) {
          if (!turned && s > .66) { turned = true; sees = [target[0] + bell() * 14, target[1] + bell() * 10]; }
          const dx = sees[0] - he.x, go = (204 + level * 24) * dt, body = clamp(Math.abs(dx) - 42, 0, 999); he.x += Math.sign(dx) * Math.min(body, go); he.reach = Math.min(1, he.reach + dt / .27);
          const arm = clamp(dx, -52, 52) * he.reach, high = clamp(sees[1], 20, 52 + 84 * he.reach); he.hand[0] = he.x + arm; he.hand[1] += (high - he.hand[1]) * (1 - Math.exp(-dt * 15)); he.lean += (-clamp(dx / 95, -1, 1) * 1.05 * he.reach - he.lean) * (1 - Math.exp(-dt * 13)); he.y = Math.max(0, he.hand[1] - 78) * .55 * he.reach;
        }
        // A flat one skips over the grass once.
        const low = target[1] < 36, hop = low ? (20 - 8 * k.power) * Math.abs(Math.sin(s * Math.PI * 2)) * (1 - s * .5) : 4 * s * (1 - s) * (44 - 34 * k.power), z = b.z, x = b.x;
        b.x = target[0] * s + k.bend * 4 * s * (1 - s); b.z = SPOT + (GOAL.z - SPOT) * s; b.y = BALL + (target[1] - BALL) * s + hop; b.vx = (b.x - x) / Math.max(dt, .001); b.vz = (b.z - z) / Math.max(dt, .001); b.roll += dt * (9 + 15 * k.power); k.trail.push([b.x, b.y, b.z]); if (k.trail.length > 26) k.trail.shift();
        if (low && !hopped && s > .5) { hopped = true; tell('bounce', .4 + .4 * k.power); }
        if (s >= 1) arrive();
      } else {
        const to = daze > 0 ? 0 : Math.sin(clock * 1.75) * 58 + Math.sin(clock * 3.3) * 20, ease = 1 - Math.exp(-dt * (k.phase === 'aim' ? 7 : 1.6)); if (k.trail.length) k.trail.shift();
        if (k.phase === 'aim' || k.time > .8) { he.x += (to - he.x) * ease; he.y += ((daze > 0 ? 0 : Math.abs(Math.sin(clock * 5.2)) * 7) - he.y) * ease; he.lean *= 1 - ease; he.reach *= 1 - ease; he.hand[0] += (he.x - he.hand[0]) * ease; he.hand[1] += (56 - he.hand[1]) * ease; }
        else he.y = Math.max(0, he.y - dt * 190);
        if (k.phase === 'after') {
          b.vy -= 720 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.roll += dt * Math.hypot(b.vx, b.vz) * .05;
          if (b.y < BALL) { const hard = Math.abs(b.vy); b.y = BALL; b.vy = hard * .58; b.vx *= .8; b.vz *= .8; if (hard > 70) tell('bounce', clamp(hard / 420, .12)); }
          // The net holds it back.
          if (k.last === 'goal') { if (b.z < GOAL.z - 42) { b.z = GOAL.z - 42; b.vz = Math.abs(b.vz) * .12; b.vx *= .3; } b.x = clamp(b.x, -GOAL.w + BALL, GOAL.w - BALL); }
          if (k.time > (k.shots.length >= ROUND ? 3.4 : 1.7)) { if (k.shots.length >= ROUND) k.shots = []; k.phase = 'aim'; k.time = 0; k.last = ''; k.trail = []; Object.assign(b, from, rest); tell('ready', 1); }
        }
      }
    }
  };
  function arrive() {
    const { keeper: he, ball: b } = k, [x, y] = target, X = Math.abs(x), speed = (SPOT - GOAL.z) / flight; let event: KickEvent;
    const body = Math.abs(x - he.x) < 27 + BALL * .5 && y < 132 + he.y, hands = Math.hypot(x - he.hand[0], y - he.hand[1]) < 24 + BALL * .6, arm = Math.abs(x - (he.x + he.hand[0]) / 2) < 26 && Math.abs(y - (he.hand[1] + 50) / 2) < 30;
    const post = (Math.abs(X - GOAL.w) < 10 && y < GOAL.h + 8) || (Math.abs(y - GOAL.h) < 9 && X < GOAL.w + 8), inside = X < GOAL.w && y < GOAL.h, across = (target[0] - 4 * k.bend) / flight;
    k.phase = 'after'; k.time = 0; b.x = x; b.y = y; b.z = GOAL.z; b.vx = across * .5; b.vy = 0; b.vz = -speed * .5;
    if (post) { event = 'post'; b.vz = speed * .42; b.vx = (rand() - .5) * 240; b.vy = 90; }
    else if (!inside) event = 'wide';
    else if (daze <= 0 && (body || hands || arm)) { event = 'saved'; b.vz = speed * (.3 + .2 * rand()); b.vx = Math.sign(x - he.x || 1) * (60 + 150 * rand()); b.vy = 190; }
    else { event = 'goal'; Object.assign(k.net, { x: x + across * .04, y, v: mix(380, 820, k.power) }); }
    bias = event === 'goal' ? Math.sign(x) * Math.min(1.6, Math.abs(bias) + .8) : bias * .6;
    k.last = event; k.shots.push(event === 'goal'); tell(event, .4 + .6 * k.power); if (k.shots.length >= ROUND) tell(k.shots.filter(Boolean).length > ROUND / 2 ? 'won' : 'lost', 1);
  }
  return k;
}

/** Reads a swipe: points of the picture with their time in ms, from the ball to where the hand let go. `wall` finds the point of the goal under one of the picture, `u` is how many dots a unit has. */
export function readSwipe(path: readonly (readonly [x: number, y: number, t: number])[], ball: readonly number[], u: number, wall: (x: number, y: number) => [number, number]) {
  if (path.length < 2) return null; const a = path[0], b = path[path.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], chord = Math.hypot(dx, dy); if (chord < 26 || dy > -14) return null;
  // The time counts from when the hand sets off. It may rest on the ball before.
  const go = path.find((p) => Math.hypot(p[0] - a[0], p[1] - a[1]) > 7) || b; let long = 0, out = 0; for (let i = 1; i < path.length; i++) long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  for (const p of path) { const d = ((p[0] - a[0]) * -dy + (p[1] - a[1]) * dx) / chord; if (Math.abs(d) > Math.abs(out)) out = d; }
  const speed = long / Math.max(24, b[2] - go[2] + 8) * 1000 / u, power = clamp(1 - Math.exp(-(speed - 100) / 700), .06); let [x, y] = wall(b[0], b[1]);
  // A short flick goes on the way it points, a little higher the harder it is.
  if (y < BALL) { const rise = 24 + 78 * power, [, ground] = [0, wall(b[0], b[1])[1]]; let q = 1; for (let i = 0; i < 60 && y < rise; i++) { q += .12; [x, y] = wall(ball[0] + (b[0] - a[0]) * q, ball[1] + (b[1] - a[1]) * q); } if (ground < -400) return null; }
  return { x, y, bend: clamp(out / chord, -.45, .45) * (SPOT - GOAL.z), power };
}
