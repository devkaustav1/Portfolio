/* Sound as something to look at: a row of dots that grows into bars where somebody gets loud. The heights are those of the real song (photos/music.py measures it). */
import SONG from './song.json';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
/** How loud a band is at each sixteenth of the song, from 0 to 1. */
const BANDS = SONG.bands.map((row) => [...row].map((c) => parseInt(c, 36) / 35)), STEPS = BANDS[0].length, together = (from, to) => BANDS[0].map((_, i) => { let v = 0; for (let k = from; k < to; k++) v += BANDS[k][i]; return Math.min(1, v / (to - from) * 1.5); }), LOW = together(4, 14), TOP = together(18, 28);
const at = (list, u) => { const i = clamp(u) * (list.length - 1), j = Math.floor(i); return mix(list[j], list[Math.min(list.length - 1, j + 1)], i - j); };

/** A canvas that fills its box, in dots, and only as sharp as anybody can see. */
export function sheet(canvas) {
  const g = canvas.getContext('2d'), s = { g, W: 0, H: 0, K: 1 };
  s.size = () => { const W = canvas.clientWidth, H = canvas.clientHeight, K = Math.min(devicePixelRatio || 1, 2); if (W !== s.W || H !== s.H || K !== s.K) { s.W = W; s.H = H; s.K = K; canvas.width = Math.round(W * K); canvas.height = Math.round(H * K); } g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); };
  return s;
}
/** One bar with round ends, across the way the sound goes. */
const bar = (g, x, y, thick, long, nx, ny) => { const h = Math.max(0, long - thick) / 2; g.lineWidth = thick; g.beginPath(); g.moveTo(x - nx * h, y - ny * h); g.lineTo(x + nx * h + .01, y + ny * h); g.stroke(); };

/**
 * The first screen: quiet sound runs into the microphones and leaves the soft tip loud. `ways` tells where: both ends of the way in and of the way out.
 */
export function throughTheDevice(canvas, ways, colours) {
  const s = sheet(canvas), near = { x: -999, y: -999, k: 0, on: 0 }; let run = 0, push = 0;
  const speech = (n) => { const u = ((n / 128) % 1 + 1) % 1; return Math.max(at(LOW, u), at(TOP, u) * .8); };
  return {
    point(x, y) { near.x = x; near.y = y; near.on = 1; }, leave() { near.on = 0; }, /** Somebody chose a colour: it says so. */ shout() { push = 1; },
    draw(dt, born) {
      s.size(); const { g } = s, w = ways(), { into, out, unit } = w; push *= Math.exp(-dt * 2.6); near.k += (near.on - near.k) * (1 - Math.exp(-dt * 7)); run += dt * (7.5 + push * 9); g.lineCap = 'round';
      for (const [way, loud] of [[into, 0], [out, 1]]) {
        const dx = way[2] - way[0], dy = way[3] - way[1], long = Math.hypot(dx, dy); if (long < 2) continue; const ux = dx / long, uy = dy / long, step = unit * (loud ? 1.62 : 1), thick = unit * (loud ? .92 : .42), first = run % 1;
        g.strokeStyle = colours()[loud];
        for (let i = -1; (i + first) * step < long + step; i++) {
          const d = (i + first) * step; if (d < 0) continue; const x = way[0] + ux * d, y = way[1] + uy * d, n = Math.floor(run) - i, v = speech(n * (loud ? 1.6 : 1) + (loud ? 9 : 40)), there = loud ? soft((born - .75) * 1.5 - d / long * .7) : soft(born * 2.2 - d / long), edge = loud ? soft(d / (unit * 5)) : 1 - .6 * soft((d - long + unit * 4) / (unit * 4));
          const close = near.k * Math.exp(-((x - near.x) ** 2 + (y - near.y) ** 2) / (w.reach * w.reach)), high = loud ? unit * .92 + v * w.high * edge * (.8 + close * .7 + push * .45) : thick + v * unit * (.75 + close * 2.4);
          g.globalAlpha = there; bar(g, x, y, thick * (loud ? .35 + .65 * edge : 1), high * there, -uy, ux);
        }
      }
      g.globalAlpha = 1;
    }
  };
}

/**
 * The second part: a dance floor. Every column is one band of the song, from the bass on the left to the high notes on the right. `reach` is how far
 * across the sound has come back, from 0 to 1: up to there the columns dance, and beyond it there is only a row of dots.
 */
