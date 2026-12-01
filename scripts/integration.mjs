import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';
import { readFile, stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
const root = path.resolve('dist/client');
const pair = await generateKeyPair('RS256');
const jwk = await exportJWK(pair.publicKey);
jwk.kid = 'integration-key';
const audience = 'integration-audience',
  issuer = 'https://integration.cloudflareaccess.com';
let calls = 0;
const outbound = async (request) => {
  calls++;
  const u = new URL(request.url);
  if (u.hostname === 'integration.cloudflareaccess.com')
    return new Response(JSON.stringify({ keys: [jwk] }), {
      headers: { 'Content-Type': 'application/json' },
    });
  if (u.hostname === 'www.nasa.gov')
    return new Response(
      `<rss><channel><item><title>Integration official announcement</title><link>https://www.nasa.gov/test-announcement/</link><pubDate>${new Date(Date.now() - 60000).toUTCString()}</pubDate></item></channel></rss>`,
    );
  if (u.hostname === 'earthquake.usgs.gov')
    return new Response(JSON.stringify({ type: 'FeatureCollection', features: [] }));
  return new Response('Fixture unavailable', { status: 503 });
};
const serve = async (request) => {
  const u = new URL(request.url);
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const filename = path.resolve(root, '.' + p);
  if (!filename.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 });
  try {
    const bytes = await readFile(filename);
    return new Response(bytes, {
      headers: {
        'Content-Type': filename.endsWith('.html')
          ? 'text/html'
          : filename.endsWith('.css')
            ? 'text/css'
            : filename.endsWith('.js')
              ? 'application/javascript'
              : 'application/octet-stream',
      },
    });
  } catch {
    return new Response(await readFile(path.join(root, '404.html')), {
      status: 404,
      headers: { 'Content-Type': 'text/html' },
    });
  }
};
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: 'dist/server/index.js',
    compatibilityDate: '2026-11-30',
    compatibilityFlags: ['nodejs_compat'],
    host: '127.0.0.1',
    port: 0,
    cf: false,
    d1Databases: { DB: 'integration' },
    serviceBindings: { ASSETS: serve },
    outboundService: outbound,
    bindings: {
      PUBLIC_SITE_URL: 'https://lab.example',
      ENVIRONMENT: 'staging',
      ACCESS_TEAM_DOMAIN: issuer,
      ACCESS_AUD: audience,
      ADMIN_EMAILS: 'owner@example.test',
      INGESTION_ENABLED: 'true',
      MAX_ITEMS_PER_RUN: '20',
      MAX_DAILY_INGESTIONS: '2',
    },
  }),
);
let checks = 0;
const check = (condition, label) => {
  assert.ok(condition, label);
  checks++;
  console.log('PASS', label);
};
try {
  const db = await mf.getD1Database('DB');
  for (const file of (await readdir('migrations')).filter((x) => x.endsWith('.sql')).sort()) {
    const migration = await readFile('migrations/' + file, 'utf8');
    await db.exec(migration);
    await db.exec(migration);
  }
  check(true, 'D1 migration applies and is idempotent');
  const jwt = await new SignJWT({ email: 'owner@example.test' })
    .setProtectedHeader({ alg: 'RS256', kid: jwk.kid })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject('integration-owner')
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(pair.privateKey);
  const headers = {
    'cf-access-jwt-assertion': jwt,
    'content-type': 'application/json',
    origin: 'https://lab.example',
  };
  const get = (url, extra = {}) => mf.dispatchFetch('https://lab.example' + url, extra);
  const post = (body) => get('/api/admin', { method: 'POST', headers, body: JSON.stringify(body) });
  check((await get('/admin/')).status === 403, 'anonymous admin page denied');
  check((await get('/api/admin')).status === 403, 'anonymous admin API denied');
  check(
    (await get('/api/admin', { headers: { 'cf-access-jwt-assertion': 'fake' } })).status === 403,
    'forged JWT denied',
  );
  const authed = await get('/api/admin', { headers });
  check(
    authed.status === 200 && Boolean((await authed.json()).actor),
    'valid signed JWT receives measured admin data',
  );
  check(
    (
      await get('/api/admin', {
        method: 'POST',
        headers: { ...headers, origin: 'https://attacker.example' },
        body: '{}',
      })
    ).status === 403,
    'cross-origin write denied',
  );
  check((await get('/en/tools/compound-interest/')).status === 200, 'crawlable calculator serves');
  check((await get('/missing/')).status === 404, 'missing page returns 404');
  const embed = await get('/en/embed/compound-interest/');
  check(
    embed.headers.get('content-security-policy').includes('frame-ancestors *'),
    'embed framing enabled only on tool embed route',
  );
  check(
    (await get('/en/')).headers.get('x-frame-options') === 'SAMEORIGIN',
    'regular pages protected from external framing',
  );
  check((await get('/ads.txt')).status === 404, 'unconfigured ads.txt does not invent a publisher');
  let r = await post({
    action: 'category',
    slug: 'economy',
    name: 'Economy',
    description: 'Reviewed economic context and original explainers.',
    enabled: true,
  });
  check(r.status === 200, 'category write succeeds');
  const article = {
    action: 'article',
    slug: 'understanding-rates',
    title: 'Understanding a rate change',
    body: 'This is an integration fixture for a reviewed article. '.repeat(5),
    category: 'economy',
    status: 'published',
    sources: ['https://www.ecb.europa.eu/'],
    relatedTool: 'interest-rate-impact',
    revision: 0,
  };
  r = await post(article);
  check(r.status === 200, 'reviewed article publishes with sources');
  check(
    (await get('/en/articles/understanding-rates/')).status === 200,
    'published article route serves',
  );
  check(
    (await get('/en/category/economy/')).status === 200,
    'category with published content serves',
  );
  check((await get('/sitemap-articles.xml')).status === 200, 'original article sitemap serves');
  const edits = await Promise.all([
    post({ ...article, body: 'First concurrent edit. '.repeat(15), revision: 1 }),
    post({ ...article, body: 'Second concurrent edit. '.repeat(15), revision: 1 }),
  ]);
  check(
    edits.filter((x) => x.status === 200).length === 1 &&
      edits.filter((x) => x.status === 409).length === 1,
    'concurrent article edits have one winner and one conflict',
  );
  const articleLog = await db
    .prepare("SELECT COUNT(*) AS n FROM audit_log WHERE target='understanding-rates'")
    .first();
  check(articleLog.n === 2, 'only successful article mutations produce audit records');
  await db.prepare("UPDATE sources SET enabled=0 WHERE id NOT IN('nasa','usgs')").run();
  r = await post({ action: 'ingest' });
  console.log('Ingestion diagnostic:', r.status, await r.clone().text());
  check(
    r.status === 200 && (await r.json()).status === 'succeeded',
    'bounded source ingestion runs',
  );
  const story = await db.prepare('SELECT * FROM stories LIMIT 1').first();
  check(story && story.source_id === 'nasa', 'attributed source item stored');
  const storyAction = {
    action: 'story',
    id: story.id,
    title: 'Corrected official announcement',
    status: 'retracted',
    reason: 'Integration test withdrawal with recorded reason.',
    revision: 1,
  };
  const results = await Promise.all([
    post(storyAction),
    post({ ...storyAction, title: 'A competing correction' }),
  ]);
  check(
    results.filter((x) => x.status === 200).length === 1 &&
      results.filter((x) => x.status === 409).length === 1,
    'concurrent story correction detects conflict',
  );
  check(
    (await get('/en/news/story/' + story.id + '/')).status === 410,
    'retracted story direct route returns 410',
  );
  const feed = await get('/feed.xml');
  check(!(await feed.text()).includes(story.id), 'retracted story omitted from RSS');
  await db.prepare("UPDATE sources SET last_success=NULL WHERE id='nasa'").run();
  await post({ action: 'ingest' });
  const preserved = await db
    .prepare('SELECT status,correction FROM stories WHERE id=?')
    .bind(story.id)
    .first();
  check(
    preserved.status === 'retracted' && !!preserved.correction,
    'source refresh does not republish retraction',
  );
  r = await post({ action: 'ingest' });
  check((await r.json()).status === 'daily-budget-exhausted', 'daily ingestion budget enforced');
  r = await post({
    action: 'translation',
    locale: 'es',
    key: 'test.message',
    text: 'Texto revisado',
    status: 'reviewed',
  });
  check(r.status === 200, 'translation memory persists reviewed state');
  r = await post({ action: 'setting', key: 'ads_enabled', value: true });
  check(r.status === 400, 'ad activation gate cannot be bypassed in admin');
  const fx = await (await get('/api/fx')).json();
  check(fx.rates.EUR === 1 && Boolean(fx.date), 'FX fallback exposes a dated reference dataset');
  const country = await (await get('/api/countries')).json();
  check(country['SP.POP.TOTL'].rows.length > 200, 'country data available with observation years');
  await db
    .prepare('INSERT INTO datasets(id,payload,fetched_at,source_date) VALUES(?,?,?,?)')
    .bind(
      'SP.POP.TOTL',
      JSON.stringify(country['SP.POP.TOTL']),
      '2030-01-01T00:00:00.000Z',
      '2026-01-01',
    )
    .run();
  const mixedCountry = await (await get('/api/countries')).json();
  check(
    mixedCountry.mode === 'mixed' &&
      mixedCountry.fetchedAt === country.fetchedAt &&
      mixedCountry['SP.POP.TOTL'].fetchedAt === '2030-01-01T00:00:00.000Z',
    'mixed datasets preserve provenance and do not claim every observation was freshly fetched',
  );
  // Commercial flows use the same signed identity and real D1/FTS triggers.
  await db.prepare("DELETE FROM usage_counters WHERE key LIKE 'admin:%'").run();
  check((await get('/api/health')).status === 200, 'readiness checks the D1 schema');
  const seeded = await get('/en/articles/understanding-rate-changes/');
  const seededHtml = await seeded.text();
  check(
    seeded.status === 200 &&
      seededHtml.includes('<h2>') &&
      seededHtml.includes('class="article-calculator"'),
    'seeded original explainer renders semantic sections and working calculator embed',
  );
  const money = await (await get('/en/category/money/')).text();
  check(
    money.includes('/en/tools/compound-interest/') &&
      money.includes('/en/articles/understanding-rate-changes/'),
    'category preserves calculators alongside original articles',
  );
  check(
    (await (await get('/api/search?q=rate&kind=article')).json()).results.some(
      (x) => x.id === 'understanding-rate-changes',
    ),
    'FTS search finds published original content',
  );
  check(
    (await get('/api/search?q=%22%20OR%20%2A%20NEAR%28')).status === 200,
    'FTS operators in public input cannot become query syntax',
  );
  check(
    (await (await get('/api/config')).json()).ads === null,
    'unconfigured publisher exposes no advertising loader configuration',
  );
  const event = {
    consent: true,
    id: crypto.randomUUID(),
    session: crypto.randomUUID(),
    event: 'page_view',
    path: '/en/tools/compound-interest/',
    country: 'DE',
    locale: 'ar',
  };
  const sendEvent = (body, origin = 'https://lab.example') =>
    get('/api/events', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    });
  check(
    (await sendEvent(event, 'https://attacker.example')).status === 403,
    'cross-origin analytics rejected',
  );
  check(
    (await sendEvent({ ...event, consent: false })).status === 400,
    'measurement requires explicit consent',
  );
  check((await sendEvent(null)).status === 400, 'non-object analytics payload is a client error');
  check(
    (await sendEvent({ ...event, path: event.path + '?principal=123' })).status === 400,
    'analytics rejects query strings that may contain calculator values',
  );
  check(
    (await sendEvent(event)).status === 204 && (await sendEvent(event)).status === 204,
    'consented analytics accepts retried events',
  );
  const aggregate = await db
    .prepare("SELECT SUM(count) AS n FROM analytics_daily WHERE event='page_view'")
    .first();
  const sessions = await db.prepare('SELECT pages FROM analytics_sessions').first();
  check(
    aggregate.n === 1 && sessions.pages === 1,
    'event retry is counted once in aggregates and session pages',
  );
  check(
    (await sendEvent({ ...event, id: crypto.randomUUID(), event: 'LCP', value: Infinity }))
      .status === 400,
    'invalid performance sample rejected',
  );
  const report = await (await get('/api/admin?resource=analytics', { headers })).json();
  check(
    report.dimensions[0].country === 'DE' && report.dimensions[0].locale === 'ar',
    'admin reports measured independent country and language dimensions',
  );
  await post({ action: 'setting', key: 'analytics_enabled', value: false });
  await sendEvent({ ...event, id: crypto.randomUUID() });
  check(
    (await db.prepare('SELECT COUNT(*) AS n FROM analytics_events').first()).n === 1,
    'measurement kill switch stops recording',
  );
  await post({ action: 'setting', key: 'analytics_enabled', value: true });
  const translation = {
    action: 'content-translation',
    locale: 'es',
    sourcePath: '/en/articles/understanding-rates/',
    title: 'Una explicación de tipos de interés',
    description: 'Traducción de prueba: comprueba el flujo de revisión antes de publicar.',
    body: 'Contenido de prueba en español para verificar la publicación y la revisión de fuentes. '.repeat(
      4,
    ),
    status: 'draft',
    revision: 0,
  };
  check((await post(translation)).status === 200, 'complete article translation saved as a draft');
  check(
    (await get('/es/articles/understanding-rates/')).status === 404,
    'draft translation cannot be visited publicly',
  );
  check(
    (await post({ ...translation, status: 'published', revision: 1 })).status === 400,
    'unreviewed translation cannot be published',
  );
  check(
    (await post({ ...translation, status: 'reviewed', revision: 1 })).status === 400,
    'review requires explicit verification of text and calculations',
  );
  check(
    (await post({ ...translation, status: 'reviewed', revision: 1, verified: true })).status ===
      200,
    'translation review records the authenticated reviewer',
  );
  check(
    (
      await post({
        ...translation,
        status: 'published',
        revision: 2,
        body: translation.body + 'Changed.',
      })
    ).status === 400,
    'changing the reviewed translation requires fresh review',
  );
  check(
    (await post({ ...translation, status: 'published', revision: 2 })).status === 200,
    'unchanged reviewed translation publishes',
  );
  const localized = await get('/es/articles/understanding-rates/');
  const localizedHtml = await localized.text();
  check(
    localized.status === 200 &&
      localizedHtml.includes('<html lang="es">') &&
      localizedHtml.includes('hreflang="es"'),
    'published translation has language metadata and alternates',
  );
  check(
    (await (await get('/sitemap-es.xml')).text()).includes('/es/articles/understanding-rates/'),
    'published translation enters the locale sitemap',
  );
  check(
    (await (await get('/api/search?q=explicación&language=es')).json()).results.length === 1,
    'published translation enters language-specific FTS search',
  );
  check(
    (
      await post({
        ...article,
        body: 'New source revision requires translation review. '.repeat(10),
        revision: 2,
      })
    ).status === 200,
    'source revision edits successfully',
  );
  check(
    (await get('/es/articles/understanding-rates/')).status === 404 &&
      !(await (await get('/sitemap-es.xml')).text()).includes('/es/articles/understanding-rates/'),
    'source edit withdraws stale translation from route and sitemap',
  );
  check(
    (await (await get('/api/search?q=explicación&language=es')).json()).results.length === 0,
    'source edit atomically removes the stale translation from FTS',
  );
  check(
    (await (await get('/api/search?q=official&kind=news')).json()).results.length === 0,
    'retracted source news stays absent from search',
  );
  const alerts = await db
    .prepare("SELECT * FROM operational_alerts WHERE id='ingest-budget' AND resolved_at IS NULL")
    .first();
  check(!!alerts, 'daily ingestion limit creates an operational alert');
  await post({ action: 'setting', key: 'news_paused', value: true });
  check((await get('/feed.xml')).status === 503, 'news kill switch pauses public RSS');
  check(
    (await (await get('/en/')).text()).includes('temporarily paused for editorial review'),
    'news kill switch also removes homepage news',
  );
  await post({ action: 'setting', key: 'news_paused', value: false });
  await db.prepare('DROP TABLE settings').run();
  check(
    (await get('/api/health')).status === 503,
    'readiness fails when the required database schema is unavailable',
  );
  // Retraction resilience: when the configured D1 source table is unavailable,
  // serving a bundled copy could resurrect an editorial withdrawal.
  await db.exec('DROP TABLE stories;');
  check((await get('/en/news/')).status === 503, 'news fails closed on D1 failure');
  const snapshot = JSON.parse(await readFile('src/data/news.json', 'utf8'));
  check(
    (await get('/en/news/story/' + snapshot.stories[0].id + '/')).status === 503,
    'story lookup never falls back around a D1 error',
  );
  console.log(
    `Integration checks: ${checks} passed; outbound calls: ${calls}. Test fixtures stayed in an ephemeral database.`,
  );
} finally {
  await mf.dispose();
}
