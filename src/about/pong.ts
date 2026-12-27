import { clamp } from '../stage/space';

/**
 * Table tennis against him, first to five. The bat goes sideways, and over the table and back. Where the ball meets it decides where it goes; how the hand
 * moves in that moment decides how: up and over it is topspin, on a high ball a smash, pulled back it is backspin, and sideways it bends.
 */
export const TABLE = { w: 142, l: 215, y: 66, net: 20 }, FIVE = 5, HIS = -236, BAT = [142, 292] as const;
export type Stroke = 'flat' | 'top' | 'back' | 'smash' | 'pop';
export type PongEvent = 'mine' | 'his' | 'bounce' | 'net' | 'point' | 'lost' | 'serve' | 'won' | 'over';
export interface Pong {
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; /** What it was hit with, and how it turns. */ how: Stroke; bend: number }; me: { x: number; y: number; z: number; hit: number; how: Stroke }; he: { x: number; z: number; hit: number }; score: [number, number]; phase: 'wait' | 'play' | 'done'; rally: number; trail: number[][];
  /** Where the hand is. */ point(x: number, z: number): void; /** How fast it moves, in units a second; up is positive. */ swing(across: number, up: number): void; step(dt: number): void; reset(): void; stun(seconds: number): void;
}
const G = 900, R = 8, REACH = 42, LIFT = 330, HARD = 560, PULL = -260, SPIN: Record<Stroke, [time: number, pull: number, on: number, up: number]> = { flat: [1, 1, 1, .86], top: [.86, 1.5, 1.24, .76], back: [1.24, .72, .66, .9], smash: [.47, 1, 1.05, .9], pop: [1.42, 1, .9, .86] };
export function createPong(tell: (event: PongEvent, how: Stroke) => void, rand: () => number = Math.random): Pong {
  let wait = 1, fast = 1, aim = [0, 238], last = '', bounces = 0, daze = 0, late = 0, slip = 0, across = 0, up = 0, gap = -1;
  const p: Pong = {
    ball: { x: 0, y: 120, z: HIS, vx: 0, vy: 0, vz: 0, how: 'flat', bend: 0 }, me: { x: 0, y: 92, z: 238, hit: 9, how: 'flat' }, he: { x: 0, z: HIS, hit: 9 }, score: [0, 0], phase: 'wait', rally: 0, trail: [],
    point(x, z) { aim = [clamp(x, -TABLE.w - 45, TABLE.w + 45), clamp(z, BAT[0], BAT[1])]; }, stun(seconds) { daze = Math.max(daze, seconds); },
    // A flick is over before the ball is there, so it counts for a moment longer.
    swing(x, y) { if (Math.abs(x) > Math.abs(across)) across = x; if (Math.abs(y) > Math.abs(up)) up = y; },
    reset() { p.score = [0, 0]; p.phase = 'wait'; wait = 1; p.rally = 0; p.trail = []; },
    step(dt) {
      const b = p.ball, { me, he } = p, fade = Math.exp(-dt * 7.5); daze -= dt; late -= dt; me.hit += dt; he.hit += dt; across *= fade; up *= fade; const quick = 1 - Math.exp(-dt * 30); me.x += (aim[0] - me.x) * quick; me.z += (aim[1] - me.z) * quick;
      me.y += ((last === 'his' && bounces && p.phase === 'play' ? clamp(b.y, 78, 205) : 92) - me.y) * (1 - Math.exp(-dt * 16));
      if (p.phase !== 'play') {
        he.x += (0 - he.x) * (1 - Math.exp(-dt * 4)); he.z += (HIS - he.z) * (1 - Math.exp(-dt * 6)); if (p.trail.length) p.trail.shift(); if (p.phase === 'wait') { b.x = he.x + 40; b.z = HIS + 20; b.y = 104 + Math.abs(Math.sin(wait * 5)) * 16; b.vx = b.vy = b.vz = b.bend = 0; } else { b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < R) { const hard = Math.abs(b.vy); b.y = R; b.vy = hard * .7; if (hard > 90) tell('bounce', 'pop'); } }
        if ((wait -= dt) <= 0) { if (p.phase === 'done') { if (Math.max(...p.score) >= FIVE) p.score = [0, 0]; p.phase = 'wait'; wait = .8; return; } fast = 1 + p.score[0] * .04; p.rally = 0; p.phase = 'play'; send('his', 'flat'); tell('serve', 'flat'); }
        return;
      }
      // Where it will be when it gets to him; he runs there, but only so fast: a little faster when he is behind, so that it stays close.
      const from = b.how === 'back' && last === 'mine' ? HIS + 46 : HIS, goal = last === 'mine' && b.vz < 0 ? b.x + b.vx * Math.max(0, (b.z - from) / -b.vz) + slip : b.x * .15, most = (daze > 0 ? 0 : 200 + (p.score[0] - p.score[1]) * 13) * dt; if (late <= 0) { he.x += clamp(goal - he.x, -most, most); he.z += clamp(from - he.z, -most, most); }
      const z = b.z, on = SPIN[b.how]; b.vy -= G * on[1] * dt; b.vx += b.bend * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; p.trail.push([b.x, b.y, b.z]); if (p.trail.length > (b.how === 'smash' ? 22 : 14)) p.trail.shift();
      if (z * b.z < 0 && b.y < TABLE.y + TABLE.net && Math.abs(b.x) < TABLE.w + 10) { b.vz *= -.12; b.vx *= .2; tell('net', b.how); end(last === 'mine' ? 1 : 0); return; }
      if (b.vy < 0 && b.y < TABLE.y + R && b.y > TABLE.y - 22 && Math.abs(b.x) < TABLE.w + 4 && Math.abs(b.z) < TABLE.l + 4) { b.y = TABLE.y + R; bounces++; tell('bounce', b.how); if (bounces === 1) { b.vy *= -on[3]; b.vz *= on[2]; if (b.how !== 'back') b.how = 'flat'; b.bend *= .4; } else { b.vy *= -.8; end(last === 'mine' ? 0 : 1); return; } }
      if (last === 'his') {
        // It has to bounce first. Then the bat may meet it wherever it is.
        const now = b.z - me.z, met = bounces && Math.abs(b.x - me.x) < REACH && b.y > 40 && (Math.abs(now) < 11 || gap < 0 && now >= 0); gap = now;
        if (met) { me.hit = 0; send('mine', up > HARD && b.y > TABLE.y + 56 ? 'smash' : up > LIFT ? 'top' : up < PULL ? 'back' : 'flat'); me.how = b.how; tell('mine', b.how); return; }
        if (b.z > 330) end(bounces ? 1 : 0);
      } else if (b.z < he.z) {
        if (!bounces) { end(1); return; } if (Math.abs(b.x - he.x) < 33 && b.z > he.z - 40) { he.hit = 0; const weak = rand() < (b.how === 'back' ? .72 : p.ball.vz < -1050 ? .8 : .1); send('his', weak ? 'pop' : p.rally > 5 && rand() < .22 ? 'top' : 'flat'); tell('his', b.how); return; } if (b.z < HIS - 60) end(0);
      }
      if (p.phase === 'play' && b.y < 20) end((last === 'mine') === !bounces ? 1 : 0);
    }
  };
  function send(who: 'mine' | 'his', how: Stroke) {
    const b = p.ball, side = who === 'mine' ? -1 : 1, off = b.x - p.me.x; let x: number; last = who; bounces = 0; gap = -1; p.rally++; p.trail = []; fast = Math.min(1.8, fast + .042); b.bend = 0; b.y = Math.max(b.y, 84);
    if (who === 'mine') {
      x = clamp(b.x * .2 + off / REACH * 124 + clamp(across * .04, -46, 46), -132, 132); late = how === 'smash' ? .2 : .13; slip = (rand() - .5) * ({ flat: 44, top: 74, back: 58, smash: 90, pop: 44 }[how] + /* He gets tired. */ Math.max(0, p.rally - 12) * 7);
      if (Math.abs(across) > 420) { b.bend = clamp(across * .5, -330, 330); slip += Math.sign(across) * 16; }
    // He plays to where you are not.
    } else x = p.rally < 3 ? (rand() - .5) * 150 : clamp((p.me.x > 0 ? -1 : 1) * (45 + 78 * rand()), -124, 124);
    const z = who === 'mine' ? side * (how === 'back' ? 70 + 40 * rand() : 105 + 75 * rand()) : how === 'pop' ? 62 + 30 * rand() : 66 + 62 * rand(), g = G * SPIN[how][1], low = TABLE.y + TABLE.net + 12; let T = .62 / fast * SPIN[how][0] * (how === 'pop' ? Math.max(1, fast * .9) : 1); b.how = how;
    // Over the net and onto the table, always: what would be too flat flies a little longer. A smash from too low down cannot do that, and is a topspin.
    for (;;) {
      b.vx = (x - b.x) / T - b.bend * T / 2; b.vz = (z - b.z) / T; b.vy = (TABLE.y + R - b.y + g * T * T / 2) / T; const over = Math.abs(b.z / b.vz); if (b.y + b.vy * over - g * over * over / 2 >= low) break;
      if (how === 'smash') { p.rally--; send(who, 'top'); return; } T *= 1.05;
    }
    across = up = 0;
  }
  function end(winner: 0 | 1) { p.score[winner]++; p.phase = 'done'; const over = p.score[winner] >= FIVE; wait = over ? 3.2 : 1.25; tell(winner ? 'lost' : 'point', p.ball.how); if (over) tell(winner ? 'over' : 'won', 'flat'); }
  return p;
}
