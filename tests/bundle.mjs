import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
/** Runs a few lines that import from src, TypeScript and all, and returns what they export. */
export async function bundle(lines) {
  const { outputFiles } = await build({ stdin: { contents: lines, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'esm', target: 'node20', logLevel: 'error' });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
}
