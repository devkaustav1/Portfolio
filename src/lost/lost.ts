import '../styles/fonts.css';
import '../styles/global.css';
import './lost.css';
import { effects, play } from '../core/effects';
import { startControls } from '../core/controls';
import { STAND, TALL, createJumper, type Pose } from '../core/jumper';

/**
 * The 404 page. The zero is a hole, and he falls into it, comes in again at the top and falls
 * into it once more. He can be caught and thrown.
 */
const POSES: Partial<Pose>[] = [
  { lean: -4, head: -12, thigh: 40, knee: 20, backThigh: -34, backKnee: 26, arm: 150, elbow: 10, watchArm: -140, watchElbow: -10 },
  // Head first.
  { lean: 0, head: 4, thigh: 4, knee: 6, backThigh: -6, backKnee: 10, arm: 170, elbow: 4, watchArm: -172, watchElbow: -4 },
  // Looking around.
  { lean: 12, head: 20, face: -1, thigh: 26, knee: 40, backThigh: -10, backKnee: 34, arm: 96, elbow: 70, watchArm: -20, watchElbow: -20 },
  { lean: -4, head: -8, thigh: 52, knee: 12, backThigh: -52, backKnee: 10, arm: 118, elbow: 10, watchArm: -118, watchElbow: -10 },
  // Bored: checks his watch, legs crossed.
  { head: 8, face: -1, thigh: 6, knee: 4, backThigh: 18, backKnee: 30, arm: -10, elbow: 30, watchArm: -66, watchElbow: -88 },
  // Cannonball.
  { lean: 58, head: 22, thigh: 122, knee: 124, backThigh: 114, backKnee: 120, arm: 62, elbow: 40, watchArm: 40, watchElbow: 50 },
  // Sitting back, as in an armchair.
  { lean: -30, head: -4, thigh: 84, knee: 80, backThigh: 70, backKnee: 20, arm: -40, elbow: 100, watchArm: -60, watchElbow: 100 }
];
const TURNS = [180, 0, 60, 460, 0, 620, -14], START = [0, 180, 0, 0, 0, 0, 0], FLAIL = [1, 0, 0.25, 0.5, 0, 0, 0];
const LINES = [
  'The page you wanted fell through here. He went in after it.',
  'No luck. He is having another look.',
  'He says it was here a minute ago.',
  'You can grab him, you know. He won’t mind much.',
  'He has a meeting at four.',
  'Cannonball.',
  'He does this for a living now.',
  'Still nothing down there. Just more down.',
  'HR has been notified.'
];

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const canvas = $<HTMLCanvasElement>('.lost canvas'), c = canvas.getContext('2d')!, gap = $<HTMLElement>('.lost-number span'), page = document.documentElement;
const digits = Array.from(document.querySelectorAll<HTMLElement>('.lost-number b')), count = $<HTMLElement>('.lost-count b'), line = $<HTMLElement>('.lost-line');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let W = 0, H = 0, size = 0, time = 0, falls = 0, turnNo = 0, bump = 0, rest = 0.5;
const hole = { x: 0, y: 0, rx: 0, ry: 0 };
const he = { on: false, inside: false, x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, squash: 0, thrown: false };
let held: { id: number; dx: number; dy: number } | null = null;
let pose: Pose = { ...STAND }, paint: Awaited<ReturnType<typeof createJumper>> | null = null;

function measure() {
  const box = canvas.getBoundingClientRect(), at = gap.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  W = box.width; H = box.height;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  Object.assign(hole, { x: at.left - box.left + at.width / 2, y: at.top - box.top + at.height / 2 + at.height * 0.04, rx: at.width * 0.46, ry: at.height * 0.5 });
  size = Math.min(hole.ry * 1.25, H * 0.3);
}
const say = (text: string) => { line.textContent = text; };

