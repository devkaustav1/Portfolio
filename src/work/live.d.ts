export function loadCovers(width?: number): Promise<unknown> | undefined;
export function logoOf(index: number): string;
export function paint(canvas: HTMLCanvasElement, index: number, time: number, x?: number, y?: number, hover?: number, place?: import('./art.js').Position): void;
export function painted(canvas: HTMLCanvasElement): boolean;
export function drawn(canvas: HTMLCanvasElement): number;
export function leaning(canvas: HTMLCanvasElement): [x: number, y: number];
export function turned(index: number): [x: number, y: number];
