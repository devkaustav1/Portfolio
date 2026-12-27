import { FILM_VARIANTS, pickFilm } from '../config/motion';

const FULL = [[0, 0], [1, 0], [1, 1], [0, 1]];
/**
 * The blank sheet of the folder as it comes up to the screen. `t` goes from 0 to 1, where it fills the screen. `clip` cuts
 * along the edges the film draws, and `s`, `x`, `y` say how large the screen would be on the sheet, and where its middle is.
 */
export function sheetAt(t: number, W: number, H: number) {
  if (t >= 1) return { clip: 'none', s: 1, x: W / 2, y: H / 2 };
  // The corners are stored per film version. They go through the same cover crop as the film itself.
  const film = FILM_VARIANTS[pickFilm(innerWidth, innerHeight)], scale = Math.max(W / film.width, H / film.height), ox = (W - film.width * scale) / 2, oy = (H - film.height * scale) / 2;
  const [corners, grown] = film.page, project = ([x, y]: number[]) => [(ox + x * film.width * scale) / W, (oy + y * film.height * scale) / H], k = t < .5 ? t * 2 : 1 - (2 - t * 2) ** 1.6;
  const [a, b, c, d] = corners.map((corner, i) => { const middle = project(grown[i]), from = t < .5 ? project(corner) : middle, to = t < .5 ? middle : FULL[i]; return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]; });
  return {
    clip: `polygon(${[a, b, c, d].map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(',')})`,
    s: Math.min(1, Math.min(b[0] + c[0] - a[0] - d[0], c[1] + d[1] - a[1] - b[1]) / 2), x: (a[0] + b[0] + c[0] + d[0]) / 4 * W, y: (a[1] + b[1] + c[1] + d[1]) / 4 * H
  };
}
