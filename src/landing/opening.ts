import { gsap } from 'gsap';
import { SCROLL_CONFIG, SHEET, filmFrame, scrollUnit } from '../config/motion';
import { chord, play, whisper } from '../core/effects';
import { FIRST_FALL, createFallSound } from '../core/fallSound';
import { firstSection } from '../core/smoothScroll';
import { projector, whenSeen } from '../stage/projector';
import { createFall } from './fall';
import { createSheet } from './sheet';
import { warmUp } from './warm';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Fast at first, a little too far, and back: how he comes to rest on the air. */
const caught = (v: number) => { const u = clamp(v) - 1; return 1 + 2.1 * u ** 3 + 1.1 * u ** 2; };
const NOTES = [0, 2, 4, 5, 7, 9];
/** Seconds after the landing is let in until he falls into it, how long that takes, and how long he takes to come back up out of the dark. */
export const COMES = .34; const FALLS = .95, RISES = 1.15;

/** The landing and the first fall, one after the other on one canvas in `host`. `cue` is a real button that lies on the arrow. */
export function createOpening(host: HTMLElement, cue: HTMLElement, topbar: HTMLElement) {
  const stage = projector(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sheet = createSheet(stage, still, {
    cell: (note) => whisper(() => play('bar', { v: NOTES[note % NOTES.length], gain: .5, gap: 70 })),
    wave: () => { play('drop', { gain: .8, gap: 90 }); chord('bar', 2, 3, { gain: .34, wait: .05, step: .06 }); }
  });
  const fall = createFall(stage), fallSound = createFallSound(FIRST_FALL), { inkDistanceVh: ink } = SCROLL_CONFIG, end = SHEET.full + .04;
  // The loader lies over it at first, and has it wait before it says so.
  let place = -1, clock = 0, t = 0, born = 99, rewind = 0, waiting = !still && document.documentElement.classList.contains('is-loading') && firstSection() === 'top', paused = false, faded = '', shown = true, landed = true, ready = false, fresh = 0, size = '';

  /** Over the landing: not on a button, not behind the menu, and not once he is falling. */
  const free = (event: PointerEvent | MouseEvent) => !paused && !waiting && place >= 0 && place < ink * .06 && !(event.target as Element | null)?.closest?.('a, button, .global-menu, .page-transition');
  const pointer = (event: PointerEvent) => { if (event.pointerType === 'touch') return; if (free(event)) sheet.point(event.clientX, event.clientY); else sheet.leave(); };
  const click = (event: MouseEvent) => { if (event.detail && free(event)) sheet.hit(event.clientX, event.clientY); };
  const away = () => sheet.leave(), menu = (event: Event) => { paused = (event as CustomEvent<boolean>).detail; };
  const down = () => sheet.press(true), up = () => sheet.press(false);
  /** The loader hands over: it hides the landing, lets it in (`land` where its sheet can be seen already), or lets go of it out of the dark. */
  const step = (event: Event) => {
    const what = (event as CustomEvent<'set' | 'play' | 'land' | 'flood'>).detail; if (still) return; ready = what === 'land';
    waiting = what === 'set'; rewind = what === 'flood' ? 1 : 0; born = what === 'flood' ? 99 : 0; landed = what === 'flood'; place = 0; document.documentElement.classList.toggle('is-landing', waiting);
  };

  /** Lays everything out anew when the canvas has another size than it had here last. The city at the end uses the same one. */
  const layout = (again = false) => {
    const now = `${stage.W} ${stage.H} ${stage.K}`; if (now === size && !again) return; size = now; sheet.layout();
    const { x, y, size: wide } = sheet.cue(); cue.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${wide.toFixed(1)}px;height:${(wide * .8).toFixed(1)}px`;
  };
  const picture = () => { stage.into(host); layout(); stage.draw(() => sheet.draw({ t: 2, dt: 0, p: 0, born: 99, clock: 0, above: 0 }), 0); };
  const end0 = still ? whenSeen(host, picture) : null;
  const bar = (opacity: number) => { const seen = opacity.toFixed(3); if (seen !== faded) { faded = seen; topbar.style.opacity = seen; topbar.inert = opacity < .1; } };
  function tick(_: number, delta: number) {
    if (paused || document.hidden) return;
    const at = scrollY / scrollUnit(); if (at > end) { if (place >= 0) { place = -1; fallSound(-1); fall.leave(); } bar(0); stage.rest(host); return; }
    const dt = Math.min(50, delta) / 1000; stage.into(host); layout();

    // The picture follows the scroll closely, and exactly where the page of the next section is laid on it. After a jump it is simply there.
    const near = clamp((at - end + .4) / .25), jumped = place < 0 || Math.abs(at - place) > .7;
    place = jumped ? at : place + (at - place) * (1 - Math.exp(-dt * (26 + near * 90)));
    t += dt; clock += dt * 24; if (!waiting) born += dt; if (rewind) rewind = Math.max(0, rewind - dt / RISES);
    const p = place / ink, frame = filmFrame(place - ink);
    // Behind the loader nobody sees it, so after the warm-up nothing is drawn there and the loader has the computer to itself.
    if (waiting) { if (fresh) { fresh--; stage.draw(() => sheet.rehearse(0, fresh), 0); } else warmUp(stage, sheet.rehearse); bar(1); fallSound(-1); return; }
    stage.draw(() => {
      if (p >= 1) { fall.draw(frame, clock, t, dt, sheet.camera()); return; }
      // Out of the dark again: he drops into the middle of it, and the way down runs backwards.
      const back = rewind ? 1 - (1 - rewind) ** 2 * (3 - 2 * (1 - rewind)) : 0, above = rewind ? 1 - caught((1 - rewind) * RISES / .5) : 1 - caught((born - COMES) / FALLS);
      sheet.draw({ t, dt, p: Math.max(p, back), born: waiting ? 0 : born, clock, above: waiting ? 1 : above, ready });
    }, dt);
    if (!landed && born > COMES) { landed = true; play('plunge', { pan: 0, gain: .7 }); play('flutter', { pan: 0, gain: .7, wait: .5 }); chord('bar', 0, 5, { gain: .4, wait: .62, step: .07 }); }
    fallSound(p > 1 ? frame : -1);

    bar(1 - clamp((p - .015) / .09));
    const offer = p < .03 && !waiting && !rewind; if (offer !== shown) { shown = offer; cue.classList.toggle('is-gone', !offer); }
  }

  addEventListener('landing', step); addEventListener('portfolio-menu', menu); addEventListener('pointermove', pointer, { passive: true }); addEventListener('click', click); addEventListener('blur', away); document.documentElement.addEventListener('pointerleave', away);
  cue.addEventListener('pointerenter', down); cue.addEventListener('pointerleave', up); cue.addEventListener('focus', down); cue.addEventListener('blur', up);
  // The numbers in the sheet are set in the site's own typeface as soon as that is there.
  let alive = true; void document.fonts.load("500 15px 'Space Grotesk'").then(() => { if (!alive) return; sheet.write(); fresh = 4; if (still) picture(); }, () => {});
  if (!still) gsap.ticker.add(tick);
  return () => {
    alive = false; end0?.(); gsap.ticker.remove(tick); fallSound(-1); stage.rest(host); document.documentElement.classList.remove('is-landing');
    removeEventListener('landing', step); removeEventListener('portfolio-menu', menu); removeEventListener('pointermove', pointer); removeEventListener('click', click); removeEventListener('blur', away); document.documentElement.removeEventListener('pointerleave', away);
    cue.removeEventListener('pointerenter', down); cue.removeEventListener('pointerleave', up); cue.removeEventListener('focus', down); cue.removeEventListener('blur', up);
  };
}
