import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { bundle } from './bundle.mjs';

const at = (path) => new URL(`../${path}`, import.meta.url), size = (path) => statSync(at(path)).size;
const { STUDIES, fileFor, choices } = await bundle("export { STUDIES, fileFor, choices } from './src/work/pictures';");

test('every picture and every recording of a project is there, in every size and kind that is asked for', () => {
  for (const { slug, study } of Object.values(STUDIES)) {
    const base = `public/assets/work/${slug}/`;
    for (const [, kind, file] of [...study.gallery, ...study.why.dropped.filter(([, , file]) => file).map(([, , file]) => ['process', 'early', file])]) {
      const [wide, high] = study.size[file]; assert.ok(wide > 0 && high > 0, `${slug}/${file} has no size`);
      if (kind.startsWith('film')) {
        const own = size(`${base}${file}.mp4`); assert.ok(size(`${base}${file}-av1.mp4`) < own * .7, `${slug}/${file}: AV1 saves nothing`); if (wide > 800) assert.ok(size(`${base}${file}-small.mp4`) < own * .8, `${slug}/${file}: small, but not light`);
        assert.ok(existsSync(at(`${base}${file === 'walkthrough' ? 'poster' : `${file}-poster`}.webp`)), `${slug}/${file} has no first picture`);
      } else for (const part of choices(`${base}${file}.webp`, wide, false).srcSet.split(', ')) assert.ok(existsSync(at(part.split(' ')[0])), part);
    }
  }
});

test('every project says which problem it solves and how, what the design does for that, and what came out of it', () => {
  for (const { slug, study: { why, panel, gallery } } of Object.values(STUDIES)) {
    assert.ok(why.problem.length > 60 && why.problem.length < 180, `${slug}: ${why.problem.length} characters`);
    assert.ok([0, 2].includes(why.fact.length) || (why.fact.length === 4 && why.fact[3].startsWith('https://')), `${slug}: a figure from somewhere else needs its source`);
    assert.deepEqual([why.solve.length, why.design.length, why.dropped.length, why.made.length], [3, 2, 2, 3], slug);
    for (const [what, reason] of [...why.solve, ...why.design, ...why.dropped]) assert.ok(what.length < 40 && reason.length < 135, `${slug}, too long to be read: ${what}`);
    if (!why.result) assert.match(why.open, /not tested/i, `${slug} has to say that nobody has tested it`); // only the fests went live
    for (const chapter of ['process', ...new Set(gallery.map(([name]) => name))]) assert.ok(panel[chapter], `${slug}: ${chapter} has no line`);
  }
});

test('a tile gets the smallest file that is still sharp', () => {
  assert.equal(fileFor('a.webp', 360, 1600), 'a-700.webp'); assert.equal(fileFor('a.webp', 700, 1600), 'a-700.webp'); assert.equal(fileFor('a.webp', 900, 1600), 'a-1100.webp');
  assert.equal(fileFor('a.webp', 1500, 1600), 'a.webp'); assert.equal(fileFor('a.webp', 900, 1080), 'a.webp'); assert.equal(fileFor('a.webp', 300, 480), 'a.webp');
});

test('the sounds are there for every browser, and the pictures of the site are light', () => {
  const sounds = readdirSync(at('public/assets/audio')), names = new Set(sounds.map((name) => name.replace(/\.\w+$/, '')));
  for (const name of names) { assert.ok(sounds.includes(`${name}.webm`) && sounds.includes(`${name}.mp3`), name); assert.ok(size(`public/assets/audio/${name}.webm`) < size(`public/assets/audio/${name}.mp3`), name); }
  assert.ok(size('public/contact/figure.webp') < 80_000);
  for (const file of readdirSync(at('public/assets/ducks'))) assert.ok(size(`public/assets/ducks/${file}`) < 60_000, file);
});

test('nothing on the page is fetched from somewhere else', () => {
  for (const file of ['index.html', '404.html', 'src/styles/fonts.css', 'src/styles/global.css']) assert.doesNotMatch(readFileSync(at(file), 'utf8'), /(src|href)="https?:|url\(["']?https?:/, file);
});

test('the sites with 3D have photographs to fall back on, for browsers without a graphics card', async () => {
  const { readFileSync, readdirSync, existsSync, statSync } = await import('node:fs'); const root = new URL('../public/projects/', import.meta.url); let found = 0;
  for (const site of readdirSync(root)) for (const file of readdirSync(new URL(`${site}/`, root)).filter((n) => n.endsWith('.js'))) {
    if (!readFileSync(new URL(`${site}/${file}`, root), 'utf8').includes('Error creating WebGL context')) continue;
    found++; const sheet = new URL(`${site}/flat.webp`, root); assert.ok(existsSync(sheet), `${site} is empty without 3D`); assert.ok(statSync(sheet).size < 900_000, `${site}: flat.webp is too heavy`); assert.match(readFileSync(new URL(`${site}/${file}`, root), 'utf8'), /flat\.webp/);
  }
  assert.equal(found, 3);
});
