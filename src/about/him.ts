import { CREAM, HALF, K, letter, shaded } from '../stage/blocks';
import { FLAT, INK, at, disc, hole, move, rect, size, turnX, turnY, turnZ, type Pen, type Place, type Point, type Ring, type Tones } from '../stage/space';

/** He as a toy, made of the same blocks as everything else on the site: quiff, beard, and red specs that are much too large. He is about 140 high and stands on 0. */
export type Mood = 'calm' | 'happy' | 'beaten' | 'dizzy';
export interface Pose {
  x: number; y: number; z: number; /** How far he falls over to a side, and turns round. */ lean: number; turn: number; /** Only his head. */ spin: number; nod: number; tilt: number;
  /** Where he looks, from -1 to 1. */ look: [number, number]; mood: Mood; /** Pressed flat, or stretched. */ squash: number;
  /** His hands, seen from the middle of his feet; left on the picture first. */ hands: [number, number, number][];
  holds: 'gloves' | 'bat' | 'nothing'; /** How far the bat is turned. */ swing: number;
  wears: 'work' | 'kit' | 'shift'; hat: 'none' | 'hard' | 'pot' | 'crown'; /** Plasters, one after the other. */ hurt: number; /** Black all over, after a rocket. */ soot: boolean; hide: boolean;
}
export const standing = (): Pose => ({ x: 0, y: 0, z: 0, lean: 0, turn: 0, spin: 0, nod: 0, tilt: 0, look: [0, 0], mood: 'calm', squash: 0, hands: [[-42, 48, 14], [42, 48, 14]], holds: 'gloves', swing: 0, wears: 'work', hat: 'none', hurt: 0, soot: false, hide: false });

const { sin, cos, PI } = Math, PALE: Tones = ['#fffdf7', '#fbf1e2', '#e3d2b8'], SOOT: Tones = ['#8a8490', '#6d6873', '#4c4853'], RED = shaded('#ef3f2f'), YELLOW = shaded('#ffd21f'), BLUE = shaded('#2f42ff'), PURPLE = shaded('#6a35c9'), WHITE: Tones = ['#ffffff', '#fbf8ff', '#d9d2ea'], POT = shaded('#e0693a'), LEAF = shaded('#27b85a');
const RIM: Ring[] = [disc(17, 20), hole(disc(11.5, 16))], LENS = [disc(13, 18)], PUPIL = [disc(6, 12)], GLINT = [disc(2, 8, -2, 2.4)], SHUT = [rect(20, 3)];
const BEARD: Ring[] = [[[-29.5, -29], [-24, -33], [24, -33], [29.5, -29], [29.5, 10], [24, 10], [22, -7], [10, -9], [0, -6], [-10, -9], [-22, -7], [-24, 10], [-29.5, 10]]];
const QUIFF: Ring[] = [[[-31, 0], [31, 0], [32, 9], [24, 15], [12, 13], [2, 20], [-14, 22], [-29, 17], [-34, 8]]];
const VEST: Ring[] = [[[-24, -23], [-3, -23], [-3, -8], [-13, 23], [-24, 23]]], VEST2: Ring[] = [[[24, -23], [24, 23], [13, 23], [3, -8], [3, -23]]], TIE: Ring[] = [[[0, -20], [5, -12], [2.4, 14], [4, 20], [-4, 20], [-2.4, 14], [-5, -12]]];
const GLOVE: Ring[] = [[[-12, -13], [12, -13], [14, 1], [20, -1], [24, 6], [15, 15], [14, 24], [8, 25], [6, 13], [5, 29], [-1, 30], [-2, 14], [-4, 28], [-10, 27], [-9, 12], [-11, 21], [-16, 19], [-15, 0]]];
const BLADE: Ring[] = [disc(23, 18)], FIST: Ring[] = [disc(10, 12)], WAVE: Ring[] = [[[-10, -3], [-5, 2], [0, -2], [5, 2], [10, -3], [10, 1], [5, 6], [0, 2], [-5, 6], [-10, 1]]];
/** A line that winds in on itself, as an outline. */
const SPIRAL: Ring[] = [(() => { const line = (d: number) => Array.from({ length: 26 }, (_, i): Point => { const a = i / 25 * PI * 4.6, r = 1.6 + i / 25 * 10 + d; return [cos(a) * r, sin(a) * r]; }); return [...line(1), ...line(-1).reverse()]; })()];
const COLLAR: Ring[] = [[[-13, 23], [0, 9], [13, 23], [8, 23], [0, 15], [-8, 23]]], CAP: Ring[] = [disc(35, 18)], BRIM: Ring[] = [disc(41, 18, 0, -3)], PETAL = [disc(7, 9)], LID: Ring[] = [disc(1, 16)], PLASTER = [rect(17, 6)];
const CENTRE = move(0, 0, 0);

