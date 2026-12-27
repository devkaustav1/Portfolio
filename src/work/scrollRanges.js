// Distances are in scroll units (see SCROLL_PACE), so they are the same share of every screen.
// One project is about three or four notches of a mouse wheel, or one swipe.
export const PROJECT_DISTANCE = 0.22;
export const PROJECT_COUNT = 8;
/** The first project is already standing when the section arrives, so this part of its distance is skipped. */
const LEAD = 0.3;
/** The last one waits only this long before Services draws its frame over it. */
const LAST = 0.216;
export const WORK_RANGE = PROJECT_DISTANCE * (PROJECT_COUNT - 1 - LEAD) + LAST;
/** Where the scrolling is, counted in projects: 2.5 is the middle of the third. */
const projectsAt = (progress) => LEAD + Math.max(0, Math.min(1, progress)) * WORK_RANGE / PROJECT_DISTANCE;

export function workScrollState(progress) {
  return {
    project: Math.min(PROJECT_COUNT - 1, Math.floor(projectsAt(progress))),
  };
}
/** How much of a project's distance, to each side of the border with the next one, moves the covers. The rest holds still. */
const SLIDE = 0.34;
/** The covers as one strip, 0 to 7: whole numbers while a project stands still, and what lies between them as it slides to the next. */
export function workStripAt(progress) {
  const at = projectsAt(progress);
  const border = Math.max(1, Math.min(PROJECT_COUNT - 1, Math.round(at)));
  const t = Math.max(0, Math.min(1, (at - border + SLIDE) / (2 * SLIDE)));
  return border - 1 + t * t * (3 - 2 * t);
}
export function projectScrollProgress(index) {
  const safeIndex = Math.max(0, Math.min(PROJECT_COUNT - 1, index));
  return ((safeIndex + 0.5 - LEAD) * PROJECT_DISTANCE) / WORK_RANGE;
}
