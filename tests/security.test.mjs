import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { headers } from '../tools/security.mjs';

test('every host sends the same security headers, and they fit the scripts in the pages (otherwise: node tools/security.mjs)', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'), vercel = JSON.parse(read('vercel.json')).headers.find((rule) => rule.source === '/(.*)').headers;
  for (const [key, value] of Object.entries(headers())) {
    assert.equal(vercel.find((header) => header.key === key)?.value, value, key);
    assert.ok(read('public/_headers').includes(`  ${key}: ${value}`), `_headers: ${key}`);
    assert.ok(read('public/.htaccess').includes(`Header set ${key} "${value}"`), `.htaccess: ${key}`);
  }
});
