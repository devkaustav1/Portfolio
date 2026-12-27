import { gsap } from 'gsap';
import { stageHeight } from '../config/motion';
import { chord, play, whisper } from '../core/effects';
import type { Beat, Trick } from './antics';
import { SECOND_FALL, createFallSound } from '../core/fallSound';
import { afloat, loose, loosely, settleTowards, within, type Air } from '../film/air';
import { boxOf, secondCamera, sheetScale, span, viewOf, type Camera } from '../film/cameras';
import { projector, whenSeen } from '../stage/projector';
import { FIRST, LAST, OPENS, TOUCHDOWN, createCity } from './city';

/** Going back up, he takes off again at this frame. A touch below where he lands, so that he never trembles between the two. */
const LEAVES = 176;
/** Frames a second for what plays by itself. */
const PACE = 25;
const NOTES = [0, 2, 4, 5, 7, 9];
/** What his tricks and his bad luck sound like. No voice: he has said enough on the way down. */
const TRICKS: Record<Beat, () => void> = {
  wave: () => { play('wave', { gap: 150 }); }, leap: () => { play('flap'); }, spin: () => { play('twirl', { gap: 200 }); }, throw: () => { play('throw', { gain: .8, gap: 100 }); }, catch: () => { play('grab', { gap: 100 }); play('bar', { v: 4, gain: .5 }); },
  land: () => { play('thud', { gain: .9, gap: 80 }); chord('bar', 0, 2, { gain: .3, wait: .02, step: .05 }); }, slam: () => { play('thud', { rate: .8, gap: 0 }); play('squash', { gap: 0 }); play('slam', { gain: .6, gap: 0 }); },
  fall: () => { play('plunge', { gap: 0 }); }, crush: () => { play('squash', { rate: .8, gap: 0 }); play('thud', { rate: .66, gap: 0 }); play('splat', { gain: .7, wait: .03, gap: 0 }); }, hop: () => { play('bounce', { gap: 0 }); },
  hit: () => { play('bonk', { gap: 0 }); play('block', { rate: .7, gap: 0 }); }, pop: () => { play('boing', { gap: 0 }); play('sticker', { gap: 0 }); }, whirl: () => { play('twirl', { rate: 1.15, gap: 0 }); }, stars: () => { chord('bell', 5, 4, { gain: .5, step: .16 }); }, up: () => { play('flap', { gain: .8 }); }
};
const PARTS = ['behind', 'props', 'figure', 'front'] as const;
/** Pictures of the second fall that between them use everything in it. Those of the film are drawn in four parts. */
const PICTURES = [11, 24, 38, 50, 60, 72, 84, 94, 104, 114, 126, 138, 150, 172, 186, 200, 214, 230].flatMap((frame): [number, (typeof PARTS)[number] | null][] => frame < OPENS ? PARTS.map((part) => [frame, part]) : [[frame, null]]);
const CITY = PICTURES.findIndex(([, part]) => !part);
/** Milliseconds after which the page counts as standing still, and how long Services has for itself when it comes. */
const STILL = 200, SETTLES = 600;

export interface Parts { /** Where it is drawn. */ view: HTMLElement; /** The page of Services. */ page: HTMLElement | null; footer: HTMLElement; /** Stands behind the section, for links to the end of it. */ anchor: HTMLElement }

/**
 * The second fall and the end of the page, on the same canvas as the first. The page of Services becomes a sheet in a folder, he
 * falls out of that, and lands in a city whose edge is the footer. `asked` is the frame that the scrolling is on; from the
 * moment he touches the ground, everything plays by itself.
 */