/** In again at the top, in the next pose. */
function drop() {
  const n = turnNo++ % POSES.length;
  pose = { ...STAND, ...POSES[n] };
  // Long enough for the whole turn he makes on the way.
  const seconds = 0.9;
  Object.assign(he, { on: true, inside: false, thrown: false, x: hole.x + (Math.random() - 0.5) * hole.rx * 0.5, y: -size * 0.7, vx: 0, vy: 120, turn: START[n], spin: TURNS[n] / seconds, squash: 0 });
}
/** Gone, one way or the other. */
function gone(missed: boolean) {
  he.on = false; rest = 0.4;
  if (missed) { play('knock', { rate: 0.7, pan: 0 }); say('Nice throw. You missed the hole.'); return; }
  falls++;
  count.textContent = String(falls).padStart(3, '0');
  say(falls === 404 ? 'Four hundred and four. You found it. This is the page.' : LINES[falls] ?? `Fall number ${falls}. A new personal best.`);
}

function blob(grow: number) {
  c.beginPath();
  for (let i = 0; i <= 80; i++) {
    const a = i / 80 * Math.PI * 2, wave = 1 + 0.035 * Math.sin(a * 3 + time * 1.1) + 0.025 * Math.sin(a * 5 - time * 1.5);
    c.lineTo(hole.x + Math.cos(a) * (hole.rx + grow * (1 + bump * 8)) * wave, hole.y + Math.sin(a) * (hole.ry + grow - bump * hole.ry * 0.06) * wave);
  }
  c.closePath();
}
function draw() {
  c.clearRect(0, 0, W, H);
  blob(0); c.fillStyle = '#242424'; c.fill();
  // Air rushing up inside.
  c.save(); blob(0); c.clip(); c.strokeStyle = 'rgba(255,250,240,.3)'; c.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const x = hole.x + (((i * 0.618) % 1) * 2 - 1) * hole.rx * 0.9, long = 14 + (i * 37 % 40), span = hole.ry * 2 + long, y = hole.y + hole.ry - ((time * (150 + i * 23) + i * 97) % span);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + long); c.stroke();
  }
  c.restore();
  if (!paint || !he.on) return;
  c.save();
  if (he.inside) { c.beginPath(); c.rect(0, 0, W, hole.y); c.clip('nonzero'); }
  figure(); c.restore();
  // Below the middle of the hole he is only to be seen inside it.
  if (he.inside) { c.save(); c.beginPath(); c.rect(0, hole.y, W, H); c.clip(); blob(0); c.clip(); figure(); c.restore(); }
}
function figure() {
  const k = size / TALL, p = { ...pose };
  const flail = reduce ? 0 : held ? 1 : he.thrown ? 0.9 : FLAIL[(turnNo + POSES.length - 1) % POSES.length];
  const a = Math.sin(time * 21) * flail, b = Math.cos(time * 18) * flail;
  p.arm += 30 * a; p.watchArm += 30 * b; p.thigh += 22 * b; p.backThigh += 22 * a; p.head += 6 * a;
  c.save(); c.translate(he.x, he.y); c.rotate(he.turn * Math.PI / 180); c.translate(0, 70 * k); c.scale(k, k); paint!(c, p); c.restore();
}

