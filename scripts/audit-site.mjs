import { readdir, readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const root = path.resolve('dist/client');
const editorialPaths = new Set(
  JSON.parse(await readFile('src/data/explainers.json', 'utf8')).map(
    (a) => '/en/articles/' + a.slug + '/',
  ),
);
const files = [];
async function walk(dir) {
  for (const x of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, x.name);
    if (x.isDirectory()) await walk(p);
    else files.push(p);
  }
}
await walk(root);
const html = files.filter((f) => f.endsWith('.html') && !f.includes('/__qa/'));
const errors = [],
  titles = new Set();
let links = 0,
  schemas = 0;
for (const f of html) {
  const content = await readFile(f, 'utf8'),
    rel = f.slice(root.length),
    title = content.match(/<title>(.*?)<\/title>/s)?.[1];
  if (!title) errors.push(`Missing title: ${rel}`);
  if (rel !== '/index.html' && !content.includes('<h1')) errors.push(`Missing h1: ${rel}`);
  if (rel !== '/index.html' && !content.includes('name="description"'))
    errors.push(`Missing description: ${rel}`);
  if (rel.startsWith('/en/') && !/\/embed\/|\/search\/|\/news\//.test(rel)) {
    if (titles.has(title)) errors.push(`Duplicate indexable title: ${title}`);
    titles.add(title);
  }
  for (const match of content.matchAll(
    /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
  )) {
    try {
      JSON.parse(match[1]);
      schemas++;
    } catch {
      errors.push(`Invalid JSON-LD: ${rel}`);
    }
  }
  for (const match of content.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = match[1].split(/[?#]/)[0];
    if (!url.startsWith('/') || url.startsWith('//')) continue;
    links++;
    if (editorialPaths.has(url)) continue; // Published by the checked D1 editorial migration.
    if (/^\/api\/|^\/admin|^\/feed\.xml|^\/sitemap-articles\.xml|^\/en\/news\/story\//.test(url))
      continue;
    const target = path.join(root, url.endsWith('/') ? url + 'index.html' : url);
    try {
      await stat(target);
    } catch {
      errors.push(`Broken internal asset/link ${url} from ${rel}`);
    }
  }
  if (/Lorem ipsum|TODO_PLACEHOLDER/.test(content)) errors.push(`Placeholder text: ${rel}`);
}
const assets = await Promise.all(
  files
    .filter((f) => /\.(js|css)$/.test(f) && !f.includes('/__qa') && !f.includes('.__qa'))
    .map(async (f) => {
      const b = await readFile(f);
      return { path: f.slice(root.length), bytes: b.length, gzipBytes: gzipSync(b).length };
    }),
);
const report = {
  generatedAt: new Date().toISOString(),
  htmlPages: html.length,
  internalLinksChecked: links,
  jsonLdBlocks: schemas,
  errors,
  assets,
  workerBytes: (await stat('dist/server/index.js')).size,
};
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/build-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exit(1);
