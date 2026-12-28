import { COLOURS, LOGOS, frame, type Position } from './art.js';
import { drawn, logoOf, paint, painted, turned } from './live.js';
import { artSeconds, flight } from './clock';

/**
 * The way between the Work page and a project. Behind every cover lies the paper of its project. It unfolds from
 * there until it fills the screen, and the cover is drawn after it, bending like a sheet, into its place on the page.
 */
export interface Place { x: number; y: number; w: number; h: number; round?: number }
export const placeOf = (el: Element, more: Partial<Place> = {}): Place => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, ...more }; };

interface Flight {
  project: number;
  /** The small picture, and the large one on the project page. */
  small: Place; large: Place;
  /** The small one is a cover on the Work page, with an outline and a logo. */
  cover?: boolean;
  /** The small picture itself. It is not seen while its double is on the way. */
  original?: HTMLElement;
  /** Where the paper starts, if not behind the small picture. */
  paper?: Place;
  /** Where the drawing lies in the small one, if it is not in the middle. */
  place?: Position;
  /** How the small picture is turned by the mouse, if it is not a cover on the Work page. */
  leant?: [number, number];
  /** How the large picture is turned by the mouse. */
  lean?: [number, number];
  /** Goes from large to small. */
  back?: boolean;
  /** The page's own drawing in the large place. It is shown on the last stretch, so nothing changes when the page takes over. */
  host?: () => HTMLCanvasElement | null;
  /** Called once, when the paper fills the screen. */
  covered?: () => void;
}

const GRID = 28, PAPER = [1, 250 / 255, 240 / 255], INK = [20 / 255, 20 / 255, 20 / 255];
/** When the paper has reached the edges, and when the cover sets off. */
const FULL = 0.76, AFTER = 0.07;
/** How much later the last corner arrives than the first point that moves. A cover that has far to go for its size would bend too much, so it gets less. */
const LAG = 0.42;

const VERTEX = `#version 300 es
in vec2 p; out vec2 at, size, look; out float back, along;
uniform vec4 from, to, part, sight; uniform vec2 view, shift; uniform float time, way, lag;
float ease(float t) { t = clamp(t, 0., 1.); return 1. - pow(1. - pow(t, 2.1), 3.4); }
/* The upper middle goes first, the lower corners last. */
float late(vec2 q) { float side = abs(q.x - .5) * 2.; side *= side; return .68 * (way > 0. ? q.y : 1. - q.y) + .32 * (way > -1.5 ? side : 1. - side); }
float go(vec2 q) { return ease(time * (1. + lag) - lag * late(q)); }
void main() {
  at = part.xy + p * part.zw; float e = go(at);
  vec4 box = mix(from, to, e); size = box.zw; along = e;
  back = go(at + vec2(0., .03)) - go(at - vec2(0., .03));
  vec2 c = view * .5, q = box.xy + at * box.zw; float lift = sin(3.14159 * e) * .035; q = c + (q - c) * (1. + lift);
  look = .5 + ((at - .5) * box.zw + shift * (1. - e)) / (sight.xy * mix(sight.z, sight.w, e));
  gl_Position = vec4(q.x / view.x * 2. - 1., 1. - q.y / view.y * 2., 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at, size, look; in float back, along; out vec4 colour;
uniform vec4 ink, part; uniform vec2 round; uniform float soft, line, kind, dot; uniform sampler2D picture;
void main() {
  if (kind > 1.5) { colour = texture(picture, (at - part.xy) / part.zw) * clamp(1. - along * 5., 0., 1.); return; }
  float r = mix(round.x, round.y, along);
  vec2 q = abs((at - .5) * size) - size * .5 + r + soft;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float a = soft > 0. ? 1. - smoothstep(-soft, soft, d) : clamp(.5 - d / dot, 0., 1.);
  vec3 c = ink.rgb; if (kind > .5) c = texture(picture, look).rgb;
  c = mix(c, vec3(${INK.join()}), line * clamp(d / dot + 1.5 / dot + .5, 0., 1.) * (1. - smoothstep(0., .5, along)));
  a *= ink.a; colour = vec4(c * (1. - min(abs(back) * .42, .16)) * a, a);
}`;

interface Stage { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; at: Record<string, WebGLUniformLocation | null>; count: number; picture: WebGLTexture; logo: WebGLTexture }
const screen = () => { const canvas = document.createElement('canvas'); canvas.className = 'project-passage'; canvas.setAttribute('aria-hidden', 'true'); return canvas; };
let stage: Stage | null | undefined, asked = 0;
/** One stage for all the ways. It is made while nothing else happens, so that the first way starts as quickly as the others. */
export function prepare(): Stage | null {
  if (stage ? !stage.gl.isContextLost() : stage === null && performance.now() - asked < 4000) return stage ?? null; // a graphics card that stumbled is asked again
  asked = performance.now();
  const canvas = screen(), gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return stage = null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return stage = null; }
  gl.useProgram(program);
  const at = Object.fromEntries(['from', 'to', 'part', 'sight', 'view', 'shift', 'time', 'way', 'lag', 'ink', 'round', 'soft', 'line', 'kind', 'dot'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const points: number[] = [], index: number[] = [];
  for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) points.push(x / GRID, y / GRID);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * (GRID + 1) + x; index.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = () => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value); return t; };
  return stage = { canvas, gl, at, count: index.length, picture: texture(), logo: texture() };
}

