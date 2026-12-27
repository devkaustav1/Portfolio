import { gsap } from 'gsap';
import { STAND, TALL, createJumper, standing, type Pose } from './jumper';
import { GAZE, LABEL, ROOF, pointer, specs } from './openers';
import type { SectionId } from './smoothScroll';
import { play, type Sound } from './effects';
import { voice } from './voice';

/**
 * What happens to the character while the page loads. On the first visit he stands on the number and
 * dives off it, out of the bottom of the screen and into the landing from the top. Between sections he has an accident with whatever covers the page:
 * `enter` gets him into it, and it goes on by itself until `exit` ends it.
 */

const CROUCH: Partial<Pose> = { lean: 40, head: -16, thigh: 74, knee: 90, backThigh: 60, backKnee: 84, arm: -72, elbow: 8, watchArm: -84, watchElbow: 6 };
const REACH: Partial<Pose> = { lean: 2, head: -14, thigh: 44, knee: 66, backThigh: -24, backKnee: 14, arm: 164, elbow: 6, watchArm: -166, watchElbow: -4 };
const PIKE: Partial<Pose> = { lean: 40, head: 22, thigh: 84, knee: 50, backThigh: 78, backKnee: 46, arm: 62, elbow: 40, watchArm: 40, watchElbow: 50 };
const DIVE: Partial<Pose> = { lean: 0, head: 4, thigh: 4, knee: 6, backThigh: -6, backKnee: 10, arm: 170, elbow: 4, watchArm: -172, watchElbow: -4 };
const STAR: Partial<Pose> = { lean: -4, head: -12, thigh: 40, knee: 8, backThigh: -40, backKnee: 6, arm: 124, elbow: 6, watchArm: -126, watchElbow: -6 };

const FLAT: Partial<Pose> = { lean: -4, head: -8, thigh: 52, knee: 12, backThigh: -52, backKnee: 10, arm: 118, elbow: 10, watchArm: -118, watchElbow: -10 };
const TRIP: Partial<Pose> = { lean: -24, head: -16, thigh: 80, knee: 20, backThigh: 40, backKnee: 12, arm: 128, elbow: 30, watchArm: -112, watchElbow: -40 };
/** From his hip up to the middle of him, on his artwork. */
const MIDDLE = 70;

/** What is heard of it, at its place in a timeline. */
const hear = (name: Sound, how: Parameters<typeof play>[1] = {}) => () => play(name, { always: true, pan: 0, gap: 0, ...how });

export interface Perch { x: number; y: number; turn: number }

