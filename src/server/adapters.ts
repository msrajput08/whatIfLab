import { XMLParser } from 'fast-xml-parser';
import { providers, indicators } from '../lib/providers';
import { countries, languageCodes } from '../lib/i18n';
import { strictDate } from '../lib/math';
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
export const clusterKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .slice(0, 180);
function geography(title: string) {
  const lower = title.toLowerCase();
  const aliases: [string, string][] = [
    ['united states', 'US'],
    ['japan', 'JP'],
    ['indonesia', 'ID'],
    ['fiji', 'FJ'],
    ['chile', 'CL'],
    ['philippines', 'PH'],
    ['new zealand', 'NZ'],
    ['tonga', 'TO'],
    ['papua new guinea', 'PG'],
    ['alaska', 'US'],
    ['california', 'US'],
    ['puerto rico', 'PR'],
    ['taiwan', 'TW'],
  ];
  const matches = aliases.filter(([name]) => new RegExp(`\\b${name}\\b`, 'i').test(lower));
  const country = matches.length === 1 ? matches[0][1] : null;
  const region =
    country && ['JP', 'ID', 'PH', 'TW'].includes(country)
      ? 'Asia'
      : country && ['FJ', 'NZ', 'TO', 'PG'].includes(country)
        ? 'Oceania'
        : country && ['CL', 'US', 'PR'].includes(country)
          ? 'Americas'
          : null;
  return { country, region, geo_inferred: country ? 1 : 0 };
}
export async function parseStories(
  id: string,
  body: string,
  now = new Date().toISOString(),
): Promise<Story[]> {
  let rows: any[] = [];
  if (id === 'nasa') {
    const parsed = parseXml(body);
    const items = parsed.rss?.channel?.item;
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
      const url = canonicalUrl(id === 'nasa' ? p.link : p.url);
      const host = new URL(url).hostname;
      if (id === 'nasa' && host !== 'www.nasa.gov' && !host.endsWith('.nasa.gov')) continue;
      if (id === 'usgs' && host !== 'earthquake.usgs.gov') continue;
      const raw =
        id === 'nasa'
          ? p.pubDate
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
        id === 'usgs' ? geography(title) : { country: null, region: null, geo_inferred: 0 };
      output.push({
        id: await hash(url),
        url,
        title,
        source_id: id,
        topic: id === 'nasa' ? 'Space' : 'Science',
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
        related_tool: id === 'nasa' ? 'light-travel-time' : null,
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
  if (
    'US CA MX BR AR CL CO PE PR CR GT EC UY VE PA BO HN SV NI CU DO HT JM TT'
      .split(' ')
      .includes(country)
  )
    return 'Americas';
  if (
    'JP CN IN ID PH TH VN SG MY KR TW PK BD NP LK AF IR IQ IL AE SA TR'.split(' ').includes(country)
  )
    return 'Asia';
  if ('AU NZ FJ TO PG WS VU SB'.split(' ').includes(country)) return 'Oceania';
  if (
    'GB FR DE IT ES PT NL BE CH AT IE NO SE FI DK PL CZ UA RO GR HU IS'.split(' ').includes(country)
  )
    return 'Europe';
  if ('ZA NG KE EG MA DZ GH ET TZ UG SN CM AO ZM ZW BW NA MZ'.split(' ').includes(country))
    return 'Africa';
  return null;
}
