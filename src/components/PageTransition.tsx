import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { createLeaper } from '../core/leap';
import { effects, loadSounds } from '../core/effects';
import { soundManager } from '../core/SoundManager';
import { loadVoice } from '../core/voice';
import { NUMBER, PACE, createStage } from '../core/openers';
import { loadSection, openPage, saving, warmSections } from '../core/preload';
import { warmed } from '../landing/warm';
import { firstSection, jumpTo, toFirst, type SectionId } from '../core/smoothScroll';
import '../styles/loader.css';

declare global { interface Window { /** The number that comes with index.html: takes it away, and says how far it was, from 0 to 1. */ counted?: (() => number) | null } }

const NAMES: Record<SectionId, string> = { top: 'home', about: 'about', skills: 'skills', work: 'work', services: 'services', contact: 'contact' };
/** Shortest time for the count, in seconds: with him on it, without him, and over a section that is late. */
const COUNT = { dive: 1.15, plain: 0.5, late: 0.4 };
const SCROLL_KEYS = new Set(['Tab', ' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', 'Enter']);
/** How long he waits on the number for somebody to push him, in milliseconds. */
const PATIENCE = 7000;

let travel: ((id: SectionId, whenCovered?: () => void) => void) | null = null;

/** Goes to a section behind the loader. `whenCovered` runs while nothing of the page is visible. */
export function goToSection(id: SectionId, whenCovered?: () => void) {
  if (travel) travel(id, whenCovered);
  else { whenCovered?.(); jumpTo(id); }
}

