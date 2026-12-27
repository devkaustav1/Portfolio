import { gsap, ScrollTrigger, $, $$, calm, clamp, ease, lerp, smooth, split } from '../../../_kit/common.js';
import { mount, dive, settle, icon } from './ledger.js';
import { route, drop } from './charts.js';
import { theme, switcher } from './theme.js';
import { fresh, lakh, rupee, due, plural, BANK, FLOOR } from './data.js';
import { plate } from './plates.js';
import logo from '../../logo/logo.svg';
theme(); $('.bar .right').innerHTML = `${switcher()}<a class="pill" href="app.html">Open the app</a>`; $('.mark').innerHTML = logo; $('.last .word').innerHTML = logo; smooth();
const all = fresh(), by = (id) => all.find((v) => v.id === id), small = matchMedia('(max-width: 700px)');

/* The words fade in, letter by letter. */
const letters = (el) => split(el, true), wake = (el, more = {}) => { if (!calm) gsap.from(letters(el), { opacity: 0, y: 22, duration: .9, stagger: .018, ease: 'power3.out', ...more }); };
$$('.say').forEach((el) => { if (!calm) wake(el, { scrollTrigger: { trigger: el, start: 'top 82%' } }); });

/* First screen: the panel rises, the app stands at its foot, then takes the stage. */
const screen = $('.screen'), box = $('.screen > div'), copy = $('.copy'), dark = $('.rise .room'); const tall = !small.matches && innerWidth < 1000 && innerHeight > innerWidth; if (small.matches || tall) box.classList.add('own'); const app = mount(box); let size, place = 0, scene = 0;
const fit = () => { const W = dark.clientWidth, H = dark.clientHeight, w = small.matches ? 390 : tall ? 780 : 1400, h = small.matches ? 720 : tall ? 960 : 896, pad = small.matches ? 14 : 40, big = Math.min((W - pad * 2) / w, (H - pad * 2) / h, 1.25), low = small.matches ? big * .9 : Math.min(big * .94, W * .74 / w); screen.style.setProperty('--w', w + 'px'); screen.style.setProperty('--h', h + 'px'); size = { big, low, from: Math.max(copy.offsetHeight + H * .055, H * .5), to: (H - h * big) / 2 }; put(); };
const put = () => { const u = ease(clamp(place / .5)); gsap.set(screen, { y: lerp(size.from, size.to, u), scale: lerp(size.low, size.big, u) }); if (!calm || u) gsap.set(copy, { y: -160 * u, autoAlpha: 1 - clamp(u * 1.9) }); const s = place > .82 ? 2 : place > .58 ? 1 : 0; if (s !== scene) { const was = scene; scene = s; if (s === 0) app.show('home'); else { if (was === 0) app.show('held'); app.light(s === 2 ? ['TR-2291'] : null); } } };
fit(); addEventListener('resize', fit); document.fonts.ready.then(fit);
ScrollTrigger.create({ trigger: '.rise', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { place = s.progress; put(); } });
if (!calm && matchMedia('(hover: hover)').matches) $$('.room').forEach((d) => { const x = gsap.quickTo(d, '--gx', { duration: 1.4, ease: 'power3' }), y = gsap.quickTo(d, '--gy', { duration: 1.4, ease: 'power3' }); d.addEventListener('pointermove', (e) => { x(e.clientX / innerWidth * 2 - 1); y(e.clientY / innerHeight * 2 - 1); }); });
if (!calm && scrollY < 40) {
  const word = $('.mark svg'), key = word.querySelector('.key'), r = word.getBoundingClientRect(), k = Math.min(9, innerWidth * .46 / r.width), t = gsap.timeline();
  t.from(word, { x: innerWidth / 2 - r.left - r.width / 2, y: innerHeight * .46 - r.top - r.height / 2, scale: k, transformOrigin: '50% 50%', duration: 1, ease: 'expo.inOut' }, .75).from(word.querySelectorAll('path:not(.key)'), { y: 60, opacity: 0, duration: .7, stagger: .04, ease: 'expo.out' }, 0).fromTo(key, { y: 75, opacity: 0 }, { y: 15, opacity: 1, duration: .6, ease: 'expo.out' }, .1).to(key, { y: 0, duration: .6, ease: 'back.out(3)' }, .62)
    .from('.bar nav a, .bar .pill', { y: -20, opacity: 0, duration: .7, stagger: .05, ease: 'power3.out', clearProps: 'all' }, 1.35).from(dark, { y: () => innerHeight, duration: 1.15, ease: 'expo.inOut' }, .85).from(letters($('.copy h1')), { opacity: 0, y: 26, duration: .9, stagger: .022, ease: 'power3.out' }, 1.5).from('.copy p, .copy .pill', { opacity: 0, y: 20, duration: .8, stagger: .1, ease: 'power3.out', clearProps: 'opacity,transform' }, 1.95).from(box, { yPercent: 40, duration: 1.3, ease: 'expo.out' }, 1.65);
}

