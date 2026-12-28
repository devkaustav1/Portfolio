import type { Projector } from '../stage/projector';

/** Pictures that between them use everything: of the way down through the landing, and of the film. */
const DIVE = [.02, .15, .32, .7], PICTURES = [20, 60, 90, 128, 158, 176, 214, 240, 262, 290];
let ready = () => {}, half = false;
/** Settles once the first fall has been drawn through. */
export const warmed = new Promise<void>((resolve) => { ready = resolve; });

/**
 * The first time a shape is drawn it has to be worked out, which would make the first fall stutter. So behind the loader
 * one picture after another is drawn and painted over before anybody sees it.
 */
export function warmUp(stage: Projector, landing: (p: number) => void) {
  if (!PICTURES.length) return;
  const p = DIVE.shift(); if (p !== undefined) { stage.draw(() => landing(p), 0); return; }
  // First what is behind him, then he himself: a picture at once would be a long time without an answer.
  const frame = PICTURES[0], back = half = !half; if (!half) PICTURES.shift();
  stage.draw(() => { const { film, view } = stage.film, s = stage.W * stage.K / 1280; view([s, 0, 0, s, 0, 0]); film.at(frame); if (back) film.behind(); else { film.props(); film.figure(); film.front(); } }, 0);
  if (!PICTURES.length) ready();
}