/** The landing waits behind the loader: `set` clears it, `play` lets it in, `flood` lets it come up out of the dark. See landing/opening.ts. */
const landing = (step: 'set' | 'play' | 'flood') => window.dispatchEvent(new CustomEvent('landing', { detail: step }));

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
/** Settles once the browser keeps up again: a page that is still being set up would freeze whatever moves. */
const calm = (limit: number) => new Promise<void>((resolve) => {
  const began = performance.now();
  let last = began, steady = 0;
  const look = () => {
    const now = performance.now();
    steady = now - last < 55 ? steady + 1 : 0; last = now;
    if (steady >= 4 || now - began > limit) resolve(); else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});
const finished = (animation: gsap.core.Animation) => new Promise<void>((resolve) => { animation.eventCallback('onComplete', () => resolve()); });

export function PageTransition() {
  const root = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = root.current!, page = document.documentElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const number = el.querySelector<HTMLElement>('.loader-number')!, strips = Array.from(number.querySelectorAll<HTMLElement>('i'));
    const digits = strips.map((strip) => strip.parentElement!);
    const slots = digits.map((digit) => digit.parentElement!);
    const stage = createStage(el.querySelector('canvas')!);
    const tip = { turn: 0 };
    // His feet are on the first digit. Where its upper edge is depends on the typeface.
    let edge = 0;
    const measure = () => {
      const c = document.createElement('canvas').getContext('2d')!;
      c.font = '100px Count';
      const m = c.measureText('0'), up = m.fontBoundingBoxAscent, line = up + m.fontBoundingBoxDescent;
      edge = ((102 - line) / 2 + up - m.actualBoundingBoxAscent) / 100;
    };
    const he = createLeaper(() => {
      const em = parseFloat(getComputedStyle(number).fontSize), x = -0.5 * em, y = (edge - 0.51) * em, cos = Math.cos(tip.turn), sin = Math.sin(tip.turn);
      return { x: number.offsetWidth / 2 + x * cos - y * sin, y: number.offsetTop + number.offsetHeight / 2 + x * sin + y * cos, turn: tip.turn };
    });
    stage.over = he.draw;
    let busy = false, alive = true, stopCount = () => {}, push: ((event?: Event) => void) | null = null;
    const ctx = gsap.context(() => {});

    const block = (event: Event) => { event.preventDefault(); event.stopPropagation(); };
    // The page underneath must not scroll or be operated while it cannot be seen.
    const keys = (event: KeyboardEvent) => { if (busy && SCROLL_KEYS.has(event.key)) { push?.(event); event.preventDefault(); event.stopImmediatePropagation(); } };
    window.addEventListener('keydown', keys, true);
    el.addEventListener('wheel', block, { passive: false });
    el.addEventListener('touchmove', block, { passive: false });

    const tick = (_: number, delta: number) => stage.paint(Math.min(50, delta) / 1000);
    /** Rolls the digits to a value from 0 to 1, like a mileage counter. */
    let heard = 0;
    const show = (value: number) => {
      const tick = Math.floor(value * 24); if (tick !== heard) { heard = tick; if (tick) effects.count(value); }
      const units = reduce ? Math.round(value * 100) : value * 100;
      const roll = (n: number, digit: number) => { const whole = Math.floor(n / digit), rest = digit === 1 ? n % 1 : Math.max(0, (n % digit) - digit + 1); return whole % 10 + rest; };
      strips.forEach((strip, i) => { strip.style.transform = `translateY(${-roll(units, 10 ** (2 - i)) / 11 * 100}%)`; });
    };
    const begin = (id: SectionId) => {
      busy = true; page.classList.add('is-loading');
      he.begin(); stage.begin(id); tip.turn = 0; show(0);
      number.classList.remove('is-late'); number.removeAttribute('style');
      gsap.set(slots, { clearProps: 'transform' }); gsap.set(digits, { yPercent: 105 });
      gsap.set(el, { visibility: 'visible', opacity: 1 });
      if (reduce) stage.paint(0); else gsap.ticker.add(tick);
    };
    const close = () => { gsap.ticker.remove(tick); gsap.set(el, { visibility: 'hidden' }); busy = false; };
    const run = (make: () => gsap.core.Animation) => { let animation!: gsap.core.Animation; ctx.add(() => { animation = make(); }); return finished(animation); };

    /** The section's object closes over the page. */
    const enter = async (id: SectionId) => {
      effects.cover();
      if (reduce) { stage.state.cover = 1; stage.paint(0); await run(() => gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 })); return; }
      await run(() => {
        const timeline = gsap.timeline().to(stage.state, { cover: 1, duration: PACE[id][0], ease: 'none' }, 0), arrival = he.enter(id);
        return arrival ? timeline.add(arrival, 0) : timeline;
      });
    };
    /** And opens onto the new one. */
    const leave = async (id: SectionId) => {
      effects.reveal();
      page.classList.remove('is-loading');
      if (reduce) await run(() => gsap.to(el, { opacity: 0, duration: 0.25 }));
      else await run(() => {
        const timeline = gsap.timeline(), end = he.exit(id); if (id === 'top') landing('play');
        if (end) timeline.add(end.timeline, 0);
        return timeline.to(stage.state, { open: 1, duration: PACE[id][1], ease: 'none' }, end?.open ?? 0);
      });
      if (alive) close();
    };
    const rollOut = () => gsap.to(digits, { yPercent: -105, duration: 0.32, stagger: 0.03, ease: 'power2.in' });
    /** Counts with the loading, never faster than `seconds`, and never stuck at the end. */
    const count = async (loaded: () => number, seconds: number, ready?: () => Promise<unknown>) => {
      await ready?.();
      if (!alive) return;
      measure();
      // On the first visit it goes on from the number that came with the page. Otherwise it rolls in.
      const from = window.counted?.() ?? 0;
      show(from);
      if (from || reduce) gsap.set(digits, { yPercent: 0 }); else ctx.add(() => { gsap.to(digits, { yPercent: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' }); });
      await new Promise<void>((resolve) => {
        let value = from, time = 0;
        const step = (_: number, delta: number) => {
          const dt = Math.min(50, delta) / 1000; time += dt;
          const t = Math.min(1, time / seconds), paced = 1 - (1 - from) * (1 - t) ** 1.5;
          // It keeps moving while something large is on its way, ever slower, and only the real thing takes it to 100.
          const target = Math.max(loaded(), 0.95 * (1 - Math.exp(-time / 1.8)));
          value = Math.max(value, Math.min(paced, value + Math.max(0, target - value) * (1 - Math.exp(-dt * 12)) + (loaded() >= 1 ? dt / 0.5 : 0)));
          if (value > 0.999) value = 1;
          show(value);
          if (value === 1) { stopCount(); resolve(); }
        };
        stopCount = () => gsap.ticker.remove(step);
        gsap.ticker.add(step);
      });
    };
    /** Nothing but the number over the new section's object, for as long as something is missing. */
    const late = async (id: SectionId, loaded: () => number) => {
      number.classList.add('is-late');
      Object.assign(number.style, { top: `${(NUMBER[id].at * 2 - 1) * 100}%`, color: NUMBER[id].colour, fontSize: `${Math.min(innerWidth, innerHeight) * NUMBER[id].size}px` });
      await count(loaded, COUNT.late);
      if (!reduce) await run(rollOut); else gsap.set(digits, { yPercent: 105 });
    };
    /**
     * Most browsers keep a page silent until somebody touches it. His fall should be heard, so he waits on the
     * finished number for a push: a click, a tap or a key switches the sound on. Whoever scrolls, or just watches, sees him go anyway.
     */
    const pushed = () => new Promise<void>((resolve) => {
      const others = ['pointerup', 'keydown'] as const, line = hint.current!;
      const go = push = (event?: Event) => {
        if (push !== go) return;
        push = null; window.clearTimeout(timer); others.forEach((name) => window.removeEventListener(name, go, true)); el.removeEventListener('wheel', go);
        el.classList.remove('is-waiting'); line.classList.toggle('is-pushed', !!event);
        if (event && event.type !== 'wheel' && navigator.userActivation?.isActive !== false) soundManager.toggle(true, true);
        resolve();
      };
      const timer = window.setTimeout(go, PATIENCE);
      others.forEach((name) => window.addEventListener(name, go, true)); el.addEventListener('wheel', go, { passive: true });
      line.classList.remove('is-pushed'); el.classList.add('is-waiting'); status.current!.textContent = 'Press any key to enter with sound';
    });
    /** The number tips over and falls to pieces, and he dives off it into the landing. */
    const dive = async () => {
      page.classList.remove('is-loading');
      await run(() => {
        const off = 0.32, timeline = gsap.timeline();
        if (he.here) {
          timeline.to(tip, { turn: 0.11, duration: off, ease: 'back.out(2)', onUpdate: () => { number.style.transform = `rotate(${tip.turn}rad)`; } }, 0)
            .add(he.leap(off), 0)
            .to(slots, { y: () => innerHeight, duration: 0.42, stagger: 0.04, ease: 'power2.in' }, off - 0.02)
            .to(slots, { rotation: (i) => [-32, 20, 44][i], duration: 0.42, stagger: 0.04, ease: 'power1.in' }, off - 0.02);
        } else timeline.add(rollOut(), 0);
        return timeline.add(() => landing('play'), he.here ? off + 0.36 : 0.2);
      });
      if (alive) close();
    };

    /** He is in every loader, so it waits a moment for him if he is not there yet. */
    const hisPicture = (limit: number) => reduce ? null : Promise.race([he.load(), new Promise<void>((resolve) => setTimeout(resolve, limit))]);

    travel = async (id, whenCovered) => {
      if (busy) return;
      begin(id);
      const home = id === 'top', loaded = loadSection(id, { limit: 5000 });
      await hisPicture(600);
      if (!alive) return;
      await enter(id);
      if (!alive) return;
      whenCovered?.();
      // One frame for the menu to close, so the page underneath can move and draw again.
      await frame();
      if (!alive) return;
      jumpTo(id);
      if (home && !reduce) landing('set');
      if (loaded() < 1) await late(id, loaded);
      // The section draws itself before anything of it shows.
      await frame(); await frame();
      if (!alive) return;
      status.current!.textContent = `${NAMES[id]} section`;
      await leave(id);
    };

    // The first visit: the page is already the landing's own colour.
    const first = async () => {
      const id = firstSection(), home = id === 'top';
      const fresh = home && !reduce;
      begin(id);
      const heard = soundManager.begin();
      if (!home) openPage();
      const loaded = loadSection(id, { first: true, limit: 6000 }), cut = reduce ? null : he.load();
      if (home && !reduce) landing('set');
      const arrive = async () => { await cut; if (alive && !leaving) await run(() => he.land() ?? gsap.timeline()); };
      let leaving = false;
      let arrived: Promise<void> | null = null;
      // Everything heavy comes first, his picture included, so that the number never stops once it is there.
      await count(loaded, fresh ? COUNT.dive : COUNT.plain, async () => {
        await hisPicture(2500);
        // The sounds come after everything that can be seen, and the music not before somebody can hear it.
        if (soundManager.wanted() && !saving()) { loadVoice(); void loadSounds(); }
        if (fresh) await Promise.race([warmed, new Promise((resolve) => setTimeout(resolve, 1500))]); await calm(1500);
        if (fresh) arrived = arrive();
      });
      if (he.here) await arrived;
      if (alive && fresh && he.here && !await heard && soundManager.wanted() && !soundManager.isEnabled()) await pushed();
      if (!home) await hisPicture(1200);
      leaving = true;
      // The page goes to its place, unseen, and draws itself there.
      toFirst(); if (home && !reduce) landing('set');
      await frame(); await frame();
      if (!alive) return;
      if (home && !reduce) { el.classList.remove('is-first'); await dive(); }
      else {
        if (!reduce) { ctx.add(() => { rollOut(); }); await enter(id); }
        el.classList.remove('is-first');
        await leave(id);
      }
      openPage(); warmSections(); if (!reduce) void he.load();
    };
    void first();

    return () => {
      alive = false; travel = null; push?.(); stopCount(); he.begin(); ctx.revert(); gsap.ticker.remove(tick); page.classList.remove('is-loading');
      window.removeEventListener('keydown', keys, true);
      el.removeEventListener('wheel', block); el.removeEventListener('touchmove', block);
    };
  }, []);
  return <>
    <div className="page-transition is-first" ref={root} aria-hidden="true" style={{ visibility: 'visible' }}>
      <div className="loader-number" style={{ visibility: 'hidden' }}>{[0, 1, 2].map((slot) => <span key={slot}><b><i>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit, i) => <u key={i}>{digit}</u>)}</i></b></span>)}</div>
      <canvas />
      <p className="loader-push" ref={hint}><i />Push him</p>
    </div>
    <span className="page-transition-status" role="status" ref={status} />
  </>;
}
