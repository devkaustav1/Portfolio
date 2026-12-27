import { effects } from '../core/effects';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { flight } from './clock';
import { drawn } from './live.js';
import { fileFor, pixelsFor } from './pictures';

/**
 * The tiles of a project page as sheets of paper. A sheet comes in bent away from the reader and unrolls flat,
 * and folds away again as it leaves; a quick scroll curves the whole page. The page itself stays where it is
 * underneath: it keeps the layout, the buttons and the focus. Without a graphics card it shows its own pictures, and they are cut and moved along the same bend.
 */

/** How far the sides and the far end of a bent sheet lie back, and how much of the screen it takes to unroll. */
const SIDES = 0.2, END = 0.14, LATE = 0.05, ZONE = 0.3;
/** The curve of the page at full speed (px per ms): the middle goes back, top and bottom come forward. */
const CURVE = 0.055, FAST = 3.4;
const GRID = 30, CREAM = [241 / 255, 235 / 255, 221 / 255];

const BEND = `
vec3 bend(vec2 q) {
  float s = pow(min(abs(q.x - mid.x) / span, 1.2), 1.7), t = clamp((q.y - tile.y) / tile.w, 0., 1.);
  float z = turn.x * (${SIDES} * s + ${END} * t * t) + turn.y * (${SIDES} * s + ${END} * (1. - t) * (1. - t));
  vec2 o = vec2(mid.x, tile.y + tile.w * .5);
  q = o + (q - o) / (1. + z);
  q.y += (turn.x - turn.y) * view.y * ${LATE};
  float v = (q.y - mid.y) / mid.y + speed * .35, c = abs(speed) * ${CURVE} * (1. - 1.35 * v * v);
  return vec3(mid + (q - mid) / (1. + c), z + c);
}`;
const VERTEX = `#version 300 es
in vec2 p; out vec2 at; out float back;
uniform vec4 box, tile; uniform vec2 view, mid, turn; uniform float speed, span;
${BEND}
void main() { at = p; vec3 b = bend(box.xy + p * box.zw); back = b.z; gl_Position = vec4(b.x / view.x * 2. - 1., 1. - b.y / view.y * 2., 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; in float back; out vec4 colour;
uniform vec2 size; uniform vec4 ink, crop; uniform float corner, soft, shown, light; uniform sampler2D picture;
void main() {
  vec2 q = abs((at - .5) * size) - size * .5 + corner + soft;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
  float a = soft > 0. ? 1. - smoothstep(-soft, soft, d) : clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.);
  vec3 c = ink.rgb;
  // Until the picture is there, light passes over the paper.
  if (light > -9.) { float s = at.x + at.y * .27 - light; c = mix(c, vec3(1., .99, .97), .8 * exp(-s * s * 26.)); }
  if (shown > 0.) c = mix(c, texture(picture, crop.xy + at * crop.zw).rgb, shown);
  a *= ink.a; colour = vec4(c * (1. - clamp(back, 0., .4) * .55) * a, a);
}`;

interface Tile {
  el: HTMLElement; kind: 'picture' | 'phone' | 'plain'; drift: boolean; ink: number[];
  /** The drawing on the last tile, and how many of its pictures have been copied. */
  art: HTMLCanvasElement | null; copied: number;
  /** Place in the scrolled page. `inner` is the recording on a phone tile. */
  x: number; y: number; w: number; h: number; inner: number[] | null;
  /** Its picture, how wide and high the original is, and the file that has been fetched for it. */
  src: string; full: [number, number]; file: string; video: HTMLVideoElement | null; ratio: number; texture: WebGLTexture | null; waiting: ImageBitmap | null;
  live: boolean; shown: number; fresh: boolean; bentIn: number; bentOut: number; riders: HTMLElement[];
}
/** `bare`: there is no graphics card to draw with at the moment, so the page's own pictures are bent. */
export interface Sheets { bare: boolean; scrollTo(y: number): void; stop(): void }

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** A CSS colour as three numbers from 0 to 1. */
const rgb = (value: string) => { const n = value.match(/[\d.]+/g)?.map(Number) || [0, 0, 0]; return n.slice(0, 3).map((v) => v / 255); };

