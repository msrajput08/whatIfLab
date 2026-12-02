import { XMLParser } from 'fast-xml-parser';
import { providers, indicators } from '../lib/providers';
import { countries, languageCodes } from '../lib/i18n';
import { strictDate } from '../lib/math';
import worldGeography from '../lib/geography.json';
const languageNames = new Intl.DisplayNames('en', { type: 'language' });
const languageLookup = new Map(
  languageCodes.map((code) => [languageNames.of(code)?.toLowerCase(), code]),
);
import type { Story } from './types';
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  processEntities: false,
  parseTagValue: false,
  trimValues: true,
});
export function textOnly(v: unknown, max = 300) {
  return String(v ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
export function parseXml(xml: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('Unsafe XML declarations rejected.');
  return parser.parse(xml);
}
export async function safeFetch(
  url: string,
  headers: Record<string, string> = {},
  fetcher: typeof fetch = fetch,
) {
  const u = new URL(url);
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    !providers.some((p) => p.host === u.hostname)
  )
    throw Error('Unapproved source host.');
  const r = await fetcher(u, {
    redirect: 'manual',
    headers: { 'User-Agent': 'WhatIfLab/0.1 (source discovery)', ...headers },
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 304) return { notModified: true, text: '', response: r };
  if (!r.ok) throw Error(`Provider HTTP ${r.status}`);
  if (Number(r.headers.get('content-length')) > 2_000_000)
    throw Error('Provider response too large.');
  const reader = r.body!.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2_000_000) {
      await reader.cancel();
      throw Error('Provider response too large.');
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    buf.set(c, offset);
    offset += c.byteLength;
  }
  return { notModified: false, text: new TextDecoder().decode(buf), response: r };
}
export function canonicalUrl(raw: string) {
  const u = new URL(raw);
  if (u.protocol !== 'https:' || u.username || u.password || u.port)
    throw Error('Unsafe story URL.');
  u.hash = '';
  for (const k of [...u.searchParams.keys()])
    if (/^utm_|^(fbclid|gclid)$/i.test(k)) u.searchParams.delete(k);
  return u.href;
}
async function hash(s: string) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
}
export function classifyTopic(title: string) {
  const groups: [string, RegExp][] = [
    ['Economy', /inflation|interest rate|gdp|econom|monetary/i],
    ['Environment', /climate|emission|environment|carbon|flood/i],
    ['Health', /health|hospital|vaccine|disease/i],
    ['Technology', /technology|artificial intelligence|cyber|software/i],
    ['Education', /school|student|education|universit/i],
    ['Sports', /sport|football|cricket|olympic/i],
    ['Business', /business|trade|investment|company/i],
  ];
  return groups.find(([, re]) => re.test(title))?.[0] || 'World';
}
export const clusterKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .slice(0, 180);
const geoWords = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
const geoAliases = new Map<string, string | null>();
for (const c of worldGeography)
  for (const name of [c.name, ...c.aliases]) {
    if (name.length < 4 || ['Georgia', 'Jordan', 'Chad', 'Turkey'].includes(name)) continue;
    const key = geoWords(name).join(' ');
    if (!key) continue;
    if (geoAliases.has(key) && geoAliases.get(key) !== c.code) geoAliases.set(key, null);
    else geoAliases.set(key, c.code);
  }
for (const [name, code] of [
  ['alaska', 'US'],
  ['california', 'US'],
  ['tbilisi', 'GE'],
  ['turkiye', 'TR'],
  ['taiwan', 'TW'],
])
  geoAliases.set(name, code);
