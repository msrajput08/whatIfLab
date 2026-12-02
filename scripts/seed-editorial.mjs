import { readFile, writeFile } from 'node:fs/promises';
const articles = JSON.parse(await readFile('src/data/explainers.json', 'utf8'));
const q = (s) => "'" + s.replaceAll("'", "''").replaceAll('\n', "'||char(10)||'") + "'";
const sql = [];
for (const category of [...new Set(articles.map((a) => a.category))])
  sql.push(
    `INSERT OR IGNORE INTO categories(slug,name,description,enabled) VALUES(${q(category)},${q(category[0].toUpperCase() + category.slice(1))},${q('Original explainers and transparent scenarios about ' + category + '.')},1);`,
  );
for (const a of articles)
  sql.push(
    `INSERT OR IGNORE INTO articles(slug,title,body,category,status,source_urls,related_tool,updated_at) VALUES(${[a.slug, a.title, a.body, a.category, 'published', JSON.stringify(a.sources), a.related_tool, '2026-11-30T21:30:00Z'].map(q).join(',')});`,
  );
await writeFile('migrations/0005_original_explainers.sql', sql.join('\n') + '\n');
console.log(
  'Prepared idempotent editorial migration for ' +
    articles.length +
    ' original educational explainers. Existing editor changes are preserved.',
);
