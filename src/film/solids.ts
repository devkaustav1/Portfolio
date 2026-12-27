import { COLORS, LOW, deep, shaded, white } from '../stage/blocks';
import { INK, at, clamp, createSpace, mix, move, size, turnX, turnY, turnZ, type Tones } from '../stage/space';
import type { Paper } from '../stage/ink';
import { dice, mod } from './numbers';

/**
 * What is solid in the falls: long bars that shoot past him, bands that twist, and blocks from the town of the landing
 * that fall along with him. It is the landing's own camera, looking straight down the way he falls. Everything keeps the
 * places and the pace that the flat shapes of the film had, so nothing else had to change.
 */
const { sin, cos, exp, max, min, hypot, PI } = Math, TAU = PI * 2;
/** Dots per unit one unit away, and how far from the middle axis everything flies by. */
const FOCUS = 900, AXIS = 300, LINE = 1.9;
const [YELLOW, RED, PINK, CREAM, BLUE] = COLORS;
/** How far away something is that is seen `r` from the middle. Nearer than the last one, it is out of every picture. */
const away = (r: number, axis = AXIS) => FOCUS * axis / max(1, r), NEAREST = away(1150);

const BARS = (() => { const r = dice(141), colours = [RED, BLUE, PINK, CREAM, YELLOW, RED, BLUE, PINK]; return Array.from({ length: 30 }, (_, j) => ({ turn: (j + r.uniform(-.18, .18)) / 30 * TAU, start: r.random(), long: r.uniform(1.5, 3.2), wide: r.uniform(13, 40), high: r.uniform(13, 40), lie: r.uniform(.35, 1.2), tones: shaded(colours[j % colours.length]) })); })();
/** In front, behind, and where it starts. */
const BANDS = ([[PINK, RED, -1.3], [YELLOW, PINK, 3.2], [BLUE, YELLOW, 5.6]] as const).map(([face, back, turn], i) => ({ i, turn, face: shaded(face), back: shaded(back), edge: shaded(back)[2] }));
/** Which block of the town it is, and its two colours. */
const THINGS = ([[3, BLUE, PINK], [7, PINK, YELLOW], [9, RED, CREAM], [10, YELLOW, RED], [2, CREAM, BLUE], [0, PINK, BLUE], [3, YELLOW, RED], [8, YELLOW, PINK], [5, RED, YELLOW], [6, BLUE, YELLOW], [1, CREAM, RED], [11, PINK, CREAM]] as const).map(([kind, a, b], i) => { const r = dice(9 + i); return { kind, a, b, start: r.random(), big: r.uniform(.75, 1.25), turn: i / 12 * TAU, spin: r.uniform(-1, 1), q: r.random() }; });

const GREYS = ['#a5a39d', CREAM, '#6b6a6e'];
const STEPS = [RED, CREAM, BLUE, PINK, CREAM, YELLOW].map((c) => shaded(c));

