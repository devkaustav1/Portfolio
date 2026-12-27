/**
 * What the finished build gets on top of Vite:
 *  - the stylesheet comes after the loader's number, which then does not have to wait for it,
 *  - the picture for link previews gets its full address, where the build knows it: from SITE_URL, or by itself on Netlify and Vercel,
 *  - packed copies (.br and .gz) of everything that is text, for hosts that do not pack files themselves.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const TEXT = new Set(['.html', '.js', '.css', '.svg', '.json', '.txt', '.ttf']), LEAST = 1024;
const here = process.env, site = (here.SITE_URL || here.URL || (here.VERCEL_PROJECT_PRODUCTION_URL ? `https://${here.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');
const pack = [
  ['.br', (text) => promisify(brotliCompress)(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT, [constants.BROTLI_PARAM_SIZE_HINT]: text.length } })],
  ['.gz', (text) => promisify(gzip)(text, { level: 9 })]
];

export function production() {
  let out = 'dist';
  return {
    name: 'production', apply: 'build', enforce: 'post',
    configResolved(config) { out = resolve(config.root, config.build.outDir); },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const styles = [];
        if (html.includes('<!-- styles -->')) html = html.replace(/\s*<link rel="stylesheet"[^>]*>/g, (link) => { styles.push(link.trim()); return ''; }).replace('<!-- styles -->', styles.join('\n    '));
        if (site) html = html.replace('content="./preview.jpg" />', `content="${site}/preview.jpg" />\n    <meta property="og:url" content="${site}/" />\n    <link rel="canonical" href="${site}/" />`);
        return html;
      }
    },
    async closeBundle() {
      const files = (await readdir(out, { recursive: true, withFileTypes: true })).filter((file) => file.isFile() && TEXT.has(extname(file.name))).map((file) => join(file.parentPath, file.name));
      let before = 0, after = 0;
      await Promise.all(files.map(async (file) => {
        const text = await readFile(file); if (text.length < LEAST) return;
        for (const [end, how] of pack) {
          const small = await how(text); if (small.length > text.length * 0.95) continue;
          await writeFile(file + end, small); if (end === '.br') { before += text.length; after += small.length; }
        }
      }));
      console.log(`Packed ${files.length} files: ${Math.round(before / 1024)} KB, ${Math.round(after / 1024)} KB with Brotli${site ? `. For ${site}` : '. No SITE_URL, so link previews may miss their picture'}`);
    }
  };
}
