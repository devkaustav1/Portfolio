import type { Paper } from './ink';

/**
 * A real camera for ink drawings, used by the landing and by the city at the end of the page.
 * x goes right, y up, z towards the viewer. Solids are made of corners: one fill for every tone and one line for all edges.
 */
export const INK = '#141414';
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const soft = (t: number) => { const v = clamp(t); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2;

/* ---- Places: 3 x 4 matrices ---- */
export type Place = readonly number[];
const times = (a: Place, b: Place): Place => [
  a[0] * b[0] + a[1] * b[4] + a[2] * b[8], a[0] * b[1] + a[1] * b[5] + a[2] * b[9], a[0] * b[2] + a[1] * b[6] + a[2] * b[10], a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3],
  a[4] * b[0] + a[5] * b[4] + a[6] * b[8], a[4] * b[1] + a[5] * b[5] + a[6] * b[9], a[4] * b[2] + a[5] * b[6] + a[6] * b[10], a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7],
  a[8] * b[0] + a[9] * b[4] + a[10] * b[8], a[8] * b[1] + a[9] * b[5] + a[10] * b[9], a[8] * b[2] + a[9] * b[6] + a[10] * b[10], a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11]
];
/** One place inside the other. */
export const at = (...places: Place[]) => places.reduce(times);
export const move = (x: number, y: number, z = 0): Place => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const size = (x: number, y = x, z = x): Place => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const turnX = (a: number): Place => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const turnY = (a: number): Place => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const turnZ = (a: number): Place => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
/** Lying down: a shape drawn flat becomes a floor plan, and its thickness a height. */
export const FLAT = turnX(-Math.PI / 2);

