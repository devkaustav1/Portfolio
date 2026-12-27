import { decodeAudio, fetchAudio } from './audio';
import { soundManager } from './SoundManager';
import table from './sounds.json';

/**
 * The small sounds of the site: a designer's desk. Paper, pencil, wood, scissors, a shutter; and four instruments for
 * whatever has a pitch. tools/sound/sounds.py makes them; they lie one after another in a single file. Which control makes which sound is in controls.ts; the
 * things that move by themselves or are dragged about call `effects` below.
 */
export type Sound = keyof typeof table;
interface How {
  /** Which version. Without it, any but the last one. For `bar`, `string` and `bell` it is a step of the scale, for `low` one of six. */
  v?: number; gain?: number; rate?: number; wait?: number;
  /** From -1 (left) to 1. Without it, where the mouse is. */
  pan?: number;
  /** Not again within so many milliseconds. */
  gap?: number;
  /** How much of it the room answers. */
  wet?: number;
  /** Also while the loader is up. */
  always?: boolean;
}
/** Knocks and clicks are never quite the same twice. Whatever has a pitch stays in tune with the music. */
const LOOSE = new Set<Sound>(['flap', 'row', 'count', 'cup', 'wheel', 'leaves', 'key', 'drop', 'lit', 'turnover', 'smallacre turn', 'unhold turn', 'efficacy turn', 'sheet', 'tooth', 'stop', 'grab', 'block', 'pick', 'place', 'throw', 'knock', 'sticker', 'says', 'past', 'taps', 'runs', 'lands', 'flutter', 'plunge', 'tumble']);
/** These come in their order, not at random: together they are a phrase. */
const PHRASE = new Set<Sound>(['touch', 'brush', 'press', 'release']);
/** Things with a pitch ring in the room; something under the finger stays close. */
const WET: Partial<Record<Sound, number>> = { bar: 0.34, string: 0.3, bell: 0.42, low: 0.2, cover: 0.3, reveal: 0.36, latch: 0.24, unlatch: 0.24, snap: 0.26, room: 0.4, dive: 0.4, splash: 0.3, past: 0.45, confetti: 0.3, scatter: 0.26, stamp: 0.2, power: 0.3, dark: 0.26, bonk: 0.24, away: 0.3, top: 0.3, next: 0.22, unfold: 0.2, fold: 0.2, animation: 0.3, envelope: 0.2, tumble: 0.4, flung: 0.4, plunge: 0.3, twirl: 0.3, thud: 0.2, step: 0.3, flutter: 0.3, rip: 0.4, slam: 0.4, 'fold up': 0.5, drip: 0.6, splat: 0.45, ufo: 0.6, slip: 0.4, shuts: 0.22, error: 0.22, ok: 0.22, stairs: 0.22, duck: 0.22, shades: 0.22, warp: 0.22, chute: 0.22, 'duck back': 0.22, touchdown: 0.22, 'duck bounce': 0.22, palm: 0.22, folds: 0.22, cards: 0.22, folder: 0.35, page: 0.4, lands: 0.16, bounce: 0.18, splosh: 0.36, taps: 0.06, runs: 0.08, press: 0.1, release: 0.08, brush: 0.12, touch: 0.14, key: 0.07, tooth: 0.05, aloud: 0.4, 'aloud turn': 0.3, budge: 0.26, unhold: 0.4, fests: 0.4, 'fests turn': 0.26, count: 0.08 };
/** The music makes room for these: by how much, and for how long. */
const BIG: Partial<Record<Sound, [number, number]>> = { cover: [0.55, 0.7], reveal: [0.4, 0.5], latch: [0.42, 0.45], unlatch: [0.36, 0.4], next: [0.36, 0.4], snap: [0.45, 0.3], stamp: [0.4, 0.3], dive: [0.5, 0.6], splash: [0.36, 0.4], confetti: [0.36, 0.5], unfold: [0.25, 0.3], fold: [0.25, 0.25], scatter: [0.3, 0.4], bonk: [0.36, 0.4], room: [0.25, 0.5], away: [0.3, 0.4], envelope: [0.25, 0.4], shuts: [0.45, 0.7], warp: [0.5, 1], chute: [0.4, 0.6], touchdown: [0.45, 0.3], cards: [0.35, 0.5] };
const last = new Map<Sound, { at: number; v: number }>();
let loading: Promise<boolean> | null = null, buffer: AudioBuffer | null = null, zero = 0, voices = 0, mouse = 0, heat = 0, heated = 0, hush = 1;

