import { inTurn } from './turns';
const CHOICE = 'otg-figma-sound';
/** How loud: the whole site, the small sounds in it, and the wind of the falls while he hangs in the air. */
const OUT = 0.2, SMALL = 0.56, BREEZE = 0.18;
const recall = () => { try { return localStorage.getItem(CHOICE); } catch { return null; } };

/** What a room answers to a clap: a few early walls, then a tail that gets darker as it fades. Left and right differ, so it has width. */
function answer(ctx: AudioContext, seconds: number, wait: number, bright: number) {
  const rate = ctx.sampleRate, length = Math.ceil(rate * (seconds + wait)), out = ctx.createBuffer(2, length, rate), start = Math.floor(rate * wait);
  for (let side = 0; side < 2; side++) {
    const data = out.getChannelData(side); let held = 0, low = 0, sum = 0;
    for (let i = start; i < length; i++) {
      const t = (i - start) / rate / seconds;
      held += (Math.random() * 2 - 1 - held) * (bright * (1 - t) ** 2 + 0.03); low += (held - low) * 0.02; // no rumble
      data[i] = (held - low) * Math.exp(-6.2 * t) * Math.min(1, (i - start) / rate / 0.006);
    }
    for (let i = 0; i < length; i++) sum += data[i] ** 2;
    const level = 1 / Math.sqrt(sum || 1); for (let i = 0; i < length; i++) data[i] *= level;
    [0.0071, 0.0113, 0.0173, 0.0229].forEach((at, i) => { data[Math.floor(rate * (at + side * 0.0017))] += [0.34, -0.26, 0.2, -0.15][i]; });
  }
  return out;
}

