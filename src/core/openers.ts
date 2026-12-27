import { blend, shaded } from '../stage/blocks';
import { flat } from '../stage/flat';
import { arc, at, createSpace, disc, hole, move, rect, size, turnX, turnY, turnZ, type Pen, type Place, type Point, type Ring, type Space, type Tones } from '../stage/space';
import type { SectionId } from './smoothScroll';

/**
 * How each section opens: something out of its own world closes over the page, and opens onto the next. Toy blocks for
 * home, his own face for About, a star for Skills, a record for Work, the pointer and its box for Services, and the town
 * itself for the end. `cover` and `open` run from 0 to 1, evenly; every one has its own easing. All of it is drawn, the
 * solid things with the camera of the landing and the city, so there is nothing to download.
 */
const INK = '#141414', PAPER = '#fffaf0', YELLOW = '#ffdd28', PINK = '#ff2873', RED = '#ef3f2f', BLUE = '#2335fa';
/** Seconds for closing over the page and for opening onto the next. */
export const PACE: Record<SectionId, [cover: number, open: number]> = { top: [.74, .6], about: [.72, .66], skills: [.46, .62], work: [.46, .62], services: [.46, .62], contact: [.72, .7] };
/** What the number is written in, should it be needed on top, its size as part of the screen, and how far down it stands. */
export const NUMBER: Record<SectionId, { colour: string; size: number; at: number }> = {
  top: { colour: INK, size: 0.2, at: 0.5 }, about: { colour: YELLOW, size: 0.14, at: 0.9 }, skills: { colour: INK, size: 0.16, at: 0.86 }, work: { colour: PAPER, size: 0.12, at: 0.5 },
  services: { colour: PAPER, size: 0.16, at: 0.86 }, contact: { colour: INK, size: 0.16, at: 0.86 }
};
/** The radius of the record's label, as part of the screen: he runs on it. */
export const LABEL = 0.17;

type C = CanvasRenderingContext2D;
interface Scene { c: C; W: number; H: number; /** From the middle to a corner. */ reach: number; side: number; cover: number; open: number; time: number; /** For solids: dots are units, 0, 0 is the middle of the screen, y goes up, and what is at z = 0 is as large as it says. */ k: Pen }
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const part = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));
const inOut = (t: number) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const out = (t: number) => 1 - (1 - t) ** 3;
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** Falls, and gives a little when it arrives. */
const drop = (t: number) => t < .72 ? (t / .72) ** 2 : 1 - .045 * Math.sin((t - .72) / .28 * Math.PI);
const { PI } = Math, FLAT_ON: Place = move(0, 0, 0);
/** Cuts the current path out of what has been drawn, down to the page. */
const cut = (c: C) => { c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; };

/** Home: the blocks of the landing pile up from the bottom of the screen to the top, and then the floor is pulled out from under them. */
const TOYS = ['#ffd21f', '#ff86b8', '#2f42ff', '#fbf3e4', '#ef3f2f'], PIPS = [disc(.085, 14, -.24, -.24), disc(.085, 14, .24, .24), disc(.085, 14, -.24, .24), disc(.085, 14, .24, -.24), disc(.085, 14)];
const SMILE: Ring[] = [Array.from({ length: 12 }, (_, i): Point => { const a = PI + i / 11 * PI; return [Math.cos(a) * .15, Math.sin(a) * .13]; })];
function top({ W, H, cover, open, time, k }: Scene) {
  const many = W > H ? Math.round(W / H * 3.4) : 4, w = W / many, rows = Math.max(3, Math.round(H / w)), h = H / rows, d = w * .55, small = Math.min(w, h), all: [number, number, number][] = [];
  for (let i = 0; i < many * rows; i++) { const x = (i % many - (many - 1) / 2) * w, y = (Math.floor(i / many) - (rows - 1) / 2) * h; all.push([i, x, y]); }
  // Whatever is nearer to the middle hides the sides of what is farther out.
  all.sort((a, b) => Math.hypot(b[1], b[2]) - Math.hypot(a[1], a[2]));
  for (const [i, x, y] of all) {
    const col = i % many, row = Math.floor(i / many), q = Math.abs(Math.sin(col * 12.9 + row * 78.2) * 43758.5) % 1, from = row / rows * .52 + q * .12, down = drop(part(cover, from, from + .36));
    if (!cover || cover <= from) continue;
    const gone = part(open, row / rows * .3 + q * .14, row / rows * .3 + q * .14 + .56) ** 2, lift = (1 - down) * (H + h) - gone * (H * 1.25 + h);
    const m = at(move(x, y + lift, -d / 2), turnZ((q - .5) * gone * 1.6)), colour = TOYS[(col * 2 + row * 3 + (row >> 1)) % 5], kind = Math.floor(q * 7), face = at(m, move(0, 0, d / 2 + .5), size(small));
    k.solid(m, [rect(w, h)], d, shaded(colour), { top: colour });
    if (kind < 2) {
      for (const e of [-.17, .17]) { k.draw(at(face, move(e, .1)), [disc(.13, 16)], PAPER); k.draw(at(face, move(e + Math.sin(time * 3 + q * 9) * .04, .08)), [disc(.06, 10)], INK, 0); }
      k.draw(at(face, move(0, -.14)), SMILE, INK, 0);
    } else if (kind === 2) for (const pip of PIPS) k.draw(face, [pip], colour === '#fbf3e4' ? INK : PAPER, 0);
    else if (kind === 3) for (let j = 0; j < 4; j++) k.draw(face, [rect(.17, .24, j % 2 ? .19 : -.19, j < 2 ? .19 : -.19)], colour === '#ffd21f' ? '#ef3f2f' : '#ffd21f');
  }
}

