import { gsap, ScrollTrigger, calm, $, $$, clamp, lerp, ease, smooth } from '../../../_kit/common.js';
import { THREE, studio, lacquer, metal } from '../../../_kit/studio.js';
import FLAT from './flat.json';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const small = () => innerWidth <= 760, bell = (d) => Math.exp(-d * d);
const NARROW = 50, WIDE = 150;

/** One line of type with a fixed width. When something pushes a letter, the others share what is left. */
class Line {
  constructor(el) {
    this.el = el; const text = el.textContent.trim(), keys = $$('b', el).map((b) => b.textContent);
    if (!el.closest('[aria-label]:not(.services)')) el.setAttribute('aria-label', text);
    el.textContent = ''; this.letters = [];
    text.split(' ').forEach((word, n, all) => { [...word].forEach((c) => this.add(c, keys.includes(word))); if (n < all.length - 1) this.add(' '); });
    this.w = this.letters.map(() => 100); this.gap = 0; this.pushes = this.letters.map(() => 0); this.middle = Math.ceil(this.letters.length / 2);
    if (el.matches('.scene .line, .end .line')) { this.hole = document.createElement('span'); this.hole.className = 'gap'; el.insertBefore(this.hole, this.letters[this.middle]?.el || null); if (text.includes(' ')) this.middle = text.indexOf(' '); if (text.includes(' ')) el.insertBefore(this.hole, this.letters[this.middle].el); }
  }
  add(c, key = false) { const el = document.createElement('i'); el.textContent = c === ' ' ? '\u00a0' : c; el.ariaHidden = 'true'; if (key) el.className = 'key'; this.el.append(el); this.letters.push({ c, el, key }); }
  /** How wide every letter is at five widths, for a type size of 100 pixels. */
  measure() {
    const cx = Line.pen ||= document.createElement('span'); cx.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:560 100px Anybody;text-transform:uppercase'; document.body.append(cx);
    const table = Line.table ||= {};
    for (const { c } of this.letters) if (!table[c]) table[c] = [50, 75, 100, 125, 150].map((w) => { cx.style.fontVariationSettings = `"wdth" ${w}`; cx.textContent = c.repeat(10); return cx.getBoundingClientRect().width / 10; });
    cx.remove(); this.fit();
  }
  /** The width of a letter at any setting between the measured ones. */
  size(i, w) { const t = Line.table[this.letters[i].c], x = clamp((w - 50) / 25, 0, 3.999), k = x | 0; return lerp(t[k], t[k + 1], x - k) * this.px / 100; }
  fit() {
    this.measureW = this.el.clientWidth; const rest = small() ? 58 : 104, total = this.letters.reduce((a, { c }) => { const t = Line.table[c], x = (rest - 50) / 25, k = x | 0; return a + lerp(t[k], t[k + 1], x - k); }, 0);
    const tall = this.el.closest('.scene') ? innerHeight * .62 : innerHeight * (this.el.closest('.hero') ? .29 : .5);
    this.px = Math.min(this.measureW * (this.hole && small() ? .7 : 1) / total * 100, tall); this.el.style.fontSize = this.px + 'px'; this.last = ''; this.w.fill(rest); this.set(0); this.place();
  }
  place() { const r = this.el.getBoundingClientRect(); this.box = { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; }
  /** pushes: how hard each letter is pressed, 0 to 1. Negative lets it grow. */
  set(speed = 1) {
    const free = this.measureW - this.gap, n = this.letters.length, want = this.pushes.map((p) => WIDE - p * (WIDE - NARROW));
    let a = -110, b = 110; for (let k = 0; k < 14; k++) { const m = (a + b) / 2, sum = want.reduce((s, w, i) => s + this.size(i, clamp(w + m, NARROW, WIDE)), 0); if (sum > free) b = m; else a = m; }
    let moved = 0; for (let i = 0; i < n; i++) { const to = clamp(want[i] + a, NARROW, WIDE), next = speed ? lerp(this.w[i], to, speed) : to; moved = Math.max(moved, Math.abs(next - this.w[i])); this.w[i] = next; }
    if (speed && moved < .05 && this.done) return; this.done = moved < .05;
    // Between two settings the sum can be a hair too wide. Everything is scaled back to the measure.
    let sum = 0; const sizes = this.w.map((w, i) => { const s = this.size(i, w); sum += s; return s; });
    if (sum > free) { const over = free / sum; for (let i = 0; i < n; i++) this.w[i] = Math.max(NARROW, this.w[i] * over); }
    let x = 0; this.at = []; for (let i = 0; i < n; i++) { if (this.hole && i === this.middle) x += this.gap; this.at.push(x + sizes[i] / 2); x += sizes[i]; this.letters[i].el.style.fontVariationSettings = `"wdth" ${this.w[i].toFixed(1)}`; }
    if (this.hole) this.hole.style.width = this.gap.toFixed(1) + 'px';
  }
  middleX() { let x = 0; for (let i = 0; i < this.middle; i++) x += this.size(i, this.w[i]); return this.box.x + x + this.gap / 2; }
}

const lines = $$('.line').map((el) => new Line(el)), hero = lines.filter((l) => l.el.closest('.hero')), words = lines.filter((l) => l.el.closest('.scene')), say = lines.filter((l) => l.el.closest('.say')), end = lines.find((l) => l.el.closest('.end'));
const LILAC = 0xd8d4ec, LIME = 0xcdf53c, CORAL = 0xff6846, COBALT = 0x3f46ff, INK = 0x15121c;

/* The object. It is about two units wide and swaps its body from scene to scene. */
const S = studio($('#stage'), { fov: 24, z: 24, exposure: 1.08, env: 1.05, flat: { sheet: 'flat.webp', at: FLAT, draw: (pen) => paintFlat(pen) } }), whole = new THREE.Group(), VIEW = 2 * Math.tan(12 * Math.PI / 180) * 24; S.scene.add(whole);
const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(-4, 7, 8); S.scene.add(sun);
const body = (...meshes) => { const g = new THREE.Group(); g.add(...meshes); whole.add(g); g.scale.setScalar(.001); return g; };
/* a soft pebble */
const pebble = (() => { const g = new THREE.SphereGeometry(1, 96, 72), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .09 * Math.sin(v.x * 2.1 + 1) + .07 * Math.sin(v.y * 2.7 + v.z * 1.3); p.setXYZ(i, v.x * k * 1.12, v.y * k * .96, v.z * k); } g.computeVertexNormals(); return body(new THREE.Mesh(g, lacquer(LIME, { roughness: .16 }))); })();
/* a mark with eight fat petals */
const mark = (() => { const s = new THREE.Shape(), N = 200; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = .8 + .2 * Math.cos(a * 8); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const hole = new THREE.Path(); hole.absarc(0, 0, .24, 0, Math.PI * 2, true); s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .16, bevelSize: .14, bevelSegments: 12, curveSegments: 40 }); g.center(); return body(new THREE.Mesh(g, lacquer(CORAL, { roughness: .2 }))); })();
/* a stack of windows */
const stack = (() => { const make = (color, y, turn) => { const w = new THREE.Group(), slab = new THREE.Mesh(new RoundedBoxGeometry(1.9, .3, 1.36, 8, .14), lacquer(color, { roughness: .22 })); w.add(slab); [-.7, -.52, -.34].forEach((x) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .04, 24), lacquer(0xffffff)); d.position.set(x, .16, -.48); w.add(d); }); const page = new THREE.Mesh(new RoundedBoxGeometry(1.5, .03, .72, 4, .014), lacquer(0xffffff, { roughness: .5 })); page.position.set(0, .152, .14); w.add(page); w.position.y = y; w.rotation.y = turn; return w; }; const g = body(make(COBALT, -.62, .3), make(CORAL, 0, -.12), make(LIME, .62, .22)); return g; })();
/* a spring */
const spring = (() => { const pts = [], turns = 5.5; for (let i = 0; i <= 220; i++) { const t = i / 220, a = t * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * .62, (t - .5) * 2.1, Math.sin(a) * .62)); } return body(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 500, .15, 24), metal(0xe8e6f4, { roughness: .1 }))); })();
/* a ball with two bands */
const ball = (() => { const band = (r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.0, .07, 20, 96), lacquer(0xffffff)); m.rotation.set(r, r * .6, 0); return m; }; return body(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), lacquer(COBALT, { roughness: .14 })), band(1.2), band(-.4)); })();
const bodies = [pebble, mark, stack, spring, ball], lean = [[0, 0], [.12, -.35], [.52, .35], [.25, 0], [.3, .2]];
/** Without 3D: a photograph of the same object in the same place. */
const Z = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion();
function paintFlat({ put }) { bodies.forEach((b, i) => { if (b.visible) put(i || pebble.children[0].material.color.getHex() !== CORAL ? 'body' + i : 'coral', whole.position, whole.scale.x * b.scale.x, roll.setFromAxisAngle(Z, whole.rotation.z + (i === 1 ? b.rotation.z : 0))); }); }
S.shots = () => { whole.position.set(0, 0, 0); whole.rotation.set(0, 0, 0); const one = (i, colour) => () => { whole.scale.setScalar(2); spring.scale.set(1, 1, 1); bodies.forEach((b, k) => { b.visible = k === i; b.scale.setScalar(1); b.rotation.set(lean[k][0], lean[k][1] + (k === 4 ? .7 : 0), 0); }); if (colour) pebble.children[0].material.color.set(colour); return [whole, 2]; }; return { ...Object.fromEntries(bodies.map((_, i) => ['body' + i, one(i, LIME)])), coral: one(0, CORAL) }; };
const now = { x: 0, y: 0, r: 0, body: 0, show: 0 }, mouse = { x: 0, y: 0, on: 0, t: -9 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = 1; mouse.t = performance.now(); }, { passive: true });

