import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { effects } from '../core/effects';
import { cutTo, sectionTop, type SectionId } from '../core/smoothScroll';
import { goToSection } from './PageTransition';

const STOPS: [SectionId, string][] = [['top', 'Home'], ['about', 'About'], ['skills', 'Skills'], ['work', 'Work'], ['services', 'Services'], ['contact', 'Contact']];
/** How near the mouse has to come to call the lines out, and how long they stay after the last movement. */
const REACH = 110, STAY = 900;
/** Distance between two lines, and how long they are: any line, the first of a section, and what a wave adds. */
const GAP = 9, LINE = 9, STOP = 16, SWELL = 24;
const hill = (at: number, middle: number, wide: number) => Math.exp(-(((at - middle) / wide) ** 2));

/**
 * The page's scrollbar: a ruler of fine lines at the edge. A wave stands where you are, runs ahead and
 * spreads with speed, and a second one follows the mouse. The lines are cut out of one strip that turns
 * whatever lies behind it into black or white, so they read on every scene without a box around them.
 * They stay inside the edge until the page moves or the mouse comes near.
 * It repeats what the menu and the browser's own scrolling already offer, so it is hidden
 * from assistive technology and skipped by the Tab key.
 */
export function ScrollRail() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, ruler = el.querySelector<HTMLElement>('.rail-ruler')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const marks = Array.from(el.querySelectorAll<HTMLElement>('.rail-stop'));
    let max = 1, height = 1, width = 1, lines: number[] = [], firsts = new Set<number>(), stops: number[] = [];
    let at = -1, wave = 0, pace = 0, near = 0, wanted = 0, tooth = 0, mouse = 0, out = 0, close = false, moved = -9999, current = -1, drawn = '', lastY = window.scrollY, last = performance.now();
    let drag: { from: number; x: number; y: number; far: boolean } | null = null, timer = 0;

    const measure = () => {
      max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      height = el.clientHeight; width = ruler.clientWidth;
      stops = STOPS.map(([id]) => Math.min(1, Math.max(0, sectionTop(id) / max)));
      const count = Math.max(2, Math.round(height / GAP));
      lines = Array.from({ length: count + 1 }, (_, i) => Math.round(i * height / count));
      firsts = new Set(stops.map((stop) => Math.round(stop * count)));
      marks.forEach((mark, i) => { mark.style.top = `${lines[Math.round(stops[i] * count)]}px`; });
      drawn = ''; at = -1;
    };
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      const y = window.scrollY, place = Math.min(1, Math.max(0, y / max));
      if (y !== lastY) moved = now;
      const speed = dt ? Math.min(1, Math.abs(y - lastY) / dt / 3600) : 0; lastY = y;
      if (place !== at) {
        const jump = at < 0; at = place;
        let index = 0; stops.forEach((stop, i) => { if (at >= stop - 0.005) index = i; });
        if (index !== current) {
          if (!jump) effects.section(index);
          current = index;
          marks.forEach((mark, i) => { mark.classList.toggle('is-current', i === index); mark.classList.toggle('is-told', i === index && !jump); });
          // The name of a new section is said once, then it leaves again.
          window.clearTimeout(timer); timer = window.setTimeout(() => marks.forEach((mark) => mark.classList.remove('is-told')), 1300);
        }
        if (jump) wave = at * height;
      }
      const ease = (rate: number) => calm ? 1 : 1 - Math.exp(-dt * rate), goal = at * height;
      wave = drag || Math.abs(goal - wave) < 0.05 ? goal : wave + (goal - wave) * ease(16);
      pace += (speed - pace) * ease(speed > pace ? 14 : 5); if (pace < 0.002) pace = 0;
      near += (wanted - near) * ease(12); if (Math.abs(wanted - near) < 0.004) near = wanted;
      const shown = close || drag || now - moved < STAY ? 1 : 0;
      out += (shown - out) * ease(shown ? 11 : 6); if (Math.abs(shown - out) < 0.004) out = shown;
      el.classList.toggle('is-out', !!shown);
      const spread = 13 + 20 * pace, size = Math.min(1, width / 42), key = `${wave.toFixed(1)} ${pace.toFixed(3)} ${near.toFixed(3)} ${near ? mouse : 0} ${out.toFixed(3)}`;
      if (key === drawn) return;
      drawn = key;
      let here = 0; lines.forEach((line, i) => { if (Math.abs(line - wave) < Math.abs(lines[here] - wave)) here = i; });
      if (drag && here !== tooth) effects.tooth(here / lines.length);
      tooth = here;
      // While all of them are inside the edge, the strip has nothing to do.
      ruler.style.visibility = out ? '' : 'hidden'; if (!out) return;
      let path = '';
      lines.forEach((line, i) => {
        // They come out around the wave first, and the ends follow.
        const grown = Math.min(1, Math.max(0, out * 1.7 - 0.7 * Math.abs(line - wave) / height));
        const long = Math.min(width, ((firsts.has(i) ? STOP : LINE) + SWELL * Math.max(hill(line, wave, spread), near && near * 0.72 * hill(line, mouse, 15))) * size * grown);
        const thick = i === here ? 3 : 1.5;
        path += `M${width} ${line - thick / 2 + 4}h${-long.toFixed(1)}v${thick}h${long.toFixed(1)}z`;
      });
      ruler.style.clipPath = `path("${path}")`;
    };

    const spot = (event: PointerEvent) => Math.min(height, Math.max(0, event.clientY - el.getBoundingClientRect().top));
    const down = (event: PointerEvent) => {
      if (event.button || (event.target as Element).closest('.rail-stop')) return;
      const y = spot(event), held = Math.abs(y - at * height) < 14;
      // Hold the wave where it was taken; anywhere else it comes to the pointer.
      drag = { from: held ? y - at * height : 0, x: event.clientX, y: event.clientY, far: !held };
      el.setPointerCapture(event.pointerId); el.classList.add('is-dragging');
      event.preventDefault();
      if (!held) follow(event);
    };
    const follow = (event: PointerEvent) => { if (drag) cutTo(Math.min(1, Math.max(0, (event.clientY - el.getBoundingClientRect().top - drag.from) / height)) * max); };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') { const line = Math.round(mouse / GAP); mouse = spot(event); wanted = drag ? 0 : 1; if (!drag && Math.round(mouse / GAP) !== line) effects.tooth(mouse / height); }
      if (drag && (drag.far || Math.abs(event.clientY - drag.y) > 1)) { drag.far = true; follow(event); }
    };
    const up = () => { drag = null; el.classList.remove('is-dragging'); };
    const leave = () => { wanted = 0; };
    const nearby = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      close = event.clientX > box.right - REACH && event.clientY > box.top - 50 && event.clientY < box.bottom + 50;
    };
    const away = () => { close = false; };

    measure();
    ScrollTrigger.addEventListener('refresh', measure);
    window.addEventListener('resize', measure, { passive: true });
    const on: [string, EventListener][] = [['pointerdown', down as EventListener], ['pointermove', move as EventListener], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave]];
    on.forEach(([name, run]) => el.addEventListener(name, run));
    window.addEventListener('pointermove', nearby, { passive: true }); document.documentElement.addEventListener('mouseleave', away);
    gsap.ticker.add(tick);
    return () => {
      window.clearTimeout(timer); gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener('refresh', measure); window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', nearby); document.documentElement.removeEventListener('mouseleave', away);
      on.forEach(([name, run]) => el.removeEventListener(name, run));
    };
  }, []);
  return <div className="scroll-rail" ref={root} aria-hidden="true">
    <span className="rail-ruler" />
    {STOPS.map(([id, name]) => <button type="button" className="rail-stop" key={id} tabIndex={-1} onClick={() => goToSection(id)}><span>{name}</span></button>)}
  </div>;
}
