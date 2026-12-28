import { Rim, area, bridge, curve, ears, flatten, inside, kind } from './shapes';

/** A ready made outline: what a `d` attribute of an SVG path says. */
export type Shape = { fill(): void; stroke(): void };
/** Two dots on a tile of `size`, over and over. */
export type Dots = { size: number; radius: number; colour: string };
/** A picture on the graphics card. */
export type Picture = { width: number; height: number; source: HTMLCanvasElement; made?: WebGLTexture };

/** What scenes draw on: the graphics card (`Ink`) or, where there is none, an ordinary canvas (`flat.ts`). */
export interface Paper {
  readonly canvas: HTMLCanvasElement; width: number; height: number; /** Neighbours that share an edge show no line between them. */ readonly tight: boolean; /** There is no graphics card: the processor paints every pixel. */ readonly slow: boolean;
  /** Goes through a picture without painting anything, and works out the ready made outlines in it, until it is `end`. Says whether that was all of them. */ practise(picture: () => void, end: number): boolean;
  fillStyle: string | Dots; strokeStyle: string; lineWidth: number; globalAlpha: number;
  /** The paper's size in pixels, and how many times every pixel on an edge is looked at. */ size(width: number, height: number, smooth?: number): void; /** `bare`: nothing is under the drawing, so the page shows through. */ begin(bare?: boolean): void; end(): void;
  save(): void; restore(): void; setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void; transform(a: number, b: number, c: number, d: number, e: number, f: number): void; translate(x: number, y: number): void; rotate(turn: number): void; scale(x: number, y: number): void;
  beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; closePath(): void; quadraticCurveTo(a: number, b: number, x: number, y: number): void; bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, turn?: number, from?: number, to?: number): void; arc(x: number, y: number, r: number, from: number, to: number): void; rect(x: number, y: number, w: number, h: number): void;
  fill(rule?: 'evenodd'): void; stroke(): void; fillRect(x: number, y: number, w: number, h: number): void; strokeRect(x: number, y: number, w: number, h: number): void; clip(): void;
  /** Many single lines: x, y, x, y for each. */ lines(p: ArrayLike<number>, count: number, width: number, colour: string): void; /** Many sides in one colour: four corners for each, that bulge out. */ sides(p: ArrayLike<number>, count: number, colour: string): void;
  wash(colour: string): void; tile(p: ArrayLike<number>, solid: ArrayLike<number>, colour: string): void; /** `fine`: how far a bent line may be from the real one. */ shape(d: string, holes?: boolean, fine?: number): Shape; pieces(picture: Picture, list: ArrayLike<number>[]): void; /** Takes a picture off the graphics card. */ forget(picture: Picture): void;
}

