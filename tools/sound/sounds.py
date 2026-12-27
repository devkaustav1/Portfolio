"""Every small sound of the site: the things on a designer's desk, and four instruments. python tools/sound/sounds.py   (desk.py first, once)
They all go one after another into public/assets/audio/sounds.webm and .mp3; src/core/sounds.json says where each one starts.
A click at the very beginning tells the page how much silence its decoder has put in front.
A name with several versions (three taps, five keys) never plays the same one twice in a row."""
import json, os, subprocess
from band import *
rng = np.random.default_rng(4)
V, P, W, M, D = 'VSCO-2-CE/', 'VSCO-2-CE/Percussion/', 'VSCO-2-CE/VSCO 1 Percussion/varWood/', 'VSCO-2-CE/VSCO 1 Percussion/varMetal/', 'virtuosity_drums/Samples/'
SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88, 91]  # the five notes that fit every bar of the music
marimba = Instrument(P + 'Marimba', r'Marimba_hit_Outrigger_(?P<note>[A-G])(?P<oct>\d)_loud_01\.wav', 1); glock = Instrument(P + 'Glock', r'glock_medium_(?P<note>[A-G])(?P<oct>\d)\.wav', 1)
violins = Instrument(V + 'Strings/Violin Section/Pizz', r'VlnEns_Pizz_(?P<note>[A-G]#?)(?P<oct>\d)_v2_rr1\.wav', 1); violas = Instrument(V + 'Strings/Viola Section/pizz', r'ViolaEns_pizz_(?P<note>[A-G]#?)(?P<oct>\d)_v2_rr1\.wav', 1)
bass = Instrument('karoryfer.meatbass/Samples/pizz', r'(?P<note>[a-g]b?)(?P<oct>\d)_vl2_rr1\.wav')

# --- tools ----------------------------------------------------------------------
n_ = lambda s: int(s * SR)
def rec(path, seconds, rate=1., release=.04, low=0, high=0, skip=0.):
    x = fade(pitch(load(path + ('' if path.endswith('.flac') else '.wav'))[:, n_(skip):], rate), seconds, release).mean(0); x = filt(x[None], low, high)[0] if low or high else x; return x / (np.abs(x).max() + 1e-9)
def play(instrument, note, seconds, release=.15): x = fade(instrument.play(note, 0), seconds, release).mean(0); return x / np.abs(x).max()
def modes(parts, seconds):
    """Something hard that is struck: (pitch, level, how long it rings)."""
    t = np.arange(n_(seconds)) / SR; return sum(v * np.sin(2 * np.pi * f * t + i) * np.exp(-t / d) for i, (f, v, d) in enumerate(parts)) * np.minimum(1, t / .0006) * np.minimum(1, (seconds - t) / .005)
def mix(*parts):
    """(when, level, sound) ..."""
    n = max(n_(at) + len(x) for at, v, x in parts); out = np.zeros(n)
    for at, v, x in parts: out[n_(at):n_(at) + len(x)] += x * v
    return out
def small_room(x, amount=.12, seconds=.18, high=5200):
    n = n_(seconds * 2); t = np.arange(n) / SR; ir = filt((rng.normal(0, 1, n) * np.exp(-t / seconds * 5) * np.clip((t - .004) / .006, 0, 1))[None], 300, high)[0]; ir /= np.sqrt((ir ** 2).sum()); m = len(x) + n; k = 1 << int(np.ceil(np.log2(m)))
    return np.pad(x, (0, n)) + amount * np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(ir, k), k)[:m]

S = {}
def add(name, level, *versions): S[name] = [(level, v) for v in versions]
# Level 0 is a pressed button; the music sits a little under it. One desk: skin, wood, paper, pencil, cloth; and four instruments.
from functools import lru_cache
@lru_cache(None)
def raw(name, take): x = desk(name, take); return x[int(np.argmax(np.abs(x) > .03)):]
def d(name, take=0, seconds=None, rate=1., release=.04, low=0, high=0, skip=0., attack=0.):
    """A thing on the desk: which take, how much of it, how fast, and which part of its colour."""
    x = raw(name, take)[n_(skip):]; x = pitch(np.stack([x, x]), rate)[0] if abs(rate - 1) > 1e-4 else x
    if seconds: x = fade(x[None], seconds, release)[0]
    x = filt(x[None], low, high)[0] if low or high else x.copy()
    if attack: r = min(len(x), n_(attack)); x[:r] *= np.linspace(0, 1, r) ** 1.5
    return x / (np.abs(x).max() + 1e-9)
def body(f=150, ring=.022): return modes([(f, 1, ring), (f * 1.9, .25, ring * .5)], ring * 6)   # the weight under a finger
def rise(x): return x[::-1].copy()
def at_once(x):
    """Cuts away what comes before the hit: a key answers in the same moment as the finger."""
    x = x[max(0, int(np.argmax(np.abs(x) > .3 * np.abs(x).max())) - n_(.005)):].copy(); x[:n_(.003)] *= np.linspace(0, 1, n_(.003)); return x

# --- notes: the same scale on three instruments. The page picks the ones that fit the chord of the music (effects.ts)
add('bar', -3, *[fade(note('marimba', m, 'med' if m < 80 else 'soft', i % 2) if m <= 86 else marimba.play(m, 0), .75, .35).mean(0) for i, m in enumerate(SCALE)])   # projects, skills: rosewood
add('string', -3, *[fade(note('harp', m, 'mf', i % 2) if m <= 88 else pitch(note('harp', 88, 'mf', 0), 2 ** ((m - 88) / 12)), .6, .3).mean(0) for i, m in enumerate(SCALE)])   # letters: a harp
add('bell', -7, *[play(glock, m + 12, .9, .5) for m in SCALE])                                                                                                # something is done: metal, far away
add('low', -2, *[play(bass, m, .55) for m in (33, 36, 38, 40, 43, 45)])                                                                                   # big moves: upright bass

# --- the everyday controls: one clean drop of sound each, a twenty-fifth of a second, on the notes of the music. They are played in their order, so a hand that passes over a row of buttons plays a little phrase
def bead(m, ring=.0075, seconds=.05, glass=.1, soft=.0035, bend=.035):
    t = np.arange(n_(seconds)) / SR; f = 440 * 2 ** ((m - 69) / 12) * (1 + bend * np.exp(-t / .004)); a = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(a) * np.exp(-t / ring) + glass * np.sin(2.76 * a) * np.exp(-t / ring * 2.4)) * np.sin(np.pi / 2 * np.minimum(1, t / soft)) ** 2 * np.minimum(1, (seconds - t) / .006)
