/** Turns outlines into triangles, which is all a graphics card can draw. Points are flat lists: x, y, x, y ... */

/** Points of an SVG path (M, L, C, Q and Z, in whole coordinates), one list for every separate line in it. */
export function flatten(d: string, fine = .025): { points: number[]; closed: boolean }[] {
  const out: { points: number[]; closed: boolean }[] = [], parts = d.match(/[MLCQZ]|-?(?:\d+\.?\d*|\.\d+)/g) || [];
  let run: number[] = [], x = 0, y = 0, op = '', i = 0;
  const num = () => Number(parts[i++]), end = (closed: boolean) => {
    // A line that comes back to where it began is closed, whether it says so or not.
    const back = run.length > 4 && Math.hypot(run[0] - run[run.length - 2], run[1] - run[run.length - 1]) < 1e-4;
    if (back) run.length -= 2; if (run.length > 2) out.push({ points: run, closed: closed || back }); run = [];
  };
  while (i < parts.length) {
    if (/[MLCQZ]/.test(parts[i])) op = parts[i++];
    if (op === 'Z') { const [sx, sy] = run; end(true); x = sx; y = sy; continue; }
    if (op === 'M') { end(false); x = num(); y = num(); run.push(x, y); op = 'L'; continue; }
    if (!run.length) run.push(x, y);
    if (op === 'L') { x = num(); y = num(); run.push(x, y); continue; }
    const a = num(), b = num(), c = op === 'C' ? num() : a, e = op === 'C' ? num() : b, u = num(), v = num();
    if (op === 'Q') curve(run, x, y, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, u + (a - u) * 2 / 3, v + (b - v) * 2 / 3, u, v, fine); else curve(run, x, y, a, b, c, e, u, v, fine);
    x = u; y = v;
  }
  end(false); return out;
}

/** Adds a bent line to a list, in as many straight pieces as it takes to stay `fine` close to it. */
export function curve(run: number[], x: number, y: number, a: number, b: number, c: number, d: number, u: number, v: number, fine: number) {
  const bend = Math.sqrt(Math.max((x - 2 * a + c) ** 2 + (y - 2 * b + d) ** 2, (a - 2 * c + u) ** 2 + (b - 2 * d + v) ** 2)), n = Math.min(64, Math.max(1, Math.ceil(Math.sqrt(.75 * bend / fine))));
  for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - t, A = s * s * s, B = 3 * s * s * t, C = 3 * s * t * t, D = t * t * t; run.push(A * x + B * a + C * c + D * u, A * y + B * b + C * d + D * v); }
}

export const area = (p: ArrayLike<number>, n = p.length / 2) => { let sum = 0; for (let i = 0, j = n - 1; i < n; j = i++) sum += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]; return sum; };
export const inside = (p: ArrayLike<number>, x: number, y: number) => { let hit = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const a = p[i * 2 + 1], b = p[j * 2 + 1]; if (a > y !== b > y && x < (p[j * 2] - p[i * 2]) * (y - a) / (b - a) + p[i * 2]) hit = !hit; } return hit; };

/** 0: bulges out everywhere. 1: every point can be seen from 0, 0. 2: anything else. */
export function kind(p: ArrayLike<number>, n: number): 0 | 1 | 2 {
  let more = false, less = false;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k = (i + 2) % n, turn = (p[j * 2] - p[i * 2]) * (p[k * 2 + 1] - p[j * 2 + 1]) - (p[j * 2 + 1] - p[i * 2 + 1]) * (p[k * 2] - p[j * 2]);
    if (turn > 1e-9) more = true; else if (turn < -1e-9) less = true;
    if (more && less) break;
  }
  if (!(more && less)) return 0;
  if (n < 9) return 2;
  more = less = false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, turn = p[i * 2] * p[j * 2 + 1] - p[i * 2 + 1] * p[j * 2]; if (turn > 0) more = true; else less = true; if (more && less) return 2; }
  return 1;
}

const next: number[] = [], prev: number[] = [];
/** Cuts any simple outline into triangles by snipping off one ear after the other. Adds the numbers of their corners to `out`. */
export function ears(p: ArrayLike<number>, n: number, out: number[]) {
  const sign = area(p, n) < 0 ? -1 : 1; let left = n, at = 0, idle = 0;
  for (let i = 0; i < n; i++) { next[i] = (i + 1) % n; prev[i] = (i - 1 + n) % n; }
  const turn = (a: number, b: number, c: number) => ((p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2])) * sign;
  const same = (a: number, b: number) => p[a * 2] === p[b * 2] && p[a * 2 + 1] === p[b * 2 + 1];
  while (left > 3) {
    const a = prev[at], c = next[at], size = turn(a, at, c); let ear = size > 0;
    if (ear) for (let q = next[c]; q !== a; q = next[q]) if (turn(prev[q], q, next[q]) <= 0 && !same(q, a) && !same(q, at) && !same(q, c) && turn(a, at, q) >= 0 && turn(at, c, q) >= 0 && turn(c, a, q) >= 0) { ear = false; break; }
    // Lines that cross themselves run out of ears. Then any corner has to do.
    if (ear || size === 0 || idle > left) { if (size !== 0) out.push(a, at, c); next[a] = c; prev[c] = a; left--; idle = 0; at = c; } else { at = next[at]; idle++; }
  }
  out.push(prev[at], at, next[at]);
}

