import { gsap, ScrollTrigger, $, $$, calm, clamp, ease, lerp, smooth, split } from '../../../_kit/common.js';
import { BOXES, STOPS, ROADS, clean, pretty, fault, way, draw } from './box.js';
import logo from '../../logo/logo.svg';
import full from '../../logo/full.svg';
import { film } from './film.js';
import { RIG, HERO } from './rig.js';
$('.logo').innerHTML = full + logo; document.documentElement.classList.toggle('calm', calm);
const tall = matchMedia('(max-aspect-ratio: 1/1)'), root = document.documentElement;
let shape = tall.matches ? 'tall' : 'wide', V = 0, W = 0, pulling = false;
const span = (v, a, b) => clamp((v - a) / (b - a));

/* The ship: a still with live water in front. Then the film, then the same truck standing still while the road runs. */
const port = $('.port'), scene = $('.scene', port), stage = $('.stage', port), rig = $('.rig'), lane = $('.lane'), giant = $('.giant'), strip = $('.strip'), hang = $('.hang'), pic = $('.pic'), lifts = $$('.lift', hang), sea = $('.sea'), wave = $('.wave'), lede = $('.lede'), LAST = 167, HANG = .3, FILM = 3.7, GROW = 1.05;
const shots = { studio: film($('video', port), 'ship', 168), above: film($('.above video'), 'above', 132) };
const above = $('.above'), brief = $('.brief'), says = $$('.brief h2 span'), cards = $$('.pair article'); let hole = [], wheels = [], size = {}, run = {}, sent = {}, slide = [0, 0], line_ = 0;
function fit(el, r, ax, ay) { const k = Math.max(W / r, V), h = Math.ceil(k), w = Math.ceil(k * r), x = Math.round((W - w) * ax), y = Math.round((V - h) * ay); Object.assign(el.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px' }); return { w, h, x, y }; }
function lay() {
  const was = shape; shape = tall.matches ? 'tall' : 'wide'; V = calm ? innerHeight : scene.offsetHeight || innerHeight; W = root.clientWidth; const g = RIG[shape];
  const o = HERO[shape]; size = fit(pic, g.ratio, g.ax, g.edge); if (!calm) fit(stage, g.ratio, g.ax, g.edge); slide = [(W - size.w) * (o.ax - g.ax), (V - size.h) * ((V < 520 ? .85 : o.ay) - g.edge)]; line_ = size.y + slide[1] + o.sea * size.h; sea.style.top = line_ + 'px'; sea.style.setProperty('--deep', V - line_ + 'px'); pic.style.transformOrigin = `${o.bow * 100}% ${o.sea * 100}%`; if (!pulling) pic.style.transform = `translate(${slide[0]}px, ${slide[1]}px)`; deck(o); fit($('.above .stage'), g.ratio, .5, .5);
  if (was !== shape || !wheels.length) { shots.studio.shape(shape); shots.above.shape(shape); $('img', rig).src = `film/rig-${shape}.webp`; wheels.forEach((b) => b.remove()); wheels = g.wheels.map(([x, y]) => { const b = document.createElement('b'); b.style.backgroundImage = `url(film/rig-${shape}.webp)`; rig.append(b); return b; }); }
  if (calm) return;
  const { w, h } = size, r = g.rim * w; wheels.forEach((b, i) => { const [x, y] = g.wheels[i]; Object.assign(b.style, { width: 2 * r + 'px', height: 2 * r + 'px', left: x * w - r + 'px', top: y * h - r + 'px', backgroundSize: `${w}px ${h}px`, backgroundPosition: `${r - x * w}px ${r - y * h}px` }); });
  const p = g.period * w, d = g.dash * w; Object.assign(lane.style, { top: g.lane * h + 'px', height: Math.max(1.5, g.thick * h) + 'px', backgroundImage: `linear-gradient(90deg, #d9dcd6 ${d}px, transparent 0)`, backgroundSize: `${p}px 100%`, backgroundPosition: `${(g.phase * w) % p - p}px 0` });
  stage.style.setProperty('--road', g.road * 100 + 'cqh'); scene.style.setProperty('--edge', size.y + g.edge * h + 'px');
  run = { hang: HANG * V, film: (HANG + FILM) * V, giant: giant.offsetWidth + w, strip: strip.offsetWidth }; run.from = run.film - .3 * V; run.all = Math.max(run.film + run.giant * .72, run.from + run.strip) + .12 * V; port.style.height = run.all + (1 + GROW) * V + 'px'; above.style.marginTop = -(1 + GROW) * V + 'px'; const [l, t, r_, b] = g.box; hole = [size.y + t * h, W - size.x - r_ * w, V - size.y - b * h, size.x + l * w];
}
const once = (k, v, f) => { if (sent[k] !== v) { sent[k] = v; f(v); } };
function show() {
  const y = scrollY, top = port.offsetTop, q = y - top; if (q > run.all + V * (1 + GROW)) return;
  const f = clamp((q - run.hang) / (run.film - run.hang)) * LAST, past = Math.max(0, q - run.film), on = f >= LAST - .02, g = RIG[shape];
  { const k = 1 - ease(clamp(f / 90)); once('slide', k, () => { stage.style.transform = k ? `translate(${slide[0] * k}px, ${slide[1] * k}px)` : ''; }); }
  shots.studio.at(f); once('on', on && shots.studio.ready, (v) => { rig.classList.toggle('is-on', v); giant.classList.toggle('is-on', v); });
  const away = q >= run.hang && shots.studio.ready; once('away', away, (v) => { hang.style.visibility = v ? 'hidden' : ''; }); if (!away) hold(q);
  const s = q - run.from; once('strip', s > 0, (v) => strip.classList.toggle('is-on', v)); if (s > 0) strip.style.transform = `translate3d(${W - Math.min(s, run.strip)}px, 0, 0)`;
  if (!on) return;
  const m = past / (run.film - run.hang) * LAST * g.speed; lane.style.transform = `translate3d(${-((m * g.metre * size.w) % (g.period * size.w))}px, 0, 0)`; wheels.forEach((b) => { b.style.transform = `rotate(${m / .51}rad)`; });
  giant.style.transform = `translate3d(${size.w - past / .72}px, 0, 0)`;
}
/* The boxes on top of the deck can be lifted. Until somebody points at one, they take turns. */
function deck(o) { lifts.forEach((a, i) => { const [x, y, X, Y] = o.boxes[i], w = X - x, h = Y - y; Object.assign(a.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' }); Object.assign(a.firstChild.style, { backgroundImage: `url(pictures/tops-${shape}.webp)`, backgroundSize: `${100 / w}% ${100 / h}%`, backgroundPosition: `${x / (1 - w) * 100}% ${y / (1 - h) * 100}%` }); const r = size.x + slide[0] + (x + w / 2) * size.w; a.classList.toggle('is-off', r < W * .08 || r > W * .95); a.tabIndex = a.matches('.is-off') ? -1 : 0; a.classList.toggle('is-left', r < W * .16); }); }
let turn_ = 0, mine = false; lifts.forEach((a) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { mine = true; lifts.forEach((b) => b.classList.remove('is-up')); } }); });
if (!calm) setInterval(() => { if (mine || document.hidden || document.body.classList.contains('is-loading') || lifts[0].firstChild.style.transform /* still landing */ || scrollY > V * .1) { if (!mine) lifts.forEach((b) => b.classList.remove('is-up')); return; } const see = lifts.filter((a) => !a.matches('.is-off')); lifts.forEach((b) => b.classList.remove('is-up')); if (turn_++ % 2 === 0) see[(turn_ >> 1) % see.length].classList.add('is-up'); }, 1700);
/* Before the film takes over, the water comes to rest: the film starts with a flat one. */
function hold(q) { const k = 1 - span(q, 0, V * HANG * .85); once('calmed', k, () => { wave.style.transform = `scaleY(${k})`; lede.style.opacity = k; lede.inert = k < .5; if (k < .8) lifts.forEach((b) => b.classList.remove('is-up')); }); }
const toStrip = (el) => port.offsetTop + run.from + Math.min(run.strip, W - Math.max(20, (W - el.offsetWidth) / 2) + el.offsetLeft);
if (!calm) {
  strip.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { scene.scrollLeft = 0; scrollTo(0, toStrip(e.target.closest('.card'))); } });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href="#services"], a[href="#why"]'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); const y = a.hash === '#why' ? above.offsetTop + V * 2.95 : toStrip($('h2', strip)); window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y); }, true);
}

