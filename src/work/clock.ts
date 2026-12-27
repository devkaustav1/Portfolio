/** The time by which the project illustrations move, the same for every copy of one. */
export const artSeconds = () => performance.now() / 1000;
/**
 * An illustration on its way from one page to the other. `busy` from beginning to end; while it is `on`, the ones that
 * stand still wait. `pose` is how `project` is turned on its last stretch, when the page already draws it.
 */
export const flight: { busy: boolean; on: boolean; project: number; pose: [x: number, y: number, hover: number] | null } = { busy: false, on: false, project: -1, pose: null };
