import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startControls } from './controls';
import { effects } from './effects';
import { createMusic, type Mix } from './music';
import { soundManager } from './SoundManager';
import { voice } from './voice';
import { measureZones, zoneAt, type Zone } from './zones';

/** The music stays in the background: soft, without its bright top, and the beat is only hinted at. What is heard where: at rest, and what comes in as the visitor moves. In the falls the band stays silent and there is wind. */
type Place = { rest: Mix; move: Mix; /** The room: how much desk, how much hall. */ room: [number, number] };
const place = (level: number, tone: [number, number], rest: [number, number, number, number, number], move: [number, number, number, number, number], room: [number, number]): Place => {
  const mix = ([keys, air, bass, beat, lead]: number[], at: number): Mix => ({ keys, air, bass, beat, lead, tone: tone[at], level });
  return { rest: mix(rest, 0), move: mix(move, 1), room };
};
//                          level  tone            keys air  bass beat lead      moving
const PLACES: Record<Zone, Place> = {
  home: place(0.27, [2600, 5200], [0.9, 0.9, 0.35, 0, 0.45], [0.95, 0.9, 0.6, 0.22, 0.55], [1, 0.12]),
  fall: place(0.26, [900, 1500], [0.55, 1.2, 0, 0, 0], [0.5, 1.3, 0.2, 0, 0], [0.15, 0.9]),
  about: place(0.24, [2600, 5000], [0.9, 0.85, 0.45, 0.1, 0.3], [0.95, 0.85, 0.65, 0.34, 0.4], [1, 0.16]),
  skills: place(0.24, [2300, 4800], [0.9, 0.9, 0.35, 0, 0], [0.9, 0.85, 0.6, 0.3, 0.1], [1, 0.2]),
  work: place(0.24, [2100, 4400], [0.9, 1, 0.35, 0, 0.05], [0.95, 0.9, 0.6, 0.26, 0.1], [0.8, 0.35]),
  services: place(0.25, [2400, 5000], [0.9, 0.9, 0.4, 0, 0.15], [0.95, 0.85, 0.6, 0.3, 0.4], [1, 0.2]),
  contact: place(0.22, [2600, 5000], [1, 1, 0.35, 0, 0.45], [1, 0.95, 0.55, 0.2, 0.55], [0.9, 0.3])
};
const PROJECT = place(0.2, [1700, 3000], [0.9, 1, 0.3, 0, 0.05], [0.95, 1, 0.45, 0.1, 0.08], [0.8, 0.3]);
const between = (a: Mix, b: Mix, t: number): Mix => ({ keys: a.keys + (b.keys - a.keys) * t, air: a.air + (b.air - a.air) * t, bass: a.bass + (b.bass - a.bass) * t, beat: a.beat + (b.beat - a.beat) * t, lead: a.lead + (b.lead - a.lead) * t, tone: a.tone * (b.tone / a.tone) ** t, level: a.level });

/** Ties the sound to the page: music and wind to the place, small sounds to every control. */
export function startSoundscape() {
  const music = createMusic(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, stops: (() => void)[] = [startControls()];
  let menu = false, starts: [number, Zone][] = [], falls: number[] = [], chute = 0, lastY = 0, lastIn = 0, speed = 0, energy = 0, now = '', timer = 0;
  const menuTurned = (event: Event) => { menu = (event as CustomEvent<boolean>).detail; effects.menu(menu); follow(); };

  /** Looks a few times a second where the visitor is. */
  const follow = () => {
    if (!soundManager.isEnabled()) return;
    if (!starts.length) ({ starts, falls, chute } = measureZones(calm));
    const dialog = document.querySelector<HTMLElement>('dialog[open]'), project = !!dialog, y = window.scrollY, zone = zoneAt(starts, y), inside = dialog?.scrollTop ?? 0;
    speed += (Math.abs(y - lastY) / Math.max(1, innerHeight) - speed) * 0.5; lastY = y;
    // The band wakes up within a second and falls asleep slowly: about six seconds after the last movement only the keys are left.
    const stir = Math.min(1, Math.max(speed, Math.abs(inside - lastIn) / Math.max(1, innerHeight)) * 9); lastIn = inside;
    energy = stir > energy ? energy + (stir - energy) * 0.18 : Math.max(0, energy - 0.027);
    const falling = zone === 'fall' && !project && !menu && !document.hidden;
    soundManager.blow(falling);
    // The air and his shirt go with the scrolling. What happens on the way down is in fallSound.ts.
    if (falling) {
      const fast = Math.min(1, speed * 3); soundManager.windForce(fast);
      if (speed > 0.04 && (y < falls[1] - innerHeight * 0.3 || (y > falls[2] && y < chute))) { effects.flutter(fast); if (speed > 0.09) effects.past(fast); }
    }
    const where = `${zone}${menu}${project}${document.hidden}`, key = `${where}${Math.round(energy * 12)}`; if (key === now) return;
    const moved = !now.startsWith(where); now = key;
    const there = project ? PROJECT : PLACES[zone], mix = between(there.rest, there.move, menu ? 0 : energy);
    if (moved) soundManager.room(...there.room);
    music.set({ ...mix, tone: menu ? 620 : mix.tone, level: document.hidden ? 0 : menu ? mix.level * 0.8 : mix.level }, document.hidden || menu ? 0.2 : moved ? 0.9 : 0.45);
  };
  const change = (on: boolean) => { window.clearInterval(timer); now = ''; if (on) { lastY = window.scrollY; follow(); void music.start(); timer = window.setInterval(follow, 160); } else { music.stop(); voice.hush(); } };
  // The page is only measured again when it has changed.
  const forget = () => { starts = []; };
  ScrollTrigger.addEventListener('refresh', forget); window.addEventListener('portfolio-menu', menuTurned); document.addEventListener('visibilitychange', follow);
  stops.push(() => { ScrollTrigger.removeEventListener('refresh', forget); window.removeEventListener('portfolio-menu', menuTurned); document.removeEventListener('visibilitychange', follow); });
  stops.push(soundManager.subscribe(change)); if (soundManager.isEnabled()) change(true);
  return () => { window.clearInterval(timer); music.stop(); soundManager.blow(false); voice.hush(); stops.forEach((stop) => stop()); };
}