/** `perch` says where his feet are: on top of the first digit, turning with the number. */
export function createLeaper(perch: () => Perch) {
  let paint: Awaited<ReturnType<typeof createJumper>> | null = null;
  const pose: Pose = { ...STAND };
  const start = { /** On screen at all. */ on: false, /** In the air, measured from where he left. */ free: false, x: 0, y: 0, turn: 0, size: 1, /** Above the number, in pixels. */ above: 0,
    /** In an accident: x and y are then the middle of him on the screen, or his soles when `soles` is set. */ act: false, soles: false, sx: 1, sy: 1,
    /** Degrees a second, for as long as it lasts. */ spin: 0, /** Running, and waving everything about, from 0 to 1. */ run: 0, flail: 0, /** On something that moves, and moving with it: across, down, and how much of him is seen there. */ ride: null as null | (() => [number, number, number]), /** Selected, with a frame round him and the pointer on its corner. */ frame: 0 };
  const s = { ...start }, from = { x: 0, y: 0, turn: 0 };
  let time = 0, foot = 0, waiting: gsap.core.Timeline | null = null;
  const height = () => Math.min(innerHeight * 0.3, innerWidth * 0.42);
  const to = (target: Partial<Pose>, duration: number, ease = 'power2.inOut') => ({ ...target, duration, ease, overwrite: 'auto' as const });

  let loading: Promise<void> | null = null;
  const accident = (c: CanvasRenderingContext2D, dt: number) => {
    const k = height() * s.size / TALL, p = { ...pose };
    s.turn += s.spin * dt;
    if (s.run) {
      const step = Math.floor(time * 19 / Math.PI); if (step !== foot) { foot = step; play('runs', { always: true, pan: step % 2 ? 0.12 : -0.12, gain: 0.8 * s.run, gap: 60 }); }
      const a = time * 19, sin = Math.sin(a), cos = Math.cos(a), mix = (from: number, to_: number) => from + (to_ - from) * s.run;
      p.thigh = mix(p.thigh, 14 + 46 * sin); p.knee = mix(p.knee, 46 - 40 * cos); p.backThigh = mix(p.backThigh, 14 - 46 * sin); p.backKnee = mix(p.backKnee, 46 + 40 * cos);
      p.arm = mix(p.arm, -44 * sin); p.elbow = mix(p.elbow, 74); p.watchArm = mix(p.watchArm, 44 * sin); p.watchElbow = mix(p.watchElbow, 74);
    }
    if (s.flail) {
      const a = Math.sin(time * 27) * s.flail, b = Math.cos(time * 23) * s.flail;
      p.arm += 34 * a; p.watchArm += 34 * b; p.thigh += 24 * b; p.backThigh += 24 * a; p.head += 7 * a;
    }
    const [x, y, seen] = s.ride?.() ?? [0, 0, 1]; if (seen < 0.03) return;
    GAZE.x = s.x + x; GAZE.y = s.y + y - (s.soles ? height() * s.size * .5 : 0);
    c.save(); c.translate(s.x + x, s.y + y); c.rotate(s.turn * Math.PI / 180); if (seen < 1) c.scale(1, seen);
    c.save(); c.scale(s.sx, s.sy); c.translate(0, s.soles ? -standing(p) * k : MIDDLE * k); c.scale(k, k); paint!(c, p); c.restore();
    if (s.frame) {
      const w = 175 * k * s.sx, top = -330 * k * s.sy, bottom = 420 * k * s.sy, line = Math.max(1.5, k * 7), knob = k * 34;
      c.strokeStyle = '#fffaf0'; c.fillStyle = '#2335fa'; c.lineWidth = line; c.strokeRect(-w, top, w * 2, bottom - top);
      for (const x of [-w, w]) for (const y of [top, bottom]) { c.fillRect(x - knob / 2, y - knob / 2, knob, knob); c.strokeRect(x - knob / 2, y - knob / 2, knob, knob); }
      pointer(c, w, bottom, Math.min(innerWidth, innerHeight) * 0.0034);
    }
    c.restore();
  };
  const he = {
    /** Fetches and cuts his picture. */
    load: () => loading ??= createJumper().then((made) => { paint = made; }, () => { loading = null; }),
    /** False when his picture is late: the loader then does without him. */
    get here() { return s.on; },
    begin() { waiting?.kill(); waiting = null; gsap.killTweensOf([s, pose]); Object.assign(s, start); Object.assign(pose, STAND); },

    /** Drops onto the number from above. */
    land() {
      if (!paint) return null;
      s.on = true; s.above = innerHeight * 0.75; Object.assign(pose, STAR);
      return gsap.timeline()
        .to(s, { above: 0, duration: 0.36, ease: 'power2.in' }, 0)
        .to(pose, to({ ...STAND, thigh: 20, knee: 16 }, 0.26), 0.1)
        .to(pose, to(CROUCH, 0.09, 'power2.out'), 0.36).add(hear('lands'), 0.35)
        .to(pose, to(STAND, 0.3, 'back.out(1.8)'), 0.46)
        .add(() => he.wait(), 0.77);
    },
    /** Looks down at the number, checks his watch, taps his foot. For as long as it takes. */
    wait() {
      if (!s.on || waiting || s.free) return;
      waiting = gsap.timeline({ repeat: -1 })
        .to(pose, { lean: 13, head: 16, arm: -26, watchArm: -30, duration: 0.26, ease: 'power2.out' }, 0)
        .to(pose, { ...STAND, head: 6, face: -1, watchArm: -66, watchElbow: -88, duration: 0.3, ease: 'power2.inOut' }, 0.8);
      for (let i = 0; i < 4; i++) waiting.add(hear('taps'), 1.31 + i * 0.24).to(pose, { thigh: STAND.thigh + 9, knee: STAND.knee - 5, duration: 0.1, ease: 'power1.out' }, 1.12 + i * 0.24).to(pose, { thigh: STAND.thigh, knee: STAND.knee, duration: 0.1, ease: 'power1.in' }, 1.22 + i * 0.24);
      waiting.to(pose, { ...STAND, duration: 0.3, ease: 'power2.inOut' }, 2.2).to({}, { duration: 0.2 });
    },
    /** Dives, `off` seconds into the timeline. */
    leap(off: number) {
      waiting?.kill(); waiting = null;
      gsap.killTweensOf(pose);
      const h = height();
      return gsap.timeline()
        .to(pose, to({ ...CROUCH, face: 1 }, 0.2), off - 0.24).to(pose, to(REACH, 0.14, 'power3.out'), off - 0.04)
        .add(() => { s.free = true; voice.leap(0.8); }, off).add(hear('scatter', { gain: 0.6 }), off + 0.02).add(hear('tumble', { v: 1, gain: 0.7 }), off + 0.3)
        .to(s, { x: () => innerWidth / 2 - from.x, duration: 0.74, ease: 'sine.inOut' }, off)
        .to(s, { y: -h * 0.34, duration: 0.3, ease: 'power2.out' }, off)
        .to(s, { y: () => innerHeight + h * 0.8 - from.y, duration: 0.46, ease: 'power2.in' }, off + 0.3)
        .to(s, { turn: 180, duration: 0.56, ease: 'sine.inOut' }, off + 0.08)
        .to(s, { size: 0.86, duration: 0.46, ease: 'sine.in' }, off + 0.3)
        .to(pose, to(PIKE, 0.2), off + 0.14)
        .to(pose, to(DIVE, 0.24), off + 0.38);
    },

    /** Into the accident, while the page is being covered. */
    enter(id: SectionId) {
      if (!paint) return null;
      const W = innerWidth, H = innerHeight, side = Math.min(W, H), h = height(), timeline = gsap.timeline();
      Object.assign(s, { on: true, act: true, x: W / 2, y: H / 2 });
      if (id === 'top') {
        // Head over heels down past the falling blocks, to come out above the landing's.
        Object.assign(pose, STAR); Object.assign(s, { y: -h * 0.9, flail: 1, spin: 420, size: 1.1 });
        return timeline.to(s, { y: H + h * 0.8, duration: 0.7, ease: 'sine.in' }, 0.12).add(hear('tumble', { v: 1 }), 0.12).add(hear('place', { pan: -0.4, gain: 1.4 }), 0.24).add(hear('place', { pan: 0.4, gain: 1.4 }), 0.36).add(hear('place', { pan: -0.1, gain: 1.4 }), 0.5).add(hear('thud'), 0.66);
      }
      if (id === 'about') {
        // Out of the air onto the bridge of his own specs, where both eyes find him.
        Object.assign(pose, STAR); Object.assign(s, { soles: true, size: 0.9, y: -h * 0.1, flail: 1 }); GAZE.x = W / 2; GAZE.y = 0;
        return timeline.add(hear('row', { gain: 0.9 }), 0.02).add(hear('plunge', { v: 1 }), 0.16).add(hear('place', { gain: 1.4 }), 0.46).to(s, { y: specs(W, H).bridge, duration: 0.36, ease: 'power2.in' }, 0.24).add(hear('lands', { gain: 0.9 }), 0.59)
          .set(s, { flail: 0 }, 0.6).to(pose, to(CROUCH, 0.07, 'power2.out'), 0.58).to(pose, to({ ...STAND, head: 14 }, 0.16, 'back.out(1.8)'), 0.66);
      }
      if (id === 'skills') {
        // Stuck to the star like a sticker, and turning with it.
        Object.assign(pose, FLAT); Object.assign(s, { size: 0.05, spin: 460 });
        return timeline.to(s, { size: 1.15, duration: 0.4, ease: 'power2.inOut' }, 0.06).add(hear('sticker', { gain: 1.3 }), 0.34).add(hear('twirl'), 0.36);
      }
      if (id === 'work') {
        // Down onto the label, which is already moving.
        Object.assign(pose, STAR); Object.assign(s, { soles: true, y: -h * 0.2, flail: 1 });
        return timeline.to(s, { y: H / 2 - side * LABEL + 3, duration: 0.34, ease: 'power2.in' }, 0.12).add(hear('plunge', { v: 0 }), 0.1).add(hear('lands', { gain: 0.8 }), 0.45).to(s, { flail: 0, run: 1, duration: 0.08 }, 0.42).to(pose, to({ ...STAND, lean: 16, head: 8 }, 0.1), 0.42);
      }
      if (id === 'services') {
        Object.assign(s, { size: 0.001 }); Object.assign(pose, STAND, { head: 4 });
        return timeline.to(s, { size: 1, duration: 0.24, ease: 'back.out(1.7)' }, 0.22).to(s, { frame: 1, duration: 0.01 }, 0.4).add(hear('place'), 0.24).add(hear('grab'), 0.4);
      }
      // The roof he stands on goes up, and does not stop where he would like it to.
      Object.assign(pose, STAND, { head: 14 }); Object.assign(s, { soles: true, size: 0.95, ride: (): [number, number, number] => [0, ROOF.y, 1] });
      return timeline.add(hear('row', { gain: 0.9 }), 0.02).add(hear('row', { gain: 0.9, v: 1 }), 0.22).to(pose, to({ ...CROUCH, arm: 60, watchArm: -60, head: -20 }, 0.2), 0.2).add(hear('plunge', { v: 1 }), 0.34).add(() => { s.y = ROOF.y; s.ride = null; s.soles = false; s.y -= height() * 0.3; s.flail = 1; }, 0.5)
        .to(pose, to(STAR, 0.1), 0.5).to(s, { y: () => -h, turn: 260, duration: 0.3, ease: 'power1.out' }, 0.505).add(hear('flung', { gain: 0.8 }), 0.48);
    },
    /** Out of it. `open` is when the page may start to open. */
    exit(id: SectionId): { timeline: gsap.core.Timeline; open: number } | null {
      if (!s.act) return null;
      const W = innerWidth, H = innerHeight, h = height(), below = H + h, timeline = gsap.timeline();
      /** Lets go of the ground without him jumping on the spot. */
      const lift = () => { if (s.soles) { s.y -= (standing(pose) + MIDDLE) * h * s.size / TALL; s.soles = false; } };
      if (id === 'about') {
        // One look down, and head first into his own eye.
        const { eye } = specs(W, H);
        return { open: 0.2, timeline: timeline.to(pose, to(CROUCH, 0.1, 'power2.out'), 0).add(() => { lift(); }, 0.1).add(hear('flung', { pan: 0.25, gain: 0.8 }), 0.1).to(pose, to(DIVE, 0.14), 0.12).add(hear('plunge', { v: 0, pan: 0.2 }), 0.3)
          .to(s, { x: eye, duration: 0.32, ease: 'sine.out' }, 0.11).to(s, { y: `-=${h * 0.3}`, duration: 0.14, ease: 'power2.out' }, 0.11).to(s, { y: H / 2, duration: 0.2, ease: 'power2.in' }, 0.25)
          .to(s, { turn: 170, duration: 0.3, ease: 'sine.inOut' }, 0.13).to(s, { size: 0.03, duration: 0.26, ease: 'power2.in' }, 0.22) };
      }
      if (id === 'skills') {
        // It lets go of him at full speed.
        return { open: 0.12, timeline: timeline.add(hear('flung', { pan: 0.45 }), 0.16).to(s, { spin: 1100, duration: 0.2, ease: 'power2.in' }, 0).set(s, { flail: 1 }, 0.16)
          .to(s, { x: W + h, duration: 0.62, ease: 'power1.in' }, 0.16).to(s, { y: H * 0.3, duration: 0.26, ease: 'power2.out' }, 0.16).to(s, { y: H * 0.72, duration: 0.36, ease: 'power2.in' }, 0.42)
          .to(s, { size: 1.6, duration: 0.6, ease: 'power1.in' }, 0.16) };
      }
      if (id === 'work') {
        // One wrong step, flat on his back, and round and off with the record.
        return { open: 0.3, timeline: timeline.add(hear('bonk'), 0.18).add(hear('tumble', { v: 0, pan: 0.35 }), 0.26).to(s, { run: 0, duration: 0.06 }, 0.14).to(pose, to(TRIP, 0.12, 'power3.out'), 0.14).add(() => { lift(); s.flail = 1; }, 0.18)
          .to(s, { x: W * 0.5 + Math.min(W * 0.4, h * 1.7), duration: 0.68, ease: 'power1.in' }, 0.2)
          .to(s, { y: `-=${h * 0.16}`, duration: 0.2, ease: 'power2.out' }, 0.2).to(s, { y: below, duration: 0.48, ease: 'power2.in' }, 0.4)
          .to(s, { turn: 560, duration: 0.68, ease: 'power1.in' }, 0.2) };
      }
      if (id === 'services') {
        // Pulled long, pushed flat, and let go.
        return { open: 0.52, timeline: timeline.add(hear('pull'), 0.02).add(hear('squash'), 0.34).add(hear('tumble', { v: 2 }), 0.52).to(pose, to({ arm: 30, watchArm: -34, head: -14 }, 0.12), 0)
          .to(s, { sy: 1.75, sx: 0.62, duration: 0.22, ease: 'power3.inOut' }, 0.02).to(s, { sy: 0.3, sx: 1.9, duration: 0.16, ease: 'power3.in' }, 0.28)
          .set(s, { frame: 0, flail: 1 }, 0.5).to(s, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.3)' }, 0.5).to(pose, to(STAR, 0.12), 0.5)
          .to(s, { y: H * 0.5 - h * 0.75, duration: 0.24, ease: 'power2.out' }, 0.5).to(s, { y: below, duration: 0.46, ease: 'power2.in' }, 0.74)
          .to(s, { turn: -200, duration: 0.66, ease: 'power1.in' }, 0.54) };
      }
      // He is already down there, in the middle of it.
      return { open: 0.02, timeline: timeline.add(hear('row', { gain: 0.8, v: 1 }), 0.06).add(hear('place', { gain: 1.2 }), 0.62) };
    },

    draw(c: CanvasRenderingContext2D, _width: number, _height: number, dt: number) {
      if (!paint || !s.on) return;
      time += dt;
      if (s.act) { accident(c, dt); return; }
      const k = height() * s.size / TALL;
      c.save();
      if (!s.free) {
        const at = perch(), feet = standing(pose) * k, turn = at.turn * 0.5;
        from.x = at.x + feet * Math.sin(turn); from.y = at.y - s.above - feet * Math.cos(turn); from.turn = turn;
        c.translate(from.x, from.y); c.rotate(turn);
      } else {
        c.translate(from.x + s.x, from.y + s.y - 70 * k); c.rotate(from.turn + s.turn * Math.PI / 180); c.translate(0, 70 * k);
      }
      // He looks to the right, over the digits he is waiting for.
      c.scale(-k, k);
      paint(c, pose);
      c.restore();
    }
  };
  return he;
}
