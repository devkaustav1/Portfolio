import type { Dots, Paper, Shape } from './ink';

/** The same commands as `Ink`, on an ordinary canvas. For browsers without WebGL 2. */
export function flat(canvas: HTMLCanvasElement, alpha = false): Paper {
  const g = canvas.getContext('2d', { alpha })!, tiles = new Map<string, CanvasPattern>();
  const dots = ({ size, radius, colour }: Dots) => {
    const key = colour + size; let made = tiles.get(key);
    if (!made) {
      const tile = document.createElement('canvas'), t = tile.getContext('2d')!; tile.width = tile.height = size * 2; t.scale(2, 2); t.fillStyle = colour;
      for (const at of [.25, .75]) { t.beginPath(); t.arc(at * size, at * size, radius, 0, 7); t.fill(); }
      made = g.createPattern(tile, 'repeat')!; made.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0])); tiles.set(key, made);
    }
    return made;
  };
  let fill: string | Dots = '#000000';
  const own = {
    canvas, width: 0, height: 0, tight: false, slow: true,
    // The browser works the outlines out by itself.
    practise: () => true,
    size(w: number, h: number) { own.width = canvas.width = Math.max(1, Math.round(w)); own.height = canvas.height = Math.max(1, Math.round(h)); },
    begin(bare = false) { g.setTransform(1, 0, 0, 1, 0, 0); if (bare) g.clearRect(0, 0, own.width, own.height); g.globalAlpha = 1; g.lineJoin = g.lineCap = 'round'; }, end() { /* it is already there */ },
    wash(colour: string) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = colour; g.fillRect(0, 0, own.width, own.height); g.restore(); },
    lines(p: ArrayLike<number>, count: number, width: number, colour: string) { g.lineWidth = width; g.strokeStyle = colour; g.beginPath(); for (let i = 0; i < count * 4; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); },
    sides(p: ArrayLike<number>, count: number, colour: string) { g.fillStyle = colour; g.beginPath(); for (let i = 0; i < count * 8; i += 8) { g.moveTo(p[i], p[i + 1]); for (let j = 2; j < 8; j += 2) g.lineTo(p[i + j], p[i + j + 1]); g.closePath(); } g.fill(); },
    tile(p: ArrayLike<number>, solid: ArrayLike<number>, colour: string) { const a = g.globalAlpha; g.globalAlpha = a * (solid[0] + solid[1] + solid[2] + solid[3]) / 4; g.fillStyle = colour; g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.fill(); g.globalAlpha = a; },
    shape(d: string, holes = false): Shape { const path = new Path2D(d); return { fill: () => g.fill(path, holes ? 'evenodd' : 'nonzero'), stroke: () => g.stroke(path) }; },
    pieces(picture: { source: HTMLCanvasElement; width: number; height: number }, list: ArrayLike<number>[]) {
      const across = picture.source.width / picture.width, down = picture.source.height / picture.height; g.save();
      for (const p of list) { const w = p[10] - p[8], h = p[11] - p[9]; g.setTransform((p[2] - p[0]) / w, (p[3] - p[1]) / w, (p[6] - p[0]) / h, (p[7] - p[1]) / h, p[0], p[1]); g.drawImage(picture.source, p[8] * across, p[9] * down, w * across, h * down, 0, 0, w, h); }
      g.restore();
    },
    forget() { /* nothing is kept */ }
  };
  return new Proxy(own, {
    get: (_, name: string) => { if (name in own) return own[name as keyof typeof own]; const v = g[name as keyof CanvasRenderingContext2D]; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(g) : v; },
    set: (_, name: string, value) => { if (name === 'fillStyle') { fill = value; g.fillStyle = typeof fill === 'string' ? fill : dots(fill); } else (g as unknown as Record<string, unknown>)[name] = value; return true; }
  }) as unknown as Paper;
}
