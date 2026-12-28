import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBlock } from '../core/block';
import { measureZones, zoneAt, type Zone } from '../core/zones';
import { inTurn } from '../core/turns';
import '../styles/cursor.css';

const ACTIONS = 'a, button:not(:disabled), [role="button"], .scroll-rail';
/** Metres above the ground at the start of the first fall, and between the two. */
const TOP = 2400, HALFWAY = 1200;

/**
 * The visitor's own designer cursor, a sibling of the Client and Kaustav cursors in Services.
 * It takes on each section: it is a block like the town's on the landing, a paper falls along with it and an altimeter runs during the falls,
 * in About it brings a ball, it holds a selection frame in Skills, is a disc in Work, and brings a letter to Contact.
 * The tip sits exactly on the pointer; only what hangs from it trails behind.
 */
export function SiteCursor() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => inTurn(() => {
    const el = root.current!, html = document.documentElement;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [mate, tag, tip] = ['.cursor-mate', '.cursor-tag', '.cursor-tip'].map((name) => el.querySelector<HTMLElement>(name)!);
    const word = tag.firstElementChild as HTMLElement, draw = createBlock(el.querySelector('canvas')!);
    const at = { x: 0, y: 0 }, trail = { x: 0, y: 0, vx: 0, vy: 0 }, late = { x: 0, y: 0 };
    /** The block: how much of an arrow it is, how far it is pressed, and where its back is, each with its speed. */
    const block = { turn: 0, vt: 0, down: 0, vd: 0, x: 0, y: 0, vx: 0, vy: 0 };
    let seen = false, over: Element | null = null, card = '', menu = false, action = false, pressed = false, zone: Zone | '' = '', text = '', lean = 0, lastX = 0, lastScroll = -1, last = performance.now();
    let starts: [number, Zone][] = [], falls: number[] = [];
    // Above an open gallery, which the browser keeps in front of the whole page.
    el.setAttribute('popover', 'manual');

    const measure = () => { ({ starts, falls } = measureZones(calm)); lastScroll = -1; };
    const height = (y: number) => {
      const part = (a: number, b: number) => Math.min(1, Math.max(0, (y - a) / (b - a)));
      return y < falls[2] ? TOP - (TOP - HALFWAY) * part(falls[0], falls[1]) : HALFWAY * (1 - part(falls[2], falls[3]));
    };
    /** Works out what the cursor should look like here, and only touches the page when that changes. */
    const dress = () => {
      const y = window.scrollY;
      const next = zoneAt(starts, y);
      if (next !== zone) { zone = next; el.dataset.zone = next; }
      const view = !!over?.closest('.work-art-button') && zone === 'work' && !menu && !document.querySelector('dialog[open]');
      el.classList.toggle('is-view', view);
      action = !!over?.closest(ACTIONS) && !view; el.classList.toggle('is-action', action);
      el.classList.toggle('is-menu', menu);
      const label = menu || over?.closest('.scroll-rail, .global-menu-trigger, dialog') ? ''
        : over?.closest('[data-cursor]') ? over.closest<HTMLElement>('[data-cursor]')!.dataset.cursor!
        : zone === 'skills' || zone === 'about' ? card : zone === 'services' ? 'You'
        : zone === 'fall' ? `${Math.round(height(y)).toLocaleString('en')} m` : '';
      if (label === text) return;
      // The altimeter counts in place. Any other new word pops in.
      if (!calm && label && !(label.endsWith(' m') && text.endsWith(' m'))) gsap.fromTo(word, { scale: 0.7 }, { scale: 1, duration: 0.35, ease: 'back.out(2.2)', overwrite: true });
      text = label;
      if (label) word.textContent = label;
      el.classList.toggle('has-tag', !!label);
    };

    const tick = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!seen) return;
      if (window.scrollY !== lastScroll) { lastScroll = window.scrollY; dress(); }
      const speed = dt ? (at.x - lastX) / dt : 0; lastX = at.x;
      lean += (Math.max(-16, Math.min(16, speed * 0.012)) - lean) * (1 - Math.exp(-dt * 12));
      if (calm) { trail.x = late.x = at.x; trail.y = late.y = at.y; lean = 0; }
      else {
        // A light spring for the companion, a plain glide for the tag.
        for (let i = 0; i < 2; i++) {
          const h = dt / 2;
          trail.vx += ((at.x - trail.x) * 210 - trail.vx * 19) * h; trail.vy += ((at.y - trail.y) * 210 - trail.vy * 19) * h;
          trail.x += trail.vx * h; trail.y += trail.vy * h;
        }
        const k = 1 - Math.exp(-dt * 22); late.x += (at.x - late.x) * k; late.y += (at.y - late.y) * k;
      }
      const home = zone === 'home' && !menu;
      if (home) {
        // Its back lies a little below its front, towards the middle of the page. It hangs on a soft spring.
        const b = block, x = at.x + (innerWidth / 2 - at.x) / innerWidth * 9, y = at.y + 8;
        if (calm) { b.turn = action ? 1 : 0; b.down = pressed ? 1 : 0; b.x = x; b.y = y; }
        else for (let i = 0; i < 2; i++) {
          const h = dt / 2;
          b.vt += (((action ? 1 : 0) - b.turn) * 520 - b.vt * 31) * h; b.turn += b.vt * h; b.vd += (((pressed ? 1 : 0) - b.down) * 900 - b.vd * 32) * h; b.down += b.vd * h;
          b.vx += ((x - b.x) * 420 - b.vx * 24) * h; b.vy += ((y - b.y) * 420 - b.vy * 24) * h; b.x += b.vx * h; b.y += b.vy * h;
          const far = Math.hypot(b.x - at.x, b.y - at.y) / 17; if (far > 1) { b.x = at.x + (b.x - at.x) / far; b.y = at.y + (b.y - at.y) / far; }
        }
        draw(b.turn, b.x - at.x, b.y - at.y - 6.5 * b.down, 6.5 * b.down);
      }
      tip.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) rotate(${home ? 0 : lean.toFixed(2)}deg)`;
      tag.style.transform = `translate3d(${late.x.toFixed(1)}px, ${late.y.toFixed(1)}px, 0)`;
      const tumble = zone === 'fall' && !calm ? Math.sin(now / 700) * 24 : 0, drift = zone === 'fall' && !calm ? Math.sin(now / 480) * 5 : 0;
      mate.style.transform = `translate3d(${trail.x.toFixed(1)}px, ${(trail.y + drift).toFixed(1)}px, 0) rotate(${(tumble + trail.vx * 0.02).toFixed(1)}deg)`;
    };
    const show = (on: boolean) => { if (seen === on) return; seen = on; html.classList.toggle('has-site-cursor', on); el.classList.toggle('is-shown', on); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') { show(false); return; }
      at.x = event.clientX; at.y = event.clientY;
      if (!seen) { trail.x = late.x = lastX = at.x; trail.y = late.y = at.y; trail.vx = trail.vy = 0; block.x = at.x; block.y = at.y + 8; block.vx = block.vy = 0; show(true); lastScroll = -1; }
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      over = event.target as Element;
      if (el.showPopover) {
        const front = !!document.querySelector('dialog[open]'), raised = el.matches(':popover-open');
        if (front && !el.classList.contains('is-raised')) { if (raised) el.hidePopover(); el.showPopover(); }
        else if (!front && raised) el.hidePopover();
        el.classList.toggle('is-raised', front);
      }
      dress();
    };
    const look = () => { const under = seen && document.elementFromPoint(at.x, at.y); if (under) enter({ pointerType: 'mouse', target: under } as unknown as PointerEvent); };
    const leave = () => show(false);
    const press = (on: boolean) => { pressed = on; el.classList.toggle('is-down', on); }, down = () => press(true), up = () => press(false);
    const onMenu = (event: Event) => { menu = (event as CustomEvent<boolean>).detail; dress(); };
    const onCard = (event: Event) => { card = (event as CustomEvent<string>).detail; el.classList.toggle('is-holding', !!card); dress(); };

    measure();
    gsap.ticker.add(tick);
    ScrollTrigger.addEventListener('refresh', measure);
    const on: [EventTarget, string, EventListener][] = [
      [window, 'pointermove', move as EventListener], [document, 'pointerover', enter as EventListener], [html, 'mouseleave', leave],
      [window, 'pointerdown', down], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'blur', up],
      [window, 'portfolio-menu', onMenu], [window, 'portfolio-project', look], [window, 'cursor-label', onCard]
    ];
    on.forEach(([target, name, run]) => target.addEventListener(name, run, { passive: true }));
    return () => {
      show(false); gsap.ticker.remove(tick); gsap.killTweensOf(word);
      ScrollTrigger.removeEventListener('refresh', measure);
      on.forEach(([target, name, run]) => target.removeEventListener(name, run));
    };
  }), []);
  return <div className="site-cursor" ref={root} aria-hidden="true" data-zone="home">
    <span className="cursor-mate"><i /></span>
    <span className="cursor-tag"><b /></span>
    <span className="cursor-tip">
      <svg viewBox="0 0 36 43"><path d="M2 2 12 39 19 25 33 22Z" /></svg>
      <canvas width={100} height={100} />
      <span className="cursor-disc"><b>View</b></span>
    </span>
  </div>;
}
