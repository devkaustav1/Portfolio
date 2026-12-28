import LOGO from './logo.svg';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
$('.logo').innerHTML = LOGO;

/* Pick a day. */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], week = $('.week'); week.innerHTML = DAYS.map((d) => `<button type="button" aria-label="${d}" aria-pressed="false">${d.slice(0, 3)}</button>`).join('');
const choose = (i) => { $$('button', week).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#out').textContent = `${DAYS[i]}, 08:00`; $('#in').textContent = `${DAYS[(i + 1) % 7]}, 20:00`; }; $$('button', week).forEach((b, i) => b.addEventListener('click', () => choose(i))); choose(3);
/* The label: the usual care symbols, drawn on one 100 by 100 grid. */
const TUB = '<path d="M6 26l10 56h68l10-56"/><path d="M8 38q10-9 21 0t21 0 21 0 21 0"/>', CARE = [[TUB + '<path d="M38 60h24M50 48v24" opacity="0"/><circle cx="50" cy="62" r="3" fill="currentColor"/>', 'Washed cool, unless you say otherwise.'], ['<rect x="10" y="12" width="80" height="76" rx="4"/><path d="M10 30q40 30 80 0"/>', 'Wool dries on a line.'], ['<path d="M8 78h84l-8-34q-3-14-18-14H34M8 78q2-30 34-30h41"/><circle cx="52" cy="64" r="3" fill="currentColor"/>', 'Shirts are ironed low.'], ['<path d="M50 10l44 78H6z"/><path d="M22 96L82 26" /><path d="M78 96L22 30"/>', 'No bleach. Ever.'], ['<path d="M34 8h22v44q0 8 8 13l10 7q14 10 6 20-8 9-22 2L42 84q-8-5-8-15z"/><path d="M34 22h22M62 65q-8 4-8 14"/>', 'Socks come back in pairs.']];
$('.label ul').innerHTML = CARE.map(([d, t]) => `<li><svg viewBox="0 0 100 100" aria-hidden="true">${d}</svg><p>${t}</p></li>`).join('');
$('.btn').addEventListener('click', () => { $('.book p').textContent = 'This is a concept, so you still have to do your own laundry.'; });

/* The words first. The washing is hung out once they can be read: it comes in a file of its own, after the first picture. */
requestAnimationFrame(() => setTimeout(() => { document.head.append(Object.assign(document.createElement('script'), { src: 'scene.js' })); }));
