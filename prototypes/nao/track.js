import { gsap, $, $$, calm, clamp } from '../../../_kit/common.js';
import { BOXES, clean, pretty, fault, find } from './box.js';
import logo from '../../logo/logo.svg';
import full from '../../logo/full.svg';
$('.logo').innerHTML = full + logo; const form = $('.number'), field = $('#box'), hint = $('.hint'), tries = $('.tries'), sheet = $('.sheet'), TONE = { go: ['#2443d6', '#fff'], stop: ['#12191f', '#eef0ea'], done: ['#cdf02a', '#12191f'] };
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), say = (t, c = '') => { hint.textContent = t; hint.className = 'hint ' + c; };
let now = null;
function show(b, move = true) {
  now = b; field.value = pretty(b.id); say(''); history.replaceState(null, '', '?box=' + b.id); document.title = `${b.state}: ${pretty(b.id)}. Nao Logistics`; const [c, on] = TONE[b.tone], N = b.log.length - 1;
  $$('button', tries).forEach((t) => t.setAttribute('aria-pressed', t.dataset.id === b.id)); sheet.style.setProperty('--c', c); sheet.style.setProperty('--on', on);
  sheet.innerHTML = `<div class="pane now"><div><h1>${b.state}</h1><p>${b.say}</p></div><dl><div><dt>${b.tone === 'done' ? 'Arrived' : 'At the door'}</dt><dd>${b.due}</dd></div></dl>${b.fix && !b.sent ? `<button class="pill" type="button">${b.fix[0]}</button>` : ''}</div>
<div class="pane ride" role="img" aria-label="${b.from} to ${b.to}, ${b.log[Math.floor(b.at)][0]}"><ol aria-hidden="true">${b.log.map(([n], i) => `<li class="${i <= b.at ? 'was' : ''}">${n}</li>`).join('')}</ol><img src="pictures/truck.webp" alt="" width="1100" height="300"></div>
<div class="pane log"><h2>What happened</h2><ol>${b.log.map(([n, t, s], i) => `<li class="${i < b.at ? 'was' : ''} ${Math.floor(b.at) === i ? 'is' : ''}"><b>${n}</b><span>${t}</span><p>${s}</p></li>`).join('')}</ol></div>
<div class="pane facts"><h2>${b.what}</h2><dl><div><dt>From</dt><dd>${b.from}</dd></div><div><dt>To</dt><dd>${b.to}</dd></div><div><dt>Weight</dt><dd>${b.kg.toLocaleString('en-IN')} kg</dd></div><div><dt>Your person</dt><dd>${b.who}</dd></div></dl></div>`;
  $('.now .pill')?.addEventListener('click', () => { Object.assign(b, { sent: true, state: 'Moving again', tone: 'go', say: b.fix[1], at: 2.4 }); b.log[2][2] = 'Packing list received'; show(b); $('.now h1').tabIndex = -1; $('.now h1').focus({ preventScroll: true }); say(''); });
  drive(move);
  if (!calm && move) { gsap.from($$('.pane', sheet), { y: 40, opacity: 0, duration: .7, stagger: .07, ease: 'expo.out', clearProps: 'transform,opacity' }); }
}
function drive(move) { const r = $('.ride'), t = $('img', r); if (!r) return; const w = r.clientWidth, x = clamp(w * (.06 + .88 * now.at / (now.log.length - 1)) - t.offsetWidth * .86, 10, w - t.offsetWidth - 10); move && !calm ? gsap.fromTo(t, { x: -t.offsetWidth }, { x, duration: 1.5, ease: 'power3.out', delay: .1 }) : gsap.set(t, { x }); }
field.addEventListener('input', () => { const v = clean(field.value); field.value = pretty(v); const f = fault(v); say(v ? f || 'The number is right.' : '', !v ? '' : !f ? 'is-good' : v.length === 11 ? 'is-bad' : ''); });
form.addEventListener('submit', (e) => { e.preventDefault(); const v = clean(field.value), f = fault(v); if (f) return say(f, 'is-bad'); const b = find(v); if (b) return show(b); say(`${pretty(v)} is a real number, but not one of ours. Try one below.`); });
tries.innerHTML = BOXES.map((b) => `<button class="tag" type="button" data-id="${b.id}" style="--c:${{ done: '#2f9a5a', go: '#2443d6', stop: '#e2552f' }[b.tone]}"><i></i>${b.what}</button>`).join(''); tries.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) show(find(t.dataset.id)); });
const asked = clean(new URLSearchParams(location.search).get('box') || ''), hit = find(asked); document.fonts.ready.then(() => { show(hit || BOXES[0]); if (asked && !hit) { field.value = pretty(asked); say(fault(asked) || `${pretty(asked)} is a real number, but not one of ours. Here is a sample.`); } }); addEventListener('resize', () => now && drive(false));
