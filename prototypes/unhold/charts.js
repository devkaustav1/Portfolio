// The pictures of the app: ticks, days, ring, timeline, flow and route. Greys carry the amounts, red marks what is wrong, ice is the way out.
import { TODAY, STEPS, days, rupee, lakh, date, due, plural } from './data.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sum = (l) => l.reduce((s, v) => s + (v.state === 'ready' && v.part || v.total), 0), DAY = 864e5;
export const face = (n) => `<i class="ava" title="${n}">${n[0]}</i>`;

/** A share as a row of ticks. */
export const ticks = (share, n = 24) => `<span class="ticks" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${(i + .5) / n < share ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</span>`;

/** What falls due on each day. One day is always picked out; the pointer or the arrow keys pick another. */
export function perDay(list, icons) {
  const N = 20, cols = Array.from({ length: N }, (_, i) => { const l = list.filter((v) => Math.max(0, days(v.due)) === i); return { t: new Date(+TODAY + i * DAY), pay: sum(l.filter((v) => v.state === 'ready')), held: sum(l.filter((v) => v.state === 'held')) }; });
  const most = Math.max(...cols.map((c) => c.pay + c.held), 1), step = most > 1e6 ? 5e5 : most > 4e5 ? 2e5 : 1e5, top = Math.ceil(most / step) * step, first = cols.reduce((m, c, i) => c.pay + c.held > cols[m].pay + cols[m].held ? i : m, 0);
  return { html: `<div class="perday" role="img" aria-label="${cols.filter((c) => c.pay + c.held).map((c) => `${date(c.t)}: ${lakh(c.pay)} to pay, ${lakh(c.held)} on hold`).join('. ')}"><div class="lines">${Array.from({ length: top / step + 1 }, (_, i) => `<i style="bottom:${i * step / top * 100}%"><b>${i * step / 1e5}</b></i>`).join('')}</div><div class="cols" tabindex="0" aria-label="Pick a day with the arrow keys">${cols.map((c, i) => `<div data-i="${i}" style="--i:${i}"><span style="height:${(c.pay + c.held) / top * 100}%">${c.held ? `<i class="h" style="flex:${c.held}"></i>` : ''}${c.pay ? `<i class="p" style="flex:${c.pay}"></i>` : ''}</span><em>${i % 4 ? '' : date(c.t)}</em></div>`).join('')}</div><div class="tip"></div></div>`,
    wire(box) {
      const tip = box.querySelector('.tip'), row = box.querySelector('.cols'), kids = [...row.children]; let at = -1;
      const pick = (i) => { i = Math.max(0, Math.min(N - 1, i)); if (i === at) return; kids[at]?.classList.remove('is'); at = i; kids[i].classList.add('is'); const c = cols[i], x = (i + .5) / N; tip.innerHTML = `<b>${date(c.t)}</b><span><i class="p"></i>To pay<em>${lakh(c.pay)}</em></span><span><i class="h"></i>On hold<em>${lakh(c.held)}</em></span>`; tip.style.setProperty('--x', x * 100 + '%'); tip.classList.toggle('left', x > .6); };
      pick(first); row.addEventListener('pointermove', (e) => { const r = row.getBoundingClientRect(); pick(Math.floor((e.clientX - r.left) / r.width * N)); }); row.addEventListener('pointerleave', () => pick(first)); row.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pick(at + k); } });
    } };
}

/** The reasons as a ring, with the list beside it. */
export function ring(groups, all) {
  const R = 52, L = 2 * Math.PI * R, gap = groups.length > 1 ? 3 : 0; let at = 0; const n = groups.reduce((s, g) => s + g.l.length, 0);
  return `<div class="ring"><div class="o"><svg viewBox="0 0 132 132" aria-hidden="true">${groups.map((g, i) => { const len = g.n / all * L, d = `<circle class="s${i + 1}" cx="66" cy="66" r="${R}" stroke-dasharray="${Math.max(1, len - gap)} ${L}" stroke-dashoffset="${-at}" data-s="${i}"/>`; at += len; return d; }).join('')}</svg><p><strong>${n}</strong>on hold</p></div><ul>${groups.map((g, i) => `<li><button data-go="held" data-s="${i}"><i class="s${i + 1}"></i>${g.name}<em>${Math.round(g.n / all * 100)}%</em></button></li>`).join('')}</ul></div>`;
}

