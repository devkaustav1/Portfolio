import { gsap } from 'gsap';
import { ABOUT, SCROLL_CONFIG, SECTION_AT, SHEET, SKILLS_LONG, filmFrame, scrollUnit } from '../config/motion';
import { chord, play, soundFrom } from '../core/effects';
import { opened } from '../core/preload';
import { cutTo, glideTo } from '../core/smoothScroll';
import { guests, toyTable, whenSeen } from '../stage/projector';
import { clamp } from '../stage/space';
import { GROUPS, LEAVE, RISE, SPOTS, groupAt } from '../skills/groups';
import { ALL, KICK, PONG, STACK, createBoard, ways, createSign, type Bit, type Game, type Scene } from './board';
import { standing, type Pose } from './him';
import { GOAL, createKick, readSwipe, type KickEvent } from './kick';
import { sheetAt } from './paper';
import { FIVE, HIS, createPong, type PongEvent, type Stroke } from './pong';
import { HIGH, createStack, type StackEvent } from './stack';
import { createTalk } from './talk';
import { CUES, SHOUT, long, suffer } from './trouble';

/**
 * About: his story in three panels, and every panel is a game. Scrolling goes from one to the next and always comes to rest on one. `kick.ts`, `pong.ts` and `stack.ts` hold the rules, `trouble.ts` what a tall tower does to him, `talk.ts`
 * what he says, `board.ts` and `stadium.ts` draw, and this file has the hands, the sounds and him. Scrolling on draws the camera back until the board is one of the things in Skills.
 */
interface Parts { host: HTMLElement; line: HTMLElement; hint: HTMLElement; words: HTMLElement; tag: HTMLElement }
/** The story, a line or two for each panel. */
export const STORY = ['It began at this table.\nSmall kid, big backhand.', '“Creative mind,” they said.\nSo I went in goal.', 'Now I am a full time\nanalyst, but part time\n*'];
/** What the last one ends with, one after the other. */
const ROLES = ['designer.', 'UI/UX developer.', 'design engineer.', 'problem solver.', 'motion designer.', 'goalkeeper.'], ROLE = 1.9;
const WORDS = ['ABOUT ME', 'KEEPER', 'ANALYST'], CONFETTI = ['#ffd21f', '#ef3f2f', '#ff86b8', '#2f42ff', '#141414'], ROYAL = ['#fffdf7', '#6a35c9', '#ffd21f', '#b99af0', '#fffdf7'];
const NAMES = ['ping', 'football', 'block'] as const, TOPICS = ['pong', 'kick', 'stack'] as const, STEP = ABOUT.stops[1] - ABOUT.stops[0], EDGE = 'SWIPE TO SHOOT - BEND IT - ONE KEEPER - ZERO MERCY - ';

