import { COLORS } from '../stage/blocks';
import type { Paper, Shape } from '../stage/ink';
import type { Sway, View } from './pen';

/**
 * What keeps moving while the scrolling rests: wind streaks right on the backdrop, and loose papers in the film's own shape. The film stays on its frame, the air around it does not. All sizes are in units of the film.
 */
export type Air = 'burst' | 'stairs' | 'portal' | 'sky' | 'city' | 'shaft';
const { sin, cos, abs, floor, hypot, max, min, exp, PI } = Math, [YELLOW, RED, PINK, , BLUE] = COLORS;
const INK = '#0a0a0f', CREAM = '#fffaf0', NIGHT = '#27418a';
const LOOKS: Record<Air, { streaks: string[]; count: number; papers: number; speed: number; rising: boolean }> = {
  burst: { streaks: [BLUE, PINK, CREAM, RED, NIGHT], count: 24, papers: 7, speed: .34, rising: false },
  stairs: { streaks: [BLUE, NIGHT, '#3b5bb5', CREAM], count: 32, papers: 6, speed: .3, rising: false },
  portal: { streaks: [YELLOW, BLUE, CREAM, PINK], count: 28, papers: 4, speed: .42, rising: false },
  sky: { streaks: [CREAM, '#8f9bff', '#6f7dff'], count: 20, papers: 5, speed: .3, rising: true },
  city: { streaks: [CREAM, '#8b8b88', '#c9c7c1', INK], count: 26, papers: 8, speed: .46, rising: true },
  shaft: { streaks: [CREAM, INK, '#8b8b88', CREAM], count: 36, papers: 8, speed: .46, rising: false }
};
/** The same number for the same thing every time, so nothing jumps between frames. */
const dice = (i: number, salt: number) => { const v = sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - floor(v); };
const wrap = (v: number) => v - floor(v);
/** Fades every thing in at its start and out at its end. */
const life = (v: number) => min(1, v * 6, (1 - v) * 6);

export function createAir(g: Paper) {
  let sheet: Shape | null = null;
  const place = (view: View, x: number, y: number, turn: number, w: number, h: number) => { const [s, , , , e, f] = view, c = cos(turn), d = sin(turn); g.setTransform(s * c * w, s * d * w, -s * d * h, s * c * h, s * x + e, s * y + f); };
  /** One moment of it in the part of the film that `box` shows: what lies under everything, the papers behind him, or the few that pass in front of him. */
  return (view: View, [left, top, width, height]: readonly number[], air: Air, time: number, strength: number, eye: readonly number[], part: 'under' | 'papers' | 'near') => {
    if (strength < .01) return;
    sheet ||= g.shape('M-24-17 Q-3-23 23-16 L26 16 Q6 12 -22 19Z'); const look = LOOKS[air], reach = hypot(width, height) * .62, near = part === 'near'; g.setTransform(...view);
    if (part === 'under') for (let i = 0; i < look.count; i++) {
      const v = wrap(dice(i, 1) + time * look.speed * (.65 + dice(i, 2) * .8)); g.fillStyle = look.streaks[i % look.streaks.length]; g.beginPath();
      if (look.rising) {
        const x = left + dice(i, 3) * width, long = height * (.1 + dice(i, 4) * .22), y = top + height * 1.05 - v * (height * 1.1 + long), thick = .7 + dice(i, 5) * 1.6;
        g.moveTo(x, y); g.lineTo(x + thick, y + long * .4); g.lineTo(x, y + long); g.lineTo(x - thick, y + long * .4); g.globalAlpha = strength * life(v) * .6;
      } else {
        // Tapered like the film's own streaks, and growing as they come closer.
        const a = dice(i, 3) * PI * 2, r = 62 + v ** 2.1 * reach, long = r * (.16 + dice(i, 4) * .3), thick = (.45 + dice(i, 5) * 2.1) * (.5 + v * 2.4), c = cos(a), s = sin(a), mid = r + long * .7;
        g.moveTo(eye[0] + c * r, eye[1] + s * r); g.lineTo(eye[0] + c * mid - s * thick, eye[1] + s * mid + c * thick); g.lineTo(eye[0] + c * (r + long), eye[1] + s * (r + long)); g.lineTo(eye[0] + c * mid + s * thick, eye[1] + s * mid - c * thick); g.globalAlpha = strength * life(v);
      }
      g.closePath(); g.fill();
    }
    // Papers rise past him, tumbling. One in four passes in front, but never across his face.
    if (part !== 'under') for (let i = 0; i < look.papers; i++) {
      if ((i % 4 === 1) !== near) continue;
      const v = wrap(dice(i, 21) + time * (.085 + dice(i, 22) * .06)), side = dice(i, 23), x = left + (near ? side < .5 ? .02 + side * .4 : .58 + side * .4 : side) * width + sin(v * 6 + i) * 62, y = top + height * 1.08 - v * height * 1.16 + cos(i * 2 + v * 9) * 21, big = (near ? 1.5 + dice(i, 24) * .7 : .5 + dice(i, 24) * .8) * .89 * strength;
      place(view, x, y, v * 7.3 + i, big, big * (.16 + .84 * abs(cos(i + v * 10))));
      g.fillStyle = CREAM; sheet.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; sheet.stroke();
      g.fillStyle = i % 3 ? INK : RED; g.fillRect(-17, -12, i % 3 ? 23 : 12, i % 3 ? 3 : 10);
      g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(-16, 2 + k * 4); g.lineTo(16 - k * 3, k * 4); } g.lineWidth = 1.2; g.strokeStyle = '#3a3a3e'; g.stroke();
    }
    g.globalAlpha = 1;
  };
}
export type DrawAir = ReturnType<typeof createAir>;