def snap(low, high): return mix((0, .55, bead(low, .0045, .03, .08, .003)), (.012, 1, bead(high, .006, .05, .08, .0035)))
add('press', -5, *[snap(low, high) for low, high in [(88, 95), (86, 93)]])     # two drops, one after the other: down it goes. No click in it
add('release', -13, *[bead(m, .0045, .03, .3, .0008) for m in (100, 98)])                         # and back up
add('brush', -13, *[bead(m, .0055, .04, .04, .007) for m in (88, 91, 93)])                            # over a text link: smaller and higher
add('touch', -9, *[bead(m, .006, .05, .04, .010) for m in (81, 84, 88)])                                               # over a solid button
add('flap', -11, *[d('flick/paper', i, .09, 1.15, .04, 700, 9000) for i in range(4)])
add('row', -10, *[mix((0, .8, d('slide/paper', i, .07, 1.3, .04, 600)), (.01, .5, d('hover/fingertip', i, .05, 1.2))) for i in range(4)])
add('go', -5, *[mix((0, .8, d('tap/table', i, .06)), (.015, .8, d('paper/card', i, .24, 1.05, .08, 250, 9000))) for i in range(3)])      # to another place on the page: a card is dealt
add('away', -4, mix((0, .7, d('tap/table', 1, .06)), (.02, .55, d('swish/fast', 0, .34, .9, .12, 200, 8000)), (.1, .4, d('paper/card', 2, .25, 1.15, .1, 400))))      # leaves the site: thrown out of the frame
add('top', -5, mix((0, .7, d('tap/table', 2, .06)), (.02, .7, rise(d('whoosh/airy', 1, .5, .8, .1, 150, 6000))), *[(.08 + i * .05, .2 + .02 * i, play(marimba, m, .3)) for i, m in enumerate([69, 72, 76, 79, 81, 84])]))
add('dive', -2, mix((0, .7, d('tap/table', 3, .07, .85)), (.05, .9, d('whoosh/airy', 0, .55, .62, .2, 90, 5200)), (.1, .5, d('whoosh/cloth', 1, .45, .7, .2, 100, 4200)), (.12, .5, play(bass, 33, .5))))
add('stamp', 0, small_room(mix((0, 1, d('stamp/press', 0, .5, .92, .1)), (.0, .6, body(105, .035)))))
add('envelope', -5, mix((0, .9, d('envelope/tear', 0, .42, 1.25, .1, 250, 9000)), (.36, .7, d('slide/paper', 2, .28, 1, .1, 250)), (.6, .35, d('tap/finger', 1, .08))))

# --- menu, sound, loader
add('unfold', -4, mix((0, 1, d('page/turn', 1, .5, 1.05, .16, 180, 9000)), (.02, .35, d('cloth/rustle', 0, .3, .9, .1, 200, 6000)), (0, .5, body(120, .03))))   # a large sheet comes down
add('fold', -5, mix((0, .9, d('back/turn', 1, .4, 1.05, .1, 180, 8000)), (.3, .7, d('thump/book', 1, .14, .95))))
add('power', -3, mix((0, 1, d('toggle/rocker_on', 0, .16, .85)), (0, .6, body(120, .04)), (.04, .28, d('rise/breath', 0, .5, 1.6, .16, 120, 3000, .7))))
add('dark', -3, mix((0, 1, d('toggle/rocker_off', 0, .18, .8)), (0, .6, body(95, .05)), (.03, .35, d('whoosh/airy', 2, .4, .55, .2, 80, 1800))))
add('cover', -1, mix((0, .8, d('curtain/draw', 0, .62, 1.3, .2, 180, 5200, .25, .1)), (0, .8, d('whoosh/cloth', 0, .5, .62, .2, 80, 4200)), (.5, 1, d('logo/door', 0, .34, .92, .12, 0, 3200)), (.5, .5, body(58, .09))))   # a cloth falls over the page
add('reveal', -3, mix((0, 1, d('cloth/flag', 1, .6, .8, .3, 120, 5200)), (.03, .6, d('whoosh/airy', 3, .5, .7, .25, 100, 4800))))
add('count', -12, *[d('stopwatch/tick', i, .04, 1.1, .02, 300, 8000) for i in range(4)])

# --- the desk
add('cup', -5, *[d('cup/set', i, .3, 1 + .04 * i, .12, 200) for i in range(3)])
add('sip', -3, mix((0, .7, d('cup/set', 1, .16, 1.05)), (.12, .9, d('spoon/stir', 0, .55, 1.1, .16, 250))))
hats = [(0, 1, 1), (.18, .35, 2), (.36, .9, 3), (.54, .4, 1), (.72, 1, 2)]
add('leak', -8, filt(mix(*[(at, v, rec(D + f'mid/hh/mid_hh_closed_vl3_rr{r}.flac', .07, 1.1)) for at, v, r in hats], (.36, .7, rec(D + 'mid/snare/mid_snare_crossstick_vl8.flac', .1)), (0, .5, play(marimba, 76, .2)), (.18, .5, play(marimba, 79, .2)), (.54, .5, play(marimba, 81, .25)))[None], 900, 4200)[0])
add('wheel', -9, *[mix(*[(i * .06, 1 - .18 * i, d('dial/click', (i + v) % 4, .05, 1.25, .02, 250)) for i in range(4)]) for v in range(2)])
add('double', -3, mix((0, 1, d('click/mouse', 0, .1)), (.135, .95, d('click/mouse', 1, .13))))
add('leaves', -7, *[d('step/leaves', i, .3, 1.25, .12, 500) for i in range(3)])
add('boing', -4, mix((0, .8, d('step/leaves', 1, .4, 1.1, .16, 350)), (0, .7, d('knock/hollow', 1, .16, .9)), (.03, .4, fade(note('harp', 57, 'mf', 0), .4, .2).mean(0))))
add('chirp', -8, *[d('keyboard/laptop', i, .16, 1, .05, 200) for i in range(3)])
add('fail', -4, mix((0, .9, d('knock/table', 0, .13, .9)), (.15, 1, d('knock/table', 1, .16, .76)), (0, .4, body(110, .05)), (.15, .4, body(92, .06))))
add('fixed', -4, mix((0, .9, d('camera/shutter', 0, .3)), *[(.16 + i * .08, .34, play(marimba, m, .4)) for i, m in enumerate([72, 76, 81])]))
add('key', -3, *[at_once(d('keyboard/mechanical', i, .24, .94 + .02 * i, .05))[:n_(.17)] for i in range(6)])
add('drop', -5, *[mix((0, 1, d('water/drop', i, .22, .9 + .06 * i, .1)), (0, .3, d('tap/finger', i, .05))) for i in range(4)])   # the liquid button
add('splash', -3, mix((0, 1, d('water/drop', 1, .28, .62)), (.09, .6, d('water/drop', 2, .25, .95)), (.17, .4, d('water/drop', 3, .25, 1.25)), (0, .5, d('receive/cork', 0, .2, .7)), (.2, .32, play(marimba, 76, .5)), (.29, .32, play(marimba, 81, .6))))

