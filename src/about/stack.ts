/** Parcels on a pallet, up to thirty. The next one slides to and fro; what hangs over is cut off. Every fifth one brings trouble for him, and the game waits until that is over. */
export const SIDE = 116, HIGH = 28, SWAY = 165, TOP = 30, EVERY = 5;
export type StackEvent = 'drop' | 'perfect' | 'cut' | 'miss' | 'ready' | 'trouble' | 'over it';
export interface Parcel { x: number; z: number; w: number; d: number; n: number }
export interface Stack {
  tower: Parcel[]; next: Parcel; along: 'x' | 'z'; scraps: (Parcel & { y: number; vy: number; vx: number; vz: number; turn: number })[]; best: number; row: number; phase: 'play' | 'trouble' | 'over'; /** Seconds since the last one landed. */ since: number;
  /** How many lie there, and how long the trouble has been going on. */ readonly level: number; show: number;
  drop(): void; step(dt: number): void; reset(): void;
}
/** `long` says how many seconds the trouble at a level takes. */
export function createStack(tell: (event: StackEvent) => void, long: (level: number) => number = () => 1): Stack {
  let wait = 0, phase = 0;
  const first = (): Parcel => ({ x: 0, z: 0, w: SIDE, d: SIDE, n: 0 });
  const s: Stack = {
    tower: [first()], next: { ...first(), n: 1, x: -SWAY }, along: 'x', scraps: [], best: 0, row: 0, phase: 'play', since: 9, show: 0, get level() { return s.tower.length - 1; },
    reset() { s.tower = [first()]; s.row = 0; s.phase = 'play'; s.show = 0; follow(); },
    drop() {
      if (s.phase !== 'play') return; const top = s.tower[s.tower.length - 1], o = s.next, a = s.along, size = a === 'x' ? 'w' : 'd', off = o[a] - top[a], left = top[size] - Math.abs(off), y = s.tower.length * HIGH; s.since = 0;
      const fall = (piece: Parcel) => { s.scraps.push({ ...piece, y, vy: 40, vx: a === 'x' ? Math.sign(off) * 70 : 0, vz: a === 'z' ? Math.sign(off) * 70 : 0, turn: 0 }); if (s.scraps.length > 6) s.scraps.shift(); };
      if (left <= 3) { fall(o); s.phase = 'over'; wait = 2.4; s.row = 0; tell('miss'); return; }
      if (Math.abs(off) < 6) {
        // Exactly on top wins back a little of what was cut off, and more the longer it goes on.
        s.row++; o[a] = top[a]; const more = 3 * Math.min(4, s.row); o.w = Math.min(SIDE, o.w + more); o.d = Math.min(SIDE, o.d + more); tell('perfect');
      } else { s.row = 0; const piece = { ...o, [size]: Math.abs(off), [a]: top[a] + Math.sign(off) * (top[size] + Math.abs(off)) / 2 }; fall(piece); o[size] = left; o[a] = top[a] + off / 2; tell('cut'); }
      s.tower.push(o); s.best = Math.max(s.best, s.level); follow(); tell('drop');
      if (s.level % EVERY === 0) { s.phase = 'trouble'; s.show = 0; tell('trouble'); }
    },
    step(dt) {
      s.since += dt; for (const o of s.scraps) { o.vy -= 900 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.turn += dt * 3; } s.scraps = s.scraps.filter((o) => o.y > -320);
      if (s.phase === 'over') {
        // Back to the last ten: they stand firm.
        if ((wait -= dt) <= 0) { const keep = Math.floor(s.level / 10) * 10; s.tower.length = keep + 1; if (keep) Object.assign(s.tower[keep], { w: Math.max(84, s.tower[keep].w), d: Math.max(84, s.tower[keep].d) }); s.phase = 'play'; s.show = 0; follow(); tell('ready'); } return;
      }
      if (s.phase === 'trouble') {
        s.show += dt; if (s.show < long(s.level)) return; tell('over it'); if (s.level >= TOP) { s.reset(); tell('ready'); return; }
        // His pain is worth something: the next one is wider again.
        s.phase = 'play'; follow(); s.next.w = Math.min(SIDE, s.next.w + 20); s.next.d = Math.min(SIDE, s.next.d + 20); s.tower[s.level].w = s.next.w; s.tower[s.level].d = s.next.d;
      }
      phase += dt * (1.9 + Math.min(1.9, s.tower.length * .075)); s.next[s.along] = s.tower[s.level][s.along] - Math.cos(phase) * SWAY;
    }
  };
  function follow() { const top = s.tower[s.level]; s.along = s.tower.length % 2 ? 'x' : 'z'; phase = 0; s.next = { ...top, n: s.tower.length }; s.next[s.along] -= SWAY; }
  return s;
}