/** About: he himself, as the toy he is there, comes up so close that only his specs fit on the screen. He lands on the bridge of them, both eyes look at him, and the one he jumps into opens onto the page. */
const SKIN = shaded('#ffe9d2'), SOOT: Tones = ['#4c4853', '#2b2830', '#1a181d'], SPECS = shaded(RED);
/** The size of his specs on a screen, how far an eye is from the middle, and where he stands on them, in pixels from the top. */
export const specs = (W: number, H: number) => { const r = Math.min(W * .215, H * .205); return { r, ex: r * 1.2, bridge: H / 2 - r * .3, eye: W / 2 + r * 1.2 }; };
/** What the eyes follow: the middle of him on the screen. */
export const GAZE = { x: 0, y: 0 };
const brow: Ring[] = [[[-.95, -.1], [-.7, .16], [.4, .24], [.95, .02], [.9, -.2], [.3, -.02], [-.6, -.08], [-.9, -.26]]];
const GRIN: Ring[] = [[[-.62, 0], [-.5, -.24], [-.28, -.43], [0, -.5], [.28, -.43], [.5, -.24], [.62, 0]]], TONGUE: Ring[] = [[[-.3, -.4], [-.16, -.25], [.16, -.25], [.3, -.4], [0, -.48]]], TEETH: Ring[] = [[[-.6, 0], [-.53, -.15], [.53, -.15], [.6, 0]]];
function about({ c, W, H, side, cover, open, time, k }: Scene) {
  const { r, ex } = specs(W, H), up = -(1 - back(part(cover, 0, .62))) * H * 1.16, sit = drop(part(cover, .3, .72)), hit = cover < 1 ? Math.sin(part(cover, .84, 1) * PI) : 0;
  // Into his eye: everything grows around it, and its pupil is the way out.
  const pupil = r * .4, far = Math.hypot(W / 2 + ex, H / 2), zoom = open ? Math.exp(Math.log(far / pupil * 1.06) * inOut(part(open, .06, 1))) : 1, whole = at(move(ex, 0), size(zoom, zoom, 1), move(-ex, up - hit * side * .014)), z = -r * .3;
  k.box(whole, 0, -H * .2, z - r, W * 1.12, H * 1.5, r * 2, SKIN, { top: SKIN[0] });
  const front = at(whole, move(0, 0, z + 1)), hair = Math.max(r * 1.72, H * .27), beard = -Math.max(r * 1.36, H * .19), half = W * .6, fall = (1 - sit) * (H * .5 + r * 1.6 - up);
  // Hair above, beard below, both as thick as the rest of him.
  const waves: Point[] = Array.from({ length: 7 }, (_, i): Point => [half - i / 6 * half * 2, hair + (i % 2 ? -r * .06 : r * .42)]);
  k.solid(at(front, move(0, 0, r * .12)), [[[-half, H * .55 + r], [-half, hair], ...waves.slice().reverse(), [half, H * .55 + r]]], r * .24, SOOT, { top: SOOT[1] });
  k.solid(at(front, move(0, 0, r * .1)), [[[-half, -H * .9], [half, -H * .9], [half, beard + r * .5], [half * .8, beard + r * .34], [r * 1.1, beard], [r * .3, beard + r * .14], [0, beard + r * .04], [-r * .3, beard + r * .14], [-r * 1.1, beard], [-half * .8, beard + r * .34], [-half, beard + r * .5]]], r * .2, SOOT, { top: SOOT[1] });
  // A few strands, and a grin that turns into an O when he comes too close.
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) / 6 * half * 2; k.draw(at(front, move(0, 0, r * .25)), [[[x - r * .5, hair + r * .52], [x, hair + r * .86], [x + r * .5, hair + r * .52], [x + r * .5, hair + r * .62], [x, hair + r * .98], [x - r * .5, hair + r * .62]]], SOOT[0], 0); }
  const gape = open ? 1 : hit, m = at(front, move(0, beard - r * .3, r * .22), size(r * (1 - gape * .4), r * (1 + gape * .3), 1));
  k.draw(m, GRIN, '#8f1a2c'); k.draw(m, TONGUE, '#ff86b8', 0); k.draw(m, TEETH, '#fffaf0');
  k.solid(at(front, move(0, -r * .56, r * .2)), [disc(r * .3, 26)], r * .4, SKIN, { top: '#ffc9a0' });
  const blink = cover < 1 ? 1 - .92 * Math.sin(part(cover, .8, .97) * PI) : 1;
  for (const s of [-1, 1]) {
    const eye = at(whole, move(s * ex, fall), size(1)), dx = GAZE.x - W / 2 - s * ex, dy = H / 2 - GAZE.y, l = Math.hypot(dx, dy) || 1, reach = r * .44 * Math.min(1, l / r) * (open ? 1 - part(open, 0, .16) : 1), to: Place = move(dx / l * reach, dy / l * reach);
    // His eyes are there before the specs are.
    const socket = at(whole, move(s * ex, 0, 1), size(1, blink, 1));
    k.draw(socket, [disc(r * .9, 40)], '#ffffff', 0); k.draw(at(socket, to), [disc(pupil, 32)], INK, 0); if (!open) k.draw(at(socket, to), [disc(r * .11, 16, -r * .13, r * .14)], '#ffffff', 0);
    k.solid(at(eye, move(0, 0, r * .1)), [disc(r * 1.06, 44), hole(disc(r * .88, 40))], r * .2, SPECS, { top: RED });
    k.solid(at(front, move(s * ex, r * 1.32 + hit * r * .16 + Math.sin(time * 5 + s) * r * .015, r * .1), turnZ(s * -.05), size(s * r * .8, r * .8, 1)), s < 0 ? [[...brow[0]].reverse()] : brow, r * .16, SOOT, { top: SOOT[1] });
  }
  k.box(at(whole, move(0, fall)), 0, r * .2, r * .1, r * .5, r * .2, r * .2, SPECS, { top: RED });
  if (!open) return;
  c.beginPath(); c.arc(W / 2 + ex, H / 2, pupil * zoom * inOut(part(open, .1, .5)), 0, PI * 2); cut(c);
}