/** Fetches the sounds, for instance when the mouse comes near the switch. */
export function fetchSounds() { if (!buffer && !loading) fetchAudio('sounds').catch(() => {}); }
export function loadSounds() {
  const ctx = soundManager.context(); if (!ctx) return Promise.resolve(false);
  return loading ||= decodeAudio(ctx, 'sounds').then((made) => {
    // Every decoder puts a different bit of silence in front. The click at the beginning shows how much.
    const samples = made.getChannelData(0); let start = 0; while (start < samples.length && samples[start] < 0.45) start++;
    zero = start < made.sampleRate * 0.4 ? start / made.sampleRate : 0.05; buffer = made;
    return true;
  }).catch((error) => { console.warn(error); loading = null; return false; });
}
/** The wind is one of the sounds too, but it goes round without an end. */
soundManager.wind = async () => await loadSounds() && buffer ? { buffer, from: zero + table.wind[0][0], to: zero + table.wind[0][0] + table.wind[0][1] } : null;
/** Where the mouse is, from 0 to the width of the window: sounds come from there. */
export const soundFrom = (x: number) => { mouse = (x / Math.max(1, innerWidth) * 2 - 1) * 0.55; };

/** What is heard when the mouse only passes over things. A mouse that sweeps across a whole list gets quieter as it goes, so it never chatters. */
export function whisper(run: () => void) {
  const now = performance.now(); heat = heat * Math.exp((heated - now) / 1100) + 1; heated = now;
  hush = 0.72 / (1 + 0.42 * (heat - 1)); run(); hush = 1;
}

export function play(name: Sound, { v, gain = 1, rate = 1, wait = 0, pan = mouse, gap = 40, wet, always = false }: How = {}) {
  const graph = soundManager.graph(), now = performance.now(), before = last.get(name);
  if (!graph || !buffer || voices > 28 || document.hidden || (!always && document.documentElement.classList.contains('is-loading')) || (gap && before && now - before.at < gap)) return;
  const versions = table[name], many = versions.length;
  if (v === undefined && PHRASE.has(name)) v = !before || now - before.at > 2500 ? 0 : (before.v + 1) % many;
  else if (v === undefined) { v = Math.floor(Math.random() * many); if (many > 1 && v === before?.v) v = (v + 1) % many; } else v = Math.max(0, Math.min(many - 1, Math.round(v)));
  last.set(name, { at: now + wait * 1000, v });
  const { ctx, fx, send } = graph, [start, length] = versions[v], t = ctx.currentTime + wait, force = gain * hush * (LOOSE.has(name) ? 0.86 + Math.random() * 0.24 : 1);
  const source = ctx.createBufferSource(), level = ctx.createGain(), place = ctx.createStereoPanner();
  source.buffer = buffer; source.playbackRate.value = rate * (LOOSE.has(name) ? 0.97 + Math.random() * 0.06 : 1);
  level.gain.value = force; place.pan.value = Math.max(-0.8, Math.min(0.8, pan));
  // What is touched softly is also duller, as in life.
  if (force < 0.8) { const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.Q.value = 0.3; soft.frequency.value = 2600 * 7 ** (force / 0.8); source.connect(soft).connect(level); } else source.connect(level);
  level.connect(place).connect(fx);
  const share = ctx.createGain(); share.gain.value = wet ?? WET[name] ?? 0.12; place.connect(share).connect(send);
  const big = BIG[name]; if (big && gain > 0.5) soundManager.duck(big[0], big[1], wait);
  voices++; source.onended = () => { voices--; place.disconnect(); share.disconnect(); };
  source.start(t, zero + start, length + 0.004);
}

/** So many notes of the chord that the music is on, from place `from` in the scale upwards or downwards, one after the other. */
export function chord(kind: 'bar' | 'string' | 'bell', from: number, many: number, { gain = 0.5, wait = 0, step = 0.07, down = false, pan = 0, always = false }: { gain?: number; wait?: number; step?: number; down?: boolean; pan?: number; always?: boolean } = {}) {
  const fits = soundManager.chord().filter((place) => place >= from), notes = fits.slice(0, many); if (down) notes.reverse();
  notes.forEach((v, i) => play(kind, { v, gain: gain * (0.82 + 0.18 * i / Math.max(1, many - 1)), wait: wait + i * step, gap: 0, always, pan: pan + (i - (many - 1) / 2) * 0.14 }));
}
/** The place in the scale next to `v` that fits the music at this moment. */
const fit = (v: number) => soundManager.chord().reduce((best, place) => (Math.abs(place - v) < Math.abs(best - v) ? place : best), 99);