/** Opens a ring towards the holes in it, so that it is one single line around everything. */
export function bridge(ring: number[], holes: number[][]) {
  let p = ring; const way = area(p) < 0;
  for (const h of holes) {
    const hole = area(h) < 0 === way ? h.reduceRight<number[]>((r, _, i) => { if (i % 2 === 0) r.push(h[i], h[i + 1]); return r; }, []) : h;
    let best = 1e18, a = 0, b = 0;
    for (let i = 0; i < p.length; i += 2) for (let j = 0; j < hole.length; j += 2) { const d = (p[i] - hole[j]) ** 2 + (p[i + 1] - hole[j + 1]) ** 2; if (d < best) { best = d; a = i; b = j; } }
    p = [...p.slice(0, a + 2), ...hole.slice(b), ...hole.slice(0, b + 2), ...p.slice(a)];
  }
  return p;
}

/** The band around a line: points, and for each of them the way out, to be made as long as half the line is wide. */
export class Rim {
  /** x, y, and across, down of the way out */ data = new Float32Array(4 * 1024); order = new Uint16Array(6 * 1024); count = 0; corners = 0;
  private put(x: number, y: number, u: number, v: number) { if (this.count * 4 + 4 > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; } const o = this.count * 4; this.data[o] = x; this.data[o + 1] = y; this.data[o + 2] = u; this.data[o + 3] = v; return this.count++; }
  private tri(a: number, b: number, c: number) { if (this.corners + 3 > this.order.length) { const d = new Uint16Array(this.order.length * 2); d.set(this.order); this.order = d; } this.order[this.corners++] = a; this.order[this.corners++] = b; this.order[this.corners++] = c; }
  clear() { this.count = this.corners = 0; }
  /** Follows a line. `round`: corners and ends get rounded off; thin lines do without. */
  add(p: ArrayLike<number>, n: number, closed: boolean, round: boolean) {
    if (closed && n > 1 && Math.abs(p[0] - p[n * 2 - 2]) + Math.abs(p[1] - p[n * 2 - 1]) < 1e-6) n--;
    let first = -1, last = 0, u0 = 0, v0 = 0, u = 0, v = 0, inL = -1, inR = -1, outL = -1, outR = -1, startL = -1, startR = -1;
    const step = (i: number) => { const j = (i + 1) % n, a = p[j * 2] - p[i * 2], b = p[j * 2 + 1] - p[i * 2 + 1], l = Math.sqrt(a * a + b * b); if (l < 1e-7) return false; u = a / l; v = b / l; return true; };
    const corner = (x: number, y: number, a: number, b: number, c: number, d: number) => {
      const dot = a * c + b * d, side = a * d - b * c;
      if (dot > .9) { const k = 1 / (1 + dot), nx = -(b + d) * k, ny = (a + c) * k; inL = outL = this.put(x, y, nx, ny); inR = outR = this.put(x, y, -nx, -ny); return; }
      inL = this.put(x, y, -b, a); inR = this.put(x, y, b, -a); outL = this.put(x, y, -d, c); outR = this.put(x, y, d, -c);
      const from = side > 0 ? inR : inL, to = side > 0 ? outR : outL, inner = side > 0 ? inL : inR;
      if (!round) { this.tri(from, to, inner); return; }
      const s = side > 0 ? 1 : -1, turn = Math.acos(Math.max(-1, Math.min(1, dot))), steps = Math.ceil(turn / .55); let was = from;
      for (let i = 1; i < steps; i++) { const t = turn * i / steps * s, cos = Math.cos(t), sin = Math.sin(t), ax = b * s, ay = -a * s, now = this.put(x, y, ax * cos - ay * sin, ax * sin + ay * cos); this.tri(was, now, inner); was = now; }
      this.tri(was, to, inner);
    };
    const cap = (x: number, y: number, a: number, b: number, L: number, R: number, way: number) => { if (!round) return; let was = way > 0 ? R : L; const to = way > 0 ? L : R; for (let i = 1; i < 5; i++) { const t = Math.PI * i / 5, cos = Math.cos(t), sin = Math.sin(t), now = this.put(x, y, way * (b * cos + a * sin), way * (-a * cos + b * sin)); this.tri(was, now, to); was = now; } };
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      if (!step(i)) continue;
      const x = p[i * 2], y = p[i * 2 + 1];
      if (first < 0) {
        first = i; u0 = u; v0 = v;
        if (closed) { // the way in is only known at the end; find it now
          let k = n - 1; const cu = u, cv = v; while (k > i && !step(k)) k--; const a = u, b = v; u = cu; v = cv; corner(x, y, a, b, u, v); startL = inL; startR = inR;
        } else { const e = round ? 0 : .75; outL = this.put(x, y, -v - u * e, u - v * e); outR = this.put(x, y, v - u * e, -u - v * e); cap(x, y, u, v, outL, outR, -1); }
      } else { const a = u0, b = v0, L = outL, R = outR; corner(x, y, a, b, u, v); this.tri(L, R, inL); this.tri(R, inR, inL); u0 = u; v0 = v; }
      last = i;
    }
    if (first < 0) return;
    if (closed) { this.tri(outL, outR, startL); this.tri(outR, startR, startL); return; }
    const k = (last + 1) % n, x = p[k * 2], y = p[k * 2 + 1], e = round ? 0 : .75, L = this.put(x, y, -v0 + u0 * e, u0 + v0 * e), R = this.put(x, y, v0 + u0 * e, -u0 + v0 * e); this.tri(outL, outR, L); this.tri(outR, R, L); cap(x, y, u0, v0, L, R, 1);
  }
}
