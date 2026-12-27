import type { Hand } from './hands';
/** Returns how far the demonstration has got, from 0 to 1. */
export function drawServiceDemo(ctx: CanvasRenderingContext2D, index: number, seconds: number, progress: number, hand?: Hand): number;