function step(dt: number) {
  time += dt; bump *= Math.exp(-dt * 7);
  digits.forEach((digit, i) => { digit.style.transform = bump > 0.01 ? `translateY(${(-bump * 18).toFixed(1)}px) rotate(${((i ? 1 : -1) * bump * 5).toFixed(2)}deg)` : ''; });
  if (!he.on) { if (paint && (rest -= dt) <= 0) drop(); return; }
  if (held) { he.turn += (Math.max(-50, Math.min(50, he.vx * 0.04)) - he.turn) * Math.min(1, dt * 9); return; }
  he.vy = Math.min(1150, he.vy + 1500 * dt);
  // The hole pulls a little, once he is close.
  if (!he.inside && Math.abs(he.x - hole.x) < hole.rx * 1.5 && he.y < hole.y) he.vx += (hole.x - he.x) * 9 * dt;
  he.vx *= Math.exp(-dt * 0.6);
  const before = he.y;
  he.x += he.vx * dt; he.y += he.vy * dt; he.turn += he.spin * dt;
  if (he.x < size * 0.2 || he.x > W - size * 0.2) { effects.knock(Math.abs(he.vx), 70, he.x > W / 2 ? 0.6 : -0.6); he.x = Math.max(size * 0.2, Math.min(W - size * 0.2, he.x)); he.vx *= -0.6; he.spin *= -1; }
  const rim = hole.y - hole.ry * 0.5;
  if (!he.inside && before <= rim && he.y > rim && Math.abs(he.x - hole.x) < hole.rx * 0.8) { he.inside = true; bump = 1; effects.gulp(); }
  if (he.inside) { he.x += (hole.x - he.x) * Math.min(1, dt * 6); if (he.y - size * 0.7 > hole.y + hole.ry) gone(false); }
  else if (he.y - size * 0.7 > H) gone(true);
}

// Heard by those who had the sound on when they came.
startControls();

let last = 0;
function frame(now: number) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  step(dt); draw(); requestAnimationFrame(frame);
}

const local = (event: PointerEvent) => { const box = canvas.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
const near = (event: PointerEvent) => { const p = local(event); return he.on && !he.inside && Math.hypot(p.x - he.x, p.y - he.y) < size * 0.6; };
let moved = 0;
window.addEventListener('pointerdown', (event) => {
  if (reduce || event.button || held || (event.target as Element).closest('a') || !near(event)) return;
  const p = local(event);
  held = { id: event.pointerId, dx: he.x - p.x, dy: he.y - p.y }; moved = event.timeStamp;
  Object.assign(he, { vx: 0, vy: 0, spin: 0 }); he.turn = ((he.turn + 180) % 360 + 360) % 360 - 180;
  pose = { ...STAND, ...POSES[0] };
  page.classList.add('is-holding'); say('Put him down. Or don’t.'); effects.pick(); effects.ouch();
  event.preventDefault();
});
window.addEventListener('pointermove', (event) => {
  if (!held) { if (event.pointerType === 'mouse') page.classList.toggle('is-near', near(event)); return; }
  if (event.pointerId !== held.id) return;
  const p = local(event), dt = Math.max(8, event.timeStamp - moved) / 1000, x = p.x + held.dx, y = p.y + held.dy;
  moved = event.timeStamp;
  he.vx += ((x - he.x) / dt - he.vx) * 0.5; he.vy += ((y - he.y) / dt - he.vy) * 0.5; he.x = x; he.y = y;
});
const release = (event: PointerEvent) => {
  if (!held || event.pointerId !== held.id) return;
  held = null; page.classList.remove('is-holding');
  if (event.timeStamp - moved > 90) he.vx = he.vy = 0;
  const limit = (v: number) => Math.max(-1600, Math.min(1600, v));
  Object.assign(he, { vx: limit(he.vx), vy: Math.max(-900, limit(he.vy)), spin: limit(he.vx) * 0.5, thrown: true });
  effects.drop(Math.hypot(he.vx, he.vy));
};
window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
// A finger that has hold of him does not scroll the page.
window.addEventListener('touchmove', (event) => { if (held) event.preventDefault(); }, { passive: false });

const still = () => { measure(); if (!paint) { draw(); return; } pose = { ...STAND, ...POSES[4] }; Object.assign(he, { on: true, inside: true, x: hole.x, y: hole.y + size * 0.05, turn: 0 }); draw(); };
new ResizeObserver(() => { if (reduce) still(); else measure(); }).observe($('.lost'));
void document.fonts.ready.then(() => { if (reduce) still(); else measure(); });
measure();
createJumper().then((made) => { paint = made; if (reduce) still(); }, () => {});
if (reduce) $<HTMLElement>('.lost-count').hidden = true; else requestAnimationFrame((now) => { last = now; frame(now); });
