import test from 'node:test';
import assert from 'node:assert/strict';
import { bundle } from './bundle.mjs';
const { createKick, readSwipe, createPong, createStack, long, CUES, SHOUT, suffer, standing, LINES, GOAL, TABLE, ROUND, SIDE, TOP } = await bundle(`export * from './src/about/kick'; export * from './src/about/pong'; export * from './src/about/stack'; export * from './src/about/trouble'; export * from './src/about/talk'; export { standing } from './src/about/him';`);

const seeded = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647, DT = 1 / 60, bell = (r) => (r() + r() + r() - 1.5) * 1.15;
/** The share of penalties that go in, for somebody who shoots like `play` says. */
function penalties(play, n = 500) {
  let goals = 0; const seen = {}, rand = seeded(77), k = createKick((e) => { seen[e] = (seen[e] || 0) + 1; if (e === 'goal') goals++; }, rand);
  for (let i = 0; i < n; i++) { while (k.phase !== 'aim') k.step(DT); for (let j = 0; j < 20 + rand() * 60; j++) k.step(DT); k.shoot(...play(rand, k.keeper.x > 0 ? -1 : 1)); }
  while (k.phase !== 'aim') k.step(DT); return { share: goals / n, seen };
}
test('he is hard to beat without a plan, and a hard bent shot into the corner beats him more often than not', () => {
  const blind = penalties((r) => [(r() - .5) * 440, r() * 190, 0, r()]), middle = penalties(() => [0, 60, 0, .7]), soft = penalties((r, s) => [s * 150, 60, 0, .2]), hard = penalties((r, s) => [s * 158 + bell(r) * 18, 90, 0, .8]), bent = penalties((r, s) => [s * 168 + bell(r) * 14, 112, -s * 90, .85]);
  assert.ok(blind.share < .22, `blind ${blind.share}`); assert.ok(middle.share < .05, `middle ${middle.share}`); assert.ok(soft.share < .25, `soft ${soft.share}`); assert.ok(hard.share > .3 && hard.share < .7, `hard ${hard.share}`); assert.ok(bent.share > .58 && bent.share > hard.share, `bent ${bent.share}`);
  for (const e of ['goal', 'saved', 'post', 'wide', 'bounce', 'ready']) assert.ok(blind.seen[e] > 0, e);
});
test('a round has five shots, he can be knocked out, and the net gives way', () => {
  const events = [], k = createKick((e) => events.push(e), seeded(5)); k.stun(1e3); for (let i = 0; i < ROUND; i++) { k.shoot(120, 80, 0, .7); while (k.phase === 'fly') k.step(DT); assert.ok(k.net.v > 0); k.step(DT); assert.equal(k.last, 'goal'); while (k.phase !== 'aim') k.step(DT); }
  assert.equal(events.filter((e) => e === 'won').length, 1); assert.equal(k.shots.length, 0); k.shoot(300, 60, 0, .5); k.shoot(0, 60, 0, .5); while (k.phase === 'fly') k.step(DT); assert.equal(k.last, 'wide');
});
test('a swipe is read as it was drawn: end, bend and speed', () => {
  const wall = (x, y) => [(x - 500) / 1.2, (300 - y) / 1.2], draw = (ex, ey, bow, ms) => Array.from({ length: 12 }, (_, i) => { const s = i / 11; return [500 + (ex - 500) * s + bow * 4 * s * (1 - s), 600 + (ey - 600) * s, s * ms]; }), read = (...a) => readSwipe(draw(...a), [500, 600], 1.2, wall);
  const straight = read(650, 220, 0, 250), right = read(650, 220, 60, 250), left = read(650, 220, -60, 250), slow = read(650, 220, 0, 1500), flick = read(540, 480, 0, 90);
  assert.deepEqual([straight.x, Math.round(straight.y)], [125, 67]); assert.ok(Math.abs(straight.bend) < 1 && right.bend > 25 && left.bend < -25); assert.ok(straight.power > .6 && slow.power < .3); assert.ok(flick.y > 30 && flick.x > 60 && flick.x < GOAL.w); assert.equal(read(500, 595, 0, 90), null); assert.equal(read(600, 700, 0, 200), null);
});
/** Plays table tennis like somebody who gets there with this error, and hits as `stroke` says. */
function table(error, stroke, games = 24) {
  let won = 0, over = false; const seen = {}, rand = seeded(9), p = createPong((e, how) => { seen[e] = (seen[e] || 0) + 1; if (e === 'mine') seen[how] = (seen[how] || 0) + 1; if (e === 'won') won++; if (e === 'won' || e === 'over') over = true; }, rand);
  for (let g = 0; g < games; g++) { over = false; let off = 0, was = -1, hit = false; for (let i = 0; !over && i < 6e4; i++) { const b = p.ball; if (p.rally !== was) { was = p.rally; off = bell(rand) * error; hit = false; } if (b.vz > 0) { p.point(b.x + b.vx * Math.max(0, (215 - b.z) / b.vz) + off, 215); if (!hit && b.z > 198) { hit = true; stroke?.(p, b); } } p.step(DT / 2); } assert.ok(over, 'a game comes to an end'); }
  return { share: won / games, seen };
}
test('table tennis: whoever does nothing loses, whoever is good wins, and every stroke can be played', () => {
  assert.equal(table(900).share, 0); assert.ok(table(16).share > .5); assert.ok(table(60).share < .4);
  const { share, seen } = table(14, (p, b) => p.swing(0, b.y > 124 ? 900 : p.rally % 4 ? -400 : 480)); assert.ok(share > .7, `${share}`); for (const how of ['smash', 'top', 'back']) assert.ok(seen[how] > 0, how);
});
test('the bat reaches over the table, but only meets a ball that has bounced', () => {
  const p = createPong(() => {}, seeded(3)); p.point(0, -500); for (let i = 0; i < 90; i++) p.step(DT); assert.ok(p.me.z < TABLE.l && p.me.z > 100); p.point(0, 900); for (let i = 0; i < 90; i++) p.step(DT); assert.ok(p.me.z > TABLE.l);
});
/** Drops when the next one is `error` away from the last at most. */
const build = (s, upTo, error = 0) => { for (let i = 0; s.level < upTo && i < 2e5; i++) { if (s.phase === 'play' && Math.abs(s.next[s.along] - s.tower[s.level][s.along]) <= error + 4 && s.next[s.along] - s.tower[s.level][s.along] >= error - 4) s.drop(); s.step(1 / 240); } };
test('parcels: what hangs over is cut off, exact ones win some back, and a miss goes back to the last ten', () => {
  const events = [], s = createStack((e) => events.push(e), () => .1); build(s, 1, 30); assert.ok(events.includes('cut') && s.tower[1].w < SIDE - 20); const w = s.tower[1].w; build(s, 4); assert.ok(events.includes('perfect') && s.tower[4].w > w);
  build(s, 12); s.next[s.along] = 9e3; s.drop(); assert.equal(s.phase, 'over'); for (let i = 0; i < 400; i++) s.step(DT); assert.equal(s.phase, 'play'); assert.equal(s.level, 10); assert.equal(s.best, 12);
});
test('every fifth parcel brings trouble until thirty, and nothing can be dropped meanwhile', () => {
  const at = [], s = createStack((e) => { if (e === 'trouble') { at.push(s.level); s.drop(); } }, () => .2); build(s, TOP); assert.deepEqual(at, [5, 10, 15, 20, 25, 30]); for (let i = 0; i < 30; i++) s.step(DT); assert.equal(s.level, 0); assert.equal(s.phase, 'play');
});
test('each trouble is longer than the last, has its sounds in order, and leaves him where he stood', () => {
  let was = 0; for (const n of [5, 10, 15, 20, 25, 30]) {
    assert.ok(long(n) > was, `${n}`); was = long(n); for (const list of [CUES[n], SHOUT[n]]) { assert.ok(list.length); list.forEach(([t], i) => assert.ok(t < long(n) && (!i || t >= list[i - 1][0]), `${n} ${i}`)); }
    const p = standing(); for (let t = 0; t < long(n); t += DT) { const shake = suffer(n, t, p, -236, 100); assert.ok([shake, p.x, p.y, p.lean, p.squash].every(Number.isFinite) && p.squash > -1, `${n} at ${t}`); } assert.ok(!p.hide && Math.abs(p.x + 236) < 2 && Math.abs(p.y - 100) < 2 && Math.abs(p.squash) < .05, `${n}`);
    assert.ok(LINES[`before${n}`] && LINES[`after${n}`]);
  }
});
test('the three games lie on the way, evenly, and the track is as long as everything on it', async () => {
  const { readFileSync } = await import('node:fs'), { ABOUT, SECTION_AT, SHEET, SCROLL_PACE, WORK_RANGE } = await bundle(`export * from './src/config/motion'; export { WORK_RANGE } from './src/work/scrollRanges.js';`), { stops, card } = ABOUT;
  assert.equal(stops.length, 3); assert.equal(stops[0], SECTION_AT.about); assert.ok(stops[0] > SHEET.full && stops[2] < card[0] && card[1] < SECTION_AT.skills); assert.ok(Math.abs(stops[2] - 2 * stops[1] + stops[0]) < 1e-9);
  const height = +readFileSync('src/styles/global.css', 'utf8').match(/height: (\d+)lvh; \/\*/)[1]; assert.ok(Math.abs(height - ((SECTION_AT.work + WORK_RANGE) * SCROLL_PACE + 2) * 100) < 2, `${height}`);
});
test('scrolling through Work reaches every project there is', async () => {
  const { readFileSync } = await import('node:fs'), { PROJECT_COUNT, workScrollState } = await bundle(`export * from './src/work/scrollRanges.js';`), all = Object.keys(JSON.parse(readFileSync('src/work/studies.json', 'utf8')));
  assert.equal(PROJECT_COUNT, all.length); assert.equal(workScrollState(1).project, all.length - 1); assert.equal(workScrollState(0).project, 0);
});