# --- skills: each card does what it stands for
add('lit', -9, *[mix((0, 1, d('tick/key', i, .06, .95)), (0, .4, d('tap/finger', i, .05))) for i in range(4)])                       # a letter goes on
add('room', -6, *[mix((0, .8, d('whoosh/sweep', i, .5, .62, .2, 100, 5200)), (.05, .3, d('rise/breath', i, .6, 1.4, .2, 150, 4200, .5)), (.45, .45, play(bass, m, .6))) for i, m in ((0, 45), (1, 48))])
add('figma', -5, mix((0, .6, d('slide/paper', 0, .1, 1.3)), (.09, 1, d('toggle/key_down', 1, .09, .95)), (.18, .9, d('toggle/key_down', 2, .09, 1.2))))        # two edges snap together
add('photoshop', -6, mix((0, 1, d('whoosh/sweep', 1, .22, 1.35, .08, 500, 9000)), (.2, .9, d('whoosh/sweep', 2, .28, 1.15, .1, 400, 8000))))   # two strokes of a brush
add('aftereffects', -5, mix((0, 1, d('title/door', 0, .44, 1.1, .12))))                                                                             # a whip pan, and it lands
add('pinterest', -5, mix((0, .5, d('paper/card', 1, .1, 1.3)), (.06, 1, d('stapler/desk', 0, .2))))                                                     # it goes on the board
add('logo', -5, mix((0, .9, d('stamp/press', 1, .4)), (.16, .3, play(glock, 93, .8, .4))))                                                              # it leaves its mark
add('motion', -6, mix(*[(.26 * (1 - (1 - i / 7) ** 1.6), .5 + .07 * i, d('paper/card', i % 6, .05, 1.3 + .05 * i, .03, 500)) for i in range(8)]))              # the edge of a flip-book
add('animation', -2, small_room(d('clapperboard/clap', 0, .3, 1, .1), .2))                                                                            # and... action
add('web', -5, mix((0, .9, d('click/mouse', 1, .12)), (.07, .8, d('paper/page', 2, .32, 1.2, .12, 250))))                                                  # click, and a page opens
add('app', -6, mix((0, 1, d('glass/tap', 0, .14)), (.13, .9, d('glass/tap', 1, .2, 1.18)), (.22, .25, play(glock, 91, .6, .3))))                            # a thumb on glass
add('documentation', -7, d('pencil/write', 0, .62, 1.05, .1, 250), d('pencil/write', 1, .62, 1.05, .1, 250))                                              # pencil
add('turnover', -9, *[d('paper/card', i, .13, 1.1, .05, 300) for i in range(4)])

# --- work
def pebble(m, ring=.034, seconds=.19):
    """One round drop: the pitch falls onto its note, nothing knocks, nothing rustles."""
    t = np.arange(n_(seconds)) / SR; f = 440 * 2 ** ((m - 69) / 12) * (1 + .16 * np.exp(-t / .011)); a = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(a) * np.exp(-t / ring) + .1 * np.sin(2 * a) * np.exp(-t / ring * 2)) * np.sin(np.pi / 2 * np.minimum(1, t / .005)) ** 2 * np.minimum(1, (seconds - t) / .03)
add('step', -14, *[pebble(m) for m in (69, 72, 74, 76, 79, 81, 84)])                                                                          # the next project: one soft drop each, a little higher down the list
add('latch', -2, small_room(mix((0, .8, d('open/drawer', 0, .5, .95, .14, 0, 6500)), (0, .6, body(82, .06)), (.1, .5, d('page/turn', 2, .5, 1, .2, 200, 8000))), .1))      # the drawer with the project opens
add('unlatch', -3, small_room(mix((0, .6, d('back/turn', 0, .4, 1.05, .14, 200, 8000)), (.16, 1, d('close/drawer', 0, .48, .97, .1, 0, 6500)), (.5, .45, body(88, .05))), .1))
add('next', -4, mix((0, 1, d('page/turn', 0, .62, .95, .16, 160, 9000)), (.42, .7, d('thump/book', 0, .16, .9)), (.42, .4, body(96, .04))))        # a big page is turned
def breath(seconds=.85):
    """Air without a hiss: it swells slowly, and is dark all through."""
    t = np.arange(n_(seconds)) / SR; x = filt(rng.normal(0, 1, len(t))[None], 70, 230)[0]; x = filt(x[None], 70, 260)[0]; return x / np.abs(x).max() * np.sin(np.pi * (t / seconds) ** .62) ** 2
add('leaf', -14, *[bead(m, .0058, .05, .03, .011) for m in (76, 79, 81, 84)])      # the next picture of a project has arrived in the middle: one drop, rounder than those of the buttons
add('hush', -17, breath())                                                        # and under it, if the pages fly: they push the air aside
add('sheet', -10, *[d('slide/paper', i, .26, .9 + .05 * i, .12, 220, 8000) for i in range(5)])                                                       # a page of the project unrolls
add('shutter', -4, d('camera/shutter', 1, .34))
add('shut', -6, mix((0, .7, d('slide/paper', 3, .16, 1.1)), (.13, 1, d('thump/soft', 1, .09))))
add('play', -5, mix((0, 1, d('switch/lamp', 0, .2)), (0, .4, body(120, .03)), *[(.12 + .14 * (1 - (1 - i / 5) ** 1.5), .3, d('dial/click', i % 4, .04, 1.3, .02)) for i in range(6)]))   # the projector starts
add('pause', -5, mix((0, 1, d('switch/lamp', 1, .2, .9)), (0, .4, body(105, .03))))

