import { BOLD, PIN_PATH, box, dot, word } from './flat';
/** The app itself, 100 by 100. */
export function app(g, i) {
  box(g, -50, -50, 100, 100, ['#191919', '#001e36', '#00005b', '#e60023'][i], i === 3 ? 50 : 21);
  if (!i) for (let j = 0; j < 5; j++) { const X = j % 2 ? 13 : -13, H = 26 * (Math.floor(j / 2) - 1), f = ['#f24e1e', '#ff7262', '#a259ff', '#1abcfe', '#0acf83'][j]; dot(g, X, H, 13, f); if (j !== 3) box(g, Math.min(X, 0), H - 13, 13, j === 4 ? 13 : 26, f); }
  if (i === 1 || i === 2) word(g, i === 1 ? 'Ps' : 'Ae', 0, 19, 55, i === 1 ? '#31a8ff' : '#9999ff', 'center', BOLD);
  if (i === 3) { g.fillStyle = 'white'; g.fill(PIN_PATH); }
}