export function geography(title: string) {
  const words = geoWords(title),
    names = new Set<string>();
  for (let i = 0; i < words.length; i++)
    for (let n = 1; n <= Math.min(8, words.length - i); n++) {
      const match = geoAliases.get(words.slice(i, i + n).join(' '));
      if (match) names.add(match);
    }
  const country = names.size === 1 ? [...names][0] : null;
  return { country, region: country ? regionFor(country) : null, geo_inferred: country ? 1 : 0 };
}
export async function parseStories(
  id: string,
  body: string,
  now = new Date().toISOString(),
): Promise<Story[]> {
  let rows: any[] = [];
  const provider = providers.find((p) => p.id === id);
  if (provider?.type === 'rss') {
    const parsed = parseXml(body);
    const items = parsed.rss?.channel?.item;
    rows = items ? (Array.isArray(items) ? items : [items]) : [];
  } else if (provider?.type === 'atom') {
    const parsed = parseXml(body);
    const items = parsed.feed?.entry;
    rows = items ? (Array.isArray(items) ? items : [items]) : [];
  } else if (id === 'usgs') {
    const parsed = JSON.parse(body);
    if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features))
      throw Error('Invalid USGS collection.');
    rows = parsed.features;
  } else if (id === 'gdelt') {
    const parsed = JSON.parse(body);
    rows = Array.isArray(parsed.articles) ? parsed.articles : [];
  }
  const output: Story[] = [];
  for (const row of rows.slice(0, 100)) {
    try {
      const p = id === 'usgs' ? row.properties : row;
      const title = textOnly(id === 'usgs' ? p.title : p.title);
      if (title.length < 5) continue;
      const link =
        provider?.type === 'atom'
          ? (Array.isArray(p.link)
              ? p.link.find((x: any) => x['@_rel'] === 'alternate')
              : p.link)?.['@_href']
          : provider?.type === 'rss'
            ? p.link
            : p.url;
      const url = canonicalUrl(link);
      const host = new URL(url).hostname;
      if (id === 'nasa' && host !== 'www.nasa.gov' && !host.endsWith('.nasa.gov')) continue;
      if (id === 'usgs' && host !== 'earthquake.usgs.gov') continue;
      if (
        provider &&
        ['rss', 'atom'].includes(provider.type) &&
        id !== 'nasa' &&
        host !== provider.host
      )
        continue;
      if (id === 'ecb-news' && !new URL(url).pathname.replace(/\/+/g, '/').startsWith('/press/pr/'))
        continue;
      const raw =
        provider?.type === 'rss'
          ? p.pubDate
          : provider?.type === 'atom'
            ? p.published || p.updated
            : id === 'usgs'
              ? p.time
              : p.seendate?.replace(
                  /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,
                  '$1-$2-$3T$4:$5:$6Z',
                );
      const d = new Date(raw);
      if (!Number.isFinite(+d) || +d > new Date(now).getTime() + 300000) continue;
      const updated = id === 'usgs' ? new Date(p.updated) : d;
      if (!Number.isFinite(+updated)) continue;
      const geo =
        id === 'fed' ? { country: 'US', region: 'Americas', geo_inferred: 0 } : geography(title);
      output.push({
        id: await hash(url),
        url,
        title,
        source_id: id,
        topic:
          id === 'nasa'
            ? 'Space'
            : id === 'usgs'
              ? 'Science'
              : ['fed', 'ecb-news'].includes(id)
                ? 'Economy'
                : classifyTopic(title),
        ...geo,
        language:
          id === 'gdelt'
            ? languageLookup.get(String(p.language || '').toLowerCase()) || 'und'
            : 'en',
        published_at: d.toISOString(),
        updated_at: updated.toISOString(),
        fetched_at: now,
        cluster_key: clusterKey(title),
        status: id === 'gdelt' ? 'draft' : 'published',
        source_status: id === 'usgs' ? textOnly(p.status, 30) : 'official source announcement',
        correction: null,
        revision: 1,
        related_tool:
          id === 'nasa'
            ? 'light-travel-time'
            : ['fed', 'ecb-news'].includes(id)
              ? 'interest-rate-impact'
              : null,
      });
    } catch {
      continue;
    }
  }
  return output;
}
export function parseFx(body: string) {
  const parsed = parseXml(body);
  const root = parsed['gesmes:Envelope'] || parsed.Envelope;
  const outer = root?.Cube?.Cube;
  const date = outer?.['@_time'];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw Error('Missing ECB observation date.');
  strictDate(date);
  if (date > new Date().toISOString().slice(0, 10)) throw Error('Future ECB observation date.');
  const entries = Array.isArray(outer.Cube) ? outer.Cube : [outer.Cube];
  const rates: Record<string, number> = { EUR: 1 };
  for (const e of entries) {
    const c = e?.['@_currency'],
      r = Number(e?.['@_rate']);
    if (typeof c === 'string' && /^[A-Z]{3}$/.test(c) && Number.isFinite(r) && r > 0) rates[c] = r;
  }
  if (Object.keys(rates).length < 5) throw Error('Incomplete ECB rates.');
  return { date, rates };
}
export function parseIndicator(body: string, id: string) {
  if (!indicators.some((i) => i.id === id)) throw Error('Unapproved indicator.');
  const parsed = JSON.parse(body);
  if (!Array.isArray(parsed) || !Array.isArray(parsed[1]))
    throw Error('Invalid World Bank response.');
  if (Number(parsed[0]?.pages || 1) !== 1) throw Error('World Bank response needs pagination.');
  const iso = new Set(countries.map((c) => c.code));
  const rows = parsed[1]
    .filter(
      (r: any) =>
        iso.has(r.country?.id) &&
        Number.isFinite(r.value) &&
        r.value >= 0 &&
        (id !== 'SP.DYN.LE00.IN' || r.value <= 130) &&
        /^\d{4}$/.test(r.date) &&
        Number(r.date) >= 1900 &&
        Number(r.date) <= new Date().getUTCFullYear() &&
        r.indicator?.id === id,
    )
    .map((r: any) => ({ country: r.country.id, year: Number(r.date), value: r.value }));
  if (!rows.length) throw Error('No valid indicator observations.');
  return { indicator: id, updated: String(parsed[0].lastupdated || ''), rows };
}
export function rankStories(
  stories: Story[],
  country = 'GLOBAL',
  language = 'all',
  view = 'for-you',
  region: string | null = null,
  now = Date.now(),
) {
  const seen = new Set<string>(),
    counts = new Map<string, number>();
  let items = stories.filter(
    (s) => s.status === 'published' && (language === 'all' || s.language === language),
  );
  if (view === 'country' && country !== 'GLOBAL')
    items = items.filter((s) => s.country === country);
  if (view === 'region') items = region ? items.filter((s) => s.region === region) : [];
  const score = (s: Story) => {
    const age = Math.max(0, (now - Date.parse(s.published_at)) / 3600000);
    return (
      50 / (1 + age / 24) +
      (view === 'world' || view === 'latest'
        ? 0
        : s.country === country && country !== 'GLOBAL'
          ? 25
          : 0) +
      (view === 'for-you' && region && s.region === region ? 8 : 0)
    );
  };
  items.sort((a, b) =>
    view === 'latest'
      ? Date.parse(b.published_at) - Date.parse(a.published_at)
      : score(b) - score(a),
  );
  const selected: Story[] = [];
  while (items.length) {
    items.sort(
      (a, b) =>
        score(b) -
        (counts.get(b.source_id) || 0) * 8 -
        (score(a) - (counts.get(a.source_id) || 0) * 8),
    );
    const s = items.shift()!;
    if (seen.has(s.cluster_key)) continue;
    seen.add(s.cluster_key);
    counts.set(s.source_id, (counts.get(s.source_id) || 0) + 1);
    selected.push(s);
  }
  return view === 'latest'
    ? selected.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    : selected;
}
export function regionFor(country: string): string | null {
  return worldGeography.find((c) => c.code === country)?.region || null;
}
