import { play, type Sound } from './effects';

type Cue = [frame: number, sound: Sound, how?: Parameters<typeof play>[1]];
/** What is heard in the falls: which picture makes which sound. Panned to where it happens. */
export const FIRST_FALL: Cue[] = [
  [44, 'rip', { pan: -0.5 }],
  [77, 'slam', { pan: -0.45 }],
  [89, 'fold up'],
  [139, 'drip', { pan: -0.05, gain: 0.8 }],
  [148, 'ufo', { pan: 0.6 }],
  [156, 'splat'],
  [174, 'past', { v: 1, gain: 0.9 }],
  [214, 'past', { v: 2, pan: 0.6, gain: 0.8 }],
  [237, 'slip', { pan: -0.2 }],
  [262, 'folder'],
  [285, 'page']
];
export const SECOND_FALL: Cue[] = [
  [12, 'shuts'], [39, 'error'], [60, 'ok'], [69, 'stairs'], [86, 'duck'], [96, 'shades'], [109, 'warp'], [144, 'chute'], [160, 'duck back'],
  [182, 'touchdown'], [186, 'duck bounce'], [197, 'palm'], [208, 'folds'], [218, 'cards']
];

/** Told the frame on the screen, again and again. Only a fall that can be followed is heard: no jumps, nothing on the way back up. */
export function createFallSound(cues: Cue[]) {
  let before = -1, at = 0, quiet = 0;
  return (frame: number) => {
    const now = performance.now(), last = before, pace = Math.abs(frame - last) / Math.max(1, now - at) * 1000;
    before = frame; at = now;
    if (last < 0 || frame === last) return;
    if (pace > 420) quiet = now + 250;
    if (now < quiet || frame < last) return;
    for (const [cue, sound, how] of cues) if (cue > last && cue <= frame) play(sound, { pan: 0, gap: 700, ...how });
  };
}