/** Skills: a burst that opens like a star. */
function star(c: C, x: number, y: number, radius: number, turn: number) {
  c.beginPath();
  for (let i = 0; i < 28; i++) { const a = turn + i / 28 * Math.PI * 2, r = i % 2 ? radius * 0.72 : radius; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}
function skills({ c, W, H, reach, side, cover, open }: Scene) {
  const full = reach / 0.68, x = W / 2, y = H / 2, edge = side * 0.012;
  c.lineJoin = 'round';
  star(c, x, y, full * inOut(cover), cover * 1.4); c.fillStyle = YELLOW; c.fill();
  if (cover < 1) { c.strokeStyle = PAPER; c.lineWidth = edge * 3.4; c.stroke(); c.strokeStyle = INK; c.lineWidth = edge; c.stroke(); c.fill(); }
  if (!open) return;
  const r = full * inOut(open), turn = 1.4 + open * 1.4;
  star(c, x, y, r * 1.16 + edge * 2, turn - 0.11); c.fillStyle = PINK; c.fill(); c.strokeStyle = INK; c.lineWidth = edge; c.stroke();
  star(c, x, y, r, turn); c.stroke(); cut(c);
}

/** Work: a record. Its hole widens until the page has come through. */
function work({ c, W, H, reach, side, cover, open, time }: Scene) {
  const grown = inOut(cover), r = reach * 1.04 * grown, hole = side * 0.012 * grown + reach * 1.05 * inOut(open), label = Math.max(side * LABEL * grown, hole * 1.12 + side * 0.03 * open);
  if (r < 1) return;
  const circle = (radius: number) => { c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); };
  c.save(); c.translate(W / 2, H / 2); c.rotate(time * 5);
  circle(r); c.fillStyle = INK; c.fill();
  // Light on the grooves.
  const shine = c.createConicGradient(0, 0, 0);
  for (const [at, alpha] of [[0, 0], [0.07, 0.2], [0.14, 0], [0.5, 0], [0.57, 0.2], [0.64, 0], [1, 0]]) shine.addColorStop(at, `rgba(255,250,240,${alpha})`);
  c.fillStyle = shine; c.fill();
  c.strokeStyle = 'rgba(255,250,240,.16)'; c.lineWidth = Math.max(1, side * 0.0022);
  for (let ring = label + side * 0.03; ring < r; ring += side * 0.034) { circle(ring); c.stroke(); }
  if (cover < 1) { circle(r); c.strokeStyle = PAPER; c.lineWidth = side * 0.012; c.stroke(); }
  if (label > 0) {
    circle(label); c.fillStyle = RED; c.fill();
    // Marks on the label, to see it turn.
    c.strokeStyle = PAPER; c.lineWidth = side * 0.01;
    for (const from of [0.2, 3.4]) { c.beginPath(); c.arc(0, 0, label * 0.86, from, from + 1.5); c.stroke(); }
  }
  circle(hole); cut(c);
  c.restore();
}

