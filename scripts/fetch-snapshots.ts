import { writeFile } from 'node:fs/promises';
import { safeFetch, parseStories, parseFx, parseIndicator } from '../src/server/adapters';
import { providers, indicators } from '../src/lib/providers';
const now = new Date().toISOString();
const news = [];
const health = [];
for (const id of providers
  .filter((p) => p.enabled && ['rss', 'atom', 'geojson'].includes(p.type))
  .map((p) => p.id)) {
  const p = providers.find((p) => p.id === id)!;
  try {
    const r = await safeFetch(p.url);
    const items = await parseStories(id, r.text, now);
    if (!items.length && ['rss', 'atom'].includes(p.type)) throw Error('No valid source entries.');
    news.push(...items.slice(0, 18));
    health.push({ id, status: 'ok', fetchedAt: now, items: items.length });
  } catch (e) {
    health.push({ id, status: 'failed', error: (e as Error).message });
  }
}
if (health.some((h) => h.status === 'failed')) {
  console.error('News refresh incomplete; preserving previous snapshot.', health);
  process.exitCode = 1;
} else await writeFile(
  'src/data/news.json',
  JSON.stringify({ fetchedAt: now, stories: news, health }, null, 2),
);
console.log('News snapshot:', health);
const data: Record<string, unknown> = { fetchedAt: now };
for (const i of indicators) {
  try {
    const r = await safeFetch(
      `https://api.worldbank.org/v2/country/all/indicator/${i.id}?format=json&mrnev=1&per_page=400`,
    );
    data[i.id] = parseIndicator(r.text, i.id);
  } catch (e) {
    data[i.id] = { error: (e as Error).message, rows: [] };
  }
}
if (indicators.some((i) => !(data[i.id] as any).rows?.length)) {
  console.error('Country refresh incomplete; preserving previous snapshot.');
  process.exitCode = 1;
} else await writeFile('src/data/countries.json', JSON.stringify(data));
try {
  const r = await safeFetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');
  await writeFile('src/data/fx.json', JSON.stringify({ fetchedAt: now, ...parseFx(r.text) }));
  console.log('FX snapshot saved.');
} catch (e) {
  console.error('FX refresh failed; preserving previous snapshot.', (e as Error).message);
  process.exitCode = 1;
}
console.log(
  'Country coverage:',
  Object.fromEntries(indicators.map((i) => [i.id, (data[i.id] as any).rows.length])),
);