/* From above: up through the clouds. Each cloud: where it starts, where it goes, its size, when. */
const clouds = $$('.clouds img'), PATH = [[-46, 34, -12, 8, .8, .6], [48, -30, 16, -12, .95, .62], [-40, -34, -20, -20, 1, .64], [44, 38, 20, 20, 1.15, .66], [-6, 60, -4, 6, 1.3, .68], [10, -58, 6, -4, 1.45, .7]];
function climb() {
  const r = above.getBoundingClientRect(); if (r.bottom < -V || r.top > V * 1.4) return; const go = clamp(-r.top / (r.height - V)); shots.above.at(calm ? 60 : clamp(-r.top / (r.height - V * 1.2)) * 131);
  if (calm) return; const sky = $('.scene', above), k0 = clamp(-r.top / (V * GROW)), open_ = k0 * k0 * (3 - 2 * k0); once('sky', r.top > 0, (v) => { sky.style.visibility = v ? 'hidden' : ''; }); once('hole', open_, () => { sky.style.clipPath = open_ >= 1 ? 'none' : `inset(${hole.map((v) => (v * (1 - open_)).toFixed(1) + 'px').join(' ')} round ${(1 - open_) * 3}px)`; });
  clouds.forEach((c, i) => { const [x, y, X, Y, s, from] = PATH[i], k = ease(span(go, from, from + .2)); c.style.opacity = Math.min(1, k * 2.4); c.style.visibility = k ? '' : 'hidden'; c.style.transform = `translate3d(${lerp(x, X, k) * W / 100}px, ${lerp(y, Y, k) * V / 100}px, 0) scale(${s * lerp(.8, 1.5, k)})`; });
  const p = -r.top / V, off = ease(span(p, 3.02, 3.62)); once('brief', p > 1.02 && off < 1, (v) => { brief.style.visibility = v ? '' : 'hidden'; });
  /* The two lines, then four promises beside the road, one after the other. They stay until the clouds come. */
  if (off < 1) { says.forEach((el, i) => { const e = 1 - (1 - span(p, 1.06 + i * .16, 1.5 + i * .16)) ** 3; el.style.opacity = e * (1 - off); el.style.transform = `translate3d(0, ${(1 - e) * 70 - off * V * .5}px, 0)`; }); cards.forEach((c, i) => { const e = 1 - (1 - span(p, 1.62 + i * .24, 2.02 + i * .24)) ** 3; c.style.opacity = Math.min(1, e * 1.6) * (1 - off); c.style.transform = `translate3d(0, ${(1 - e) * V * .3 - off * V * .5}px, 0)`; }); }
  $('.scene', above).style.setProperty('--white', ease(span(go, .79, .89)));
}

