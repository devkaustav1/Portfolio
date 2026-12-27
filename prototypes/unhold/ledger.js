// The app. mount(element, { route, own }) draws it into any box; the website shows the same app in its first screen.
import { gsap } from 'gsap';
import { fresh, TODAY, COMPANY, BANK, FLOOR, FLOW, REASONS, STEPS, days, rupee, lakh, date, due, plural } from './data.js';
import { plate } from './plates.js';
import { ticks, perDay, ring, timeline, flow, route as way, drop, face } from './charts.js';
import { switcher } from './theme.js';
import logo from '../../logo/logo.svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const I = {
  home: '<path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.4H9.4V20H4z"/>', held: '<path d="M9 5.5v13M15 5.5v13"/>', pay: '<path d="M5 12h13M12.5 6.5 18 12l-5.5 5.5"/>', all: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9.4 8.5h5.2M9.4 12.5h5.2"/>', flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>', tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', back: '<path d="M19 12H6M12 6l-6 6 6 6"/>', find: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', down: '<path d="M12 5v13M6 12l6 6 6-6"/>', bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2 6.4 2 6.4h-15s2-1.4 2-6.4M10.2 19.6a2 2 0 0 0 3.6 0"/>', bars: '<path d="M6 19v-6M12 19V5M18 19V9"/>', ring: '<path d="M12 4v5M12 4a8 8 0 1 1-7.6 10.4M12 4a8 8 0 0 0-7.6 5.6"/>', time: '<path d="M4 7h9M8 12h11M6 17h7"/>', bank: '<path d="M4 9.5 12 5l8 4.5M6 10v7M12 10v7M18 10v7M4 19.5h16"/>', day: '<path d="M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V7M15.5 3.5V7"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const chip = (v) => ({ held: `<span class="chip held">${icon('held')}On hold</span>`, ready: `<span class="chip ready">${icon('pay')}To pay</span>`, paid: `<span class="chip paid">${icon('tick')}Paid</span>`, closed: `<span class="chip paid">${icon('tick')}Closed</span>` })[v.state];
const sum = (l) => l.reduce((s, v) => s + (v.state === 'ready' && v.part || v.total), 0), late = (a, b) => a.due - b.due;

/** A pill that shrinks to a dot, thinks, and comes back with the answer. */
export function settle(button, says, then) {
  if (button.dataset.busy) return; button.dataset.busy = 1; const w = button.offsetWidth, h = button.offsetHeight, text = button.innerHTML; button.style.width = w + 'px';
  if (calm) { button.innerHTML = icon('tick') + says; button.classList.add('is-done'); setTimeout(() => then?.(() => { delete button.dataset.busy; button.innerHTML = text; button.classList.remove('is-done'); button.style.width = ''; }), 700); return; }
  gsap.timeline().to(button, { color: 'transparent', duration: .16 }).to(button, { width: h, duration: .42, ease: 'power3.inOut' }, 0).add(() => { button.innerHTML = '<span class="turn"></span>'; button.classList.add('is-busy'); }, .4)
    .add(() => { button.classList.remove('is-busy'); button.classList.add('is-done'); button.innerHTML = `<span>${icon('tick')}${says}</span>`; button.style.color = ''; }, 1.15).to(button, { width: w, duration: .6, ease: 'expo.out' }, 1.15).from(button, { scale: .86, duration: .6, ease: 'back.out(2.4)' }, 1.15)
    .add(() => then?.(() => { gsap.set(button, { clearProps: 'all' }); delete button.dataset.busy; button.classList.remove('is-done'); button.innerHTML = text; }), 2);
}
/** Goes one plate deeper, or back up: you fall through the spot that matters into the next picture. */
export function dive(stage, html, down = true, quick) {
  const old = stage.querySelector('.plate:not(.is-leaving)'), next = document.createElement('div'); next.className = 'plate'; next.innerHTML = html;
  stage.querySelectorAll('.is-leaving').forEach((e) => { gsap.killTweensOf(e); e.remove(); }); stage.append(next); { const c = next.firstElementChild, b = stage.getBoundingClientRect(); if (c) stage.top = (c.getBoundingClientRect().top - b.top) / (b.width / stage.offsetWidth || 1); }
  if (!old || calm || quick) { old?.remove(); return next; }
  gsap.killTweensOf(old); old.classList.add('is-leaving'); const box = stage.getBoundingClientRect(), mid = (el) => { const f = el.querySelector('.focus'); if (!f) return [50, 50]; const r = f.getBoundingClientRect(); return [(r.left + r.width / 2 - box.left) / box.width * 100, (r.top + r.height / 2 - box.top) / box.height * 100]; };
  const [x, y] = mid(down ? old : next), o = `${x}% ${y}%`;
  gsap.set([old, next], { transformOrigin: o });
  gsap.to(old, { scale: down ? 3.2 : .3, autoAlpha: 0, duration: .75, ease: 'power3.inOut', onComplete: () => old.remove() });
  gsap.fromTo(next, { scale: down ? .22 : 2.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .95, ease: 'expo.out', delay: .2, clearProps: 'transform' });
  next.classList.add('is-new'); return next;
}

