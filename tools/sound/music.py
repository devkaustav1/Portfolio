"""The music of the site, played by the band: python tools/sound/music.py [mix.wav]   (desk.py first, once)
Twenty-four bars at 84 beats a minute: a theme on a soft piano, the theme with everybody, and a middle part with the harp.
Five layers always run together. At rest only the keys and their long echo are heard; src/core/soundscape.ts lets
the bass, the drums and the tune in as the visitor moves. Everything is written onto a ring, so the end runs into the beginning."""
import json, os, subprocess, sys
from band import *
BPM, BARS = 84, 24; BEAT = 60 / BPM; N = round(BARS * 4 * BEAT * SR); EXTRA = 4410; STEP = BEAT / 4
rng = np.random.default_rng(7)
D, V = 'virtuosity_drums/Samples/', 'VSCO-2-CE/'
bass = Instrument('karoryfer.meatbass/Samples/pizz', r'(?P<note>[a-g]b?)(?P<oct>\d)_vl2_rr[12]\.wav')
rhodes = Instrument('jlearman.jRhodes3c/jRhodes3c-looped-flac-sfz', r'As_\d+__(?P<note>[A-G])(?P<oct>\d)_4[345]\d-stereo\.flac')
violas = Instrument(V + 'Strings/Viola Section/pizz', r'ViolaEns_pizz_(?P<note>[A-G]#?)(?P<oct>\d)_v2_rr\d\.wav', 1)

def when(bar, step, loose=.004):
    """Seconds of a sixteenth: every second one a little late, and a human hand."""
    return (bar * 16 + step + (.2 if int(step) % 2 else 0)) * STEP + rng.normal(0, loose)
def put(track, start, x, level=1., side=0.):
    x = pan(x, side) * level; i = (round(start * SR) + np.arange(x.shape[1])) % N
    for c in (0, 1): np.add.at(track[c], i, x[c])
def room(track, seconds, high, seed, early=.012, low=240):
    """What a room answers, wrapped around the ring as well."""
    n = min(N, int(seconds * 1.6 * SR)); t = np.arange(n) / SR; r = np.random.default_rng(seed); out = []
    for x in track:
        ir = r.normal(0, 1, n) * np.exp(-t / seconds * 5) * np.clip((t - early) / .03, 0, 1); ir = filt(ir[None], low, high)[0]; ir /= np.sqrt((ir ** 2).sum()); out.append(np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(np.pad(ir, (0, N - n))), N))
    return np.array(out)
def ring(x, *a, **k):
    """A filter that hears the loop as a circle."""
    p = 8192; return filt(np.concatenate([x[:, -p:], x, x[:, :p]], 1), *a, **k)[:, p:p + N]
part = lambda bar: bar // 8  # 0 theme, 1 theme with everybody, 2 middle

# --- the harmony: what the bass plays, what the hand holds, and which of the five notes of the small sounds fit (A C D E G) ---
CHORDS = {'F': (41, [57, 60, 64, 67], 'ACEG'), 'G': (43, [57, 59, 62, 67], 'GDA'), 'E': (40, [55, 59, 62, 67], 'EGD'), 'A': (45, [55, 59, 60, 64], 'ACEG'), 'C': (36, [55, 59, 62, 64], 'CEGD'), 'D': (38, [57, 60, 64, 65], 'DAC'), 'S': (43, [57, 60, 62, 65], 'GDCA')}
SONG = 'FGEA' 'FGCC' 'FGEA' 'FGCC' 'DEFG' 'DEAS'

# --- keys: held chords, and a piano that breaks them up -----------------------------------
keys, piano = np.zeros((2, N)), np.zeros((2, N))
def hold(b, s, notes, l, v):
    for i, m in enumerate(notes): put(keys, when(b, s, .003) + i * .011, fade(rhodes.play(m), l * STEP, .3), v * (.36 if i < 3 else .42), -.3 + .2 * i)
def touch(b, s, m, v, l=6, side=0., soft=True): put(piano, when(b, s, .005), fade(note('piano', m, 'pp' if soft else 'mf', b + s), l * STEP, .35), v, side)
PICK = [[(0, 0), (4, 2), (6, 1), (10, 3)], [(2, 1), (6, 2), (8, 3), (13, 1)], [(0, 0), (4, 2), (7, 3), (10, 1)], [(2, 2), (6, 1), (10, 3), (12, 2)]]
for b, c in enumerate(SONG):
    low, notes, _ = CHORDS[c]; p = part(b)
    hold(b, 0, notes, 9.5, .8); hold(b, 10, notes[1:], 5.2, .42)
    for s, i in PICK[b % 4]: touch(b, s, notes[i] + 12, .3 * rng.uniform(.85, 1.1), 7, -.25 + .17 * i, False)
