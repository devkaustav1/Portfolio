import { blend } from '../stage/blocks';

/**
 * The pointer on the landing: the fat plus of a spreadsheet, as a block like the ones in the town. Its front lies
 * exactly on the pointer and its back trails behind, so moving it shows its sides. Over whatever can be pressed it
 * turns into an arrow.
 */
type Point = readonly [number, number];
const HALF = 5, LONG = 15, SIZE = 100, ZERO = 36, INK = '#141414';
const PLUS: Point[] = [[-HALF, -LONG], [HALF, -LONG], [HALF, -HALF], [LONG, -HALF], [LONG, HALF], [HALF, HALF], [HALF, LONG], [-HALF, LONG], [-HALF, HALF], [-LONG, HALF], [-LONG, -HALF], [-HALF, -HALF]];
// The arrow has as many points, each near the one of the plus that turns into it.
const WING: Point = [30, 12], DENT: Point = [16, 16], TAIL: Point = [12, 30], on = (a: Point, t: number, b: Point = [0, 0]): Point => [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t)];
const ARROW: Point[] = [on(WING, .3), on(WING, .62), on(WING, .84), WING, on(WING, .5, DENT), DENT, on(TAIL, .5, DENT), TAIL, on(TAIL, .84), on(TAIL, .62), on(TAIL, .3), [0, 0]];
/** Its front, what faces down and what faces sideways: as a plus and as an arrow. */
const COLOURS = [['#fffdf7', '#ffd21f'], ['#2f42ff', '#d99a00'], ['#2230c4', '#b07c00']];

/** Draws it: how much of an arrow it is, where its back lies seen from its front, and how far it is pressed down. */
export function createBlock(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!; let last = '';
  return (arrow: number, dx: number, dy: number, down: number) => {
    const K = Math.min(devicePixelRatio || 1, 2), now = [arrow.toFixed(2), dx.toFixed(1), dy.toFixed(1), down.toFixed(1), K].join(); if (now === last) return; last = now;
    if (canvas.width !== SIZE * K) canvas.width = canvas.height = SIZE * K;
    const t = Math.max(0, Math.min(1, arrow)), [front, below, beside] = COLOURS.map(([a, b]) => blend(a, b, t)), all = PLUS.map((p, i) => on(ARROW[i], arrow, p));
    // Whatever lies on a straight line between its neighbours is no corner.
    const points = all.filter((p, i) => { const a = all[(i + 11) % 12], b = all[(i + 1) % 12]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1.2; });
    const sides = points.map((a, i) => { const b = points[(i + 1) % points.length], x = b[1] - a[1], y = a[0] - b[0]; return { a, b, seen: x * dx + y * dy, low: y / Math.hypot(x, y), at: (a[0] + b[0]) * dx + (a[1] + b[1]) * dy }; }).filter((side) => side.seen > .01).sort((a, b) => a.at - b.at);
    const paint = (ring: readonly Point[], fill: string) => { g.beginPath(); ring.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(K, 0, 0, K, ZERO * K, (ZERO + down) * K); g.lineJoin = 'round'; g.lineWidth = 1.9; g.strokeStyle = INK;
    for (const { a, b, low } of sides) paint([a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]], low > .5 ? below : beside);
    paint(points, front);
  };
}
