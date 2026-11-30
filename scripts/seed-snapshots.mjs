import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
if (process.argv.includes('--remote'))
  throw Error(
    'This script only seeds local development. Review snapshots and use an approved production import separately.',
  );
const quote = (v) =>
  v === null || v === undefined
    ? 'NULL'
    : typeof v === 'number'
      ? String(v)
      : "'" + String(v).replaceAll("'", "''") + "'";
const news = JSON.parse(await readFile('src/data/news.json', 'utf8')),
  country = JSON.parse(await readFile('src/data/countries.json', 'utf8')),
  fx = JSON.parse(await readFile('src/data/fx.json', 'utf8'));
const statements = [];
for (const story of news.stories) {
  const keys = Object.keys(story);
  statements.push(
    `INSERT OR IGNORE INTO stories(${keys.join(',')}) VALUES(${keys.map((k) => quote(story[k])).join(',')});`,
  );
}
for (const item of news.health.filter((x) => x.status === 'ok'))
  statements.push(
    `UPDATE sources SET last_success=${quote(item.fetchedAt)} WHERE id=${quote(item.id)} AND last_success IS NULL;`,
  );
for (const id of ['SP.POP.TOTL', 'NY.GDP.MKTP.CD', 'SP.DYN.LE00.IN'])
  statements.push(
    `INSERT OR IGNORE INTO datasets(id,payload,fetched_at,source_date) VALUES(${quote(id)},${quote(JSON.stringify(country[id]))},${quote(country.fetchedAt)},${quote(country[id].updated)});`,
  );
statements.push(
  `INSERT OR IGNORE INTO datasets(id,payload,fetched_at,source_date) VALUES('fx',${quote(JSON.stringify(fx))},${quote(fx.fetchedAt)},${quote(fx.date)});`,
);
await mkdir('.wrangler', { recursive: true });
await writeFile('.wrangler/snapshot-seed.sql', statements.join('\n'));
const child = spawnSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'whatif-lab', '--local', '--file', '.wrangler/snapshot-seed.sql'],
  { stdio: 'inherit' },
);
process.exit(child.status || 0);