const services = $('.services'), scenes = $$('.scene'), rows = $$('.work li'), bar = $('.bar'), foot = $('.end');
let row = 0, vel = 0, lastX = 0, lastY = 0, spin = 0, clock = 0;
const mix = scenes.map(() => 0);
const pick = (i) => { row = i; rows.forEach((r, k) => r.classList.toggle('is-on', k === i)); };
rows.forEach((r, i) => r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); })); pick(0);
const TINT = ['#d8d4ec', '#f5d8ca', '#cbe3ea', '#e4e9bd', '#d8d4ec'].map((c) => new THREE.Color(c)), tint = new THREE.Color(), pin = $('.pin');
const LOOK = [1, 4, 3, 0], OF = [1, 2, 3, 4];

function frame(t) {
  const vw = innerWidth, vh = innerHeight, y = scrollY, dt = Math.min(.05, t - clock || .016); clock = t;
  const at = { x: vw / 2, y: vh / 2, r: 0, body: 0 }, narrow = small();
  // Hero: the pebble follows the mouse, or wanders by itself.
  const top = -y, heroH = hero[2].box.y + hero[2].box.h, idle = !mouse.on || narrow || performance.now() - mouse.t > 5000;
  const services0 = services.offsetTop, services1 = services0 + services.offsetHeight, workR = rows[0].getBoundingClientRect(), workEnd = rows[3].getBoundingClientRect(), endR = end.el.getBoundingClientRect();
  if (y < services0 - vh * .4) {
    const first = hero[0].box, last = hero[2].box, u = t * .42, ax = first.x + first.w * (.5 + .36 * Math.sin(u + .9)), ay = lerp(first.y + first.h * .4, last.y + last.h * .6, .5 + .5 * Math.sin(u * 1.37 + .4)) + top;
    at.x = idle ? ax : mouse.x; at.y = idle ? ay : mouse.y; at.r = narrow ? vw * .17 : Math.min(vw * .085, vh * .15); at.body = 0;
  } else if (y < services1 - vh * .55) {
    const p = clamp((y - services0) / (services.offsetHeight - vh)), s = Math.min(3, Math.floor(p * 4)), q = p * 4 - s, w = words[s];
    const inn = ease(clamp((q + (s ? 0 : .3)) / .26)), out = s < 3 ? ease(clamp((q - .82) / .18)) : 0;
    at.body = OF[s]; at.r = Math.min(vw * (narrow ? .21 : .125), vh * .2) * (1 - out * .15); at.x = w.middleX(); at.y = vh * .5 + (narrow ? -vh * .0 : 0) - (1 - inn) * vh * .9 + out * vh * 1.0;
  } else if (workEnd.bottom > vh * .1 && workR.top < vh * .9) {
    const r = rows[row].getBoundingClientRect(); at.body = LOOK[row]; at.r = narrow ? vw * .1 : Math.min(vw * .052, r.height * .62); at.x = narrow ? vw - at.r * 1.5 : r.left + r.width * .535; at.y = r.top + r.height * (narrow ? .36 : .5);
  } else if (endR.top < vh) { at.body = 0; at.r = Math.min(vw * (narrow ? .13 : .085), endR.height * .62); at.x = end.middleX(); at.y = endR.top + endR.height * .5; at.lime = 1; }
  else { at.y = -vh * .4; at.r = vh * .1; }
  if (calm && at.r) Object.assign(now, at); const held = y >= services0 - vh * .4 && y < services1 - vh * .55, k = 1 - Math.pow(held ? .000002 : .0009, dt);
  now.x = lerp(now.x, at.x, k); now.y = lerp(now.y, at.y, at.body && now.body !== at.body ? 1 : k); now.r = lerp(now.r, at.r, k); now.body = at.body;
  vel = lerp(vel, (now.x - lastX) / dt, .1); const vy = (now.y - lastY) / dt; lastX = now.x; lastY = now.y;

  // Letters.
  if (y < heroH + 60) for (const l of hero) { const ly = l.box.y - y + l.box.h * .42, near = bell((now.y - ly) / (l.box.h * .62)); for (let i = 0; i < l.letters.length; i++) l.pushes[i] = near * bell((l.box.x + l.at[i] - now.x) / (now.r * 1.75)); l.set(calm ? 0 : .2); }
  const p = clamp((y - services0) / (services.offsetHeight - vh), -.2, 1);
  { const q = clamp(p) * 4, i = Math.min(3, q | 0); tint.copy(TINT[i]).lerp(TINT[i + 1], ease(clamp((q - i - .8) / .2))); pin.style.background = '#' + tint.getHexString(); }
  if (!calm) scenes.forEach((s, i) => {
    const q = p * 4 - i, on = q > (i ? 0 : -.6) && (q < 1 || i === 3); s.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const l = words[i], inn = ease(clamp((q + (i ? 0 : .3)) / .3)), leave = i < 3 ? ease(clamp((q - .84) / .16)) : 0, room = Math.max(0, inn - leave);
    l.gap = room * now.r * (narrow ? 1.3 : 1.5); for (let n = 0; n < l.letters.length; n++) l.pushes[n] = room * bell((n + .5 - l.middle) / 1.5); l.set(0);
    l.el.style.translate = `0 ${i ? (1 - ease(clamp(q / .12))) * 60 : 0}px`; s.style.opacity = i ? clamp(q / .08) * (1 - leave) : 1 - leave;
  });
  else words.forEach((l) => { l.gap = l.measureW * .16; l.set(0); });
  say.forEach((l) => { const r = l.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; const q = calm ? 1 : ease(clamp((vh * .82 - r.top) / (vh * .42))), any = l.letters.some((c) => c.key); l.letters.forEach((c, i) => { l.pushes[i] = any ? (c.key ? .3 - .3 * q : .3 + .62 * q) : .4 + .3 * Math.sin(i * .9 + q * 5) * (1 - q * .4); }); l.set(0); });
  if (endR.top < vh * 1.2) { const q = calm ? 1 : ease(clamp((vh - endR.top) / (vh * .7))); end.gap = q * now.r * (narrow ? 1.3 : 1.7); end.letters.forEach((c, i) => { end.pushes[i] = q * .7 * bell((i - end.middle) / 1.6); }); end.set(0); }

  // The object.
  spin += dt * (.35 + Math.min(3, Math.abs(vel) * .002)); const s = VIEW / vh;
  whole.position.set((now.x - vw / 2) * s, -(now.y - vh / 2) * s, 0); whole.scale.setScalar(Math.max(.001, now.r * s)); whole.rotation.z = clamp(-vel * .00018, -.5, .5);
  bodies.forEach((b, i) => { const to = i === now.body ? 1 : .001; b.scale.setScalar(lerp(b.scale.x, to, calm ? 1 : i === now.body ? .16 : .4)); b.visible = b.scale.x > .02; b.rotation.set(lean[i][0] + Math.sin(t * .8) * .07 + clamp(vy * .0002, -.4, .4), i === 1 ? lean[i][1] + Math.sin(t * .7) * .35 : lean[i][1] + spin * (i === 2 ? .5 : 1), i === 1 ? spin * .5 : 0); });
  spring.scale.y = spring.scale.x * (1 + Math.sin(t * 3.2) * .1); pebble.children[0].material.color.set(at.lime ? CORAL : LIME);
  const dark = $('.say').getBoundingClientRect(); bar.classList.toggle('is-dark', dark.top < 40 && dark.bottom > 40);
  S.render();
}

