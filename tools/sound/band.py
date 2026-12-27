"""The band: recorded instruments (fetch.py brings them), and what is needed to play and mix them. Everything is float, 44.1 kHz, [left, right]."""
import os, re, subprocess, sys, wave
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', '..', '.local-render-deps'))
import numpy as np
SR = 44100
SAMPLES = os.environ.get('SAMPLES') or os.path.join(HERE, 'samples'); FFMPEG = os.environ.get('FFMPEG', 'ffmpeg'); CACHE = os.path.join(SAMPLES, '..', 'decoded')
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
_files = {}
def load(path):
    """One recording, from its first sound on, with the loudest point at 1."""
    if path not in _files:
        kept = os.path.join(CACHE, re.sub(r'\W', '_', path) + '.npy')  # decoding is the slow part, so it is done once
        if not os.path.exists(kept):
            os.makedirs(CACHE, exist_ok=True); raw = subprocess.run([FFMPEG, '-v', 'error', '-i', os.path.join(SAMPLES, path), '-t', '7', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; np.save(kept, np.frombuffer(raw, '<f4').reshape(-1, 2).T)
        x = np.load(kept).astype(float); m = np.abs(x).max(0); first = max(0, int(np.argmax(m > m.max() * .05)) - 40)
        x = x[:, first:] / m.max(); x[:, :20] *= np.linspace(0, 1, 20); _files[path] = x
    return _files[path]
def pitch(x, ratio):
    """Plays it faster or slower, with a cubic curve between the samples."""
    if abs(ratio - 1) < 1e-4: return x
    at = np.arange(0, min(x.shape[1], 5 * SR * ratio) - 3, ratio) + 1; i = np.minimum(at.astype(int), x.shape[1] - 3); f = at - i; a, b, c, d = x[:, i - 1], x[:, i], x[:, i + 1], x[:, i + 2]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
def tuned(x):
    """How many half steps a recording lies beside the note it is said to be, measured on its own overtones."""
    m = x.mean(0)[1500:1500 + 32768]; return np.abs(np.fft.rfft(m * np.hanning(len(m)), 1 << 18))
def cents(x, note):
    s = tuned(x); best, at = 0, 0
    for off in np.arange(-.5, .501, .02):
        k = sum(s[int(round(hz(note + off) * n * (1 << 18) / SR))] / n for n in (1, 2, 3) if hz(note + off) * n < SR / 2)
        if k > best: best, at = k, off
    return at
NAMES = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
class Instrument:
    """Recordings of single notes. `octave` is what the library calls the octave of middle C, minus 4."""
    def __init__(self, folder, pattern, octave=0):
        self.notes = {}; self.turn = 0
        for name in sorted(os.listdir(os.path.join(SAMPLES, folder))):
            found = re.match(pattern, name)
            if found: n = found['note'].lower(); self.notes.setdefault(NAMES[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0) + 12 * (int(found['oct']) + 1 + octave), []).append(folder + '/' + name)
        self.off = {}
    def play(self, note, take=None):
        near = min(self.notes, key=lambda n: (abs(n - note), n)); takes = self.notes[near]; self.turn += 1
        path = takes[(self.turn if take is None else take) % len(takes)]; x = load(path)
        if path not in self.off: self.off[path] = cents(x, near)
        return pitch(x, 2 ** ((note - near - self.off[path]) / 12))
def filt(x, low=0, high=0, bell=()):
    """High-pass, low-pass and bells [(centre, width in octaves, dB)], without moving anything in time."""
    n = x.shape[-1]; size = 1 << int(np.ceil(np.log2(n + 4096))); f = np.maximum(np.fft.rfftfreq(size, 1 / SR), 1); s = np.fft.rfft(x, size)
    if low: s = s / np.sqrt(1 + (low / f) ** 6)
    if high: s = s / np.sqrt(1 + (f / high) ** 6)
    for c, w, db in bell: s = s * 10 ** (db / 20 * np.exp(-(np.log2(f / c) / w) ** 2))
    return np.fft.irfft(s, size)[..., :n]
def fade(x, seconds, release=.03):
    """Ends a note after `seconds`."""
    n = min(x.shape[-1], int((seconds + release) * SR)); y = x[..., :n].copy(); r = min(n, max(2, int(release * SR))); y[..., -r:] *= np.linspace(1, 0, r) ** 2; return y
def pan(x, at): return x * np.array([[np.cos((at + 1) * np.pi / 4)], [np.sin((at + 1) * np.pi / 4)]]) * 1.2
def squash(x, threshold, ratio, attack=.004, release=.09):
    """A compressor. It hears the loop come round once before it starts."""
    hop = 32; m = np.abs(x).max(0); e = np.array([m[i:i + hop].max() for i in range(0, len(m), hop)]); g = 0; a, r = np.exp(-hop / SR / attack), np.exp(-hop / SR / release); out = np.zeros(len(e))
    for turn in range(2):
        for i, v in enumerate(e):
            want = max(0, 20 * np.log10(v + 1e-9) - threshold) * (1 - 1 / ratio); k = a if want > g else r; g = want + (g - want) * k; out[i] = g
    return x * 10 ** (-np.interp(np.arange(len(m)), np.arange(len(e)) * hop, out) / 20)
warm = lambda x, drive: np.tanh(x * drive) / np.tanh(drive)
db = lambda v: 10 ** (v / 20)
def write_wav(path, x):
    with wave.open(path, 'wb') as w: w.setnchannels(len(x)); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1).T * 32767).astype('<i2').tobytes())
def export(path, x, opus, mp3):
    """Twice: Opus for every browser that reads it, MP3 for the rest (src/core/audio.ts). Returns the size of the first in KB."""
    raw = path + '.tmp.wav'; write_wav(raw, x)
    for kind, how in (('webm', ['libopus', '-b:a', opus, '-vbr', 'on', '-application', 'audio']), ('mp3', ['libmp3lame', '-b:a', mp3])): subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', raw, '-map_metadata', '-1', '-c:a', *how, f'{path}.{kind}'], check=True)
    os.remove(raw); return os.path.getsize(path + '.webm') // 1024
DESK = os.environ.get('DESK') or os.path.join(SAMPLES, '..', 'desk')
_turn = {}
def desk(name, take=0):
    """One sound of the desk (desk.py), mono, from its first sound on, with the loudest point at 1."""
    at = lambda i: os.path.join(DESK, f'{name.replace("/", "-")}-{i}.npy')
    many = next(i for i in range(9) if not os.path.exists(at(i))); x = np.load(at(take % many)).astype(float); x = x.mean(0); return x / (np.abs(x).max() + 1e-9)
def note(instrument, m, dynamic, take=0):
    """One note of the piano, the harp or the marimba (desk.py), stereo."""
    m -= 12 * (m > {"marimba": 86, "piano": 86, "harp": 89}[instrument]); m += 12 * (m < 45)  # beyond its reach: an octave nearer
    return np.load(os.path.join(DESK, f'{instrument}-{m}-{dynamic}-{int(take) % 2}.npy')).astype(float)
