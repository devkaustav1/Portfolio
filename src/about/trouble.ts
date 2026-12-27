import { CREAM, letter, shaded } from '../stage/blocks';
import { FLAT, INK, arc, at, clamp, disc, mix, move, rect, size, soft, turnZ, type Pen, type Place, type Point, type Ring } from '../stage/space';
import type { Sound } from '../core/effects';
import { pot, type Pose } from './him';

/** What a tall tower brings down on him: a little at five parcels, and more every five, up to thirty. Each is a short scene that only depends on its time. */
const { sin, cos, exp, abs, PI } = Math, LONG: Record<number, number> = { 5: 2.1, 10: 3.3, 15: 3.9, 20: 4.1, 25: 5.3, 30: 10 };
export const long = (level: number) => LONG[level] || 1;
/** What is heard, and when. */
export const CUES: Record<number, [when: number, name: Sound, gain: number][]> = {
  5: [[.02, 'comes down', .7], [.6, 'pot', 1]],
  10: [[.05, 'flung', .5], [.72, 'throw', .8], [.94, 'hammer', 1], [2.2, 'boing', .8], [2.35, 'twirl', .5]],
  15: [[.25, 'knock', .8], [.72, 'glove', 1], [.86, 'flung', .8], [2.5, 'comes down', .5], [3, 'thud', 1]],
  20: [[.1, 'crane', 1], [.98, 'snap', .8], [1.24, 'container', 1], [1.75, 'says', .5], [2.4, 'crane', .9], [2.85, 'boing', .8]],
  25: [[.2, 'fuse', 1], [1.1, 'rocket', 1], [2.5, 'bonk', 1], [2.52, 'confetti', .8], [3, 'chute', .8], [4.7, 'thud', .8]],
  30: [[.32, 'comes down', .6], [.9, 'pot', 1], [1.92, 'throw', .8], [2.14, 'hammer', 1], [3.2, 'container', .5], [3.5, 'taped', 1], [4.4, 'delivered', 1], [5.35, 'fuse', 1], [6, 'rocket', 1], [7.1, 'confetti', 1], [7.7, 'chute', .8], [9.4, 'touchdown', .8]]
};
/** What the sign says meanwhile. */
export const SHOUT: Record<number, [when: number, text: string][]> = { 5: [[.6, 'BONK!']], 10: [[.94, 'SPLAT!']], 15: [[.82, 'POW!']], 20: [[1.24, 'FRAGILE']], 25: [[1.2, 'LIFT OFF']], 30: [[0, 'THIRTY!'], [2.14, 'SPLAT!'], [4.52, 'DELIVERED'], [7.1, 'YOU WIN']] };

const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), YELLOW = shaded('#ffd21f'), RED = shaded('#ef3f2f'), BLUE = shaded('#2f42ff'), PINK = shaded('#ff86b8'), WOOD = shaded('#e3a35c'), O = move(0, 0, 0);
/** Up and down again until it is quiet. */
const spring = (t: number, deep: number, fast = 15, dies = 5) => t < 0 ? 0 : deep * exp(-t * dies) * cos(t * fast);
const shock = (t: number, when: number, force: number) => t < when ? 0 : force * exp(-(t - when) * 9) * sin((t - when) * 70);

/** Where the big parcel of the last scene is, how much of its height is left, and how far up it has flown. */
const parcel = (t: number) => ({ y: 640 * (1 - part(t, 2.95, 3.25) ** 2) + (t > 6.05 ? 1500 * (t - 6.05) ** 2 : 0), tall: t < 4.52 ? 1 : .5 + spring(t - 4.52, .12, 20, 6), shake: t > 3.6 && t < 4.4 ? sin(t * 47) * 2.4 : t > 5.5 && t < 6.1 ? sin(t * 80) * 3 : 0 });

