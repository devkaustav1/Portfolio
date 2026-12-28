import type { Projector } from '../stage/projector';

/** Pictures of the film that between them use everything in it, and how many milliseconds of practising fit between two pictures of the loader. */
const PICTURES = [0, 20, 60, 90, 128, 158, 176, 214, 240, 262, 290], BIT = 6;
type Step = (stage: Projector) => () => void;
const film = (frame: number, part: 'behind' | 'props' | 'figure' | 'front'): Step => (stage) => () => { const { film, view } = stage.film, s = stage.W * stage.K / 1280; view([s, 0, 0, s, 0, 0]); film.at(frame, frame === 0); film[part](); };
const steps = PICTURES.flatMap((frame) => (['figure', 'behind', 'props', 'front'] as const).map((part) => film(frame, part)));
let painted = 0, ready = () => {};
/** Settles once the first fall has been gone through. */
export const warmed = new Promise<void>((resolve) => { ready = resolve; });

/**
 * The first time a shape is drawn it has to be worked out, which would make the first fall stutter. So behind the loader
 * it goes through the film bit by bit, without painting anything. Then a few pictures are painted, and painted over before
 * anybody sees them, so that the graphics card knows what it will be asked for: one of the film, one of the way down, and
 * the landing in four parts. Those wait until the typeface of the sheet is there (`read`).
 */
export function warmUp(stage: Projector, landing: (p: number, part?: number) => void, read: boolean) {
  const end = performance.now() + BIT;
  while (steps.length) { if (!stage.practise(steps[0](stage), end)) return; steps.shift(); }
  if (!read || painted > 5) return;
  const n = painted++;
  // Without a graphics card there is nobody to teach, and every picture costs the processor dearly.
  if (stage.paper.slow) { if (n > 1) stage.practise(() => landing(0, n - 2), end); }
  else stage.draw(() => { if (n === 0) for (const part of ['behind', 'props', 'figure', 'front'] as const) film(158, part)(stage)(); else if (n === 1) landing(.32); else landing(0, n - 2); }, 0);
  if (painted > 5) ready();
}