# --- the ruler at the side
add('tooth', -15, *[d('stopwatch/tick', i, .03, 1.25, .015, 400, 9000) for i in range(4)])
add('stop', -9, *[mix((0, 1, d('dial/click', i, .08, .9)), (0, .4, body(140, .014))) for i in range(3)])

# --- what I can offer
add('grab', -7, *[mix((0, 1, d('click/trackpad', i, .1)), (.01, .3, d('hover/fingertip', i, .05))) for i in range(3)])
add('snap', -1, small_room(mix((0, .5, d('swish/soft', 0, .16, 1.3, .06, 300, 7000)), (.09, 1, d('logo/bag', 0, .3, 1.05, .1, 0, 5200, .06)), (.1, .6, d('toggle/key_down', 0, .09, .75)), (.1, .5, body(72, .06)))))
add('roll', -10, *[mix(*[(i * .035, .5 + .1 * i, d('dial/click', (i + v) % 4, .04, 1.15, .02)) for i in range(5)]) for v in range(2)])          # the counter goes round
add('mine', -7, *[d('receive/cork', i, .16, 1.15, .06, 0, 7000) for i in range(3)])
add('theirs', -7, *[d('receive/cork', i, .18, .85, .07, 0, 6000) for i in range(3)])
add('block', -8, *[mix((0, 1, d('knock/hollow', i % 4, .14, .95 + .07 * i, .06)), (0, .3, d('tap/table', i, .05))) for i in range(6)])               # every step of a demonstration

# --- hands: taking, throwing, bumping
add('pick', -8, *[mix((0, 1, d('paper/card', i, .08, 1.35, .04, 350)), (0, .4, d('hover/fingertip', i, .05))) for i in range(4)])
add('place', -7, *[mix((0, 1, d('book/place', i, .16, 1.15, .06)), (0, .3, d('tap/table', i, .05))) for i in range(4)])
add('throw', -6, *[d('swish/soft', i, .34, 1 + .1 * i, .14, 180, 7000) for i in range(4)])
add('ping', -15, *[mix((0, 1, modes([(1180 + 130 * i, 1, .012), (2650 + 210 * i, .5, .007), (4900, .16, .003)], .07)), (0, .5, d('ball/bounce', i % 3, .05, 2.4, .03, 500, 6000))) for i in range(4)])      # About: a table tennis ball
add('football', -11, *[mix((0, 1, d('ball/bounce', i, .2, .95 - .05 * i, .08, 0, 3800)), (0, .5, body(104 + 6 * i, .03))) for i in range(3)])
add('metal', -17, *[mix((0, 1, modes([(620 * k, 1, .05), (1490 * k, .6, .035), (2870 * k, .25, .018)], .24)), (0, .8, d('knock/soft', i, .08, 1.1, .05, 0, 3500))) for i, k in enumerate((1, 1.12, .9))])
add('foam', -11, *[mix((0, 1, d('knock/soft', i, .13, .9 + .05 * i, .07, 0, 2400)), (0, .4, body(128 + 8 * i, .02))) for i in range(4)])                    # a sticker made of foam
add('knock', -5, *[d('knock/hollow', i, .16, .82 + .06 * i, .07) for i in range(4)])
add('bonk', -2, small_room(mix((0, 1, d('knock/hollow', 2, .2, .72)), (0, .6, d('ball/bounce', 0, .25, .9)), (0, .5, body(98, .05)))))
add('sticker', -9, *[mix((0, .6, d('tape/roll', i, .05, 1.2, .02, 600, 9000, .3)), (.045, 1, d('tap/table', i, .07, 1.05))) for i in range(3)])
add('confetti', -3, mix((0, 1, d('cork/bottle', 0, .3, .95, .12)), (.05, .5, d('paper/ball', 0, .5, 1.3, .25, 700)), *[(.12 + i * .055, .22 - .02 * i, play(glock, int(m), .5, .3)) for i, m in enumerate((88, 91, 93, 96, 100))]))
add('scatter', -4, mix((0, .8, d('swish/soft', 1, .4, .8, .16, 150, 6000)), *[(.04 + .4 * (i / 7) ** 1.2, rng.uniform(.4, .9), d('knock/hollow' if i % 2 else 'book/place', i % 4, .14, rng.uniform(.9, 1.4))) for i in range(8)]))

# --- him
def says(tune, seconds=.075):
    """He mumbles: a buzz through a mouth that opens and closes."""
    out = []
    for i, f in enumerate(tune):
        t = np.arange(n_(seconds)) / SR; a = 2 * np.pi * np.cumsum(f * (1 + .06 * np.sin(np.pi * t / seconds))) / SR; buzz = sum(np.sin(a * k) / k ** .8 for k in range(1, 18)); o = [500, 720, 420, 640][i % 4]
        x = filt(np.pad(buzz * np.sin(np.pi * t / seconds) ** .6, (0, 400))[None], 120, 3400, [(o, .35, 16), (o * 2.3, .25, 12), (260, .8, -4)])[0]; out.append((i * (seconds + .022), 1, x / np.abs(x).max()))
    return mix(*out)
add('says', -10, says([150, 178, 160]), says([165, 150, 190, 170]), says([140, 170]), says([178, 150, 158, 200]))
add('ouch', -6, mix((0, .7, d('knock/hollow', 3, .1, .8)), (.05, .8, d('gasp/breath', 0, .3, 1.05, .1, 200, 7000))))
add('wave', -7, mix(*[(i * .15, .8 - .1 * i, d('cloth/rustle', i, .16, 1.2, .07, 250, 8000)) for i in range(3)], (.05, .25, play(marimba, 76, .4)), (.2, .25, play(marimba, 81, .5))))
add('toss', -6, mix((0, .8, d('swish/soft', 2, .3, 1, .14, 200, 7000)), (.5, .3, d('swish/soft', 3, .3, 1.2, .14, 300, 7000)), (.88, 1, d('book/place', 1, .2, 1.1)), (.88, .5, d('tap/table', 2, .06))))   # up, and caught again
add('flip', -5, mix(*[(.04 + i * .17, .8 - .1 * i, d('whoosh/cloth', i, .3, 1.15, .12, 120, 6000)) for i in range(3)], (.56, 1, d('land/wood', 0, .34, 1, .12))))
add('past', -9, *[d('whoosh/airy', i, .6, .6 + .1 * i, .3, 90, 5200, 0, .14) for i in range(4)])                            # something flies by in the fall