/** Puts him where he has to be `t` seconds into the trouble at `level`; `x`, `y` is where he stands. Says how much the picture shakes. */
export function suffer(level: number, t: number, p: Pose, x: number, y: number): number {
  p.x = x; p.y = y; p.lean = p.tilt = p.nod = p.spin = 0; p.squash = 0; p.mood = 'calm'; p.hide = false; const w = sin(t * 24) * 3;
  const fear = () => { p.look = [0, 1]; p.hands = [[-34, 122 + w, 22], [34, 122 - w, 22]]; }, dazed = (s: number, most = 1) => { p.mood = 'dizzy'; p.lean = sin(s * 6) * .12 * most; p.tilt = sin(s * 7.5) * .2 * most; p.hands = [[-50, 70 + sin(s * 8) * 7, 12], [50, 70 - sin(s * 8) * 7, 12]]; }, low = () => { p.hands = [[-48, 40, 16], [48, 40, 16]]; };
  const chute = (s: number, from: number) => { p.y = y + from * (1 - soft(s)) * (1 - s * .2); p.lean = sin(s * 11) * .16 * (1 - s); p.x = x + sin(s * 11 + 1) * 26 * (1 - s); p.hands = [[-34, 136, 0], [34, 136, 0]]; p.mood = s < .5 ? 'dizzy' : 'beaten'; };
  if (level === 5) { if (t < .62) { fear(); return 0; } p.squash = spring(t - .62, -.4, 22, 6); dazed(t, 1 - part(t, 1.4, 2)); if (t > 1.7) p.mood = 'beaten'; return shock(t, .62, 5); }
  if (level === 10) return hammered(t);
  if (level === 15) {
    if (t < .82) { p.look = [1, t > .3 ? .1 : 0]; p.lean = -.07 * part(t, .3, .6); p.hands = [[-42, 50, 14], [42, 50, 14]]; return 0; }
    if (t < 2.6) { const s = t - .82; p.x = x - 1350 * s; p.y = y + 330 * s - 160 * s * s; p.lean = s * 10; p.mood = 'dizzy'; p.hands = [[-52, 96, 10], [52, 96, 10]]; p.hide = s > 1.1; return shock(t, .82, 7); }
    // Once round the world, and back from above.
    if (t < 3) { p.y = y + 760 * (1 - part(t, 2.6, 3) ** 2); p.mood = 'dizzy'; p.hands = [[-50, 118 + w, 8], [50, 118 - w, 8]]; p.lean = .2; return 0; } p.squash = spring(t - 3, -.5, 17, 5); dazed(t, 1 - part(t, 3.4, 3.9) * .6); return shock(t, 3, 5);
  }
  if (level === 20) { if (t < 1.22) { fear(); p.tilt = t > .4 ? sin(t * 17) * .07 : 0; return 0; } if (t < 2.85) { p.squash = -.9; low(); p.mood = 'beaten'; return shock(t, 1.24, 15); } p.squash = spring(t - 2.85, -.9, 13, 4.4); dazed(t, 1 - part(t, 3.5, 4.1) * .6); return 0; }
  if (level === 25) {
    if (t < 1.4) { p.look = [t < .7 ? -1 : 1, -.6]; p.hands = [[-46, 84 + w, 14], [46, 84 - w, 14]]; p.x += t > 1 ? sin(t * 90) * 2.4 : 0; return t > 1.05 ? sin(t * 70) * 1.4 : 0; }
    if (t < 3) { const s = t - 1.4; p.y = y + 950 * s * s; p.mood = 'beaten'; p.squash = .14; p.hands = [[-50, 40, 8], [50, 40, 8]]; p.hide = s > 1.1; return 5 * exp(-s * 3) * sin(t * 70); }
    if (t < 4.7) { chute(part(t, 3, 4.7), 620); return 0; } p.squash = spring(t - 4.7, -.35, 18, 6); p.mood = 'beaten'; low(); return 0;
  }
  if (level === 30) {
    if (t < .3) { p.look = [0, 0]; p.hands = [[-8, 62 + w, 30], [8, 62 + w, 30]]; return 0; }
    if (t < 1.3) { if (t < .92) fear(); else { p.squash = spring(t - .92, -.4, 22, 6); dazed(t); } return shock(t, .92, 5); }
    if (t < 3.24) return hammered(t - 1.2, true); if (t < 7.6) { p.hide = true; return shock(t, 3.24, 7) + shock(t, 4.54, 16) + (t > 5.9 && t < 6.7 ? sin(t * 70) * 3 : 0); }
    if (t < 9.4) { chute(part(t, 7.6, 9.4), 640); return 0; } p.squash = spring(t - 9.4, -.3, 18, 6); p.mood = 'happy'; p.hands = [[-44, 118 + w * 2, 12], [44, 118 - w * 2, 12]]; return 0;
  }
  return 0;
  function hammered(t: number, last = false) {
    if (t < .95) { p.look = [1, .7]; p.hands = [[-20, 118 + w, 26], [30, 124 - w, 26]]; p.lean = .08 * part(t, .3, .7); return 0; }
    if (t < 2.2 || last) { p.squash = -.9 * clamp((t - .93) / .05); low(); p.mood = 'beaten'; return shock(t, .96, 12); } p.squash = spring(t - 2.2, -.9, 13, 4.4); dazed(t, 1 - part(t, 2.8, 3.3) * .7); p.spin = (t - 2.2) * 6 * (1 - part(t, 2.5, 3.2)); return 0;
  }
}