// The switch says what it does: something starts up, or the power goes.
soundManager.onSwitch = (on, quiet) => {
  if (!on) { play('dark', { always: true }); return; }
  const asked = performance.now();
  void loadSounds().then((there) => { if (there && !quiet && performance.now() - asked < 1500) { play('power', { always: true }); chord('bar', 0, 3, { wait: 0.16, step: 0.09, gain: 0.55, always: true }); play('bell', { v: fit(6), wait: 0.44, gain: 0.5, always: true, pan: 0.15 }); } });
};

/** The fourteen pairs of letters in Skills climb the scale. */
const CLIMB = [0, 1, 2, 3, 4, 5, 4, 5, 6, 7, 6, 7, 8, 9];
/** Skills cards in their own order; each sounds like the work it stands for. */
const CARDS: Sound[] = ['figma', 'photoshop', 'aftereffects', 'pinterest', 'logo', 'motion', 'animation', 'web', 'app', 'documentation', 'key', 'metal', 'block', 'count'];
/** The covers in Work: what is heard on arriving, while turning, and how far apart the turns are at least, in milliseconds. */
const COVERS: [Sound, Sound, number][] = [['aloud', 'aloud turn', 60], ['smallacre', 'smallacre turn', 70], ['budge', 'budge turn', 65], ['nao', 'nao turn', 60], ['loads', 'loads turn', 60], ['unhold', 'unhold turn', 70], ['efficacy', 'efficacy turn', 45], ['fests', 'fests turn', 95]];
let rung = 0;