# --- the fall behind the landing, moment by moment (core/fallSound.ts says at which frame)
add('flutter', -17, *[d('cloth/flag', i, .3, 1.1 + .06 * i, .12, 160, 6500, 0, .03) for i in range(4)])                       # his shirt in the wind
add('rip', -7, mix((0, 1, d('paper/rip', 0, .5, .8, .16, 200, 8000)), (.05, .5, d('whoosh/sweep', 0, .6, .8, .3, 90, 4500, 0, .1))))   # the dark is torn away, and there is the city
add('slam', -5, small_room(mix((0, .35, d('swish/fast', 0, .12, 1, .04, 200, 6000)), (.1, 1, d('stamp/press', 0, .24, .85, .1)), (.1, .7, body(92, .05)), (.12, .3, d('knock/hollow', 1, .14, .8, .07)))))   # OUT OF OFFICE
add('fold up', -9, mix(*[(.09 * i, .5 + .12 * i, d('knock/soft', i, .16, .8 - .05 * i, .08, 0, 4000)) for i in range(4)], (0, .8, d('whoosh/sweep', 1, .7, .62, .35, 60, 3000, 0, .16))))   # the towers close in
add('drip', -9, mix((0, 1, d('water/drop', 0, .26, .72, .12))))                                                             # one red drop
add('splat', -4, small_room(mix((0, .8, d('water/drop', 1, .28, .5)), (.02, .8, d('pop/mouth', 0, .12, .6)), (0, .8, body(70, .07)), (.03, .5, d('spray_can/spray', 0, .45, .9, .3, 400, 7000)), *[(.07 + i * .06, .2 - .015 * i, play(marimba, int(m), .7, .4)) for i, m in enumerate((72, 76, 79, 84, 88))])))   # and all the colours come out
def hum(seconds=1.1):
    t = np.arange(n_(seconds)) / SR; f = 392 * (1 + .035 * np.sin(2 * np.pi * 5.2 * t)) * 2 ** (.35 * np.sin(np.pi * t / seconds)); a = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(a) + .18 * np.sin(2 * a)) * np.sin(np.pi * t / seconds) ** 1.6
add('ufo', -18, hum())                                                                                                       # a visitor with an office chair
add('slip', -9, mix((0, .8, d('slide/paper', 0, .3, .85, .12, 200, 7500)), (.12, .6, d('whoosh/cloth', 0, .34, .95, .16, 120, 5000))))   # the folder gets away from him
add('folder', -5, small_room(mix((0, 1, d('book/open', 0, .4, .9, .12, 0, 7500)), (.16, .6, d('page/turn', 1, .4, 1, .16, 200, 8000)))))   # it opens
add('page', -7, mix((0, 1, d('whoosh/soft', 0, .6, .75, .3, 90, 5000, 0, .1)), (.18, .5, d('next/page', 0, .4, .9, .2, 180, 7000))))        # the sheet fills the screen
add('gulp', -4, mix((0, .7, d('gasp/breath', 1, .18, 1.1, .08, 200)), (.17, 1, d('receive/cork', 1, .2, .7)), (.3, .6, d('water/drop', 1, .25, .7))))

# --- his voice, and what he does in the loaders: recordings of people who had fun with it (fetch.py says whose)
def said(path, start, end, rate=1., low=130, high=9000):
    """A piece of a recording, from second `start` to `end`."""
    raw = subprocess.run([FFMPEG, '-v', 'error', '-ss', str(start), '-t', str(end - start), '-i', os.path.join(SAMPLES, path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, 'f4').astype(float); x = pitch(np.stack([x, x]), rate)[0] if abs(rate - 1) > 1e-4 else x; x = filt(x[None], low, high)[0]; r = n_(.006); x[:r] *= np.linspace(0, 1, r); x[-r:] *= np.linspace(1, 0, r); return x / np.abs(x).max()
LONG = 'freesound/188085.mp3'
grunt = [at_once(said(f'opengameart/3grunt{i}.wav', 0, .5, .86)) for i in (3, 4, 5)]
bend = lambda f0, f1, seconds, ring: (lambda t: np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .05)) / SR) * np.exp(-t / ring) * np.minimum(1, (seconds - t) / .01))(np.arange(n_(seconds)) / SR)
# He only screams once, off the loader's number. In the accidents of the other loaders it is his clothes and the air that are heard.
def flaps(many, step, first=1., last=.3): return [(i * step, first + (last - first) * i / max(1, many - 1), d('cloth/flag', i % 4, .16, 1.15 + .05 * i, .07, 180, 6500)) for i in range(many)]
add('tumble', -7, *[mix((0, 1, d('whoosh/airy', i, .7, .7 + .08 * i, .4, 90, 5200, 0, .06)), *flaps(5, .11, .6, .15)) for i in range(3)])     # thrown off something: it gets smaller with the distance
add('plunge', -8, *[mix((0, 1, d('whoosh/soft', i, .34, 1.05, .08, 120, 5500, 0, .12)), *flaps(2, .12, .5, .5)) for i in range(2)])             # down he comes
add('twirl', -9, mix(*[(.17 * i * (1 - .05 * i), .55 + .1 * i, d('whoosh/cloth', i % 3, .24, 1 + .08 * i, .1, 140, 6000)) for i in range(5)]))   # round and round
add('flung', -6, mix((0, 1, d('swish/fast', 1, .4, .85, .2, 150, 6500)), (.06, .8, d('whoosh/stick', 0, .5, .75, .3, 120, 5000)), *flaps(4, .12, .5, .12)))
add('thud', -6, mix((0, 1, d('ball/bounce', 1, .2, .7)), (0, .7, body(96, .045))))                          # and there is the ground
add('lands', -5, *[mix((0, 1, d('tap/table', i, .09, .8)), (0, .8, body(105, .035)), (.02, .55, g)) for i, g in enumerate(grunt)])    # on both feet
add('taps', -15, *[d('tap/finger', i, .06, .85) for i in range(4)])                                          # his foot, waiting
add('runs', -11, *[mix((0, 1, d('tap/table', i, .06, 1.15)), (0, .4, body(140, .014))) for i in range(6)])          # his feet on the record
add('bounce', -4, *[mix((0, .8, bend(150 + 40 * i, 320 + 60 * i, .3, .09)), (0, .6, d('ball/bounce', i, .16))) for i in range(3)])   # a dot gives way and throws him up again
add('pull', -7, mix((0, .8, d('toy/squeak', 0, .2, .55, .05, 200)), (.02, .5, d('tape/roll', 0, .2, .8, .05, 300))))    # longer
add('squash', -4, mix((0, .7, d('pop/mouth', 1, .12, .7)), (0, .8, body(88, .05))))            # and flat
add('splosh', -3, mix((0, 1, d('water/drop', 1, .28, .5)), (.05, .7, d('water/drop', 2, .25, .8)), (.13, .5, d('water/drop', 3, .25, 1.1)), (.24, .3, d('water/drop', 0, .2, 1.35)), (0, .7, d('receive/cork', 0, .2, .6)), (0, .6, body(80, .06))))   # into the ink

