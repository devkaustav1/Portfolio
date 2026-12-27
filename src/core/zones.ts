import { ABOUT, PART2_FALL, SCROLL_CONFIG, SECTION_AT, SERVICES_ARRIVE, SERVICES_STAGES, SHEET, scrollUnit, stageHeight } from '../config/motion';
import { sectionTop } from './smoothScroll';

export type Zone = 'home' | 'fall' | 'about' | 'skills' | 'work' | 'services' | 'contact';

/** Where every part of the page begins, for whatever dresses up for it: the cursor and the sound. `falls` are the ends of the two falls, `chute` is where his parachute opens. */
export function measureZones(calm: boolean): { starts: [number, Zone][]; falls: number[]; chute: number } {
  const stage = stageHeight(), work = sectionTop('work'), services = sectionTop('services');
  if (calm) return { starts: [[0, 'home'], [sectionTop('about'), 'about'], [sectionTop('skills'), 'skills'], [work, 'work'], [services, 'services'], [sectionTop('contact'), 'contact']], falls: [], chute: 0 };
  const pin = services - stage * SERVICES_ARRIVE, sheetEnd = pin + stage * SERVICES_STAGES;
  const jump = scrollUnit() * SCROLL_CONFIG.inkDistanceVh;
  // The second one runs from frame 9 to 182, and his parachute opens in frame 144.
  const unit = scrollUnit(), falls = [jump, unit * SHEET.full, sheetEnd, sheetEnd + stage * PART2_FALL];
  return { falls, chute: sheetEnd + stage * PART2_FALL * (144 - 9) / 173, starts: [[0, 'home'], [jump * 0.5, 'fall'], [falls[1] + unit * .02, 'about'], [unit * (ABOUT.card[0] + .5), 'skills'], [work - scrollUnit() * (SECTION_AT.work - SECTION_AT.skills) * 0.15, 'work'], [pin + stage * 0.35, 'services'], [falls[2] + stage * 0.15, 'fall'], [falls[3], 'contact']] };
}
export const zoneAt = (starts: [number, Zone][], y: number) => { let found: Zone = 'home'; for (const [from, name] of starts) if (y >= from - 2) found = name; return found; };