/** Eases towards 1 while the film stands still and back to 0 when it moves. */
export function settleTowards(rest: number, speed: number, limit: number, dt: number) { const goal = max(0, 1 - speed / limit); return rest + (goal - rest) * (1 - exp(-dt * (goal > rest ? 2.6 : 9))); }

/** How the things around him hang loose: each in its own time, around its own place. `a` from 0 to 1 is how freely. */
export const loose = (a: number, t: number, hanging = false): Sway | null => a < .004 ? null : (i) => [a * 5.4 * sin(t * 1.05 + 1 + i * 1.9), a * 10.6 * sin(t * 1.55 + 2.4 + i * 1.3), a * (hanging ? 5 : 2.2) * sin(t * 1.6 + 3.4 + i * .8)];
/** What is close to the viewer moves against him. */
export const loosely = (a: number, t: number): Sway | null => a < .004 ? null : () => [-a * 8 * sin(t * .9), a * 12.4 * sin(t * 1.3 + 1.9), a * .8 * sin(t * .7)];

/** The view through which he floats: around his chest while he falls, from the top of the canopy while he hangs. */
export function afloat(view: View, [x, y, z]: readonly number[], a: number, t: number, hanging = false): View {
  if (a < .004) return view;
  const px = x, py = hanging ? y - z * 55 - 280 : y; let dx = 0, dy: number, turn: number, big = 1;
  if (hanging) { turn = a * 3.2 * sin(t * 1.35); dy = a * 6.2 * sin(t * 1.1 + 1); }
  else { dx = a * (9.8 * sin(t * .9) + 3.6 * sin(t * 1.9)); dy = a * 13.3 * sin(t * 1.3); turn = a * 2.4 * sin(t * .8); big = 1 + a * .014 * sin(t * 1.1); }
  return turned(view, px, py, dx, dy, turn * PI / 180, big);
}
/** The view for what pops up around him. On a narrow screen it moves until all of it can be seen, and out of his way. */
export function within([a, b, c, d, e, f]: View, [left, , width]: readonly number[], prop: readonly number[] | null): View {
  if (!prop) return [a, b, c, d, e, f]; const [middle, half, down] = prop, room = min(half, width / 2), x = max(left + room, min(left + width - room, middle)) - middle, y = down * max(0, min(1, (1150 - width) / 450));
  return [a, b, c, d, e + a * x, f + d * y];
}
/** A view turned around one of its points, which moves by `dx` and `dy`. */
export function turned([a, b, c, d, e, f]: View, px: number, py: number, dx: number, dy: number, turn: number, across: number, down = across): View {
  const C = cos(turn), S = sin(turn), m = [C * across, S * across, -S * down, C * down], x = px + dx - m[0] * px - m[2] * py, y = py + dy - m[1] * px - m[3] * py;
  return [a * m[0] + c * m[1], b * m[0] + d * m[1], a * m[2] + c * m[3], b * m[2] + d * m[3], a * x + c * y + e, b * x + d * y + f];
}