/* Why, why, why: one step of scroll is one step deeper. */
const v = by('TR-2291'), stage = $('.ask .stage'), tell = $('.tell'); let step = -1; stage.innerHTML = route(v) + '<svg class="drop" aria-hidden="true"></svg>';
{ let w = 0; new ResizeObserver(() => { const c = stage.querySelector('.plate:not(.is-leaving) > *'); if (!c || stage.offsetWidth === w) return; if (w) { stage.top = c.getBoundingClientRect().top - stage.getBoundingClientRect().top; drop(stage, true); } w = stage.offsetWidth; }).observe(stage); }
const lines = [['One invoice, ₹3,42,200', 'On hold. But why?'], ...v.whys.map((w) => [w[0], w[1]]), ['What fixes it', v.fix.say]];
function go(n) {
  if (n === step) return; const down = n > step, first = step < 0; step = n; dive(stage, plate(v, n), down, first); stage.querySelector('.route').classList.toggle('done', n === lines.length - 1); drop(stage, first);
  gsap.killTweensOf(tell.children); tell.innerHTML = `<small>${lines[n][0]}</small><strong>${lines[n][1]}</strong>${n === lines.length - 1 ? `<button class="pill">${v.fix.button}</button>` : ''}`;
  if (!calm && !first) { gsap.from(tell.querySelector('small'), { opacity: 0, duration: .5, delay: .15 }); gsap.from(letters(tell.querySelector('strong')), { opacity: 0, y: down ? 24 : -24, duration: .7, stagger: .009, ease: 'power3.out', delay: .15 }); if (tell.querySelector('.pill')) gsap.from(tell.querySelector('.pill'), { opacity: 0, y: 24, duration: .7, delay: .55, ease: 'power3.out', clearProps: 'transform,opacity' }); }
  tell.querySelector('.pill')?.addEventListener('click', (e) => settle(e.currentTarget, 'Released', (back) => gsap.delayedCall(1.6, back)));
}
go(0); ScrollTrigger.create({ trigger: '.ask', start: 'top top', end: 'bottom bottom', onUpdate: (s) => go(Math.min(4, s.progress * 5 | 0)) });