/* What needs room? */
const picks = $('.picks'), want = new Set(['Website']);
picks.innerHTML = ['Brand', 'Website', 'Motion', 'Launch'].map((n) => `<button type="button" aria-pressed="${want.has(n)}">${n}</button>`).join('');
picks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); want[on ? 'add' : 'delete'](b.textContent); $('.said').textContent = ''; });
$('form').addEventListener('submit', (e) => { e.preventDefault(); $('.said').textContent = want.size ? 'This is a concept, so nothing was sent.' : 'Pick at least one first.'; });

const start = () => { lines.forEach((l) => l.measure()); lines.forEach((l) => l.place()); Object.assign(now, { x: innerWidth * .8, y: -200, r: 60 }); smooth(); gsap.ticker.add(frame); document.documentElement.classList.add('is-ready'); if (!calm) gsap.from('.hero .line', { yPercent: 60, opacity: 0, duration: 1.2, stagger: .08, ease: 'expo.out' }); window.__still = frame; };
let wide = innerWidth, high = innerHeight; addEventListener('resize', () => { if (innerWidth === wide && small() && Math.abs(innerHeight - high) < 140) return; wide = innerWidth; high = innerHeight; lines.forEach((l) => l.fit()); lines.forEach((l) => l.place()); ScrollTrigger.refresh(); });
document.fonts.load('560 100px Anybody').then(start, start);
