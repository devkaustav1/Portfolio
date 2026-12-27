"""Prove that the translated film draws what the film's own code draws.

Runs both against pens that only write down what they are told, for the idle loop and every frame of both
falls, layer by layer, and compares the two lists: same shapes, same order, same colours, same line widths,
and every point within a thousandth of a unit on the 1280 wide stage.

    python tools/check_film.py
"""
import json, math, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT), str(ROOT / 'grid-source'), str(ROOT.parent.parent / '.local-render-deps')]
import numpy as np
import render_responsive as film
import translate_film
from render import opening, five, four, v2, bits
LAYERS = ('behind', 'props', 'figure', 'front')


class Pen:
    """Just enough of a cairo context. Its shapes end up in `words` and `numbers`."""
    def __init__(self): self.m = (1, 0, 0, 1, 0, 0); self.stack = []; self.p = []; self.color = ''; self.w = 2; self.words = []; self.numbers = []; self.arcs = False; self.group = 0; self.last = (0, 0)
    def save(self): self.stack.append((self.m, self.color, self.w))
    def restore(self): self.m, self.color, self.w = self.stack.pop()
    def by(self, b): a = self.m; self.m = (a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3], a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5])
    def translate(self, x, y): self.by((1, 0, 0, 1, float(x), float(y)))
    def rotate(self, a): self.by((math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 0, 0))
    def scale(self, x, y): self.by((float(x), 0, 0, float(y), 0, 0))
    def set_source_rgb(self, r, g, b): self.color = '%02x%02x%02x' % tuple(round(float(v) * 255) for v in (r, g, b))
    def set_source(self, pattern): self.color = pattern if isinstance(pattern, str) else 'half' if pattern is getattr(self, 'half', None) else 'fine'
    def set_line_width(self, w): self.w = float(w)
    def on(self, x, y): x, y, m = float(x), float(y), self.m; self.last = (x, y); self.p += [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]]
    def move_to(self, x, y): self.on(x, y)
    line_to = move_to
    def curve_to(self, *v): [self.on(v[i], v[i + 1]) for i in (0, 2, 4)]
    def close_path(self): pass
    def get_current_point(self): return self.last
    def rectangle(self, x, y, w, h): self.on(x, y); self.on(x + w, y); self.on(x + w, y + h); self.on(x, y + h)
    def arc(self, x, y, r, a, b): self.on(x, y); self.on(x + r, y); self.on(x, y + r)
    def say(self, word): self.words.append(f'{word}:{len(self.p)}'); self.numbers += self.p
    def fill(self): self.say('f' + self.color); self.p = []
    def fill_preserve(self): self.say('f' + self.color)
    def stroke(self): self.p += [self.w, *self.m[:4]]; self.say('s' + self.color); self.p = []
    def clip(self): self.say('c'); self.p = []
    def push_group(self): self.say('o')
    def pop_group(self): self.say('e'); return 'group'
    def mask(self, _): pass
    def paint(self): pass


def ready(art, pen):
    film.widen(art)
    art.c = pen; art.half, art.fine = 'half', 'fine'; art.color = lambda cl: setattr(pen, 'color', cl)
    # The film's path helper draws quadratic curves as cubic ones. Compare what is written in the code instead.
    def path(d, f=art.K, l=None, w=2):
        for op, v in art.pathcompile(d): [pen.on(v[i], v[i + 1]) for i in range(0, len(v), 2)]
        art.paint(f, l, w)
    def label(x, y, h, text, cl=art.K): pen.on(x, y); pen.p.append(float(h)); pen.say('t' + cl + text.replace(' ', '_').replace(':', ';')); pen.p = []
    art.path, art.label = path, label


ORIGINAL = {art: dict(vars(art)) for art in (opening, five, four, v2, bits)}


def draw(job):
    """What the film's code draws: J counts through both falls, as in film.js."""
    J, loop = job; out = []
    for layer in LAYERS:
        for a in ORIGINAL: vars(a).update(ORIGINAL[a]); a._responsive = False
        pen = Pen(); nothing = lambda *a, **k: None
        art = opening if J < 72 else five if J < 312 else four if J < 357 else v2
        ready(art, pen)
        if art in (opening, five): art.looping, art.clear, art.J, art.F = loop, False, J, round(float(art.fmap(J)), 9)
        elif art is four: art.clear, art.J, art.F = False, J, float(J - 144)
        else: art.F = J - 144
        F = art.F
        if J < 72: p = art.phase(); art.t = art.mix(.89 + .085 * art.sin(p * 3) + .052 * art.sin(p * 7), .54, art.ramp())
        else: art.t = round(float(art.timing(max(0, F))), 9)
        t = art.t; sheet = 161 <= F <= 172; early = J < 72
        if layer == 'behind':
            for f in ('hero_outline', 'folder', 'extras', 'joke', 'drop', 'easter', 'chute'): setattr(art, f, nothing)
            stairs, orbs = art.stairs, art.orbs
            art.stairs = lambda front: None if front else stairs(front)
            art.orbs = lambda front: None if front else orbs(front)
            if sheet: art.rect(0, 0, 1280, 720, art.W)
            elif early: art.scene()
            else: art.rect(0, 0, 1280, 720, '242424'); art.world()
        elif sheet: pass
        elif layer == 'props':
            if not early:
                art.easter()
                if art is not v2: art.extras(round(F))
                else:
                    i = F
                    if 228 <= i < 234 or 316 <= i < 379: ready(bits, pen); bits.t = t; bits.F = i; bits.fx(i)
        elif layer == 'figure':
            if not early: art.chute()
            art.hero_outline()
            if not early: art.drop()
        else:
            if not early:
                if 2.97 < t < 4.48: art.orbs(True)
                art.stairs(True)
            art.folder(); art.joke()
        out.append((' '.join(pen.words), np.array(pen.numbers)))
    return out


def main():
    with tempfile.TemporaryDirectory() as folder:
        # Without what the site has changed on purpose.
        plain = Path(folder, 'film.mjs'); translate_film.main(plain, plain=True)
        subprocess.run(['node', str(ROOT / 'check_film.mjs'), folder, str(plain)], check=True)
        index = json.loads(Path(folder, 'film.json').read_text()); data = np.fromfile(Path(folder, 'film.bin'))
    jobs = [(j, True) for j in range(72)] + [(j, False) for j in range(552)]
    with ProcessPoolExecutor(8) as pool: drawn = [layer for frame in pool.map(draw, jobs, chunksize=8) for layer in frame]
    at, worst, wrong, shapes = 0, 0., [], 0
    for (j, loop, layer, words, count), (mine, numbers) in zip(index, drawn):
        theirs = data[at:at + count]; at += count; shapes += len(mine.split())
        if words != mine:
            a, b = words.split(), mine.split(); k = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
            wrong.append(f'{"loop" if loop else "frame"} {j} {layer}: {len(a)} shapes, the film has {len(b)}; first difference at {k}: {a[k:k+2]} / {b[k:k+2]}'); continue
        far = float(np.abs(theirs - numbers).max()) if count else 0.
        if far > worst: worst = far
        if far > 1e-3: wrong.append(f'{"loop" if loop else "frame"} {j} {layer}: a point is {far:.4f} away')
    print(f'{len(jobs)} moments, {shapes} shapes, {len(data)} numbers; furthest point {worst:.2e}; {len(wrong)} layers differ')
    for w in wrong[:40]: print(' ', w)
    return 1 if wrong else 0


if __name__ == '__main__': sys.exit(main())
