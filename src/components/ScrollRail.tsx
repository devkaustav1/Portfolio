import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { effects } from '../core/effects';
import { cutTo, glideTo, type SectionId } from '../core/smoothScroll';
import { WORK, type Look } from '../core/looks';
import { SECTIONS, letGo, namedStops } from '../core/stops';
import { goToSection } from './PageTransition';
import { createToy } from '../core/toys';
import { inTurn } from '../core/turns';

const IDS: SectionId[] = ['top', 'about', 'skills', 'work', 'services', 'contact'];
/** How far the lines give way to a thumb or a mouse, how much of the meter does, and how far a thumb moves before it means it. */
const WAVE = [54, 30], WIDE = 50, MEANT = 5;
/** Distance between two lines, about, and how long they are: any line, the first of a section, and what a wave adds. How large the toy is that stands where you are, on a phone and beside a mouse. */
const GAP = 8.5, LINE = 8, FIRST = 15, SWELL = 22, TOY = [32, 48];
/** How long a toy takes to turn into the next one, in seconds. */
const SPIN = 1.2;
/** How near a mouse has to come to call them out, and how long they stay. */
const REACH = 110, STAY = 900;
/** From 0 to 1, soft at both ends. */
const soft = (t: number) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const hill = (away: number, wide: number) => Math.exp(-((away / wide) ** 2));
/** The walls as the browser writes their colours. */
const WALLS = WORK.map(({ paper }) => `rgb(${[1, 3, 5].map((i) => parseInt(paper.slice(i, i + 2), 16)).join(', ')})`);
const clamp = (v: number, high: number) => Math.min(high, Math.max(0, v));

/**
 * The page's scrollbar: a ruler of fine lines at the edge, longer where a section begins. Where you are stands a toy out of the town, another
 * one in every section (core/toys.ts): half a turn, and it is the next one. It leans a little with the scrolling, and a wave around it runs ahead and spreads with speed, and a second one follows the mouse. Once it is held, all lines bend away from the thumb. The names of the
 * sections stand along them, and one tag says where the page is going: to a section, or straight to one project. Each place holds on
 * a little, so none is hard to hit. The lines are cut out of one strip that turns whatever lies behind it into black or white.
 * What has a colour is dressed like the scene (looks.ts).
 * With a mouse they stay inside the edge until the page moves or the mouse comes near; on a touch screen they are always there.
 * It repeats what the menu and the browser's own scrolling already offer, so it is hidden from assistive technology.
 */
