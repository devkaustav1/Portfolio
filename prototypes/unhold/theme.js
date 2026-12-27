// Light and dark. The new look spreads softly from the button like light in a room; nothing jumps, nothing flashes.
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'unhold-look';
export const isDark = () => root.dataset.theme === 'dark';
const put = (dark) => { root.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1b1b1c' : '#f4f4f5'); document.querySelectorAll('[data-theme-switch]').forEach((b) => b.setAttribute('aria-checked', dark)); };
export const switcher = (label = 'Dark mode') => `<button class="sun" data-theme-switch role="switch" aria-checked="${isDark()}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="bite${switcher.n = (switcher.n || 0) + 1}"><path fill="#fff" d="M0 0h24v24H0z"/><circle class="bite" cx="25" cy="3" r="7.5" fill="#000"/></mask><circle class="disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#bite${switcher.n})"/><g class="rays" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.6v1.8M12 19.6v1.8M2.6 12h1.8M19.6 12h1.8M5.3 5.3l1.3 1.3M17.4 17.4l1.3 1.3M5.3 18.7l1.3-1.3M17.4 6.6l1.3-1.3"/></g></svg></button>`;
let busy = false;
export function setTheme(dark, from) {
  if (busy || dark === isDark()) return; try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch {}
  if (calm || !document.startViewTransition || !from) { root.classList.add('fades'); put(dark); setTimeout(() => root.classList.remove('fades'), 700); return; }
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.style.setProperty('--tx', x + 'px'); root.style.setProperty('--ty', y + 'px'); root.style.setProperty('--far', far * 1.75 + 'px');
  busy = true; root.classList.add('turning'); const t = document.startViewTransition(() => put(dark)); t.finished.finally(() => { busy = false; root.classList.remove('turning'); });
}
export function theme() {
  let was; try { was = localStorage.getItem(KEY); } catch {} put(was === 'dark'); // The look somebody chose stays.
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-theme-switch]'); if (b) setTheme(!isDark(), b); });
}
