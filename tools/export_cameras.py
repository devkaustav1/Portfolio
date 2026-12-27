"""Write the film's camera for phones and tablets to src/film/cameras.json.

The first fall is drawn live (src/film). On upright screens a camera follows the character; render_responsive.py
works that path out from his outline in all 312 frames. The site gets every fourth frame of it.

Usage: python tools/export_cameras.py
"""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT / 'grid-source'), str(ROOT.parent.parent / '.local-render-deps'), str(ROOT)]
import numpy as np
import render_responsive as r

STEP, out = 4, {}
for name in ('phone', 'tablet'):
    path = r.camera_path(name); at = np.arange(0, r.FRAMES + STEP - 1, STEP).clip(max=r.FRAMES - 1)
    rows = np.round(path[at], 1); back = np.stack([np.interp(np.arange(r.FRAMES), at, rows[:, k]) for k in range(3)], 1)
    w, h = r.VARIANTS[name]['size']
    out[name] = {'step': STEP, 'aspect': round(w / h, 4), 'rows': rows.tolist()}
    print(name, len(rows), 'rows, furthest from the real path', np.abs(back - path).max(0).round(2), 'units; first', rows[0], 'last', rows[-1])
target = ROOT.parent / 'src' / 'film' / 'cameras.json'
target.write_text(json.dumps(out, separators=(',', ':')), encoding='utf-8'); print(target.stat().st_size, 'bytes')
