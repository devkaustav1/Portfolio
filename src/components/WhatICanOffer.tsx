import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PART2_FALL, PART2_STAGES, SERVICES_STAGES } from '../config/motion';
import { FIRST, TOUCHDOWN } from '../closing/city';
import { createEnding, type Ending } from '../closing/ending';
import { Closing } from './Closing';
import { drawServiceDemo } from '../services/serviceArt.js';
import { createHands } from '../services/hands';
import { effects } from '../core/effects';
import { SECOND_FALL, places } from '../core/stops';
import { remeasure, sectionTop } from '../core/smoothScroll';
import { inTurn } from '../core/turns';
gsap.registerPlugin(ScrollTrigger);

/** Length of the opening scene, in timeline seconds. */
const INTRO = 4.1;

const SCENES = [
  { title: 'DESIGN', hint: 'Pull it out', detail: 'UI & UX design for mobile apps.', request: 'Can you make it pop?', reply: 'Popped.', color: '#2335fa' },
  { title: 'BUILD', hint: 'Stretch it', detail: 'Responsive websites from frame to screen.', request: 'Can you make it 69.69% bigger?', reply: 'Precisely.', color: '#ff9cc2' },
  { title: 'MOVE', hint: 'Roll it', detail: 'Motion design and microinteractions.', request: 'Faster, but also slower?', reply: 'Physics has been notified.', color: '#ffd644' },
  { title: 'BRAND', hint: 'Make it bigger', detail: 'Visual identities and brand systems.', request: 'Can we make the logo bigger?', reply: 'I think they can see it now.', color: '#cdf53c' },
];
function Cursor({ person }: { person: 'Client' | 'Kaustav' }) {
  return <span className={`services-cursor ${person === 'Client' ? 'client' : 'designer'}`} aria-hidden="true"><svg viewBox="0 0 36 43"><path d="M2 2 12 39 19 25 33 22Z" /></svg><span>{person}</span></span>;
}
const Letters = ({ text }: { text: string }) => <>{Array.from(text).map((letter, i) => <em key={i}>{letter === ' ' ? '\u00a0' : letter}</em>)}</>;
function Message({ person, text, color }: { person: 'Client' | 'Kaustav'; text: string; color?: string }) {
  return <div data-cursor="Throw me" className={`services-message ${person === 'Client' ? 'is-client' : 'is-designer'}`} style={{ '--speaker': color || (person === 'Client' ? '#f43c29' : '#2335fa') } as React.CSSProperties}><div className="services-message-head"><span className="services-avatar">{person[0]}</span><strong>{person}</strong></div><p>{text}</p><Cursor person={person} /></div>;
}
/** Whoever asked for no motion gets the end as an ordinary section, without the fall. */
function useStill() {
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)'), update = () => setStill(query.matches);
    query.addEventListener('change', update); return () => query.removeEventListener('change', update);
  }, []);
  return still;
}