export function createSolids(g: Paper) {
  const w = createSpace(g), pack: number[] = [], edges: number[] = [];
  const look = (x: number, y: number) => w.look({ cx: x, cy: y, f: FOCUS, dist: FOCUS, tip: 0, x: 0, y: 0, z: 0 });

  /** `t` is the clock of the story, `flow` how far the air has gone on by itself, `gone` how far everything has flown apart. */
  function bars(t: number, flow: number, roll: number, gone: number) {
    const all = BARS.map((b) => { const v = mod(t * .96 + b.start + flow, 1), r = 66 * exp(v * 2.65) + gone * 1000; return { b, far: away(r), near: max(70, away(r * (1 + (b.long - 1) * min(1, v * 7)))) }; }).sort((a, b) => b.near - a.near);
    for (const { b, far, near } of all) {
      if (far - near < 2 || far < NEAREST) continue; const place = at(turnZ(-b.turn - roll), move(AXIS + b.high / 2, 0, 0), turnZ(b.lie));
      w.pen(place, LINE).box(move(0, 0, 0), 0, 0, FOCUS - (far + near) / 2, b.wide, b.high, far - near, b.tones);
    }
  }

  /** Bands with a front, a back and an edge, that twist on their way out. */
  function bands(t: number, flow: number, gone: number) {
    const N = 64;
    for (const b of BANDS) {
      const swing = .56 * sin(t * 4 + b.i), corners: number[][][] = [], mids: number[][] = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, r = 58 * (1150 / 58) ** u * (1 + gone * 12), a = b.turn + swing + 2.1 * sin(u * 3.4 + b.i * 1.3) + u * .7, axis = AXIS * (1 + .16 * sin(u * 7 + b.i * 2)), z = FOCUS - max(40, away(r, axis)), twist = u * 5.4 + b.i * 1.7 + t * .9 + flow * 2;
        const ax = cos(a), ay = -sin(a), c = cos(twist), s = sin(twist), nx = c * ax - s * ay, ny = c * ay + s * ax, half = 50 * min(1, .25 + u * 1.6), thick = 6;
        const x = axis * ax, y = axis * ay, tx = -ny, ty = nx; mids.push([tx, ty]);
        corners.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => { const at = w.see(x + nx * half * p + tx * thick * q, y + ny * half * p + ty * thick * q, z); return [at[0], at[1]]; }));
      }
      for (let i = 0; i < N; i++) {
        const A = corners[i], B = corners[i + 1], seen = [0, 0, 0, 0]; edges.length = 0;
        for (let f = 0; f < 4; f++) {
          const e = (f + 1) % 4, p = A[f], q = A[e], r = B[e], s = B[f], area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) + (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]);
          if (area >= 0) continue; seen[f] = 1; const [nx, ny] = mids[i], up = f === 0 ? 1 : f === 2 ? -1 : 0, light = up * (-.4 * nx + .8 * ny), tones: Tones = f === 0 ? b.face : b.back;
          pack.length = 0; pack.push(p[0], p[1], q[0], q[1], r[0], r[1], s[0], s[1]); g.sides(pack, 1, up ? tones[light > .35 ? 0 : light > -.35 ? 1 : 2] : b.edge);
        }
        for (let f = 0; f < 4; f++) if (seen[f] || seen[(f + 3) % 4]) edges.push(A[f][0], A[f][1], B[f][0], B[f][1]);
        g.lines(edges, edges.length / 4, LINE, INK);
      }
    }
  }

  /** The town falls with him. Before the burst everything is `grey`. */
  function things(t: number, flow: number, gone: number, front: boolean, grey = false) {
    white(0);
    const all = THINGS.map((o, i) => { const v = mod(o.start + .79 * (t - 3) + flow * .8, 1), r = 100 + v ** 2.4 * 810 + 880 * gone; return { o, i, v, r }; }).filter(({ v }) => v > .8 === front).sort((a, b) => a.r - b.r);
    for (const { o, i, v, r } of all) {
      const a = t * 1.2 + o.turn + flow, d = away(r), n = o.big * min(1, v * 9) * (grey ? min(1, max(0, t - 1.05) * 3) * .8 : .92), k = FOCUS / d;
      const place = at(move(cos(a) * AXIS, -sin(a) * AXIS, FOCUS - d), turnZ(o.spin * (t * 2.2 + flow * 5) + i), turnX(.46 + .22 * sin(t * 1.7 + flow * 6 + i)), turnY(.5 * sin(t * 1.3 + flow * 5 + i * 2)), size(n), move(0, -32, 0));
      LOW[o.kind](w.pen(place, clamp(1.5 * k, 1.2, 5)), t * 1.5 + flow * 9, shaded(grey ? GREYS[i % 3] : o.a), shaded(grey ? GREYS[(i + 1) % 3] : o.b), o.q);
    }
  }
  /** The three tones of the `i`th step of the stairs, or of the `i`th beam of the burst. */
  const tones = (i: number) => STEPS[mod(i, STEPS.length)];
  return { look, bars, bands, things, tones };
}
export type Solids = ReturnType<typeof createSolids>;