export function mount(root, { route = 'home', own = false } = {}) {
  let list = fresh(), bank = BANK, at = route, id = null, depth = 0, tab = 'all', look = 'flow', chartOf = 'days', q = '', picked = null, balance = null;
  root.classList.add('app');
  root.innerHTML = `<aside><button class="logo" data-go="home" aria-label="Unhold, overview">${logo}</button><nav aria-label="Main">${[['home', 'Overview', 'home'], ['held', 'On hold', 'held'], ['pay', 'To pay', 'pay'], ['all', 'All invoices', 'all']].map(([k, n, i]) => `<button data-go="${k}">${icon(i)}<span>${n}</span><b></b></button>`).join('')}</nav><div class="who">${face('Asha')}<span><b>Asha</b>${COMPANY}</span></div></aside>
    <div class="bar-top"><button class="logo small" data-go="home" aria-label="Unhold, overview">${logo}</button><p class="crumbs"></p><button class="seek" data-seek>${icon('find')}<span>Search invoices</span></button>${switcher()}<button class="sun bell" data-bell aria-label="What can’t wait">${icon('bell')}<b></b></button></div><main tabindex="-1"></main><div class="said" role="status"></div>`;
  const main = root.querySelector('main'), $ = (s) => main.querySelector(s), $$ = (s) => [...main.querySelectorAll(s)];
  const held = () => list.filter((v) => v.state === 'held'), ready = () => list.filter((v) => v.state === 'ready').sort(late), urgent = () => list.filter((v) => v.urgent && (v.state === 'held' || v.state === 'ready')).sort(late);
  const say = (t) => { const s = root.querySelector('.said'); s.textContent = t; gsap.killTweensOf(s); gsap.fromTo(s, { autoAlpha: 0, y: calm ? 0 : 16 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'expo.out' }); gsap.to(s, { autoAlpha: 0, duration: .4, delay: 3.2 }); };
  const count = (el) => { if (calm) return; const to = +el.dataset.n, f = el.dataset.as === 'lakh' ? lakh : rupee, o = { n: to * .82 }; gsap.to(o, { n: to, duration: 1.1, ease: 'expo.out', onUpdate: () => { el.textContent = f(o.n); }, onComplete: () => { el.textContent = f(to); } }); };
  const big = (n, as = '') => `<span data-n="${n}" data-as="${as}">${as === 'lakh' ? lakh(n) : rupee(n)}</span>`;

  /** The bank balance for the next weeks, day by day. With `stuck`, held invoices never leave the bank. */
  function forecast(stuck) { let b = bank; const m = new Map(); FLOW.forEach(([t, n]) => m.set(+t, (m.get(+t) || 0) + n)); [...ready(), ...(stuck ? [] : held().filter((v) => !v.fix.close))].forEach((v) => m.set(Math.max(+v.due, +TODAY), (m.get(Math.max(+v.due, +TODAY)) || 0) - (v.part || v.total - (v.state === 'held' && v.fix.keep || 0)))); return Array.from({ length: 23 }, (_, i) => { const t = new Date(2026, 5, 11 + i); b += m.get(+t) || 0; return { t, b }; }); }
  function chart() {
    const a = forecast(), s = forecast(true), W = 560, H = 232, L = 44, R = 12, T = 14, B = 28, top = 8e6, X = (i) => L + i * (W - L - R) / 22, Y = (n) => T + (1 - n / top) * (H - T - B), path = (l) => l.map((p, i) => i ? `H${X(i).toFixed(1)}V${Y(p.b).toFixed(1)}` : `M${X(0)} ${Y(p.b).toFixed(1)}`).join(''), low = a.reduce((m, p, i) => p.b < a[m].b ? i : m, 0);
    return { low: a[low], html: `<div class="chart" data-chart><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bank balance until 3 July. Lowest on ${date(a[low].t)}, ${lakh(a[low].b)}.">${[0, 2, 4, 6, 8].map((n) => `<path class="grid" d="M${L} ${Y(n * 1e6)}H${W - R}"/><text x="${L - 8}" y="${Y(n * 1e6) + 4}" text-anchor="end">${n * 10}</text>`).join('')}${[0, 7, 14, 21].map((i) => `<text x="${X(i)}" y="${H - 6}" text-anchor="${i ? 'middle' : 'start'}">${date(a[i].t)}</text>`).join('')}<path class="floor" d="M${L} ${Y(FLOOR)}H${W - R}"/><text x="${L + 6}" y="${Y(FLOOR) + 15}">Safety floor, ₹15 lakh</text><path class="stuck draw" pathLength="1" d="${path(s)}"/><path class="plan draw" pathLength="1" d="${path(a)}"/><circle class="low" cx="${X(low)}" cy="${Y(a[low].b)}" r="5"/><text class="at" x="${X(low) - 10}" y="${Y(a[low].b) - 9}" text-anchor="end">Lowest, ${lakh(a[low].b)}</text><g class="here"><path/><circle r="5"/><circle r="5"/></g><rect class="catch" x="${L}" y="0" width="${W - L - R}" height="${H - B}" tabindex="0" aria-label="Read the balance day by day with the arrow keys"/></svg><div class="tip" hidden></div></div>`, wire: (box) => {
      const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), here = box.querySelector('.here'), hit = box.querySelector('.catch'); let i = 0;
      const show = (n) => { i = Math.min(22, Math.max(0, n)); const [c1, c2] = here.querySelectorAll('circle'); here.querySelector('path').setAttribute('d', `M${X(i)} ${T}V${H - B}`); c1.setAttribute('cx', X(i)); c1.setAttribute('cy', Y(s[i].b)); c2.setAttribute('cx', X(i)); c2.setAttribute('cy', Y(a[i].b)); here.classList.add('on'); tip.hidden = false; tip.innerHTML = `<b>${date(a[i].t)}</b><span class="k plan">${lakh(a[i].b)}</span><span class="k stuck">${lakh(s[i].b)}</span>`; const f = X(i) / W; tip.style.left = f * 100 + '%'; tip.style.transform = `translateX(${f > .6 ? 'calc(-100% - 12px)' : '12px'})`; }, hide = () => { here.classList.remove('on'); tip.hidden = true; };
      hit.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); show(Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * 22)); }); hit.addEventListener('pointerleave', hide); hit.addEventListener('focus', () => show(low)); hit.addEventListener('blur', hide); hit.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); show(i + k); } });
    } };
  }
  const groups = () => { const m = {}; held().forEach((v) => (m[v.reason] ||= []).push(v)); return Object.entries(m).map(([k, l]) => ({ k, name: REASONS[k], l, n: sum(l) })).sort((a, b) => b.n - a.n); };
  const line = (v) => `<button class="line" data-open="${v.id}"><span class="name"><b>${v.from}</b><small>${v.id}</small></span><span class="why">${v.urgent ? `<i class="flag">${icon('flag')}</i>` : ''}${v.short && v.state !== 'paid' ? v.short : v.urgent && v.state === 'ready' ? v.urgent : ''}</span><span class="st">${chip(v)}</span><span class="due">${v.state === 'paid' ? date(v.on || v.due) : v.state === 'closed' ? '' : due(v.due)}</span><span class="sum">${rupee(v.state === 'ready' && v.part || v.total)}</span></button>`;

  const views = {
    home() {
      const h = held(), r = ready(), u = urgent(), soon = r.filter((v) => days(v.due) <= 7), all = sum(h) + sum(r), g = groups(), c = chart(), d = perDay([...h, ...r]), next = [...h].sort((a, b) => a.due - b.due || b.total - a.total).slice(0, 4);
      const kpi = (name, i, n, more, share, go) => `<button class="kpi" data-go="${go}"><span>${name}${icon(i)}</span><strong>${n}</strong><small>${more}</small>${ticks(share)}</button>`;
      main.innerHTML = `<div class="view home"><header class="hello"><div><p>Good morning, Asha</p><h1>${h.length ? 'Here’s what’s holding your money' : 'Nothing is holding your money'}</h1></div><span class="day">${icon('day')}Thu, 11 June</span>${soon.length ? `<button class="pill" data-go="pay">Pay ${lakh(sum(soon))}</button>` : ''}</header>
        <section class="kpis" aria-label="Today">${kpi('You owe', 'all', big(all, 'lakh'), plural(h.length + r.length, 'invoice'), 1, 'all')}${kpi('On hold', 'held', big(sum(h), 'lakh'), `${all ? Math.round(sum(h) / all * 100) : 0}% of it all`, all ? sum(h) / all : 0, 'held')}${kpi('Due this week', 'pay', big(sum(soon), 'lakh'), `${plural(soon.length, 'invoice')}`, all ? sum(soon) / all : 0, 'pay')}${kpi('In the bank', 'bank', big(bank, 'lakh'), `Lowest ${lakh(c.low.b)}`, c.low.b / bank, 'pay')}</section>
        <section class="card days"><header>${icon('bars')}<h2>${chartOf === 'days' ? 'Due each day' : 'In the bank'}</h2><p class="legend">${chartOf === 'days' ? '<span class="p">To pay</span><span class="h">On hold</span>' : '<span class="plan">If you pay on time</span><span class="stuck">If holds stay</span>'}<small>in lakh</small></p><div class="tabs mini-tabs" role="group" aria-label="Chart"><button data-chart-of="days" aria-pressed="${chartOf === 'days'}">Days</button><button data-chart-of="bank" aria-pressed="${chartOf === 'bank'}">Bank</button></div></header>${chartOf === 'days' ? d.html : c.html}</section>
        <section class="card why-card"><header>${icon('ring')}<h2>Why it’s stuck</h2></header>${h.length ? ring(g, sum(h)) : '<p class="none">Nothing is stuck.</p>'}</section>
        <section class="card wait-card"><header>${icon('time')}<h2>Held since, due on</h2><button class="more" data-go="held" data-look="time">View all</button></header>${h.length ? timeline(next) : '<p class="none">Nothing waits.</p>'}</section>
        <section class="card now"><header>${icon('flag')}<h2>${u.length ? `${u.length} can’t wait` : 'Nothing urgent'}</h2></header>${u.length ? `<ul>${u.slice(0, 4).map((v) => `<li><button data-open="${v.id}"><time>${due(v.due)}</time><span><b>${v.from}</b><small>${v.urgent}</small></span><em>${lakh(v.part && v.state === 'ready' ? v.part : v.total)}</em></button></li>`).join('')}</ul>` : '<p class="none">Everything with a deadline is paid.</p>'}</section></div>`;
      if (chartOf === 'days') d.wire($('.perday')); else c.wire($('[data-chart]'));
    },
    held() {
      const h = held(), g = groups(), L = { flow: 'Flow', time: 'Timeline', list: 'List' };
      main.innerHTML = `<div class="view stuck" data-look="${look}"><header class="top"><h1>${h.length ? `${big(sum(h), 'lakh')} on hold` : 'Nothing on hold'}</h1>${h.length ? `<div class="tabs" role="group" aria-label="Show as">${Object.entries(L).map(([k, n]) => `<button data-look="${k}" aria-pressed="${look === k}">${n}</button>`).join('')}</div>` : ''}</header>${!h.length ? `<div class="clear">${icon('tick')}<p>Every invoice can be paid.</p><button class="pill" data-go="pay">Go to payments</button></div>` : look === 'list' ? `<div class="rows">${g.map((x) => `<h2>${x.name}<b>${lakh(x.n)}</b></h2>${x.l.sort((a, b) => b.total - a.total).map(line).join('')}`).join('')}</div>` : look === 'time' ? `<div class="card">${timeline([...h].sort((a, b) => a.due - b.due || b.total - a.total))}</div>` : '<div class="flowmap" role="group" aria-label="Held invoices, from the step where each one stopped to whoever can move it. Thicker means more money."></div>'}</div>`;
      const map = $('.flowmap'); if (!map) return; flow(map, h); if (!calm) { map.classList.add('is-new'); setTimeout(() => map.classList.remove('is-new'), 2200); }
      let w = map.clientWidth, hh = map.clientHeight; watch = new ResizeObserver(() => { if (map.clientWidth !== w || !map.classList.contains('is-tree') && map.clientHeight !== hh) { w = map.clientWidth; hh = map.clientHeight; flow(map, held()); } }); watch.observe(map);
    },
    pay() {
      const r = ready(); picked ||= new Set(r.filter((v) => days(v.due) <= 4).map((v) => v.id)); picked.forEach((k) => r.some((v) => v.id === k) || picked.delete(k));
      const bands = [['Now', (n) => n <= 1], ['This week', (n) => n > 1 && n <= 4], ['Next week', (n) => n > 4 && n <= 11], ['Later', (n) => n > 11]].map(([n, f]) => [n, r.filter((v) => f(days(v.due)))]).filter((b) => b[1].length);
      main.innerHTML = `<div class="view pay"><header class="top"><h1>${big(sum(r), 'lakh')} to pay</h1></header><div class="queue">${bands.map(([n, l]) => `<h2>${n}</h2>${l.map((v) => `<label data-row="${v.id}"><input type="checkbox" value="${v.id}"${picked.has(v.id) ? ' checked' : ''}><i>${icon('tick')}</i><span class="name"><b>${v.from}</b><small>${v.urgent && !v.whys ? `<em>${icon('flag')}</em>${v.urgent}` : v.whys ? 'Just released' : v.id}</small></span><span class="due">${due(v.due)}</span><span class="sum">${rupee(v.part || v.total)}</span></label>`).join('')}`).join('') || '<p class="none">All paid.</p>'}</div>
        <section class="till"><p class="n"></p><strong class="hero"></strong><div class="tank"><i></i><s></s></div><dl><div><dt>In the bank after</dt><dd class="after"></dd></div><div><dt>Safety floor</dt><dd>${lakh(FLOOR)}</dd></div></dl><button class="pill light" data-pay></button></section></div>`;
      balance = null; till(true);
    },
    all() {
      const T = { all: ['All', () => true], held: ['On hold', (v) => v.state === 'held'], ready: ['To pay', (v) => v.state === 'ready'], urgent: ['Urgent', (v) => urgent().includes(v)], paid: ['Paid', (v) => v.state === 'paid' || v.state === 'closed'] };
      main.innerHTML = `<div class="view list"><header class="top"><h1>All invoices</h1><label class="find">${icon('find')}<input type="search" placeholder="Supplier, number or reason" aria-label="Search invoices" value="${q}"></label></header><div class="tabs" role="group" aria-label="Filter">${Object.entries(T).map(([k, [n, f]]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}<b>${list.filter(f).length}</b></button>`).join('')}</div><div class="rows"></div></div>`;
      const fill = () => { const w = q.trim().toLowerCase(), l = list.filter(T[tab][1]).filter((v) => !w || `${v.from} ${v.id} ${v.short || ''} ${v.waits || ''} ${v.reason ? REASONS[v.reason] : ''} ${v.whys ? v.whys.map((w) => w[1]).join(' ') : ''} ${v.lines[0][0]}`.toLowerCase().includes(w)).sort((a, b) => (a.state === 'paid') - (b.state === 'paid') || late(a, b)); $('.rows').innerHTML = l.map(line).join('') || `<p class="none">Nothing found for “${q.replace(/[<&]/g, '')}”.</p>`; };
      fill(); $('.find input').addEventListener('input', (e) => { q = e.target.value; fill(); });
    },
    one() {
      const v = list.find((x) => x.id === id), n = v.state === 'held' && v.whys ? v.whys.length : 0;
      main.innerHTML = `<div class="view one"><div class="stage"><button class="round back" data-back aria-label="Back">${icon('back')}</button>${n ? `${way(v, depth > n)}<svg class="drop" aria-hidden="true"></svg>` : ''}</div><section class="side"><header><h1>${v.from}</h1><p>${v.id}</p><strong class="hero">${rupee(v.state === 'ready' && v.part || v.total)}</strong><div>${chip(v)}<span class="due${v.urgent && v.state !== 'paid' ? ' hot' : ''}">${v.state === 'paid' ? 'Paid ' + date(v.on || v.due) : v.state === 'closed' ? 'Not paid' : days(v.due) < 7 ? 'Due ' + due(v.due).toLowerCase().replace(/^[a-z]+day$/, (x) => 'on ' + x[0].toUpperCase() + x.slice(1)).replace('on Today', 'today') : 'Due ' + due(v.due)}</span></div>${v.urgent && (v.state === 'held' || v.state === 'ready') ? `<p class="hurry">${icon('flag')}${v.urgent}</p>` : ''}</header><div class="chain" aria-live="polite"></div><div class="act"></div></section></div>`;
      depth = Math.min(depth, n + 1); dive($('.stage'), plate(v, depth), true, true); rail(v, n); chain(v, n); if (n) { let w = 0; watch = new ResizeObserver(() => { const st = $('.stage'), c = st?.querySelector('.plate:not(.is-leaving) > *'); if (!c || st.offsetWidth === w) return; if (w) { const b = st.getBoundingClientRect(); st.top = (c.getBoundingClientRect().top - b.top) / (b.width / st.offsetWidth || 1); drop(st, true); } w = st.offsetWidth; }); watch.observe($('.stage')); }
    },
  };
  /** The rail on top: where it stopped, and once it is dealt with, on to the bank. */
  function rail(v, n) { const o = $('.route'); if (!o || !n) return; o.classList.toggle('done', depth > n); o.classList.toggle('open', depth > 0); drop($('.stage')); }
  function chain(v, n) {
    const c = $('.chain'), a = $('.act');
    if (!n) { c.innerHTML = `<p class="ok">${v.state === 'ready' ? (v.fix?.keep ? `${rupee(v.fix.keep)} kept back for ${v.fix.keepFor}.` : 'Nothing in the way.') : v.state === 'closed' ? 'You already paid this one.' : 'Paid in full.'}</p>`; a.innerHTML = v.state === 'ready' ? `<button class="pill" data-paynow>Pay ${rupee(v.part || v.total)}</button>` : ''; return; }
    const shown = v.whys.slice(0, depth); while (c.children.length > shown.length + (depth > n ? 1 : 0)) c.lastChild.remove();
    shown.forEach(([ask, tell], i) => { if (!c.children[i] || c.children[i].dataset.end) { c.querySelector('[data-end]')?.remove(); const b = document.createElement('button'); b.dataset.depth = i + 1; b.innerHTML = `<small>${ask}</small><strong>${tell}</strong>`; c.append(b); if (!calm && i === shown.length - 1) gsap.from(b, { y: 28, autoAlpha: 0, duration: .8, delay: .25, ease: 'expo.out' }); } c.children[i].classList.toggle('is', i === depth - 1); });
    if (depth > n && !c.querySelector('[data-end]')) { const b = document.createElement('p'); b.dataset.end = 1; b.innerHTML = `<small>What fixes it</small><strong>${v.fix.say}</strong>`; c.append(b); if (!calm) gsap.from(b, { y: 28, autoAlpha: 0, duration: .8, delay: .25, ease: 'expo.out' }); }
    a.innerHTML = depth < n ? `<button class="pill deeper" data-deeper>${v.whys[depth][0]}${icon('down')}</button>` : depth === n ? `<button class="pill deeper" data-deeper>What fixes it?${icon('down')}</button>` : `<button class="pill fix" data-fix>${v.fix.button}</button>`;
    c.lastChild?.scrollIntoView?.({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  function to(n) { const v = list.find((x) => x.id === id), k = v.whys.length; n = Math.max(0, Math.min(k + 1, n)); if (n === depth) return; const down = n > depth; depth = n; dive($('.stage'), plate(v, n), down); rail(v, k); chain(v, k); }
  function till(first) {
    const l = ready().filter((v) => picked.has(v.id)), s = sum(l), after = bank - s, top = Math.max(bank, 6e6), o = balance || { s: first && !calm ? s * .8 : s, a: first && !calm ? bank : after };
    $('.till .n').textContent = l.length ? plural(l.length, 'invoice') : 'Pick what to pay'; balance = o; gsap.killTweensOf(o);
    const put = () => { if (!$('.till')) return; $('.till .hero').textContent = rupee(o.s); $('.after').textContent = rupee(o.a); $('.tank i').style.width = Math.max(0, o.a) / top * 100 + '%'; }; $('.tank s').style.left = FLOOR / top * 100 + '%'; $('.till').classList.toggle('low', after < FLOOR);
    calm ? (Object.assign(o, { s, a: after }), put()) : gsap.to(o, { s, a: after, duration: .8, ease: 'expo.out', onUpdate: put }); put();
    const b = $('[data-pay]'); if (!b.dataset.busy) { b.textContent = after < FLOOR ? 'Pay anyway' : 'Pay now'; b.disabled = !l.length; }
  }
  let watch, from = 'home';
  function show(next, how = {}) {
    watch?.disconnect(); if (next === 'one') { if (at !== 'one') from = at; id = how.id; depth = how.depth || 0; } at = next; views[at](); if (!how.stay) main.scrollTop = 0;
    root.dataset.at = at; root.querySelectorAll('aside [data-go]').forEach((b) => { const on = b.dataset.go === (at === 'one' ? from : at); if (b.closest('nav')) b.toggleAttribute('aria-current', on); const n = { held: held().length, pay: ready().length }[b.dataset.go]; const c = b.querySelector('b'); if (c) c.textContent = n || ''; });
    { const one = at === 'one' && list.find((x) => x.id === id), names = { home: 'Overview', held: 'On hold', pay: 'To pay', all: 'All invoices' }; root.querySelector('.crumbs').innerHTML = `<span>${COMPANY}</span>${one ? `<button data-go="${from}">${names[from]}</button><b>${one.from}</b>` : `<b>${names[at]}</b>`}`; root.querySelector('.bell b').textContent = urgent().length || ''; }
    main.querySelectorAll('.top [data-n], .kpi [data-n]').forEach(count);
    if (!calm && !how.stay) { const parts = at === 'one' ? $$('.side > *') : $$('.hello, .top, .kpi, .card, .queue > *, .till, .list > .tabs, .rows > *'); gsap.from(parts.slice(0, 16), { y: 26, opacity: 0, duration: .8, stagger: .035, ease: 'expo.out', clearProps: 'all' }); if (at === 'one') gsap.from($('.plate'), { scale: .9, autoAlpha: 0, duration: .9, ease: 'expo.out', clearProps: 'all' }); }
    if (own && !how.pop) { const h = '#' + (at === 'one' ? `${id}` : at); if (location.hash !== h) history.pushState({}, '', h); }
    if (how.focus) main.focus({ preventScroll: true });
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return; const s = b.dataset, v = list.find((x) => x.id === id); if (s.go && s.look) look = s.look;
    if (s.go) show(s.go, { focus: 1 }); else if (s.open) show('one', { id: s.open, focus: 1 }); else if ('back' in s) depth ? to(depth - 1) : show(from, { focus: 1 }); else if ('deeper' in s) to(depth + 1); else if (s.depth) to(+s.depth);
    else if (s.look) { look = s.look; show('held', { stay: 1 }); $(`.tabs [data-look=${look}]`).focus({ preventScroll: true }); } else if (s.chartOf) { chartOf = s.chartOf; const y = main.scrollTop; views.home(); main.scrollTop = y; $(`[data-chart-of=${chartOf}]`).focus({ preventScroll: true }); } else if ('seek' in s) { tab = 'all'; show('all'); $('.find input').focus({ preventScroll: true }); } else if ('bell' in s) { q = ''; tab = 'urgent'; show('all', { focus: 1 }); }
    else if (s.tab) { tab = s.tab; views.all(); $(`[data-tab=${tab}]`).focus({ preventScroll: true }); }
    else if ('fix' in s) settle(b, v.fix.close ? 'Closed' : 'Released', () => { if (v.fix.close) v.state = 'closed'; else { v.state = 'ready'; v.part = v.total - (v.fix.keep || 0); if (v.urgent) picked?.add(v.id); } say(v.fix.close ? `${lakh(v.total)} stays in the bank` : `${v.from} moved to To pay`); if (at === 'one' && id === v.id) show('one', { id, stay: 1 }); });
    else if ('paynow' in s) settle(b, 'Paid', () => { bank -= v.part || v.total; v.state = 'paid'; v.on = TODAY; v.total = v.part || v.total; say(`${rupee(v.total)} sent to ${v.from}`); if (at === 'one' && id === v.id) show('one', { id, stay: 1 }); });
    else if ('pay' in s) { const l = ready().filter((x) => picked.has(x.id)); settle(b, `${plural(l.length, 'invoice')} paid`, () => { const n = sum(l); l.forEach((x) => { x.state = 'paid'; x.on = TODAY; x.total = x.part || x.total; }); bank -= n; picked.clear(); say(`${lakh(n)} sent`); if (at !== 'pay') return; const rows = l.map((x) => $(`[data-row="${x.id}"]`)).filter(Boolean); calm ? show('pay', { stay: 1 }) : gsap.to(rows, { x: 60, autoAlpha: 0, height: 0, paddingBlock: 0, marginBlock: 0, duration: .5, stagger: .06, ease: 'power3.inOut', onComplete: () => at === 'pay' && show('pay', { stay: 1 }) }); }); }
  });
  root.addEventListener('change', (e) => { if (e.target.type !== 'checkbox') return; e.target.checked ? picked.add(e.target.value) : picked.delete(e.target.value); till(); });
  root.addEventListener('keydown', (e) => { if (at !== 'one' || e.target.matches('input')) return; if (e.key === 'Escape') depth ? to(depth - 1) : show(from, { focus: 1 }); });
  if (own) { const read = () => { const h = decodeURIComponent(location.hash.slice(1)); if (views[h] && h !== 'one') show(h, { pop: 1 }); else if (list.some((v) => v.id === h)) show('one', { id: h, pop: 1 }); else show('home', { pop: 1 }); }; addEventListener('popstate', read); read(); } else show(at);
  return { show, to, light: (ids) => $('.flowmap')?.light?.(ids), look: (k) => { look = k; if (at === 'held') show('held', { stay: 1 }); }, get at() { return at; }, reset() { list = fresh(); bank = BANK; picked = null; depth = 0; show('home'); } };
}
