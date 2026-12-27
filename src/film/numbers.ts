/** The number tools the film was written with: Python's random numbers and SciPy's smooth curves, digit for digit. */
export type Dice = { random(): number; uniform(a: number, b: number): number; choice<T>(from: T[]): T };

const N = 624, M = 397;

/** Mersenne Twister, seeded as Python seeds it. */
function twister(seed: number) {
  const mt = new Uint32Array(N); mt[0] = 19650218;
  for (let i = 1; i < N; i++) { const v = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = Math.imul(v, 1812433253) + i; }
  let i = 1;
  for (let k = N; k; k--) { const v = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = (mt[i] ^ Math.imul(v, 1664525)) + seed; if (++i >= N) { mt[0] = mt[N - 1]; i = 1; } }
  for (let k = N - 1; k; k--) { const v = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = (mt[i] ^ Math.imul(v, 1566083941)) - i; if (++i >= N) { mt[0] = mt[N - 1]; i = 1; } }
  mt[0] = 0x80000000;
  let at = N;
  return () => {
    if (at === N) {
      for (let k = 0; k < N; k++) { const y = (mt[k] & 0x80000000) | (mt[(k + 1) % N] & 0x7fffffff); mt[k] = mt[(k + M) % N] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); }
      at = 0;
    }
    let y = mt[at++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; return (y ^ (y >>> 18)) >>> 0;
  };
}

/** Every frame throws the same dice again, so each seed's numbers are kept. */
const thrown = new Map<number, { next: () => number; rolls: number[] }>();
export function dice(seed: number): Dice {
  let kept = thrown.get(seed); if (!kept) thrown.set(seed, kept = { next: twister(seed), rolls: [] });
  const { next, rolls } = kept; let at = 0;
  const roll = () => { if (at === rolls.length) rolls.push(next()); return rolls[at++]; };
  const random = () => { const a = roll() >>> 5, b = roll() >>> 6; return (a * 67108864 + b) / 9007199254740992; };
  return {
    random, uniform: (a, b) => a + (b - a) * random(),
    choice(from) { const bits = 32 - Math.clz32(from.length); let i = roll() >>> (32 - bits); while (i >= from.length) i = roll() >>> (32 - bits); return from[i]; }
  };
}

/** A curve through rows of [place, value, value ...] that never overshoots them (PCHIP). It rests beyond both ends. */
export function spline(rows: number[][]) {
  const n = rows.length, wide = rows[0].length - 1, xs = rows.map((r) => r[0]), h = xs.slice(1).map((x, i) => x - xs[i]);
  const slopes = Array.from({ length: wide }, (_, c) => {
    const y = rows.map((r) => r[c + 1]), d = h.map((step, i) => (y[i + 1] - y[i]) / step), m = new Array<number>(n).fill(0);
    if (n === 2) return [d[0], d[0]];
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
    const end = (h0: number, h1: number, d0: number, d1: number) => {
      const v = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
      return Math.sign(v) !== Math.sign(d0) ? 0 : Math.sign(d0) !== Math.sign(d1) && Math.abs(v) > 3 * Math.abs(d0) ? 3 * d0 : v;
    };
    m[0] = end(h[0], h[1], d[0], d[1]); m[n - 1] = end(h[n - 2], h[n - 3], d[n - 2], d[n - 3]); return m;
  });
  return (at: number) => {
    const x = Math.min(xs[n - 1], Math.max(xs[0], at)); let i = 0; while (i < n - 2 && x >= xs[i + 1]) i++;
    const s = h[i], u = (x - xs[i]) / s, v = u * u, w = v * u, a = 2 * w - 3 * v + 1, b = (w - 2 * v + u) * s, c = 3 * v - 2 * w, d = (w - v) * s, out = new Array<number>(wide);
    for (let k = 0; k < wide; k++) out[k] = a * rows[i][k + 1] + b * slopes[k][i] + c * rows[i + 1][k + 1] + d * slopes[k][i + 1];
    return out;
  };
}

/** The remainder as Python has it: never negative. */
export const mod = (a: number, b: number) => { const r = a % b; return r < 0 ? r + b : r; };
