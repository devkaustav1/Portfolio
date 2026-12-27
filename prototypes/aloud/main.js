import { $, $$, calm, clamp, ease, gsap, lerp, rise, ScrollTrigger, smooth, split } from '../../../_kit/common.js';
import PARTS from './parts.json';
import { SONG, createSong, danceFloor, soft, throughTheDevice } from './sound.js';
document.documentElement.classList.toggle('calm', calm);
const tall = matchMedia('(max-aspect-ratio: 4/5)');

/* Speech: letters grow from light to heavy as they get loud, like the name of the brand. Each keeps the room it needs at its loudest, so nothing moves. */
const HIGH = /sh|ch|th|s|f|t/gi;  // the sounds that go missing first
const speech = (el) => {
  const text = el.textContent, high = new Set(); for (const m of text.matchAll(HIGH)) for (let i = 0; i < m[0].length; i++) high.add(m.index + i);
  const label = text.replace(/\s+/g, ' ').trim(); el.innerHTML = `<span class="only-read">${label}</span>`; const all = document.createElement('span'); all.setAttribute('aria-hidden', 'true'); el.append(all); let n = 0; const words = [], letters = [];
  text.split(' ').forEach((word, k) => { const w = document.createElement('span'); w.className = 'w'; const own = [...word].map((c) => { const i = document.createElement('i'), o = { node: i, high: high.has(n), was: '' }; i.textContent = c; w.append(i); letters.push(o); n++; return o; }); n++; if (k) all.append(' '); all.append(w); words.push({ node: w, letters: own }); });
  const fit = () => { letters.forEach((l) => { l.node.style.width = ''; l.node.style.fontVariationSettings = ''; l.was = ''; }); const size = parseFloat(getComputedStyle(el).fontSize), wide = letters.map((l) => l.node.getBoundingClientRect().width); letters.forEach((l, i) => { l.node.style.width = `${(wide[i] / size).toFixed(4)}em`; }); };
  fit(); return { words, letters, fit, /** How loud one letter is, from 0 to 1. */ say(l, loud, faint) { const v = Math.round(loud * 60) / 60, key = `${v}`; if (key === l.was) return; l.was = key; l.node.style.fontVariationSettings = `"wght" ${Math.round(400 + 400 * v)}`; if (faint !== undefined) l.node.style.opacity = (faint + (1 - faint) * v).toFixed(3); } };
};

/* Tones of the page. */
const FINISHES = [
  { name: 'Tomato', key: 'tomato', color: '#ff3a14', bg: '#ffb5c8', sheet: '#f6acb5', loud: '#ff3a14', ink: '#3a0a2e', text: 'Loud. Goes with everything you were told not to wear it with.' },
  { name: 'Cobalt', key: 'cobalt', color: '#1230d8', bg: '#ffd75a', sheet: '#f6ca5b', loud: '#1230d8', ink: '#101a5c', text: 'The blue of a good pen. Serious, but not quiet.' },
  { name: 'Butter', key: 'butter', color: '#ffc21a', bg: '#2447d8', sheet: '#1745de', loud: '#ffc21a', ink: '#fff0b8', text: 'Warm next to grey hair, and next to no hair at all.' },
  { name: 'Plum', key: 'plum', color: '#4b0c3c', bg: '#cfd8ff', sheet: '#d5d6f3', loud: '#4b0c3c', ink: '#2c0522', text: 'For people who say they only wear black.' }
];
const TONES = { pink: ['#ffb5c8', '#3a0a2e'], plum: ['#3a0a2e', '#ffb5c8'], butter: ['#ffe07a', '#3a0a2e'], rose: ['#f3a3b2', '#3a0a2e'], lac: ['#f6c656', '#3a0a2e'], cobalt: ['#2447d8', '#dfe5ff'], sun: ['#ffd75a', '#3a0a2e'] };
let picked = 0, tone = 'pick';
const dress = () => { const [bg, ink] = tone === 'pick' || tone === 'sheet' ? [FINISHES[picked][tone === 'pick' ? 'bg' : 'sheet'], FINISHES[picked].ink] : TONES[tone]; document.documentElement.style.setProperty('--bg', bg); document.documentElement.style.setProperty('--ink', ink); };
$$('[data-tone]').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => { if (self.isActive) { tone = el.dataset.tone; dress(); } } }));

