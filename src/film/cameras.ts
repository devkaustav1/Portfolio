import type { Film } from './film.js';
import type { View } from './pen';
import { spline } from './numbers';
import { FILM_VARIANTS, pickFilm } from '../config/motion';
import FOLLOW from './cameras.json';

/** Which point of the film is in the middle of the picture, and how many dots a unit has. */
export interface Camera { x: number; y: number; s: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smooth from 0 to 1 between two frames. */
export const span = (frame: number, from: number, to: number) => { const t = clamp((frame - from) / (to - from)); return t * t * (3 - 2 * t); };
const between = (a: Camera, b: Camera, t: number): Camera => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), s: a.s * (b.s / a.s) ** t });
/** What a camera sees on a picture of this size, with `k` pixels to a dot. */
export const viewOf = (c: Camera, width: number, height: number, k: number): View => [c.s * k, 0, 0, c.s * k, (width / 2 - c.x * c.s) * k, (height / 2 - c.y * c.s) * k];
/** Left, top, width and height of that, in units of the film. */
export const boxOf = (c: Camera, width: number, height: number) => [c.x - width / 2 / c.s, c.y - height / 2 / c.s, width / c.s, height / c.s] as const;

/* Upright screens have a camera that follows him down (tools/export_cameras.py). */
const upright = Object.fromEntries((['phone', 'tablet'] as const).map((name) => [name, spline(FOLLOW[name].rows.map((row, i) => [Math.min(i * FOLLOW[name].step, 311), ...row]))]));

/** The first fall, frames 0 to 311. It begins where the landing leaves off, and ends as the sheet that Skills is cut from (`page` in motion.ts). */
export function firstCamera(frame: number, width: number, height: number, start: Camera): Camera {
  const name = pickFilm(width, height), film = FILM_VARIANTS[name], aspect = film.width / film.height;
  let x: number, y = 360, units = 1280;
  if (name === 'phone' || name === 'tablet') [x, y, units] = upright[name](frame);
  else { const u = Math.min(frame / 42, 1); x = 640 + 286.667 * (1 - u * u * (3 - 2 * u)); }
  const s = Math.max(width, height * aspect) / units;
  // A very wide screen shows only the middle of the stage. It looks up when he is thrown to the top of it.
  if (units === 1280) y -= Math.max(0, 360 - height / 2 / s) * span(frame, 120, 142) * (1 - span(frame, 156, 182));
  return between(start, { x, y, s }, span(frame, 0, 56));
}

/** How many units of the film a screen shows from side to side in the second fall: the whole stage when it is wide, him and what is around him when it is upright. */
const wide = (width: number, height: number) => { const aspect = width / height; return aspect >= 1.6 ? 1280 : mix(700, 1280, clamp((aspect - .46) / 1.14)); };
/** The middle of the folder's sheet in frame 9 of the second fall, where the page of Services lies on it. */
const PAGE = [640.04, 367.34];
/** The size at which that sheet covers the whole screen. */
export const sheetScale = (width: number, height: number) => Math.max(width / 1297.8, height / 863) * 1.012;

/** The second fall, frames 9 to 239 of it. `film` stands on that frame. */
export function secondCamera(frame: number, width: number, height: number, film: Film): Camera {
  const [x, y] = film.track(), [px, py] = PAGE, units = wide(width, height), whole = units > 1279, follow = (1 - (units - 700) / 580) * span(frame, 22, 40);
  const s = whole ? Math.max(width / 1280, height / 720) : width / units;
  return between({ x: px, y: py, s: sheetScale(width, height) }, { x: mix(640, x, .62 * follow), y: 360 + (y - 360) * .3 * follow, s }, span(frame, 9, 25));
}
