"""The things on the desk, and three instruments: takes of real recordings, rendered by earshot (MIT, .agents/skills/earshot).
Run it once with the Python that has earshot: DESK=<folder> .local-render-deps/earshot/Scripts/python tools/sound/desk.py
Every take is kept as <name>-<take>.npy, 44.1 kHz, [left, right]. Takes with a click, a cut tail or clipping are left out."""
import os, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('DESK') or os.path.join(HERE, 'desk'); SR = 44100
THINGS = {}
for many, names in {
    6: 'tap/fingertip hover/fingertip tap/table tap/finger knock/soft keyboard/mechanical tick/key toggle/key_down toggle/key_up paper/page page/turn paper/card slide/paper flick/paper tick/wood pencil/write pop/mouth',
    4: 'next/page back/turn back/leaf book/open book/place thump/book thump/soft scissors/cut scissors/snip pen/ballpoint pen/cap dial/click stopwatch/tick knock/table knock/hollow swish/fast swish/soft whoosh/airy whoosh/soft cloth/rustle cloth/flag water/drop bubblewrap/pop cork/bottle ball/bounce',
    3: 'drawer/wood open/drawer close/drawer book/shut stamp/press stapler/desk envelope/tear camera/shutter clapperboard/clap marker/whiteboard spray_can/spray tape/roll paper/ball paper/rip clip/snap cup/set plate/ceramic spoon/stir drink/pour toggle/rocker_on toggle/rocker_off switch/lamp switch/panel click/mouse click/trackpad ratchet/wrench step/leaves whoosh/sweep whoosh/cloth whoosh/stick glass/tap coin/flip coin/cup receive/cork toy/squeak bag/drop land/wood logo/door logo/bag title/bag title/door drum/roll rise/breath swell/cymbal record/scratch dice/throw wings/flap curtain/draw keyboard/space keyboard/laptop key/table gasp/breath plate/set'
        # what the covers of the projects show (sounds.py, "the covers")
        ' can/open pot_lid/set metal/drop step/twigs washing_machine/spin splash/small bubble/rise pop/bubble water/plop chirp/robin chain/rattle gate/metal cards/shuffle fire/whoosh crowd/cheer applause/audience bongo/high bongo/low conga/open conga/muted tock/glass rain/leaves'
}.items():
    for name in names.split(): THINGS[name] = many
def thing(job):
    name, seed = job; at = os.path.join(OUT, f'{name.replace("/", "-")}-{seed}.npy')
    if os.path.exists(at): return None
    from earshot.make import make
    import soundfile
    with tempfile.TemporaryDirectory() as folder:
        wav = os.path.join(folder, 'x.wav'); clean = False
        for again in range(4):
            made = make(sound=name, out=wav, seed=seed + 10 * again, sr=SR); clean = 'clean' in str(made.get('summary', made)); x, sr = soundfile.read(wav, always_2d=True)
            if clean: break
    assert sr == SR; np.save(at, np.repeat(x, 2, 1).T[:2].astype('f4') if x.shape[1] == 1 else x.T.astype('f4')); return None if clean else f'{name} {seed}: {str(made.get("summary"))[:140]}'
def tone(job):
    kind, m, dynamic, take = job; at = os.path.join(OUT, f'{kind}-{m}-{dynamic}-{take}.npy')
    if os.path.exists(at): return None
    from earshot.synth import played
    import soxr
    x = played.note({'piano': 'upright_piano'}.get(kind, kind), m, energy={'pp': -.8, 'soft': -.7, 'mf': .1, 'med': .6}[dynamic], seed=take); x = np.asarray(x); x = x if x.ndim == 2 else np.stack([x, x], 1)
    y = soxr.resample(x, 48000, SR); np.save(at, (y / np.abs(y).max()).T.astype('f4')); return None
TONES = [('piano', m, d, t) for m in range(60, 87) for d in ('pp', 'mf') for t in (0, 1)] + [('harp', m, 'mf', t) for m in range(45, 90) for t in (0, 1)] + [('marimba', m, d, t) for m in range(48, 87) for d in ('soft', 'med') for t in (0, 1)]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); which = sys.argv[1:] or ['things', 'tones']
    with ProcessPoolExecutor(6) as pool:
        if 'things' in which:
            for word in pool.map(thing, [(n, s) for n, many in THINGS.items() for s in range(many)], chunksize=3):
                if word: print('not clean', word, flush=True)
        if 'tones' in which: list(pool.map(tone, TONES, chunksize=20))
    print(len(os.listdir(OUT)), 'takes')
