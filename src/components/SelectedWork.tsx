import { opened } from '../core/preload';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { COLOURS, P } from '../work/art.js';
import { loadCovers, paint } from '../work/live.js';
import { STUDIES, firstPicture } from '../work/pictures';
import { addSkills } from '../skills/bridge.js';
import { ABOUT, SECTION_AT, SKILLS_LONG, scrollUnit } from '../config/motion';
import { cutTo, glideTo } from '../core/smoothScroll';
import { effects } from '../core/effects';
import { BOLD, TALL } from '../core/flat.js';
import { NAMES as skillNames, printIcon } from '../skills/icons';
import { artSeconds } from '../work/clock';
import { prepare } from '../work/passage';
import { whenQuiet } from '../core/quiet';
import { inTurn } from '../core/turns';
import { WORK_RANGE, projectScrollProgress, workScrollState, workStripAt } from '../work/scrollRanges.js';
gsap.registerPlugin(ScrollTrigger);

/** The page of a project comes as a file of its own, as soon as the first screen is up. */
let page: typeof import('./ProjectView') | null = null, fetching: Promise<void> | null = null;
const loadView = () => fetching ||= import('./ProjectView').then((file) => { page = file; }, () => { fetching = null; });
/** What looks finished has to work: from here on the cover can be clicked, and then the words beside it, although the last bit of the way into Work is still to come. */
const COVER_FROM = SECTION_AT.work - .41, WORDS_FROM = SECTION_AT.work - .235;
/** The cursor looks again at what lies under it: a page came in or went, and the mouse did not move. */
const announce = () => { requestAnimationFrame(() => window.dispatchEvent(new Event('portfolio-project'))); };

