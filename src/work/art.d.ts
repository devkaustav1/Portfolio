export const P: string[][];
/** ground, side, shadow, wall, name, words on the ground */
export const COLOURS: string[][];
export const LOGOS: [slug: string, x: number, y: number, width: number][];
export type Position = [scale: number, x?: number, y?: number];
export function settle(index: number, width: number, height: number, x: number, y: number, boxWidth: number, boxHeight: number): Position;
export function frame(width: number, height: number, scale?: number, x?: number, y?: number): [scale: number, x: number, y: number, view: number[]];