if (import.meta.hot) import.meta.hot.dispose(() => stage?.gl.getExtension('WEBGL_lose_context')?.loseContext());

/** `set` takes 0 (small) to 1 (large) and can go both ways. */
export function startFlight(dialog: HTMLElement, { project, small, large, paper, cover, original, place, leant, lean = [0, 0], back, host, covered }: Flight) {
  const s = prepare(), canvas = s ? s.canvas : screen(), W = dialog.clientWidth, H = innerHeight, dpr = s ? Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H))) : 1, turn = leant || turned(project), aside = place?.[1] === undefined ? [0, 0] : [(0.5 - place[1]) * small.w, (0.5 - place[2]!) * small.h];
  const ground = [1, 3, 5].map((i) => parseInt(COLOURS[project][0].slice(i, i + 2), 16) / 255);
  // The drawing, as large as it gets, with as much of its ground as the widest and the tallest frame on the way will show.
  const sizes = [small, large].map((r, i) => !i && place ? place[0] : frame(r.w, r.h)[0]), own = Math.max(...sizes), most = (k: 'w' | 'h') => Math.max(...[small, large].map((r, i) => (r[k] + (i ? 0 : 2 * Math.abs(aside[k === 'w' ? 0 : 1]))) / sizes[i])) * own * 1.02, CW = most('w'), CH = most('h'), fine = Math.min(devicePixelRatio || 1, 2, 1600 / Math.max(large.w, 1));
  const art = document.createElement('canvas'); art.width = Math.round(CW * fine); art.height = Math.round(CH * fine);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.visibility = 'hidden'; dialog.append(canvas);
  const sign = new Image(); let signed = false, seen = -1, asked = -1, gone = false, full = false, page: HTMLCanvasElement | null = null, first = 0, theirs = false;
  if (cover) { sign.src = logoOf(project); void sign.decode().then(() => { if (gone) return; pen.take(sign); signed = true; }).catch(() => {}); }
  flight.on = flight.busy = true; flight.project = project;

  const rises = !!back && large.y > small.y + small.h, far = Math.hypot(large.x + large.w / 2 - small.x - small.w / 2, large.y + large.h / 2 - small.y - small.h / 2) / Math.hypot(...(paper ? [large.w, large.h] : [small.w, small.h])), lag = LAG * Math.max(0.45, 1 - Math.max(0, far - 0.25) * 0.5) * (W < H ? 0.7 : 1) * (paper ? 0.26 : 1); // what grows out of a word stays a calm sheet
  const grown = (r: Place, by: number): Place => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 }), behind = paper || grown(small, -2), whole = grown({ x: 0, y: 0, w: W, h: H }, 4);
  /** Draws a sheet on its way. Kind 0 is plain, 1 the drawing and 2 the logo on it. */
  type Sheet = (from: Place, to: Place, time: number, kind: number, ink: number[], alpha?: number, soft?: number, part?: number[]) => void;
  interface Pen { take: (source: HTMLCanvasElement | HTMLImageElement) => void; clear: () => void; sheet: Sheet }
  const bent = ({ gl, at, count, picture, logo }: Stage): Pen => {
    const box = (name: string, r: Place) => gl.uniform4f(at[name], r.x, r.y, r.w, r.h);
    return {
      take(source) { const as = source === sign ? gl.RGBA : gl.RGB; gl.bindTexture(gl.TEXTURE_2D, source === sign ? logo : picture); gl.texImage2D(gl.TEXTURE_2D, 0, as, as, gl.UNSIGNED_BYTE, source); },
      clear() {
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(at.view, W, H); gl.uniform2f(at.shift, aside[0], aside[1]); gl.uniform1f(at.dot, 1 / dpr); gl.uniform1f(at.way, rises ? -2 : back ? -1 : 1); gl.uniform1f(at.lag, lag); gl.uniform4f(at.sight, ...sight());
      },
      sheet(from, to, time, kind, ink, alpha = 1, soft = 0, part = [0, 0, 1, 1]) {
        if (kind) gl.bindTexture(gl.TEXTURE_2D, kind > 1 ? logo : picture);
        box('from', from); box('to', to); gl.uniform1f(at.time, time); gl.uniform1f(at.kind, kind); gl.uniform4f(at.ink, ink[0], ink[1], ink[2], alpha); gl.uniform1f(at.soft, soft); gl.uniform4f(at.part, part[0], part[1], part[2], part[3]);
        gl.uniform1f(at.line, cover && kind === 1 ? 1 : 0); gl.uniform2f(at.round, soft ? soft : kind === 1 ? small.round || 0 : 0, soft ? soft : kind === 1 ? large.round || 0 : 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      },
    };
  };
  /** Without a graphics card the sheets go the same way, but straight and without shadows. */
  const straight = (): Pen => {
    const c = canvas.getContext('2d')!; let shown = art;
    return {
      take(source) { if (source !== sign) shown = source as HTMLCanvasElement; },
      clear() { c.clearRect(0, 0, W, H); },
      sheet(from, to, time, kind, ink, _alpha, soft, part = [0, 0, 1, 1]) {
        if (soft) return;
        const t = Math.max(0, Math.min(1, time * (1 + lag) - lag * 0.34)), e = 1 - (1 - t ** 2.1) ** 3.4, mix = (a: number, b: number) => a + (b - a) * e, x = mix(from.x, to.x), y = mix(from.y, to.y), w = mix(from.w, to.w), h = mix(from.h, to.h);
        c.save();
        if (kind > 1) { c.globalAlpha = Math.max(0, 1 - e * 5); c.drawImage(sign, x + part[0] * w, y + part[1] * h, part[2] * w, part[3] * h); c.restore(); return; }
        c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, kind ? mix(small.round || 0, large.round || 0) : 0); else c.rect(x, y, w, h);
        c.clip(); c.fillStyle = `rgb(${ink.map((v) => v * 255).join()})`; c.fillRect(x, y, w, h);
        if (kind) {
          const [pw, ph, a, b] = sight(), k = mix(a, b);
          c.drawImage(shown, x + w / 2 - pw * k / 2 - aside[0] * (1 - e), y + h / 2 - ph * k / 2 - aside[1] * (1 - e), pw * k, ph * k);
          if (cover) { c.globalAlpha = Math.max(0, 1 - e * 2); c.lineWidth = 3; c.stroke(); }
        }
        c.restore();
      },
    };
  };
  /** How large the drawing is, and its scale in the small place and in the large one. */
  const sight = (): [number, number, number, number] => theirs ? [large.w, large.h, sizes[0] / sizes[1], 1] : [CW, CH, sizes[0] / own, sizes[1] / own];
  const pen = s ? bent(s) : straight(), { sheet } = pen;
  const set = (p: number) => {
    if (gone) return;
    const lead = Math.min(1, p / FULL), time = Math.max(0, (p - AFTER) / (1 - AFTER)), mid = Math.sin(Math.PI * time), now = performance.now();
    const pose: [number, number, number] = [turn[0] * (1 - time) + lean[0] * time + mid * 0.42, turn[1] * (1 - time) + lean[1] * time, Math.max(1 - time, Math.abs(lean[0]) + Math.abs(lean[1]) > 0 ? time : 0)];
    // On the last stretch the page draws its own picture, in the same pose, and that one is shown. There is never a second one to wait for or to jump to.
    const last = !back && !!host && p > 0.78;
    flight.on = !last; flight.pose = last ? pose : null;
    if (last && !page) { page = host!(); first = page ? drawn(page) : 0; } else if (!last) page = null;
    const ready = !!page && drawn(page) > first && Math.abs(page.width / page.height * large.h / large.w - 1) < 0.02;
    if (!ready && now - asked > 26) { asked = now; paint(art, project, artSeconds(), ...pose, [own * fine]); }
    const source = ready ? page! : !theirs || drawn(art) > seen ? art : null; // on the way back it waits for a new one of its own
    if (source && (drawn(source) !== seen || theirs !== ready)) { seen = drawn(source); theirs = ready; pen.take(source); }
    pen.clear();
    if (lead < 1 && lead > 0) sheet(grown(behind, 40), grown(whole, 40), lead, 0, INK, 0.3 * Math.min(1, lead * 6), 44);
    if (lead > 0) sheet(behind, whole, lead, 0, PAPER);
    if (mid > 0) { const drop = 34; sheet({ ...grown(small, drop), y: small.y - drop + 14 }, { ...grown(large, drop), y: large.y - drop + 14 }, time, 0, INK, 0.26 * Math.min(1, mid * 1.4), drop); }
    sheet(small, large, time, seen > 0 ? 1 : 0, ground);
    if (signed && cover && time < 0.6) { const [, x, y, w] = LOGOS[project]; sheet(small, large, time, 2, INK, 1, 0, [x / 480, y / 600, w / 480, w * sign.naturalHeight / sign.naturalWidth / 600]); }
    if (lead >= 1 && !full) { full = true; covered?.(); }
  };
  const remove = () => { if (gone) return; gone = true; flight.on = flight.busy = false; flight.pose = null; if (original) original.style.visibility = ''; canvas.remove(); };
  /** Runs `go` as soon as the drawing is there, or after a moment without it. */
  const ready = (from: number, go: () => void) => {
    const since = performance.now(), look = () => { if (gone) return; set(from); if ((painted(art) && (!cover || back || signed)) || performance.now() - since > 250) { canvas.style.visibility = ''; if (original) original.style.visibility = 'hidden'; go(); } else requestAnimationFrame(look); };
    look();
  };
  return { set, remove, ready };
}
