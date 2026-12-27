"""Brings the recordings that music.py and sounds.py play (recordings.txt) into tools/sound/samples, straight from their public sources.
His voice, all CC0: "Falling screams goofy" by kcassady (freesound.org/s/533765), "Falling From Sky-High" by unfa (freesound.org/s/188085),
and three grunts of "Male grunt/yelling sounds" by HaelDB (opengameart.org/content/male-gruntyelling-sounds)."""
import io, os, time, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('SAMPLES') or os.path.join(HERE, 'samples')
def get(line):
    repo, path = line.split('|'); out = os.path.join(OUT, repo.split('/')[1], path.replace("'", ''))
    if os.path.exists(out): return True
    os.makedirs(os.path.dirname(out), exist_ok=True)
    for again in range(3):
        try: data = urllib.request.urlopen(f'https://raw.githubusercontent.com/{repo}/master/{urllib.parse.quote(path)}', timeout=40).read()
        except OSError: time.sleep(1); continue
        with open(out, 'wb') as f: f.write(data)
        return True
    print('missing', path); return False
def voice(name, url, inside=None):
    out = os.path.join(OUT, name)
    if os.path.exists(out): return
    os.makedirs(os.path.dirname(out), exist_ok=True); data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
    with open(out, 'wb') as f: f.write(zipfile.ZipFile(io.BytesIO(data)).read(inside) if inside else data)
voice('freesound/533765.mp3', 'https://cdn.freesound.org/previews/533/533765_4225128-hq.mp3'); voice('freesound/188085.mp3', 'https://cdn.freesound.org/previews/188/188085_1038806-hq.mp3')
for i in (3, 4, 5): voice(f'opengameart/3grunt{i}.wav', 'https://opengameart.org/sites/default/files/yelling%20sounds.zip', f'yelling sounds/3grunt{i}.wav')
with open(os.path.join(HERE, 'recordings.txt'), encoding='utf-8') as f: lines = f.read().split('\n')
with ThreadPoolExecutor(12) as pool: print(sum(pool.map(get, filter(None, lines))), 'recordings')
