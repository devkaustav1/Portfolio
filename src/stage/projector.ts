import { createAir, type DrawAir } from '../film/air';
import { createFilm } from '../film/pen';
import { flat } from './flat';
import { Ink, type Paper } from './ink';
import type { Space } from './space';

/**
 * One canvas for everything that is drawn live: the landing, both falls and the city at the end. They are never on
 * screen together, so the canvas moves to whichever is, and the graphics card has to keep a single picture.
 */
export interface Stage extends Table {
  film: ReturnType<typeof createFilm>; air: DrawAir;
}
export interface Table {
  paper: Paper; /** Size in dots, and pixels to a dot. */ W: number; H: number; K: number;
}
interface Moves {
  canvas: HTMLCanvasElement;
  /** Moves into `host`, which it fills, and says whether anything about its size has changed since it was last asked. */
  into(host: HTMLElement): boolean;
  /** Starts a picture and ends it. A computer that cannot keep up gets fewer pixels, not fewer pictures. */
  draw(paint: () => void, dt: number): void;
  /** Goes through a picture for nobody to see, until it is `end`: false as long as not everything in it has been worked out. */
  practise(paint: () => void, end: number): boolean;
  /** Gives the memory back while nothing of it can be seen. */
  rest(host: HTMLElement): void;
}
export type Projector = Stage & Moves;
/** A canvas without a film, and without a ground: the page shows through between the things on it. */
export type ToyTable = Table & Moves;
/** The largest picture, in pixels. Beyond that nobody sees a difference, but every graphics card does. */
const MOST = 3.6e6;
/** Where there is no graphics card the processor paints every pixel, so it gets fewer of them. */
const FEW = 8e5;
let made: Projector | null = null, table: ToyTable | null = null;

export const projector = () => made ||= Object.assign(create(false), {} as Pick<Stage, 'film' | 'air'>, films());
/** The one that About and Skills share: they are on screen together, and what is on it goes from one to the other. */
export const toyTable = () => table ||= create(true);

/** What Skills puts on that table, once it is there; About draws the picture. */
export const guests: { draw: ((w: Space, t: number) => void) | null } = { draw: null };

let reel: Paper;
const films = () => ({ film: createFilm(reel), air: createAir(reel) });
function create(bare: boolean): ToyTable {
  let canvas = document.createElement('canvas'), ink: Paper | null = null;
  try { ink = Ink.on(canvas); } catch (error) { console.warn(error); }
  // A canvas that was asked for one kind of drawing cannot do the other any more.
  if (!ink) { canvas = document.createElement('canvas'); ink = flat(canvas, bare); }
  canvas.className = 'live-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const paper = ink; if (!bare) reel = paper; const small = matchMedia('(max-width: 700px), (max-height: 520px)');
  let best = paper.slow ? 1 : 9, mark = '', asleep = false, count = 0, slow = 0;
  const p: ToyTable = {
    canvas, paper, W: 0, H: 0, K: 1,
    into(host) {
      if (canvas.parentElement !== host) host.prepend(canvas);
      const W = host.clientWidth, H = host.clientHeight, K = Math.min(devicePixelRatio || 1, small.matches ? 1.75 : 2, best, Math.sqrt((paper.slow ? FEW : MOST) / Math.max(1, W * H))), key = `${W} ${H} ${K}`;
      if (key === mark && !asleep) return false;
      const same = key === mark; mark = key; asleep = false; p.W = W; p.H = H; p.K = K;
      paper.size(W * K, H * K, K >= 1.5 || W * H * K * K > 2.2e6 || paper.slow ? 4 : 8); return !same;
    },
    draw(paint, dt) {
      paper.begin(bare); paper.setTransform(p.K, 0, 0, p.K, 0, 0); paint(); paper.end();
      if (dt <= 0 || document.documentElement.classList.contains('is-loading')) { count = slow = 0; return; }
      count++; if (dt > .026) slow++;
      if (count === 90) { if (slow > 34 && p.K > 1) best = Math.max(1, p.K * .8); count = slow = 0; }
    },
    practise(paint, end) { return paper.practise(() => { paper.setTransform(p.K, 0, 0, p.K, 0, 0); paint(); }, end); },
    rest(host) { if (asleep || canvas.parentElement !== host) return; asleep = true; count = slow = 0; paper.size(1, 1); }
  };
  return p;
}

/** For whoever wants nothing to move: `paint` is called once when `host` comes on screen, and again when its size changes. */
export function whenSeen(host: HTMLElement, paint: () => void) {
  let seen = false; const run = () => { if (seen) paint(); };
  const eye = new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting; run(); }), size = new ResizeObserver(run);
  eye.observe(host); size.observe(host); return () => { eye.disconnect(); size.disconnect(); };
}