interface Stage { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; at: Record<string, WebGLUniformLocation | null>; count: number }
let stage: Stage | null = null;
/** One stage for all projects. It is made while nothing else happens, so that a project opens without waiting for it. */
export function prepareSheets(): Stage | null {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof createImageBitmap === 'undefined') return null;
  if (stage && !stage.gl.isContextLost()) return stage;
  const canvas = document.createElement('canvas'); canvas.className = 'case-sheets'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  const at = Object.fromEntries(['box', 'tile', 'view', 'mid', 'turn', 'speed', 'span', 'size', 'ink', 'crop', 'corner', 'soft', 'shown', 'light'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const points: number[] = [], index: number[] = [];
  for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) points.push(x / GRID, y / GRID);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * (GRID + 1) + x; index.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return stage = { canvas, gl, at, count: index.length };
}

if (import.meta.hot) import.meta.hot.dispose(() => stage?.gl.getExtension('WEBGL_lose_context')?.loseContext()); // a browser only keeps sixteen of them

/** Starts the sheets, or returns null for people who turned motion off. If the graphics card gives up on the way, everything stops and `lost` is called. */
export function startSheets(dialog: HTMLDialogElement, root: HTMLElement, lost: () => void): Sheets | null {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const s = prepareSheets(), bare = !s, { canvas, gl, at, count } = s ?? { canvas: document.createElement('canvas') } as Stage;
  if (!bare) { canvas.style.cssText = ''; root.prepend(canvas); } // it was faded out if the last project was closed further down

  const media = root.querySelector<HTMLElement>('.case-media')!;
  const tiles: Tile[] = Array.from(root.querySelectorAll<HTMLElement>('.case-tile')).map((el) => {
    const video = el.querySelector('video'), own = video ?? el.querySelector('img'), plain = el.classList.contains('is-next'), phone = el.classList.contains('is-film-phone');
    return { el, kind: plain ? 'plain' : phone ? 'phone' : 'picture', drift: el.classList.contains('is-mock'), ink: plain || phone ? rgb(getComputedStyle(el).backgroundColor) : CREAM,
      art: plain ? el.querySelector('canvas') : null, copied: 0, x: 0, y: 0, w: 1, h: 1, inner: null, src: plain ? '' : own!.dataset.src!, full: plain ? [1, 1] : [Number(own!.getAttribute('width')), Number(own!.getAttribute('height'))], file: '', video, ratio: 1, texture: null, waiting: null, live: false, shown: 0, fresh: false, bentIn: dialog.scrollTop > 0 ? 0 : 1, bentOut: 0,
      riders: Array.from(el.querySelectorAll<HTMLElement>('.case-play, .project-next')) };
  });

  let W = 1, H = 1, dpr = 1, corner = 14, midX = 0, span = 1, scroll = dialog.scrollTop, speed = 0, dirty = true, gone = false, loading = 0, ready = false;
  const measure = () => {
    const top = dialog.scrollTop, m = media.getBoundingClientRect(), pad = getComputedStyle(media), left = m.left + parseFloat(pad.paddingLeft), right = m.right - parseFloat(pad.paddingRight);
    H = dialog.clientHeight; W = Math.min(dialog.clientWidth, Math.ceil(m.right + 24)); dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2);
    midX = (left + right) / 2; span = (right - left) / 2;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }
    corner = parseFloat(getComputedStyle(tiles[0].el).borderTopLeftRadius) || 0;
    tiles.forEach((tile) => {
      const place = (el: HTMLElement) => { let x = 0, y = 0, node: HTMLElement | null = el; while (node && node !== dialog) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent as HTMLElement | null; } return [x, y, el.offsetWidth, el.offsetHeight]; };
      [tile.x, tile.y, tile.w, tile.h] = place(tile.el);
      if (tile.kind === 'phone' && tile.video) { const [x, y, w, h] = place(tile.video); tile.inner = [x - tile.x, y - tile.y, w, h]; const box = tile.el.getBoundingClientRect(), own = tile.video.getBoundingClientRect(); tile.inner[0] = own.left - box.left; tile.inner[1] = own.top - box.top; }
    });
    scroll = top; dirty = true;
  };

  /** Which file a tile needs. It only ever changes to a larger one, for instance when a phone is turned. */
  const wide = (tile: Tile) => Math.round(pixelsFor(tile.inner ? tile.inner[2] : tile.w, tile.drift));
  const wanted = (tile: Tile) => { const file = fileFor(tile.src, wide(tile), tile.full[0]); return tile.file === tile.src || file === tile.file ? '' : file; };
  const away = (tile: Tile) => Math.max(0, tile.y - scroll - H, scroll - tile.y - tile.h);
  /** Fetches the pictures one after the other, the nearest first and none that is further than two screens away, unpacked away from the page and in the size they are shown. */
  const load = async (once = false) => {
    if (bare || loading || gone || (!once && (!ready || flight.busy))) return;
    const next = tiles.filter((tile) => tile.src && away(tile) < H * 2 && wanted(tile)).sort((a, b) => away(a) - away(b) || a.y - b.y)[0];
    if (!next) return;
    const size = wide(next), [w, h] = next.full; next.file = wanted(next); loading = 1;
    try {
      const file = await fetch(next.file); if (!file.ok) throw 0;
      const made = await createImageBitmap(await file.blob(), size < w * 0.92 ? { resizeWidth: size, resizeHeight: Math.round(size * h / w), resizeQuality: 'high' } : undefined);
      if (gone) made.close(); else { next.waiting?.close(); next.waiting = made; if (!next.video?.videoWidth) next.ratio = w / h; }
    } catch {
      // The page tries it itself, and says in words what would have been there.
      const own = next.el.querySelector('img'); if (own) own.src = next.src;
      next.src = ''; next.live = false; next.el.classList.remove('is-live');
    }
    loading = 0; dirty = true;
  };
  const texture = (tile: Tile, source: TexImageSource) => {
    if (!tile.texture) {
      tile.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tile.texture);
      for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    } else gl.bindTexture(gl.TEXTURE_2D, tile.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  };

  /** The same bend as in the shader, for the few things that lie on a sheet but belong to the page. */
  const bend = (tile: Tile, top: number, x: number, y: number) => {
    const s = Math.min(Math.abs(x - midX) / span, 1.2) ** 1.7, t = clamp((y - top) / tile.h), a = tile.bentIn, b = tile.bentOut, my = H / 2, oy = top + tile.h / 2;
    const z = a * (SIDES * s + END * t * t) + b * (SIDES * s + END * (1 - t) ** 2);
    const px = midX + (x - midX) / (1 + z), py = oy + (y - oy) / (1 + z) + (a - b) * H * LATE, far = (py - my) / my + speed * 0.35, v = bare ? clamp(far, -1.15, 1.15) : far, c = Math.abs(speed) * CURVE * (1 - 1.35 * v * v);
    return [midX + (px - midX) / (1 + c), my + (py - my) / (1 + c), 1 / ((1 + z) * (1 + c))];
  };
  /** Without a graphics card: the tile's own outline goes through the bend, the tile is stretched to it and cut along it. */
  const shape = (tile: Tile, top: number) => {
    const { style } = tile.el; if (!tile.bentIn && !tile.bentOut && !speed) { if (style.transform) style.transform = style.transformOrigin = style.clipPath = ''; return; }
    const { x, w, h } = tile, r = corner, line: number[][] = [], at = (px: number, py: number) => { line.push(bend(tile, top, x + px, top + py)); };
    ([[w - r, r, -90], [w - r, h - r, 0], [r, h - r, 90], [r, r, 180]] as const).forEach(([cx, cy, from], side) => {
      for (let i = 0; i <= 4; i++) { const a = (from + i * 22.5) * Math.PI / 180; at(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      for (let i = 1; i < 10; i++) { const t = r + (i / 10) * ((side % 2 ? w : h) - r * 2); if (side === 0) at(w, t); else if (side === 1) at(w - t, h); else if (side === 2) at(0, h - t); else at(t, 0); }
    });
    const xs = line.map((q) => q[0]), ys = line.map((q) => q[1]), l = Math.min(...xs), t = Math.min(...ys), bw = Math.max(...xs) - l, bh = Math.max(...ys) - t;
    style.transformOrigin = '0 0'; style.transform = `translate(${(l - x).toFixed(2)}px, ${(t - top).toFixed(2)}px) scale(${(bw / w).toFixed(4)}, ${(bh / h).toFixed(4)})`;
    style.clipPath = `polygon(${line.map((q) => `${((q[0] - l) / bw * 100).toFixed(2)}% ${((q[1] - t) / bh * 100).toFixed(2)}%`).join()})`;
  };
  const sheet = (box: number[], size: number[], round: number, ink: number[], alpha: number, soft: number, shown: number, crop: number[], light = -10) => {
    gl.uniform4f(at.box, box[0], box[1], box[2], box[3]); gl.uniform2f(at.size, size[0], size[1]); gl.uniform1f(at.corner, round); gl.uniform4f(at.ink, ink[0], ink[1], ink[2], alpha);
    gl.uniform1f(at.soft, soft); gl.uniform1f(at.shown, shown); gl.uniform1f(at.light, light); gl.uniform4f(at.crop, crop[0], crop[1], crop[2], crop[3]);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  };
  const WHOLE = [0, 0, 1, 1], BLACK = [20 / 255, 20 / 255, 20 / 255];
  /** The phone round a recording, from the outside in: how far each layer reaches beyond the screen (in screen widths), and its shade. A dark metal edge that catches the light, then the glass. */
  const HULL: [number, number][] = [[.036, .30], [.0335, .68], [.0295, .17], [.0255, .02]], KEYS = [[-1, .172, .036], [-1, .245, .070], [-1, .336, .070], [1, .268, .112]];

  // A film is copied once for each of its own pictures, not for each of the screen's.
  tiles.forEach((tile) => { const film = tile.video; if (!film || bare) return; const next = () => { tile.fresh = true; if (!gone) film.requestVideoFrameCallback(next); }; if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(next); else film.addEventListener('timeupdate', () => { tile.fresh = true; }); });

  /** Which picture is in the middle of the screen: the last one that begins above it. */
  const middle = (y: number) => tiles.reduce((n, tile) => n + +(tile.y < y + H * 0.5), 0);
  let central = -1;
  const lenis = new Lenis({ wrapper: dialog, content: root, lerp: 0.085, wheelMultiplier: 0.85 });
  const tick = (seconds: number, delta: number) => {
    if (gone) return;
    if (dialog.classList.contains('is-leaving')) { if (!lenis.isStopped) lenis.stop(); } else lenis.raf(seconds * 1000);
    const dt = clamp(delta, 1, 60), y = dialog.scrollTop, moved = y - scroll, jumped = Math.abs(moved) > H * 1.5; scroll = y;
    const wanted = jumped ? 0 : clamp(moved / dt / FAST, -1, 1), before = speed;
    speed += (wanted - speed) * (1 - Math.exp(-dt / (Math.abs(wanted) > Math.abs(speed) ? 90 : 190))); if (Math.abs(speed) < 0.0015 && !wanted) speed = 0;
    if (moved || central < 0) { const now = middle(y); if (now !== central) { if (central >= 0 && !jumped && !dialog.classList.contains('is-leaving')) effects.leaf(now, Math.abs(speed)); central = now; } }
    let busy = dirty || moved !== 0 || speed !== before; dirty = false;
    // At either end of the page everything lies flat, however little of it shows.
    const rest = clamp((dialog.scrollHeight - H - y) / (H * 0.25)), start = clamp(y / (H * 0.25)), step = 1 - Math.exp(-dt / 210);
    const near: Tile[] = [];
    for (const tile of tiles) {
      const top = tile.y - y, end = top + tile.h, out = top > H * 1.12 || end < -H * 0.12;
      const goalIn = clamp((top / H - 1 + ZONE) / ZONE) * rest, goalOut = clamp((ZONE - end / H) / ZONE) * start;
      if (out || jumped) { tile.bentIn = top > 0 ? goalIn : 0; tile.bentOut = top > 0 ? 0 : goalOut; if (out) { if (tile.waiting && !near.length && !flight.busy) { texture(tile, tile.waiting); tile.waiting.close(); tile.waiting = null; } continue; } }
      const a = tile.bentIn, b = tile.bentOut;
      tile.bentIn += (goalIn - a) * step; tile.bentOut += (goalOut - b) * step;
      if (Math.abs(goalIn - tile.bentIn) < 0.001) tile.bentIn = goalIn; if (Math.abs(goalOut - tile.bentOut) < 0.001) tile.bentOut = goalOut;
      if (tile.waiting && !flight.busy) { texture(tile, tile.waiting); tile.waiting.close(); tile.waiting = null; busy = true; }
      const film = tile.video;
      if (film && tile.texture && tile.fresh && film.readyState > 1 && film.videoWidth) { texture(tile, film); tile.fresh = false; tile.ratio = film.videoWidth / film.videoHeight; busy = true; }
      if (!bare && tile.art && drawn(tile.art) !== tile.copied) { texture(tile, tile.art); tile.copied = drawn(tile.art); busy = true; }
      if (tile.texture && tile.shown < 1) { tile.shown = Math.min(1, tile.shown + dt / 320); busy = true; }
      if (tile.src && !tile.texture && !bare) busy = true;
      if (a !== tile.bentIn || b !== tile.bentOut) busy = true;
      near.push(tile);
    }
    void load();
    if (!busy && !dialog.classList.contains('is-leaving')) return;
    if (bare) { for (const tile of near) if (!tile.el.classList.contains('is-away')) shape(tile, tile.y - y); return; }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.view, W, H); gl.uniform2f(at.mid, midX, H / 2); gl.uniform1f(at.speed, speed); gl.uniform1f(at.span, span);
    const light = seconds % 1.7 * 1.5 - 0.6;
    for (const tile of near) {
      if (tile.el.classList.contains('is-away')) continue; // it is on its way to the Work page, or comes from there
      const top = tile.y - y;
      // A tile that is already looked at waits for its picture. The others start as blank paper.
      if (!tile.live) { if (!tile.texture && tile.src && top < H) continue; if (!tile.src && tile.kind !== 'plain') continue; tile.live = true; tile.el.classList.add('is-live'); }
      gl.uniform4f(at.tile, tile.x, top, tile.w, tile.h); gl.uniform2f(at.turn, tile.bentIn, tile.bentOut);
      if (tile.texture) gl.bindTexture(gl.TEXTURE_2D, tile.texture);
      if (tile.kind === 'phone' && tile.inner) {
        sheet([tile.x, top, tile.w, tile.h], [tile.w, tile.h], corner, tile.ink, 1, 0, 0, WHOLE);
        const [ix, iy, iw, ih] = tile.inner, x = tile.x + ix, v = top + iy, r = iw * 0.135, own = iw / ih;
        const crop = tile.ratio > own ? [(1 - own / tile.ratio) / 2, 0, own / tile.ratio, 1] : [0, (1 - tile.ratio / own) / 2, 1, tile.ratio / own];
        const far = iw * 0.12, big = [iw + far * 2, ih + far * 2]; // the shadow ends before the tile does
        sheet([x - far, v - far * 0.35, big[0], big[1]], big, r, BLACK, 0.34, far, 0, WHOLE);
        for (const [side, from, long] of KEYS) { const w = iw * .02, box = [side < 0 ? x - iw * .036 - w * .42 : x + iw * 1.036 - w * .58, v + ih * from, w, ih * long]; sheet(box, [w, box[3]], w * .3, [.24, .24, .25], 1, 0, 0, WHOLE); }
        for (const [reach, shade] of HULL) { const e = iw * reach, size = [iw + e * 2, ih + e * 2]; sheet([x - e, v - e, size[0], size[1]], size, r + e, [shade, shade, shade * 1.03], 1, 0, 0, WHOLE); }
        sheet([x, v, iw, ih], [iw, ih], r, CREAM, 1, 0, tile.shown, crop, tile.shown < 1 ? light : undefined);
      } else {
        const zoom = tile.drift ? 1 / (1.09 - 0.09 * clamp((H - top) / (H + tile.h))) : 1;
        sheet([tile.x, top, tile.w, tile.h], [tile.w, tile.h], corner, tile.ink, 1, 0, tile.shown, [(1 - zoom) / 2, (1 - zoom) / 2, zoom, zoom], tile.shown < 1 && tile.src ? light : undefined);
      }
      const flat = !tile.bentIn && !tile.bentOut && !speed;
      tile.riders.forEach((el) => {
        if (flat) { if (el.style.transform) el.style.transform = ''; return; }
        const cx = tile.x + el.offsetLeft + el.offsetWidth / 2, cy = top + el.offsetTop + el.offsetHeight / 2, [bx, by, k] = bend(tile, top, cx, cy);
        el.style.transform = `translate(${(bx - cx).toFixed(2)}px, ${(by - cy).toFixed(2)}px) scale(${k.toFixed(4)})`;
      });
    }
  };
  const stop = () => {
    if (gone) return; gone = true;
    clearTimeout(wait); gsap.ticker.remove(tick); lenis.destroy(); sized.disconnect(); removeEventListener('resize', measure); canvas.removeEventListener('webglcontextlost', gaveUp);
    tiles.forEach((tile) => { tile.waiting?.close(); if (tile.texture) gl.deleteTexture(tile.texture); tile.el.classList.remove('is-live'); tile.riders.forEach((el) => { el.style.transform = ''; }); if (bare) tile.el.style.transform = tile.el.style.transformOrigin = tile.el.style.clipPath = ''; });
    canvas.remove(); canvas.width = canvas.height = 1; // the stage stays, but it needs no room
  };
  const gaveUp = () => { stop(); lost(); }; canvas.addEventListener('webglcontextlost', gaveUp);
  const sized = new ResizeObserver(measure); sized.observe(media); addEventListener('resize', measure);
  // The opening movement comes first, then the pictures.
  const wait = setTimeout(() => { ready = true; }, 950);
  measure(); void load(true); gsap.ticker.add(tick);
  return { bare, stop, scrollTo: (top) => lenis.scrollTo(top, { duration: 1.3, force: true, easing: (t) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }) };
}
