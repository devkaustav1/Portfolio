import { chord, fetchSounds, play, soundFrom, whisper } from './effects';
import { soundManager } from './SoundManager';

/** Which place an element has among its likes. */
const nth = (el: Element, likes: string) => Array.from(document.querySelectorAll(likes)).indexOf(el);
interface Control {
  at: string;
  /** The mouse or the keyboard comes to it. */ over?: (el: Element) => void;
  /** It is used. */ act?: (el: Element) => void;
  /** It does not click under the finger: it is a thing, or has a sound of its own for that. */ soft?: boolean;
}
/** Every control of the site and what it sounds like: what it is made of when the mouse comes, what it does when it is used. The first line that fits counts. */
const CONTROLS: Control[] = [
  // Landing
  { at: '.liquid-cta-btn', soft: true, over: () => play('drop'), act: () => play('splash') },
  { at: '.landing-cue', over: () => play('block', { v: 2, gain: 0.7 }), act: () => play('dive', { pan: 0 }) },
  { at: '.sound-toggle', soft: true, over: () => { fetchSounds(); play('touch', { v: 2 }); } },
  { at: '.wordmark, .lost-logo', over: () => play('bell', { v: 4, gain: 0.55, gap: 200 }), act: () => play('top') },
  // Menu, ruler and footer
  { at: '.global-menu-trigger', over: () => { play('touch'); play('flap', { gain: 0.5 }); } },
  { at: '.global-menu-item', over: (el) => { play('touch'); play('bar', { v: nth(el, '.global-menu-item') + 1, gain: 0.35 }); }, act: () => play('go') },
  { at: '.rail-stop', over: () => play('stop', { gain: 0.6 }), act: () => play('go') },
  { at: '.closing-top', over: () => play('brush'), act: () => play('top') },
  { at: '.closing-play button', over: (el) => { play('touch', { v: 1 }); play('bar', { v: nth(el, '.closing-play button') * 2 + 2, gain: 0.4 }); } },
  { at: '.closing-toy', over: (el) => { play('touch', { v: 1 }); play('bar', { v: nth(el, '.closing-toy') * 2 + 1, gain: 0.4 }); } },
  { at: '.closing-address', over: () => play('flap', { gain: 1.4 }), act: () => play('envelope') },
  // Work
  { at: '.work-open', over: () => { play('touch'); } },
  { at: '.work-art-button', soft: true, over: () => play('sheet', { gain: 0.7, gap: 250 }) },
  // Choosing a project already has its sound (effects.step), with the mouse as with the wheel.
  { at: '.work-project', over: () => {} },
  { at: '.project-close', over: () => play('touch', { v: 0 }) },
  { at: '.project-next', over: () => play('touch', { v: 1 }) },
  { at: '.case-index button', over: (el) => play('string', { v: nth(el, '.case-index button') * 2 + 1, gain: 0.45 }) },
  { at: '.case-zoom', soft: true },
  { at: '.case-play', soft: true, over: () => play('touch', { v: 0 }) },
  { at: '.case-tile button', soft: true, over: () => play('brush') },
  // What I can offer
  { at: '.services-demo', soft: true, over: () => play('place', { gain: 0.45 }) },
  { at: '.services-message', soft: true, over: () => play('theirs', { gain: 0.35, rate: 1.2 }) },
  // Anything else
  { at: 'a[target="_blank"]', over: () => play('brush'), act: () => play('away') },
  { at: 'a[href]', over: () => play('brush'), act: () => play('go') },
  { at: 'button:not(:disabled), [role="button"]', over: () => play('touch') }
];
const find = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return null;
  for (const control of CONTROLS) { const el = target.closest(control.at); if (el && !(el as HTMLButtonElement).disabled) return { control, el }; }
  return null;
};

/** Gives every control its sounds. */
export function startControls() {
  const stops: (() => void)[] = [];
  let over: Element | null = null, x = -1, y = -1;
  const listen = <T extends Event>(target: EventTarget, name: string, run: (event: T) => void) => { target.addEventListener(name, run as EventListener, { passive: true, capture: true }); stops.push(() => target.removeEventListener(name, run as EventListener, { capture: true })); };
  listen<PointerEvent>(document, 'pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    // Something that slides under a mouse at rest was not pointed at.
    const still = event.clientX === x && event.clientY === y; x = event.clientX; y = event.clientY; soundFrom(x);
    const found = find(event.target); if (found?.el === (over ?? undefined)) return; over = found?.el ?? null;
    if (found && !still && !event.buttons) whisper(() => found.control.over?.(found.el));
  });
  listen<PointerEvent>(document, 'pointermove', (event) => { if (event.pointerType === 'mouse') { x = event.clientX; y = event.clientY; soundFrom(x); } });
  listen<FocusEvent>(document, 'focusin', (event) => { const found = find(event.target); if (found && (event.target as Element).matches(':focus-visible')) { soundFrom(found.el.getBoundingClientRect().left); whisper(() => found.control.over?.(found.el)); } });
  listen<PointerEvent>(document, 'pointerdown', (event) => { soundFrom(event.clientX); if (event.pointerType !== 'mouse' || event.button !== 0) return; const found = find(event.target); if (found && !found.control.soft) play('press', { gain: found.control.act ? 0.7 : 1 }); });
  listen<PointerEvent>(document, 'pointerup', (event) => { if (event.pointerType !== 'mouse' || event.button !== 0) return; const found = find(event.target); if (found && !found.control.soft) play('release'); });
  // What it does is heard with the click itself, so a finger that only scrolls stays quiet and the keyboard counts too.
  listen<PointerEvent>(document, 'click', (event) => { const found = find(event.target); if (!found) return; if (found.control.act) found.control.act(found.el); else if (event.pointerType !== 'mouse' && !found.control.soft) play('press'); });

  // Where the browser did not let the sound begin by itself, it comes with the first click or key.
  const wake = (event: Event) => { if (navigator.userActivation?.isActive === false) return; asleep(); if (!soundManager.isEnabled() && !(event.target instanceof Element && event.target.closest('.sound-toggle'))) soundManager.toggle(true, true); };
  const asleep = () => ['pointerup', 'keydown'].forEach((name) => window.removeEventListener(name, wake, true));
  if (soundManager.wanted()) { ['pointerup', 'keydown'].forEach((name) => window.addEventListener(name, wake, true)); stops.push(asleep); }
  return () => stops.forEach((stop) => stop());
}
