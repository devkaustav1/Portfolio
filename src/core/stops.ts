import type Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT, SCROLL_CONFIG, SECTION_AT, SKILLS_LONG, scrollUnit, stageHeight } from '../config/motion';
import * as LOOKS from './looks';
import { skillStops } from '../skills/groups';
import { P as PROJECTS } from '../work/art.js';
import { PROJECT_COUNT, WORK_RANGE, projectScrollProgress } from '../work/scrollRanges.js';

/**
 * Soft snapping. The page has places worth stopping at: the landing, each game of About, a few moments of Skills, every project,
 * every service, the footer, and the moments of both falls that are worth seeing. Scrolling itself is never held back or cut
 * short. Only when it runs out close to such a place does the page settle there, from a little further away after a quick move.
 */

/** Services knows by itself when its scenes stand still (WhatICanOffer.tsx). In pixels from the top of the page. */
export const places: { services: () => number[]; fall: () => number[]; contact: () => number } = { services: () => [], fall: () => [], contact: () => 0 };
/** Frames of the falls to stop at: the sign and the ufo in the first, Gravity.exe, the duck and the parachutes in the second. They have no name of their own. */
const FIRST_FALL = [97, 182], PACE = 198.4;
export const SECOND_FALL = [56, 102, 166];

/** The sections as they are called everywhere, and what can be found at the places inside them. */
export const SECTIONS = ['Home', 'About', 'Skills', 'Work', 'Services', 'Contact'];
const OFFERS = ['Services', 'Design', 'Build', 'Move', 'Brand'];

/** Every place with its name, from the top down. */
export function namedStops() {
  // With reduced motion nothing is pinned: the sections lie below each other, and each is one place.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return [LOOKS.HOME, LOOKS.GAMES[0], LOOKS.ROOMS[0], LOOKS.WORK[0], LOOKS.OFFERS[0], LOOKS.CONTACT].map((look, section) => {
    const part = section && document.getElementById(SECTIONS[section].toLowerCase()); return { y: part ? Math.round(part.getBoundingClientRect().top + window.scrollY) : 0, section, name: SECTIONS[section], look };
  });
  const unit = scrollUnit(), track = document.querySelector('.hero-scroll-track'), top = track ? track.getBoundingClientRect().top + window.scrollY : 0;
  const upright = innerWidth / stageHeight() < .8, hero = (at: number, section: number, look: LOOKS.Look, name = SECTIONS[section]) => ({ y: top + at * unit, section, name, look });
  return [
    { y: 0, section: 0, name: SECTIONS[0], look: LOOKS.HOME },
    ...FIRST_FALL.map((frame) => hero(SCROLL_CONFIG.inkDistanceVh + frame / PACE, 0, LOOKS.FALL)),
    ...ABOUT.stops.map((at, i) => hero(at, 1, LOOKS.GAMES[i])),
    ...skillStops(upright).map((t) => hero(SECTION_AT.skills + SKILLS_LONG * t / 11.6, 2, LOOKS.ROOMS[t > 5.4 ? 2 : t > (upright ? 1 : 2.8) ? 1 : 0])),
    ...Array.from({ length: PROJECT_COUNT }, (_, i) => hero(SECTION_AT.work + (i ? WORK_RANGE * projectScrollProgress(i) : 0), 3, LOOKS.WORK[i], PROJECTS[i]?.[0])),
    ...places.services().map((y, i) => ({ y, section: 4, name: OFFERS[i] ?? SECTIONS[4], look: LOOKS.OFFERS[i] ?? LOOKS.OFFERS[0] })),
    ...places.fall().map((y) => ({ y, section: 4, name: OFFERS[OFFERS.length - 1], look: LOOKS.FALL })),
    { y: places.contact(), section: 5, name: SECTIONS[5], look: LOOKS.CONTACT }
  ].filter(({ y }) => Number.isFinite(y) && y >= 0).map((stop) => ({ ...stop, y: Math.round(stop.y) })).sort((a, b) => a.y - b.y).filter(({ y }, i, all) => !i || y - all[i - 1].y > 8);
}
export const allStops = () => namedStops().map(({ y }) => y);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Screens a second from which a move counts as quick, and at which it is as quick as can be. */
const BRISK = .9, FAST = 3.2;
export const grip = (screens: number) => clamp((screens - BRISK) / (FAST - BRISK));
/** How near a place has to be, in screens: ahead, how much more after a quick move, and behind. */
const NEAR = .16, QUICK = .12, PASSED = .09;
/**
 * Where the page settles after a move from `from` to `y`: at the nearest place, if one is near. Not at the one the move began at,
 * unless it was hardly left. Null leaves the page where it is.
 */
