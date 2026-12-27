import type { Dice } from './numbers';
type Point = [number, number];
type Ink = string | null;
/** What the film draws with. Angles are in degrees; `f` fills, `l` outlines, `w` is the outline's width. */
export interface Pen {
  /** Moves to a place on the stage, turns, and scales. `back` returns to where it was. */
  g(x?: number, y?: number, turn?: number, across?: number, down?: number): void; back(): void; stretch(across: number, down: number): void;
  rect(x: number, y: number, w: number, h: number, f?: Ink, l?: Ink, width?: number): void;
  /** Everything there is to see, in one colour. */ full(f: string): void;
  ell(x: number, y: number, a: number, b: number, f?: Ink, l?: Ink, w?: number): void;
  pol(points: Point[], f?: Ink, l?: Ink, w?: number): void; line(points: Point[], l?: string, w?: number): void; path(d: string, f?: Ink, l?: Ink, w?: number): void;
  label(x: number, y: number, size: number, text: string, f?: string): void;
  /** Draws something with a white edge all around it. */ outline(draw: () => void): void;
  clip(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; curveTo(a: number, b: number, c: number, d: number, x: number, y: number): void; closePath(): void; paint(f?: Ink, l?: Ink, w?: number): void;
  /** Dotted greys. */ half: string; fine: string;
  dice(seed: number): Dice; spline(rows: number[][]): (at: number) => number[]; mod(a: number, b: number): number;
  /** Rounds a frame number. The pop-ups were drawn on whole frames; left alone they move smoothly. */ whole(v: number): number;
}
/** Him with every joint where it is wanted. His own frame has his chest in the middle; index 0 is the arm with the letter and the leg he kneels on. */
export interface Body { x: number; y: number; r: number; sx: number; sy: number; head: number; tie: number; elbow: Point[]; hand: Point[]; knee: Point[]; foot: Point[]; shoe: number[]; holds: boolean; /** The letter on the stage: across, down, turn, size. */ mail: [number, number, number, number] | null }
export interface Film {
  /** Puts him in a pose of his own, or with `null` back into the film's. */ pose(body: Body | null): void;
  at(frame: number, loop?: boolean, late?: number): void; track(): [number, number, number, number]; local(x: number, y: number): Point; time(): number; eye(): Point; sheet(): boolean; prop(): [middle: number, half: number, down: number] | null;
  /** `streaks` draws what lies right on the backdrop, below everything solid. */ behind(streaks?: (() => void) | null): void; /** How far the air has gone on by itself. */ drift(rounds: number): void; props(): void; figure(): void; front(): void; hero(): void; hero_outline(): void; chute(): void; drop(): void; joke(): void; trail(): void; exitportal(): void; impact(): void; scraps(): void; page(): [x: number, y: number, angle: number, width: number, height: number];
}
export function drawings(pen: Pen): Film;
export const LETTERS: Record<string, [width: number, outline: string]>;
