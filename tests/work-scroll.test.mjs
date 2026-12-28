import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundle } from './bundle.mjs';
import { PROJECT_COUNT, PROJECT_DISTANCE, TOUCH_DISTANCE, WORK_RANGE, workRange, projectScrollProgress, workScrollState, workStripAt } from '../src/work/scrollRanges.js';

const { SECTION_AT } = await bundle(`export { SECTION_AT } from './src/config/motion';`);

test('all projects receive their own scroll range in both directions', () => {
  const positions = Array.from({ length: PROJECT_COUNT }, (_, index) => projectScrollProgress(index));
  assert.deepEqual(positions.map(position => workScrollState(position).project), [...positions.keys()]);
  assert.deepEqual(positions.toReversed().map(position => workScrollState(position).project), [...positions.keys()].reverse());
});

test('the last project stays until the section ends, and the track in global.css fits', () => {
  assert.ok(Math.abs((SECTION_AT.work + WORK_RANGE) * 160 + 200 - Number(/hero-scroll-track \{[^}]*?height: (\d+)lvh/.exec(readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8'))[1])) < 0.5);
  assert.ok(Math.abs((SECTION_AT.work + workRange(TOUCH_DISTANCE)) * 160 + 200 - Number(/coarse\) \{ \.hero-scroll-track \{ height: (\d+)lvh/.exec(readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8'))[1])) < 0.5);
  assert.equal(workScrollState(1).project, PROJECT_COUNT - 1);
});

test('one project takes three or four wheel notches on a laptop', () => {
  const notches = PROJECT_DISTANCE * 1.6 * 810 / (100 * 0.8); // unit x SCROLL_PACE x screen height, over one notch in Lenis
  assert.ok(notches >= 3 && notches <= 4, String(notches));
});

test('the strip of covers never jumps, rests on every project, and changes its name half way', () => {
  let last = 0;
  for (let i = 0; i <= 4000; i++) {
    const at = workStripAt(i / 4000);
    assert.ok(at >= last && at - last < 0.01);
    assert.equal(at % 1 === 0.5 ? workScrollState(i / 4000).project : Math.round(at), workScrollState(i / 4000).project);
    last = at;
  }
  for (let i = 0; i < PROJECT_COUNT; i++) assert.equal(workStripAt(projectScrollProgress(i)), i);
  assert.equal(workStripAt(0), 0);
  assert.equal(workStripAt(1), PROJECT_COUNT - 1);
});