/* Three cards that do what they say. */
$('.stops').innerHTML = ['TR-2291', 'MC-0461', 'ST-2045', 'NL-55120'].map(by).map((x) => `<div class="r"><b>${x.from}</b><em>${lakh(x.total)}</em>${route(x)}</div>`).join('');
const soon = ['GS-4417', 'HC-2208', 'BL-077', 'OC-6121'].map(by);
$('.queue-mini').innerHTML = soon.map((x) => `<div class="r"><i>${icon('tick')}</i><b>${x.from}</b><span>${rupee(x.total)}</span></div>`).join('');
$('.flags').innerHTML = ['NL-55120', 'TR-2291', 'NB-7702'].map(by).map((x) => `<div class="r"><b>${x.from}</b><em>${icon('flag')}${due(x.due)}</em><span>${x.urgent}</span></div>`).join('');
if (calm) $$('.queue-mini i').forEach((e) => e.classList.add('on')); else {
  const on = { start: 'top 78%' };
  gsap.from('.cards article', { y: 90, opacity: 0, duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', ...on } }); gsap.from('.mini .r', { y: 50, opacity: 0, duration: .9, stagger: .08, delay: .35, ease: 'expo.out', scrollTrigger: { trigger: '.cards', ...on } });
  let n = 0, live = false; ScrollTrigger.create({ trigger: '.queue-mini', start: 'top 80%', end: 'bottom top', onToggle: (s) => { live = s.isActive; } }); const marks = $$('.queue-mini i'); const beat = () => { gsap.delayedCall(.7, beat); if (!live) return; n = (n + 1) % 7; marks.forEach((e, i) => e.classList.toggle('on', i < n)); }; beat();
}

/* Try a payment. */
const purse = $('.wallet'), more = [...soon.slice(0, 2), by('CE-06'), by('GS-4431')], chosen = new Set(['GS-4417', 'HC-2208']); let left = BANK - 1900000; const start = left, view = { s: 900500, a: left - 900500 };
purse.innerHTML = `<div class="queue">${more.map((x) => `<label><input type="checkbox" value="${x.id}"${chosen.has(x.id) ? ' checked' : ''}><i>${icon('tick')}</i><span class="name"><b>${x.from}</b></span><span class="due">${due(x.due)}</span><span class="sum">${rupee(x.total)}</span></label>`).join('')}</div><div class="till"><p class="n"></p><strong class="hero"></strong><div class="tank"><i></i><s></s></div><dl><div><dt>In the bank after</dt><dd class="after"></dd></div><div><dt>Safety floor</dt><dd>${lakh(FLOOR)}</dd></div></dl><button class="pill">Pay now</button></div>`;
const pay = purse.querySelector('.pill'), draw = () => { purse.querySelector('.hero').textContent = rupee(view.s); purse.querySelector('.after').textContent = rupee(view.a); purse.querySelector('.tank i').style.width = Math.max(0, view.a) / start * 100 + '%'; };
function weigh() { const l = more.filter((x) => chosen.has(x.id)), s = l.reduce((t, x) => t + x.total, 0), a = left - s; purse.querySelector('.n').textContent = l.length ? plural(l.length, 'invoice') : 'Pick what to pay'; purse.querySelector('.till').classList.toggle('low', a < FLOOR); purse.querySelector('.tank s').style.left = FLOOR / start * 100 + '%'; if (!pay.dataset.busy) { pay.disabled = !l.length; pay.textContent = a < FLOOR ? `${lakh(FLOOR - a)} below your floor` : 'Pay now'; } gsap.killTweensOf(view); gsap.to(view, { s, a, duration: calm ? 0 : .8, ease: 'expo.out', onUpdate: draw, onComplete: draw }); }
weigh(); purse.addEventListener('change', (e) => { e.target.checked ? chosen.add(e.target.value) : chosen.delete(e.target.value); weigh(); });
pay.addEventListener('click', () => settle(pay, `${plural(chosen.size, 'invoice')} paid`, (back) => gsap.delayedCall(1.5, () => { back(); chosen.clear(); purse.querySelectorAll('input').forEach((i) => { i.checked = false; }); weigh(); })));
if (!calm) { gsap.from('.wallet', { y: 110, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.move .grey', start: 'top 74%' } }); gsap.timeline({ scrollTrigger: { trigger: '.last .word', start: 'top 88%' } }).from('.last .word path:not(.key)', { y: 40, opacity: 0, duration: 1, stagger: .05, ease: 'expo.out' }, 0).fromTo('.last .word .key', { y: 55, opacity: 0 }, { y: 15, opacity: 1, duration: .8, ease: 'expo.out' }, .2).to('.last .word .key', { y: 0, duration: .8, ease: 'back.out(3)' }, .95); }
window.__ready = true;
