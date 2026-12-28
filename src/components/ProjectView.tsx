import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { gsap } from 'gsap';
import { COLOURS, P, settle, type Position } from '../work/art.js';
import { leaning, loadCovers, paint as paintCover } from '../work/live.js';
import { Study, type Picture } from './Study';
import { STUDIES } from '../work/pictures';
import { artSeconds, flight } from '../work/clock';
import { effects } from '../core/effects';
import { placeOf, startFlight } from '../work/passage';
import '../styles/project.css';

export { prepareSheets } from '../work/sheets';

const colours = (i: number) => ({ '--accent': COLOURS[i][0], '--on': COLOURS[i][5], '--name': COLOURS[i][5], '--letters': P[i][0].length } as React.CSSProperties);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the next project's drawing goes: whole, in the free space beside the words. Its ground fills the tile. */
const beside = (canvas: HTMLElement, i: number, ratio = 1): Position => { const slot = canvas.parentElement!.querySelector<HTMLElement>('.project-next-slot')!, [s, x, y] = settle(i, canvas.offsetWidth, canvas.offsetHeight, slot.offsetLeft, slot.offsetTop, slot.offsetWidth, slot.offsetHeight); return [s * ratio, x, y]; };
/** The project's own illustration, alive as on the Work page. It is only drawn while it can be seen. */
function Art({ project, aside }: { project: number; aside?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!, still = calm(), p = { x: 0, y: 0, tx: 0, ty: 0, hover: 0, over: 0 };
    let seen = true, place: Position | undefined;
    const paint = () => {
      p.x += (p.tx - p.x) * 0.12; p.y += (p.ty - p.y) * 0.12; p.hover += (p.over - p.hover) * 0.11;
      const on = flight.pose && flight.project === project ? flight.pose : [p.x, p.y, p.hover];
      paintCover(el, project, still ? 0 : artSeconds(), on[0], on[1], on[2], place);
    };
    // As many dots as it has on the screen, within reason.
    const measure = new ResizeObserver(() => { const ratio = Math.min(devicePixelRatio || 1, 2, 1600 / (el.offsetWidth || 1)); if (aside && el.offsetWidth) place = beside(el, project, ratio); const w = Math.round(el.offsetWidth * ratio), h = Math.round(el.offsetHeight * ratio); if (w && h && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; paint(); } });
    let last = 0;
    const draw = () => { const now = performance.now(); if (!seen || document.hidden || flight.on || now - last < (p.over || flight.pose ? 15 : 30)) return; last = now; paint(); };
    const move = (event: PointerEvent) => { const box = el.getBoundingClientRect(); p.tx = 2 * (event.clientX - box.left) / box.width - 1; p.ty = 2 * (event.clientY - box.top) / box.height - 1; p.over = 1; if (still) draw(); };
    const leave = () => { p.tx = p.ty = p.over = 0; };
    const watch = new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting; });
    paint(); watch.observe(el); measure.observe(el); if (still) void loadCovers()?.then(paint); if (!still) gsap.ticker.add(draw);
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
    return () => { watch.disconnect(); measure.disconnect(); gsap.ticker.remove(draw); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [project, aside]);
  return <canvas ref={canvas} width={360} height={450} aria-hidden="true" />;
}

interface Props {
  first: number;
  /** The cover on the Work page: the project unfolds from behind it and goes back there. `away` sends the words beside it out, or calls them back. */
  cover: () => { slot: HTMLElement; away: (gone: boolean) => void } | null;
  /** Opened by a name whose cover is not there yet: it unfolds out of that name instead. `covered` is called once nothing can be seen of the page underneath. */
  origin: { name: HTMLElement; covered: () => void } | null;
  /** Called with the project that was open last, before it shrinks. The page underneath can get ready. */
  onLeave: (project: number) => void;
  onClosed: () => void;
}

