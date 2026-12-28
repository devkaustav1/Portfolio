import { COLORS, HALF, letter, shaded, white } from '../stage/blocks';
import { flat } from '../stage/flat';
import { INK, arc, at, createSpace, disc, move, rect, size, turnX, turnY, turnZ, type Pen, type Point, type Ring, type Tones } from '../stage/space';

/**
 * One toy for every section, out of the same box as the town: the K of the landing, the bat of the table, the bars of an
 * equaliser, the record that Work plays, the daisy of Services and the letter block of the footer. Each has its middle at 0, 0, 0 and fits into
 * a ball of 34. Around it runs a pale edge, like the one around him, so that it can be seen on every ground.
 */
const [YELLOW, RED, PINK, CREAM, BLUE] = COLORS.map((colour) => shaded(colour)), BLACK: Tones = ['#34313c', '#211f27', '#141318'];
const HEAD: Ring[] = [disc(21, 30)], GRIP: Ring[] = [rect(9, 22)], DISC: Ring[] = [disc(31, 40)], LABEL: Ring[] = [disc(12, 22)], HOLE: Ring[] = [disc(3, 10)], EYE: Ring[] = [disc(2.4, 10)];
const PETALS: Ring[] = [Array.from({ length: 56 }, (_, i): Point => { const a = i / 56 * Math.PI * 2; return [Math.cos(a) * (23 + 9 * Math.abs(Math.sin(a * 3.5))), Math.sin(a) * (23 + 9 * Math.abs(Math.sin(a * 3.5)))]; })];
const GROOVES = [25, 19].map((r) => [[...arc(r, .3, 1.25, 10), ...arc(r - 1.6, 1.25, .3, 10)] as Point[], [...arc(r, 3.44, 4.39, 10), ...arc(r - 1.6, 4.39, 3.44, 10)] as Point[]]);
const PAPER: Ring[] = [rect(40, 28)], FLAP: Ring[] = [[[-20, 14], [0, -2], [20, 14]]];
const O = move(0, 0, 0);
export const TOYS: ((k: Pen, line: number) => void)[] = [
  (k) => k.solid(O, letter('K', 46, 54), 20, BLUE),
  (k) => { const bat = at(move(2, 3, 0), turnZ(-.6), size(1.12), move(0, 6, 0)); k.solid(at(bat, move(0, -29, 0)), GRIP, 7, YELLOW); k.solid(bat, HEAD, 8, RED); k.ball(24, -20, 16, 8.5, '#fffdf7', '#dccbb0'); },
  (k) => { for (const [x, h, tones] of [[-20, 34, PINK], [0, 52, YELLOW], [20, 42, BLUE]] as const) k.box(O, x, h / 2 - 27, 0, 17, h, 22, tones); },
  (k) => { k.solid(O, DISC, 7, BLACK); for (const rings of GROOVES) for (const ring of rings) k.draw(move(0, 0, 3.7), [ring], '#6d6878', 0); k.draw(move(0, 0, 3.8), LABEL, RED[1]); k.draw(move(0, 0, 4), HOLE, '#fffdf7', 0); },
  (k, line) => { k.solid(O, PETALS, 9, PINK); const face = move(0, 0, 5); k.draw(face, [disc(13, 24)], YELLOW[1]); for (const x of [-4.6, 4.6]) k.draw(at(face, move(x, 3, .2)), EYE, INK, 0); k.draw(at(face, move(0, -2, .2), size(6.4)), [HALF], INK, line * .3); },
  (k) => { k.box(O, 0, 0, 0, 52, 44, 30, YELLOW); const face = move(0, 0, 15.4); k.draw(face, PAPER, CREAM[0]); k.draw(at(face, move(0, 0, .2)), FLAP, CREAM[0]); }
];

/** Draws toy `i` into the middle of `canvas`, `side` dots wide, turned by so much. Nothing is drawn twice. */
export function createToy(canvas: HTMLCanvasElement, side: number) {
  const inner = document.createElement('canvas'), g = flat(inner, true), space = createSpace(g), out = canvas.getContext('2d')!, K = Math.min(3, Math.max(2, devicePixelRatio || 1)), line = side / 25, rim = Math.max(1.6, side / 17); let last = '';
  return (i: number, turn: number, roll = 0) => {
    const now = `${i} ${turn.toFixed(2)} ${roll.toFixed(2)}`; if (now === last) return; last = now;
    if (canvas.width !== side * K) { canvas.width = canvas.height = side * K; g.size(side * K, side * K); }
    g.begin(true); g.setTransform(K, 0, 0, K, 0, 0); space.look({ cx: side / 2, cy: side / 2, f: 400 * (side / 2 - rim) / 38, dist: 400, tip: 0, x: 0, y: 0, z: 0 });
    white(0); TOYS[i](space.pen(at(turnX(.42), turnY(-.5 + turn), turnZ(roll)), line), line);
    out.globalCompositeOperation = 'source-over'; out.clearRect(0, 0, side * K, side * K);
    for (let n = 0; n < 16; n++) out.drawImage(inner, Math.cos(n * Math.PI / 8) * rim * K, Math.sin(n * Math.PI / 8) * rim * K);
    out.globalCompositeOperation = 'source-in'; out.fillStyle = '#fffaf0'; out.fillRect(0, 0, side * K, side * K);
    out.globalCompositeOperation = 'source-over'; out.drawImage(inner, 0, 0);
  };
}