export function restAt(stops: number[], y: number, from: number, speed: number, screen: number) {
  const way = Math.sign(y - from); let best: number | null = null, least = Infinity;
  for (const stop of stops) {
    const left = Math.abs(stop - y), reach = Math.abs(stop - from) < screen * .03 ? .03 : (stop - y) * way >= 0 ? NEAR + QUICK * speed : PASSED;
    if (left < least && left <= screen * reach) { best = stop; least = left; }
  }
  return best;
}
/** Settling is slow and soft, whatever the distance: it should be felt, not seen. */
const settle = (distance: number, screen: number, moving: boolean) => ({ duration: .6 + 1.2 * distance / screen, easing: moving ? (t: number) => 1 - (1 - t) ** 3 : (t: number) => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2 });

const touch = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
let loose = 0, until = 0;
/** For whatever moves the page by itself: until the time is over, the page does not settle anywhere. Only `now` makes a longer time shorter. */
export function letGo(ms: number, now = false) {
  const end = performance.now() + ms; if (loose && !now && end < until) return;
  until = end; window.clearTimeout(loose); loose = window.setTimeout(() => { loose = 0; }, ms);
}

/** Returns what has to hear of every turn of the wheel, what has to be asked in every frame, and what ends it. */
export function startStops(glide: () => Lenis | null) {
  let stops: number[] = [], screen = 1; const fingers = touch(), measure = () => { stops = allStops(); screen = stageHeight(); };
  let last = 0, peak = 0, began = 0, armed = false, was = -1, still = 0, down = false, pulling = false; let trail: [number, number][] = [];
  const pace = () => { const [t, y] = trail[0] || [0, 0], [end, to] = trail[trail.length - 1] || [0, 0]; return Math.abs(to - y) / Math.max(16, end - t) * 1000 / screen; };
  const begin = (event: TouchEvent) => { trail = [[event.timeStamp, event.touches[0].clientY]]; down = true; began = window.scrollY; armed = false;
    // A new touch ends the settling after the last one.
    if (pulling) { pulling = false; window.clearTimeout(loose); loose = 0; }
  };
  const drag = (event: TouchEvent) => { trail.push([event.timeStamp, event.touches[0].clientY]); while (trail.length > 2 && event.timeStamp - trail[0][0] > 90) trail.shift(); };
  const lift = (event: TouchEvent) => { if (event.touches.length) return; down = false; armed = !loose; still = performance.now(); was = -1; peak = event.timeStamp - (trail[trail.length - 1]?.[0] ?? 0) > 90 ? 0 : pace(); };
  if (fingers) { window.addEventListener('touchend', lift, { passive: true }); window.addEventListener('touchcancel', lift, { passive: true }); window.addEventListener('touchstart', begin, { passive: true }); window.addEventListener('touchmove', drag, { passive: true }); }
  ScrollTrigger.addEventListener('refresh', measure); measure();

  /** A move that begins: where from, and how quick it gets. */
  const stir = (lenis: Lenis, now: number) => { if (!armed || now - last > 400) { began = lenis.targetScroll; peak = 0; } last = now; armed = true; };
  const turn = (data: { deltaY: number; event: Event }) => {
    const lenis = glide(), { event } = data; if (!lenis || lenis.isStopped || event.type !== 'wheel' || (event as WheelEvent).ctrlKey || !data.deltaY || (event.target as Element).closest?.('[data-lenis-prevent]')) return true;
    const gap = event.timeStamp - last; stir(lenis, event.timeStamp); if (gap < 250) peak = Math.max(peak * .95, Math.abs(data.deltaY) / Math.max(16, gap) * 1000 / screen * .5);
    return true;
  };
  const KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ']);
  const key = (event: KeyboardEvent) => { const lenis = glide(); if (lenis && KEYS.has(event.key) && !event.defaultPrevented) { stir(lenis, performance.now()); began = window.scrollY; } };
  /** Once nobody turns the wheel any more, or the finger is gone and the page has run out, it settles, if a place is near. */
  const rest = () => {
    const lenis = glide(); if (!armed || !lenis || lenis.isStopped) return; const now = performance.now(), y = window.scrollY;
    if (Math.abs(y - was) > .6) still = now; was = y;
    if (down || loose || (fingers ? now - still < 70 : now - last < 180)) return; armed = false;
    const at = fingers ? y : lenis.targetScroll, goal = restAt(stops, at, began, grip(peak), screen); if (goal === null || Math.abs(goal - at) < 3) return;
    const how = settle(Math.abs(goal - y), screen, !fingers); if (fingers) { letGo(how.duration * 1000 + 60); pulling = true; }
    lenis.scrollTo(goal, { ...how, force: true });
  };
  window.addEventListener('keydown', key);
  if (import.meta.env?.DEV) (window as unknown as { stops: unknown }).stops = () => stops;
  return { turn, rest, stop() { ScrollTrigger.removeEventListener('refresh', measure); window.removeEventListener('keydown', key); window.removeEventListener('touchstart', begin); window.removeEventListener('touchmove', drag); window.removeEventListener('touchend', lift); window.removeEventListener('touchcancel', lift); window.clearTimeout(loose); loose = 0; } };
}