export function SelectedWork() {
  const section = useRef<HTMLElement>(null), side = useRef<HTMLDivElement>(null), names = useRef<HTMLElement>(null);
  const skillsCanvas = useRef<HTMLCanvasElement>(null);
  const skillsLayer = useRef<HTMLDivElement>(null);
  const coverSlot = useRef<HTMLDivElement>(null);
  const coverMover = useRef<HTMLDivElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const rooms = useRef<(HTMLDivElement | null)[]>([]);
  const slide = useRef<gsap.core.Tween | null>(null);
  const seen = useRef([true, false]);
  const intent = useRef(0), asked = useRef(0), arriving = useRef(false);
  const layers = useRef([0, 0]);
  const front = useRef(0);
  const chosen = useRef(0);
  const roller = useRef<HTMLDivElement>(null);
  /** The strip of covers: where scrolling wants it, when that last changed, and where it is. `picking` while a chosen cover slides in by itself. */
  const strip = useRef({ goal: 0, way: 1, held: false, stirred: 0, page: -1, paged: 0, at: 0, roll: 0, drawn: 0, picking: false });
  /** Where the mouse was last, and when the page last moved. A name that slides under a resting mouse is not a choice. */
  const mouse = useRef({ x: -1, y: -1, moved: 0 });
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, hover: 0, over: 0, down: false, dragged: false, startX: 0, startY: 0 });
  const scroll = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [openProject, setOpenProject] = useState<number | null>(null);
  const galleryTrigger = useRef<HTMLElement | null>(null);
  const suspended = useRef(false);
  const galleryOpen = useRef(false);
  /** The name a project opens out of, as long as its cover is not the one that is shown. */
  const origin = useRef<{ name: HTMLElement; covered: () => void } | null>(null);
  const reduced = useRef(false);
  const inView = useRef(false);
  /** Two projects over each other: `b` comes in over `a`, from below (`way` 1) or from above. Everything that belongs to a project moves by this. */
  const pose = useCallback((a: number, b: number, t: number, way: number) => {
    const l = layers.current, el = section.current; if (!el) return;
    const slot = l[0] === a || l[1] === b ? 0 : l[1] === a || l[0] === b ? 1 : front.current;
    l[slot] = a; if (t) l[1 - slot] = b;
    front.current = t > 0.5 ? 1 - slot : slot;
    seen.current[slot] = true; seen.current[1 - slot] = t > 0;
    [[slot, 1, -30 * t * way, -12 * t * way], [1 - slot, 2, 100 * (1 - t) * way, 100 * (1 - t) * way]].forEach(([i, z, cover, room]) => {
      const canvas = canvases.current[i], wall = rooms.current[i], show = seen.current[i] ? 'inherit' : 'hidden';
      if (canvas) { canvas.style.zIndex = String(z); canvas.style.visibility = show; canvas.style.transform = `translateY(${cover}%)`; }
      if (wall) { wall.style.zIndex = String(z); wall.style.visibility = show; wall.style.transform = `translateY(${z === 1 ? 0 : room}%)`; wall.style.backgroundColor = COLOURS[l[i]][3]; }
    });
    el.querySelectorAll<HTMLElement>('.work-reel').forEach((reel) => Array.from(reel.children as HTMLCollectionOf<HTMLElement>).forEach((item, i) => {
      const at = i === a ? -t * way : i === b && t ? (1 - t) * way : null;
      item.style.visibility = at === null ? 'hidden' : 'inherit';
      if (at !== null) item.style.transform = `translateY(${at * 100}%)`;
    }));
  }, []);
  const choose = useCallback((index: number, now = false) => {
    if (chosen.current === index || galleryOpen.current) return;
    const way = index > chosen.current ? 1 : -1, from = layers.current[front.current], s = strip.current;
    chosen.current = index;
    slide.current?.kill();
    if (from !== index && !reduced.current && !now) {
      if (!pointer.current.over) { pointer.current.x = -way * 0.8; pointer.current.hover = 1; } // the new one turns into place
      s.picking = true;
      const move = { t: 0 };
      slide.current = gsap.to(move, { t: 1, duration: 0.75, ease: 'power4.out', onUpdate: () => pose(from, index, Math.max(0.001, move.t), way), onComplete: () => { s.picking = false; s.at = index; pose(index, index + 1, 0, 1); } });
    } else { s.picking = false; s.at = index; pose(index, index + 1, 0, 1); }
    setActive(index);
  }, [pose]);
  useLayoutEffect(() => {
    // Looked up from here: a ref of the parent's is still empty when this runs for the first time.
    const el = section.current, track = el?.closest<HTMLElement>('.hero-scroll-track');
    if (!el || !track) return;
    const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
    reduced.current = reducedQuery.matches;
    if (reduced.current) {
      const observer = new IntersectionObserver(entries => { inView.current = entries.some(entry => entry.isIntersecting); });
      observer.observe(el);
      return () => { observer.disconnect(); inView.current = false; };
    }
    // Skills lies under About, and comes up while that gets smaller (src/about/game.ts shows it).
    const skillsStart = ABOUT.card[0] + 0.12, skillsOpen = SECTION_AT.skills, workReady = SECTION_AT.work;
    const total = workReady + WORK_RANGE;
    let bridge: ReturnType<typeof addSkills> | undefined;
    let disposed = false, measured = () => {};
    // The colour of the first project is drawn out of its card while that is still flying, corner by corner like cloth, until it covers the skills.
    const spread = (pose: { x: number; y: number; width: number; angle: number }, time: number) => {
      const walls = el.querySelector<HTMLElement>('.work-rooms'), slot = coverSlot.current; if (!walls || !slot) return;
      const t = gsap.utils.clamp(0, 1, (time - 8.35) / 2.25), soft = gsap.parseEase('power2.inOut');
      walls.style.visibility = t > 0 ? 'inherit' : 'hidden';
      slot.style.setProperty('--lift', t.toFixed(3));
      if (t >= 1) { walls.style.clipPath = 'none'; return; }
      const W = el.clientWidth, H = el.clientHeight, w = pose.width / 2 - 1, h = w * 1.25, cos = Math.cos(pose.angle), sin = Math.sin(pose.angle);
      const corners = [[-1, -1, 0.28], [1, -1, 0], [1, 1, 0.3], [-1, 1, 0.5]].map(([a, b, late]) => {
        const k = soft(gsap.utils.clamp(0, 1, t * 1.5 - late)), x = pose.x + a * w * cos - b * h * sin, y = pose.y + a * w * sin + b * h * cos;
        return [x + ((a > 0 ? W + 2 : -2) - x) * k, y + ((b > 0 ? H + 2 : -2) - y) * k, k];
      });
      const points: string[] = [];
      corners.forEach(([x, y, k], i) => {
        const [x2, y2, k2] = corners[(i + 1) % 4], pull = 0.16 * Math.sin(Math.PI * Math.min(1, (k + k2) / 2));
        for (let n = 0; n < 12; n++) { const s = n / 12, inwards = Math.sin(Math.PI * s) * pull, px = x + (x2 - x) * s, py = y + (y2 - y) * s; points.push(`${(px + (pose.x - px) * inwards).toFixed(1)}px ${(py + (pose.y - py) * inwards).toFixed(1)}px`); }
      });
      walls.style.clipPath = `polygon(${points.join(',')})`;
    };
    const off = inTurn(() => { const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: {
        trigger: track, start: 'top top', end: () => `+=${scrollUnit() * total}`,
        scrub: true, invalidateOnRefresh: true,
        onUpdate: self => {
          const pos = self.progress * total;
          const showCover = pos >= skillsOpen + 2.4 * 7.1 / 11.6;
          el.style.visibility = showCover ? 'visible' : 'hidden';
          el.inert = pos < COVER_FROM;
          for (const part of [side.current, names.current]) if (part) part.inert = pos < WORDS_FROM;
          inView.current = showCover && pos <= total;
          bridge?.setActive(pos >= ABOUT.card[1] - 0.04 && pos < workReady);
          const workProgress = Math.max(0, Math.min(1, (pos - workReady) / WORK_RANGE));
          const s = strip.current, goal = workStripAt(workProgress), { project } = workScrollState(workProgress);
          if (Math.abs(goal - s.goal) > 0.004) s.stirred = performance.now();
          if (goal !== s.goal) s.way = goal > s.goal ? 1 : -1;
          s.goal = goal;
          if (chosen.current !== project && !galleryOpen.current) { chosen.current = project; setActive(project); }
        },
        // Work stays in sight past its own range, until the frame of Services covers it (see tick).
        onLeave: () => { bridge?.setActive(false); },
        onLeaveBack: () => { inView.current = false; bridge?.setActive(false); },
        onEnter: () => { inView.current = true; }, onEnterBack: () => { inView.current = true; }
      }});
      scroll.current = tl.scrollTrigger || null;
      const canvas = skillsCanvas.current, slot = coverSlot.current, mover = coverMover.current;
      if (canvas && slot && mover) {
        const rows = el.querySelectorAll('.work-label-line, .work-intro .work-reel, .work-actions, .work-name-inner');
        bridge = addSkills({ timeline: tl, canvas, slot, mover, rows, onPose: spread, start: skillsStart, shown: ABOUT.card[1] - 0.06, open: skillsOpen, duration: SKILLS_LONG, gsap, ScrollTrigger });
      }
      tl.to({}, { duration: WORK_RANGE }, workReady);
      void opened.then(() => Promise.all([TALL, BOLD].map(font => document.fonts.load(font(20))))).then(() => { if (!disposed) { bridge?.refresh(); measured = whenQuiet(() => 0, [() => ScrollTrigger.refresh()]); } });
    }, track); return () => ctx.revert(); });
    return () => { disposed = true; measured(); bridge?.cleanup(); slide.current?.kill(); scroll.current = null; off(); };
  }, [choose]);
  // The same toys as a list, for whoever wants no motion. Nobody else sees it, so for them it waits.
  const toys = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const print = () => toys.current?.querySelectorAll('canvas').forEach(printIcon); if (reduced.current) { print(); return; }
    let off = () => {}; void opened.then(() => { off = whenQuiet(() => 0, [print]); }); return () => off();
  }, []);
  useEffect(() => {
    // The covers are fetched once the first page is on screen, long before anyone gets here.
    void opened.then(() => { void loadCovers(canvases.current[0]?.width); void loadView(); });
    // What draws the way into a project, and the project's pictures, is set up while somebody looks at Skills or at a cover.
    const callOff = whenQuiet(() => scrollUnit() * SECTION_AT.skills, reduced.current ? [] : [prepare, () => { void loadView().then(() => page?.prepareSheets()); }]);
    const painted = [{ of: -1, at: 0 }, { of: -1, at: 0 }];
    // As many dots as the screen has, so that the thin lines stay sharp.
    const measure = new ResizeObserver(() => canvases.current.forEach((canvas, i) => {
      const width = Math.min(1200, Math.round((coverSlot.current?.offsetWidth || 0) * Math.min(devicePixelRatio || 1, 2)));
      if (canvas && width && canvas.width !== width) { canvas.width = width; canvas.height = Math.round(width * 1.25); painted[i].of = -1; }
    }));
    if (coverSlot.current) measure.observe(coverSlot.current);
    /** The strip of projects, scrolled to `at`. */
    const lay = (at: number) => { const a = Math.floor(at + 0.001); pose(a, a + 1, at - a < 0.001 ? 0 : at - a, 1); };
    lay(strip.current.at);
    const tick = () => {
      if (!inView.current || document.hidden || suspended.current || galleryOpen.current) return;
      if (!reduced.current && document.getElementById('services')?.dataset.under !== 'work') return;
      const s = strip.current, now = performance.now(), dt = now - s.drawn, away = dt > 250; s.drawn = now;
      if (!s.picking && !reduced.current) {
        // The covers follow the scrolling. Once it rests, a cover that is half way finishes its move.
        if (window.scrollY !== s.page) { s.page = window.scrollY; s.paged = now; } // a flick that runs out slowly has not come to rest
        const settling = now - s.stirred > 300 && now - s.paged > 300 && now - mouse.current.moved > 300 && !s.held, before = s.at;
        if (settling && s.goal % 1) {
          // It goes on the way it was going, and the page moves along unseen, so the next scroll starts from there.
          const index = s.way > 0 ? Math.ceil(s.goal) : Math.floor(s.goal), st = scroll.current;
          s.goal = index;
          if (st) cutTo(st.start + scrollUnit() * (SECTION_AT.work + WORK_RANGE * projectScrollProgress(index)));
        }
        const goal = s.goal;
        const from = away ? goal : Math.max(goal - 1, Math.min(goal + 1, s.at)); // a long way off passes no more than one cover
        s.at = goal + (from - goal) * Math.exp(-dt / (settling ? 130 : 50));
        if (Math.abs(s.at - goal) < 0.002) s.at = goal;
        if (s.at !== before || away) lay(s.at);
      }
      const rollGoal = s.picking || reduced.current ? chosen.current : s.at, roll = away || reduced.current ? rollGoal : rollGoal + (s.roll - rollGoal) * Math.exp(-dt / (s.picking ? 110 : 25));
      if (Math.abs(roll - s.roll) > 0.0004) { s.roll = roll; roller.current?.style.setProperty('--roll', String((roll + 0.5) / P.length)); }
      const p = pointer.current; p.x += (p.tx - p.x) * 0.12; p.y += (p.ty - p.y) * 0.12; p.hover += (p.over - p.hover) * 0.11;
      canvases.current.forEach((canvas, i) => {
        if (!canvas || !seen.current[i]) return;
        // The covers never stand still. One that nobody points at is drawn about thirty times a second, which is enough for its slow movement.
        const last = painted[i], still = reduced.current && p.hover < 0.002; if (last.of === layers.current[i] && now - last.at < (still ? 250 : p.hover < 0.002 ? 30 : 15)) return;
        last.of = layers.current[i]; last.at = now;
        paint(canvas, layers.current[i], reduced.current ? 0 : artSeconds(), p.x, p.y, p.hover);
      });
    };
    gsap.ticker.add(tick);
    const menu = (event: Event) => { suspended.current = (event as CustomEvent<boolean>).detail; };
    const wheel = () => { mouse.current.moved = performance.now(); };
    // A finger on the screen, or a hand on the scroll rail, still decides for itself.
    const hold = () => { strip.current.held = true; }, release = () => { strip.current.held = false; strip.current.stirred = performance.now(); };
    const holds = [['touchstart', hold], ['mousedown', hold], ['touchend', release], ['touchcancel', release], ['mouseup', release], ['blur', release]] as const;
    holds.forEach(([name, fn]) => window.addEventListener(name, fn, { passive: true }));
    window.addEventListener('wheel', wheel, { passive: true }); window.addEventListener('portfolio-menu', menu);
    return () => { callOff(); measure.disconnect(); gsap.ticker.remove(tick); holds.forEach(([name, fn]) => window.removeEventListener(name, fn)); window.removeEventListener('wheel', wheel); window.removeEventListener('portfolio-menu', menu); clearTimeout(intent.current); clearTimeout(asked.current); };
  }, [pose]);
  const heard = useRef(active);
  useEffect(() => { if (heard.current === active) return; heard.current = active; if (inView.current && !galleryOpen.current) effects.step(active); }, [active]);
  // The first picture of the project that is looked at is fetched beforehand: its cover turns into it.
  const firsts = useRef<Record<number, { there: boolean }>>({});
  const fetchFirst = (index: number) => firsts.current[index] ||= (() => {
    const mark = { there: false };
    void Object.assign(new Image(), { src: firstPicture(P[index][0]) }).decode().catch(() => {}).then(() => { mark.there = true; });
    return mark;
  })();
  useEffect(() => { const wait = setTimeout(() => { if (inView.current) fetchFirst(active); }, 200); return () => clearTimeout(wait); }, [active]);
  const point = (e: React.PointerEvent<HTMLButtonElement>) => {
    const p = pointer.current, box = e.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, 2 * (e.clientX - box.left) / box.width - 1));
    const y = Math.max(-1, Math.min(1, 2 * (e.clientY - box.top) / box.height - 1));
    const tx = Math.round(x * 12) / 12; if (!p.over) effects.over(chosen.current); else if (tx !== p.tx) effects.turned(chosen.current, tx);
    p.tx = tx; p.ty = y; p.over = 1; // a cover has twelve pictures to each side, and comes to rest on one of them
    if (p.down && Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > 6) p.dragged = true;
  };
  /** The mouse and the scroll wheel share one place in the list: picking a name also moves the page there, so scrolling goes on from it. */
  const pick = (index: number) => {
    if (galleryOpen.current) return;
    const st = scroll.current, change = index !== chosen.current;
    choose(index); // first, so that the jump of the page finds it chosen
    if (st && change) cutTo(st.start + scrollUnit() * (SECTION_AT.work + WORK_RANGE * projectScrollProgress(index)));
  };
  const hover = (e: React.PointerEvent, index: number) => {
    clearTimeout(intent.current); if (asked.current) return;
    const last = mouse.current, dx = e.clientX - last.x, dy = e.clientY - last.y, still = Math.abs(dx) + Math.abs(dy) < 2, leaving = dx < 0 && -dx > Math.abs(dy) * 0.5; // on the way to the picture, not choosing
    last.x = e.clientX; last.y = e.clientY;
    if (e.pointerType !== 'mouse' || still || leaving || index === chosen.current || performance.now() - last.moved < 180) return;
    intent.current = window.setTimeout(() => { fetchFirst(index); pick(index); }, 110); // names that are only crossed do not count
  };
  /** A project that is only just being chosen comes into its place first, at its own pace, and then opens. A picture that is still loading gets a moment too. */
  const away = (gone: boolean) => { section.current?.toggleAttribute('data-away', gone); }; // the words beside the cover
  const openGallery = (since = performance.now()) => {
    clearTimeout(intent.current); clearTimeout(asked.current); asked.current = 0;
    if (galleryOpen.current) return;
    // Clicked while the cover was still on its way: that ends first, and so does the opening if somebody scrolls off instead.
    const st = scroll.current, place = st ? st.start + scrollUnit() * SECTION_AT.work : 0, short = place - window.scrollY, waited = performance.now() - since;
    origin.current = null;
    if (waited > 5000 || short > 2 && waited > 1500) { arriving.current = false; away(false); return; }
    const move = slide.current, late = !reduced.current && performance.now() - since < 350, sliding = move?.isActive() && move.progress() < 0.5; // by then it is all but there
    // The words stay until the cover has landed, and then go at once. The project is set up behind that, which takes a slow phone a moment.
    if (!sliding && !reduced.current) away(true);
    void loadView();
    if (short > 2 && !arriving.current) { arriving.current = true; glideTo(place + 2, Math.min(.6, .22 + short / scrollUnit())); }
    if (short > 2 || sliding || !page || (late && !fetchFirst(chosen.current).there)) { asked.current = window.setTimeout(() => openGallery(since), 16); return; }
    arriving.current = false; galleryTrigger.current = document.activeElement as HTMLElement; galleryOpen.current = true;
    // An entry of its own: the back button returns to the page. It keeps its place by itself.
    window.history.pushState({ project: true }, '');
    effects.project(true);
    const open = () => { setOpenProject(chosen.current); announce(); };
    if (reduced.current) open(); else requestAnimationFrame(() => setTimeout(open));
  };
  /** A click on a name whose cover is not even on its way. It does not slide in first: the project unfolds out of the name, over everything, and the page underneath follows unseen. */
  const openName = (index: number, button: HTMLElement) => {
    if (galleryOpen.current) return;
    if (reduced.current || index === chosen.current || !page) { pick(index); openGallery(); return; }
    clearTimeout(intent.current); clearTimeout(asked.current); asked.current = 0; arriving.current = false; away(false);
    fetchFirst(index); galleryTrigger.current = button; galleryOpen.current = true;
    origin.current = { name: button.querySelector<HTMLElement>('.work-name')!, covered: () => { origin.current = null; follow(index); away(true); } };
    window.history.pushState({ project: true }, '');
    effects.project(true);
    setOpenProject(index); announce();
  };
  const cover = useCallback(() => { const slot = coverSlot.current; return slot?.offsetWidth ? { slot, away } : null; }, []);
  /** The page underneath goes to the project that was looked at last. */
  const follow = useCallback((index: number) => {
    const st = scroll.current, change = index !== chosen.current, open = galleryOpen.current;
    galleryOpen.current = false; choose(index, true); galleryOpen.current = open;
    if (st && (change || window.scrollY < st.start + scrollUnit() * SECTION_AT.work)) cutTo(st.start + scrollUnit() * (SECTION_AT.work + WORK_RANGE * projectScrollProgress(index)));
  }, [choose]);
  const leaveGallery = useCallback((index: number) => {
    galleryOpen.current = false; effects.project(false);
    if (origin.current) origin.current = null; // called back before it covered the page: that stays as it is
    else follow(index); // the project shrinks onto its cover, so that is there already
  }, [follow]);
  const closedGallery = useCallback(() => { setOpenProject(null); away(false); announce(); requestAnimationFrame(() => (galleryTrigger.current?.isConnected ? galleryTrigger.current : document.querySelector<HTMLElement>('.work-actions button'))?.focus({ preventScroll: true })); }, []);
  return <>
    <section className="skills-static" id="skills" aria-label="Design toolkit"><h2>What&apos;s in my design toolkit?</h2><ul ref={toys}>{skillNames.map((name) => <li key={name}><canvas width={240} height={240} aria-hidden="true" /><span>{name}</span></li>)}</ul></section>
    <div ref={skillsLayer} className="skills-layer" aria-hidden="true"><canvas ref={skillsCanvas} className="skills-canvas" /></div>
    <section className={`selected-work ${openProject === null ? '' : 'has-project'}`} ref={section} id="work" aria-label="Work" style={{ '--name': COLOURS[active][4] } as React.CSSProperties}>
      <div className="work-rooms" aria-hidden="true">{[0, 1].map((i) => <div key={i} className="work-room" ref={(el) => { rooms.current[i] = el; }} />)}</div>
      <div className="work-label work-mask"><p className="work-label-line">03 &nbsp; / &nbsp; WORK</p></div>
      <div className="work-side" ref={side}>
        <p className="work-said" aria-live="polite">{`${P[active][0]}, ${P[active][3]}, ${P[active][1]}. ${STUDIES[P[active][0]].study.line}`}</p>
        <div className="work-intro" aria-hidden="true">
          <div className="work-reel is-type">{P.map((project) => <p key={project[0]}>{project[3]}<span>{project[1]}</span></p>)}</div>
          <div className="work-reel is-line">{P.map((project) => <p key={project[0]}>{STUDIES[project[0]].study.line}</p>)}</div>
        </div>
        <div className="work-actions"><button className="work-open" onClick={() => openGallery()}>View project <i aria-hidden="true">↗</i></button></div>
      </div>
      <div className="work-art-column"><div className="work-cover-slot" ref={coverSlot}><div className="work-cover-mover" ref={coverMover}><button type="button" className="work-art-button" aria-label={`View ${P[active][0]} project`} onPointerDown={(e) => { if (e.button !== 0) return; const p = pointer.current; p.down = true; p.dragged = false; p.startX = e.clientX; p.startY = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); point(e); }} onPointerMove={(e) => point(e)} onPointerUp={() => { pointer.current.down = false; }} onPointerCancel={() => { const p = pointer.current; p.down = false; p.tx = p.ty = p.over = 0; }} onPointerLeave={() => { pointer.current.tx = pointer.current.ty = pointer.current.over = 0; }} onClick={() => { if (!pointer.current.dragged) openGallery(); }}>
        {[0, 1].map((i) => <canvas key={i} ref={(el) => { canvases.current[i] = el; }} width={960} height={1200} aria-hidden="true" />)}
      </button></div></div></div>
      <ul className="only-read">{P.flatMap(([name]) => STUDIES[name].study.links.filter(([, href]) => href.endsWith('/index.html')).map(([label, href]) => <li key={href}><a href={href.replace('index.html', '')} tabIndex={-1}>{`${name}: ${label}`}</a></li>))}</ul>
      <nav className="work-projects" aria-label="Select a project" ref={names}>
        {/* Portrait screens turn this list into a wheel that keeps the current name level with the artwork. */}
        <div className="work-roller" ref={roller} style={{ '--roll': 0.5 / P.length } as React.CSSProperties}>
          {P.map((project, i) => <div className="work-mask" key={project[0]} style={{ '--d': Math.abs(i - active) } as React.CSSProperties}><div className="work-name-inner"><button className={`work-project ${active === i ? 'is-active' : ''}`} aria-current={active === i ? 'true' : undefined} onPointerMove={(e) => hover(e, i)} onPointerLeave={() => clearTimeout(intent.current)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) pick(i); }} onClick={(e) => openName(i, e.currentTarget)}><span className="work-marker" /><span className={project[0].length > 10 ? 'work-name is-long' : 'work-name'}>{project[0]}</span></button></div></div>)}
        </div>
      </nav>
    </section>
    {openProject !== null && page && <page.ProjectView first={openProject} cover={cover} origin={origin.current} onLeave={leaveGallery} onClosed={closedGallery} />}
  </>;
}