/* Where is my box? The last digit is checked as the reader types. */
const form = $('.number'), field = $('#box'), hint = $('.find .hint'); const TONE = { go: '#2443d6', stop: '#e2552f', done: '#2f9a5a' };
const say = (t, c = '') => { hint.textContent = t; hint.className = 'hint ' + c; };
field.addEventListener('input', () => { const v = clean(field.value); field.value = pretty(v); const f = fault(v); say(v ? f || 'The number is right.' : '', !v ? '' : !f ? 'is-good' : v.length === 11 ? 'is-bad' : ''); });
form.addEventListener('submit', (e) => { e.preventDefault(); const v = clean(field.value), f = fault(v); if (f) { say(f, 'is-bad'); field.focus(); return; } location.href = 'track.html?box=' + v; });
$('.tries').innerHTML = BOXES.map((b) => `<a class="tag" style="display:inline-flex;align-items:center;--c:${TONE[b.tone]}" href="track.html?box=${b.id}"><i></i>${b.state}</a>`).join('');

/* The network: pick a port in India and one abroad, the way draws itself. */
const plan = $('.plan'), names = $$('.stop'), sum = $('.sum'); let ends = ['nhava', 'rotterdam'], turn = 1; const SIDES = ['india', 'abroad'].map((s) => Object.keys(STOPS).filter((k) => STOPS[k][3] === s));
plan.innerHTML = `<svg viewBox="30 40 1040 660" role="group" aria-label="Line plan of the network">${ROADS.map(([a, b]) => `<path class="road" d="${draw([a, b])}"/>`).join('')}<path class="route"/>${Object.entries(STOPS).map(([k, [n, x, y, kind, at]]) => `<g tabindex="0" role="button" data-stop="${k}" aria-label="${n}">${kind === 'india' ? `<rect class="dot" x="${x - 15}" y="${y - 15}" width="30" height="30" rx="4"/>` : `<circle cx="${x}" cy="${y}" r="15"/>`}<circle class="hit" cx="${x}" cy="${y}" r="42"/><text ${at === 'right' ? `x="${x + 32}" y="${y + 9}" text-anchor="start"` : at === 'left' ? `x="${x - 24}" y="${y + 42}" text-anchor="end"` : `x="${x}" y="${y + (y > 420 ? 50 : -28)}" text-anchor="${x < 120 ? 'start" dx="-30' : 'middle'}"`}>${n}</text></g>`).join('')}</svg>`;
const line = $('.route', plan), tween = { kill() {} }; let going = tween;
function trip(move = true) {
  const { path, km, days } = way(...ends); names.forEach((b, i) => { b.textContent = STOPS[ends[i]][0]; b.classList.toggle('is-on', i === turn); b.setAttribute('aria-label', `${i ? 'To' : 'From'} ${STOPS[ends[i]][0]}, next port`); }); $$('g[data-stop]', plan).forEach((g) => g.classList.toggle('is-end', ends.includes(g.dataset.stop)));
  sum.textContent = `About ${km.toLocaleString('en-IN')} km, ${days === 1 ? 'one day' : days + ' days'} by sea`; line.setAttribute('d', draw(path)); $('.net .pill').href = `quote.html?from=${ends[0]}&to=${ends[1]}`;
  const L = line.getTotalLength(); going.kill(); line.style.strokeDasharray = `${L} ${L}`; if (calm || !move) line.style.strokeDashoffset = 0; else going = gsap.fromTo(line, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: .5 + L / 1400, ease: 'power2.inOut' });
}
const pick = (k) => { const side = SIDES[0].includes(k) ? 0 : 1; ends[side] = k; turn = 1 - side; trip(); };
plan.addEventListener('click', (e) => { const g = e.target.closest('g[data-stop]'); if (g) pick(g.dataset.stop); });
plan.addEventListener('keydown', (e) => { const g = e.target.closest('g[data-stop]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.stop); } });
names.forEach((b, i) => b.addEventListener('click', () => { const l = SIDES[i]; ends[i] = l[(l.indexOf(ends[i]) + 1) % l.length]; turn = i; trip(); })); trip(false);

/* The projects: the picture of the row under the pointer follows it, a little behind. */
const jobs = $('.jobs'), peek = $('.peek'), reel = $('div', peek), at = { x: 0, y: 0, tx: 0, ty: 0, on: false };
jobs.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const a = e.target.closest('a[data-pic]'), b = jobs.getBoundingClientRect(); if (a) { at.tx = clamp((e.clientX - b.left) / b.width, .06, .8) * b.width; at.ty = e.clientY - b.top; reel.style.translate = `0 ${-100 * a.dataset.pic}%`; if (!at.on) { at.x = at.tx; at.y = at.ty; } } at.on = !!a; peek.classList.toggle('is-on', at.on); });
jobs.addEventListener('pointerleave', () => { at.on = false; peek.classList.remove('is-on'); });
function follow() { if (!at.on) return; const k = calm ? 1 : .14; at.x += (at.tx - at.x) * k; at.y += (at.ty - at.y) * k; peek.style.transform = `translate3d(${(at.x + 34).toFixed(1)}px, ${(at.y - peek.offsetHeight / 2).toFixed(1)}px, 0) rotate(${clamp((at.tx - at.x) * .03, -7, 7).toFixed(2)}deg)`; }

/* The doors open and the reader goes in. */
const end = $('.end'), doors = $('.doors'), [left, right] = $$('i', doors), inside = $('.inside'), RATIO = 1037 / 1094; let door = '';
function open() {
  if (calm) return; const r = end.getBoundingClientRect(); if (r.top > V || r.bottom < 0) return; const go = clamp(-r.top / (r.height - V)), k = ease(span(go, .36, .96)), h0 = Math.min(V * .8, W * .9 / RATIO), h1 = Math.max(V, W / RATIO) * 1.02, h = lerp(h0, h1, k), w = h * RATIO, y = lerp(V * .9 - h0, (V - h1) / 2, k), x = (W - w) / 2, a = ease(span(go, .06, .8)) * 97, key = [x, y, a].map((v) => v.toFixed(1)).join();
  if (key === door) return; door = key; Object.assign(doors.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px' }); left.style.transform = `rotateY(${-a}deg)`; right.style.transform = `rotateY(${a}deg)`; doors.style.visibility = k >= 1 ? 'hidden' : ''; Object.assign($('.hull').style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px', borderWidth: w * .022 + 'px' });
  inside.style.clipPath = `inset(${Math.max(0, y + 2)}px ${Math.max(0, x + 2)}px ${Math.max(0, V - y - h + 2)}px)`; inside.inert = a < 40;
}
if (calm) inside.style.clipPath = 'none';
lay(); smooth(); const tick = () => { if (!calm) { show(); open(); } climb(); follow(); }; gsap.ticker.add(tick);
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide || !matchMedia('(pointer: coarse)').matches) { wide = innerWidth; lay(); door = ''; sent = {}; ScrollTrigger.refresh(); } }); document.fonts.ready.then(() => { lay(); sent = {}; });
if (!calm) gsap.from('.jobs li', { y: 40, opacity: 0, duration: .9, stagger: .08, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.jobs ul', start: 'top 88%' } });
if (!calm) $$('.jobs h2, .find h2, .net h2').forEach((el) => { if (el.querySelector('button')) gsap.from(el, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }); else gsap.from(split(el), { yPercent: 112, duration: 1.1, stagger: .05, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }); });
/** For the recordings: resolves when both films show the frame that was asked for. */
window.__settled = () => Promise.all($$('video').map((v) => v.seeking ? new Promise((r) => { v.addEventListener('seeked', () => setTimeout(r, 24), { once: true }); }) : 0));
window.nao = { shots, run: () => run, lay };
/* Loading a ship: the more there is on it, the deeper it lies. The page starts right in front of the hull, at its depth marks, and the number at the water is how much has arrived. Then the view pulls back, and the blue wall is the ship. */
const load = $('.load'), ruler = $('.ruler'), under = $('.under'), body = document.body, ready = () => { body.classList.remove('is-loading'); load.remove(); under.remove(); wave.style.transform = sea.style.transform = ''; pulling = false; lay(); sent = {}; };
if (calm || scrollY > 40) ready(); else {
  pulling = true; const again = (() => { try { const v = sessionStorage.getItem('nao'); sessionStorage.setItem('nao', '1'); return v; } catch { return ''; } })(), FAR = 6, GAP = () => Math.min(V * .23, W * .36);
  ruler.innerHTML = under.innerHTML = Array.from({ length: 11 }, (_, i) => `<b style="bottom:calc(var(--gap) * ${i})">${i * 10}</b>`).join('');
  const wants = [document.fonts.ready, ...$$('.pic img').map((i) => i.decode()), (() => { const i = new Image(); i.src = `pictures/tops-${shape}.webp`; return i.decode(); })(), new Promise((r) => { const v = $('video', port); v.readyState > 2 ? r() : v.addEventListener('canplay', r, { once: true }); })], s = { p: 0, z: 0 }; let have = 0;
  wants.forEach((w) => Promise.resolve(w).catch(() => 0).then(() => { have++; })); setTimeout(() => { have = wants.length; }, 3200);
  const draw_ = () => {
    const o = HERO[shape], z = s.z, k = FAR ** (1 - z), x0 = size.x + slide[0] + o.bow * size.w, low = V * .66, x = lerp(W / 2, x0, z) - x0, y = lerp(low, line_, z) - line_;
    pic.style.transform = `translate(${slide[0] + x}px, ${slide[1] + y}px) scale(${k})`; sea.style.transform = `translateY(${y}px)`; hang.style.setProperty('--gap', GAP() + 'px');
    ruler.style.transform = `translate(${x0 + x}px, ${line_ + y}px) scale(${k / FAR}) translateY(${s.p * GAP() * 10}px)`; load.style.setProperty('--on', 1 - clamp(z / .3)); ruler.style.opacity = under.style.opacity = 1 - clamp((z - .25) / .25); under.style.transform = `translate(${x0 + x}px, 0) scale(${k / FAR}) translateY(${s.p * GAP() * 10}px)`;
  };
  const t0 = performance.now(), least = again ? 500 : 1700, count = () => { const cap = Math.min(1, (performance.now() - t0) / least), want = Math.min(ease(cap), .12 + .88 * have / wants.length); s.p += (want - s.p) * .12; if (want >= 1 && s.p > .995) { s.p = 1; gsap.ticker.remove(count); draw_(); pull(); return; } draw_(); };
  gsap.set(lifts.map((a) => a.firstChild), { y: () => -V }); gsap.ticker.add(count); window.__lenis?.stop();
  const pull = () => { const t = gsap.timeline({ onComplete: ready }); t.to(s, { z: 1, duration: 1.7, ease: 'power3.inOut', onUpdate: draw_ }, .12).add(() => { body.classList.remove('is-loading'); window.__lenis?.start(); }, 1.25); [...lifts].reverse().forEach((a, i) => t.to(a.firstChild, { y: 0, duration: .9, ease: 'power3.out', clearProps: 'transform' }, 1.1 + i * .11)); };
}
