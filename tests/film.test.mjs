import test from 'node:test';
import assert from 'node:assert/strict';
import { bundle } from './bundle.mjs';

const { createFilm, createAir, firstCamera, secondCamera, sheetScale, viewOf, boxOf, settleTowards, dice, spline, mod, FILM_FRAMES } = await bundle(`
  export { createFilm } from './src/film/pen';
  export { createAir, settleTowards } from './src/film/air';
  export * from './src/film/cameras';
  export * from './src/film/numbers';
  export { FILM_FRAMES } from './src/config/motion';
`);
const SCREENS = [[1440, 810], [1440, 900], [390, 844], [360, 640], [844, 390], [768, 1024], [820, 1180], [2560, 1080], [3840, 1080], [1885, 917], [1280, 800], [1024, 768]];

/** A sheet of paper that only looks at what it is asked to do: every number has to be one, and whatever is opened has to be closed. */
function paper() {
  const seen = { marks: 0, deep: 0, where: '' };
  const check = (name, values) => { for (const v of values) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${name}(${values.join(', ')}) in ${seen.where}`); };
  const draws = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'wash', 'tile']);
  const ink = { canvas: {}, width: 1440, height: 810, tight: true, globalAlpha: 1, lineWidth: 1, fillStyle: '#000000', strokeStyle: '#000000' };
  const it = new Proxy(ink, {
    get(of, name) {
      if (name in of) return of[name];
      if (name === 'shape') return (d) => { assert.equal(typeof d, 'string'); return { fill() { seen.marks++; }, stroke() { seen.marks++; } }; };
      return (...values) => { check(name, values); if (name === 'save') seen.deep++; if (name === 'restore') seen.deep--; if (draws.has(name)) seen.marks++; };
    },
    set(of, name, value) { if (typeof value === 'number') check(name, [value]); else if (typeof value === 'string') assert.match(value, /^#([0-9a-f]{3}){1,2}$/i, `${name} = ${value} in ${seen.where}`); of[name] = value; return true; }
  });
  return { it, seen };
}

test('every frame of both falls can be drawn, also between two frames and while he hangs in the air', () => {
  const { it, seen } = paper(), { film, view, sway } = createFilm(it), air = createAir(it);
  for (let frame = 0; frame <= 551; frame += 0.5) {
    seen.where = `frame ${frame}`; seen.marks = 0;
    film.at(frame); view([1, 0, 0, 1, 0, 0]);
    for (const layer of ['behind', 'props', 'figure', 'front']) { seen.where = `${layer} of frame ${frame}`; view([1.2, 0, 0, 1.2, 10, 20]); sway(frame % 3 ? null : (i) => [i, -i, 2]); film[layer](); assert.equal(seen.deep, 0, seen.where); }
    if (!film.sheet()) assert.ok(seen.marks > 8, `frame ${frame} is almost empty`);
  }
  for (const kind of ['city', 'shaft', 'burst', 'stairs', 'portal', 'sky']) for (const free of [0, .5, 1]) { seen.where = `air of ${kind}`; air([1, 0, 0, 1, 0, 0], [0, 0, 1280, 720], kind, 3.3, free, [640, 360]); air([1, 0, 0, 1, 0, 0], [0, 0, 1280, 720], kind, 3.3, free, [640, 360], true); }
});

test('the first fall begins where the landing leaves off, and keeps him in the picture on every screen', () => {
  const { it } = paper(), { film } = createFilm(it);
  for (const [w, h] of SCREENS) {
    const start = { x: 700, y: 300, s: 0.9 };
    assert.deepEqual(firstCamera(0, w, h, start), start);
    for (let frame = 60; frame < 262; frame += 2) {
      film.at(frame); if (film.sheet()) break;
      const [x, y] = film.track(), c = firstCamera(frame, w, h, start), px = w / 2 + (x - c.x) * c.s, py = h / 2 + (y - c.y) * c.s;
      assert.ok(px > -w * .02 && px < w * 1.02 && py > -h * .02 && py < h * 1.02, `${w}x${h}, frame ${frame}: he is at ${px.toFixed()}, ${py.toFixed()}`);
    }
  }
});

test('a wide screen never shows what lies beyond the stage', () => {
  const { it } = paper(), { film } = createFilm(it);
  for (const [w, h] of SCREENS.filter(([w, h]) => w / h >= 1.6)) for (let frame = 56; frame <= FILM_FRAMES; frame += 3) {
    const [x, y, wide, high] = boxOf(firstCamera(frame, w, h, { x: 640, y: 360, s: 1 }), w, h);
    assert.ok(y > -1 && y + high < 721 && x > -1 && x + wide < 1281 + 287, `${w}x${h}, frame ${frame}`);
  }
  for (const [w, h] of SCREENS.filter(([w, h]) => w / h >= 1.6)) for (let frame = 25; frame <= 142; frame += 3) {
    film.at(312 + frame); const [x, y, wide, high] = boxOf(secondCamera(frame, w, h, film), w, h);
    assert.ok(x > -1 && y > -1 && x + wide < 1281 && y + high < 721, `${w}x${h}, frame ${frame} of the second fall`);
  }
});

test('the second fall begins with the page of Services filling the screen', () => {
  const { it } = paper(), { film } = createFilm(it);
  for (const [w, h] of SCREENS) {
    film.at(321); const c = secondCamera(9, w, h, film), [x, y, angle, wide] = film.page();
    // The page is laid on the sheet in the folder (`glue` in ending.ts): here it has to be exactly where it was.
    assert.equal(c.s, sheetScale(w, h));
    assert.ok(Math.hypot(x - c.x, y - c.y) * c.s < .5 && Math.abs(angle + .69) < .01 && Math.abs(wide / 1297.84 - 1) < 1e-4, `${w}x${h}: ${x}, ${y}, ${angle}, ${wide}`);
    for (let frame = 30; frame < 142; frame += 2) {
      film.at(312 + frame); const [hx, hy] = film.track(), k = secondCamera(frame, w, h, film), px = w / 2 + (hx - k.x) * k.s, py = h / 2 + (hy - k.y) * k.s;
      assert.ok(px > 0 && px < w && py > 0 && py < h, `${w}x${h}, frame ${frame}: he is at ${px.toFixed()}, ${py.toFixed()}`);
    }
  }
});

test('the picture moves without a jump', () => {
  const { it } = paper(), { film } = createFilm(it);
  for (const [w, h] of [[1440, 810], [390, 844], [820, 1180]]) {
    const see = (camera, [x, y]) => [w / 2 + (x - camera.x) * camera.s, h / 2 + (y - camera.y) * camera.s];
    for (const [from, to, look] of [[60, 260, (f) => { film.at(f); return see(firstCamera(f, w, h, { x: 640, y: 360, s: 1 }), film.track()); }], [10, 142, (f) => { film.at(312 + f); return see(secondCamera(f, w, h, film), film.track()); }]]) {
      let last = look(from);
      for (let frame = from + .25; frame <= to; frame += .25) { const now = look(frame), step = Math.hypot(now[0] - last[0], now[1] - last[1]) / Math.max(w, h); assert.ok(step < .035, `${w}x${h}: he jumps ${(step * 100).toFixed(1)}% of the screen at frame ${frame}`); last = now; }
    }
  }
});

test('the numbers are the ones the film was made with', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-11, `${a} is not ${b}`);
  const one = dice(1); near(one.random(), 0.13436424411240122); near(one.random(), 0.8474337369372327); near(one.random(), 0.763774618976614); near(one.uniform(-3, 5), -0.9594477940846264);
  assert.equal(one.choice([0, 1, 2, 3, 4, 5, 6]), 3); assert.equal(one.choice([...'abcde']), 'd');
  near(dice(20260713).random(), 0.2891804149064596); near(dice(1).random(), 0.13436424411240122);
  const curve = spline([[0, 0], [1, 2], [3, 2.5], [4, -1], [7, -1]]);
  [[.25, .652977195946], [1.7, 2.284753378378], [3.4, 1.268], [5, -1], [-9, 0], [99, -1]].forEach(([at, value]) => assert.ok(Math.abs(curve(at)[0] - value) < 1e-9, `${at}`));
  assert.equal(mod(-1, 72), 71); assert.equal(mod(73, 72), 1);
});

test('whatever floats comes to rest when the page moves, and starts again when it stops', () => {
  let rest = 0; for (let i = 0; i < 240; i++) rest = settleTowards(rest, 0, 30, 1 / 60); assert.ok(rest > .99);
  for (let i = 0; i < 60; i++) rest = settleTowards(rest, 90, 30, 1 / 60); assert.ok(rest < .01);
});