t = np.arange(N) / SR; slow = 2 * np.pi * round(N / SR * .7) / (N / SR) * t  # from side to side, a whole number of times
keys = ring(keys, 170, 6800, [(260, .9, -5), (1000, 1, 2.5), (2600, 1.1, 5)]) * np.array([1 + .12 * np.sin(slow), 1 - .12 * np.sin(slow)])
piano = ring(piano, 180, 9000, [(260, .8, -3), (3200, 1.2, 2)])
dry_keys = warm(keys, 1.1) + piano * 1.25; keys_out = dry_keys + .22 * room(dry_keys, 1.4, 4200, 21)

# --- air: the same chords, only their long echo --------------------------------------------
swell = np.zeros((2, N))
for b, c in enumerate(SONG):
    for i, m in enumerate(CHORDS[c][1]): put(swell, when(b, 0, .002), fade(rhodes.play(m), 14 * STEP, .5), .5, -.6 + .4 * i); put(swell, when(b, 8, .01), fade(note('harp', m + 12, 'mf', b), 8 * STEP, .5), .16, .6 - .4 * i)
air = ring(room(room(swell, 3.6, 4600, 3, .05, 240), 2.4, 5200, 4, .02, 240), 240, 7000, [(330, .8, -4), (2200, 1.2, 4)])

# --- upright bass ------------------------------------------------------------------------------
low = np.zeros((2, N))
for b, c in enumerate(SONG):
    m = CHORDS[c][0]; after = CHORDS[SONG[(b + 1) % BARS]][0]; up = m + 7 if m + 7 < 51 else m - 5
    line = {0: [(0, m, 7, .9), (10, up, 3.5, .6)], 1: [(0, m, 5.5, 1), (6, m, 1.4, .5), (10, up, 3, .75), (14, after + (2 if after < 44 else -2), 1.8, .5)], 2: [(0, m, 9, .95), (11, m + 12 if m < 40 else m, 3.6, .55)]}[part(b)]
    for s, n, l, v in line: put(low, when(b, s, .003) + .004, fade(bass.play(n), l * STEP, .1), v * .8)
low = warm(squash(ring(low, 36, 2400, [(55, .5, -1.5), (100, .7, 1), (250, .7, -2), (900, .9, 4)]), -15, 2.8, .012, .16), 1.3)

