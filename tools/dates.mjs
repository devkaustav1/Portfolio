/**
 * When a project's website last changed, for the sitemap. Git cannot tell where the site is built, because hosts fetch only the
 * newest commits. So the day is kept in dates.json, with a fingerprint of the files: whoever changes a project runs this again
 * (tests/words.test.mjs notices).
 *   node tools/dates.mjs
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = (path) => new URL(`../${path}`, import.meta.url), kept = file('tools/dates.json');
export const dates = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : {};
export const folders = () => readdirSync(file('public/projects'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
export function mark(folder) {
  const hash = createHash('sha256');
  for (const name of readdirSync(file(`public/projects/${folder}`)).filter((name) => /\.(html|css|js)$/.test(name)).sort()) hash.update(name).update(readFileSync(file(`public/projects/${folder}/${name}`), 'utf8').replace(/\r\n/g, '\n'));
  return hash.digest('hex').slice(0, 16);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const today = new Date().toISOString().slice(0, 10), now = Object.fromEntries(folders().map((folder) => { const made = mark(folder); return [folder, dates[folder]?.mark === made ? dates[folder] : { day: today, mark: made }]; }));
  writeFileSync(kept, `${JSON.stringify(now, null, 2)}\n`); console.log(Object.entries(now).map(([folder, { day }]) => `${folder} ${day}`).join(', '));
}
