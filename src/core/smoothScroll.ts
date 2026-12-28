import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { letGo, startStops } from './stops';
import { SECTION_AT, SERVICES_ARRIVE, scrollUnit, stageHeight } from '../config/motion';

let lenis: Lenis | null = null;

/** Turns wheel notches into a continuous glide. Touch keeps the phone's own scrolling. */
export function startSmoothScroll() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const stops = startStops(() => lenis);
  const instance = lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.8, anchors: true, virtualScroll: stops.turn });
  const raf = (seconds: number) => { stops.rest(); instance.raf(seconds * 1000); };
  const menu = (event: Event) => { if ((event as CustomEvent<boolean>).detail) instance.stop(); else instance.start(); };
  instance.on('scroll', ScrollTrigger.update);
  // First in the frame, so everything drawn after it uses this frame's position.
  gsap.ticker.add(raf, false, true);
  window.addEventListener('portfolio-menu', menu);
  return () => {
    window.removeEventListener('portfolio-menu', menu);
    gsap.ticker.remove(raf); stops.stop();
    instance.destroy();
    if (lenis === instance) lenis = null;
  };
}

/** Moves the page in one step. Lenis must measure first, or it stops at the length it last knew. */
export function cutTo(y: number) {
  if (!lenis) { window.scrollTo({ top: y }); return; }
  letGo(120); lenis.resize();
  lenis.scrollTo(y, { immediate: true, force: true });
}

export type SectionId = 'top' | 'about' | 'skills' | 'work' | 'services' | 'contact';

/** Scroll position where a section has arrived. */
export function sectionTop(id: SectionId) {
  const node = document.getElementById(id);
  const topOf = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  if (id === 'top' || !node) return 0;
  // #contact sits right after the last screen with a scroll margin of one screen, so this is where that has come to rest.
  if (id === 'contact') return Math.round(topOf(node) - (parseFloat(getComputedStyle(node).scrollMarginTop) || 0));
  const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The section stays on screen while the page scrolls. Its track is where it really is.
  if (id === 'services') return topOf(node.parentElement!) + (moving ? stageHeight() * SERVICES_ARRIVE : 0);
  const track = document.querySelector('.hero-scroll-track');
  return moving && track ? topOf(track) + scrollUnit() * SECTION_AT[id] : topOf(node);
}

/** Cuts straight to a section in its arrived state, without playing what lies between. */
export function jumpTo(id: SectionId) {
  cutTo(sectionTop(id)); jumpEnd();
}
function jumpEnd() {
  ScrollTrigger.update();
  // Skip the scrub delay, or every scene on the way would flash past.
  ScrollTrigger.getAll().forEach((trigger) => {
    const tween = trigger.getTween() as unknown;
    // Triggers without a delay hold a plain flag here.
    if (tween instanceof gsap.core.Animation) tween.progress(1);
  });
}

/** Where the page was when it was left, for one that is reloaded or come back to: the section, and the place in stage heights. */
const LEFT = 'otg-left', came = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
const left = ((): { section: SectionId; place: number } | null => { if (came !== 'reload' && came !== 'back_forward') return null; try { const said = JSON.parse(sessionStorage.getItem(LEFT) || 'null'); return said && typeof said.place === 'number' ? said : null; } catch { return null; } })();
// The page finds its place by itself, behind the loader. The browser would do it too early, and to somewhere else.
history.scrollRestoration = 'manual';
const ORDER: SectionId[] = ['about', 'skills', 'work', 'services', 'contact'];
/** The section on screen. */
const sectionHere = () => { const y = window.scrollY + 8; return ORDER.reduce<SectionId>((found, id) => sectionTop(id) <= y ? id : found, 'top'); };
/** The section that this visit starts with. */
export const firstSection = (): SectionId => { const hash = window.location.hash.slice(1) as SectionId; return left ? left.section : ORDER.includes(hash) ? hash : 'top'; };
let arrived = false;
/** Measures all of the page anew, unless that comes anyway: until its place is found, that is, toFirst does it. */
export const remeasure = () => { if (arrived) ScrollTrigger.refresh(); };
/** Goes to where this visit starts. To be called while nothing of the page can be seen; from then on its place is remembered. */
export function toFirst() {
  arrived = true; const id = firstSection(); ScrollTrigger.refresh(); jumpTo(id);
  if (left && id !== 'top') { cutTo(left.place * stageHeight()); jumpEnd(); }
}

/**
 * Keeps the reader's place. Scenes are measured in screen heights, so the place is too:
 * turning a phone lands on the same moment, and so does a reload. The browser alone gets
 * both wrong, because it restores the position before the page has its length.
 */
export function keepPlace() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let stage = stageHeight(), place = window.scrollY / stage, timer = 0;
  const arrive = remeasure;
  const scroll = () => { if (stageHeight() === stage) place = window.scrollY / stage; };
  const resize = () => {
    if (stageHeight() === stage) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      stage = stageHeight();
      ScrollTrigger.refresh();
      if (!reduce.matches) cutTo(place * stage);
    }, 260);
  };
  // Whoever leaves while the loader is still on has not been anywhere yet.
  const leave = () => { if (arrived) try { sessionStorage.setItem(LEFT, JSON.stringify({ section: sectionHere(), place })); } catch {} };
  if (document.readyState === 'complete') arrive(); else window.addEventListener('load', arrive, { once: true });
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pagehide', leave);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('load', arrive); window.removeEventListener('scroll', scroll);
    window.removeEventListener('resize', resize); window.removeEventListener('pagehide', leave);
  };
}

/** Every scripted scroll goes through here, so it never fights the wheel glide. */
export function glideTo(target: number | HTMLElement, duration = 1.2) {
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  if (!lenis) { window.scrollTo({ top: y }); return; }
  letGo(duration * 1000 + 150);
  lenis.scrollTo(y, { duration, force: true, easing: (t) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 });
}
