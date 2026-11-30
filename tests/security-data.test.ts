import { it, expect, describe, beforeAll } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from 'jose';
import {
  parseStories,
  parseFx,
  parseIndicator,
  parseXml,
  safeFetch,
  canonicalUrl,
  rankStories,
} from '../src/server/adapters';
import { verifyAdminToken, sameOrigin, readJson } from '../src/server/security';
import { countries, languageCodes, messages, normalizePreferences } from '../src/lib/i18n';
import { escapeHtml } from '../src/lib/math';
let pair: Awaited<ReturnType<typeof generateKeyPair>>,
  verifier: ReturnType<typeof createLocalJWKSet>;
const env = {
  ACCESS_TEAM_DOMAIN: 'https://test-team.cloudflareaccess.com',
  ACCESS_AUD: 'app-audience',
  ADMIN_EMAILS: 'owner@example.test',
};
beforeAll(async () => {
  pair = await generateKeyPair('RS256');
  const key = await exportJWK(pair.publicKey);
  key.kid = 'test-key';
  verifier = createLocalJWKSet({ keys: [key] });
});
async function token(overrides: Record<string, unknown> = {}) {
  return new SignJWT({ email: 'owner@example.test', ...overrides })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuer(env.ACCESS_TEAM_DOMAIN)
    .setAudience('app-audience')
    .setSubject('test-subject')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(pair.privateKey);
}
describe('administrative authorization', () => {
  it('accepts verified signature, issuer, audience, lifetime and allowlisted email', async () =>
    expect((await verifyAdminToken(await token(), env, verifier)).email).toBe(
      'owner@example.test',
    ));
  it('fails closed without configuration', async () =>
    expect(verifyAdminToken(await token(), {}, verifier)).rejects.toThrow());
  it('rejects a different allowed app audience', async () =>
    expect(
      verifyAdminToken(await token(), { ...env, ACCESS_AUD: 'other' }, verifier),
    ).rejects.toThrow());
  it('rejects non-admin identity', async () =>
    expect(
      verifyAdminToken(await token({ email: 'visitor@example.test' }), env, verifier),
    ).rejects.toThrow());
  it('rejects expired token', async () => {
    const expired = await new SignJWT({ email: 'owner@example.test' })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setIssuer(env.ACCESS_TEAM_DOMAIN)
      .setAudience(env.ACCESS_AUD)
      .setSubject('x')
      .setIssuedAt(1)
      .setExpirationTime(2)
      .sign(pair.privateKey);
    await expect(verifyAdminToken(expired, env, verifier)).rejects.toThrow();
  });
  it('rejects unsigned and algorithm-confused tokens', async () =>
    expect(verifyAdminToken('eyJhbGciOiJub25lIn0.e30.', env, verifier)).rejects.toThrow());
  it('requires same-origin JSON for writes', () => {
    expect(
      sameOrigin(
        new Request('https://lab.example/api/admin', {
          method: 'POST',
          headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
        }),
      ),
    ).toBe(false);
    expect(
      sameOrigin(
        new Request('https://lab.example/api/admin', {
          method: 'POST',
          headers: { origin: 'https://lab.example', 'content-type': 'application/json' },
        }),
      ),
    ).toBe(true);
  });
  it('bounds streamed admin input', async () =>
    expect(
      readJson(new Request('https://lab.example', { method: 'POST', body: 'a'.repeat(100) }), 10),
    ).rejects.toThrow());
});
describe('untrusted feeds and data', () => {
  it('blocks XML external entities', () =>
    expect(() =>
      parseXml('<!DOCTYPE x [<!ENTITY a SYSTEM "file:///etc/passwd">]><x>&a;</x>'),
    ).toThrow());
  it('blocks unsafe source hosts before fetching', async () =>
    expect(safeFetch('http://127.0.0.1/latest')).rejects.toThrow());
  it('rejects source redirects through fetch policy', async () => {
    let options: any;
    await safeFetch('https://www.nasa.gov/feed/', {}, async (_u, o) => {
      options = o;
      return new Response('<rss/>');
    });
    expect(options.redirect).toBe('manual');
  });
  it('rejects oversized source headers', async () =>
    expect(
      safeFetch(
        'https://www.nasa.gov/feed/',
        {},
        async () => new Response('x', { headers: { 'content-length': '3000000' } }) as any,
      ),
    ).rejects.toThrow());
  it('canonicalizes tracking URLs without changing semantic params', () =>
    expect(canonicalUrl('https://www.nasa.gov/article?a=1&utm_source=x#frag')).toBe(
      'https://www.nasa.gov/article?a=1',
    ));
  it('rejects non-HTTPS discovery links', () =>
    expect(() => canonicalUrl('javascript:alert(1)')).toThrow());
  it('escapes every HTML boundary', () =>
    expect(escapeHtml('<img src=x onerror="x">')).toBe('&lt;img src=x onerror=&quot;x&quot;&gt;'));
  it('parses minimal NASA feed and ignores foreign URLs', async () => {
    const rss =
      '<rss><channel><item><title>Space update</title><link>https://www.nasa.gov/news/test/</link><pubDate>Mon, 30 Nov 2026 00:00:00 GMT</pubDate></item><item><title>Bad link</title><link>https://attacker.example/</link><pubDate>Mon, 30 Nov 2026 00:00:00 GMT</pubDate></item></channel></rss>';
    const a = await parseStories('nasa', rss, '2026-11-30T12:00:00Z');
    expect(a).toHaveLength(1);
    expect(a[0].status).toBe('published');
    expect(a[0].country).toBeNull();
    expect(a[0].id).toHaveLength(64);
    expect(rankStories([...a, ...a])).toHaveLength(1);
    expect(rankStories(a, 'JP', 'en', 'country')).toHaveLength(0);
  });
  it('ignores future-dated news', async () =>
    expect(
      await parseStories(
        'nasa',
        '<rss><channel><item><title>Future story</title><link>https://www.nasa.gov/a/</link><pubDate>2030-01-01</pubDate></item></channel></rss>',
        '2026-11-30T12:00:00Z',
      ),
    ).toHaveLength(0));
  it('World Bank drops aggregates, nulls and invalid indicator rows', () => {
    const body = JSON.stringify([
      { lastupdated: '2026-11-01' },
      [
        { country: { id: 'GB' }, value: 100, date: '2025', indicator: { id: 'SP.POP.TOTL' } },
        { country: { id: 'WLD' }, value: 1000, date: '2025', indicator: { id: 'SP.POP.TOTL' } },
        { country: { id: 'JP' }, value: null, date: '2025', indicator: { id: 'SP.POP.TOTL' } },
      ],
    ]);
    expect(parseIndicator(body, 'SP.POP.TOTL').rows).toEqual([
      { country: 'GB', year: 2025, value: 100 },
    ]);
  });
  it('malformed ECB rates fail instead of fabricating values', () =>
    expect(() => parseFx('<Envelope><Cube/></Envelope>')).toThrow());
});
describe('global configuration', () => {
  it('249 ISO entries are unique', () => {
    expect(countries).toHaveLength(249);
    expect(new Set(countries.map((c) => c.code)).size).toBe(249);
  });
  it('language registry exceeds 100 identifiers', () =>
    expect(languageCodes.length).toBeGreaterThan(100));
  it('partial interface dictionaries have complete shell keys', () => {
    for (const dict of Object.values(messages))
      expect(Object.keys(dict).sort()).toEqual(Object.keys(messages.en).sort());
  });
  it('preferences remain independent across continents', () => {
    for (const country of ['DE', 'JP', 'BR', 'IN', 'ZA', 'AU', 'CA']) {
      const p = normalizePreferences({ country, locale: 'ar', currency: 'JPY', units: 'imperial' });
      expect(p).toMatchObject({ country, locale: 'ar', currency: 'JPY', units: 'imperial' });
    }
  });
  it('rejects invalid preference values', () =>
    expect(
      normalizePreferences({ country: 'ZZ', currency: 'ZZZ', timeZone: 'Mars/Base' }),
    ).toMatchObject({ country: 'GLOBAL', currency: 'USD', timeZone: 'UTC' }));
});
