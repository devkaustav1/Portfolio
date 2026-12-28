/**
 * Serves a finished build the way a good host does: packed files where there are some, long caching for whatever has its
 * fingerprint in its name (static/), ranges for sound and video, 404.html for everything else, and the security headers of vercel.json.
 *   node tools/serve.mjs [folder] [port]
 */
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { headers } from './security.mjs';

const root = resolve(process.argv[2] || 'dist'), port = Number(process.argv[3] || 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm'
};
/** All but the two that ask for https, which there is none of here. */
const SAFE = Object.fromEntries(Object.entries(headers()).filter(([name]) => name !== 'Strict-Transport-Security').map(([name, value]) => [name, value.replace('; upgrade-insecure-requests', '')]));
const PACKED = [['br', '.br'], ['gzip', '.gz']];
const look = (path) => { try { const at = statSync(path); return at.isFile() ? at : null; } catch { return null; } };

createServer((ask, answer) => {
  const asked = decodeURIComponent(new URL(ask.url, 'http://localhost').pathname), path = normalize(join(root, asked));
  if (!path.startsWith(root)) { answer.writeHead(403).end(); return; }
  let file = asked.endsWith('/') ? join(path, 'index.html') : path;
  const state = look(file) ? 200 : 404;
  if (state === 404) file = join(root, '404.html');
  const takes = String(ask.headers['accept-encoding'] || '');
  const head = {
    'Content-Type': TYPES[extname(file)] || 'application/octet-stream', Vary: 'Accept-Encoding', ...SAFE,
    'Cache-Control': asked.startsWith('/static/') ? 'public, max-age=31536000, immutable' : file.endsWith('.html') ? 'no-cache' : 'public, max-age=86400'
  };
  for (const [name, end] of PACKED) if (takes.includes(name) && look(file + end)) { head['Content-Encoding'] = name; file += end; break; }
  const size = look(file)?.size;
  if (size === undefined) { answer.writeHead(404).end(); return; }
  const range = !head['Content-Encoding'] && /^bytes=(\d*)-(\d*)$/.exec(ask.headers.range || '');
  if (range) {
    const from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2])), to = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (from >= size || from > to) { answer.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    answer.writeHead(206, { ...head, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': to - from + 1 });
    if (ask.method === 'HEAD') answer.end(); else createReadStream(file, { start: from, end: to }).pipe(answer);
    return;
  }
  answer.writeHead(state, { ...head, 'Accept-Ranges': 'bytes', 'Content-Length': size });
  if (ask.method === 'HEAD') answer.end(); else createReadStream(file).pipe(answer);
}).listen(port, () => console.log(`${root} at http://localhost:${port}/`));