/* ---- Shapes, against the clock. Holes run with it. ---- */
export type Point = readonly [number, number];
export type Ring = readonly Point[];
export const rect = (w: number, h: number, x = 0, y = 0): Ring => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
export const arc = (r: number, from: number, to: number, n: number, x = 0, y = 0): Point[] => Array.from({ length: n + 1 }, (_, i) => { const t = from + (to - from) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
export const disc = (r: number, n = 26, x = 0, y = 0): Ring => arc(r, 0, TAU, n, x, y).slice(0, -1);
export const hole = (ring: Ring): Ring => [...ring].reverse();
const way = (r: Ring) => { let sum = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) sum += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return sum; };

/** A colour in three tones: lit from above, turned away, in the shade. */
export type Tones = readonly [string, string, string];
export interface Finish { /** The colour of the front. */ top?: string; /** Width of the lines, 0 for none. */ w?: number; /** How much of the front is left at the far end. */ s?: number }
export interface Pen {
  /** Rings on a plane. One that runs the other way than the first is a hole. */
  draw(place: Place, rings: readonly Ring[], fill: string, w?: number): void;
  ball(x: number, y: number, z: number, r: number, light: string, dark: string): void;
  /** A shape with its holes, `d` thick; its front is at z = d / 2. */
  solid(place: Place, rings: readonly Ring[], d: number, tones: Tones, finish?: Finish): void;
  box(place: Place, x: number, y: number, z: number, w: number, h: number, d: number, tones: Tones, finish?: Finish): void;
  can(place: Place, x: number, y: number, z: number, r: number, h: number, tones: Tones, finish?: Finish): void;
}
export interface Look { /** Where the middle of the picture is, in dots. */ cx: number; cy: number; /** Dots per unit, one unit away. */ f: number; dist: number; /** 0 looks along the ground, a quarter turn straight down. */ tip: number; /** What it looks at. */ x: number; y: number; z: number }
/** Across, down, and how many dots a unit has there. */
export type Seen = [x: number, y: number, k: number];

const NEAR = 30, FEW = 1024;
const low = new Float64Array(FEW), high = new Float64Array(FEW), normal = new Float64Array(FEW), seen = new Uint8Array(FEW), pack = new Float64Array(FEW * 6);
/** What boxes and cans stand on. There are hundreds of them in every picture, so they share these. */
const SLAB = [[0, 0], [0, 0], [0, 0], [0, 0]] as [number, number][], SLABS: readonly Ring[] = [SLAB], OVALS: readonly Ring[] = [disc(1, 14)], lying: number[] = Array(12).fill(0);
/** Whether parts of a shape can stand in front of other parts of it: it has a hole or a dent, as most letters do. */
const dented = new WeakMap<readonly Ring[], boolean>();
const isDented = (rings: readonly Ring[]) => {
  let is = dented.get(rings);
  if (is === undefined) { const r = rings[0], n = r.length; is = rings.length > 1 || r.some(([x, y], i) => { const a = r[(i + n - 1) % n], b = r[(i + 1) % n]; return (x - a[0]) * (b[1] - y) - (y - a[1]) * (b[0] - x) < -1e-6; }); dented.set(rings, is); }
  return is;
};
/** One side of a solid: how close it is, its tone, which of its four edges are drawn, and its corners. */
interface Side { k: number; tone: number; line: number; p: number[] }

export function createSpace(g: Paper) {
  /** What the air between does to a colour. */
  let through: ((colour: string) => string) | null = null;
  const v = { cx: 0, cy: 0, f: 1, dist: 1, tip: 0, x: 0, y: 0, z: 0, c: 1, s: 0 };
  const see = (x: number, y: number, z: number): Seen => {
    x -= v.x; y -= v.y; z -= v.z; const k = v.f / Math.max(NEAR, v.dist - (v.s * y + v.c * z));
    return [v.cx + x * k, v.cy - (v.c * y - v.s * z) * k, k];
  };
  const trace = (q: readonly (readonly number[])[]) => { g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); };
  const seenAs = (colour: string) => through ? through(colour) : colour;
  const stroke = (w: number, colour = INK) => { g.strokeStyle = seenAs(colour); g.lineWidth = w; g.stroke(); };

  // From a place straight to the picture, in one step: rows for across, up and near.
  let a0 = 0, a1 = 0, a2 = 0, a3 = 0, u0 = 0, u1 = 0, u2 = 0, u3 = 0, d0 = 0, d1 = 0, d2 = 0, d3 = 0, X = 0, Y = 0;
  const aim = (m: Place) => {
    const { c, s } = v, my = m[7] - v.y, mz = m[11] - v.z;
    a0 = m[0]; a1 = m[1]; a2 = m[2]; a3 = m[3] - v.x;
    u0 = c * m[4] - s * m[8]; u1 = c * m[5] - s * m[9]; u2 = c * m[6] - s * m[10]; u3 = c * my - s * mz;
    d0 = s * m[4] + c * m[8]; d1 = s * m[5] + c * m[9]; d2 = s * m[6] + c * m[10]; d3 = s * my + c * mz;
  };
  const spot = (x: number, y: number, z: number) => {
    const k = v.f / Math.max(NEAR, v.dist - (d0 * x + d1 * y + d2 * z + d3));
    X = v.cx + (a0 * x + a1 * y + a2 * z + a3) * k; Y = v.cy - (u0 * x + u1 * y + u2 * z + u3) * k; return k;
  };
  const near = new Float64Array(FEW);
  const lay = (ring: Ring, z: number, scale: number, to: Float64Array, first = false) => { for (let i = 0; i < ring.length; i++) { const k = spot(ring[i][0] * scale, ring[i][1] * scale, z); to[i * 2] = X; to[i * 2 + 1] = Y; near[i] = first ? k : near[i] + k; } };
  const turned = (p: Float64Array, n: number) => { let sum = 0; for (let i = 0, j = n - 1; i < n; j = i++) sum += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; return -sum; };
  /** A place inside `q` that lies down, so that a floor plan stands up there. */
  const flatAt = (q: Place, x: number, y: number, z: number): Place => { for (let i = 0; i < 12; i += 4) { lying[i] = q[i]; lying[i + 1] = -q[i + 2]; lying[i + 2] = q[i + 1]; lying[i + 3] = q[i] * x + q[i + 1] * y + q[i + 2] * z + q[i + 3]; } return lying; };
  const flat = (rings: readonly Ring[], z: number, scale: number) => { g.beginPath(); for (const ring of rings) { for (let i = 0; i < ring.length; i++) { spot(ring[i][0] * scale, ring[i][1] * scale, z); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); } };

  return {
    v, see, trace, stroke,
    /** Everything drawn from now on is seen through this. */
    air(to: ((colour: string) => string) | null) { through = to; },
    look(to: Look) { Object.assign(v, to); v.c = Math.cos(to.tip); v.s = Math.sin(to.tip); },
    /** How far away a point is from the camera. */
    far: (x: number, y: number, z: number) => v.dist - (v.s * (y - v.y) + v.c * (z - v.z)),
    /** The point on the floor under a point of the picture, or the one that is `up` above the floor. */
    floor(px: number, py: number, up = 0): [x: number, z: number] {
      const q = (py - v.cy) / v.f, y = v.y - up, z = (q * (v.dist + v.s * y) - v.c * y) / (v.s + q * v.c), k = v.f / (v.dist + v.s * y - v.c * z);
      return [(px - v.cx) / k + v.x, z + v.z];
    },
    /** The point of the upright wall at depth `z` that lies under a point of the picture. */
    wall(px: number, py: number, z: number): [x: number, y: number] {
      const zz = z - v.z, q = (v.cy - py) / v.f, y = (q * (v.dist - v.c * zz) + v.s * zz) / (v.c + q * v.s), k = v.f / (v.dist - v.s * y - v.c * zz); return [(px - v.cx) / k + v.x, y + v.y];
    },
    /** A pen for one thing that stands at `place`, with lines `line` wide. */
    pen(place: Place, line: number): Pen {
      const pen: Pen = {
        draw(on, rings, fill, w = line * .8) { aim(times(place, on)); flat(rings, 0, 1); g.fillStyle = seenAs(fill); g.fill(rings.length > 1 && way(rings[0]) * way(rings[1]) < 0 ? 'evenodd' : undefined); if (w) stroke(w); },
        ball(x, y, z, r, light, dark) {
          aim(place); const k = spot(x, y, z), cx = X, cy = Y, R = r * k;
          g.beginPath(); g.ellipse(cx, cy, R, R, 0, 0, 7); g.fillStyle = seenAs(dark); g.fill();
          // The light side: a smaller disc, a little up and to the left, that never leaves the ball.
          g.beginPath();
          for (let i = 0; i < 28; i++) {
            const t = i / 28 * TAU; let px = -.18 + Math.cos(t) * .9, py = -.22 + Math.sin(t) * .9; const l = Math.sqrt(px * px + py * py); if (l > 1) { px /= l; py /= l; }
            if (i) g.lineTo(cx + px * R, cy + py * R); else g.moveTo(cx + px * R, cy + py * R);
          }
          g.closePath(); g.fillStyle = seenAs(light); g.fill();
          g.beginPath(); g.ellipse(cx, cy, R, R, 0, 0, 7); stroke(line);
        },
        solid(on, rings, d, tones, finish) { raise(times(place, on), rings, 1, d, tones, line, finish); },
        box(on, x, y, z, w, h, d, tones, finish) {
          SLAB[0][0] = SLAB[3][0] = -(SLAB[1][0] = SLAB[2][0] = w / 2); SLAB[0][1] = SLAB[1][1] = -(SLAB[2][1] = SLAB[3][1] = d / 2);
          raise(flatAt(times(place, on), x, y, z), SLABS, 1, h, tones, line, finish);
        },
        can(on, x, y, z, r, h, tones, finish) { raise(flatAt(times(place, on), x, y, z), OVALS, r, h, tones, line, finish); }
      };
      return pen;
    }
  };

  /** Draws a solid that is `wide` times its outline. */
  function raise(m: Place, rings: readonly Ring[], wide: number, d: number, tones: Tones, line: number, { top = tones[0], w = line, s = 1 }: Finish = {}) {
    s *= wide; aim(m);
    lay(rings[0], -d / 2, wide, low); lay(rings[0], d / 2, s, high);
    const first = rings[0].length, front = turned(high, first) > 0, back = !front && turned(low, first) < 0, sides: Side[] | null = isDented(rings) ? [] : null;
    for (let r = rings.length - 1; r >= 0; r--) {
      const ring = rings[r], n = ring.length; if (r || rings.length > 1 || sides) { lay(ring, -d / 2, wide, low, true); lay(ring, d / 2, s, high); }
      let shown = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = ring[j][1] - ring[i][1], y = ring[i][0] - ring[j][0], l = Math.sqrt(x * x + y * y) || 1; normal[i * 2] = x / l; normal[i * 2 + 1] = y / l;
        const visible = (low[j * 2] - low[i * 2]) * (high[i * 2 + 1] - low[i * 2 + 1]) - (low[j * 2 + 1] - low[i * 2 + 1]) * (high[i * 2] - low[i * 2]) < -.01;
        // 0 for hidden, otherwise the tone and one.
        const light = visible ? (-.4 * (m[0] * x + m[1] * y) + .8 * (m[4] * x + m[5] * y) + .45 * (m[8] * x + m[9] * y)) / l : 0;
        seen[i] = visible ? light > .6 ? 1 : light > .1 ? 2 : 3 : 0; shown |= 1 << seen[i];
      }
      const sharp = (i: number) => { const h = (i - 1 + n) % n; return !seen[i] !== !seen[h] || normal[i * 2] * normal[h * 2] + normal[i * 2 + 1] * normal[h * 2 + 1] < .8; };
      if (sides) {
        for (let i = 0; i < n; i++) if (seen[i]) { const j = (i + 1) % n; sides.push({ k: near[i] + near[j], tone: seen[i], line: (back ? 0 : 1) | (front ? 0 : 2) | (sharp(i) ? 4 : 0) | (sharp(j) ? 8 : 0), p: [low[i * 2], low[i * 2 + 1], low[j * 2], low[j * 2 + 1], high[j * 2], high[j * 2 + 1], high[i * 2], high[i * 2 + 1]] }); }
        continue;
      }
      for (let tone = 1; tone < 4; tone++) {
        if (!(shown & 1 << tone)) continue;
        let k = 0; for (let i = 0; i < n; i++) if (seen[i] === tone) { const a = i * 2, b = i + 1 === n ? 0 : a + 2; pack[k++] = low[a]; pack[k++] = low[a + 1]; pack[k++] = low[b]; pack[k++] = low[b + 1]; pack[k++] = high[b]; pack[k++] = high[b + 1]; pack[k++] = high[a]; pack[k++] = high[a + 1]; }
        g.sides(pack, k / 8, seenAs(tones[tone - 1]));
        // An ordinary canvas leaves hairlines between neighbours.
        if (!g.tight && n > 8) stroke(.7, tones[tone - 1]);
      }
      if (!w || shown === 1) continue;
      let k = 0;
      for (let i = 0; i < n; i++) {
        const a = i * 2, b = i + 1 === n ? 0 : a + 2;
        if (seen[i]) {
          if (!back) { pack[k++] = low[a]; pack[k++] = low[a + 1]; pack[k++] = low[b]; pack[k++] = low[b + 1]; }
          if (!front) { pack[k++] = high[a]; pack[k++] = high[a + 1]; pack[k++] = high[b]; pack[k++] = high[b + 1]; }
        }
        if ((seen[i] || seen[(i || n) - 1]) && sharp(i)) { pack[k++] = low[a]; pack[k++] = low[a + 1]; pack[k++] = high[a]; pack[k++] = high[a + 1]; }
      }
      g.lines(pack, k / 4, w, seenAs(INK));
    }
    // From the far ones to the near ones, each with its own lines, so that what is hidden stays hidden.
    sides?.sort((a, b) => a.k - b.k).forEach(({ tone, line: l, p }) => {
      g.sides(p, 1, seenAs(tones[tone - 1])); if (!g.tight) stroke(.7, tones[tone - 1]);
      if (!w || !l) return; g.beginPath(); if (l & 1) { g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); } if (l & 2) { g.moveTo(p[6], p[7]); g.lineTo(p[4], p[5]); } if (l & 4) { g.moveTo(p[0], p[1]); g.lineTo(p[6], p[7]); } if (l & 8) { g.moveTo(p[2], p[3]); g.lineTo(p[4], p[5]); } stroke(w);
    });
    if (!front && !back) return;
    flat(rings, front ? d / 2 : -d / 2, front ? s : wide); g.fillStyle = seenAs(front ? top : tones[2]); g.fill(rings.length > 1 ? 'evenodd' : undefined); if (w) stroke(w);
  }
}
export type Space = ReturnType<typeof createSpace>;