# --- the covers of the seven projects: each one sounds like what is drawn on it. The first of a pair is heard when the mouse comes onto the cover,
# the second while it turns, from its left side to its right (effects.ts: `over` and `turned`) -----------------------------------------------------
def tested(m, seconds, clear, soft=.02):
    """A tone of a hearing test. `clear` from 0 (through a wall) to 1 (right there)."""
    t = np.arange(n_(seconds)) / SR; f = 440 * 2 ** ((m - 69) / 12); x = sum(v * clear ** (k * .8) * np.sin(2 * np.pi * f * n * t + k) for k, (n, v) in enumerate([(1, 1), (2, .34), (3, .2), (5, .1)])) * (.45 + .55 * clear)
    return x * np.sin(np.pi / 2 * np.minimum(1, t / soft)) ** 2 * np.minimum(1, (seconds - t) / (seconds * .55)) ** 1.6
add('aloud', -9, small_room(mix((0, .55, tested(76, .16, .12)), (.2, .75, tested(76, .16, .5)), (.4, 1, tested(76, .34, 1)), (.4, .3, tested(83, .34, .8)))))      # three times the same tone, clearer every time
add('aloud turn', -14, *[tested(m, .13, i / 6, .008) for i, m in enumerate([69, 72, 74, 76, 79, 81, 84])])
add('smallacre', -9, mix((0, .8, d('can/open', 0, .09, 1.1, .05, 300, 9000, .05)), (.03, .55, d('pot_lid/set', 1, .3, 1.25, .22, 500, 8000)), (.1, .5, d('step/leaves', 0, .5, 1.1, .3, 700, 9000, 0, .05)), (0, .5, body(170, .02))))   # the lid comes off, and it is full of leaves
add('smallacre turn', -15, *[mix((0, 1, d('step/leaves', i % 3, .085, 1 + .05 * i, .06, 700, 9000, .06 * i, .008)), (.004, .28, d('pot_lid/set', i % 3, .05, 1.2 + .07 * i, .04, 900, 8000))) for i in range(6)])
boing = lambda f, seconds, ring: bend(f * .62, f, seconds, ring)
add('budge', -7, mix(*[(at_, v, mix((0, .9, boing(250 + 34 * i, .2, .06)), (0, .6, d('ball/bounce', i, .14, 1 + .06 * i)))) for i, (at_, v) in enumerate([(0, 1), (.21, .7), (.36, .48), (.46, .3), (.53, .18)])]))   # the ball comes to rest
add('budge turn', -13, *[mix((0, .8, boing(220 * 2 ** (k / 12), .1, .03)), (0, .5, d('tick/wood', i, .04, 1.1, .02, 400, 7000)), (0, .3, d('ball/bounce', i, .06, 1.2))) for i, k in enumerate([0, 3, 5, 7, 10, 12, 15])])   # and pushes the blocks aside
drum = d('washing_machine/spin', 0, .95, 1, .4, 60, 2200, 2, .1); drum *= .25 + .75 * np.sin(np.pi * np.arange(len(drum)) / SR / .475) ** 2
add('loads', -8, mix((0, .8, drum), (.19, .6, d('thump/soft', 0, .2, .9, .1)), (.66, .4, d('thump/soft', 1, .2, .9, .1)), (.05, .8, d('splash/small', 0, .4, .8, .2)), (.3, .55, d('splash/small', 1, .35, 1, .2)), (.5, .4, d('pop/bubble', 0, .12, 1.3)), (.62, .3, d('pop/bubble', 1, .12, 1.7)), (0, .5, body(78, .06))))   # the drum goes round once
add('loads turn', -14, *[mix((0, 1, d('pop/bubble', i, .1, .8 + .13 * i, .05)), (.012, .4, d('water/drop', i, .12, .8 + .1 * i, .06))) for i in range(7)])   # soap
add('unhold', -9, mix((0, .8, d('chirp/robin', 0, .75, .92, .25, 1500, 9000)), (.02, .32, d('chain/rattle', 2, .3, .8, .18, 400, 7500)), (0, .35, d('gate/metal', 0, .3, 1.5, .2, 250, 6000))))   # somebody has got out
add('unhold turn', -15, *[mix((0, 1, d('chain/rattle', i % 3, .085, .4 + .035 * i, .05, 300, 5200, .07 * (i + 1), .002)), (0, .35, d('tock/glass', i, .05, .5 + .06 * i, .03, 500, 5000))) for i in range(6)])
def air(seconds, low=1400, high=9000):
    """The brakes of a truck let go."""
    n = n_(seconds); x = np.fft.rfft(np.random.default_rng(8).standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(x * (1 / (1 + (low / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / high) ** 4)), n); t = np.arange(n) / SR; x = x / np.abs(x).max()
    return x * np.minimum(1, t / .012) * np.exp(-t / (seconds * .3)) * np.minimum(1, (seconds - t) / .05)
add('nao', -9, mix((0, .75, d('gate/metal', 1, .34, .62, .2, 60, 3800)), (.015, .9, body(64, .07)), (.03, .5, d('thump/soft', 0, .22, .8, .1)), (.16, .3, d('chain/rattle', 1, .2, .7, .1, 400, 6000)), (.3, .42, air(.62))))   # the box is down, the brakes let go
add('nao turn', -14, *[mix((0, 1, modes([(310 + 46 * i, 1, .02), (870 + 90 * i, .45, .012), (1730 + 130 * i, .2, .007)], .09)), (0, .4, d('gate/metal', i % 3, .05, 1.1 + .06 * i, .03, 300, 5000))) for i in range(7)])   # a stick along its ribs
def beeps(f, seconds): t = np.arange(n_(seconds)) / SR; return (np.sin(2 * np.pi * f * t) + .25 * np.sin(6 * np.pi * f * t) + .08 * np.sin(10 * np.pi * f * t)) * np.minimum(1, t / .003) * np.minimum(1, (seconds - t) / .012)
add('efficacy', -10, mix((0, .7, d('paper/card', 0, .16, 1.1, .08, 300, 9000)), (.13, .7, beeps(1760, .085)), (.15, .4, d('stamp/press', 1, .16, 1.2, .08)), (.26, .3, d('flick/paper', 1, .09, 1.1, .04, 500, 9000))))   # the pass goes under the scanner
add('efficacy turn', -14, *[mix((0, 1, d('flick/paper', i, .06, 1 + .05 * i, .03, 500, 9000)), (0, .5, d('paper/card', i, .06, 1.25, .04, 300, 8000)), (0, .3, body(210, .01))) for i in range(6)])
add('fests', -7, mix((0, .75, d('fire/whoosh', 1, .8, 1.15, .45, 90, 5500, 0, .05)), (.12, .5, d('crowd/cheer', 1, 1.25, 1, .8, 250, 6000, .5, .25)), (.02, .7, d('conga/open', 0, .25, 1, .1)), (.22, .6, d('bongo/low', 0, .2, 1, .1)), (.33, .7, d('bongo/high', 0, .22, 1, .1))))   # the torch is lit, and the ground is full
add('fests turn', -12, d('conga/open', 0, .2, .9, .12), d('conga/muted', 0, .14, 1, .08), d('conga/open', 1, .2, 1.05, .12), d('bongo/low', 0, .18, .95, .1), d('bongo/low', 1, .18, 1.1, .1), d('bongo/high', 0, .18, 1, .1), d('bongo/high', 1, .18, 1.18, .1))   # who moves the mouse plays the drums

# --- About, the three games: the pitch, the hard strokes, and what a tall tower brings down on him ----------
def swell(x, up, down): n, m = n_(up), n_(down); x = x.copy(); x[:n] *= np.linspace(0, 1, n) ** 1.6; x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def glide(f, to, seconds, wobble=0):
    t = np.arange(n_(seconds)) / SR; g = f * (to / f) ** (t / seconds) * (1 + wobble * np.sin(2 * np.pi * 6.5 * t)); a = 2 * np.pi * np.cumsum(g) / SR; return (np.sin(a) + .12 * np.sin(2 * a)) * np.minimum(1, t / .02) * np.minimum(1, (seconds - t) / .05)
def pea(seconds):
    t = np.arange(n_(seconds)) / SR; trill = .72 + .28 * np.sin(2 * np.pi * 38 * t); return (np.sin(2 * np.pi * 2310 * t) + .7 * np.sin(2 * np.pi * 2475 * t) + .15 * filt(rng.normal(0, 1, len(t))[None], 1800, 5200)[0]) * trill * np.minimum(1, t / .012) * np.minimum(1, (seconds - t) / .03)
add('turf', -12, *[mix((0, 1, d('ball/bounce', i, .16, .8 + .05 * i, .08, 0, 2600)), (0, .5, d('thump/soft', i, .1, 1.1, .05, 0, 1800)), (.004, .16, d('step/leaves', i % 3, .07, 1.3, .05, 900, 7000))) for i in range(4)])   # the ball on grass
add('net', -10, *[mix((0, 1, d('whoosh/cloth', i, .4, 1.05 + .06 * i, .25, 350, 7500, 0, .012)), (.02, .35, d('cloth/flag', i, .3, 1.2, .2, 600, 8000)), (0, .5, body(120, .03))) for i in range(3)])   # and in the net
add('clang', -9, *[mix((0, 1, modes([(388 * k, 1, .16), (1012 * k, .55, .12), (1930 * k, .3, .07), (3120 * k, .14, .03)], .6)), (0, .7, d('ball/bounce', i, .1, 1, .06, 0, 3600))) for i, k in enumerate((1, 1.09))])   # the post
add('whistle', -17, mix((0, 1, pea(.16)), (.22, 1, pea(.34))))
add('smash', -8, *[mix((0, 1, modes([(960 + 90 * i, 1, .016), (2180 + 160 * i, .5, .009)], .08)), (0, .7, d('snare/tight', i, .08, 1.2, .05, 300, 7000)), (.004, .5, d('swish/fast', i, .22, 1.2, .12, 300, 8000)), (0, .5, body(130, .025))) for i in range(2)])
add('brushed', -14, *[mix((0, 1, d('swish/soft', i, .16, 1.4, .08, 700, 9000)), (.006, .7, modes([(1080 + 120 * i, 1, .01), (2500 + 200 * i, .4, .006)], .06))) for i in range(3)])   # spin: the rubber only brushes it
add('comes down', -13, mix((0, 1, glide(1750, 480, .85, .012)), (0, .25, d('whoosh/airy', 1, .7, .8, .1, 200, 6000, 0, .2))))   # what everybody knows: look up
add('pot', -6, mix((0, 1, d('plate/ceramic', 0, .3, .85, .15)), (0, .8, d('knock/hollow', 2, .14, .9)), (.05, .45, d('plate/ceramic', 1, .3, 1.2, .2, 500)), (.13, .25, d('step/leaves', 0, .2, 1, .1, 500))))
add('hammer', -3, small_room(mix((0, 1, d('knock/hollow', 0, .22, .55, .1)), (0, .9, d('kick/punch', 0, .25, .9, .1)), (0, .8, body(74, .07)), (.004, .35, d('stamp/press', 0, .2, .7, .1)), (.05, .3, d('toy/squeak', 0, .3, .8, .15)))))
add('glove', -5, mix((0, .7, boing(170, .5, .16)), (.1, 1, d('snare/fat', 0, .12, .8, .07, 0, 4200)), (.1, .8, d('kick/punch', 1, .2, 1, .1)), (.1, .4, d('toy/squeak', 1, .22, 1.1, .1))))
add('container', -2, small_room(mix((0, 1, d('kick/punch', 0, .4, .62, .2)), (0, .9, modes([(97, 1, .3), (231, .7, .22), (407, .5, .15), (760, .3, .09), (1310, .15, .05)], .9)), (0, .6, d('metal/drop', 0, .5, .55, .25, 0, 4500)), (.05, .3, d('chain/rattle', 1, .5, .7, .3, 200, 6000)), (0, .7, body(58, .1))), .2, .3))
add('rocket', -6, mix((0, 1, swell(d('fire/whoosh', 0, 1.2, .8, .3, 60, 4200), .25, .5)), (.1, .8, swell(d('fire/whoosh', 2, 1.3, .7, .4, 60, 3800), .3, .6)), (.35, .4, swell(d('whoosh/airy', 0, .9, .9, .3, 200, 7000), .3, .4)), (.4, .12, glide(420, 1650, 1))))
add('fuse', -18, mix(*[(i * .09, .5 + .5 * ((i * 7) % 5) / 5, d('step/twigs', i % 3, .06, 1.5 + .1 * (i % 4), .03, 1500, 10000)) for i in range(9)]))
add('delivered', -2, small_room(mix((0, .4, d('whoosh/airy', 2, .2, .8, .05, 100, 4000)), (.14, 1, d('stamp/press', 1, .4, .66, .15)), (.14, .9, d('kick/punch', 0, .3, .72, .15)), (.14, .8, body(66, .09)))))
add('crane', -14, mix((0, 1, d('ratchet/wrench', 0, .4, .8, .1, 200, 6000)), (.32, .8, d('ratchet/wrench', 1, .4, .85, .1, 200, 6000)), (.1, .5, d('chain/rattle', 0, .5, .9, .2, 300, 6000))))
add('taped', -10, mix((0, 1, d('tape/roll', 0, .5, 1.15, .06, 250, 9000)), (.48, .7, d('paper/rip', 0, .1, 1.3, .04))))

# --- the second fall and the wind: they came with the scene (cues/), and stay as they are --------
def came(name, level):
    raw = subprocess.run([FFMPEG, '-v', 'error', '-i', os.path.join(HERE, 'cues', name + '.wav'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, 'f4').reshape(-1, 2).T.astype(float); m = x.mean(0); return m * np.sqrt((x ** 2).mean() / (m ** 2).mean()) * level   # one channel, as loud as the two
for name, file in {'shuts': 'folder-shut', 'error': 'office-error', 'ok': 'ok-click', 'stairs': 'stairs', 'duck': 'duck', 'shades': 'shades', 'warp': 'warp', 'chute': 'parachute', 'duck back': 'duck-return', 'touchdown': 'landing', 'duck bounce': 'duck-bounce', 'palm': 'face-palm', 'folds': 'fold', 'cards': 'contact'}.items(): add(name, None, came(file, .7))

# --- out ----------------------------------------------------------------------------
def loud(x):
    """How loud the loudest twentieth of a second is, to an ear."""
    y = filt(np.pad(x, (0, 4096))[None], 150, 0, [(3000, 1.4, 4)])[0] ** 2; w = n_(.05); c = np.cumsum(np.pad(y, (w, 0))); return 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12)
REFERENCE, GAP = -19, .06
track, where, at = [np.zeros(n_(.05)), np.array([.9, -.9, .6, -.6, .3, -.3]), np.zeros(n_(.1))], {}, n_(.05) + 6 + n_(.1)
for name, versions in S.items():
    where[name] = []
    for level, x in versions:
        if level is not None: x = x * db(REFERENCE + level - loud(x))
        top = np.abs(x).max(); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .25 * np.tanh((np.abs(x) - .7) / .25)), x)
        m = np.abs(x) > 4e-4; x = x[:len(x) - int(np.argmax(m[::-1]))]; r = min(len(x), n_(.008)); x = x.copy(); x[-r:] *= np.linspace(1, 0, r)
        where[name].append([round((at - n_(.05)) / SR, 4), round(len(x) / SR, 3)]); gap = np.zeros(n_(GAP)); track += [x, gap]; at += len(x) + len(gap)
        if top > 1.6: print('squeezed', name, round(top, 2))
