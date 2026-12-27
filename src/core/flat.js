/** What the pictures of Skills and "What I can offer" are drawn with. */
export const INK = '#111110', CREAM = '#fffaf0', BLUE = '#2335fa', PINK = '#ff4f93', YELLOW = '#ffd21f', LIME = '#cdf53c', RED = '#f43c29';
const TAU = Math.PI * 2;
export function box(g, x, y, w, h, fill, r = 0) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
export function dot(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }
export function at(g, x, y, s, a, draw) { if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); draw(); g.restore(); }
export function line(g, d, colour, width) { g.strokeStyle = colour; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? new Path2D(d) : d); }
/** The site's typefaces, in a size. */
export const TALL = (px) => `400 ${px}px 'Bebas Neue'`, BOLD = (px) => `700 ${px}px 'Space Grotesk'`, PLAIN = (px) => `400 ${px}px 'Space Grotesk'`;
export function word(g, text, x, y, size, fill = INK, align = 'left', font = TALL) { g.font = font(size); g.textAlign = align; g.fillStyle = fill; g.fillText(text, x, y); }
/** Two eyes and a smile, 60 wide, that can look somewhere. */
export function face(g, colour, x = 0, y = 0) { dot(g, x - 15, y - 8, 7, colour); dot(g, x + 15, y - 8, 7, colour); g.save(); g.translate(x, y); line(g, 'M-22 10Q0 36 22 10', colour, 6); g.restore(); }
/** The flower of the site. Its petals turn, its face stays upright. */
export function flower(g, x, y, s, turn, petal, look = [0, 0], eye = INK, smile = CREAM) {
  at(g, x, y, s, 0, () => {
    g.save(); g.rotate(turn); g.fillStyle = petal; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.moveTo(Math.cos(a) * 68 + 27, Math.sin(a) * 68); g.arc(Math.cos(a) * 68, Math.sin(a) * 68, 27, 0, TAU); }
    g.moveTo(68, 0); g.arc(0, 0, 68, 0, TAU); g.fill(); g.restore();
    dot(g, 0, 0, 47, eye); face(g, smile, look[0], look[1]);
  });
}
export const PIN_PATH = new Path2D('M-14 45 C-19 27 -9 9 -10 2 C-18 -24 8 -27 3 -9 L-1 8 C-1 22 21 16 21 -9 C21 -35 -22 -33 -22 -5 Q-22 3 -17 8 L-19 15 C-46 5 -29 -37 3 -34 C50 -32 35 37 5 24 Q-1 23 -4 19 Q-6 32 -14 45');