const VERTICES = 65000, CORNERS = VERTICES * 3, TAU = Math.PI * 2;
/** The round end of a line, in five steps. */
const CAP = [1, 2, 3, 4].flatMap((i) => [Math.cos(Math.PI * i / 5), Math.sin(Math.PI * i / 5)]);
const VERTEX = `#version 300 es
in vec2 at; in vec4 ink; uniform vec2 size; out vec4 tone;
void main() { tone = ink; gl_Position = vec4(at / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
const PLAIN = `#version 300 es
precision mediump float; in vec4 tone; out vec4 o; void main() { o = tone; }`;
// Dots are worked out for every pixel, so they are round and calm at any size. Too small to see, they become an even tone.
const DOTTED = `#version 300 es
precision highp float; in vec4 tone; uniform vec3 across, down; uniform vec3 dot; uniform float tall; out vec4 o;
void main() {
  vec3 p = vec3(gl_FragCoord.x, tall - gl_FragCoord.y, 1.); vec2 q = vec2(p.x * across.x + p.y * across.y + across.z, p.x * down.x + p.y * down.y + down.z) / dot.x;
  q -= floor(q); float r = dot.y / dot.x, soft = dot.z / dot.x, d = min(distance(q, vec2(.25)), distance(q, vec2(.75)));
  float a = mix(smoothstep(r + soft * .6, r - soft * .6, d), 6.2832 * r * r, smoothstep(.3, .7, soft)); o = tone * a;
}`;
const PICTURE_VERTEX = `#version 300 es
in vec2 at; in vec3 from; uniform vec2 size; out vec3 v;
void main() { v = from; gl_Position = vec4(at / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
const PICTURE = `#version 300 es
precision mediump float; in vec3 v; uniform sampler2D page; out vec4 o; void main() { o = texture(page, v.xy) * v.z; }`;

/** '#rrggbb' as the four bytes the graphics card wants, already multiplied by how solid it is. */
const known = new Map<string, number>();
function tone(colour: string, alpha: number) {
  let c = known.get(colour);
  if (c === undefined) { const n = parseInt(colour.slice(1), 16); known.set(colour, c = colour.length === 4 ? ((n >> 8) * 17) | ((n >> 4 & 15) * 17) << 8 | ((n & 15) * 17) << 16 : n >> 16 | (n & 0xff00) | (n & 255) << 16); }
  if (alpha >= 1) return (c | 0xff000000) >>> 0;
  const a = Math.max(0, alpha); return (Math.round((c & 255) * a) | Math.round((c >> 8 & 255) * a) << 8 | Math.round((c >> 16 & 255) * a) << 16 | Math.round(255 * a) << 24) >>> 0;
}

/**
 * A canvas for ink drawings, on the graphics card. It speaks the language of an ordinary canvas, but a whole picture
 * goes over in one or two pieces, so a thousand outlined shapes cost about as much as ten.
 * Two things differ: points are placed by the transform at the time they are painted, and `wash` forgets what lies below it.
 */
export class Ink implements Paper {
  fillStyle: string | Dots = '#000000'; strokeStyle = '#000000'; lineWidth = 1; globalAlpha = 1;
  width = 0; height = 0; readonly tight = true;
  private dry = false; private until = 0; private left = false;
  private gl: WebGL2RenderingContext; private lost = false; private smooth = 0;
  private bytes = new ArrayBuffer(VERTICES * 12); private xy = new Float32Array(this.bytes); private tones = new Uint32Array(this.bytes); private order = new Uint16Array(CORNERS);
  private n = 0; private k = 0;
  // Where the drawing lies on the paper: a point goes to (a x + c y + e, b x + d y + f).
  private a = 1; private b = 0; private c = 1; private d = 1; private e = 0; private f = 0; private pile: number[][] = [];
  private runs: { points: number[]; closed: boolean }[] = []; private run: number[] = []; private rim = new Rim(); private snips: number[] = []; private clips = 0;
  private plain!: WebGLProgram; private dotted!: WebGLProgram; private pictures!: WebGLProgram; private places: Record<string, WebGLUniformLocation | null> = {};
  private paper: WebGLFramebuffer | null = null; private sheets: WebGLRenderbuffer[] = []; private vao!: WebGLVertexArrayObject; private pvao!: WebGLVertexArrayObject; private vertices!: WebGLBuffer; private corners!: WebGLBuffer; private pvertices!: WebGLBuffer;
  private made = new Set<Picture>();

  static on(canvas: HTMLCanvasElement) {
    // With `alpha`, because only then the page's canvas and the sheet below surely have the same format, which the copy in `end` needs.
    const wish: WebGLContextAttributes = { alpha: true, antialias: false, depth: false, stencil: false }, quick = canvas.getContext('webgl2', { ...wish, failIfMajorPerformanceCaveat: true }), gl = quick || canvas.getContext('webgl2', wish);
    return gl && !gl.isContextLost() ? new Ink(canvas, gl, !quick) : null;
  }
  private constructor(readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, readonly slow: boolean) {
    this.gl = gl; this.prepare();
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.sheets = []; this.paper = null; for (const p of this.made) p.made = undefined; this.prepare(); this.size(this.width, this.height, this.smooth); });
  }
  private program(vertex: string, fragment: string, names: string[]) {
    const { gl } = this, p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'at'); gl.bindAttribLocation(p, 1, vertex === VERTEX ? 'ink' : 'from'); gl.linkProgram(p);
    names.forEach((name) => { this.places[fragment.length + name] = gl.getUniformLocation(p, name); }); return p;
  }
  private place(fragment: string, name: string) { return this.places[fragment.length + name]; }
  private prepare() {
    const { gl } = this;
    this.plain = this.program(VERTEX, PLAIN, ['size']); this.dotted = this.program(VERTEX, DOTTED, ['size', 'across', 'down', 'dot', 'tall']); this.pictures = this.program(PICTURE_VERTEX, PICTURE, ['size']);
    this.vertices = gl.createBuffer()!; this.corners = gl.createBuffer()!; this.pvertices = gl.createBuffer()!; this.vao = gl.createVertexArray()!; this.pvao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 12, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.corners);
    gl.bindVertexArray(this.pvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pvertices); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  size(width: number, height: number, smooth = this.smooth || 4) {
    const { gl } = this, before = this.smooth; this.width = Math.max(1, Math.round(width)); this.height = Math.max(1, Math.round(height)); this.smooth = smooth;
    if (this.canvas.width !== this.width || this.canvas.height !== this.height || !this.paper || smooth !== before) {
      // Setting it empties the page's canvas, so only when it is another size.
      if (this.canvas.width !== this.width) this.canvas.width = this.width; if (this.canvas.height !== this.height) this.canvas.height = this.height; if (this.lost) return;
      this.sheets.forEach((s) => gl.deleteRenderbuffer(s)); this.paper ||= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.paper);
      const samples = Math.min(smooth, gl.getParameter(gl.MAX_SAMPLES) as number);
      this.sheets = ([[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.STENCIL_INDEX8, gl.STENCIL_ATTACHMENT]] as const).map(([format, slot]) => { const sheet = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, sheet); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, this.width, this.height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, sheet); return sheet; });
    }
  }
  /** Starts a picture. */
  begin(bare = false) {
    this.n = this.k = this.clips = 0; this.pile.length = 0; this.runs.length = 0; this.run = []; this.setTransform(1, 0, 0, 1, 0, 0); this.globalAlpha = 1; if (this.lost || this.dry) return;
    const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, this.paper); gl.viewport(0, 0, this.width, this.height); gl.disable(gl.STENCIL_TEST); gl.clearColor(0, 0, 0, bare ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    for (const [program, fragment] of [[this.plain, PLAIN], [this.dotted, DOTTED], [this.pictures, PICTURE]] as const) { gl.useProgram(program); gl.uniform2f(this.place(fragment, 'size'), this.width, this.height); }
  }
  practise(picture: () => void, end: number) {
    this.dry = true; this.left = false; this.until = end; this.begin();
    try { picture(); } finally { this.dry = false; }
    return !this.left;
  }
  /** While practising: whether there is time for one more outline. */
  private spare() { if (performance.now() < this.until) return true; this.left = true; return false; }
  /** Shows it. */
  end() {
    if (this.lost) return; this.flush(); const { gl } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.paper); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.STENCIL_ATTACHMENT]);
  }
  private flush(dots?: Dots) {
    if (!this.k) { this.n = 0; return; }
    const { gl } = this; gl.useProgram(dots ? this.dotted : this.plain);
    if (dots) {
      const { a, b, c, d, e, f } = this, det = a * d - b * c || 1; gl.uniform3f(this.place(DOTTED, 'across'), d / det, -c / det, (c * f - d * e) / det); gl.uniform3f(this.place(DOTTED, 'down'), -b / det, a / det, (b * e - a * f) / det);
      gl.uniform3f(this.place(DOTTED, 'dot'), dots.size, dots.radius, 1 / Math.sqrt(Math.abs(det))); gl.uniform1f(this.place(DOTTED, 'tall'), this.height);
    }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices); gl.bufferData(gl.ARRAY_BUFFER, this.xy.subarray(0, this.n * 3), gl.STREAM_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.order.subarray(0, this.k), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, this.k, gl.UNSIGNED_SHORT, 0); this.n = this.k = 0;
  }
  private room(vertices: number, corners: number) { if (this.n + vertices > VERTICES || this.k + corners > CORNERS) this.flush(); }

  /* ---- Where ---- */
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f; }
  transform(a: number, b: number, c: number, d: number, e: number, f: number) { const m = this; this.setTransform(m.a * a + m.c * b, m.b * a + m.d * b, m.a * c + m.c * d, m.b * c + m.d * d, m.a * e + m.c * f + m.e, m.b * e + m.d * f + m.f); }
  translate(x: number, y: number) { this.e += this.a * x + this.c * y; this.f += this.b * x + this.d * y; }
  rotate(turn: number) { const c = Math.cos(turn), s = Math.sin(turn); this.transform(c, s, -s, c, 0, 0); }
  scale(x: number, y: number) { this.a *= x; this.b *= x; this.c *= y; this.d *= y; }
  save() { this.pile.push([this.a, this.b, this.c, this.d, this.e, this.f, this.globalAlpha, this.clips]); }
  restore() { const p = this.pile.pop(); if (!p) return; this.setTransform(p[0], p[1], p[2], p[3], p[4], p[5]); this.globalAlpha = p[6]; if (this.clips !== p[7]) this.unclip(); }

  /* ---- The line that is being traced ---- */
  beginPath() { this.runs.length = 0; this.run = []; }
  private close(closed: boolean) { if (this.run.length > 2) this.runs.push({ points: this.run, closed }); this.run = []; }
  moveTo(x: number, y: number) { this.close(false); this.run.push(x, y); }
  lineTo(x: number, y: number) { this.run.push(x, y); }
  closePath() { const [x, y] = this.run; this.close(true); if (x !== undefined) this.run.push(x, y); }
  private get fine() { return .15 / Math.max(.001, Math.sqrt(Math.abs(this.a * this.d - this.b * this.c))); }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { const r = this.run, n = r.length; curve(r, r[n - 2], r[n - 1], a, b, c, d, x, y, this.fine); }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { const r = this.run, u = r[r.length - 2], v = r[r.length - 1]; curve(r, u, v, u + (a - u) * 2 / 3, v + (b - v) * 2 / 3, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, x, y, this.fine); }
  ellipse(x: number, y: number, rx: number, ry: number, turn = 0, from = 0, to = TAU) {
    const whole = Math.abs(to - from) >= TAU - 1e-3, part = whole ? TAU : to - from, r = Math.max(rx, ry), n = Math.max(6, Math.min(120, Math.ceil(Math.abs(part) / Math.acos(1 - Math.min(.5, this.fine * 1.2 / Math.max(1e-6, r)))))), C = Math.cos(turn), S = Math.sin(turn);
    if (whole) this.close(false); for (let i = 0; i < n + (whole ? 0 : 1); i++) { const t = from + part * i / n, u = Math.cos(t) * rx, v = Math.sin(t) * ry; this.run.push(x + u * C - v * S, y + u * S + v * C); } if (whole) this.close(true);
  }
  arc(x: number, y: number, r: number, from: number, to: number) { this.ellipse(x, y, r, r, 0, from, to); }
  rect(x: number, y: number, w: number, h: number) { this.close(false); this.run.push(x, y, x + w, y, x + w, y + h, x, y + h); this.close(true); }
  private finish() { if (this.run.length > 2) { this.runs.push({ points: this.run, closed: false }); this.run = []; } }

  /* ---- Paint ---- */
  /** One outline without holes. */
  private poly(p: ArrayLike<number>, n: number, c: number, snips?: number[]) {
    if (n > 2 && p[0] === p[n * 2 - 2] && p[1] === p[n * 2 - 1]) n--; if (n < 3) return;
    this.room(n + 1, n * 3); const { xy, tones, order, a, b, c: m, d, e, f } = this, base = this.n; let o = base * 3, k = this.k;
    for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1]; xy[o] = a * x + m * y + e; xy[o + 1] = b * x + d * y + f; tones[o + 2] = c; o += 3; } this.n += n;
    const way = snips ? 2 : n === 3 ? 0 : kind(p, n);
    if (way === 0) for (let i = 2; i < n; i++) { order[k++] = base; order[k++] = base + i - 1; order[k++] = base + i; }
    else if (way === 1) { xy[o] = e; xy[o + 1] = f; tones[o + 2] = c; this.n++; for (let i = 0; i < n; i++) { order[k++] = base + n; order[k++] = base + i; order[k++] = base + (i + 1) % n; } }
    else { let list = snips; if (!list) { list = this.snips; list.length = 0; ears(p, n, list); } for (let i = 0; i < list.length; i++) order[k++] = base + list[i]; }
    this.k = k;
  }
  private band(rim: { data: Float32Array; order: Uint16Array; count: number; corners: number }, half: number, c: number) {
    const { count, corners, data } = rim; this.room(count, corners); const { xy, tones, order, a, b, c: m, d, e, f } = this, base = this.n; let o = base * 3, k = this.k;
    for (let i = 0, j = 0; i < count; i++, j += 4) { const x = data[j] + data[j + 2] * half, y = data[j + 1] + data[j + 3] * half; xy[o] = a * x + m * y + e; xy[o + 1] = b * x + d * y + f; tones[o + 2] = c; o += 3; }
    for (let i = 0; i < corners; i++) order[k++] = base + rim.order[i]; this.n += count; this.k = k;
  }
  private paint(draw: (c: number) => void) {
    const f = this.fillStyle; if (typeof f === 'string') { draw(tone(f, this.globalAlpha)); return; }
    this.flush(); draw(tone(f.colour, this.globalAlpha)); this.flush(f);
  }
  /** How thick the line is on the paper, and how solid: lines thinner than a pixel get paler instead of breaking up. */
  private nib() { const k = Math.sqrt(Math.abs(this.a * this.d - this.b * this.c)) || 1, wide = this.lineWidth * k; return wide >= 1 ? { half: this.lineWidth / 2, c: tone(this.strokeStyle, this.globalAlpha), round: wide > 2.2 } : { half: .5 / k, c: tone(this.strokeStyle, this.globalAlpha * wide), round: false }; }
  /** With 'evenodd' a line inside another one is a hole. */
  fill(rule?: 'evenodd') {
    if (this.dry) return; this.finish(); const { runs } = this; if (!runs.length) return;
    this.paint((c) => {
      if (rule && runs.length > 1) for (const { points, holes } of nested(runs)) { if (!holes.length) { this.poly(points, points.length / 2, c); continue; } const p = bridge(points, holes); this.snips.length = 0; ears(p, p.length / 2, this.snips); this.poly(p, p.length / 2, c, this.snips); }
      else for (const { points } of runs) this.poly(points, points.length / 2, c);
    });
  }
  stroke() { if (this.dry) return; this.finish(); const { half, c, round } = this.nib(), { rim } = this; for (const { points: p, closed } of this.runs) { if (p.length === 4 && !closed) { this.piece(p[0], p[1], p[2], p[3], half, c, round); continue; } rim.clear(); rim.add(p, p.length / 2, closed, round); this.band(rim, half, c); } }
  lines(p: ArrayLike<number>, count: number, width: number, colour: string) { if (this.dry) return; this.lineWidth = width; this.strokeStyle = colour; const { half, c, round } = this.nib(); for (let i = 0; i < count * 4; i += 4) this.piece(p[i], p[i + 1], p[i + 2], p[i + 3], half, c, round); }
  /** One straight line, by itself: what `Rim` would make of it, without the way through there. Most lines of a solid are that. */
  private piece(x: number, y: number, X: number, Y: number, half: number, ink: number, round: boolean) {
    let u = X - x, v = Y - y; const l = Math.sqrt(u * u + v * v); if (l < 1e-7) return; u *= half / l; v *= half / l; this.room(12, 30);
    // Everything from here on lies on the paper: the ends, the way along and the way across.
    const { xy, tones, order, a, b, c, d, e, f } = this, base = this.n, x0 = a * x + c * y + e, y0 = b * x + d * y + f, x1 = a * X + c * Y + e, y1 = b * X + d * Y + f, au = a * u + c * v, av = b * u + d * v, nu = a * v - c * u, nv = b * v - d * u, over = round ? 0 : .75;
    let o = base * 3, k = this.k;
    xy[o] = x0 - nu - au * over; xy[o + 1] = y0 - nv - av * over; tones[o + 2] = ink; xy[o + 3] = x0 + nu - au * over; xy[o + 4] = y0 + nv - av * over; tones[o + 5] = ink;
    xy[o + 6] = x1 - nu + au * over; xy[o + 7] = y1 - nv + av * over; tones[o + 8] = ink; xy[o + 9] = x1 + nu + au * over; xy[o + 10] = y1 + nv + av * over; tones[o + 11] = ink; o += 12;
    order[k++] = base; order[k++] = base + 1; order[k++] = base + 2; order[k++] = base + 1; order[k++] = base + 3; order[k++] = base + 2;
    if (round) for (let i = 0; i < 4; i++) {
      const cos = CAP[i * 2], sin = CAP[i * 2 + 1], p = nu * cos + au * sin, q = nv * cos + av * sin;
      xy[o] = x0 - p; xy[o + 1] = y0 - q; tones[o + 2] = ink; xy[o + 12] = x1 + p; xy[o + 13] = y1 + q; tones[o + 14] = ink; o += 3;
      order[k++] = i ? base + 3 + i : base; order[k++] = base + 4 + i; order[k++] = base + 1; order[k++] = i ? base + 7 + i : base + 3; order[k++] = base + 8 + i; order[k++] = base + 2;
    }
    this.n = base + (round ? 12 : 4); this.k = k;
  }
  sides(p: ArrayLike<number>, count: number, colour: string) {
    if (this.dry) return;
    const ink = tone(colour, this.globalAlpha);
    for (let i = 0; i < count * 8;) {
      this.room(4, 6); const { xy, tones, order, a, b, c, d, e, f } = this, base = this.n; let o = base * 3, k = this.k;
      for (let j = 0; j < 4; j++, i += 2, o += 3) { const x = p[i], y = p[i + 1]; xy[o] = a * x + c * y + e; xy[o + 1] = b * x + d * y + f; tones[o + 2] = ink; }
      order[k++] = base; order[k++] = base + 1; order[k++] = base + 2; order[k++] = base; order[k++] = base + 2; order[k++] = base + 3; this.n = base + 4; this.k = k;
    }
  }
  fillRect(x: number, y: number, w: number, h: number) { if (this.dry) return; const p = [x, y, x + w, y, x + w, y + h, x, y + h]; this.paint((c) => this.poly(p, 4, c)); }
  strokeRect(x: number, y: number, w: number, h: number) { if (this.dry) return; const { half, c, round } = this.nib(), { rim } = this; rim.clear(); rim.add([x, y, x + w, y, x + w, y + h, x, y + h], 4, true, round); this.band(rim, half, c); }
  /** Everything in one colour. Whatever was there before is gone. */
  wash(colour: string) {
    if (this.dry) return;
    if (this.clips) { const m = [this.a, this.b, this.c, this.d, this.e, this.f] as const; this.setTransform(1, 0, 0, 1, 0, 0); this.fillStyle = colour; this.fillRect(0, 0, this.width, this.height); this.setTransform(...m); return; }
    this.n = this.k = 0; if (this.lost) return; const n = parseInt(colour.slice(1), 16), { gl } = this; gl.clearColor((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  /** Four corners in one colour, each as solid as it is told. For soft shade, laid out in small tiles. */
  tile(p: ArrayLike<number>, solid: ArrayLike<number>, colour: string) {
    if (this.dry) return;
    this.room(4, 6); const { xy, tones, order, a, b, c, d, e, f } = this, base = this.n; let o = base * 3, k = this.k;
    for (let i = 0; i < 4; i++) { const x = p[i * 2], y = p[i * 2 + 1]; xy[o] = a * x + c * y + e; xy[o + 1] = b * x + d * y + f; tones[o + 2] = tone(colour, solid[i] * this.globalAlpha); o += 3; }
    order[k++] = base; order[k++] = base + 1; order[k++] = base + 2; order[k++] = base; order[k++] = base + 2; order[k++] = base + 3; this.n += 4; this.k = k;
  }

  /* ---- Ready made outlines ---- */
  /** Reads an SVG path once. Lines inside a line are holes if `holes` is set. */
  shape(d: string, holes = false, fine = .025): Shape {
    let runs: ReturnType<typeof flatten> | undefined; const read = () => runs ||= flatten(d, fine); let filled: { p: Float32Array; order: Uint16Array }[] | undefined, edge: { data: Float32Array; order: Uint16Array; count: number; corners: number } | undefined;
    return {
      fill: () => {
        if (this.dry && (filled || !this.spare())) return;
        filled ||= (holes ? nested(read()) : read().map(({ points }) => ({ points, holes: [] as number[][] }))).map((r) => { const p = r.holes.length ? bridge(r.points, r.holes) : r.points, n = p.length / 2, order: number[] = []; if (n > 2) ears(p, n, order); return { p: Float32Array.from(p), order: Uint16Array.from(order) }; });
        if (!this.dry) this.paint((c) => { for (const { p, order } of filled!) this.mesh(p, order, c); });
      },
      stroke: () => {
        if (this.dry && (edge || !this.spare())) return;
        if (!edge) { const rims = new Rim(); for (const { points, closed } of read()) rims.add(points, points.length / 2, closed, true); edge = { data: rims.data.slice(0, rims.count * 4), order: rims.order.slice(0, rims.corners), count: rims.count, corners: rims.corners }; }
        if (this.dry) return; const { half, c } = this.nib(); this.band(edge, half, c);
      }
    };
  }
  private mesh(p: Float32Array, list: Uint16Array, c: number) {
    const n = p.length / 2; this.room(n, list.length); const { xy, tones, order, a, b, c: m, d, e, f } = this, base = this.n; let o = base * 3, k = this.k;
    for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1]; xy[o] = a * x + m * y + e; xy[o + 1] = b * x + d * y + f; tones[o + 2] = c; o += 3; }
    for (let i = 0; i < list.length; i++) order[k++] = base + list[i]; this.n += n; this.k = k;
  }

  /* ---- Holding back: only what is inside the traced line gets painted ---- */
  clip() {
    if (this.dry) return; this.finish(); this.flush(); if (this.lost) return; const { gl } = this; gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false);
    for (const { points } of this.runs) this.poly(points, points.length / 2, 0xffffffff); this.flush();
    gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); this.clips = 1;
  }
  private unclip() { this.flush(); this.clips = 0; if (this.lost) return; const { gl } = this; gl.clear(gl.STENCIL_BUFFER_BIT); gl.disable(gl.STENCIL_TEST); }

  /* ---- Pictures ---- */
  /** Many pieces of one picture. For each: four corners on the paper (from top left, with the clock) and left, top, right, bottom in the picture. */
  pieces(picture: Picture, list: ArrayLike<number>[]) {
    if (this.dry) return; this.flush(); if (this.lost || !list.length) return; const { gl } = this, data = new Float32Array(list.length * 30); let o = 0;
    gl.activeTexture(gl.TEXTURE0);
    if (!picture.made) {
      this.made.add(picture); picture.made = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, picture.made); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.source); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } else gl.bindTexture(gl.TEXTURE_2D, picture.made);
    const w = picture.width, h = picture.height, put = (p: ArrayLike<number>, i: number) => { data[o++] = p[i * 2]; data[o++] = p[i * 2 + 1]; data[o++] = p[i === 0 || i === 3 ? 8 : 10] / w; data[o++] = p[i < 2 ? 9 : 11] / h; data[o++] = this.globalAlpha; };
    for (const p of list) for (const i of [0, 1, 2, 0, 2, 3]) put(p, i);
    gl.useProgram(this.pictures); gl.bindVertexArray(this.pvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pvertices); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, list.length * 6);
  }
  forget(picture: Picture) { if (picture.made) this.gl.deleteTexture(picture.made); picture.made = undefined; this.made.delete(picture); }
}

/** Sorts lines into outlines and the holes inside them. */
function nested(runs: { points: number[] }[]) {
  const outer: { points: number[]; holes: number[][]; size: number }[] = [];
  for (const { points } of [...runs].sort((a, b) => Math.abs(area(b.points)) - Math.abs(area(a.points)))) { const home = outer.find((o) => inside(o.points, (points[0] + points[2]) / 2, (points[1] + points[3]) / 2)); if (home) home.holes.push(points); else outer.push({ points, holes: [], size: 0 }); }
  return outer;
}