export function createEnding({ view, page, footer, anchor }: Parts, asked: () => number, still: boolean) {
  const stage = projector(), { film: pen, air } = stage, { film } = pen, sound = createFallSound(SECOND_FALL), small = matchMedia('(max-width: 700px), (max-height: 520px)');
  const city = createCity(stage, still, {
    hop: (note) => whisper(() => play('bar', { v: NOTES[note % NOTES.length], gain: .5, gap: 70 })),
    letter: (note) => whisper(() => play('bar', { v: NOTES[note % NOTES.length], gain: .42, gap: 70 })),
    jump: () => { play('flap', { gain: .9 }); play('bar', { v: 5, gain: .5, wait: .04 }); },
    trick: (beat) => TRICKS[beat](),
    lands: () => { play('lands', { gain: .9 }); chord('bar', 0, 3, { gain: .3, wait: .03, step: .05 }); }
  });
  let frame = -1, scrolled = FIRST, arrived = false, late = 0, rest = 0, t = 0, size = '', stale = true, screen = stageHeight(), hold = 0, paused = false, skip = false, warm = 0, waits = 0, stirred = 0, since = 0, half = false, flow = 0;
  const says = document.createElement('b'), keys = footer.querySelector<HTMLElement>('.closing-play'); says.className = 'closing-says'; says.setAttribute('aria-hidden', 'true'); view.append(says); let shown = '', ready = false, dazed = false;
  const buttons = [...keys?.querySelectorAll('button') ?? []], spots = buttons.map(() => ''); if (keys && !still) city.play();
  const mouse = { x: -1, y: -1, /** Over one of his buttons: the view stays as it is, and nothing else is pointed at. */ key: false, lean: 0, tilt: 0 }, live = () => !paused && frame >= TOUCHDOWN;

  const layout = () => {
    const now = `${stage.W} ${stage.H} ${stage.K}`; if (now === size && !stale) return; size = now; stale = false;
    screen = stageHeight(); city.layout(footer.offsetTop, still ? stage.H : screen); anchor.style.scrollMarginTop = `${view.clientHeight}px`;
  };
  const watch = new ResizeObserver(() => { stale = true; anchor.style.scrollMarginTop = `${view.clientHeight}px`; }); watch.observe(footer); watch.observe(view);
  if (still) {
    const end = whenSeen(view, () => { stage.into(view); stale = true; layout(); city.land(true); stage.draw(() => city.draw({ t: 2, dt: 0, frame: LAST, px: -1, py: -1, lean: 0, tilt: 0, free: 0 }), 0); });
    return { jump() {}, destroy() { end(); watch.disconnect(); } };
  }

  /** The page lies on the sheet in the folder, and goes wherever that goes. */
  const glue = (camera: Camera | null) => {
    if (!page) return; const gone = frame >= 18; page.inert = !!camera; page.style.visibility = camera && gone ? 'hidden' : '';
    if (!camera) { page.style.transform = page.style.opacity = page.style.willChange = ''; return; }
    if (gone) return; const [x, y, angle, wide] = film.page(), big = camera.s * wide / (sheetScale(stage.W, screen) * 1297.84);
    page.style.willChange = 'transform, opacity'; page.style.opacity = String(1 - span(frame, 12, 18));
    page.style.transform = `translate(${((x - camera.x) * camera.s).toFixed(2)}px, ${((y - camera.y) * camera.s).toFixed(2)}px) rotate(${(angle + .69 * (1 - span(frame, FIRST, 13))).toFixed(3)}deg) scale(${big.toFixed(5)})`;
  };
  /** Frames 9 to 142: the folder, the office, the stairs and the portal. */
  const falls = (camera: Camera, free: number) => {
    const { W, K } = stage, H = screen, at = viewOf(camera, W, H, K), box = boxOf(camera, W, H), eye = film.eye(), him = film.track(), kind: Air = frame < 64 ? 'burst' : frame < 108 ? 'stairs' : 'portal';
    pen.view(at); film.drift(flow); film.behind(() => air(at, box, kind, t, free, eye, 'under')); air(at, box, kind, t, free, eye, 'papers');
    pen.sway(loose(free, t)); pen.view(within(at, box, film.prop())); film.props(); pen.sway(null);
    pen.view(afloat(at, him, free, t)); film.figure(); air(at, box, kind, t, free, eye, 'near');
    pen.sway(loosely(free, t)); pen.view(at); film.front(); pen.sway(null);
  };
  /** Whatever is drawn for the first time has to be worked out first. So all of it is drawn once under the page, a bit at a time, while somebody reads that. */
  const prepare = () => {
    const now = performance.now(); since ||= now; if (waits-- > 0 || now - since < SETTLES) return;
    waits = now - stirred < STILL ? 9 : 2; stage.into(view); layout(); if (warm === PICTURES.length) return;
    const [i, part] = PICTURES[warm], bare = warm === CITY && !half; if (bare) half = true; else warm++;
    stage.draw(() => { film.at(312 + i); if (part) { const s = stage.W * stage.K / 1280; pen.view([s, 0, 0, s, 0, 0]); film[part](); } else city.rehearse(i, bare); }, 0);
  };
  const stir = () => { stirred = performance.now(); };

  function tick(_: number, delta: number) {
    if (paused || document.hidden) return; const dt = Math.min(50, delta) / 1000, to = asked(), held = arrived && performance.now() < hold, leapt = !held && (frame < 0 || Math.abs(to - scrolled) > 60); scrolled = to;
    if (to >= TOUCHDOWN - .5) arrived = true; else if (to < LEAVES && !held) arrived = false;
    const before = frame;
    if (leapt) { late = 0; frame = arrived ? LAST : to; }
    else if (arrived) { frame = Math.min(LAST, frame + dt * PACE); late = frame - to; }
    else { late = Math.abs(late) < .05 ? 0 : late * Math.exp(-dt * 7); frame = to + late; }

    if (frame <= FIRST + .02) {
      if (view.style.visibility !== 'hidden') { view.style.visibility = footer.style.visibility = 'hidden'; footer.inert = true; glue(null); city.lift(); rest = 0; }
      // In Services everything gets ready for the fall. Anywhere else the canvas needs no room.
      if (near) prepare(); else { since = 0; stage.rest(view); }
      return;
    }
    if (view.style.visibility !== 'visible') { view.style.visibility = 'visible'; warm = PICTURES.length; }
    if (Math.abs(frame - before) > .01) sound(frame);
    if (frame >= TOUCHDOWN && !city.down) { city.land(leapt); if (!leapt) chord('bar', 0, 6, { gain: .4, wait: .1, step: .07 }); } else if (frame < TOUCHDOWN && city.down) city.lift();

    stage.into(view); layout(); t += dt;
    // On a phone nothing much moves any more by then: every other picture is enough.
    if (small.matches && city.quiet && frame >= LAST && (skip = !skip)) return;
    rest = settleTowards(rest, leapt || dt <= 0 ? 0 : Math.abs(frame - before) / dt, 14, dt);
    const free = rest * span(frame, 21, 25) * (1 - span(frame, 166, 176)), opened = frame >= OPENS; flow += dt * free * .22;
    let down = 0;
    stage.draw(() => {
      if (!opened) { film.at(312 + frame); const camera = secondCamera(frame, stage.W, screen, film); glue(camera); falls(camera, free); return; }
      const over = mouse.x >= 0 && !small.matches, box = over ? view.getBoundingClientRect() : null, ease = 1 - Math.exp(-dt * 6);
      mouse.lean += ((over ? mouse.x / stage.W * 2 - 1 : 0) - mouse.lean) * ease; mouse.tilt += ((over ? mouse.y / innerHeight * 2 - 1 : 0) - mouse.tilt) * ease;
      down = city.draw({ t, dt, frame, px: box && !mouse.key ? mouse.x : -1, py: box ? mouse.y - box.top : -1, lean: mouse.lean, tilt: mouse.tilt, free });
    }, dt);
    const words = city.antics.words; if (words !== shown) { shown = words; if (words) says.textContent = words; says.classList.toggle('is-said', !!words); }
    if (words) { const [x, y] = city.head, half = says.offsetWidth / 2 + 10; says.style.translate = `${Math.max(half, Math.min(stage.W - half, x)).toFixed(1)}px ${Math.max(110, y - 10).toFixed(1)}px`; }
    const can = frame >= LAST; if (keys && can !== ready) { ready = can; keys.classList.toggle('is-ready', can); keys.inert = !can; } if (keys && city.antics.out !== dazed) { dazed = city.antics.out; keys.classList.toggle('is-out', dazed); }
    // The real buttons lie exactly over the blocks that are drawn.
    if (ready) { const edge = footer.offsetTop + down; buttons.forEach((button, i) => { const [x, y] = city.keys[i].at, spot = `${x.toFixed(1)}px ${(y - edge).toFixed(1)}px`; if (spot !== spots[i]) button.style.translate = spots[i] = spot; }); }
    if (page && opened && page.style.visibility !== 'hidden') { page.inert = true; page.style.visibility = 'hidden'; }
    footer.style.visibility = opened ? 'visible' : 'hidden'; if (opened) footer.style.transform = down > .1 ? `translateY(${down.toFixed(1)}px)` : ''; footer.inert = frame < LEAVES;
  }

  /** On a screen that has just been turned or resized, it takes a moment until the page is where it was. He stays where he is meanwhile. */
  const turned = () => { if (stageHeight() !== screen || innerWidth !== stage.W) { hold = performance.now() + 1100; stale = true; } };
  const own = (event: MouseEvent) => !(event.target as Element | null)?.closest?.('a, button, .closing, .global-menu, .page-transition');
  const point = (event: PointerEvent) => { if (event.pointerType === 'touch') return; const key = !!(event.target as Element | null)?.closest?.('.closing-play'), inside = live() && (key || own(event)); mouse.key = key; mouse.x = inside ? event.clientX : -1; mouse.y = event.clientY; };
  const click = (event: MouseEvent) => { if (event.detail && live() && own(event)) city.click(event.clientX, event.clientY - view.getBoundingClientRect().top); };
  const away = () => { mouse.x = -1; }, menu = (event: Event) => { paused = (event as CustomEvent<boolean>).detail; if (paused) away(); };
  /** The blocks answer to their buttons, whether those are reached with the mouse, a finger or the keyboard. */
  const which = (target: EventTarget | null) => buttons.findIndex((button) => button.contains(target as Node | null)); let over = -1, down = -1;
  const feel = (event: Event) => {
    const i = which(event.target), { type } = event, press = event as KeyboardEvent;
    if (type === 'pointerover' || type === 'focusin') over = i; else if (type === 'pointerout' || type === 'focusout') { over = which((event as PointerEvent).relatedTarget); down = -1; }
    else if (type === 'pointerdown' || (type === 'keydown' && (press.key === ' ' || press.key === 'Enter'))) down = i; else if (type !== 'keydown') down = -1; city.touch(over, down);
  };
  const FELT = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointercancel', 'focusin', 'focusout', 'keydown', 'keyup']; FELT.forEach((name) => keys?.addEventListener(name, feel));
  let near = false; const eye = new IntersectionObserver((entries) => { near = entries[entries.length - 1].isIntersecting; }); eye.observe(view);
  addEventListener('resize', turned, { passive: true }); addEventListener('scroll', stir, { passive: true }); addEventListener('pointermove', point, { passive: true }); addEventListener('click', click); addEventListener('portfolio-menu', menu); addEventListener('blur', away); document.documentElement.addEventListener('pointerleave', away);
  gsap.ticker.add(tick);
  return {
    /** He jumps for joy, for instance because somebody has taken his address along. */
    jump: () => city.jump(),
    /** Somebody has pressed one of his buttons. */
    ask: (trick: Trick) => city.ask(trick),
    destroy() {
      gsap.ticker.remove(tick); FELT.forEach((name) => keys?.removeEventListener(name, feel)); says.remove(); watch.disconnect(); eye.disconnect(); stage.rest(view); frame = FIRST; glue(null);
      removeEventListener('resize', turned); removeEventListener('scroll', stir); removeEventListener('pointermove', point); removeEventListener('click', click); removeEventListener('portfolio-menu', menu); removeEventListener('blur', away); document.documentElement.removeEventListener('pointerleave', away);
    }
  };
}
export type Ending = ReturnType<typeof createEnding>;
