import { build } from 'esbuild';
import { readdir, readFile, writeFile } from 'node:fs/promises';
const files = await readdir('dist/client/_astro');
const css = files.find((x) => x.endsWith('.css'));
if (!css) throw Error('Missing stylesheet asset.');
await build({
  entryPoints: ['src/worker.ts'],
  outfile: 'dist/server/index.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  minify: true,
  sourcemap: false,
  define: { __CSS_PATH__: JSON.stringify('/_astro/' + css) },
});
await build({
  entryPoints: ['src/client/admin.ts'],
  outfile: 'dist/client/admin.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  minify: true,
});

await build({
  entryPoints: ['src/client/privacy.ts'],
  outfile: 'dist/client/public-runtime.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  minify: true,
});