/** From the day it was held to the day it is due. The line is today. */
export function timeline(list) {
  const a = Math.min(...list.map((v) => days(v.since))) - 1, b = Math.max(...list.map((v) => days(v.due))) + (matchMedia('(max-width: 700px)').matches ? 8 : 3), X = (n) => (n - a) / (b - a) * 100, weeks = []; for (let n = a; n <= b; n++) { const t = new Date(+TODAY + n * DAY); if (t.getDay() === 1 && b - n > 1.5) weeks.push([n, t]); }
  return `<div class="time"><div class="axis"><span></span><div>${weeks.map(([n, t]) => `<i class="${Math.abs(n) < 5 ? 'near' : ''}" style="left:${X(n)}%">${date(t)}</i>`).join('')}<b style="left:${X(0)}%">Today</b></div></div><div class="body"><div class="grid" aria-hidden="true"><span></span><div>${weeks.map(([n]) => `<i style="left:${X(n)}%"></i>`).join('')}<b style="left:${X(0)}%"></b></div></div>${list.map((v, i) => { const s = X(days(v.since)), e = X(days(v.due)), t = X(0); return `<button data-open="${v.id}" class="${v.urgent ? 'now' : ''}" style="--i:${i}" aria-label="${v.from}, ${rupee(v.total)}, ${v.short}. Held since ${date(v.since)}, due ${due(v.due)}, waits for ${v.waits}."><span class="who-it"><b>${v.from}</b><small>${lakh(v.total)}</small></span><div><i class="span" style="left:${s}%;width:${Math.max(e - s, 2)}%"><u style="width:${(t - s) / Math.max(e - s, 2) * 100}%"></u></i><span class="tag" style="left:${s}%;width:${Math.max(e - s, 2)}%">${face(v.waits)}<q>${v.short}</q></span><em style="left:${e}%">${due(v.due)}</em></div></button>`; }).join('')}</div></div>`;
}

/** Every held invoice is one thread: from the step where it stopped, to whoever can move it. As thick as the money. */
export function flow(box, list) {
  const small = box.clientWidth < 640, W = box.clientWidth, H = box.clientHeight, inv = [...list].sort((a, b) => a.stop - b.stop || b.total - a.total), used = STEPS.map((name, i) => ({ name, i, l: inv.filter((v) => v.stop === i) }));
  const node = (v) => `<button class="inv${v.urgent ? ' now' : ''}" data-open="${v.id}" data-t="${v.id}" aria-label="${v.from}, ${rupee(v.total)}. ${v.short}. Stopped at ${STEPS[v.stop]}, waits for ${v.waits}${v.urgent ? ', urgent' : ''}."><b>${v.from}</b><small>${v.short}</small><em>${lakh(v.total)}</em></button>`;
  if (small) { // On a phone the process runs down, and what stopped there branches off.
    box.classList.add('is-tree'); box.innerHTML = used.map((s, k) => `<section class="${s.l.length ? '' : 'free'}"><h2><i>${k + 1}</i>${s.name}<b>${s.l.length ? lakh(sum(s.l)) : ''}</b></h2>${s.l.map((v) => `<div>${node(v)}${face(v.waits)}</div>`).join('')}</section>`).join(''); return; }
  box.classList.remove('is-tree');
  const head = 34, h = (H - head) / inv.length, all = sum(inv), k = Math.min(h * .62 / Math.max(...inv.map((v) => v.total)), (H - head) * .52 / all), x1 = 132, x2 = W * .345, x3 = W * .345 + Math.min(330, W * .33), x4 = W - 128, th = (v) => Math.max(2.5, v.total * k);
  const mid = new Map(inv.map((v, i) => [v.id, head + h * (i + .5)])), avg = (l) => l.reduce((s, v) => s + mid.get(v.id), 0) / l.length;
  /** Puts bundles near the threads they hold, and pushes them apart where they would touch. */
  const spread = (gs, gap) => { gs.forEach((g) => { g.h = g.l.reduce((s, v) => s + th(v), 0) + (g.l.length - 1) * 2; g.y = avg(g.l) - g.h / 2; }); for (let n = 0; n < 40; n++) { gs.forEach((g, i) => { const b = gs[i + 1]; if (b) { const o = g.y + g.h + gap - b.y; if (o > 0) { g.y -= o / 2; b.y += o / 2; } } }); } gs[0] && (gs[0].y = Math.max(head + 6, gs[0].y)); gs.forEach((g, i) => { if (i) g.y = Math.max(g.y, gs[i - 1].y + gs[i - 1].h + gap); }); return gs; };
  const left = spread(used.filter((s) => s.l.length), 30), right = spread(Object.values(inv.reduce((m, v) => ((m[v.waits] ||= { name: v.waits, l: [] }).l.push(v), m), {})).sort((a, b) => avg(a.l) - avg(b.l)), 30);
  const rib = (xa, ya, xb, yb, t) => { const m = (xa + xb) / 2; return `M${xa} ${ya - t / 2}C${m} ${ya - t / 2} ${m} ${yb - t / 2} ${xb} ${yb - t / 2}V${yb + t / 2}C${m} ${yb + t / 2} ${m} ${ya + t / 2} ${xa} ${ya + t / 2}Z`; }, d = new Map(inv.map((v) => [v.id, ['', '']]));
  left.forEach((g) => { let y = g.y; g.l.forEach((v) => { const t = th(v); d.get(v.id)[0] = rib(x1, y + t / 2, x2, mid.get(v.id), t); y += t + 2; }); }); right.forEach((g) => { let y = g.y; [...g.l].sort((a, b) => mid.get(a.id) - mid.get(b.id)).forEach((v) => { const t = th(v); d.get(v.id)[1] = rib(x3, mid.get(v.id), x4, y + t / 2, t); y += t + 2; }); });
  box.innerHTML = `<p class="cap" style="left:0">Stopped at</p><p class="cap" style="left:${x2 + 14}px">Invoice</p><p class="cap" style="right:0">Waits for</p><svg width="${W}" height="${H}" aria-hidden="true">${inv.map((v, i) => `<g data-t="${v.id}" class="${v.urgent ? 'now' : ''}" style="--i:${i}"><path d="${d.get(v.id)[0]}"/><path d="${d.get(v.id)[1]}"/></g>`).join('')}</svg>${left.map((g) => `<div class="end-l" data-has="${g.l.map((v) => v.id).join(' ')}" style="top:${g.y}px;height:${g.h}px;width:${x1}px"><i></i><p><b>${g.name}</b><small>${lakh(sum(g.l))}</small></p></div>`).join('')}${right.map((g) => `<div class="end-r" data-has="${g.l.map((v) => v.id).join(' ')}" style="top:${g.y}px;height:${g.h}px;left:${x4}px"><i></i><p><b>${g.name}</b><small>${lakh(sum(g.l))}</small></p></div>`).join('')}${inv.map((v) => `<div class="slot" style="left:${x2}px;width:${x3 - x2}px;top:${mid.get(v.id) - h / 2 + 3}px;height:${h - 6}px">${node(v)}</div>`).join('')}`;
  const lit = (ids) => { box.classList.toggle('has', !!ids); box.querySelectorAll('[data-t]').forEach((e) => e.classList.toggle('lit', !!ids?.includes(e.dataset.t))); box.querySelectorAll('[data-has]').forEach((e) => e.classList.toggle('lit', !!ids && e.dataset.has.split(' ').some((x) => ids.includes(x)))); };
  box.light = lit; if (box.wired) return; box.wired = 1;
  const over = (e) => { const t = e.target.closest?.('[data-t], [data-has]'); box.light(t ? (t.dataset.t ? [t.dataset.t] : t.dataset.has.split(' ')) : null); }; box.addEventListener('pointerover', over); box.addEventListener('pointerleave', () => box.light(null)); box.addEventListener('focusin', over); box.addEventListener('focusout', () => box.light(null));
}