/** One project on the whole screen. Its history entry is made by whoever opens it, so the back button closes it. */
export function ProjectView({ first, cover, origin, onLeave, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [project, setProject] = useState(first);
  const passage = useRef<ReturnType<typeof startFlight> | null>(null), opening = useRef<gsap.core.Timeline | null>(null), turning = useRef<gsap.core.Tween | null>(null), leaving = useRef(false), speaking = useRef<gsap.core.Timeline | null>(null), shown = useRef(first);
  shown.current = project;
  const name = P[project][0], next = (project + 1) % P.length, { slug, study } = STUDIES[name];
  const [large, zoom] = useState<Picture | null>(null), small = useRef<HTMLElement | null>(null);
  useEffect(() => () => passage.current?.remove(), []);
  const find = (what: string) => dialog.current!.querySelector<HTMLElement>(what)!;
  const pictureNow = () => placeOf(find('.project-art'), { round: parseFloat(getComputedStyle(find('.project-art')).borderTopLeftRadius) || 0 });
  const canvasNow = () => find('.project-art canvas') as HTMLCanvasElement;
  const FACTS = '.project-bar > *, .case-line, .project-facts > div, .case-index, .case-links, .case-note', leant = () => leaning(canvasNow());
  /** The name comes up letter by letter, and the facts after it. */
  const words = () => speaking.current = gsap.timeline()
    .from(dialog.current!.querySelectorAll('.project-title i'), { yPercent: 135, duration: 0.75, stagger: 0.03, ease: 'expo.out', clearProps: 'transform' }, 0)
    .from(dialog.current!.querySelectorAll(FACTS), { opacity: 0, y: 22, duration: 0.6, stagger: 0.035, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.08);
  const fade = () => { gsap.to(dialog.current!.querySelectorAll('.project-title i'), { yPercent: -135, duration: 0.32, stagger: 0.012, ease: 'power2.in' }); gsap.to(dialog.current!.querySelectorAll(FACTS), { opacity: 0, duration: 0.2, ease: 'none' }); };

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    document.body.style.overflow = 'hidden';
    const from = cover(), start = { project: shown.current, large: pictureNow(), host: canvasNow }, line = origin && placeOf(origin.name);
    // Out of a name: the paper starts as a thin line through the word, and the picture as a dot in the middle of it.
    const way = calm() || !from ? null : startFlight(el, line ? { ...start, small: { x: line.x + line.w / 2 - 4, y: line.y + line.h / 2 - 5, w: 8, h: 10 }, paper: { ...line, y: line.y + line.h / 2 - 1, h: 2 }, covered: origin!.covered } : { ...start, small: placeOf(from.slot), cover: true, original: from.slot });
    if (!way || !from) return () => { document.body.style.overflow = ''; };
    passage.current = way; el.classList.add('is-over'); if (!line) from.away(true);
    // The page takes over the moment the cover lies in its place, while the last words still come in.
    const at = { p: 0 }, end = () => { el.classList.remove('is-over'); way.remove(); passage.current = null; };
    const timeline = opening.current = gsap.timeline({ paused: true }).to(at, { p: 1, duration: 1.1, ease: 'none', onUpdate: () => way.set(at.p), onComplete: end }, 0).add(words(), 0.42);
    way.ready(0, () => { timeline.play(); });
    // Undone and not just stopped: while developing, React starts everything twice, and the words would stay hidden until the end. The words of the Work page stay away in between; closing calls them back.
    return () => { timeline.revert(); end(); document.body.style.overflow = ''; };
  }, []);

  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const el = dialog.current!, done = () => { passage.current?.remove(); el.close(); onClosed(); };
    turning.current?.progress(1); // on the way to the next project it is there at once
    onLeave(shown.current);
    if (calm()) { done(); return; }
    el.classList.add('is-leaving');
    // Closed while it still opens: it goes back the way it came.
    const open = opening.current;
    if (open && passage.current) { open.eventCallback('onReverseComplete', done).timeScale(1.35).reverse(); gsap.delayedCall(Math.max(0, open.time() / 1.35 - 0.45), () => cover()?.away(false)); return; }
    opening.current?.kill(); speaking.current?.progress(1); // words that still come in are there at once
    // The page underneath has just moved to this project. It gets two frames for that, so the movement starts smoothly.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const to = cover(), picture = pictureNow(), near = picture.y + picture.h > innerHeight * 0.2;
      // From further down the page, where its picture cannot be seen, the cover comes up from below.
      const way = to && startFlight(el, { project: shown.current, small: placeOf(to.slot), large: near ? picture : { ...picture, y: innerHeight * 1.05 }, cover: true, original: to.slot, lean: near ? leant() : [0, 0], back: true });
      if (!way) { done(); return; }
      passage.current = way;
      const at = { p: near ? 1 : 0.86 }; // from below, it sets off while nothing can be seen of it yet
      // The other pictures of the page fade first, if it is scrolled down to them.
      const others = el.scrollTop > 0 ? 0.2 : 0;
      fade(); if (others) gsap.to(el.querySelectorAll(near ? '.case-media, .case-sheets' : '.case-media, .case-sheets, .project-art'), { opacity: 0, duration: others, ease: 'none' });
      gsap.delayedCall(others, () => way.ready(at.p, () => { el.classList.add('is-over'); gsap.timeline({ onComplete: done }).to(at, { p: 0, duration: at.p, ease: 'none', onUpdate: () => way.set(at.p) }, 0).call(() => to!.away(false), undefined, at.p - 0.52); }));
    }));
  }, [cover, onClosed, onLeave]);
  useEffect(() => { window.addEventListener('popstate', leave); return () => window.removeEventListener('popstate', leave); }, [leave]);
  const close = () => { if (window.history.state?.project) window.history.back(); else leave(); };

  /** The next project unfolds from behind its small drawing, just like the first one did from behind its cover. */
  const go = () => {
    if (turning.current || leaving.current || passage.current) return;
    effects.turn();
    const el = dialog.current!, top = () => { flushSync(() => setProject(next)); el.scrollTop = 0; find('.project-close').focus({ preventScroll: true }); };
    if (calm()) { top(); return; }
    const picture = pictureNow(), tile = find('.project-next'), small = tile.querySelector('canvas')!, spoken = tile.querySelectorAll('.project-next-label, .project-next-name');
    // Once the paper covers the old page, the new one takes its place and its words come in on that paper.
    const way = startFlight(el, { project: next, small: placeOf(small), place: beside(small, next), leant: leaning(small), original: small, large: { ...picture, y: picture.y + el.scrollTop }, host: canvasNow, covered: () => { top(); el.classList.remove('is-turning'); el.classList.add('is-over'); words(); } }), at = { p: 0 };
    passage.current = way; el.classList.add('is-turning');
    const move = turning.current = gsap.to(at, { p: 1, duration: 1.1, ease: 'none', paused: true, onUpdate: () => way.set(at.p), onComplete: () => { el.classList.remove('is-over', 'is-turning'); way.remove(); passage.current = null; turning.current = null; } });
    // The words lie on the drawing, so they go before it does. It is made ready in the meantime.
    way.set(0);
    gsap.to(spoken, { yPercent: -18, opacity: 0, duration: 0.18, stagger: 0.03, ease: 'power2.in', onComplete: () => way.ready(0, () => move.play()) });
  };
  const enlarge = (picture: Picture | null) => { effects.enlarge(!!picture); if (picture) small.current = document.activeElement as HTMLElement; else small.current?.focus({ preventScroll: true }); zoom(picture); };

  return <dialog ref={dialog} className="project" style={colours(project)} data-lenis-prevent aria-label={`${name}, project`} onCancel={(event) => { event.preventDefault(); if (large) enlarge(null); else close(); }}>
    <div className="project-bar"><button type="button" className="project-close" onClick={close}>Close <i aria-hidden="true" /></button></div>
    <Study key={name} slug={slug} study={study} scroller={dialog} zoom={enlarge} nextColours={colours(next)} art={<Art project={project} />} next={<button type="button" className="project-next" onClick={go}>
      <Art project={next} aside /><span className="project-next-slot" /><span className="project-next-label">Next project</span><span className="project-next-name">{P[next][0]}</span>
    </button>} />
    {large && <button type="button" className="case-zoom" autoFocus onClick={() => enlarge(null)} aria-label="Close the picture"><img src={large.src} width={large.size[0]} height={large.size[1]} alt={large.alt} /></button>}
  </dialog>;
}