/** `yaw` is how far the ground he stands on is turned towards the viewer, `rough` leaves out what nobody can see from afar. */
export function drawHim(k: Pen, p: Pose, t: number, yaw = 0, rough = false) {
  if (p.hide) return; const SKIN = p.soot ? SOOT : PALE, HAND = SKIN, kit = p.wears === 'kit';
  const m = at(move(p.x, p.y, p.z), turnZ(p.lean), turnY(p.turn), size(1 - p.squash * .4, 1 + p.squash, 1 - p.squash * .4)), breath = sin(t * 2.6) * .8, round = p.turn + yaw;
  for (const x of [-12, 12]) { k.box(m, x, 4, 3, 19, 8, 27, kit ? YELLOW : SKIN); k.box(m, x, 18, 0, 16, 22, 18, kit ? WHITE : K); if (kit && !rough) k.box(m, x, 21, 0, 17, 5, 19, PURPLE); }
  const chest = at(m, move(0, 51 + breath * .5, 0)), back = cos(round) < 0;
  k.box(chest, 0, 0, 0, 48, 46, 30, kit ? WHITE : back ? p.wears === 'shift' ? YELLOW : K : SKIN);
  if (!back && kit) { const f = at(chest, move(0, 0, 15.3)); for (const x of [-21.5, 21.5]) k.draw(at(f, move(x, 0, 0)), [rect(5, 46)], PURPLE[0], rough ? 0 : .8); if (!rough) { k.draw(f, COLLAR, YELLOW[1], .8); k.draw(at(f, move(0, -7, 0)), letter('1', 13, 22), PURPLE[1], 0); } }
  else if (!back) { const f = at(chest, move(0, 0, 15.3)); if (!rough) k.draw(f, TIE, RED[1]); const vest = p.wears === 'shift' ? YELLOW[1] : K[1]; k.draw(f, VEST, vest); k.draw(f, VEST2, vest); if (p.wears === 'shift' && !rough) for (const x of [-14, 14]) k.draw(at(f, move(x, -13, 0)), [rect(19, 6)], '#fffdf7', .7); }
  const hands = p.hands.map((h, i) => ({ h, i })); for (const { h, i } of hands) if (h[2] < 0) hand(h, i);
  head(); for (const { h, i } of hands) if (h[2] >= 0) hand(h, i);

  function hand([x, y, z]: [number, number, number], i: number) {
    const q = at(m, move(x, y, z), turnZ(i ? -.12 : .12), size(i ? -1 : 1, 1, 1));
    // Mirrored outlines run the other way round, so a right hand is the left one turned about.
    if (p.holds === 'gloves') { const g = at(m, move(x, y, z), turnZ((i ? -1 : 1) * (.15 + p.swing))); if (!rough) k.box(g, 0, -17, 0, 24, 10, 15, BLUE); k.solid(i ? at(g, turnY(PI)) : g, GLOVE, 13, YELLOW, { top: i ? YELLOW[1] : YELLOW[0] }); return; }
    if (p.holds === 'bat' && i) { const b = at(m, move(x, y, z), turnZ(-.5 + p.swing)); k.box(b, 0, -20, 0, 8, 22, 7, shaded('#e3a35c')); k.solid(at(b, move(0, 8, 0)), BLADE, 6, RED); k.solid(at(b, move(0, -19, 5)), FIST, 8, HAND); return; }
    k.solid(q, FIST, 14, HAND);
  }
  function head() {
    const q = at(m, move(0, 104 + breath, 0), turnZ(p.tilt), turnX(p.nod), turnY(p.spin)), c = cos(round + p.spin), front = c > .12;
    const hair = () => { k.box(q, 0, 6, -21, 61, 48, 13, K); }, face = () => {
      if (!front) return; const f = at(q, move(0, 0, 25));
      k.solid(at(f, move(0, 0, 3)), BEARD, 6, K); smile(at(f, move(0, -21, 6.4))); if (!rough) k.box(f, 0, 1, 5, 8, 12, 9, SKIN); specs(f);
    };
    if (c < 0) face(); else hair();
    k.box(q, 0, 0, 0, 58, 58, 48, SKIN);
    for (const x of [-31, 31]) if (x * sin(round + p.spin) <= .5 || !rough) k.box(q, x, 2, -2, 6, 13, 12, SKIN);
    if (c < 0) hair();
    k.box(q, 0, 28, -1, 62, 12, 53, K); if (p.hat !== 'hard') k.solid(at(q, move(0, 33, 6)), QUIFF, 40, K);
    if (c >= 0) face(); hat(q); if (front && !rough) for (let i = 0; i < p.hurt; i++) { const f = at(q, move(i ? 21 : -19, i ? -13 : 22, i ? 30 : 31)); for (const a of [.7, -.85]) k.draw(at(f, turnZ(a)), PLASTER, '#ffc9a0', .9); }
  }
  function hat(q: Place) {
    if (p.hat === 'hard') { k.solid(at(q, move(0, 33, 2), FLAT), BRIM, 5, YELLOW); k.solid(at(q, move(0, 47, -2), FLAT), CAP, 25, YELLOW, { s: .74 }); if (!rough) k.box(q, 0, 58, -2, 10, 8, 52, YELLOW); }
    if (p.hat === 'pot') pot(k, at(q, move(-4, 44, 0), turnZ(.12)), t);
    if (p.hat === 'crown') { k.solid(at(q, move(0, 52, 0), FLAT), [disc(26, 14)], 12, YELLOW); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + .3; k.box(q, cos(a) * 23, 64, sin(a) * 23, 9, 14, 7, YELLOW); k.ball(p.x + cos(a) * 23, p.y + 104 + 74, p.z + sin(a) * 23, 3.6, '#ff86b8', '#d4467f'); } }
  }
  function smile(q: Place) {
    if (p.mood === 'beaten' || p.mood === 'dizzy') k.draw(q, WAVE, SKIN[0], .8); else k.draw(at(q, move(0, 3, 0), size(p.mood === 'happy' ? 12 : 9, p.mood === 'happy' ? 10 : 6)), [HALF], p.mood === 'happy' ? RED[1] : SKIN[0], .9);
  }
  function specs(f: Place) {
    const blink = (t * .27) % 1 > .965;
    for (const s of [-1, 1]) {
      const e = at(f, move(s * 16.5, 10, 6), turnZ(p.mood === 'dizzy' ? 0 : s * -.04)); k.draw(e, LENS, '#ffffff', 0);
      if (p.mood === 'dizzy') k.draw(at(e, turnZ(t * 9 * s), size(s, 1, 1)), SPIRAL, INK, 0);
      else if (blink || p.mood === 'happy' && !rough) k.draw(at(e, move(0, p.mood === 'happy' ? 1 : 0, .2), turnZ(p.mood === 'happy' ? s * -.35 : 0)), SHUT, INK, 0);
      else if (p.mood === 'beaten') for (const a of [.78, -.78]) k.draw(at(e, turnZ(a)), SHUT, INK, 0);
      else { const l = at(e, move(p.look[0] * 5.4, p.look[1] * 5.4, .2)); k.draw(l, PUPIL, INK, 0); if (!rough) k.draw(l, GLINT, '#ffffff', 0); }
      k.solid(at(e, move(0, 0, 2.5)), RIM, 5, RED);
      // The brows say the rest.
      if (!rough) k.box(at(e, move(0, 21 + (p.mood === 'happy' ? 3 : 0), 0), turnZ(s * (p.mood === 'beaten' ? -.35 : p.mood === 'calm' ? .22 : -.1))), 0, 0, 0, 23, 6, 7, K);
    }
    k.box(f, 0, 12, 8.5, 7, 5, 5, RED); if (!rough) k.box(CENTRE && at(f, move(0, 12, 8.6)), 1.5, 0, 3, 5, 9, 1.5, SKIN);
  }
}
/** A flower in its pot. It stands on 0. */
export function pot(k: Pen, m: Place, t: number) {
  k.solid(at(m, move(0, 14, 0), FLAT), [disc(17, 14)], 28, POT, { s: 1.3 }); k.solid(at(m, move(0, 30, 0), FLAT), LID.map((r) => r.map(([x, y]): Point => [x * 25, y * 25])), 8, POT); k.box(m, 0, 50, 0, 5, 34, 5, LEAF);
  const f = at(m, move(0, 74, 0), turnZ(t * .8)); for (let i = 0; i < 6; i++) k.solid(at(f, turnZ(i / 6 * PI * 2), move(0, 12, 0)), PETAL, 5, shaded('#ff86b8')); k.solid(at(f, move(0, 0, 3)), PETAL, 5, YELLOW);
}