/** The way of one invoice through the company. `done` when the reason is dealt with: then the line runs on to the bank. */
export const route = (v, done) => `<ol class="route${done ? ' done' : ''}" style="--at:${v.stop}" aria-label="Order, delivery, invoice, approval, payment. Stopped at ${STEPS[v.stop]}.">${STEPS.map((s, i) => `<li class="${i < v.stop ? 'was' : i === v.stop ? 'stop' : 'next'}" style="--i:${i - v.stop - 1}"><i></i><span>${s}</span></li>`).join('')}</ol>`;
/** Draws the drop from the step that stopped to the picture under it: right angles, round corners. */
export function drop(stage, quick) {
  const line = stage.querySelector('.drop'), li = stage.querySelector('.route .stop'); if (!line || !li) return; const b = stage.getBoundingClientRect(), z = b.width / stage.offsetWidth || 1, r = li.getBoundingClientRect(), x = (r.left + r.width / 2 - b.left) / z, y = (r.bottom - b.top) / z + 5, c = stage.offsetWidth / 2 + (stage.shift || 0), end = Math.max(y + 20, (stage.top || 200) - 12), m = Math.min(y + 34, (y + end) / 2), k = Math.min(10, Math.abs(c - x) / 2, (end - y) / 2), s = Math.sign(c - x), d = Math.abs(c - x) < 2 ? `M${x} ${y}V${end}` : `M${x} ${y}V${m - k}Q${x} ${m} ${x + s * k} ${m}H${c - s * k}Q${c} ${m} ${c} ${m + k}V${end}`;
  line.innerHTML = `<path d="${d}" pathLength="1"/><circle cx="${Math.abs(c - x) < 2 ? x : c}" cy="${end}" r="3.5"/>`; if (!calm && !quick) { line.classList.remove('go'); line.getBoundingClientRect(); line.classList.add('go'); }
}
