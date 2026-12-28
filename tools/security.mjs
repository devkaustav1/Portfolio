/**
 * Writes the security headers into the settings of every host: vercel.json, public/_headers (Netlify, Cloudflare) and public/.htaccess.
 * Nothing but this site's own files may run or load, and no other site may put it in a frame. The few scripts that stand in a
 * page itself are allowed by their fingerprint: whoever changes one runs this again (tests/security.test.mjs notices).
 *   node tools/security.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = (path) => new URL(`../${path}`, import.meta.url), read = (path) => readFileSync(file(path), 'utf8').replace(/\r\n/g, '\n');
const pages = ['index.html', '404.html', ...readdirSync(file('public'), { recursive: true }).map(String).filter((name) => name.endsWith('.html')).map((name) => `public/${name.replaceAll('\\', '/')}`)];
export const fingerprints = () => [...new Set(pages.flatMap((page) => [...read(page).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)))].sort();
export const headers = () => ({
  'Content-Security-Policy': [
    "default-src 'self'", `script-src 'self' ${fingerprints().join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self' data: blob:", "worker-src 'self' blob:",
    "object-src 'none'", "frame-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", 'upgrade-insecure-requests'
  ].join('; '),
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = Object.entries(headers()), old = /^ *(Header set |)(Content-Security-Policy|Strict-Transport-Security|X-Content-Type-Options|X-Frame-Options|Referrer-Policy|Permissions-Policy)\b.*\n/gm;
  const vercel = JSON.parse(read('vercel.json')); vercel.headers.find((rule) => rule.source === '/(.*)').headers = all.map(([key, value]) => ({ key, value }));
  const line = (rule) => `    { "source": ${JSON.stringify(rule.source)}, "headers": [${rule.headers.length > 2 ? `\n${rule.headers.map((h) => `      ${JSON.stringify(h)}`).join(',\n')}\n    ` : rule.headers.map((h) => JSON.stringify(h)).join(', ')}] }`;
  writeFileSync(file('vercel.json'), `{\n  "headers": [\n${vercel.headers.map(line).join(',\n')}\n  ]\n}\n`);
  writeFileSync(file('public/_headers'), read('public/_headers').replace(old, '').replace(/^\/\*\n/, `/*\n${all.map(([key, value]) => `  ${key}: ${value}\n`).join('')}`));
  writeFileSync(file('public/.htaccess'), read('public/.htaccess').replace(old, '').replace('<IfModule mod_headers.c>\n', `<IfModule mod_headers.c>\n${all.map(([key, value]) => `  Header set ${key} "${value}"\n`).join('')}`));
  console.log(`${all.length} headers, ${fingerprints().length} scripts by fingerprint, ${pages.length} pages`);
}
