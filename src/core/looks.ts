import { COLOURS } from '../work/art.js';

/** What the meter wears at a place: the ground it lies on, the writing on that, the colour that stands out there, and the writing on that one. */
export type Look = { paper: string; ink: string; accent: string; on: string };
const INK = '#141414', IVORY = '#fffaf0';
const on = (paper: string, ink: string, accent: string, words: string): Look => ({ paper, ink, accent, on: words });

export const HOME = on('#f1eee7', INK, '#4a50f5', IVORY);
/** Both falls, which are dark. */
export const FALL = on('#0b1440', IVORY, '#ffd95e', INK);
/** Table tennis, football, stacking: the ground of each game. */
export const GAMES = [on(IVORY, INK, '#ffd21f', INK), on(IVORY, INK, '#17803f', IVORY), on(IVORY, INK, '#ff86b8', '#4d0f2b')];
/** The three rooms of Skills: paper, yellow, blue. */
export const ROOMS = [on(IVORY, INK, INK, IVORY), on('#ffd95e', '#2b2208', '#2b2208', '#ffd95e'), on('#a8ccff', '#10264a', '#10264a', '#cfe2ff')];
/** Every project in its own colours: the wall behind the cover and the title that is lit. */
export const WORK = COLOURS.map(([, , , wall, title]) => on(wall, IVORY, title, wall));
/** Services: the title, then the panel of each scene. */
export const OFFERS = [on('#2335fa', IVORY, '#ffd644', '#1a27b8'), on('#2335fa', IVORY, '#ffd644', '#1a27b8'), on('#ff9cc2', '#4d0f2b', '#4d0f2b', '#ffc6dc'), on('#ffd644', '#3a2c00', '#2335fa', IVORY), on('#cdf53c', '#2f3b00', '#2f3b00', '#cdf53c')];
export const CONTACT = on('#2f42ff', IVORY, '#ffd95e', '#141c86');