const CONE: Ring[] = [disc(17, 14)], FLAME = [arc(1, 0, PI * 2, 10)], DOME: Ring[] = [disc(1, 18)], STAR: Ring[] = [Array.from({ length: 16 }, (_, i): Point => { const a = i / 16 * PI * 2, r = i % 2 ? .55 : 1; return [cos(a) * r, sin(a) * r]; })];
/** Everything that comes for him, drawn in front. `gap` is how far away the glove hangs. */
export function props(level: number, t: number, k: Pen, x: number, y: number, z: number, gap: number, wide: number) {
  if (level === 5) falling(t); else if (level === 10) hammer(t); else if (level === 15) glove(); else if (level === 20) container(); else if (level === 25) { if (t < 2.6) boosters(x, y + (t > 1.4 ? 950 * (t - 1.4) ** 2 : 0), t > 1.08, 50, t); if (t > 3 && t < 5.1) canopy(part(t, 3, 4.7), 620, part(t, 4.7, 5.1)); }
  else if (level === 30) { if (t < .95) falling(t - .3); if (t > 1.2 && t < 3.6) hammer(t - 1.2); if (t > 2.95 && t < 7.4) boxed(); if (t > 7.6 && t < 9.8) canopy(part(t, 7.6, 9.4), 640, part(t, 9.4, 9.8)); }

  function falling(t: number) { if (t >= .62 || t < 0) return; const q = part(t, .1, .62); pot(k, at(move(x - 4, y + 146 + 640 * (1 - q * q), z), turnZ(sin(t * 9) * .3)), 0); }
  function hammer(t: number) {
    const here = soft(part(t, 0, .3)) * (1 - soft(part(t, 1.85, 2.2))); if (here <= .02) return; const a = t < .72 ? mix(0, -.75, soft(part(t, .2, .7))) : t < 1.35 ? mix(-.75, PI / 2, part(t, .72, .95) ** 2) + spring(t - .95, .07, 40, 9) * (t > .95 ? 1 : 0) : mix(PI / 2, -.5, soft(part(t, 1.35, 1.8)));
    const m = at(move(x + 150, y + 78, z + 22), turnZ(a), size(here)); k.box(m, 0, 60, 0, 17, 190, 17, WOOD); k.box(m, 0, 150, 0, 96, 84, 84, RED); for (const s of [-1, 1]) k.box(m, s * 54, 150, 0, 16, 94, 94, YELLOW);
  }
  function glove() {
    const here = soft(part(t, .1, .35)) * (1 - soft(part(t, 2, 2.3))); if (here <= .02) return; const Y = y + 104, open = part(t, .72, .84), out = (open < 1 ? open * open : 1 + spring(t - .84, .1, 34, 6)) * (1 - soft(part(t, 1.4, 1.8))), X = x + gap, reach = (gap - 44) * out;
    k.box(O, X + 40, Y, z - 34, 120, 14, 14, WOOD, {}); if (out > .03) { const n = 9; for (let i = 0; i < n; i++) k.box(at(move(X - 26 - reach * (i + .5) / n, Y, z), turnZ(i % 2 ? .62 : -.62)), 0, 0, 0, 5, 38, 5, CREAM); }
    k.box(move(X, Y, z), 0, 0, 0, 54 * here, 62 * here, 62 * here, BLUE); if (out > .03 || t > .6) { const gx = X - 34 - reach; k.box(move(gx + 14, Y, z), 0, 0, 0, 12, 40, 40, CREAM); k.ball(gx - 12, Y, z, 29, '#ff6a55', '#c22c20'); k.ball(gx - 6, Y + 20, z + 18, 13, '#ff6a55', '#c22c20'); }
    if (t > .8 && t < 1.05) k.draw(at(move(x + 6, Y + 8, z + 40), turnZ(.3), size(66 * (1 - part(t, .9, 1.05) * .6))), STAR, YELLOW[1]);
  }
  function container() {
    const drop = part(t, 1, 1.24), lift = soft(part(t, 2.4, 3.3)), hang = 430 - 90 * soft(part(t, .1, .7)), Y = y + 14 + (t < 1 ? hang : t < 1.24 ? hang * (1 - drop * drop) : 640 * lift); if (lift >= 1) return; const m = at(move(x, Y, z + 6), turnZ(t < 1 ? sin(t * 5) * .06 : lift ? sin(t * 5) * .04 : spring(t - 1.24, .07, 24, 6)));
    if (t < 1 || t > 2.3) { k.box(O, x, Y + 112 + 380, z, 4, 760, 4, CREAM); for (const s of [-1, 1]) k.box(at(m, move(s * wide * .22, 128, 0), turnZ(s * 1.05)), 0, 0, 0, 4, wide * .46, 4, CREAM); }
    k.box(m, 0, 55, 0, wide, 110, 96, RED); const f = at(m, move(0, 0, 48.6)); for (let i = 0; i < 12; i++) k.draw(at(f, move((i - 5.5) * wide / 12.4, 55, 0)), [rect(6, 92)], RED[2], 0);
    k.draw(at(f, move(0, 55, .3)), [rect(wide * .84, 40)], CREAM[0], 1.2); [...'FRAGILE'].forEach((c, i) => k.draw(at(f, move((i - 3) * wide * .112, 55, .6)), letter(c, wide * .094, 25), INK, 0));
    // Somebody gives up.
    if (t > 1.65 && t < 2.75) { const up = spring(t - 1.65, -1, 18, 7) + 1, q = at(move(x - wide / 2 - 14, y - 34 + 52 * up, z + 30), turnZ(sin(t * 13) * .35)); k.box(q, 0, 24, 0, 5, 66, 5, WOOD); k.box(q, 20, 44, 0, 38, 26, 3, CREAM); }
  }
  function boosters(X: number, Y: number, lit: boolean, apart: number, t: number) {
    for (const s of [-1, 1]) {
      const bx = X + s * apart; if (lit) for (const [r, h, c] of [[15, 66, '#ef3f2f'], [10, 44, '#ffd21f'], [5, 24, '#fffdf7']] as const) k.draw(at(move(bx, Y + 12 - h * .5, z + 8), size(r, h * (.8 + .3 * sin(t * 61 + s + r)), 1)), FLAME, c, r > 12 ? undefined : 0); else if (t > .15) k.draw(at(move(bx + s * 16, Y + 8 + 24 * part(t, .2, 1.1), z + 18), turnZ(t * 20), size(9 + 3 * sin(t * 50))), STAR, YELLOW[1]);
      k.can(O, bx, Y + 48, z, 16, 72, s < 0 ? BLUE : PINK); k.can(O, bx, Y + 60, z, 17, 12, CREAM); k.solid(at(move(bx, Y + 100, z), FLAT), CONE, 32, RED, { s: .12 }); k.box(O, bx + s * 18, Y + 22, z, 14, 26, 5, YELLOW);
    }
  }
  function canopy(s: number, from: number, folds: number) {
    const Y = y + from * (1 - soft(s)) * (1 - s * .2) + 262 - 210 * folds, X = x + sin(s * 11 + 1) * 26 * (1 - s) - sin(s * 11) * 22 * (1 - s), fat = 1 + folds * .3, m = move(X, Y, z); if (folds >= 1) return; if (!folds) for (const d of [-1, 1]) for (const e of [.35, 1]) { const x0 = x + sin(s * 11 + 1) * 26 * (1 - s) + d * 34, y0 = Y - 126, dx = X + d * 84 * e - x0, dy = Y - 12 - y0; k.box(at(move(x0 + dx / 2, y0 + dy / 2, z), turnZ(-Math.atan2(dx, dy))), 0, 0, 0, 2.4, Math.hypot(dx, dy), 2.4, CREAM); }
    [[92, 26, .86, RED], [79, 22, .74, CREAM], [58, 18, .5, RED], [29, 12, .2, CREAM]].reduce((h, [r, d, taper, c]) => { const D = (d as number) * (1 - folds * .8); k.solid(at(m, move(0, h + D / 2, 0), FLAT, size((r as number) * fat, (r as number) * fat * .8, 1)), DOME, D, c as typeof RED, { s: taper as number }); return h + D; }, -13);
  }
  function boxed() {
    const b = parcel(t), h = 150 * b.tall, X = x + b.shake, Y = y + b.y, fat = t > 4.52 ? 1.16 : 1, m = move(X, Y, z + 4); if (t > 5.2) boosters(X, Y - 4, t > 5.95, 82, t - 5.1);
    k.box(m, 0, h / 2, 0, 122 * fat, h, 96 * fat, WOOD); const f = at(m, move(0, h / 2, 48 * fat + .5)), taped = part(t, 3.5, 3.95); if (taped) { k.draw(at(f, move(0, h / 2 - h * taped / 2, 0)), [rect(24, h * taped)], '#fbf3e4', .9); }
    if (t > 4.52) { const q = at(f, move(0, 0, .6), turnZ(.09)); k.draw(q, [rect(118, 34)], '#fffdf7', 1.4); [...'DELIVERED'].forEach((c, i) => k.draw(at(q, move((i - 4) * 12.4, 0, .3)), letter(c, 10.4, 20), RED[1], 0)); } else if (t > 3.3) { for (const s of [-1, 1]) k.draw(at(f, move(s * 34, 34, .4)), [disc(7, 10)], INK, 0); if (t < 4.3) for (const s of [-1, 1]) k.draw(at(f, move(s * 34 + sin(t * 9) * 2.4, 34, .6)), [disc(2.6, 8)], '#fffdf7', 0); }
    // The stamp.
    if (t > 4.1 && t < 5.5) { const down = part(t, 4.3, 4.54) ** 2, off = soft(part(t, 4.85, 5.4)), q = move(X, y + (t < 4.54 ? 150 : h) + 560 * (1 - down) + 620 * off, z + 4); k.box(q, 0, 12, 0, 170, 24, 120, RED); k.box(q, 0, 36, 0, 130, 26, 92, WOOD); k.can(q, 0, 82, 0, 20, 68, WOOD); k.ball(X, y + (t < 4.54 ? 150 : h) + 560 * (1 - down) + 620 * off + 134, z + 4, 32, '#f3bd7d', '#c2823f'); }
  }
}
