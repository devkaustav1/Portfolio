import { decodeAudio, fetchAudio } from './audio';
import { soundManager } from './SoundManager';

/**
 * His one scream (tools/sound/sounds.py): off the number of the loader, into the ink and away. Nowhere else: while the page is
 * scrolled, what is heard is the fall (fallSound.ts), not him.
 */
interface Scream { source: AudioBufferSourceNode; level: GainNode; tone: BiquadFilterNode; share: GainNode }
let loading: Promise<void> | null = null, buffer: AudioBuffer | null = null, scream: Scream | null = null;

export function loadVoice() {
  const ctx = soundManager.context(); if (!ctx) { fetchAudio('voice').catch(() => {}); return; }
  loading ||= decodeAudio(ctx, 'voice').then((made) => { buffer = made; }).catch((error) => { console.warn(error); loading = null; });
}
function open(rate: number, tone: number, wet: number): Scream | null {
  const graph = soundManager.graph(); if (!graph || !buffer || document.hidden) return null;
  const { ctx, fx, send } = graph, source = ctx.createBufferSource(), level = ctx.createGain(), dull = ctx.createBiquadFilter(), share = ctx.createGain();
  source.buffer = buffer; source.playbackRate.value = rate; dull.type = 'lowpass'; dull.Q.value = 0.4; dull.frequency.value = tone; level.gain.value = 0; share.gain.value = wet;
  source.connect(dull).connect(level); level.connect(fx); level.connect(share).connect(send); source.start();
  source.onended = () => { level.disconnect(); share.disconnect(); };
  return { source, level, tone: dull, share };
}
/** Out of breath. */
function close() {
  const ctx = soundManager.context(); if (!scream || !ctx) { scream = null; return; }
  const { source, level } = scream, t = ctx.currentTime; scream = null;
  level.gain.cancelScheduledValues(t); level.gain.setTargetAtTime(0, t, 0.13); source.stop(t + 1);
}

export const voice = {
  /** Off the number, into the ink after `dive` seconds, and gone soon after. */
  leap(dive: number) {
    close(); loadVoice(); scream = open(0.98, 9000, 0.12); const ctx = soundManager.context(); if (!scream || !ctx) return;
    const { source, level, tone, share } = scream, t = ctx.currentTime, inside = t + dive;
    level.gain.setTargetAtTime(0.7, t, 0.03); source.playbackRate.setTargetAtTime(1.1, t, 0.14); source.playbackRate.setTargetAtTime(0.76, t + 0.45, 1.1);
    level.gain.setTargetAtTime(0, inside, 0.36); tone.frequency.setTargetAtTime(620, inside, 0.22); share.gain.setTargetAtTime(0.7, inside, 0.3); source.stop(inside + 2.2);
  },
  /** The sound goes off, or he is already falling down the page. */
  hush() { if (scream) close(); }
};