export function createAbout(root: HTMLElement, { host, line, hint, words, tag }: Parts) {
  const table = toyTable(), board = createBoard(table.paper), still = matchMedia('(prefers-reduced-motion: reduce)').matches, touchy = matchMedia('(pointer: coarse)').matches;
  let alive = true, state: 'before' | 'play' | 'card' | 'skills' | 'after' = 'before', active: Game = PONG, /** Where the camera is and where the page has scrolled it. */ at = PONG as number, goal = PONG as number, /** The page: where it was last, when it last moved, and which way. */ was = -1, stirred = 0, way = 1, touching = false, struck = 0, /** Table tennis waits until somebody has the bat. */ taken = false, up = 0, t = 0, born = -1, clip = '', bar = 0, paused = false, k = 0, said = '', aiming = false, shotYet = false, hinted = 0, cup = 0, quake = 0, wound = 0, cue = 0, shout = 0, edge = EDGE, idle = 6, /** Which of his jobs the last panel names, and since when. */ role = 0, turn = 0, perfect = 0, tired = 0, skip = false;
  const told = new Set<Game>(), hop = [0, 0, 0, 0, 0], jump = [0, 0, 0, 0, 0], signs = WORDS.map(() => createSign(() => board.L.tall)), him: Pose[] = ALL.map(standing), mouse = { x: 0, y: 0, on: false }, card = { x: 0, y: 0, w: 1, turn: -.42 };
  const talk = createTalk(root, () => play('says', { gain: .28, gap: 500 })), swipe = { on: false, id: 0, path: [] as [number, number, number][], power: 0 }; let hand: [number, number, number][] = [];
  let bits: Bit[] = [], back = 0, cupped = 0, shaken = 0; const stood = () => Math.max(0, up - 6);
  const grab = { on: false, touch: false, x: 0, y: 0, vx: 0, vy: 0, shaken: 0, way: 0, dizzy: 0, fall: 0 };

  /* ---- What happens, and how it sounds ---- */
  const burst = (game: Game, y: number, z: number, n: number, x = 0) => { if (still) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 80 + 260 * Math.random(); bits.push({ game, x: x + Math.cos(a) * 120, y, z, vx: Math.cos(a) * s, vy: 240 + 330 * Math.random(), vz: Math.sin(a) * s * .6 + 60, a, w: 4 + 9 * Math.random(), colour: (game === KICK ? ROYAL : CONFETTI)[i % 5] }); } if (bits.length > 260) bits = bits.slice(-260); };
  /** Says something on the sign for a while, and then what stands there otherwise. */
  const cry = (game: Game, text: string, long = 1.25) => { signs[game].set(text); if (game === active) back = long; };
  const rest = (game: Game) => game === PONG && pong.score[0] + pong.score[1] ? `${pong.score[0]}:${pong.score[1]}` : game === STACK && stack.level ? String(stack.level) : WORDS[game];
  const tell = () => {
    const text = active === KICK ? kick.shots.length ? `${kick.shots.filter(Boolean).length} in. ${5 - kick.shots.length} to go.` : 'Swipe to shoot. Bend it, too.' : active === PONG ? pong.score[0] + pong.score[1] ? `You ${pong.score[0]}, me ${pong.score[1]}. First to ${FIVE}.` : touchy ? 'Slide to play. Flick up to smash.' : 'Flick up to smash, down for backspin.' : stack.level ? stack.phase === 'trouble' ? stack.level >= 30 ? 'All thirty delivered. So is he.' : 'Poor guy.' : stack.level % 5 === 4 ? 'One more, and he is in trouble.' : `Something happens at ${Math.floor(stack.level / 5) * 5 + 5}. Best: ${stack.best} of 30.` : `${touchy ? 'Tap' : 'Click'} to drop. Every fifth one hurts him.`;
    if (hint.textContent !== text) hint.textContent = text;
  };
  const kick = createKick((event: KickEvent, force: number) => {
    if (event === 'bounce') { play('turf', { gain: .25 + .75 * force, rate: 1.06 - .12 * force, pan: kick.ball.x / 400, gap: 40 }); return; }
    if (event === 'shot') { shotYet = true; talk.hush(); play('football', { gain: .55 + .45 * force, rate: .92 + .16 * force, gap: 40 }); play('throw', { gain: .3 * force, wait: .04, gap: 60 }); return; }
    if (event === 'ready') { edge = EDGE; cup = 0; if (!kick.shots.length) play('whistle', { gain: .6 }); talk.say('kick', false, .4); tell(); return; }
    const pan = clamp(kick.ball.x / 400, -1, 1), bent = Math.abs(kick.bend) > 38;
    if (event === 'goal') { cry(KICK, 'GOAL!', 1.6); edge = 'GOAL! '; burst(KICK, 170, GOAL.z, 46); signs[KICK].hop(3); play('net', { gain: .7 + .3 * force, pan }); chord('bar', 2, 5, { gain: .5, step: .075, wait: .1 }); play('confetti', { gain: .5, wait: .12, gap: 300 }); talk.say(bent ? 'bent' : 'goal', false, .85); }
    if (event === 'saved') { cry(KICK, 'SAVED!'); play('foam', { gain: 1, pan }); play('bonk', { gain: .3 }); talk.say('saved', false, .85); }
    if (event === 'post') { cry(KICK, 'POST!'); quake = 5; play('clang', { gain: .6 + .4 * force, pan }); talk.say('post', false, .85); } if (event === 'wide') { cry(KICK, 'OVER!'); play('past', { gain: .5, gap: 200 }); talk.say('wide', false, .8); }
    if (event === 'won') { cry(KICK, 'YOU WIN', 3.2); edge = 'CAMPEONES - '; cup = 1; burst(KICK, 210, GOAL.z + 40, 80); chord('bell', 3, 5, { gain: .4, wait: .5, step: .11 }); talk.say('won', true); } if (event === 'lost') { cry(KICK, 'I WIN!', 3.2); talk.say('lost', true); }
    if (kick.shots.length) jump[kick.shots.length - 1] = 190; tell();
  });
  const pong = createPong((event: PongEvent, how: Stroke) => {
    if (active !== PONG || state !== 'play') return; const spun = how === 'top' || how === 'back' || Math.abs(pong.ball.bend) > 60, pan = clamp(pong.ball.x / 300, -1, 1);
    if (event === 'mine') { struck = performance.now(); if (how === 'smash') { play('smash', { gain: 1, pan, gap: 30 }); quake = 4; cry(PONG, 'SMASH!', 1.1); talk.say('smash', false, .6); } else { play('ping', { gain: .75, pan, gap: 30 }); if (spun) { play('brushed', { gain: .9, pan, gap: 30 }); talk.say('spun', false, .25); } } if (pong.rally === 12) talk.say('rally', false, .9); }
    if (event === 'his') play('ping', { gain: .5, rate: .88, pan: pong.he.x / 300, gap: 30 }); if (event === 'bounce') play('ping', { gain: how === 'smash' ? .5 : how === 'pop' ? .16 : .28, rate: 1.24, pan, gap: 30 }); if (event === 'net') play('foam', { gain: .5 });
    if (event === 'point' || event === 'lost') { cry(PONG, rest(PONG), 0); signs[PONG].hop(2); if (event === 'point') { burst(PONG, 120, -120, 16); chord('bar', 2, 3, { gain: .45, step: .07 }); talk.say('point', false, .6); } else talk.say('mine', false, .6); }
    if (event === 'won') { cry(PONG, 'YOU WIN', 2.9); burst(PONG, 200, -160, 70); chord('bell', 3, 5, { gain: .4, wait: .3, step: .11 }); talk.say('won', true); } if (event === 'over') { cry(PONG, 'I WIN!', 2.9); talk.say('mine', true); } tell();
  });
  const stack = createStack((event: StackEvent) => {
    const n = stack.level;
    if (event === 'drop') { cry(STACK, rest(STACK), 0); play('block', { gain: .8, gap: 30 }); if (n % 5 === 4) talk.say(`before${n + 1}` as 'before5', true); else if (n % 5) talk.say('stack', false, .18); } if (event === 'perfect') { perfect = stack.row; play('bar', { v: Math.min(9, stack.row + 1), gain: .7, gap: 20 }); burst(STACK, (n + 2) * HIGH, 20, 12); him[STACK].squash = .16; talk.say('tidy', false, .3); }
    if (event === 'cut') { play('drop', { gain: .4, gap: 60 }); talk.say('cut', false, .25); } if (event === 'miss') { cry(STACK, 'OOPS', 2.2); play('tumble', { gain: .6 }); talk.say('miss', true); } if (event === 'ready') { signs[STACK].set(rest(STACK)); if (!n) wound = 0; }
    if (event === 'trouble') { cue = shout = 0; talk.hush(); } if (event === 'over it') { wound = n; talk.say(`after${n}` as 'after5', true); } tell();
  }, long);

  /* ---- Where everything is ---- */
  const layout = (force = false) => {
    if (!table.into(host) && !force && bar === words.offsetTop) return false; bar = words.offsetTop; const { W, H } = table, under = H >= 480 && W < H * 1.45, low = parseFloat(getComputedStyle(words).paddingBottom) || 0;
    board.layout(W, H, low, under ? words.offsetTop + words.offsetHeight - low + 18 : H < 480 ? 44 : 84, under || H < 480 ? 0 : words.offsetLeft + parseFloat(getComputedStyle(words).fontSize) * 12.3 + 16);
    return true;
  };
  /** Glides to a game, or past the row to what comes before and after it. */
  const go = (game: number) => glideTo(scrollUnit() * (game < 0 ? SHEET.from - .3 : game >= ALL.length ? SECTION_AT.skills : ABOUT.stops[game]), .9);
  const choose = (game: Game, quiet = false) => {
    if (game === active) return; drop(); talk.hush(); signs[active].set(WORDS[active] === signs[active].text ? WORDS[active] : rest(active)); active = game; back = 0; aiming = false; if (!quiet) { play('turnover', { gain: .7 }); play(NAMES[game], { gain: .6, wait: .12 }); } if (game === PONG) { pong.reset(); taken = false; } signs[game].set(rest(game)); signs[game].hop(1.5);
    write(game); idle = told.has(game) ? 3 : 1.1; tell(); label();
  };
  /** The page scrolls, the camera goes along the row. Whoever stops between two games comes to rest on the one he was heading for; the page follows unseen. */
  const travel = (y: number) => {
    const now = performance.now(), last = ALL.length - 1, pos = clamp((y - ABOUT.stops[0]) / STEP, 0, last), i = Math.min(last - 1, Math.floor(pos)), f = pos - i, q = clamp((f - .1) / .8); if (Math.abs(y - was) > 1e-5) { if (was >= 0) way = Math.sign(y - was); was = y; stirred = now; }
    goal = i + q * q * (3 - 2 * q); const near = Math.round(goal) as Game; if (Math.abs(goal - active) > .55 || k > 0) choose(near, k > 0 || born <= .3);
    if (!touching && now - stirred > 300 && state === 'play' && f > .008 && f < .992) { const to = i + (way > 0 ? f > .12 ? 1 : 0 : f < .88 ? 0 : 1); was = ABOUT.stops[to]; goal = to; cutTo(scrollUnit() * was); }
  };
  /** For whoever plays with the keys: Enter does what the game is about. */
  const act = () => { taken = true; if (active === STACK) stack.drop(); else if (active === KICK) { const s = kick.keeper.x > 0 ? -1 : 1; kick.shoot(s * (140 + 30 * Math.random()), 30 + Math.random() * 90, -s * 60 * Math.random(), .6 + .25 * Math.random()); } else pong.swing(0, pong.ball.y > 124 ? 900 : 420); };

  /* ---- Hands ---- */
  const spot = (event: { clientX: number; clientY: number }) => { const box = root.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top] as const; }, playing = () => state === 'play' && !paused && born > .8 && clip === 'none';
  const depth = (game: Game) => him[game].z, onHim = (x: number, y: number) => { const p = him[active], m = board.seen(active, p.x, p.y + 74, p.z); return Math.abs(x - m[0]) < 33 * m[2] && Math.abs(y - m[1]) < 68 * m[2]; };
  /** The story comes up line by line, and the one before goes up and away. */
  function write(game: Game) {
    line.querySelectorAll('.is-gone').forEach((el) => el.remove()); const old = line.firstElementChild; role = 0; turn = -.9;
    if (old) { old.classList.add('is-gone'); window.setTimeout(() => old.remove(), 450); }
    const now = document.createElement('span'); now.className = 'about-say'; now.append(...STORY[game].split('\n').map((row, i) => { const mask = document.createElement('span'), text = document.createElement('i'); mask.style.setProperty('--i', String(i)); if (row === '*') mask.className = 'about-role'; text.textContent = row === '*' ? ROLES[0] : row; mask.append(text); return mask; })); line.append(now);
  }
  /** Only one of the things he is at a time: the next one pushes it up and out. */
  const roll = (dt: number) => {
    if ((turn += dt) < ROLE) return; const mask = line.querySelector('.about-say:not(.is-gone) .about-role'); turn = 0; if (!mask) return; role = (role + 1) % ROLES.length;
    mask.querySelector('.is-out')?.remove(); mask.lastElementChild!.className = 'is-out'; const next = document.createElement('i'); next.className = 'is-next'; next.textContent = ROLES[role]; mask.append(next);
  };
  const label = () => { const word = !mouse.on || !playing() || swipe.on ? '' : grab.on ? 'Shake' : aiming && onHim(mouse.x, mouse.y) ? 'Shake me' : active === KICK && kick.phase === 'aim' && nearBall(mouse.x, mouse.y, 1.5) ? 'Swipe' : active === STACK && aiming && stack.phase === 'play' ? 'Drop' : ''; if (word === said) return; said = word; window.dispatchEvent(new CustomEvent('cursor-label', { detail: word })); };
  const nearBall = (x: number, y: number, more: number) => { const b = board.seen(KICK, kick.ball.x, kick.ball.y, kick.ball.z); return Math.hypot(x - b[0], y - b[1]) < Math.max(34, 30 * b[2]) * more; }, drop = () => { swipe.on = false; swipe.path = []; };
  const busy = (target: EventTarget | null) => !!(target as Element | null)?.closest?.('a, button');
  const point = (x: number, y: number) => {
    mouse.x = x; mouse.y = y; aiming = true; const now = performance.now(), last = hand[hand.length - 1]; if (last && now - last[2] < 1) hand.pop(); hand.push([x, y, now]); hand = hand.filter((o) => now - o[2] < 70);
    if (active === PONG) {
      taken = true; // The bat is where the hand is, 95 above the ground; a finger would hide it, so there it is a little further up.
      const [X, Z] = board.w.floor(x, grab.touch ? y - 44 : y, 95), old = hand[0]; pong.point(X - board.offset(PONG), Z); if (now - old[2] > 12) { const q = 1000 / (now - old[2]) / board.L.u; pong.swing((x - old[0]) * q, (old[1] - y) * q); }
    }
    if (swipe.on) { swipe.path.push([x, y, now]); if (swipe.path.length > 160) swipe.path.splice(1, 1); const shot = readSwipe(swipe.path, board.seen(KICK, kick.ball.x, kick.ball.y, kick.ball.z), board.L.u, (a, b) => board.wall(KICK, a, b, GOAL.z)); swipe.power = shot ? shot.power : 0; }
  };
  const down = (event: PointerEvent) => {
    if (event.button || !playing() || busy(event.target)) return; const [x, y] = spot(event); soundFrom(event.clientX); mouse.on = true; hand = []; grab.touch = event.pointerType === 'touch'; point(x, y); tired = 0;
    if (onHim(x, y) && !(active === KICK && kick.phase !== 'aim') && !(active === STACK && stack.phase === 'trouble')) { const [X, Y] = board.wall(active, x, y, depth(active)); Object.assign(grab, { on: true, touch: event.pointerType === 'touch', x: X, y: Y - him[active].y, vx: 0, vy: 0, shaken: 0, way: 0, fall: 0 }); try { root.setPointerCapture(event.pointerId); } catch { /* it is gone already */ } play('grab', { gain: .6 }); talk.say('free', false, .5); label(); return; }
    // A mouse may set off anywhere in front of the goal, a finger only from the ball: elsewhere it scrolls the page.
    if (active === KICK) { if (kick.phase === 'aim' && nearBall(x, y, grab.touch ? 2.1 : 5)) { Object.assign(swipe, { on: true, id: event.pointerId, path: [[x, y, performance.now()]], power: 0 }); play('touch', { gain: .5 }); try { root.setPointerCapture(event.pointerId); } catch { /* it is gone already */ } } } else if (active === STACK && event.pointerType !== 'touch') stack.drop(); label();
  };
  const move = (event: PointerEvent) => { const [x, y] = spot(event); mouse.on = event.pointerType === 'mouse' ? !busy(event.target) : mouse.on; if (!playing()) { label(); return; } tired = 0; point(x, y); if (!mouse.on) aiming = false; label(); };
  const freeHim = () => { if (!grab.on) return; grab.on = false; grab.fall = 0; play('snap', { gain: .5 }); label(); };
  const release = (event?: Event) => { freeHim(); if (swipe.on) { const { path } = swipe; drop(); if (event?.type === 'pointerup' && playing()) shootFrom(path); } if ((event as PointerEvent)?.pointerType === 'touch') { mouse.on = false; aiming = false; } label(); };
  const shootFrom = (path: [number, number, number][]) => { path[path.length - 1][2] = Math.max(path[path.length - 1][2], performance.now() - 60); const shot = readSwipe(path, board.seen(KICK, kick.ball.x, kick.ball.y, kick.ball.z), board.L.u, (a, b) => board.wall(KICK, a, b, GOAL.z)); if (shot) kick.shoot(shot.x, shot.y, shot.bend, shot.power); else { hinted = 0; shotYet = false; } };
  const leave = (event: Event) => { if ((event as PointerEvent).pointerType !== 'mouse') return; mouse.on = false; aiming = false; label(); };
  let from = [0, 0, 0], onBat = false, mine = false;
  /** A finger beside the bat takes it, everywhere else on the table it may just as well want to scroll. */
  const start = (event: TouchEvent) => { touching = true; const { clientX, clientY } = event.touches[0], top = root.getBoundingClientRect().top, m = board.seen(PONG, pong.me.x, pong.me.y, pong.me.z); from = [clientX, clientY, performance.now()]; mine = false; onBat = active === PONG && Math.hypot(clientX - m[0], clientY - top - 30 - m[1]) < 58; };
  /** A finger that goes straight up or down scrolls the page, as everywhere, unless it has hold of the ball, of him, or of the bat. */
  const finger = (event: TouchEvent) => { if (!event.cancelable || event.touches.length > 1) return; const dx = Math.abs(event.touches[0].clientX - from[0]), dy = Math.abs(event.touches[0].clientY - from[1]); if (grab.on || swipe.on || active === PONG && playing() && (mine || onBat || dx > dy)) { mine = active === PONG; event.preventDefault(); } };
  /** And whoever wiped with the bat but hit nothing wanted to go on, too. */
  const lift = (event: TouchEvent) => { touching = event.touches.length > 0; stirred = performance.now(); const o = event.changedTouches[0], dx = o.clientX - from[0], dy = o.clientY - from[1]; if (mine && !grab.on && active === PONG && struck < from[2] && stirred - from[2] < 1000 && Math.abs(dy) > 90 && Math.abs(dy) > Math.abs(dx) * 2) /* Afterwards: the page's own scrolling stops every glide when a finger leaves. */ window.setTimeout(() => { if (alive) go(dy < 0 ? 1 : -1); }); mine = false; };
  const click = (event: MouseEvent) => {
    if (busy(event.target)) return; if (state === 'card' || state === 'skills') { const m = card, h = m.w * .36; if (k >= 1 && Math.abs(event.clientX - m.x) < m.w / 2 && Math.abs(event.clientY - m.y) < h / 2) { play('turnover', { gain: .8 }); go(active); } return; }
    if (playing() && active === STACK && (event as PointerEvent).pointerType === 'touch' && !grab.dizzy) stack.drop();
  };
  const arrow = (event: KeyboardEvent) => {
    if (!playing() || event.ctrlKey || event.metaKey || event.altKey || (event.target as Element)?.closest?.('input, textarea, dialog')) return; if (event.key === 'Enter' && !event.repeat && !(event.target as Element)?.closest?.('a, button')) { act(); return; } const way = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0; if (way) { event.preventDefault(); if (!event.repeat) go(active + way); return; }
    // Without a mouse: a and d move the bat, w hits over the ball and s under it.
    if (active === PONG) { const key = event.key.toLowerCase(); if ('adws'.includes(key)) taken = true; if (key === 'a' || key === 'd') pong.point(pong.me.x + (key === 'a' ? -80 : 80), pong.me.z); if (key === 'w') pong.swing(0, pong.ball.y > 124 ? 900 : 450); if (key === 's') pong.swing(0, -420); }
  };

  /* ---- He himself ---- */
  function live(dt: number) {
    for (const game of ALL) {
      const p = him[game], on = game === active; if (!on && Math.abs(ways(at, game)) > .98 && k === 0) continue; p.wears = game === KICK ? 'kit' : game === STACK ? 'shift' : 'work';
      const look = (x: number, y: number) => { const q = 1 - Math.exp(-dt * 14); p.look[0] += (clamp(x, -1, 1) - p.look[0]) * q; p.look[1] += (clamp(y, -1, 1) - p.look[1]) * q; };
      let x = 0, y = 0, lean = 0, mood: Pose['mood'] = 'calm', hands: Pose['hands'] = [[-42, 50, 16], [42, 50, 16]], swing = 0; p.z = 0;
      if (game === KICK) {
        const o = kick.keeper, reach = o.reach; x = o.x; y = o.y; lean = o.lean; p.z = GOAL.z + 14; p.holds = 'gloves'; mood = kick.phase === 'after' ? kick.last === 'goal' ? 'beaten' : 'happy' : 'calm'; const s = Math.sign(o.lean) * -1 || 1, l = 62 + 52 * reach; swing = Math.sin(t * 5) * .1;
        hands = reach > .04 ? [[-44 + (s > 0 ? 60 : -6) * reach, l + (s > 0 ? 26 : 12) * reach, 22], [44 + (s > 0 ? 6 : -60) * reach, l + (s > 0 ? 12 : 26) * reach, 22]] : [[-46, 66 + Math.sin(t * 5.2) * 5, 20], [46, 66 - Math.sin(t * 5.2) * 5, 20]];
        if (mood === 'happy') hands = [[-44, 118 + Math.sin(t * 16) * 9, 12], [44, 118 - Math.sin(t * 16) * 9, 12]]; look((kick.ball.x - x) / 150, kick.phase === 'aim' ? -.55 : (kick.ball.y - 105) / 60);
      } else if (game === PONG) {
        x = pong.he.x - 40; p.z = HIS - 24; p.holds = 'bat'; const hit = Math.max(0, 1 - pong.he.hit / .28); swing = -1.1 * hit; lean = clamp((pong.ball.x - pong.he.x) * -.0016, -.16, .16); hands = [[-40, 52, 10], [44, 92 + 6 * hit, 22 + 14 * hit]]; mood = pong.phase === 'done' ? signs[PONG].text === 'YOU WIN' ? 'beaten' : 'happy' : 'calm'; look((pong.ball.x - x) / 130, clamp((pong.ball.y - 130) / 60 - .3, -1, 1));
      } else {
        x = board.L.tall ? -168 : -236; p.z = 30; y = stood(); p.holds = 'nothing'; const n = stack.level, sore = stack.phase === 'trouble'; p.hat = sore && n === 5 && stack.show > .62 || (wound === 5 && !(sore && stack.show > .95)) || sore && n === 30 && stack.show > .92 && stack.show < 2.14 ? 'pot' : n === 30 && sore && stack.show > 7.6 ? 'crown' : sore && (n > 5 || stack.show > .62) ? 'none' : 'hard'; p.hurt = wound >= 20 ? 2 : wound >= 15 ? 1 : 0; p.soot = sore && (n === 25 && stack.show > 2.4 || n === 30 && stack.show > 7) || wound === 25 && !sore;
        if (sore && k === 0) { quake = suffer(n, stack.show, p, x, y); continue; } p.hide = false; const high = stack.row > 0 && stack.since < 1.1, over = stack.phase === 'over'; mood = over ? 'beaten' : high ? 'happy' : 'calm'; const w = Math.sin(t * 15) * 8; hands = over ? [[-24, 100, 30], [24, 100, 30]] : high ? [[-44, 120 + w, 8], [44, 120 - w, 8]] : [[-42, 50, 14], [38, 60 + 3 * Math.sin(t * 3), 24]]; look((stack.next.x - x) / 260, (stack.tower.length * HIGH - y - 100) / 90); if (!over && !high && stack.level % 5 === 4) { hands = [[-34, 104 + w * .4, 24], [34, 104 - w * .4, 24]]; look(0, 1); } if (high && stack.since < .8) y += Math.abs(Math.sin(stack.since * 8)) * 16;
      }
      if (on && (grab.on || grab.dizzy > 0 || grab.fall > 0)) held(p, dt, x, y); else { const q = 1 - Math.exp(-dt * 24); p.x += (x - p.x) * q; p.y += (y - p.y) * q; p.lean += (lean - p.lean) * q; p.tilt += (-lean * .45 - p.tilt) * q; p.spin *= 1 - q; p.mood = mood; const ease = 1 - Math.exp(-dt * 18); hands.forEach((h, i) => h.forEach((v, j) => { p.hands[i][j] += (v - p.hands[i][j]) * ease; })); p.swing += (swing - p.swing) * ease; }
      p.squash *= Math.exp(-dt * 9);
    }
  }
  /** In somebody's hand: he dangles, and too much of it goes to his head. */
  function held(p: Pose, dt: number, x: number, y: number) {
    if (grab.on) {
      const [X, Y] = board.wall(active, mouse.x, mouse.y, p.z), nx = clamp(X, -300, 300), ny = clamp(Y - grab.y, 0, 210), was = p.x; p.x += (nx - p.x) * (1 - Math.exp(-dt * 30)); p.y += (ny - p.y) * (1 - Math.exp(-dt * 30)); const v = (p.x - was) / Math.max(dt, .001); grab.vx += (v - grab.vx) * .3; p.lean += (clamp(-grab.vx * .0011, -.9, .9) - p.lean) * (1 - Math.exp(-dt * 12)); p.tilt = -p.lean * .8;
      const way = Math.abs(grab.vx) > 150 ? Math.sign(grab.vx) : grab.way; if (way !== grab.way) { grab.shaken += grab.way ? 1 : 0; grab.way = way; } grab.shaken = Math.max(0, grab.shaken - dt * .8); p.look[0] = clamp(-grab.vx / 300, -1, 1); p.look[1] = .5; p.mood = grab.dizzy > 0 ? 'dizzy' : 'calm'; const w = Math.sin(t * 22) * 12; p.hands[0] = [-50, 96 + w, 10]; p.hands[1] = [50, 96 - w, 10];
      if (grab.shaken > 4.5 && grab.dizzy <= 0) { grab.dizzy = 3.8; grab.shaken = 0; cry(active, 'DIZZY!', 3.4); talk.say('dizzy', true); kick.stun(4); pong.stun(4); play('twirl', { gain: .8 }); play('ouch', { gain: .5, wait: .1, gap: 500 }); }
      if (grab.dizzy > 0) { grab.dizzy = Math.max(1.6, grab.dizzy); p.spin += dt * 11; } return;
    }
    if (p.y > y + .5) { grab.fall += dt * 1900; p.y = Math.max(y, p.y - grab.fall * dt); if (p.y <= y) { p.squash = -.3; play('thud', { gain: .5 }); } } else p.y += (y - p.y) * (1 - Math.exp(-dt * 9));
    if (grab.dizzy > 0) { grab.dizzy -= dt; const q = Math.min(1, grab.dizzy / .8); p.mood = 'dizzy'; p.spin += dt * 11 * q; p.lean = Math.sin(t * 5.4) * .16 * q; p.tilt = Math.sin(t * 7) * .2 * q; const w = Math.sin(t * 8) * 6; p.hands[0] = [-52, 74 + w, 12]; p.hands[1] = [52, 74 - w, 12]; if (grab.dizzy <= 0) { p.spin = ((p.spin + Math.PI) % (Math.PI * 2)) - Math.PI; } return; }
    grab.fall = p.y > y + .5 ? grab.fall : 0; p.x += (x - p.x) * .1;
  }

  /** The words are on the sheet, too: they come up with it. */
  const label0 = root.querySelector<HTMLElement>('.about-label')!, print = ({ s, x, y }: { s: number; x: number; y: number }, W: number, H: number) => {
    for (const el of [words, label0]) el.style.transform = s >= 1 ? '' : `translate(${(x + (el.offsetLeft - W / 2) * s - el.offsetLeft).toFixed(1)}px,${(y + (el.offsetTop - H / 2) * s - el.offsetTop).toFixed(1)}px) scale(${s.toFixed(4)})`;
  };

  /* ---- Every picture ---- */
  function enter(now: typeof state) {
    if (now === state) return; const was = state; state = now; const off = now === 'before' || now === 'after'; root.style.visibility = off ? 'hidden' : 'visible'; root.classList.toggle('is-card', now === 'card' || now === 'skills'); root.classList.toggle('is-play', now === 'play'); root.inert = now !== 'play';
    const page = document.querySelector<HTMLElement>('.skills-layer'); if (page) page.style.visibility = now === 'card' || now === 'skills' ? 'visible' : 'hidden';
    if (off) { table.rest(host); born = now === 'before' ? -1 : 99; if (born > 0) signs.forEach((o, i) => { if (!o.text) o.set(WORDS[i]); }); else { root.classList.remove('is-in'); signs.forEach((o) => { o.set(''); o.settle(); }); } } if (now !== 'play') { release(); talk.hush(); mouse.on = false; if (stack.phase === 'trouble') { stack.reset(); wound = 0; tell(); } label(); } else if (was === 'card') { pong.reset(); taken = false; }
    if (was === 'play' && now === 'card') { back = 0; signs.forEach((o, i) => o.set(WORDS[i])); }
  }
  function tick(_: number, delta: number) {
    if (document.hidden) return; const y = scrollY / scrollUnit(), span = ABOUT.card[1] - ABOUT.card[0]; k = clamp((y - ABOUT.card[0]) / span);
    if (y < SHEET.from) { enter('before'); return; } if (y > SECTION_AT.work + .02) { enter('after'); return; }
    const clock = Math.max(0, (y - SECTION_AT.skills) / SKILLS_LONG * 11.6), H = root.clientHeight, W = root.clientWidth, unit = H / 900, tall = W < H * .8, wide = tall ? W * .43 : Math.min(W * .37, 640 * unit), q = clock - .17 * Math.sin(clock * 2.25), rise = groupAt(GROUPS[0].at, clock), top = tall ? H * (SPOTS[4][0][1] + rise * (rise > 0 ? RISE : LEAVE)) : 270 * unit - q * 218 * unit, gone = k >= 1 && top + wide * .3 < -30;
    travel(y); enter(k ? gone ? 'skills' : 'card' : 'play'); const dt = Math.min(.045, delta / 1000), sheet = y >= SHEET.full ? 1 : clamp((filmFrame(y - SCROLL_CONFIG.inkDistanceVh) - 288) / 9.6), page = sheetAt(sheet, W, H); if (page.clip !== clip) { clip = page.clip; root.style.clipPath = clip; print(page, W, H); }
    layout(); if (paused) return; const loading = document.documentElement.classList.contains('is-loading');
    if (!loading) { if (born < 0) { born = 0; idle = 1.4; signs.forEach((o, i) => { o.set(WORDS[i], .12); }); tell(); play('flap', { gain: .5 }); } root.classList.add('is-in'); born += dt; }
    // Whoever does nothing for a while, or whose computer is slow, gets every second picture; nobody sees the difference at rest.
    tired += dt; skip = !skip && tired > 6 && active === KICK && kick.phase === 'aim' && state === 'play' && !grab.dizzy && delta < 9;
    t += dt; at += (goal - at) * (1 - Math.exp(-dt * 11)); if (Math.abs(at - goal) < .001) at = goal; up += ((active === STACK ? Math.max(0, stack.tower.length - 5) * HIGH : 0) - up) * (1 - Math.exp(-dt * 4));
    if (state === 'play' && born > 0) {
      if (active === STACK) roll(dt);
      if (active === KICK) kick.step(dt); if (active === PONG && born > .8 && taken) for (let i = 0; i < 2; i++) pong.step(dt / 2); if (active === STACK) stack.step(dt);
      if (back > 0 && (back -= dt) <= 0) signs[active].set(rest(active));
      if (active === STACK && stack.phase === 'trouble') trouble();
      if ((idle -= dt) < 0) { idle = 7 + Math.random() * 7; if (!swipe.on && !(active === STACK && stack.phase !== 'play') && !(active === KICK && kick.phase !== 'aim')) { talk.say(TOPICS[active], !told.has(active), .75, !told.has(active)); told.add(active); } }
      const p = him[active], m = board.seen(active, p.x + 34, p.y + 132, p.z); talk.step(dt, m[0], Math.max(96, m[1]), table.W);
    }
    if (state !== 'skills') {
      live(dt); signs.forEach((o) => o.step(Math.min(dt, .034))); jump.forEach((_v, i) => { jump[i] -= 900 * dt; hop[i] = Math.max(0, hop[i] + jump[i] * dt); if (!hop[i]) jump[i] = 0; });
      for (const o of bits) { o.vy -= 620 * dt; const d = Math.exp(-dt * 1.6); o.vx *= d; o.vy *= Math.exp(-dt * .9); o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * d * dt; o.a += o.w * dt; } bits = bits.filter((o) => o.y > 0);
    }
    hinted += ((active === KICK && !shotYet && kick.phase === 'aim' && !swipe.on && born > 1.6 && Math.abs(at - KICK) < .02 ? 1 : 0) - hinted) * (1 - Math.exp(-dt * 5)); cupped += (cup - cupped) * (1 - Math.exp(-dt * 6)); if (!(active === STACK && stack.phase === 'trouble')) { shaken += dt; quake *= Math.exp(-dt * 9); }
    card.x = tall ? W * (.5 + SPOTS[4][0][0]) : W / 2 - 372 * (W / H / 1.6) * unit; card.y = top; card.w = wide; card.turn = -.4 + .1 * Math.sin(t * .8);
    if (skip) return; table.draw(() => {
      const s: Scene = { t, at, up, k, card, sheet: page, born: k ? 99 : born, kick, pong, stack, him, signs, bits, active, hop, swipe: swipe.on && swipe.path.length > 1 ? swipe : null, hint: hinted, cup: cupped, words: edge, quake: active === STACK && stack.phase === 'trouble' ? quake : quake * Math.sin(shaken * 70), stand: stood() };
      if (k > .25 || state === 'skills') { if (state === 'card') { board.aim(s); board.draw(s); } guests.draw?.(board.apart, t); } else { board.aim(s); board.draw(s); }
    }, dt);
    words.style.opacity = String(1 - clamp(k / .1)); const shown = state === 'card' ? clamp((k - .88) / .12) : 0; tag.style.opacity = String(shown); if (shown) tag.style.transform = `translate3d(${card.x.toFixed(1)}px,${(card.y + wide * (tall ? .25 : .23)).toFixed(1)}px,0) translate(-50%,-50%)`;
  }

  /** Plays what belongs to the trouble he is in. */
  function trouble() {
    const n = stack.level, now = stack.show, cues = CUES[n], shouts = SHOUT[n]; while (cue < cues.length && now >= cues[cue][0]) { const [, name, gain] = cues[cue++]; play(name, { gain, gap: 0, pan: -.2 }); if (n === 25 && name === 'confetti' || n === 30 && name === 'confetti') burst(STACK, stood() + (n === 30 ? 330 : 420), 40, n === 30 ? 110 : 40, n === 30 ? 0 : -200); }
    while (shout < shouts.length && now >= shouts[shout][0]) { signs[STACK].set(shouts[shout++][1]); signs[STACK].hop(2); back = 0; if (n === 30 && shout === shouts.length) chord('bell', 3, 6, { gain: .4, step: .11 }); }
  }
  const menu = (event: Event) => { paused = (event as CustomEvent<boolean>).detail; if (paused) release(); };
  const on: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [[root, 'pointerdown', down as EventListener], [root, 'pointermove', move as EventListener], [root, 'pointerup', release], [root, 'pointercancel', release], [root, 'pointerleave', leave], [root, 'touchstart', start as EventListener, { passive: true }], [root, 'touchmove', finger as EventListener, { passive: false }], [root, 'touchend', lift as EventListener], [root, 'touchcancel', lift as EventListener], [window, 'click', click as EventListener], [window, 'portfolio-menu', menu], [window, 'blur', () => release()], [window, 'keydown', arrow as EventListener], [root, 'contextmenu', (event) => { if (touchy) event.preventDefault(); }]];
  write(active); tell(); let end = () => {};
  if (still) {
    // Nothing moves: one picture of the board, with him in goal.
    signs.forEach((o, i) => { o.set(WORDS[i]); o.settle(); }); root.classList.add('is-in'); hint.textContent = ''; him[PONG].z = HIS - 24; him[PONG].holds = 'bat'; him[PONG].hands = [[-40, 52, 10], [44, 92, 22]];
    void opened.then(() => { if (alive) end = whenSeen(root, () => { layout(true); signs.forEach((o, i) => { o.set(''); o.settle(); o.set(WORDS[i]); o.settle(); }); table.draw(() => { const s: Scene = { t: 1, at, up: 0, k: 0, card, sheet: { s: 1, x: table.W / 2, y: table.H / 2 }, born: 99, kick, pong, stack, him, signs, bits, active, hop, swipe: null, hint: 0, cup: 0, words: EDGE, quake: 0, stand: 0 }; board.aim(s); board.draw(s); }, 0); }); });
  } else { on.forEach(([target, name, run, how]) => target.addEventListener(name, run, how)); root.inert = true; void opened.then(() => { if (alive) gsap.ticker.add(tick); }); }
  if (import.meta.env.DEV) (window as unknown as { about: unknown }).about = { kick, pong, stack, him, board, grab, choose, go, talk, swipe, get state() { return state; }, get active() { return active; }, get born() { return born; }, get k() { return k; }, card };
  return () => { alive = false; end(); talk.end(); gsap.ticker.remove(tick); on.forEach(([target, name, run]) => target.removeEventListener(name, run)); table.rest(host); };
}