export function danceFloor(canvas) {
  const s = sheet(canvas), near = { x: -999, on: 0, k: 0 }; let cols = [], was = 0;
  const lay = () => { const n = Math.round(clamp(s.W / 25, 27, 64)), step = s.W / n; cols = Array.from({ length: n }, (_, i) => ({ x: (i + .5) * step, u: (i + .5) / n, v: 0, top: 0, hold: 0 })); was = s.W; };
  return {
    point(x) { near.x = x; near.on = 1; }, leave() { near.on = 0; },
    /** `beat` is the moment of the song in sixteenths; `floor` and `high` are the ground and the tallest column, in dots. */
    draw(dt, beat, reach, floor, high, force) {
      s.size(); if (s.W !== was || !cols.length) lay(); const { g } = s, thick = s.W / cols.length * .58, now = Math.floor(beat) % STEPS, past = beat % 1; near.k += (near.on - near.k) * (1 - Math.exp(-dt * 8)); g.lineCap = 'round';
      for (const c of cols) {
        const b = c.u * 31, j = Math.floor(b), band = (i) => mix(BANDS[j][i], BANDS[Math.min(31, j + 1)][i], b - j), open = soft((reach - c.u) / .10), close = near.k * Math.exp(-(((c.x - near.x) / (s.W * .05)) ** 2));
        const want = Math.max(band(now) * (1 - .55 * past), band((now + 1) % STEPS) * past * past) * force * (1 + close * .45), h = want * mix(.028, 1, open) * high;
        c.v += (h - c.v) * (1 - Math.exp(-dt * (h > c.v ? 34 : 11))); c.hold -= dt; if (c.v >= c.top) { c.top = c.v; c.hold = .22; } else if (c.hold < 0) c.top = Math.max(c.v, c.top - dt * high * .9);
        const gr = Math.round(mix(150, 224, soft((c.u - .15) * 1.25))), bl = Math.round(mix(182, 110, soft((c.u - .15) * 1.25))); g.strokeStyle = g.fillStyle = `rgb(255,${gr},${bl})`;
        g.globalAlpha = mix(.5, 1, open); const w = thick * mix(.34, 1, open); g.lineWidth = w; g.beginPath(); g.moveTo(c.x, floor - w / 2); g.lineTo(c.x, floor - w / 2 - Math.max(.01, c.v)); g.stroke();
        if (open > .05 && c.top > thick * .6) { g.globalAlpha = open * .85; g.beginPath(); g.arc(c.x, floor - c.top - thick * 1.5, thick * .2, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    }
  };
}

/** The song itself, through the ears of somebody who hears little to begin with: `reach` opens it from the bass upwards, as far as the columns dance. It is only fetched when somebody asks for it. */
export function createSong(context) {
  let ready = null, node = null, low1, low2, bell, gain, began = 0, asked = 0;
  const load = () => ready ||= new Promise((ok, no) => { const el = document.createElement('script'); el.src = 'song.js'; el.onload = ok; el.onerror = () => { ready = null; no(); }; document.head.append(el); }).then(() => { const raw = atob(window.aloudSong), data = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i); return context().decodeAudioData(data.buffer); });
  const pitch = (u) => SONG.low * (SONG.high / SONG.low) ** u;
  const set = (reach, soon = .06) => { if (!node) return; const n = context().currentTime, f = reach > .97 ? 20000 : clamp(pitch(reach), 60, 20000); low1.frequency.setTargetAtTime(f, n, soon); low2.frequency.setTargetAtTime(f, n, soon); gain.gain.setTargetAtTime(.85 * soft(reach * 2.6) ** 1.3 * mix(.62, 1, clamp(reach)), n, soon); };
  return {
    async start(reach) { const c = context(), mine = ++asked; c.resume(); const buffer = await load(); if (node || mine !== asked) return; low1 = c.createBiquadFilter(); low2 = c.createBiquadFilter(); for (const [f, q] of [[low1, -5.3], [low2, 2.3]]) { f.type = 'lowpass'; f.Q.value = q; f.frequency.value = 60; } bell = c.createBiquadFilter(); bell.type = 'peaking'; bell.Q.value = .9; bell.gain.value = 0; gain = c.createGain(); gain.gain.value = 0; node = c.createBufferSource(); node.buffer = buffer; node.loop = true; node.loopStart = SONG.lead; node.loopEnd = SONG.lead + SONG.length; node.connect(low1).connect(low2).connect(bell).connect(gain).connect(c.destination); began = c.currentTime + .05; node.start(began, SONG.lead); set(reach, .2); },
    stop() { asked++; if (!node) return; const c = context(), old = node; gain.gain.cancelScheduledValues(c.currentTime); gain.gain.setTargetAtTime(0, c.currentTime, .07); old.stop(c.currentTime + .45); node = null; }, set,
    /** The mouse brings out the notes it is on. */
    lift(u) { if (!node) return; const n = context().currentTime; if (u >= 0) bell.frequency.setTargetAtTime(clamp(pitch(u), 60, 12000), n, .04); bell.gain.setTargetAtTime(u >= 0 ? 7 : 0, n, .08); },
    /** Where the song is, in sixteenths, or -1. */
    beat() { if (!node) return -1; const c = context(), t = c.currentTime - (c.outputLatency || 0) - began; return Math.max(0, t) % SONG.length / SONG.step; }, get on() { return !!node; }
  };
}
export { SONG, soft };