export function WhatICanOffer() {
  const still = useStill();
  const sheet = useRef<HTMLDivElement>(null);
  /** The second fall and the city that it ends in: where they are drawn, the frame that the scrolling is on, and the footer. */
  const view = useRef<HTMLDivElement>(null), fall = useRef({ frame: FIRST }), footer = useRef<HTMLElement>(null), anchor = useRef<HTMLDivElement>(null), ending = useRef<Ending | null>(null);
  const root = useRef<HTMLElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const demos = useRef(SCENES.map(() => ({ progress: 0.2 })));
  const active = useRef(false);
  const suspended = useRef(false);
  useLayoutEffect(() => inTurn(() => {
    const el = root.current; if (!el) return;
    const mm = gsap.matchMedia();
    mm.add({ reduce: '(prefers-reduced-motion: reduce)', motion: '(prefers-reduced-motion: no-preference)' }, (context) => {
      const reduce = !!context.conditions?.reduce;
      const stages = gsap.utils.toArray<HTMLElement>('.services-stage', el);
      gsap.set(stages, { autoAlpha: 0 });
      gsap.set('.services-heading-inner', { y: 0, yPercent: 115 });
      // Every room is a frame that Kaustav draws and pulls over the whole screen: the first one over Work, the next ones
      // over the room before. The first one covers Work and then settles as a panel on the page, where the others follow it.
      const frames = SCENES.map(() => ({ draw: 0, grow: 0, hand: 0 })), end = { page: 0, over: 0 };
      const box = el.querySelector<HTMLElement>('.services-box')!, size = box.querySelector('b')!, hand = el.querySelector<HTMLElement>('.services-hand')!;
      const boards = [el.querySelector<HTMLElement>('.services-board')!, ...stages.slice(1)];
      let sized = '';
      const heard = frames.map(() => 0);
      const paint = () => {
        // Taking the corner of a frame, and letting go of it, can be heard.
        if (!reduce) frames.forEach((frame, i) => { const stage = frame.grow >= 1 ? 2 : frame.draw > 0 ? 1 : 0; if (stage === heard[i]) return; if (stage === 1) effects.grab(); else if (stage === 2) effects.snap(i); heard[i] = stage; });
        const w = el.clientWidth, h = sheet.current!.clientHeight, tall = h > w;
        // The panel: under the line with the title and the menu button (--bar-y in global.css), above the large number.
        const bar = Math.min(30, Math.max(16, h * .028)) + (w <= 820 ? 26 : 34), full = [-6, -6, w + 6, h + 6];
        const room = [w * (tall ? .05 : .018), Math.max(h * (tall ? .09 : .11), bar + 30), w * (tall ? .95 : .982), h * .83];
        if (sized !== `${w} ${h}`) { sized = `${w} ${h}`; el.style.setProperty('--room-top', `${room[1]}px`); el.style.setProperty('--room-height', `${room[3] - room[1]}px`); }
        const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
        const cut = (node: HTMLElement, r: number[]) => { node.style.clipPath = `inset(${r[1]}px ${w - r[2]}px ${h - r[3]}px ${r[0]}px)`; };
        const from = tall ? [w * .16, h * .4] : [w * .54, h * .36];
        const rects = frames.map((frame, i) => mix(mix([...from, ...from], [...from, w * (tall ? .84 : .9), h * (tall ? .72 : .78)], frame.draw), i ? room : full, frame.grow));
        const covered = reduce || frames[0].grow >= 1;
        el.style.backgroundColor = covered ? '' : 'transparent';
        el.style.pointerEvents = covered ? '' : 'none';
        // The menu button dresses for what lies under it: Work, a room, or the page.
        const under = !covered && !(rects[0][1] < 40 && rects[0][2] > w - 40) ? 'work' : end.page < .5 ? 'board' : '';
        if (el.dataset.under !== under) { el.dataset.under = under; window.dispatchEvent(new Event('services-under')); }
        boards[0].style.visibility = !end.over && (frames[0].draw > 0 || reduce) ? 'visible' : 'hidden';
        const first = mix(full, room, end.page);
        cut(stages[0], first);
        if (reduce) { cut(boards[0], first); stages.slice(1).forEach((stage) => cut(stage, room)); }
        else boards.forEach((board, i) => cut(board, i || end.page === 0 ? rects[i] : first));
        // The frame that is being pulled, and his cursor at its corner.
        let now = -1; frames.forEach((frame, i) => { if (frame.hand > 0 || (frame.draw > 0 && frame.grow < 1)) now = i; });
        const drawn = !reduce && now >= 0 && frames[now].draw > 0 && frames[now].grow < 1, r = rects[Math.max(0, now)];
        box.style.visibility = drawn ? 'visible' : 'hidden';
        if (drawn) {
          box.style.transform = `translate(${r[0]}px, ${r[1]}px)`; box.style.width = `${r[2] - r[0]}px`; box.style.height = `${r[3] - r[1]}px`;
          size.textContent = `${Math.round(Math.min(w, r[2] - r[0]))} × ${Math.round(Math.min(h, r[3] - r[1]))}`;
        }
        const away = now < 0 ? 1 : 1 - frames[now].hand;
        hand.style.visibility = !reduce && away < 1 ? 'visible' : 'hidden';
        hand.style.transform = `translate(${r[2] + w * .35 * away}px, ${r[3] + h * .5 * away}px)`;
      };
      // The footer is shared by all scenes. Each slot stacks its four texts, waiting below the frame.
      const slots = gsap.utils.toArray<HTMLElement>('.services-roll', el).map((slot) => Array.from(slot.children));
      // `y: 0` everywhere: GSAP can otherwise re-read the waiting position as pixels and add it twice.
      const place = (yPercent: number) => reduce ? { opacity: yPercent ? 0 : 1 } : { y: 0, yPercent };
      gsap.set(slots.flat(), place(105));
      gsap.set('.services-footer', { autoAlpha: 0 });
      const timeline = gsap.timeline({ scrollTrigger: { trigger: el.parentElement, start: 'top top', end: () => `+=${sheet.current!.clientHeight * (SERVICES_STAGES + (still ? 0 : PART2_STAGES))}`, scrub: reduce ? true : 0.4, invalidateOnRefresh: true, onRefresh: () => paint(),
        onEnter: () => { active.current = true; }, onEnterBack: () => { active.current = true; }, onLeave: () => { active.current = false; }, onLeaveBack: () => { active.current = false; } } });
      timeline.eventCallback('onUpdate', paint);
      timeline.addLabel('servicesIntro', 0);
      const pop = { scale: 0, opacity: 1 }, popped = { scale: 1, duration: 0.4, ease: 'back.out(1.7)' }, gone = { scale: 0, duration: 0.25, ease: 'back.in(1.6)' };
      timeline.set('.services-opening', { autoAlpha: 1 }, 0);
      gsap.set(['.services-pick', '.services-meddler'], { autoAlpha: 0 });
      if (reduce) {
        timeline.fromTo('.services-opening-client', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.1)
          .fromTo('.services-opening-reply', { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.6)
          .set('.services-heading-inner', { yPercent: 0 }, INTRO);
      } else {
        timeline
          // Kaustav drags a frame out over Work and pulls it over the whole screen.
          .fromTo(frames[0], { hand: 0 }, { hand: 1, duration: 0.35, ease: 'power3.out' }, 0)
          .fromTo(frames[0], { draw: 0 }, { draw: 1, duration: 0.6, ease: 'power2.inOut' }, 0.3)
          .fromTo(frames[0], { grow: 0 }, { grow: 1, duration: 0.6, ease: 'power3.inOut' }, 0.95)
          .fromTo('.services-opening-title em', { y: 0, yPercent: 112, rotation: 7 }, { y: 0, yPercent: 0, rotation: 0, duration: 0.5, stagger: 0.035, ease: 'power4.out' }, 1.2)
          .set('.services-opening-title i', { overflow: 'visible' }, 2)
          // The client drops by with a few small changes.
          .fromTo('.services-opening-client', pop, popped, 1.75)
          .set('.services-meddler', { autoAlpha: 1 }, 1.9)
          .fromTo('.services-meddler', { xPercent: 0, x: () => el.clientWidth * .3, y: () => el.clientHeight * -.5 }, { x: 0, y: 0, duration: 0.4, ease: 'power3.out', immediateRender: false }, 1.9)
          .set('.services-pick', { autoAlpha: 1 }, 2.28)
          .fromTo('.services-offer', { scale: 1, rotation: 0, color: '#fffaf0' }, { scale: 1.12, rotation: -7, color: '#ffdd28', duration: 0.5, ease: 'back.out(1.8)', immediateRender: false }, 2.35)
          .fromTo('.services-can', { rotation: 0, y: 0 }, { rotation: -5, y: '-.05em', duration: 0.45, ease: 'back.out(2.4)', immediateRender: false }, 2.45)
          .fromTo('.services-opening-reply', pop, popped, 2.6)
          .call(() => effects.bubble(false), undefined, 1.81).call(() => effects.bubble(true), undefined, 2.66)
          // Undo, the words leave, and the board is the first room.
          .to(['.services-offer', '.services-can'], { scale: 1, rotation: 0, y: 0, color: '#fffaf0', duration: 0.28, ease: 'power3.inOut' }, 3.3)
          .set('.services-pick', { autoAlpha: 0 }, 3.32)
          .to('.services-meddler', { x: () => el.clientWidth * .3, y: () => el.clientHeight * .5, duration: 0.3, ease: 'power2.in' }, 3.3)
          .to('.services-opening .services-request', gone, 3.35).to('.services-opening .services-reply', gone, 3.42)
          .set('.services-opening-title i', { overflow: 'hidden' }, 3.6)
          .to('.services-opening-title em', { yPercent: -112, duration: 0.32, stagger: 0.012, ease: 'power3.in' }, 3.6)
          .to(frames[0], { hand: 0, duration: 0.35, ease: 'power3.in' }, 1.6)
          .fromTo('.services-heading-inner', { yPercent: 115 }, { yPercent: 0, duration: 0.3, ease: 'power3.out', immediateRender: false }, 4);
      }
      // The blue screen settles on the page.
      timeline.fromTo(end, { page: 0 }, { page: 1, duration: reduce ? 0.01 : 0.5, ease: 'power3.inOut' }, reduce ? INTRO : INTRO - 0.3);
      timeline.set('.services-opening', { autoAlpha: 0 }, INTRO).fromTo(end, { over: 0 }, { over: 1, duration: 0.001 }, INTRO);
      stages.forEach((stage, i) => {
        const start = INTRO + i * 2.2;
        const said = i ? 0.72 : 0.08, demo = stage.querySelector('.services-demo');
        // The first scene already rises behind the words that leave: board and room share their blue.
        const early = i || reduce ? 0 : 0.42;
        timeline.addLabel(`serviceDemo0${i + 1}`, start).set(stage, { autoAlpha: 1 }, start - early);
        if (early) timeline.set('.services-board', { backgroundColor: 'transparent' }, start - early);
        if (reduce) timeline.fromTo(stage.querySelector('.services-request'), { opacity: 0 }, { opacity: 1, duration: 0.32 }, start + 0.08);
        else timeline.fromTo(stage.querySelector('.services-request'), pop, popped, start + said).call(() => effects.bubble(false), undefined, start + said + 0.06);
        if (i === 3) {
          const changes = stage.querySelectorAll('.services-brand-message');
          timeline.set(changes[1], { autoAlpha: 0 }, start).set(changes[2], { autoAlpha: 0 }, start)
            .to(changes[0], { autoAlpha: 0, duration: 0.12 }, start + 0.8).to(changes[1], { autoAlpha: 1, duration: 0.12 }, start + 0.8)
            .to(changes[1], { autoAlpha: 0, duration: 0.12 }, start + 1.2).to(changes[2], { autoAlpha: 1, duration: 0.12 }, start + 1.2);
        }
        if (reduce) timeline.fromTo(demo, { opacity: 0 }, { opacity: 1, duration: 0.2 }, start);
        else if (i === 0) timeline.fromTo(demo, { yPercent: 118, rotation: -9 }, { yPercent: 0, rotation: 0, duration: 0.8, ease: 'power3.out' }, start - early);
        else {
          // The new room is drawn over the old one, whose scene makes way.
          timeline.fromTo(frames[i], { hand: 0 }, { hand: 1, duration: 0.2, ease: 'power3.out' }, start - 0.12)
            .fromTo(frames[i], { draw: 0 }, { draw: 1, duration: 0.42, ease: 'power2.inOut' }, start)
            .fromTo(frames[i], { grow: 0 }, { grow: 1, duration: 0.5, ease: 'power3.inOut' }, start + 0.4)
            .to(frames[i], { hand: 0, duration: 0.25, ease: 'power3.in' }, start + 0.95)
            .fromTo(demo, { yPercent: 16, scale: 0.8 }, { yPercent: 0, scale: 1, duration: 0.9, ease: 'power3.out' }, start + 0.1)
            .to(stages[i - 1].querySelector('.services-demo'), { yPercent: -14, scale: 0.86, duration: 0.85, ease: 'power2.in' }, start)
            .set(stages[i - 1], { autoAlpha: 0 }, start + 0.95);
        }
        // Roll the footer: the old text leaves upwards while the new one rises from below.
        if (i === 0) timeline.set('.services-footer', { autoAlpha: 1 }, start + 0.1).fromTo('.services-counter > :not(.services-roll)', place(130), { ...place(0), duration: 0.5, ease: 'power3.out' }, start + 0.2);
        slots.forEach((texts, slot) => {
          const at = start + (reduce || !i ? 0.15 : 0.55) + slot * 0.05;
          const roll = { duration: reduce ? 0.2 : 0.45, ease: reduce ? 'none' : 'power3.inOut', immediateRender: false };
          if (i > 0) timeline.fromTo(texts[i - 1], place(0), { ...place(-105), ...roll }, at);
          timeline.fromTo(texts[i], place(105), { ...place(0), ...roll }, at);
        });
        timeline.to(demos.current[i], { progress: i === 3 ? 3.3 : 3.1, duration: i ? 1.5 : 1.75, ease: 'none' }, start + (i ? 0.55 : 0.1))
          .fromTo(stage.querySelector('.services-reply'), reduce ? { opacity: 0 } : pop, reduce ? { opacity: 1, duration: 0.34 } : popped, start + (i === 3 ? 1.72 : i ? 1.35 : 1.05)).call(() => effects.bubble(true), undefined, start + (i === 3 ? 1.72 : i ? 1.35 : 1.05) + 0.06);
        if (i < stages.length - 1) {
          timeline.to(stage.querySelectorAll('.services-request, .services-reply'), reduce ? { opacity: 0, duration: 0.3 } : { ...gone, stagger: 0.06 }, start + 1.92);
        }
        if (reduce && i < stages.length - 1) timeline.to(stage, { autoAlpha: 0, duration: 0.2 }, start + 2.2);
      });
      // The page with the last room on it goes on falling.
      const last = timeline.duration();
      timeline.to({}, { duration: 0.5 }, last).addLabel('servicesEnd');
      if (!still) {
        // The fall continues in the same place. Services keeps its pace: one stage of scrolling
        // stays worth the same amount of timeline.
        const at = timeline.duration(), length = at / SERVICES_STAGES * PART2_STAGES;
        timeline.to({}, { duration: length }, at);
        timeline.addLabel('part2', at)
          .fromTo(fall.current, { frame: FIRST }, { frame: TOUCHDOWN, duration: length * PART2_FALL / PART2_STAGES, ease: 'none', immediateRender: false }, at)
          .addLabel('contact', at + length);
      }
      // Where its scenes stand complete: the words on the board, which is where the menu lands too, and each service once both have had their say.
      const st = timeline.scrollTrigger!, when = (time: number) => st.start + (st.end - st.start) * time / timeline.duration();
      places.services = () => [sectionTop('services'), ...stages.map((_, i) => when(INTRO + i * 2.2 + [1.5, 1.8, 1.8, 2.3][i]))];
      places.fall = () => still ? [] : SECOND_FALL.map((frame) => { const from = timeline.labels.part2, all = timeline.duration() - from; return when(from + all * PART2_FALL / PART2_STAGES * (frame - FIRST) / (TOUCHDOWN - FIRST)); });
      places.contact = () => sectionTop('contact');
      return () => { active.current = false; fall.current.frame = FIRST; places.services = places.fall = () => []; };
    }, el);
    return () => mm.revert();
  }), [still]);
  useEffect(() => inTurn(() => {
    const scene = ending.current = createEnding({ view: view.current!, page: still ? null : sheet.current, footer: footer.current!, anchor: anchor.current! }, () => fall.current.frame, still);
    // The lines of the footer may break differently once its typefaces are there.
    let live = true; void document.fonts.ready.then(() => { if (live) remeasure(); });
    return () => { live = false; scene.destroy(); ending.current = null; };
  }), [still]);
  useEffect(() => {
    let seconds = 0, previous = performance.now(), lastDraw = 0;
    const reached = [0, 0, 0, 0];
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), hands = createHands(root.current!, () => calm.matches);
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - previous) / 1000); previous = now;
      if (!active.current || suspended.current || document.hidden) return;
      if (!calm.matches) seconds += dt;
      hands.update(dt);
      // Under the mouse the pictures move as smoothly as it does.
      if (now - lastDraw < 33 && !hands.busy()) return;
      lastDraw = now;
      canvases.current.forEach((canvas, i) => {
        if (!canvas || !canvas.isConnected) return;
        const stage = canvas.closest<HTMLElement>('.services-stage');
        if (!stage || getComputedStyle(stage).visibility === 'hidden') return;
        const context = canvas.getContext('2d'); if (!context) return;
        const at = Math.floor(drawServiceDemo(context, i, seconds, demos.current[i].progress, hands.list[i]) * 7.99);
        if (at !== reached[i]) { if (at && (at > reached[i] || hands.list[i].near > 0.3)) effects.block(at); reached[i] = at; }
      });
    };
    gsap.ticker.add(tick);
    const menu = (event: Event) => { suspended.current = (event as CustomEvent<boolean>).detail; };
    window.addEventListener('portfolio-menu', menu);
    return () => { gsap.ticker.remove(tick); hands.destroy(); window.removeEventListener('portfolio-menu', menu); };
  }, []);
  return <><div className="services-track" style={{ '--stages': SERVICES_STAGES + (still ? 0 : PART2_STAGES) } as React.CSSProperties}><section className="services-section" id="services" ref={root} aria-label="Services">
    {!still && <div className="closing-view" ref={view} />}
    <div className="services-sheet" ref={sheet}>
    <div className="services-heading-mask"><h2 className="services-heading-inner">04 &nbsp; / &nbsp; SERVICES</h2></div>
    <div className="services-opening">
      <div className="services-board">
        <p className="services-opening-title" aria-hidden="true"><i className="services-what"><Letters text="WHAT I" /></i><i className="services-can"><Letters text="CAN" /></i><i className="services-offer"><Letters text="OFFER" /><span className="services-pick"><u /><u /><u /><u /></span><span className="services-meddler"><Cursor person="Client" /></span></i></p>
        <div className="services-chat"><div className="services-request services-opening-client"><Message person="Client" text="Just a few small changes…" /></div><div className="services-reply services-opening-reply"><Message person="Kaustav" text="How small?" /></div></div>
      </div>
    </div>
    {SCENES.map((scene, i) => <div className="services-stage" key={scene.title} style={{ backgroundColor: scene.color }}>
      <div className="services-chat"><div className="services-request">{i === 3 ? <><div className="services-brand-message"><Message person="Client" text={scene.request} /></div><div className="services-brand-message services-brand-alternate"><Message person="Client" text="Bigger." /></div><div className="services-brand-message services-brand-alternate"><Message person="Client" text="BIGGER." /></div></> : <Message person="Client" text={scene.request} />}</div><div className="services-reply"><Message person="Kaustav" text={scene.reply} color="#2335fa" /></div></div>
      <button type="button" className="services-demo" data-cursor={scene.hint} aria-label={`${scene.title}: ${scene.detail} Play with the demonstration`}><canvas width={1100} height={1100} ref={(el) => { canvases.current[i] = el; }} aria-hidden="true" /></button>
    </div>)}
    <div className="services-tools" aria-hidden="true"><div className="services-box"><u /><u /><u /><u /><b /></div><div className="services-hand"><Cursor person="Kaustav" /></div></div>
    <div className="services-footer">
      <div className="services-counter" aria-hidden="true"><span className="services-roll">{SCENES.map((scene, i) => <span key={scene.title}>0{i + 1}</span>)}</span><span>/</span><small>04</small></div>
      <div className="services-name-inner"><div className="services-roll">{SCENES.map((scene) => <h3 key={scene.title} aria-label={scene.title}><span aria-hidden="true"><Letters text={scene.title} /></span></h3>)}</div><div className="services-roll">{SCENES.map((scene) => <p key={scene.title}>{scene.detail}</p>)}</div></div>
    </div>
    </div>
    {!still && <Closing ref={footer} taken={() => ending.current?.jump()} ask={(trick) => { ending.current?.ask?.(trick); }} />}
  </section></div>
  {still && <section className="closing-still" aria-label="Contact"><div className="closing-view" ref={view} /><Closing ref={footer} /></section>}
  <div className="closing-anchor" id="contact" ref={anchor} /></>;
}