/* Colours: one choice, shown on the first screen and on the sheets. */
const looks = [$('.device picture')], sheets = $$('.sheets picture');
const look = (i) => { if (!looks[i]) { const a = looks[0], b = a.cloneNode(true); b.classList.remove('is-on'); [...b.children].forEach((n) => { n.srcset = n.srcset.replaceAll('tomato', FINISHES[i].key); if (n.src) n.src = n.getAttribute('src').replace('tomato', FINISHES[i].key); }); b.lastChild.alt = ''; b.classList.add('is-late'); a.after(b); looks[i] = b; } return looks[i]; };
let slide, trail;
const choose = (i) => {
  if (i === picked) return; const was = picked, f = FINISHES[i], ways = i > was ? 1 : -1; picked = i;
  $$('.swatches').forEach((set) => [...set.children].forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }));
  $('#finish-text').textContent = f.text; $('#finish-name').textContent = f.name; dress();
  const next = look(i); next.lastElementChild.decode().catch(() => {}).then(() => { if (picked === i) looks.forEach((b) => b?.classList.toggle('is-on', b === next)); }); trail?.shout();
  slide?.progress(1); const a = sheets[was], b = sheets[i]; sheets.forEach((s) => { s.classList.toggle('is-on', s === a || s === b); s.classList.toggle('is-new', s === b); });
  const done = () => { sheets.forEach((s) => s.classList.toggle('is-on', s === b)); gsap.set([a, b], { clearProps: 'transform' }); };
  if (calm) done(); else slide = gsap.timeline({ defaults: { duration: 1.1, ease: 'expo.out' }, onComplete: done }).fromTo(b, { xPercent: 100 * ways }, { xPercent: 0 }, 0).fromTo(a, { xPercent: 0 }, { xPercent: -22 * ways }, 0);
};
$$('.swatches').forEach((set) => {
  FINISHES.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', f.color); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.setAttribute('aria-checked', i === 0); b.tabIndex = i ? -1 : 0; b.onclick = () => choose(i); b.onpointerenter = () => look(i); set.append(b); });
  set.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (picked + d + 4) % 4; choose(n); set.children[n].focus(); });
});
{ let x = null, y = 0; const box = $('.colours'); box.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true }); box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) choose((picked + (dx < 0 ? 1 : 3)) % 4); }, { passive: true }); }

