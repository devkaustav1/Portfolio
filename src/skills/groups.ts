/**
 * Skills on an upright screen: not a stream of things, which is too much for a narrow one, but a few at a time. Each group rises
 * under the sentence, stands there while somebody looks at it, and makes room for the next. The times are those of skills.js.
 */
/** About, which has just become one of the things: src/about/game.ts moves that. */
export const ABOUT_CARD = -1;
export const GROUPS: { at: number; things: number[] }[] = [
  { at: .3, things: [ABOUT_CARD, 0, 7, 8] }, { at: 2.5, things: [12, 4, 1, 5] }, { at: 4.7, things: [6, 2, 10, 11] }, { at: 6.7, things: [13, 9, 3] }
];
/** Where on the screen: across from the middle as a part of the width, down as a part of the height. */
export const SPOTS: Record<number, [number, number][]> = { 3: [[-.235, .5], [.235, .5], [0, .735]], 4: [[-.235, .5], [.235, .5], [-.235, .735], [.235, .735]] };
/** How long a group takes to come or go, and how long it stands. */
const MOVE = .62, STAND = .62;
/** How far a group comes from below and goes up, as parts of the height. */
export const RISE = .62, LEAVE = .86;
/** Where a group is at a time: 1 is a screen below its place, 0 in its place, -1 above. While it stands it only drifts a little. */
export function groupAt(at: number, t: number, late = 0) {
  const d = t - late - at, k = Math.min(1, Math.max(0, (Math.abs(d) - STAND) / MOVE));
  return -Math.sign(d) * k * k - .02 * Math.max(-1, Math.min(1, d / STAND));
}
/** The time at which a pair of letters stands in the middle: the sentence never moves quite evenly. */
const pairAt = (pair: number) => { const q = .38 + pair / 1.56; let t = q; for (let i = 0; i < 12; i++) t = q + .17 * Math.sin(t * 2.25); return t; };
/** The moments at which it is good to stop. The first is where the menu lands. */
export const skillStops = (upright: boolean) => upright ? [0, ...GROUPS.slice(1).map((group) => group.at)] : [0, pairAt(3), pairAt(7), pairAt(10)];