/** The Services page's own yellow pointer. */
export function pointer(c: C, x: number, y: number, k: number) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.beginPath(); for (const [ax, ay] of [[0, 0], [0, 26], [7, 20], [12, 31], [17, 28.5], [12, 18], [21, 17.5]]) c.lineTo(ax, ay); c.closePath();
  c.fillStyle = YELLOW; c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
}
/** A pointer drags a box over everything, and drags it open again on the way back. */
function services({ c, W, H, side, cover, open }: Scene) {
  const t = inOut(cover), o = inOut(open), x = W * t, y = H * (t * 0.75 + t * t * 0.25), edge = Math.max(2, side * 0.004), knob = Math.max(9, side * 0.018);
  const box = (x0: number, y0: number, x1: number, y1: number) => {
    c.strokeStyle = PAPER; c.lineWidth = edge; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.lineWidth = edge; c.fillStyle = BLUE;
    for (const hx of [x0, (x0 + x1) / 2, x1]) for (const hy of [y0, (y0 + y1) / 2, y1]) if (hx !== (x0 + x1) / 2 || hy !== (y0 + y1) / 2) { c.fillRect(hx - knob / 2, hy - knob / 2, knob, knob); c.strokeRect(hx - knob / 2, hy - knob / 2, knob, knob); }
  };
  c.fillStyle = BLUE;
  if (cover >= 1) c.fillRect(0, 0, W, H); else if (t > 0) { c.fillRect(0, 0, x, y); box(0, 0, x, y); }
  let px = x, py = y;
  if (open) {
    px = W * (1 - o); py = H * (1 - o * 0.75 - o * o * 0.25);
    c.beginPath(); c.rect(px, py, W - px, H - py); cut(c);
    if (open < 1) box(px, py, W, H);
  }
  // In between it is busy with him.
  if (open >= 1 || (cover >= 1 && !open)) return;
  const k = side * 0.0034;
  pointer(c, Math.min(px, W - 26 * k), Math.min(py, H - 32 * k), k);
}