# --- drums, played softly -----------------------------------------------------------------------
kick, stick, tops = (np.zeros((2, N)) for _ in range(3)); turn = {}
def take(name, many): turn[name] = (turn.get(name, -1) + 1) % many; return turn[name] + 1
def hit_kick(b, s, v): r = take('k', 4); put(kick, when(b, s, .002), fade(load(D + f'mid/kick/mid_kick_snon_vl2_rr{r}.flac'), .28, .1), v * .6); put(kick, when(b, s, 0), fade(load(D + f'kickmic/kick/kickmic_kick_snon_vl2_rr{r}.flac'), .24, .1), v * .8)
def hit_stick(b, s, v): put(stick, when(b, s, .003) + .006, fade(load(D + f'mid/snare/mid_snare_crossstick_vl{[8, 10, 12][take("x", 3) - 1]}.flac'), .3, .12), v, .08)
def hit_hat(b, s, v, kind='closed'): put(tops, when(b, s, .003), fade(load(D + f'mid/hh/mid_hh_{kind}_vl2_rr{take("h", 3)}.flac'), .3 if kind == 'half' else .14, .05), v, -.28)
for b in range(BARS):
    p = part(b)
    for s, v in {0: ((0, .9), (10, .6)), 1: ((0, 1), (7, .4), (10, .8)), 2: ((0, .8),)}[p]: hit_kick(b, s, v)
    for s in ((4, 12) if p == 1 else (12,) if p == 0 else (8,)): hit_stick(b, s, .7)
    if p == 1 and b % 4 == 3: hit_stick(b, 15, .28)
    if p < 2:
        for s in range(0, 16, 2): hit_hat(b, s, [.62, .3, .46, .34][s // 2 % 4] * rng.uniform(.85, 1.1))
        if p == 1:
            for s in (3, 11): hit_hat(b, s, .2)
    else:
        for s in (0, 6, 10): put(tops, when(b, s), fade(load(D + f'mid/ride/mid_ride_ride_vl1_rr{take("r", 4)}.flac'), 1.0, .5), .32 if s else .42, .3)
    for s in range(0, 16, 1 if p == 1 else 2): put(tops, when(b, s) - .045, fade(load(D + f'perc/close/shaker/LShaker_Shake1{"D" if s % 4 == 0 else "U"}_rr{take("s", 3)}_Close.wav'), .2, .06), [.34, .1, .22, .12][s % 4] * rng.uniform(.8, 1.1), .45)
beat = ring(kick, 40, 6500, [(70, .6, 1.5), (330, .8, -4)]) * .85 + ring(stick, 240, 7500, [(1500, 1, -2)]) * .5 + ring(tops, 700, 9500, [(5000, 1, -2)]) * .42; beat = squash(beat + .16 * room(ring(stick, 300, 6000) * .6 + tops * .25, .8, 5200, 5), -12, 2.2)

# --- the tune: a piano, answered by the marimba; the harp in the middle ----------------------------
tune, answer = np.zeros((2, N)), np.zeros((2, N))
THEME = [[(2, 76, 5, .8), (8, 79, 3, .7), (11, 76, 4, .6)], [(0, 74, 9, .8), (10, 72, 2, .5), (12, 74, 3, .55)], [(2, 76, 5, .75), (8, 74, 3, .6), (11, 71, 4, .5)], [(0, 72, 7, .7), (8, 69, 7, .65)],
         [(2, 76, 5, .8), (8, 79, 3, .75), (11, 81, 4, .7)], [(0, 79, 9, .85), (10, 76, 2, .55), (12, 74, 3, .55)], [(0, 76, 12, .85)], [(8, 67, 2, .45), (10, 69, 2, .5), (12, 72, 2, .55), (14, 74, 2, .55)]]
ANSWER = {1: ((6, 79), (8, 83), (10, 86)), 3: ((10, 76), (12, 79), (14, 84)), 6: ((6, 79), (8, 84), (10, 86), (12, 91))}
for b in range(16):
    for s, m, l, v in THEME[b % 8]:
        put(tune, when(b, s, .006), fade(note('piano', m, 'mf', b), l * STEP, .4), v * .7, -.06)
        if b >= 8: put(answer, when(b, s, .006), fade(note('marimba', m + 12 if m < 74 else m, 'soft', b), 1., .4), v * .3, .35)
    for s, m in ANSWER.get(b % 8, ()): put(answer, when(b, s, .006), fade(note('marimba', m, 'soft', b), 1.2, .5), .34, .4)
    if b >= 8 and b % 2:
        for i, s in enumerate((2, 5, 10)): put(answer, when(b, s), fade(violas.play(CHORDS[SONG[b]][1][i + 1]), .4, .2), .2, -.5)
MIDDLE = [[(0, 77, 8, .7), (8, 76, 3, .55), (11, 72, 5, .55)], [(0, 74, 14, .7)], [(0, 76, 8, .7), (8, 81, 7, .75)], [(0, 79, 8, .7), (10, 74, 5, .55)], [(0, 77, 8, .75), (8, 81, 3, .65), (11, 79, 5, .65)], [(0, 76, 8, .7), (8, 79, 7, .65)], [(0, 84, 9, .8), (10, 81, 5, .6)], [(0, 79, 8, .7), (8, 74, 8, .6)]]
for b, line in enumerate(MIDDLE):
    for s, m, l, v in line: put(tune, when(16 + b, s, .006), fade(note('piano', m, 'pp', b), l * STEP, .5), v * .7, -.06)
    notes = CHORDS[SONG[16 + b]][1]; run = [n - 12 for n in notes[:2]] + notes + [n + 12 for n in notes[:2]]
    for i, m in enumerate(run): put(answer, when(16 + b, i * 2, .004), fade(note('harp', m, 'mf', i), 1.7, .7), .3 * (.7 + .3 * i / 7), -.5 + i / 7)
echo = np.roll(tune, round(3 * STEP * SR), 1)[::-1] * .2 + np.roll(tune, round(6 * STEP * SR), 1) * .08
lead = ring(tune + echo, 200, 8500, [(420, .8, -3), (3000, 1.2, 3)]) + ring(answer, 190, 9500, [(400, .8, -2.5)]); lead += .3 * room(lead, 2., 4800, 41, .02)

# --- out ------------------------------------------------------------------------------------------------
LAYERS = {'keys': (keys_out, -24, '48k', '112k'), 'air': (air, -27, '48k', '96k'), 'bass': (low.mean(0)[None], -26, '32k', '56k'), 'beat': (beat, -25.5, '48k', '96k'), 'lead': (lead, -23.5, '48k', '112k')}
out = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'public', 'assets', 'audio'); total = np.zeros((2, N))
for name, (x, loud, opus, mp3) in LAYERS.items():
    x = x * db(loud) / np.sqrt((x ** 2).mean()); top = np.abs(x).max(); x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .35 * np.tanh((np.abs(x) - .6) / .35)), x); total += x
    print(f"{name}: peak {top:.2f}, {export(os.path.join(out, 'band-' + name), np.concatenate([x[:, -EXTRA:], x, x[:, :EXTRA]], 1), opus, mp3)} KB")
FIVE = 'ACDEGACDEG'  # the scale of the small sounds
with open(os.environ.get('SONG') or os.path.join(HERE, '..', '..', 'src', 'core', 'music.json'), 'w', encoding='utf-8', newline='\n') as f: f.write(json.dumps({'length': round(N / SR, 5), 'bar': round(4 * BEAT, 5), 'chords': [[i for i, n in enumerate(FIVE) if n in CHORDS[c][2]] for c in SONG]}, separators=(',', ':')) + '\n')
print('together: peak %.2f, %.3f s' % (np.abs(total).max(), N / SR))
if len(sys.argv) > 1: write_wav(sys.argv[1], total * min(1, .95 / np.abs(total).max()))
