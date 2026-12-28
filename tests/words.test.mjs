import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dates, folders, mark } from '../tools/dates.mjs';
import { card, data, llms, pictures, projects, sitemap, words } from '../tools/words.mjs';

const site = 'https://example.org', at = (path) => new URL(`../${path}`, import.meta.url);

test('the text for search engines names every project and links to pages that exist', () => {
  const text = words(); assert.equal(text.match(/<h1>/g).length, 1); assert.equal(projects.length, 7);
  for (const { folder, name } of projects) {
    assert.ok(text.includes(`href="./projects/${folder}/"`), folder); assert.ok(text.includes(name), name);
    assert.ok(sitemap(site).includes(`<loc>${site}/projects/${folder}/</loc>`), folder);
    assert.ok(existsSync(at(`public/projects/${folder}/index.html`)) && existsSync(at(`public/projects/${folder}/preview.jpg`)), folder);
  }
  assert.doesNotMatch(text, /undefined|analyst/);
});

test('the facts for search engines are valid JSON, and every project gets one address and a card for shared links', () => {
  const graph = JSON.parse(/>(.*)<\/script>$/.exec(data(site))[1])['@graph']; assert.equal(graph.find((item) => item['@type'] === 'Person').name, 'Kaustav Dev');
  for (const { folder } of projects) {
    const page = card(readFileSync(at(`public/projects/${folder}/index.html`), 'utf8'), `projects/${folder}/index.html`, site);
    for (const part of [`<link rel="canonical" href="${site}/projects/${folder}/">`, 'og:title', 'og:description', `<meta property="og:image" content="${site}/projects/${folder}/preview.jpg">`]) assert.equal(page.split(part).length, 2, `${folder}: ${part}`);
    assert.equal(JSON.parse(/ld\+json">(.*)<\/script>/.exec(page)[1]).url, `${site}/projects/${folder}/`);
  }
});

test('every project says when it last changed (otherwise: node tools/dates.mjs)', () => {
  for (const folder of folders()) assert.equal(dates[folder]?.mark, mark(folder), folder);
  assert.equal(sitemap(site).match(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g).length, projects.length + 1);
  assert.doesNotMatch(llms(site), /undefined|analyst/);
});

test('every picture that the sitemap names is there', () => {
  const images = [...sitemap(site).matchAll(/<image:loc>([^<]+)</g)].map(([, url]) => url.replace(`${site}/`, ''));
  assert.equal(images.length, 1 + pictures.length + projects.length); for (const image of images) assert.ok(existsSync(at(`public/${image}`)), image);
  for (const { path } of pictures) assert.ok(data(site).includes(`${site}/${path}`), path);
});
