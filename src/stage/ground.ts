import type { Paper } from './ink';
import type { Space } from './space';
import { clamp } from './space';
import { deep } from './blocks';

/** A soft shade on the floor: where its middle is, how wide and deep it is, and how dark. */
export interface Shade { x: number; z: number; w: number; d: number; e: number }
/** How far a place lies in it, from 0 to `e`. */
export const reach = (x: number, z: number, s: Shade) => s.e * clamp((1.15 - Math.hypot((x - s.x) / s.w, (z - s.z) / s.d)) / .75);
/** Whether any of a cell of `size` can lie in it. */
export const touches = (x: number, z: number, size: number, s: Shade) => s.e > .02 && Math.abs(x - s.x) < s.w * 1.15 + size / 2 && Math.abs(z - s.z) < s.d * 1.15 + size / 2;

const FINE = 4, lie = new Float64Array((FINE + 1) * (FINE + 1) * 2), dark = new Float64Array((FINE + 1) * (FINE + 1)), corner = new Float64Array(8), solid = new Float64Array(4);
/** The shade on one square of the floor, in the deeper shade of that square's own colour. */
export function shadeFloor(g: Paper, w: Space, x: number, z: number, size: number, colour: string, s: Shade) {
  const own = deep(colour), row = FINE + 1;
  for (let j = 0; j <= FINE; j++) for (let i = 0; i <= FINE; i++) {
    const X = x + (i / FINE - .5) * size, Z = z + (j / FINE - .5) * size, [a, b] = w.see(X, 0, Z), n = j * row + i;
    lie[n * 2] = a; lie[n * 2 + 1] = b; dark[n] = reach(X, Z, s) * .85;
  }
  for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) {
    let sum = 0;
    for (let c = 0; c < 4; c++) { const n = (j + (c >> 1)) * row + i + (c === 1 || c === 2 ? 1 : 0); corner[c * 2] = lie[n * 2]; corner[c * 2 + 1] = lie[n * 2 + 1]; sum += solid[c] = dark[n]; }
    if (sum > .01) g.tile(corner, solid, own);
  }
}
