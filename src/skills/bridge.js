import { createSkills } from './skills.js';
import { effects } from '../core/effects';
import { guests } from '../stage/projector';

// The host's timeline and canvas share viewport coordinates with the real cover.
export function addSkills({ timeline, canvas, slot, mover, rows, onPose, start, shown, open, duration, gsap, ScrollTrigger }) {
  const scene = createSkills(canvas);
  const state = { entry: 0, time: 0 };
  let lit = -1, rooms = 0, hot = -1, touched = 0, painted = -1;
  let target, idle = 0, running = false, hidden = document.hidden, menuOpen = false;
  function measure() {
    scene.resize();
    // The page of Skills may still be on its way up: what counts is where it will lie.
    const a = canvas.closest('.hero-stage').getBoundingClientRect(), b = slot.getBoundingClientRect();
    target = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, width: b.width };
  }
  function draw() {
    if (!target || !target.width) return;
    painted = gsap.ticker.frame;
    const pose = scene.render({ ...state, target, idle });
    gsap.set(mover, { x: pose.x - target.x, y: pose.y - target.y, scale: pose.width / target.width, rotation: pose.angle * 180 / Math.PI, opacity: state.time >= 7.1 ? 1 : 0 });
    onPose?.(pose, state.time);
  }
  // What each card would have you do, for the cursor's tag.
  const VERBS = ['Design', 'Retouch', 'Animate', 'Collect', 'Brand', 'Move', 'Play', 'Build', 'Tap', 'Write', 'Code', 'Engineer', 'Combine', 'Analyse'];
  /** Every pair of letters that lights up has its note, and every new colour rises with a swell. */
  function sound() {
    const now = scene.lit(), risen = scene.rooms();
    if (now !== lit) { if (now >= 0 && (lit >= 0 || !now)) effects.lit(now); lit = now; }
    if (risen !== rooms) { if (risen > rooms && lit >= 0) effects.room(risen - 1); rooms = risen; }
  }
  function tell() {
    if (scene.hot() === hot) return;
    hot = scene.hot();
    if (hot >= 0) effects.card(hot);
    window.dispatchEvent(new CustomEvent('cursor-label', { detail: hot < 0 ? '' : VERBS[hot] }));
  }
  function aim(event) {
    const free = running && !menuOpen && event.target instanceof Element && !event.target.closest('button, a, .scroll-rail, .global-menu-shell, .page-transition');
    const box = canvas.getBoundingClientRect();
    scene.point(event.clientX - box.left, event.clientY - box.top, free);
    return free;
  }
  const move = event => { if (event.pointerType === 'mouse' && (running || hot >= 0)) aim(event); };
  const away = () => scene.point(0, 0, false);
  // A click spins the card. On a touch screen the same tap also plays its hover for a moment.
  const click = event => {
    if (!running || !aim(event)) return;
    draw(); if (scene.hot() >= 0) effects.spin(scene.hot()); scene.poke();
    if (event.pointerType !== 'mouse') { clearTimeout(touched); touched = setTimeout(away, 1600); }
  };
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('mouseleave', away);
  window.addEventListener('click', click);
  const at = t => open + duration * t / 11.6;
  timeline.addLabel('skillsIn', start)
    .fromTo(state, { entry: 0 }, { entry: 1, duration: shown - start, ease: 'none', onUpdate: draw }, start)
    .addLabel('skills', open)
    .fromTo(state, { time: 0 }, { time: 11.6, duration, ease: 'none', onUpdate: draw }, open)
    .addLabel('skillsToWork', at(7.1)).addLabel('workReady', at(11.6));
  // Hide the text for the whole flight. A from-value alone is undone when ScrollTrigger refreshes.
  timeline.set(rows, { y: 0, yPercent: 110, opacity: 0 }, start);
  timeline.fromTo(rows, { y: 0, yPercent: 110, opacity: 0 }, { y: 0, yPercent: 0, opacity: 1, duration: duration * .055, stagger: { amount: duration * .05 }, ease: 'power3.out' }, at(10.2));
  function refresh() { measure(); draw(); }
  function tick() { if (running && !hidden && !menuOpen && state.entry > 0 && state.time < 11.6) { idle += .012; if (painted !== gsap.ticker.frame) draw(); } sound(); tell(); }
  function visibility() { hidden = document.hidden; }
  guests.draw = (w, t) => { if (state.entry > 0 && state.time < 11.6) scene.toys(w, t); };
  measure(); draw();
  ScrollTrigger.addEventListener('refresh', refresh);
  const menu = event => { menuOpen = event.detail; if (menuOpen) away(); };
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('portfolio-menu', menu);
  gsap.ticker.add(tick);
  return { refresh, setActive(value) { if (running && !value) { away(); draw(); } running = value; }, cleanup() { guests.draw = null; clearTimeout(touched); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('mouseleave', away); window.removeEventListener('click', click); ScrollTrigger.removeEventListener('refresh', refresh); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('portfolio-menu', menu); gsap.ticker.remove(tick); } };
}
