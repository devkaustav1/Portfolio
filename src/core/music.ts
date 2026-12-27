import { decodeAudio } from './audio';
import { soundManager } from './SoundManager';
import song from './music.json';

/** The five layers of the music (tools/sound/music.py). They run together all the time; what changes is how much of each is heard. */
export interface Mix { keys: number; air: number; bass: number; beat: number; lead: number; /** Everything above this pitch is muffled. */ tone: number; level: number }
/** In the order they are fetched: the keys and their echo are enough to begin with. */
const NAMES = ['keys', 'air', 'bass', 'beat', 'lead'] as const;
/** The files have a tenth of a second more at both ends, so that no decoder can leave a gap in the loop. */
const START = 0.1, LENGTH = song.length;

/** On a phone the music is kept at half the usual rate. Its speaker does not play more than that. */
const RATE = matchMedia('(pointer: coarse)').matches ? 24000 : 0;

export function createMusic() {
  let mix: Mix = { keys: 0, air: 0, bass: 0, beat: 0, lead: 0, tone: 18000, level: 0 }, turn = 0;
  const buffers = new Map<string, Promise<AudioBuffer>>();
  let playing: { ctx: AudioContext; at: number; gains: GainNode[]; filter: BiquadFilterNode; out: GainNode; sources: AudioBufferSourceNode[] } | null = null;
  const apply = (seconds: number) => {
    if (!playing) return;
    const { ctx, gains, filter, out } = playing, t = ctx.currentTime;
    NAMES.forEach((name, i) => gains[i].gain.setTargetAtTime(mix[name], t, seconds));
    filter.frequency.setTargetAtTime(mix.tone, t, seconds * 0.7); out.gain.setTargetAtTime(mix.level, t, seconds);
  };
  const fetched = (ctx: AudioContext, name: string) => {
    let buffer = buffers.get(name);
    if (!buffer) { buffer = decodeAudio(ctx, `band-${name}`, RATE); buffers.set(name, buffer); buffer.catch(() => buffers.delete(name)); }
    return buffer;
  };
  const start = async () => {
    const graph = soundManager.graph(); if (!graph || playing) return;
    const mine = ++turn, { ctx } = graph, filter = ctx.createBiquadFilter(), out = ctx.createGain(), share = ctx.createGain();
    filter.type = 'lowpass'; filter.Q.value = 0.4; filter.frequency.value = mix.tone; out.gain.value = 0; share.gain.value = 0.05;
    filter.connect(out).connect(graph.band); out.connect(share).connect(graph.send);
    const gains = NAMES.map((name) => { const gain = ctx.createGain(); gain.gain.value = mix[name]; gain.connect(filter); return gain; });
    const now = playing = { ctx, at: 0, gains, filter, out, sources: [] as AudioBufferSourceNode[] };
    // One after the other: whoever arrives later joins in at the right bar.
    for (const [i, name] of NAMES.entries()) {
      let buffer: AudioBuffer;
      try { buffer = await fetched(ctx, name); } catch (error) { console.warn(error); continue; }
      if (mine !== turn || !soundManager.isEnabled()) return;
      const source = ctx.createBufferSource(), t = ctx.currentTime + 0.06; if (!now.at) { now.at = t; apply(0.9); }
      source.buffer = buffer; source.loop = true; source.loopStart = START; source.loopEnd = START + LENGTH; source.connect(gains[i]);
      if (t > now.at) { gains[i].gain.cancelScheduledValues(0); gains[i].gain.setValueAtTime(0, t); gains[i].gain.setTargetAtTime(mix[name], t, 0.7); }
      source.start(t, START + (t - now.at) % LENGTH); now.sources.push(source);
    }
  };
  /** The record is stopped by hand: it gets slower and lower, and is gone. */
  const stop = () => {
    turn++; if (!playing) return;
    const { ctx, out, sources } = playing, t = ctx.currentTime; playing = null;
    out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t + 0.18, 0.11);
    sources.forEach((source) => { source.playbackRate.setValueAtTime(1, t); source.playbackRate.linearRampToValueAtTime(0.25, t + 0.6); source.stop(t + 0.75); }); window.setTimeout(() => out.disconnect(), 900);
  };
  // The small sounds that have a pitch ask for the chord that is on.
  const rest = song.chords[0];
  soundManager.chord = () => playing?.at ? song.chords[Math.floor(((playing.ctx.currentTime + 0.05 - playing.at) % LENGTH) / song.bar) % song.chords.length] ?? rest : rest;
  return { start, stop, set(next: Mix, seconds = 0.7) { mix = next; apply(seconds); }, playing: () => !!playing };
}