export function ScrollRail() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => inTurn(() => {
    const el = root.current!, ruler = el.querySelector<HTMLElement>('.rail-ruler')!, meter = el.querySelector<HTMLElement>('.rail-meter')!, bubble = el.querySelector<HTMLElement>('.rail-bubble')!, mark = el.querySelector<HTMLElement>('.rail-mark')!, faces = Array.from(mark.querySelectorAll('canvas'));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fingers = matchMedia('(hover: none) and (pointer: coarse)').matches, push = WAVE[fingers ? 0 : 1], edge = fingers ? 3 : 10, toy = TOY[fingers ? 0 : 1], room = toy * .42, paints = faces.map((face) => createToy(face, toy)), shows = [-1, -1];
    const firsts = new Set<number>(); let places: ReturnType<typeof namedStops> = [], stops = places, walls: HTMLElement[] = [], worn: Look | null = null, lines: HTMLElement[] = [], height = 1, box = 0, here = -1, told = -1, bend = 0, open = 0, wave = -1, pace = 0, swing = 0, front = 0, spin = 1, side = 1, thumb = 0, goal = 0, out = fingers ? 1 : 0, close = false, over = false, moved = -9999, lastY = window.scrollY, drawn = '', last = performance.now();
    let held: { y: number; meant: boolean } | null = null;

    const measure = () => {
      places = namedStops(); stops = places.filter((stop, i) => !i || places[i - 1].name !== stop.name); height = el.clientHeight; box = el.getBoundingClientRect().top; drawn = ''; here = -1;
      if (lines.length !== stops.length) { meter.replaceChildren(...stops.map(() => document.createElement('i'))); lines = Array.from(meter.children) as HTMLElement[]; }
      firsts.clear(); stops.forEach((stop, i) => {
        const first = !i || stops[i - 1].section !== stop.section; if (first) firsts.add(i); lines[i].style.top = `${lineAt(i)}px`;
        lines[i].replaceChildren(...first ? [Object.assign(document.createElement('span'), { textContent: SECTIONS[stop.section] })] : []);
      });
    };
    /** Lines between two places, so that every place has one of its own. */
    const finer = () => Math.max(1, 2 * Math.round((height / stops.length / GAP - 1) / 2) + 1);
    /** Where the page is, in places: 2.5 is half way between the third and the fourth. */
    const placeAt = (y: number) => { let i = 0; stops.forEach((stop, k) => { if (y >= stop.y) i = k; }); return i > stops.length - 2 ? stops.length - 1 : i + clamp((y - stops[i].y) / Math.max(1, stops[i + 1].y - stops[i].y), 1); };
    const lineAt = (i: number) => (i + 0.5) * height / Math.max(1, stops.length);
    /** From the thumb to the page: around every line the page stands still, and it moves in between. */
    const under = (y: number) => clamp(y / height * stops.length - 0.5, stops.length - 1);
    const follow = () => {
      const at = under(thumb), i = Math.min(stops.length - 2, Math.floor(at)), t = clamp((at - i - 0.3) / 0.4, 1);
      cutTo(stops[i].y + (stops[i + 1].y - stops[i].y) * t * t * (3 - 2 * t)); say(Math.round(at));
    };
    const say = (i: number) => {
      if (i === told) return; const first = told < 0, stop = stops[i]; told = i;
      bubble.textContent = stop.name; bubble.style.background = stop.look.accent; bubble.style.color = stop.look.on;
      if (first) return; effects.tooth(i / stops.length); navigator.vibrate?.(6);
    };
    /** The colours of what is on screen. In Work that is the wall that covers more of it, because a wall takes its time to arrive. */
    const wear = (y: number) => {
      let near = places[0]; places.forEach((place) => { if (y >= place.y - 60 || Math.abs(y - place.y) < Math.abs(y - near.y)) near = place; }); let { look } = near;
      if (near.section === 3) {
        if (!walls.length) walls = Array.from(document.querySelectorAll<HTMLElement>('.work-room'));
        const seen = walls.filter((wall) => wall.style.visibility !== 'hidden' && Math.abs(parseFloat(wall.style.transform.slice(11)) || 0) < 50).sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0];
        look = WORK[WALLS.indexOf(seen?.style.backgroundColor)] ?? look;
      }
      if (look === worn) return; worn = look; el.style.setProperty('--paper', look.paper); el.style.setProperty('--ink', look.ink);
    };
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), y = window.scrollY; last = now; if (!stops.length) return; const way = Math.sign(y - lastY), speed = dt ? Math.min(1, Math.abs(y - lastY) / dt / 3600) : 0; if (y !== lastY) { moved = now; lastY = y; } const bent = !!held, asked = bent || over && !fingers;
      let near = 0; if (held && held.meant && told >= 0) near = told; else stops.forEach((stop, i) => { if (y >= stop.y - 60 || Math.abs(y - stop.y) < Math.abs(y - stops[near].y)) near = i; });
      if (near !== here) { if (here >= 0 && !held && stops[near].section !== stops[here].section) effects.section(stops[near].section); here = near; }
      if (out) wear(y);
      bend += ((bent ? 1 : 0) - bend) * (calm ? 1 : 1 - Math.exp(-dt * (bent ? 20 : 12))); if (Math.abs((bent ? 1 : 0) - bend) < 0.004) bend = bent ? 1 : 0;
      goal = calm ? thumb : goal + (thumb - goal) * (1 - Math.exp(-dt * 30));
      open += ((asked ? 1 : 0) - open) * (calm ? 1 : 1 - Math.exp(-dt * 16)); if (Math.abs((asked ? 1 : 0) - open) < 0.004) open = asked ? 1 : 0;
      const spot = held ? goal : lineAt(placeAt(y)); wave = wave < 0 || calm || Math.abs(spot - wave) < 0.05 ? spot : wave + (spot - wave) * (1 - Math.exp(-dt * (held ? 16 : 7)));
      pace += (speed - pace) * (1 - Math.exp(-dt * (speed > pace ? 14 : 5))); if (pace < 0.002) pace = 0;
      const lean = calm ? 0 : way * Math.min(1, speed * 1.6); swing += (lean - swing) * (1 - Math.exp(-dt * 3)); if (Math.abs(swing) < .01) swing = 0;
      const shown = fingers || close || asked || now - moved < STAY ? 1 : 0; out += (shown - out) * (calm ? 1 : 1 - Math.exp(-dt * (shown ? 11 : 6))); if (Math.abs(shown - out) < 0.004) out = shown;
      // Half a turn, the way the page goes. One that is passed on the way is left out, and the turn before it hurries up.
      const { section } = stops[here], other = shows[front] !== section; if (spin < 1) spin = Math.min(1, spin + dt / SPIN * (other ? 2 : 1));
      if (other && spin === 1) { if (shows[front] >= 0) { front = 1 - front; if (!calm) { spin = 0; side = way || 1; } } shows[front] = section; }
      const key = `${bend.toFixed(3)} ${open.toFixed(3)} ${open ? goal.toFixed(1) : 0} ${out.toFixed(3)} ${wave.toFixed(1)} ${pace.toFixed(3)} ${told} ${swing.toFixed(2)} ${here} ${spin.toFixed(3)}`; if (key === drawn) return; drawn = key;
      // While all of them are inside the edge, the strip has nothing to do.
      el.style.visibility = out ? '' : 'hidden'; const width = ruler.clientWidth; let path = '';
      const step = height / stops.length / finer(), many = stops.length * finer(), size = fingers ? .6 : 1, spread = 19 + 20 * pace;
      const bow = (y: number) => bend * push * hill(y - goal, WIDE);
      for (let i = 0; i < many; i++) {
        // They come out around the wave first, and the ends follow.
        const y = (i + .5) * step, stop = (i - (finer() - 1) / 2) / finer(), first = Number.isInteger(stop) && firsts.has(stop), grown = clamp(out * 1.7 - .7 * Math.abs(y - wave) / height, 1);
        const beside = clamp((Math.abs(y - wave) - room) / 10, 1); if (!beside) continue; // the toy stands there, and they shrink as it comes
        const long = ((first ? FIRST : LINE) + SWELL * Math.max(hill(y - wave, spread), open * (1 - bend) * .72 * hill(y - goal, 15))) * size * grown * beside, thick = 1.5, right = width - edge * grown - bow(y);
        path += `M${right.toFixed(1)} ${(y - thick / 2).toFixed(1)}h${-long.toFixed(1)}v${thick}h${long.toFixed(1)}z`;
      }
      lines.forEach((line, i) => {
        // The tag speaks for the names beside it.
        const label = line.firstElementChild as HTMLElement | null, y = lineAt(i); if (!label) return; line.style.transform = `translateX(${(-bow(y) - toy * .55 * hill(y - wave, spread)).toFixed(1)}px)`;
        label.style.opacity = (open * (told >= 0 && label.textContent === stops[told].name ? 0 : clamp((Math.abs(y - goal) - 23) / 4, 1))).toFixed(2);
      });
      // The next one is the back of this one: they change places while both are seen from their edge, where they are thin.
      const angle = Math.PI * soft(spin), thin = Math.PI / 2 + .5 * side;
      paints.forEach((paint, i) => {
        const next = i === front, seen = next ? spin === 1 ? 1 : soft((angle - thin + .5) / .7) : spin === 1 ? 0 : 1 - soft((angle - thin + .1) / .6); faces[i].style.opacity = seen.toFixed(3);
        if (seen && shows[i] >= 0) paint(shows[i], side * (next ? angle - Math.PI : angle) - swing * .45, swing * .1);
      });
      mark.style.transform = `translate(${((toy + 10) * (1 - clamp(out * 1.7, 1)) - bow(wave)).toFixed(1)}px, ${wave.toFixed(1)}px) translateY(-50%)`;
      ruler.style.clipPath = `path("${path}")`;
      bubble.style.transform = `translate(${(-bend * push).toFixed(1)}px, ${clamp(goal, height).toFixed(1)}px) translateY(-50%) scale(${(0.6 + 0.4 * open).toFixed(3)})`; bubble.style.opacity = clamp(open * 1.6 - 0.3, 1).toFixed(2);
    };

    const place = (event: PointerEvent) => clamp(event.clientY - box, height);
    const down = (event: PointerEvent) => {
      if (event.button || stops.length < 2) return; event.preventDefault(); el.setPointerCapture(event.pointerId); letGo(6e4);
      box = el.getBoundingClientRect().top; thumb = place(event); if (!bend) goal = thumb;
      held = { y: event.clientY, meant: false }; told = -1; say(Math.round(under(thumb))); el.classList.add('is-held'); document.documentElement.classList.toggle('is-scrubbing', fingers);
    };
    const move = (event: PointerEvent) => {
      if (!held && event.pointerType === 'mouse') { box = el.getBoundingClientRect().top; thumb = place(event); if (!bend) goal = thumb; over = true; say(Math.round(under(thumb))); }
      if (!held || !held.meant && Math.abs(event.clientY - held.y) < MEANT) return;
      held.meant = true; thumb = place(event); follow();
    };
    const up = (event: PointerEvent) => {
      if (!held) return; const { meant } = held; held = null; el.classList.remove('is-held'); document.documentElement.classList.remove('is-scrubbing'); const stop = stops[told]; letGo(80, true);
      if (event.type !== 'pointerup' || !stop) return;
      // A section that is only pressed comes with its transition.
      if (!meant && (!told || stops[told - 1].section !== stop.section)) { over = false; goToSection(IDS[stop.section]); return; }
      // After the end of the touch itself, which would stop the glide. What is far away is cut to.
      window.setTimeout(() => { if (held) return; if (Math.abs(stop.y - window.scrollY) > window.innerHeight * 1.5) cutTo(stop.y); else glideTo(stop.y, 0.5); }, 40);
    };
    const leave = () => { over = false; if (!held) told = -1; };
    const nearby = (event: PointerEvent) => { if (event.pointerType === 'mouse') { const from = el.getBoundingClientRect(); close = event.clientX > window.innerWidth - REACH && event.clientY > from.top - 50 && event.clientY < from.bottom + 50; } };
    const away = () => { close = false; };
    measure(); ScrollTrigger.addEventListener('refresh', measure); window.addEventListener('resize', measure, { passive: true });
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', leave);
    window.addEventListener('pointermove', nearby, { passive: true }); document.documentElement.addEventListener('mouseleave', away);
    gsap.ticker.add(tick);
    return () => {
      document.documentElement.classList.remove('is-scrubbing'); gsap.ticker.remove(tick); ScrollTrigger.removeEventListener('refresh', measure); window.removeEventListener('resize', measure);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointermove', nearby); document.documentElement.removeEventListener('mouseleave', away);
    };
  }), []);
  return <div className="scroll-rail" ref={root} aria-hidden="true"><span className="rail-ruler" /><div className="rail-meter" /><div className="rail-mark"><canvas /><canvas /></div><div className="rail-bubble" /></div>;
}
