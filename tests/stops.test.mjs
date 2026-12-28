import test from 'node:test';
import assert from 'node:assert/strict';
import { bundle } from './bundle.mjs';

const { restAt, grip, GROUPS, SPOTS, groupAt } = await bundle(`export { restAt, grip } from './src/core/stops.ts'; export { GROUPS, SPOTS, groupAt } from './src/skills/groups.ts';`);
const stops = [0, 1000, 1300, 1600, 4000];

test('the page settles at a place only when it runs out close to one, a little further away after a quick move', () => {
  assert.equal(grip(.5), 0); assert.equal(grip(9), 1);
  assert.equal(restAt(stops, 1200, 1000, 0, 800), 1300); assert.equal(restAt(stops, 1410, 1600, 0, 800), 1300); // near, in both directions
  assert.equal(restAt(stops, 1150, 1000, 1, 800), 1300); assert.equal(restAt(stops, 1150, 1000, 0, 800), null);
  assert.equal(restAt(stops, 1660, 1000, 0, 800), 1600); // run a little past it
  assert.equal(restAt(stops, 2700, 1600, 1, 800), null); assert.equal(restAt(stops, 3400, 1600, 1, 800), null); // nothing pulls on a long way
});
test('a small move away from a place is not taken back, unless it hardly left', () => {
  assert.equal(restAt(stops, 1060, 1000, 0, 800), null); assert.equal(restAt(stops, 1020, 1000, 0, 800), 1000);
});
test('on an upright screen every skill is shown once, one group at a time', () => {
  assert.deepEqual(GROUPS.flatMap((group) => group.things).sort((a, b) => a - b), Array.from({ length: 15 }, (_, i) => i - 1));
  for (const { at, things } of GROUPS) {
    assert.ok(SPOTS[things.length]); assert.ok(Math.abs(groupAt(at, at)) < .03);
    for (const other of GROUPS) if (other.at !== at) assert.ok(Math.abs(groupAt(other.at, at)) > .99);
  }
});