# The wind goes round without an end. A tenth of a second more on both sides, so that no decoder can leave a gap in it.
x = came('wind', 1); m = n_(.1); track += [x[-m:], x, x[:m]]; where['wind'] = [[round((at + m - n_(.05)) / SR, 4), round(len(x) / SR, 4)]]; at += len(x) + 2 * m
root = os.path.join(HERE, '..', '..'); out = os.environ.get('OUT') or os.path.join(root, 'public', 'assets', 'audio'); size = export(os.path.join(out, 'sounds'), np.concatenate(track)[None], '48k', '128k')
with open(os.environ.get('TABLE') or os.path.join(root, 'src', 'core', 'sounds.json'), 'w', encoding='utf-8', newline='\n') as f: f.write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in where.items()) + '\n}\n')
# The scream off the loader's number (src/core/voice.ts): as loud at its end as at its beginning, so that the page decides how loud it is.
x = said(LONG, 1.28, 5.4); w = n_(.25); c = np.cumsum(np.pad(x ** 2, (w // 2 + 1, w - w // 2 - 1), 'edge')); e = np.sqrt(np.maximum(0, np.append(c, c[-1])[w:w + len(x)] - c[:len(x)]) / w); x = x / np.maximum(e, e.max() * .12); x *= db(REFERENCE + 3 - loud(x));
r = n_(.05); x[-r:] *= np.linspace(1, 0, r); print('voice %.1f s, %d KB' % (len(x) / SR, export(os.path.join(out, 'voice'), x[None], '40k', '80k')))
print(len(where), 'sounds,', sum(map(len, where.values())), 'versions, %.1f s, %d KB' % (at / SR, size))