/* Opened up: every part is a picture, and travels along the line it was taken off. Lengths are in device units. */
const ORDER = ['tray', 'coil', 'cell', 'board', 'seal', 'cap', 'wall', 'button', 'lid', 'wire', 'tip'];  // from back to front; the wall is the near side of the tray, which hides what still lies in it
const FAR = {
  wide: { lid: { z: 4.35 }, seal: { z: 2.75 }, board: { z: 1.15 }, wire: { z: 1.15, cap: -.25 }, tip: { z: 1.15, tip: .5 }, button: { x: -.9, z: 1.9, y: 1.1 }, cell: { z: -1.25 }, coil: { z: -2.75 }, tray: { z: -4.3 }, wall: { z: -4.3 }, cap: { cap: .85, z: -.75 } },
  tall: { lid: { z: 3.6 }, seal: { z: 2.3 }, board: { z: 1.05 }, wire: { z: 1.05, cap: -.25 }, tip: { z: 1.05, tip: .4 }, button: { x: -.9, z: 2 }, cell: { z: -.6 }, coil: { z: -1.9 }, tray: { z: -3.2 }, wall: { z: -3.2 }, cap: { cap: .7, z: -.2 } }
};
const box = $('.parts'), inside = { k: 0, px: 0, py: 0, tx: 0, ty: 0, near: false }; let set, fit;
const lay = () => {
  const view = tall.matches ? 'tall' : 'wide', J = PARTS[view], W = innerWidth, H = $('.inside .pin').offsetHeight;
  if (set?.view !== view) { box.innerHTML = ''; set = { view, parts: ORDER.map((name, i) => { const [x, y, w, h] = J.parts[name], d = Object.entries(FAR[view][name]).reduce((s, [a, v]) => [s[0] + J.axis[a][0] * v, s[1] + J.axis[a][1] * v], [0, 0]), img = new Image(); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.src = `pictures/part-${view}-${name}.webp`; box.append(img); const n = name === 'wall' ? 0 : i; return { name, x, y, w, h, d, img, lag: Math.abs(n - 5) / 5 * .16, i: n }; }) }; }
  const around = (k) => { const l = Math.min(...set.parts.map((p) => p.x + p.d[0] * k)), t = Math.min(...set.parts.map((p) => p.y + p.d[1] * k)), r = Math.max(...set.parts.map((p) => p.x + p.w + p.d[0] * k)), b = Math.max(...set.parts.map((p) => p.y + p.h + p.d[1] * k)); return { x: (l + r) / 2, y: (t + b) / 2, w: r - l, h: b - t }; };
  const a = around(0), b = around(1), flat = view === 'wide';
  fit = { a, b, ua: Math.min(W * (flat ? .5 : .8) / a.w, H * (flat ? .66 : .5) / a.h), ub: Math.min(W * (flat ? .87 : .9) / b.w, H * (flat ? .74 : .68) / b.h), ca: [W / 2, H * (flat ? .5 : .43)], cb: [W * (flat ? .48 : .5), H * (flat ? .45 : .43)] };
  fit.u = Math.max(fit.ua, fit.ub); set.parts.forEach((p) => { p.img.style.cssText = `left:${p.x * fit.u}px;top:${p.y * fit.u}px;width:${p.w * fit.u}px;height:${p.h * fit.u}px`; }); show(performance.now() / 1000);
};
const show = (t) => {
  const { k, px, py } = inside, e = ease(k), u = lerp(fit.ua, fit.ub, e), s = u / fit.u, cx = lerp(fit.a.x, fit.b.x, e), cy = lerp(fit.a.y, fit.b.y, e);
  box.style.transform = `translate3d(${(lerp(fit.ca[0], fit.cb[0], e) - cx * u).toFixed(2)}px,${(lerp(fit.ca[1], fit.cb[1], e) - cy * u).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
  set.parts.forEach((p) => { const o = ease(clamp((k - p.lag) / (1 - .16))), depth = (p.i - 5) / 5, bob = calm ? 0 : Math.sin(t * .9 + p.i * 1.7) * .028 * o; p.img.style.transform = `translate3d(${((p.d[0] * o + px * depth * .16 * o) * fit.u).toFixed(2)}px,${((p.d[1] * o + bob + py * depth * .1 * o) * fit.u).toFixed(2)}px,0) rotate(${(calm ? 0 : Math.sin(t * .7 + p.i * 2.3) * .7 * o).toFixed(2)}deg)`; });
};
if (calm) inside.k = 1; lay(); addEventListener('resize', lay);

/* Three tones you can really hear. */
const TONE = [['Low', 'A deep voice', 250, 3], ['Middle', 'A phone ringing', 2000, 8], ['High', 'The s in “yes”', 8000, 18]]; let audio; const heard = new Set();
TONE.forEach(([name, what, hz, waves], i) => { const b = document.createElement('button'); b.type = 'button'; const d = Array.from({ length: waves * 12 + 1 }, (_, k) => `${k ? 'L' : 'M'}${(k / (waves * 12) * 300).toFixed(1)} ${(50 + Math.sin(k / 12 * Math.PI * 2) * 44).toFixed(1)}`).join(''); b.innerHTML = `<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg><span><b>${name}</b><small>${what}</small></span>`;
  b.onclick = () => { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.frequency.value = hz; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.05, n + .08); g.gain.setValueAtTime(.05, n + 1); g.gain.linearRampToValueAtTime(0, n + 1.2); o.connect(g).connect(audio.destination); o.start(); o.stop(n + 1.25); b.classList.add('is-on'); setTimeout(() => b.classList.remove('is-on'), 1200); heard.add(i); if (!calm) gsap.fromTo($('path', b), { scaleY: .15, transformOrigin: '50% 50%' }, { scaleY: 1, duration: 1, ease: 'elastic.out(1,.4)' });
    $('.result').textContent = heard.size < 3 ? `Played ${name.toLowerCase()}. Now try the other ${heard.size === 1 ? 'two' : 'one'}.` : 'If the high one was missing, that is where the s, f and t live. A real test takes about half an hour.'; }; $('.tones').append(b); });

/* Motion. */
const canvases = $$('.sound'), inks = () => [getComputedStyle(document.documentElement).getPropertyValue('--ink'), FINISHES[picked].loud];
// The first screen. The headline is light where the sound is quiet, and heavy where it is loud.
const head = speech($('.hero h1')), lead = { n: calm ? 1 : 0 }, sayHead = () => { const n = head.letters.length - 1; head.letters.forEach((l, i) => head.say(l, soft(lead.n * 1.6 - i / n * .6) * (i / n) ** .8)); }; sayHead();
const MIC = { wide: [.205, .345], tall: [.165, .315] }, TIP = { wide: [.893, .705], tall: [.565, .855] };  // where they are in the picture
let spots = null; const find = () => { const v = tall.matches ? 'tall' : 'wide', box = $('.device'), W = box.offsetWidth, H = box.offsetHeight, x = box.offsetLeft, y = box.offsetTop, S = $('.hero'), m = [x + W * MIC[v][0], y + H * MIC[v][1]], t = [x + W * TIP[v][0], y + H * TIP[v][1]], unit = clamp(innerWidth / 105, 9, 19); spots = v === 'wide' ? { into: [0, m[1], m[0], m[1]], out: [t[0], t[1], S.offsetWidth + 20, t[1]], unit, high: H * .66, reach: H * .3 } : { into: [0, m[1], m[0], m[1]], out: [t[0], t[1], t[0], S.offsetHeight + 20], unit: unit * 1.12, high: Math.min(t[0], S.offsetWidth - t[0]) * 1.7, reach: H * .3 }; };
trail = throughTheDevice(canvases[0], () => spots, inks); find();
// The second part. He skates from the bass to the high notes, and what he has passed can be heard.
const turn = speech($('#line')), floor = danceFloor(canvases[1]), hear = $('.hear'), man = $('.skater'), disco = { p: calm ? 1 : 0, near: false, wants: false, was: 0, lean: 0, beat: 0, at: null }, song = createSong(() => audio ||= new (window.AudioContext || window.webkitAudioContext)());
const reach = () => lerp(-.10, 1.12, disco.p), place = () => { const pin = $('.listen .pin'); disco.at = { W: pin.offsetWidth, H: pin.offsetHeight, w: man.offsetWidth, floor: man.offsetTop + man.offsetHeight, flat: !tall.matches }; };
const sayTurn = () => { const n = turn.letters.length - 1; turn.letters.forEach((l, i) => turn.say(l, soft(disco.p * 1.5 - i / n * .5))); $('.whole').classList.toggle('is-there', disco.p > .9); song.set(reach()); };
const skate = (t, dt) => {
  const a = disco.at, live = song.beat(), beat = live >= 0 ? live : t / SONG.step % 128, v = (disco.p - disco.was) / Math.max(dt, .001); disco.was = disco.p; disco.lean += (clamp(v * 9, -9, 9) - disco.lean) * (1 - Math.exp(-dt * 5));
  floor.draw(dt, beat, reach(), a.floor, a.H * (a.flat ? .5 : .38), live >= 0 ? 1 : .8);
  // He sways on the bar: once to each side in two beats.
  const x = lerp(-a.w, Math.min(a.W * .74, a.W - a.w * 1.03), disco.p), sway = calm ? 0 : Math.sin(beat / 8 * Math.PI) * 2.6; man.style.transform = `translate3d(${x.toFixed(1)}px,0,0) rotate(${(sway + disco.lean).toFixed(2)}deg)`;
};
const quiet = (forGood) => { if (forGood) disco.wants = false; song.stop(); hear.setAttribute('aria-pressed', 'false'); $('span', hear).textContent = 'Play the music'; };
const music = () => { hear.setAttribute('aria-pressed', 'true'); $('span', hear).textContent = 'Stop'; song.start(reach()).catch(() => quiet(true)); };
hear.onclick = () => { if (hear.getAttribute('aria-pressed') === 'true') quiet(true); else { disco.wants = true; music(); } };
$('.whole').addEventListener('click', () => quiet(true));  // there is another song now
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
const last = speech($('.end h2')), sayLast = (v) => { const n = last.letters.length - 1; last.letters.forEach((l, i) => last.say(l, soft(v * 1.7 - i / n * .7))); }; sayLast(calm ? 1 : 0);
place(); sayTurn(); skate(0, .016); const again = () => { head.fit(); sayHead(); find(); turn.fit(); place(); sayTurn(); last.fit(); sayLast(last.v || (calm ? 1 : 0)); if (calm) still(); }, still = () => { trail.draw(0, 9); for (let i = 0; i < 9; i++) skate(SONG.step * 4, .05); };
addEventListener('resize', again); document.fonts.ready.then(again);
const years = $$('.years li'), openYear = (n) => years.forEach((li, i) => li.classList.toggle('is-open', i === n)); let told = false;
years.forEach((li, i) => { li.addEventListener('pointerenter', (e) => { if (told && e.pointerType === 'mouse') openYear(i); }); li.addEventListener('click', () => { if (told) openYear(li.classList.contains('is-open') ? -1 : i); }); }); $('.years').addEventListener('pointerleave', (e) => { if (told && e.pointerType === 'mouse') openYear(-1); });
if (calm) { $('#years').textContent = 9; told = true; } else {
  gsap.to(lead, { n: 1, duration: 1.7, delay: .25, ease: 'power1.inOut', onUpdate: sayHead });
  let shown0 = true, born = 0; const hero = $('.hero'); ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (self) => { shown0 = self.isActive; } });
  hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = hero.getBoundingClientRect(); trail.point(e.clientX - r.left, e.clientY - r.top); } }, { passive: true }); hero.addEventListener('pointerleave', () => trail.leave());
  gsap.to('.device', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  ScrollTrigger.create({ trigger: '.listen', start: 'top 45%', end: 'bottom bottom', onUpdate: (self) => { disco.p = clamp((self.progress - .10) / .78); sayTurn(); } });
  // It starts by itself only for somebody who has already asked for it, and stops as soon as the floor is out of sight.
  ScrollTrigger.create({ trigger: '.listen', start: 'top bottom', end: 'bottom 15%', onToggle: (self) => { disco.near = self.isActive; if (!self.isActive) quiet(false); else if (disco.wants) music(); } });
  { const pin = $('.listen .pin'); pin.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const x = e.clientX - pin.getBoundingClientRect().left; floor.point(x); song.lift(x / pin.offsetWidth); }, { passive: true }); pin.addEventListener('pointerleave', () => { floor.leave(); song.lift(-1); }); }
  gsap.ticker.add((t, ms) => { const dt = Math.min(ms, 50) / 1000; if (shown0) { born += dt; trail.draw(dt, born); } if (disco.near) skate(t, dt); });
  ScrollTrigger.create({ trigger: '.end h2', start: 'top 80%', end: 'top 25%', onUpdate: (self) => { last.v = self.progress; sayLast(self.progress); } });
  let shown = -1; ScrollTrigger.create({ trigger: '.wait', start: 'top 35%', end: 'bottom bottom', onUpdate: (self) => { const p = clamp((self.progress - .06) / .82) * 9.999, n = Math.floor(p); if (n === shown) return; shown = n; $('#years').textContent = Math.min(9, n); $('#many').style.visibility = n === 1 ? 'hidden' : ''; years.forEach((li, i) => li.classList.toggle('is-in', i < n)); told = n >= 9 && self.progress > .97; openYear(n ? Math.min(n, 9) - 1 : -1); } });
  ScrollTrigger.create({ trigger: '.wait', start: 'top 35%', end: 'bottom bottom', onUpdate: (self) => { const all = self.progress > .93; if (all !== told) { told = all; openYear(all ? -1 : 8); } } });
  const scenes = $$('.scene'); scenes.forEach((s, i) => { const pic = $('picture', s); gsap.fromTo(pic, { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top top', scrub: true } }); gsap.from($('.note p', s), { y: 40, autoAlpha: 0, duration: 1, delay: .25, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 45%' } }); });
  ScrollTrigger.create({ trigger: '.inside', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (self) => { const p = self.progress; inside.k = p < .8 ? clamp((p - .06) / .5) : 1 - clamp((p - .82) / .16); } });
  ScrollTrigger.create({ trigger: '.inside', start: 'top bottom', end: 'bottom top', onToggle: (self) => { inside.near = self.isActive; } });
  addEventListener('pointermove', (e) => { inside.tx = e.clientX / innerWidth - .5; inside.ty = e.clientY / innerHeight - .5; }, { passive: true });
  gsap.ticker.add((t) => { if (!inside.near) return; inside.px += (inside.tx - inside.px) * .06; inside.py += (inside.ty - inside.py) * .06; show(t); });
  rise('.rise'); $$('.fit li').forEach((li, i) => { gsap.from(li, { y: 90, opacity: 0, duration: 1.1, delay: tall.matches ? 0 : i * .1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 90%' } }); });
  gsap.from('.tones path', { scaleY: 0, transformOrigin: '50% 50%', duration: 1.2, stagger: .12, ease: 'elastic.out(1,.5)', scrollTrigger: { trigger: '.tones', start: 'top 80%' } });
  gsap.fromTo('.blazer', { yPercent: 9 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.end', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}
smooth(); document.fonts.ready.then(() => ScrollTrigger.refresh());