export const effects = {
  /** A key of the keyboard on the desk. It clicks before the sound was ever chosen, too. */
  key(index: number) { if (soundManager.isEnabled() && buffer) play('key', { rate: 0.94 + (index * 7 % 11) * 0.012, gap: 20 }); else soundManager.playInteractiveKey(); },
  /** The letters of a headline are strings. */
  string(index: number, gain = 0.7) { play('string', { v: index % 10, gain, gap: 35 }); },

  // Skills
  lit(index: number) { play('lit', { pan: 0, gap: 50, gain: 0.9 }); play('bar', { v: CLIMB[index], pan: (index / 13 - 0.5) * 0.7, gain: 0.62, gap: 50 }); if (index === 13) play('bell', { v: 7, pan: 0.3, gain: 0.7, wait: 0.09, gap: 800 }); },
  room(index: number) { play('room', { v: index, pan: 0, gap: 900 }); },
  card(index: number) { play('turnover', { gain: 0.7 }); play(CARDS[index], { gain: 0.62, gap: 140 }); },
  spin(index: number) { play(CARDS[index], { gap: 0 }); play('turnover', { gap: 0, rate: 0.85 }); chord('bar', index % 5, 3, { wait: 0.05 }); },

  // Work
  /** The next project. One drop and nothing else; who rushes through the list hears them grow fainter. */
  step(index: number) { whisper(() => play('step', { v: index, pan: 0.15, gain: 1.3, gap: 110 })); },
  /** The mouse comes onto a cover: it sounds like what is drawn on it. */
  over(index: number) { if (COVERS[index]) whisper(() => play(COVERS[index][0], { gain: 1.25, gap: 1200 })); },
  /** The cover is turned from picture to picture: `side` goes from -1 to 1, and through the versions of its sound. */
  turned(index: number, side: number) { const c = COVERS[index]; if (c) play(c[1], { v: (side + 1) / 2 * (table[c[1]].length - 1), pan: side * 0.4 - 0.1, gap: c[2] }); },
  /** As it looks: the paper unfolds, the name comes up letter by letter, and the cover settles in its place. Then the other way round. */
  project(open: boolean) {
    play(open ? 'unfold' : 'fold', { pan: 0, wait: open ? 0.08 : 0.1, gap: 300 });
    chord('bar', open ? 0 : 2, open ? 4 : 3, { wait: open ? 0.46 : 0.3, step: 0.08, gain: open ? 0.5 : 0.42, down: !open });
    play(open ? 'latch' : 'unlatch', { pan: open ? -0.2 : 0, wait: open ? 0.84 : 0.72, gain: 0.62, gap: 300 });
  },
  /** On the page of a project the picture with this number has reached the middle of the screen: one soft drop. Only pages that fly (`fast` goes to 1) also push some air aside. */
  leaf(index: number, fast: number) { play('leaf', { v: [0, 1, 2, 3, 2, 1][index % 6], pan: 0.1, gain: 1.1 + 0.2 * fast, gap: 130 }); if (fast > 0.3) play('hush', { pan: 0, gain: Math.min(1, fast + 0.25), gap: 850 }); },
  turn() { play('next', { pan: 0, wait: 0.1, gap: 300 }); chord('bar', 3, 4, { wait: 0.86, step: 0.075, gain: 0.46 }); },
  enlarge(open: boolean) { play(open ? 'shutter' : 'shut', { gap: 120 }); },
  film(on: boolean) { play(on ? 'play' : 'pause'); },

  // Around the page
  menu(open: boolean) { play(open ? 'unfold' : 'fold', { gap: 120 }); },
  section(index: number) { play('stop', { pan: 0.5, gain: 0.8, gap: 200 }); play('low', { v: index, pan: 0.2, gain: 0.55, gap: 200 }); },
  /** One line of the ruler at the side; `at` is its place from the top. */
  tooth(at: number) { play('tooth', { pan: 0.6, rate: 1.25 - at * 0.5, gap: 22 }); },
  /** The loader closes over the page, counts, and opens onto the next. */
  cover() { play('cover', { pan: 0, always: true, gap: 200 }); },
  count(value: number) { play('count', { pan: 0, rate: 0.9 + value * 0.5, always: true, gap: 30 }); },
  reveal() { play('reveal', { pan: 0, always: true, gap: 200 }); chord('bar', 2, 3, { wait: 0.16, step: 0.09, gain: 0.42, always: true }); },
  /** Something flies past him in the fall, the faster the closer. */
  past(speed: number) { play('past', { pan: Math.random() * 1.6 - 0.8, gain: 0.3 + 0.5 * speed, rate: 0.85 + 0.4 * speed, gap: 1700 }); },
  /** His shirt: the faster he falls, the more often it cracks. */
  flutter(speed: number) { play('flutter', { pan: Math.random() * 0.5 - 0.25, gain: 0.35 + 0.65 * speed, rate: 0.85 + 0.35 * speed, gap: 560 - 330 * speed }); },

  // What I can offer: his cursor takes a corner, and lets go when the frame fills the screen.
  grab() { play('grab', { pan: 0, gap: 150 }); },
  snap(room: number) { play('snap', { pan: 0, gap: 150 }); play('roll', { pan: -0.3, wait: 0.1, gap: 150 }); chord('bar', room, 2, { wait: 0.05, step: 0.075, gain: 0.6 }); },
  bubble(mine: boolean) { play(mine ? 'mine' : 'theirs', { pan: mine ? 0.35 : -0.35, gap: 90 }); },
  /** A demonstration moves on: eight steps, lower to higher. */
  block(step: number) { play('block', { v: step % 6, rate: 0.85 + step * 0.05, gap: 45, gain: 0.8 }); },
  confetti() { rung = (rung + 1) % 4; play('confetti', { rate: [1, 1.1225, 0.891, 1][rung], gap: 90 }); },

  // Taking and throwing things
  pick() { play('pick', { gap: 60 }); },
  drop(speed: number) { const force = Math.min(1, speed / 2400); if (force > 0.12) play('throw', { gain: 0.35 + 0.8 * force, rate: 0.8 + 0.5 * force }); else play('place'); },
  /** Against the edge of the screen; heavier things knock lower. */
  knock(speed: number, size = 50, pan = 0) { if (speed > 90) play('knock', { gain: Math.min(1.1, 0.2 + speed / 1300), rate: Math.max(0.7, Math.min(1.5, 60 / size)), pan, gap: 45 }); },
  sticker(gain = 0.7) { play('sticker', { gain, gap: 70 }); },
  tap() { play('drop'); [0, 1, 2].forEach((i) => play('sticker', { gain: 0.8, wait: 0.06 + i * 0.06, gap: 0 })); },
  burst() { play('scatter', { pan: 0.2, gain: 0.6, gap: 600 }); },

  // Him
  react(name: 'wave' | 'toss' | 'flip' | 'bump') { if (name === 'bump') { play('bonk', { gap: 150 }); play('ouch', { wait: 0.12, gap: 150 }); } else play(name, { gap: 150 }); },
  scatter() { play('scatter', { gap: 150 }); play('says', { v: 2, wait: 0.35, gap: 0 }); },
  says() { play('says', { wait: 0.18, gap: 300 }); },
  ouch() { play('ouch', { gap: 200 }); },
  gulp() { play('gulp', { pan: 0, gap: 200 }); },
  /** The address is copied: stamped, and confirmed. */
  copied() { play('stamp'); chord('bell', 3, 2, { wait: 0.13, step: 0.1, gain: 0.7 }); }
};
