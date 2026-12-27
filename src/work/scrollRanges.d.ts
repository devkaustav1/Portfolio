export const PROJECT_DISTANCE: number;
export const PROJECT_COUNT: number;
export const WORK_RANGE: number;
export function workScrollState(progress: number): { project: number };
export function workStripAt(progress: number): number;
export function projectScrollProgress(index: number): number;