/** Let's connect: the town at the end of the page shoots up over the screen, one row in front of the other, and goes down to its own size again. He is on the roof in the middle. */
const TOWN = ['#ffd21f', '#ff86b8', '#ef3f2f', '#fbf3e4', '#ffd21f', '#ff86b8', '#ef3f2f'];
/** How far down the roof in the middle is on the screen. */
export const ROOF = { y: 0 };
function contact({ W, H, side, cover, open, time, k }: Scene) {
  const many = W > H ? 7 : 3, w = W / many, mid = (many - 1) / 2, deep = w * .8;
  for (const row of [1, 0]) {
    const front = !row, count = front ? many : many + 1, order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
    for (const i of order) {
      const x = (i - (count - 1) / 2) * w, q = Math.abs(Math.sin(i * 7.3 + row * 3.1)), from = front ? .16 + q * .2 : q * .16, rise = cover >= 1 ? 1 : inOut(part(cover, from, from + (front ? .64 : .6))), fall = inOut(part(open, front ? q * .22 : .1 + q * .2, front ? .74 + q * .1 : .84 + q * .14));
      const middle = front && i === mid, roof = middle ? 0 : w * .5, high = -H / 2 - roof - side * .04 + (H + roof + side * .2) * (front ? 1 : .94) * rise * (1 - fall), tall = H * 1.3, z = front ? -deep / 2 : -deep * 1.6;
      if (middle) ROOF.y = H / 2 - high; if (high < -H / 2 - roof) continue;
      const colour = front ? TOWN[(i + (many < 7 ? 1 : 0)) % 7] : ['#4355ff', '#8f9bff', '#6b7bff'][i % 3], tones = shaded(colour), wide = front ? w : w * .92, face = deep / 2 + z + .5;
      k.box(FLAT_ON, x, high - tall / 2, z, wide, tall, deep, tones, { top: colour });
      if (roof) { if (i % 3 === 1) k.ball(x, high + w * .22, z, w * .24, shaded('#ffd21f')[0], '#d99300'); else k.solid(at(move(x, high + roof / 2, z), turnX(-PI / 2)), [rect(wide * .84, deep * .84)], roof, shaded(front && colour !== '#ef3f2f' ? '#ef3f2f' : '#2f42ff'), { s: .04 }); }
      const eyes = front && !middle && i % 2 === 0, glass: Ring[] = []; for (let y = high - w * (eyes ? 1.15 : .42); y > -H / 2 - w * .3; y -= w * .5) for (const s of [-.23, .23]) glass.push(rect(w * .2, w * .28, x + s * w, y));
      if (glass.length) k.draw(move(0, 0, face), glass, colour === '#ffd21f' ? '#ef3f2f' : front ? '#ffd21f' : '#fffaf0');
      if (!eyes) continue;
      for (const s of [-1, 1]) { k.draw(move(x + s * w * .19, high - w * .36, face), [disc(w * .14, 20)], PAPER); k.draw(move(x + s * w * .19 + Math.sin(time * 3 + i) * w * .04, high - w * .36, face + .1), [disc(w * .065, 12)], INK, 0); }
      k.draw(at(move(x, high - w * .62, face), size(w)), SMILE, INK, 0);
    }
  }
}

const SCENES: Record<SectionId, (scene: Scene) => void> = { top, about, skills, work, services, contact };

export function createStage(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!, space: Space = createSpace(flat(canvas, true));
  const state = { id: 'top' as SectionId, cover: 0, open: 0 };
  let W = 0, H = 0, time = 0;
  const stage = {
    state,
    /** Draws him on the same canvas. */
    over: null as ((c: C, width: number, height: number, dt: number) => void) | null,
    begin(id: SectionId) { Object.assign(state, { id, cover: 0, open: 0 }); time = 0; },
    paint(dt: number) {
      time += dt;
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) {
        W = canvas.clientWidth; H = canvas.clientHeight;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      c.clearRect(0, 0, W, H);
      const side = Math.min(W, H);
      if (state.cover > 0 && state.open < 1) {
        const dist = Math.max(W, H) * 1.5; space.look({ cx: W / 2, cy: H / 2, f: dist, dist, tip: 0, x: 0, y: 0, z: 0 });
        c.save(); c.lineJoin = c.lineCap = 'round';
        SCENES[state.id]({ c, W, H, reach: Math.hypot(W, H) / 2, side, cover: state.cover, open: state.open, time, k: space.pen(FLAT_ON, Math.max(1.6, side * .0034)) }); c.restore();
      }
      stage.over?.(c, W, H, dt);
    }
  };
  return stage;
}
