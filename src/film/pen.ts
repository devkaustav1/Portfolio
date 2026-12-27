import { LETTERS, drawings, type Film } from './film.js';
import { dice, mod, spline } from './numbers';
import type { Dots, Paper, Shape } from '../stage/ink';
import { createSolids } from './solids';

/** Where the film's stage lies on the paper: a point goes to (a x + c y + e, b x + d y + f). */
export type View = [a: number, b: number, c: number, d: number, e: number, f: number];
/** Moves the things that float: across, down, and a turn in degrees around their own place. */
export type Sway = (thing: number) => [across: number, down: number, turn: number];

const INK = '#0b0b0f', WHITE = '#fffaf0', EDGE = 2.35, RAD = Math.PI / 180, DEEP = 40;
const DOTS: Record<string, Dots> = { half: { colour: '#747477', size: 8, radius: 1.55 }, fine: { colour: '#89878b', size: 5, radius: .7 } };

/** The film, drawing itself on a sheet of paper: at any moment, at any size and through any camera. */
export function createFilm(c: Paper): { film: Film; view(view: View): void; sway(move: Sway | null): void; tint(change: ((colour: string) => string) | null): void } {
  let fresh = true, unit = 1, edge = false, move: Sway | null = null, things = 0, tint: Map<string, string> | null = null, kept = new Map<string, string>(), change = (colour: string) => colour;
  /** A colour as it is to be seen here. */
  const ink = (colour: string) => { if (!tint) return DOTS[colour] || colour; let to = tint.get(colour); if (!to) tint.set(colour, to = change(DOTS[colour]?.colour || colour)); return DOTS[colour] ? { ...DOTS[colour], colour: to } : to; }, line = (colour: string) => ink(colour) as string;
  // Where we are, as a pile of matrices. The paper only ever gets the finished one.
  const pile = new Float64Array(6 * DEEP), cut = new Uint8Array(6 * DEEP); let top = 0;
  const go = () => c.setTransform(pile[top], pile[top + 1], pile[top + 2], pile[top + 3], pile[top + 4], pile[top + 5]);
  /** Paints the open line, or a ready one. In `edge` mode only the white around it. */
  const finish = (f: string | null, l: string | null, w: number, ready?: Shape) => {
    if (edge) { if (!f) return; c.strokeStyle = line(WHITE); c.lineWidth = (l ? w : 0) + 2 * EDGE * unit / Math.hypot(pile[top], pile[top + 1]); if (ready) ready.stroke(); else c.stroke(); return; }
    if (f) { c.fillStyle = ink(f); if (ready) ready.fill(); else c.fill(); }
    if (l) { c.strokeStyle = line(l); c.lineWidth = w; if (ready) ready.stroke(); else c.stroke(); }
  };
  const paths = new Map<string, Shape>(), words = new Map<string, [Shape, number][]>();

  const pen = {
    solid: createSolids(c), dice, spline, mod, whole: (v: number) => v, half: 'half', fine: 'fine',
    g(x = 0, y = 0, turn = 0, z = 1, h = z) {
      const a = pile[top], b = pile[top + 1], e = pile[top + 2], d = pile[top + 3]; let u = a * x + e * y + pile[top + 4], v = b * x + d * y + pile[top + 5];
      if (top === 0 && move) { const [dx, dy, more] = move(things++); u += dx * unit; v += dy * unit; turn += more; }
      top += 6; const cos = Math.cos(turn * RAD), sin = Math.sin(turn * RAD);
      pile[top] = (a * cos + e * sin) * z; pile[top + 1] = (b * cos + d * sin) * z; pile[top + 2] = (e * cos - a * sin) * h; pile[top + 3] = (d * cos - b * sin) * h; pile[top + 4] = u; pile[top + 5] = v; go();
    },
    back() { if (cut[top]) { cut[top] = 0; c.restore(); } top -= 6; go(); },
    stretch(x: number, y: number) { pile[top] *= x; pile[top + 1] *= x; pile[top + 2] *= y; pile[top + 3] *= y; go(); },
    rect(x: number, y: number, w: number, h: number, f: string | null = INK, l: string | null = null, b = 2) {
      if (edge) { c.beginPath(); c.rect(x, y, w, h); finish(f, l, b); return; }
      if (f) { c.fillStyle = ink(f); c.fillRect(x, y, w, h); }
      if (l) { c.strokeStyle = line(l); c.lineWidth = b; c.strokeRect(x, y, w, h); }
    },
    full(f: string) { if (DOTS[f]) { c.fillStyle = DOTS[f]; c.fillRect(-2500, -2500, 6280, 5720); } else c.wash(f); },
    ell(x: number, y: number, a: number, b: number, f: string | null = INK, l: string | null = null, w = 2) { if (a <= 0 || b <= 0) return; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); finish(f, l, w); },
    pol(p: [number, number][], f: string | null = INK, l: string | null = null, w = 2) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); finish(f, l, w); },
    line(p: [number, number][], l = INK, w = 2) { if (edge) return; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); finish(null, l, w); },
    path(d: string, f: string | null = INK, l: string | null = null, w = 2) { let ready = paths.get(d); if (!ready) paths.set(d, ready = c.shape(d)); finish(f, l, w, ready); },
    label(x: number, y: number, size: number, text: string, f = INK) {
      if (edge) return; let ready = words.get(text);
      if (!ready) { let at = 0; ready = []; for (const letter of text) { const [wide, d] = LETTERS[letter]; if (d) ready.push([c.shape(d, true, .5), at]); at += wide; } words.set(text, ready); }
      for (const [letter, at] of ready) { pen.g(x + at * size / 1000, y, 0, size / 1000); finish(f, null, 0, letter); pen.back(); }
    },
    outline(draw: () => void) { const n = things; edge = true; draw(); edge = false; things = n; draw(); },
    clip() { c.save(); c.clip(); cut[top] = 1; fresh = true; },
    moveTo(x: number, y: number) { if (fresh) { c.beginPath(); fresh = false; } c.moveTo(x, y); }, lineTo(x: number, y: number) { c.lineTo(x, y); }, curveTo(a: number, b: number, e: number, d: number, x: number, y: number) { c.bezierCurveTo(a, b, e, d, x, y); }, closePath() { c.closePath(); },
    paint(f: string | null = INK, l: string | null = null, w = 2) { finish(f, l, w); fresh = true; }
  };
  return {
    film: drawings(pen),
    /** Looks at the stage through this from now on. */
    view(v) { top = 0; things = 0; pile.set(v); unit = Math.hypot(v[0], v[1]); go(); },
    /** Lets every thing drawn from now on hang loose. */
    sway(by) { move = by; things = 0; },
    /** Changes the colours of whatever is drawn from now on, to fit it into another picture. */
    tint(to) { if (to === (tint && change)) return; if (to) { if (to !== change) kept = new Map(); change = to; tint = kept; } else tint = null; }
  };
}