/**
 * The sound of the site, on from the start unless the visitor has switched it off. The desk everything runs through:
 * small sounds -> fx, music -> band (which makes room for the big moments), a share of both -> one room -> glue -> limiter.
 * A browser may hold it back until the first click, tap or key: `begin` finds out.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fx: GainNode | null = null;
  private band: GainNode | null = null;
  private send: GainNode | null = null;
  private near: GainNode | null = null;
  private far: GainNode | null = null;
  private space: [number, number] = [1, 0.15];
  private enabled = false;
  private soundPreferenceSet = recall() === '0';
  private listeners = new Set<(on: boolean) => void>();
  private blowing: { gain: GainNode; tone: BiquadFilterNode; sources: AudioBufferSourceNode[] } | null = null;
  private windy = false;

  public isEnabled() {
    return this.enabled;
  }

  /** On, unless the visitor has switched it off or saves data. */
  public wanted() { const choice = recall(); return choice === '1' || (choice !== '0' && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData); }
  /** The audio engine, also while the sound is still off, to get things ready. */
  public context() { return this.ctx; }
  /** Switches the sound on without anybody having pressed anything, if the browser lets it. */
  public async begin() {
    if (this.enabled || !this.wanted()) return this.enabled;
    this.ensureContext(); const ctx = this.ctx; if (!ctx) return false;
    // While it is not allowed this never settles.
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((resolve) => window.setTimeout(resolve, 400))]);
    if (ctx.state === 'running') this.toggle(true, true);
    return this.enabled;
  }

  public subscribe(fn: (on: boolean) => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = this.ctx = new AudioCtx({ latencyHint: 'interactive' });
    const bus = (level: number, to?: AudioNode) => { const gain = ctx.createGain(); gain.gain.value = level; if (to) gain.connect(to); return gain; };
    this.master = bus(0.9);
    // Nothing below what a speaker can play, a little glue, and a ceiling that no sound gets past. Both of them make everything louder by themselves, by some
    // 13 dB together: OUT takes that back, and sets how loud the site is. The music rests at about -36 LUFS, and nothing peaks much above -18 dB.
    const out = bus(OUT, ctx.destination), floor = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor(), ceiling = ctx.createDynamicsCompressor();
    floor.type = 'highpass'; floor.frequency.value = 32; floor.Q.value = 0.5;
    glue.threshold.value = -20; glue.knee.value = 14; glue.ratio.value = 2; glue.attack.value = 0.012; glue.release.value = 0.24;
    ceiling.threshold.value = -14; ceiling.knee.value = 4; ceiling.ratio.value = 20; ceiling.attack.value = 0.001; ceiling.release.value = 0.09;
    this.master.connect(floor).connect(glue).connect(ceiling).connect(out);
    this.fx = bus(SMALL, this.master); this.band = bus(1, this.master); this.send = bus(1);
    this.near = bus(this.space[0], this.master); this.far = bus(this.space[1], this.master);
    // The echo of either room takes a while to work out, so it comes a moment later.
    for (const [to, seconds, wait, bright] of [[this.near, 0.42, 0.004, 0.55], [this.far, 1.9, 0.022, 0.4]] as const) inTurn(() => { const room = ctx.createConvolver(); room.normalize = false; room.buffer = answer(ctx, seconds, wait, bright); this.send!.connect(room).connect(to); });
  }

  /** The room around the visitor: `near` is the desk, `far` a hall or the open sky. */
  public room(near: number, far: number) {
    this.space = [near, far]; if (!this.ctx) return;
    this.near?.gain.setTargetAtTime(near, this.ctx.currentTime, 0.4); this.far?.gain.setTargetAtTime(far, this.ctx.currentTime, 0.4);
  }
  /** The music steps back by `depth` (0 to 1) for so many seconds, and comes back slowly. */
  public duck(depth: number, seconds: number, wait = 0) {
    if (!this.ctx || !this.band) return;
    const level = this.band.gain, t = this.ctx.currentTime + wait;
    level.cancelScheduledValues(t); level.setTargetAtTime(1 - depth, t, 0.035); level.setTargetAtTime(1, t + seconds, 0.38);
  }
  /** The notes that fit the music at this moment, as places in the scale of the small sounds (music.ts). */
  public chord: () => number[] = () => [0, 1, 3, 4, 5, 6, 8, 9];

  /** Where music and effects (music.ts, effects.ts) go. Nothing while the sound is off. */
  public graph() { return this.enabled && this.ctx && this.fx && this.band && this.send ? { ctx: this.ctx, fx: this.fx, band: this.band, send: this.send } : null; }
  /** 0: he hangs in the air, 1: the page rushes past. */
  public windForce(value: number) {
    if (!this.ctx || !this.blowing) return;
    this.blowing.gain.gain.setTargetAtTime(BREEZE + 0.3 * value, this.ctx.currentTime, 0.18);
    this.blowing.tone.frequency.setTargetAtTime(750 + 1900 * value, this.ctx.currentTime, 0.18);
  }

  /** What the switch itself sounds like (effects.ts). Called before the sound goes off, and after it has come on. */
  public onSwitch: ((on: boolean, quiet: boolean) => void) | null = null;
  /** `quiet`: it comes back by itself, nobody has pressed the switch. */
  public toggle(next = !this.enabled, quiet = false) {
    if (next === this.enabled) return;
    this.soundPreferenceSet = true;
    if (!next) this.onSwitch?.(false, quiet);
    this.enabled = next;
    if (this.enabled) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') this.ctx.resume();
      this.onSwitch?.(true, quiet);
    } else {
      this.blow(false);
      // Nothing to do for the audio engine until it is switched on again.
      window.setTimeout(() => { if (!this.enabled) void this.ctx?.suspend(); }, 1200);
    }
    try { localStorage.setItem(CHOICE, this.enabled ? '1' : '0'); } catch {}
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  /** Where the wind is, among the small sounds (effects.ts). */
  public wind: (() => Promise<{ buffer: AudioBuffer; from: number; to: number } | null>) | null = null;
  /** The wind in the falls. One recording, heard twice from different places in it, left and right. */
  public blow(on: boolean) {
    on &&= this.enabled; if (on === this.windy) return; this.windy = on;
    const ctx = this.ctx; if (!ctx) return;
    if (!on) {
      if (!this.blowing) return; const { gain, sources } = this.blowing; this.blowing = null;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); sources.forEach((source) => source.stop(ctx.currentTime + 0.8));
      return;
    }
    void this.wind?.().then((loop) => {
      if (!loop || !this.windy || this.blowing || !this.master) return;
      const gain = ctx.createGain(), tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 750; gain.gain.value = 0; tone.connect(gain).connect(this.master);
      const sources = [-1, 1].map((side) => {
        const source = ctx.createBufferSource(), place = ctx.createStereoPanner(); source.buffer = loop.buffer; source.loop = true; source.loopStart = loop.from; source.loopEnd = loop.to; place.pan.value = side;
        source.connect(place).connect(tone); source.start(0, loop.from + (side + 1) / 4 * (loop.to - loop.from)); return source;
      });
      gain.gain.setTargetAtTime(BREEZE, ctx.currentTime, 0.5); this.blowing = { gain, tone, sources };
    });
  }

  // A deliberate press clicks before the sound was ever switched, without starting the music. An explicit mute stays muted.
  public playInteractiveKey() {
    const alone = !this.enabled && !this.soundPreferenceSet;
    if (alone) this.ensureContext();
    if (this.ctx?.state === 'suspended' && (alone || this.enabled)) void this.ctx.resume();
    this.playKeyClick(alone);
  }
  public playKeyClick(alone = false) {
    if ((!this.enabled && !alone) || !this.ctx || !this.fx) return;
    const ctx = this.ctx;
    const length = Math.ceil(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const time = i / ctx.sampleRate;
      const click = Math.exp(-time / 0.0025);
      const bottomOut = time > 0.009 ? 0.55 * Math.exp(-(time - 0.009) / 0.006) : 0;
      samples[i] = (Math.random() * 2 - 1) * (click + bottomOut);
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 2100 + Math.random() * 300;
    filter.Q.value = 0.7;
    gain.gain.value = 0.22;
    source.connect(filter).connect(gain).connect(this.fx);
    source.start();
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const t = ctx.currentTime;
    body.type = 'triangle';
    body.frequency.setValueAtTime(260, t);
    body.frequency.exponentialRampToValueAtTime(100, t + 0.035);
    bodyGain.gain.setValueAtTime(0.07, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    body.connect(bodyGain).connect(this.fx);
    body.start(t);
    body.stop(t + 0.045);
  }
}

export const soundManager = new SoundManager();

