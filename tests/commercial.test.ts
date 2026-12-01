import { describe, it, expect } from 'vitest';
import { articleBody } from '../src/lib/article-format';
import { searchTerms, searchContent } from '../src/server/search';
import { approvedPublisher, adsTxt } from '../src/server/monetization';
import { geography, regionFor, parseStories } from '../src/server/adapters';
import geographyData from '../src/lib/geography.json';
import articles from '../src/data/explainers.json';
import { bySlug } from '../src/lib/tools';
import type { Env } from '../src/server/types';
const base = { PUBLIC_SITE_URL: 'https://lab.example' } as Env;
describe('commercial content boundaries', () => {
  it('formats headings while escaping editorial HTML', () => {
    expect(articleBody('## A heading\n\n<script>alert(1)</script>')).toBe(
      '<h2>A heading</h2><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>',
    );
  });
  it('treats search operators as literal words and bounds token count', () => {
    expect(searchTerms('inflation OR "interest"* NEAR(a,b)')).toEqual([
      'inflation',
      'OR',
      'interest',
      'NEAR',
      'a',
      'b',
    ]);
    expect(searchTerms('word '.repeat(100))).toHaveLength(12);
    expect(searchTerms('金利')).toEqual(['金利']);
  });
  it('does not label English calculators as translated search results', async () => {
    expect((await searchContent(base, 'interest', 'ar')).results).toHaveLength(0);
    expect((await searchContent(base, 'interest', 'en')).results.length).toBeGreaterThan(0);
  });
  it('requires publisher, approval and the certified CMP selection together', async () => {
    const env = {
      ...base,
      ADSENSE_PUBLISHER_ID: 'ca-pub-1234567890123456',
      ADSENSE_APPROVED: 'true',
      CMP_PROVIDER: 'google',
    };
    expect(approvedPublisher(env)).toBe(env.ADSENSE_PUBLISHER_ID);
    for (const change of [
      { ADSENSE_APPROVED: 'false' },
      { CMP_PROVIDER: 'custom' },
      { ADSENSE_PUBLISHER_ID: 'ca-pub-fake' },
    ])
      expect(approvedPublisher({ ...env, ...change })).toBeNull();
    expect(await (await adsTxt(env)).text()).toBe(
      'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n',
    );
  });
  it('keeps the geography database complete and geographically bounded', () => {
    expect(new Set(geographyData.map((c) => c.code)).size).toBe(249);
    for (const c of geographyData) {
      expect(c.latlng[0]).toBeGreaterThanOrEqual(-90);
      expect(c.latlng[0]).toBeLessThanOrEqual(90);
      expect(c.latlng[1]).toBeGreaterThanOrEqual(-180);
      expect(c.latlng[1]).toBeLessThanOrEqual(180);
      if (c.area !== null) expect(c.area).toBeGreaterThan(0);
    }
    expect(regionFor('BR')).toBe('Americas');
    expect(geography('New Zealand releases climate plan').country).toBe('NZ');
    expect(geography('India and Germany agree a trade deal').country).toBeNull();
    expect(geography('Jordan scores for the team').country).toBeNull();
  });
  it('accepts attributed Atom entries and rejects a foreign source link', async () => {
    const xml =
      '<feed><entry><title>New public education announcement</title><link rel="alternate" href="https://www.gov.uk/government/news/test"/><updated>2026-11-30T00:00:00Z</updated></entry><entry><title>Untrusted foreign link</title><link href="https://attacker.example/test"/><updated>2026-11-30T00:00:00Z</updated></entry></feed>';
    const rows = await parseStories('govuk', xml, '2026-11-30T12:00:00Z');
    expect(rows).toHaveLength(1);
    expect(rows[0].topic).toBe('Education');
  });
  it('excludes ECB named-author speeches from the press release adapter', async () => {
    const xml =
      '<rss><channel>' +
      ['pr', 'key']
        .map(
          (type) =>
            `<item><title>Policy announcement</title><link>https://www.ecb.europa.eu/press/${type}/test.html</link><pubDate>2026-11-30T00:00:00Z</pubDate></item>`,
        )
        .join('') +
      '</channel></rss>';
    const rows = await parseStories('ecb-news', xml, '2026-11-30T12:00:00Z');
    expect(rows).toHaveLength(1);
    expect(rows[0].url).toContain('/press/pr/');
  });
  it('links each original explainer to a working calculator and primary sources', () => {
    expect(articles).toHaveLength(6);
    for (const a of articles) {
      expect(bySlug.has(a.related_tool)).toBe(true);
      expect(a.sources.length).toBeGreaterThan(0);
      expect(a.body.length).toBeGreaterThan(1000);
    }
  });
});
