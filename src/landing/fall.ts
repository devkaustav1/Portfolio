import { afloat, loose, loosely, settleTowards, turned, within, type Air } from '../film/air';
import { boxOf, firstCamera, span, viewOf, type Camera } from '../film/cameras';
import type { Projector } from '../stage/projector';

/** The first fall: frames 0 to 311 of the film, from the dark under the landing to the blank sheet that Skills is written on. */
export function createFall(stage: Projector) {
  const { film: pen, air } = stage, { film } = pen; let rest = 0, before = -1, flow = 0;
  return {
    /** `clock` is where the loop of the landing is. The film takes it over, so nothing of him jumps when it begins. */
    draw(frame: number, clock: number, t: number, dt: number, start: Camera) {
      const { W, H, K } = stage; film.at(frame, false, clock);
      if (film.sheet()) { stage.paper.wash('#fffaf0'); before = frame; return; }
      const camera = firstCamera(frame, W, H, start), view = viewOf(camera, W, H, K), box = boxOf(camera, W, H), eye = film.eye(), him = film.track(), time = film.time();
      rest = settleTowards(rest, before < 0 || dt <= 0 ? 0 : Math.abs(frame - before) / dt, 30, dt); before = frame;
      // At both ends it has to be exactly what comes before and after it.
      const free = rest * span(frame, 6, 17) * (1 - span(frame, 277, 287)), kind: Air = frame < 72 || time < 1.35 ? 'city' : time < 2.3 ? 'shaft' : 'burst';
      pen.view(turned(view, eye[0], eye[1], 0, 0, 0, 1 + free * (.016 + .012 * Math.sin(.7 * t)))); flow += dt * free * .22; film.drift(flow); film.behind(() => air(view, box, kind, t, free, eye, 'under')); air(view, box, kind, t, free, eye, 'papers');
      pen.sway(loose(free, t)); pen.view(within(view, box, film.prop())); film.props(); pen.sway(null);
      pen.view(afloat(view, him, free, t)); film.figure();
      air(view, box, kind, t, free, eye, 'near');
      pen.sway(loosely(free, t)); pen.view(view); film.front(); pen.sway(null);
    },
    leave() { before = -1; rest = 0; }
  };
}
