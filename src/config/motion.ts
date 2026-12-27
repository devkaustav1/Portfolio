/** How long every scene is, and where it begins. */

/** In scroll units: the dive through the landing into the dark, and the first fall up to the blank sheet. */
export const SCROLL_CONFIG = { inkDistanceVh: 1.30, filmDistanceVh: 1.66 };
/** The frame of the film at the end of the first fall. */
export const FILM_FRAMES = 297.6;
/** The frame after so much of the fall. It runs evenly until he opens the folder, and slower and slower while the sheet comes up. */
export const filmFrame = (scrolled: number) => {
  const even = 1.3, pace = 198.4, rest = FILM_FRAMES - even * pace, left = SCROLL_CONFIG.filmDistanceVh - even;
  return scrolled <= even ? Math.max(0, scrolled) * pace : FILM_FRAMES - rest * Math.max(0, 1 - (scrolled - even) / left) ** (pace * left / rest);
};

/**
 * How much scrolling each scene takes. All distances below are in scroll units, and
 * one unit is this many stage heights: raise it to slow the whole site down.
 * The track height in global.css is 8.87 units (SECTION_AT.work + WORK_RANGE) plus two stages, so change both together.
 */
export const SCROLL_PACE = 1.6;

/**
 * Services, in stage heights of scrolling: the whole pin, and the moment its opening scene is
 * complete, which is where the menu lands. The pin starts while Work still stands underneath
 * (the overlap is on .hero-scroll-track in global.css), so the first frame is drawn over it.
 */
export const SERVICES_STAGES = 6.8;
export const SERVICES_ARRIVE = 1.5;

/**
 * Stage heights of scrolling after Services: the second fall, of which every frame until he touches the ground gets the same
 * share, and with the bit in which he stands there and the end plays by itself.
 */
export const PART2_FALL = 2.7;
export const PART2_STAGES = 3;

/** Where the blank sheet in the folder begins to come up to the screen, and where it fills it: the end of the first fall. */
export const SHEET = { from: 2.79, full: SCROLL_CONFIG.inkDistanceVh + SCROLL_CONFIG.filmDistanceVh };
/** About is that sheet, with three games: at `stops` one of them fills the screen, and scrolling goes from one to the next. While `card` it gets smaller and becomes a card in Skills, which is under it. */
export const ABOUT = { stops: [3.06, 3.36, 3.66], card: [3.86, 4.66] } as const;
/** Section positions inside the pinned track, in scroll units, and how long Skills goes on. */
export const SECTION_AT = { about: 3.06, skills: 4.78, work: 7.18 };
export const SKILLS_LONG = SECTION_AT.work - SECTION_AT.skills;

/**
 * The first fall is filmed by a different camera for every shape of screen: `width` and `height` are the proportions of its
 * picture, which covers the screen. `page` holds the corners of the blank sheet at frames 288 and 293, for About to be cut out of.
 * The cameras of upright screens come from tools/export_cameras.py.
 */
interface FilmVariant { width: number; height: number; page: [number, number][][] }
const LANDSCAPE: FilmVariant = {
  width: 1920, height: 1080,
  page: [[[.165,.105],[.83,.09],[.837,.90],[.17,.915]], [[.065,0],[.93,0],[.935,1.04],[.07,1.04]]]
};
export const FILM_VARIANTS: Record<'wide' | 'compact' | 'tablet' | 'phone', FilmVariant> = {
  wide: LANDSCAPE, compact: LANDSCAPE,
  tablet: { width: 1080, height: 1440, page: [[[-.184,.170],[1.173,.158],[1.184,.835],[-.173,.847]], [[-.516,0],[1.514,0],[1.516,1.009],[-.513,1.011]]] },
  phone: { width: 720, height: 1440, page: [[[-.392,.213],[1.378,.203],[1.392,.791],[-.378,.802]], [[-.849,.057],[1.846,.054],[1.849,.950],[-.846,.953]]] }
};
export type FilmName = keyof typeof FILM_VARIANTS;

export function pickFilm(width: number, height: number): FilmName {
  const aspect = width / Math.max(1, height);
  if (aspect < 0.65) return 'phone';
  if (aspect < 1.05) return 'tablet';
  return height <= 520 || width <= 1100 ? 'compact' : 'wide';
}

/** Height of the pinned stage. Unlike innerHeight it ignores a phone's collapsing address bar. */
export const stageHeight = () =>
  document.querySelector('.hero-stage')?.clientHeight || window.innerHeight;

/** Pixels of scrolling in one scroll unit. */
export const scrollUnit = () => stageHeight() * SCROLL_PACE;
