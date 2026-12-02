import type { Env, Story } from './server/types';
import { securityHeaders, requireAdmin } from './server/security';
import { adminApi, adminHtml } from './server/admin';
import { ingest } from './server/ingest';
import { rankStories, regionFor } from './server/adapters';
import { escapeHtml as e } from './lib/math';
import { countryName, validCountry, languageCodes } from './lib/i18n';
import { bySlug, tools } from './lib/tools';
import { articleBody } from './lib/article-format';
import { providers, indicators } from './lib/providers';
import { collect, allowRequest } from './server/analytics';
import { publicConfiguration, adsTxt, approvedPublisher } from './server/monetization';
import { searchContent } from './server/search';
import { translatedArticle } from './server/translations';
import { privacyMarkup } from './lib/privacy-markup';
import newsSnapshot from './data/news.json';
import countrySnapshot from './data/countries.json';
import fxSnapshot from './data/fx.json';
const newsSourceIds = providers
  .filter((p) => ['rss', 'atom', 'geojson'].includes(p.type))
  .map((p) => p.id as string);
declare const __CSS_PATH__: string;
const json = (data: unknown, status = 200, ttl = 300) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control':
        status === 200 ? `public, max-age=${ttl}, stale-while-revalidate=300` : 'no-store',
    },
  });
const text = (data: string, status = 200) =>
  new Response(data, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
function shell(title: string, body: string, env: Env, path: string, noindex = true) {
  const base = env.PUBLIC_SITE_URL?.endsWith('.invalid') ? '' : env.PUBLIC_SITE_URL;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | WhatIf Lab</title><meta name="description" content="${e(title)} — source-attributed information and transparent context from WhatIf Lab."><meta name="robots" content="${noindex || env.ENVIRONMENT !== 'production' ? 'noindex,follow' : 'index,follow'}"><link rel="canonical" href="${e(base + path)}"><link rel="stylesheet" href="${__CSS_PATH__}"></head><body><a class="skip-link" href="#main">Skip to content</a><header class="masthead container"><a class="brand" href="/en/">WhatIf<span class="brand-lab"> Lab</span></a></header><nav class="primary-nav"><div class="container nav-inner"><a href="/en/">Discover</a><a href="/en/news/">WhatIf Live</a><a href="/en/tools/">All tools</a><a href="/en/explainers/">Explainers</a><a href="/en/compare/countries/">Compare countries</a></div></nav><main class="container" id="main">${body}</main><footer><div class="container footer-bottom"><a href="/en/editorial/">Editorial policy</a><a href="/en/privacy/">Privacy</a><a href="/en/contact/">Contact</a><button class="text-button" data-open-privacy>Privacy choices</button></div></footer>${privacyMarkup}<script type="module" src="/public-runtime.js"></script></body></html>`;
}
async function newsData(env: Env) {
  if (env.DB) {
    const paused = await env.DB.prepare(
      "SELECT value FROM settings WHERE key='news_paused'",
    ).first<{ value: string }>();
    if (paused?.value === 'true')
      return { stories: [], fetchedAt: null, mode: 'paused', sources: [] };
    const [r, s] = await Promise.all([
      env.DB.prepare(
        "SELECT * FROM stories WHERE status='published' ORDER BY published_at DESC LIMIT 1000",
      ).all<Story>(),
      env.DB.prepare('SELECT id,last_success,last_error,enabled FROM sources').all<any>(),
    ]);
    return {
      stories: r.results,
      fetchedAt:
        s.results
          .filter((x) => newsSourceIds.includes(x.id) && x.enabled && x.last_success)
          .map((x) => x.last_success)
          .sort()[0] || null,
      mode: 'database',
      sources: s.results,
    };
  }
  return { ...newsSnapshot, mode: 'snapshot', sources: newsSnapshot.health };
}
async function dataset(env: Env, id: string, fallback: any) {
  if (env.DB) {
    try {
      const row = await env.DB.prepare('SELECT payload,fetched_at FROM datasets WHERE id=?')
        .bind(id)
        .first<{ payload: string; fetched_at: string }>();
      if (row) return { ...JSON.parse(row.payload), fetchedAt: row.fetched_at, mode: 'database' };
    } catch {}
  }
  return { ...fallback, mode: 'snapshot' };
}
function card(s: Story) {
  const name = providers.find((p) => p.id === s.source_id)?.name || s.source_id;
  return `<article class="news-item"><div class="meta"><span class="source-label">${e(name)}</span><span>${e(s.topic)}</span><time datetime="${e(s.published_at)}">${e(new Date(s.published_at).toUTCString())}</time></div><h2><a href="/en/news/story/${s.id}/">${e(s.title)}</a></h2><div class="meta"><span>${e(s.source_status)}</span>${s.country ? `<span>${e(countryName(s.country))}${s.geo_inferred ? ' · inferred location' : ''}</span>` : '<span>Global / unassigned location</span>'}${s.correction ? '<span>Corrected</span>' : ''}</div><a class="link small" href="${e(s.url)}" target="_blank" rel="noopener noreferrer">Read original source</a></article>`;
}
function feedContent(data: any, stories: Story[]) {
  if (data.mode === 'paused')
    return '<div class="notice">The source feed is temporarily paused for editorial review.</div>';
  const age = data.fetchedAt ? (Date.now() - Date.parse(data.fetchedAt)) / 60000 : Infinity;
  const freshness =
    data.mode === 'snapshot'
      ? `Bundled snapshot fetched ${data.fetchedAt}. Scheduled updates require an enabled deployment.`
      : data.fetchedAt
        ? `Oldest active news-source refresh: ${data.fetchedAt}.`
        : 'No successful news-source refresh is recorded.';
  const unavailable =
    data.mode === 'database'
      ? data.sources
          .filter(
            (s: any) =>
              newsSourceIds.includes(s.id) && s.enabled && (!s.last_success || s.last_error),
          )
          .map((s: any) => providers.find((p) => p.id === s.id)?.name || s.id)
      : [];
  const availability = unavailable.length
    ? ` Source refresh needs attention: ${unavailable.join(', ')}.`
    : '';
  const warning =
    age > 45
      ? ' This feed is stale relative to the 15-minute refresh target; check original sources.'
      : '';
  return `<div class="notice${age > 45 ? ' warning' : ''}">${e(freshness + warning + availability)}</div>${stories.length ? stories.map(card).join('') : '<div class="notice">No matching items in the current source coverage. Choose World or another source language. No regional coverage is implied.</div>'}`;
}
async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const u = new URL(request.url),
    path = u.pathname;
  if (path === '/') return new Response(null, { status: 302, headers: { Location: '/en/' } });
  if (path === '/api/events') return collect(request, env);
  if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
    let identity;
    try {
      identity = await requireAdmin(request, env);
    } catch {
      return text(
        shell(
          'Admin access required',
          '<h1>Administration is protected.</h1><p>Sign in through the configured Cloudflare Access application using an authorized account. Access remains closed if identity settings are absent.</p>',
          env,
          path,
        ),
        403,
      );
    }
    if (path === '/api/admin') return adminApi(request, env, identity.email);
    if (path === '/admin' || path === '/admin/')
      return text(adminHtml(identity.email, __CSS_PATH__));
    return text('Not found', 404);
  }
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  if (path === '/api/config') return json(await publicConfiguration(env), 200, 30);
  if (path === '/api/search') {
    if (env.DB && !(await allowRequest(env.DB, request, 'search', 60)))
      return json({ error: 'Please try again in a minute.' }, 429, 0);
    return json(
      await searchContent(
        env,
        u.searchParams.get('q') || '',
        u.searchParams.get('language') || 'all',
        Number(u.searchParams.get('page') || 1),
        u.searchParams.get('kind') || 'all',
      ),
      200,
      60,
    );
  }
  if (env.DB && !path.startsWith('/_astro/') && !path.endsWith('.js') && !path.endsWith('.css')) {
    try {
      const paused = await env.DB.prepare(
        "SELECT key,value FROM settings WHERE key IN('maintenance','news_paused')",
      ).all<{ key: string; value: string }>();
      if (paused.results.some((x) => x.key === 'maintenance' && x.value === 'true'))
        return new Response('Temporarily unavailable for maintenance. Please return shortly.', {
          status: 503,
          headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' },
        });
      if (
        (path.includes('/news') || path === '/feed.xml') &&
        paused.results.some((x) => x.key === 'news_paused' && x.value === 'true')
      )
        return text(
          shell(
            'Feed paused',
            '<h1>The source feed is temporarily paused.</h1><p>Source review is in progress.</p>',
            env,
            path,
          ),
          503,
        );
    } catch {}
  }
  const localized = path.match(/^\/([a-z]{2})\/articles\/([a-z0-9-]+)\/$/);
  if (localized && localized[1] !== 'en') {
    if (!env.DB || !languageCodes.includes(localized[1])) return text('Not found', 404);
    const source = '/en/articles/' + localized[2] + '/';
    const row = await env.DB.prepare(
      "SELECT t.* FROM content_translations t JOIN articles a ON t.source_path='/en/articles/'||a.slug||'/' WHERE t.locale=? AND t.source_path=? AND t.status='published' AND a.status='published' AND t.source_revision=CAST(a.revision AS TEXT)",
    )
      .bind(localized[1], source)
      .first<any>();
    if (!row) return text('Translation unavailable or awaiting review.', 404);
    const alt = await env.DB.prepare(
      "SELECT locale FROM content_translations WHERE source_path=? AND status='published'",
    )
      .bind(source)
      .all<{ locale: string }>();
    const content = translatedArticle(
      row,
      env.PUBLIC_SITE_URL,
      alt.results,
      env.ENVIRONMENT === 'production',
    );
    const html = shell(row.title, content.body, env, path, !content.index)
      .replace('<html lang="en">', `<html lang="${e(row.locale)}">`)
      .replace(/<meta name="description"[^>]+>/, '')
      .replace('</head>', content.head + '</head>');
    return text(html);
  }
  const localeMap = path.match(/^\/sitemap-([a-z]{2})\.xml$/);
  if (localeMap && localeMap[1] !== 'en') {
    if (!env.DB || !languageCodes.includes(localeMap[1])) return text('Not found', 404);
    const rows = await env.DB.prepare(
      "SELECT t.source_path,t.updated_at FROM content_translations t JOIN articles a ON t.source_path='/en/articles/'||a.slug||'/' WHERE t.locale=? AND t.status='published' AND a.status='published' AND t.source_revision=CAST(a.revision AS TEXT) LIMIT 10000",
    )
      .bind(localeMap[1])
      .all<{ source_path: string; updated_at: string }>();
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.results.map((x) => `<url><loc>${e(env.PUBLIC_SITE_URL + x.source_path.replace('/en/', '/' + localeMap[1] + '/'))}</loc><lastmod>${e(x.updated_at)}</lastmod></url>`).join('')}</urlset>`,
      { headers: { 'Content-Type': 'application/xml' } },
    );
  }
  if (path === '/sitemap-articles.xml') {
    const rows = env.DB
      ? await env.DB.prepare(
          "SELECT slug,updated_at FROM articles WHERE status='published' ORDER BY slug LIMIT 10000",
        ).all<{ slug: string; updated_at: string }>()
      : { results: [] };
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.results.map((r) => `<url><loc>${e(env.PUBLIC_SITE_URL)}/en/articles/${e(r.slug)}/</loc><lastmod>${e(r.updated_at)}</lastmod></url>`).join('')}</urlset>`,
      { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=300' } },
    );
  }
  if (path === '/api/health') {
    let ready = false;
    try {
      ready = !!(await env.DB?.prepare('SELECT COUNT(*) AS n FROM settings').first());
    } catch {}
    return json(
      {
        status: ready ? 'ready' : 'unavailable',
        build: '0.2.0',
        release: env.RELEASE_SHA || null,
        database: ready ? 'reachable' : env.DB ? 'unavailable' : 'not-configured',
        ingestionEnabled: env.INGESTION_ENABLED === 'true',
      },
      ready ? 200 : 503,
      0,
    );
  }
  if (path === '/api/fx') return json(await dataset(env, 'fx', fxSnapshot), 200, 3600);
  if (path === '/api/countries') {
    const data: any = { ...countrySnapshot, mode: 'snapshot' };
    const dates: string[] = [];
    const modes: string[] = [];
    for (const i of indicators) {
      data[i.id] = await dataset(env, i.id, {
        ...(countrySnapshot as any)[i.id],
        fetchedAt: countrySnapshot.fetchedAt,
      });
      dates.push(data[i.id].fetchedAt);
      modes.push(data[i.id].mode);
    }
    data.fetchedAt = dates.sort()[0];
    data.mode = modes.every((mode) => mode === 'database')
      ? 'database'
      : modes.every((mode) => mode === 'snapshot')
        ? 'snapshot'
        : 'mixed';
    return json(data, 200, 3600);
  }
  if (path === '/api/preferences')
    return json(
      { suggestedCountry: (request as any).cf?.country || 'GLOBAL', automaticRedirect: false },
      200,
      0,
    );
  if (path === '/robots.txt') {
    const production = env.ENVIRONMENT === 'production';
    return new Response(
      `User-agent: *\n${production ? 'Allow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /en/embed/\nDisallow: /en/search/' : 'Disallow: /'}\nSitemap: ${env.PUBLIC_SITE_URL}/sitemap-index.xml\n`,
      { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=3600' } },
    );
  }
  if (path === '/ads.txt') return adsTxt(env);
  if (path === '/feed.xml') {
    const data = await newsData(env);
    const items = rankStories(data.stories as Story[], 'GLOBAL', 'all', 'latest').slice(0, 30);
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>WhatIf Lab source discovery</title><link>${e(env.PUBLIC_SITE_URL)}/en/news/</link><description>Attributed official source headlines. Official source discovery; coverage is described in the source registry. Snapshot and source dates remain distinct.</description>${items.map((s) => `<item><title>${e(s.title)}</title><link>${e(s.url)}</link><guid isPermaLink="false">${s.id}</guid><pubDate>${new Date(s.published_at).toUTCString()}</pubDate><source url="${e(providers.find((p) => p.id === s.source_id)?.url || s.url)}">${e(s.source_id)}</source></item>`).join('')}</channel></rss>`,
      {
        headers: {
          'Content-Type': 'application/rss+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      },
    );
  }
  if (path.startsWith('/en/news/story/')) {
    const id = path.split('/')[4];
    if (!/^[a-f0-9]{64}$/.test(id || '')) return text('Not found', 404);
    let story: Story | null = null;
    if (env.DB) {
      story = await env.DB.prepare('SELECT * FROM stories WHERE id=?').bind(id).first<Story>();
    } else story = (newsSnapshot.stories as Story[]).find((s) => s.id === id) || null;
    if (!story || story.status === 'draft') return text('Not found', 404);
    const src = providers.find((p) => p.id === story!.source_id)!;
    const body =
      story.status === 'retracted'
        ? `<h1>Story retracted</h1><p>${e(story.correction || 'This item is no longer published.')}</p>`
        : `<article class="prose"><div class="eyebrow">${e(src.name)} · Source discovery</div><h1>${e(story.title)}</h1><p>Source publication: ${e(story.published_at)}<br/>Source update: ${e(story.updated_at)}<br/>Fetched: ${e(story.fetched_at)}</p><p>${e(story.source_status)}${story.geo_inferred ? ' · Location inferred from the source title; verify the original record.' : ''}</p>${story.correction ? `<div class="notice">Correction (revision ${story.revision}): ${e(story.correction)}</div>` : ''}<p><a class="button" href="${e(story.url)}" target="_blank" rel="noopener noreferrer">Read the original source</a></p><p>WhatIf Lab provides discovery metadata. This page does not reproduce the source article or independently verify every upstream claim.</p>${story.related_tool && bySlug.has(story.related_tool) ? `<h2>Explore the scale</h2><p><a class="link" href="/en/tools/${story.related_tool}/">${e(bySlug.get(story.related_tool)!.title)}</a></p><p>This related tool uses its own stated assumptions. It is not a prediction about this event.</p>` : ''}<p class="small">Attribution: ${e(src.name)}. <a class="link" href="${e(src.terms)}">Source terms</a>.</p></article>`;
    return text(shell(story.title, body, env, path), story.status === 'retracted' ? 410 : 200);
  }
  if (path === '/en/news/' || /^\/en\/news\/country\/[a-z]{2}\/$/.test(path)) {
    const data = await newsData(env);
    let country = (
      u.searchParams.get('country') ||
      path.match(/country\/([a-z]{2})/)?.[1] ||
      'GLOBAL'
    ).toUpperCase();
    if (!validCountry(country)) return text('Unknown country edition', 400);
    const lang = u.searchParams.get('language') || 'all';
    if (lang !== 'all' && !languageCodes.includes(lang))
      return text('Unknown source language', 400);
    const view = u.searchParams.get('view') || 'for-you',
      topic = u.searchParams.get('topic');
    let items = rankStories(data.stories as Story[], country, lang, view, regionFor(country));
    if (topic) items = items.filter((s) => s.topic === topic);
    const response = await env.ASSETS.fetch(new Request(new URL('/en/news/', u.origin)));
    const html = new HTMLRewriter()
      .on('#news-feed', {
        element(el) {
          el.setInnerContent(feedContent(data, items.slice(0, 40)), { html: true });
        },
      })
      .on('#news-heading', {
        element(el) {
          el.setInnerContent(
            country === 'GLOBAL'
              ? 'Your world, with context.'
              : `${e(countryName(country))} edition`,
            { html: true },
          );
        },
      })
      .on('.news-filters a', {
        element(el) {
          const href = el.getAttribute('href');
          if (href) {
            const target = new URL(href, u.origin);
            target.searchParams.set('country', country);
            target.searchParams.set('language', lang);
            el.setAttribute('href', target.pathname + target.search);
          }
        },
      })
      .transform(response);
    return html;
  }
  if (path.startsWith('/en/articles/')) {
    const slug = path.split('/')[3];
    if (!env.DB || !/^[a-z0-9-]+$/.test(slug)) return text('Not found', 404);
    const row = await env.DB.prepare("SELECT * FROM articles WHERE slug=? AND status!='draft'")
      .bind(slug)
      .first<any>();
    if (!row) return text('Not found', 404);
    if (row.status === 'retracted')
      return text(
        shell('Explainer retracted', '<h1>This explainer has been retracted.</h1>', env, path),
        410,
      );
    const body = `<article class="prose"><div class="eyebrow">Original explainer · ${e(row.category)}</div><h1>${e(row.title)}</h1><p class="small muted">Updated ${e(row.updated_at)} · Revision ${row.revision}</p>${articleBody(row.body)}<h2>Sources</h2><ul>${JSON.parse(
      row.source_urls,
    )
      .map(
        (s: string) =>
          `<li><a href="${e(s)}" target="_blank" rel="noopener noreferrer">${e(s)}</a></li>`,
      )
      .join(
        '',
      )}</ul>${row.related_tool && bySlug.has(row.related_tool) ? `<h2>Try the calculation</h2><p>Change the assumptions below. Results are illustrative; the full tool explains its methodology.</p><iframe class="article-calculator" src="/en/embed/${e(row.related_tool)}/" title="${e(bySlug.get(row.related_tool)!.title)}" loading="lazy"></iframe><p><a class="button secondary" href="/en/tools/${e(row.related_tool)}/">Open full calculator and methodology</a></p>` : ''}</article>`;
    const variants = await env.DB.prepare(
      "SELECT locale FROM content_translations WHERE source_path=? AND status='published'",
    )
      .bind(path)
      .all<{ locale: string }>();
    const alternates = [{ locale: 'en' }, ...variants.results]
      .map(
        (x) =>
          `<link rel="alternate" hreflang="${e(x.locale)}" href="${e(env.PUBLIC_SITE_URL + '/' + x.locale + '/articles/' + slug + '/')}">`,
      )
      .join('');
    const schema = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: row.title,
      dateModified: row.updated_at,
      inLanguage: 'en',
      url: env.PUBLIC_SITE_URL + path,
      author: { '@type': 'Organization', name: 'WhatIf Lab' },
      citation: JSON.parse(row.source_urls),
    }).replace(/</g, '\\u003c');
    return text(
      shell(
        row.title,
        body +
          '<aside class="ad-slot" data-ad-placement="article-end" hidden aria-label="Advertisement"></aside>',
        env,
        path,
        false,
      ).replace(
        '</head>',
        alternates +
          `<link rel="alternate" hreflang="x-default" href="${e(env.PUBLIC_SITE_URL + path)}"><script type="application/ld+json">${schema}</script></head>`,
      ),
    );
  }
  if (path.startsWith('/en/category/') && env.DB) {
    const slug = path.split('/')[3];
    const category = await env.DB.prepare('SELECT * FROM categories WHERE slug=? AND enabled=1')
      .bind(slug)
      .first<any>();
    if (category) {
      const articles = await env.DB.prepare(
        "SELECT slug,title FROM articles WHERE category=? AND status='published' LIMIT 100",
      )
        .bind(slug)
        .all<any>();
      if (articles.results.length)
        return text(
          shell(
            category.name,
            `<h1>${e(category.name)}</h1><p>${e(category.description)}</p>${tools
              .filter((t) => t.category.toLowerCase().replaceAll(' ', '-') === slug)
              .map(
                (t) =>
                  `<article class="news-item"><div class="eyebrow">Calculator</div><h2><a href="/en/tools/${e(t.slug)}/">${e(t.title)}</a></h2><p>${e(t.description)}</p></article>`,
              )
              .join(
                '',
              )}<h2>Original explainers</h2>${articles.results.map((a) => `<article class="news-item"><h2><a href="/en/articles/${e(a.slug)}/">${e(a.title)}</a></h2></article>`).join('')}`,
            env,
            path,
            false,
          ),
        );
    }
  }
  let response = await env.ASSETS.fetch(request);
  if (path === '/en/' && response.ok) {
    const data = await newsData(env);
    response = new HTMLRewriter()
      .on('#home-news', {
        element(el) {
          el.setInnerContent(feedContent(data, rankStories(data.stories as Story[]).slice(0, 3)), {
            html: true,
          });
        },
      })
      .transform(response);
  }
  if (path === '/sitemap-index.xml' && env.DB && response.ok) {
    const locales = await env.DB.prepare(
      "SELECT DISTINCT locale FROM content_translations WHERE status='published'",
    ).all<{ locale: string }>();
    const xml = (await response.text()).replace(
      '</sitemapindex>',
      locales.results
        .filter((x) => languageCodes.includes(x.locale))
        .map(
          (x) => `<sitemap><loc>${e(env.PUBLIC_SITE_URL)}/sitemap-${x.locale}.xml</loc></sitemap>`,
        )
        .join('') + '</sitemapindex>',
    );
    response = new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
  }
  if (path === '/en/explainers/' && response.ok && env.DB) {
    const rows = await env.DB.prepare(
      "SELECT slug,title,category,substr(body,1,200) AS summary FROM articles WHERE status='published' ORDER BY updated_at DESC LIMIT 100",
    ).all<any>();
    response = new HTMLRewriter()
      .on('#explainer-list', {
        element(el) {
          el.setInnerContent(
            rows.results
              .map(
                (a) =>
                  `<article><div class="eyebrow">${e(a.category)}</div><h2><a href="/en/articles/${e(a.slug)}/">${e(a.title)}</a></h2><p>${e(a.summary)}…</p></article>`,
              )
              .join('') || '<p>No published explainers are available.</p>',
            { html: true },
          );
        },
      })
      .transform(response);
  }
  if (path === '/en/status/' && response.ok) {
    const statuses = env.DB
      ? (
          await env.DB.prepare(
            'SELECT id,enabled,last_success,last_attempt,failures,next_retry FROM sources',
          ).all<any>()
        ).results
      : [];
    const rows = providers
      .map((p) => {
        const state = statuses.find((x) => x.id === p.id);
        return `<tr><th scope="row">${e(p.name)}</th><td>${state ? (state.enabled ? 'Enabled' : 'Disabled') : 'Not deployed'}</td><td>${e(state?.last_success || 'No recorded live refresh')}</td><td>${e(state?.failures || 0)}</td><td>${e(p.coverage)}</td></tr>`;
      })
      .join('');
    response = new HTMLRewriter()
      .on('#provider-status', {
        element(el) {
          el.setInnerContent(
            `<table><caption>Recorded provider state</caption><thead><tr><th>Source</th><th>State</th><th>Last successful refresh</th><th>Consecutive failures</th><th>Coverage</th></tr></thead><tbody>${rows}</tbody></table>`,
            { html: true },
          );
        },
      })
      .transform(response);
  }
  if (path === '/en/trending/' && response.ok) {
    const data = await newsData(env);
    const counts = new Map<string, { recent: number; previous: number }>();
    for (const story of data.stories) {
      const age = Date.now() - Date.parse(story.published_at);
      if (age < 0 || age > 48 * 3600000) continue;
      const group = counts.get(story.topic) || { recent: 0, previous: 0 };
      if (age < 24 * 3600000) group.recent++;
      else group.previous++;
      counts.set(story.topic, group);
    }
    const topics = [...counts].sort((a, b) => b[1].recent - a[1].recent);
    const topicHtml = topics.length
      ? `<div class="table-wrap"><table><caption>Article counts in connected sources, not worldwide trends</caption><thead><tr><th>Topic</th><th>Last 24 hours</th><th>Previous 24 hours</th></tr></thead><tbody>${topics.map(([topic, c]) => `<tr><th><a href="/en/news/?topic=${encodeURIComponent(topic)}">${e(topic)}</a></th><td>${c.recent}</td><td>${c.previous}</td></tr>`).join('')}</tbody></table></div>`
      : '<p>Insufficient recent coverage to report a trend.</p>';
    const popular = env.DB
      ? (
          await env.DB.prepare(
            "SELECT path,SUM(count) AS count FROM analytics_daily WHERE event='tool_complete' AND day>=? GROUP BY path HAVING SUM(count)>=5 ORDER BY count DESC LIMIT 10",
          )
            .bind(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10))
            .all<{ path: string; count: number }>()
        ).results
      : [];
    response = new HTMLRewriter()
      .on('#coverage-trends', {
        element(el) {
          el.setInnerContent(
            `<p class="small muted">Source refresh: ${e(data.fetchedAt || 'Unavailable')}. ${data.mode === 'snapshot' ? 'Bundled snapshot; not a live trend.' : ''}</p>` +
              topicHtml,
            { html: true },
          );
        },
      })
      .on('#popular-tools', {
        element(el) {
          if (popular.length)
            el.setInnerContent(
              '<ul>' +
                popular
                  .map(
                    (x) =>
                      `<li><a href="${e(x.path)}">${e(bySlug.get(x.path.split('/')[3])?.title || x.path)}</a> · ${x.count} observed calculations</li>`,
                  )
                  .join('') +
                '</ul>',
              { html: true },
            );
        },
      })
      .transform(response);
  }
  if (path === '/en/search/' && response.ok) {
    if (env.DB && !(await allowRequest(env.DB, request, 'search', 60)))
      return text('Please try again in a minute.', 429);
    const q = (u.searchParams.get('q') || '').slice(0, 100).toLowerCase();
    const result = await searchContent(
      env,
      q,
      u.searchParams.get('language') || 'all',
      Number(u.searchParams.get('page') || 1),
      u.searchParams.get('kind') || 'all',
    );
    const pageLink = (page: number) => {
      const link = new URL(u);
      link.searchParams.set('page', String(page));
      return e(link.pathname + link.search);
    };
    const content =
      result.results
        .map(
          (r) =>
            `<article><div class="eyebrow">${e(r.kind)} · ${e(r.locale)}</div><h2><a href="${e(r.path)}">${e(r.title)}</a></h2><p>${e(r.excerpt)}</p></article>`,
        )
        .join('') || '<p>No matching published content. Try another term or language.</p>';
    response = new HTMLRewriter()
      .on('#content-search-results', {
        element(el) {
          el.setInnerContent(
            content +
              `<nav aria-label="Search pages">${result.page > 1 ? `<a class="button secondary" href="${pageLink(result.page - 1)}">Previous page</a>` : ''} ${result.total > result.page * 20 ? `<a class="button secondary" href="${pageLink(result.page + 1)}">Next page</a>` : ''}</nav>`,
            { html: true },
          );
        },
      })
      .on('#search-status', {
        element(el) {
          el.setInnerContent(
            `${result.limited ? 'At least ' : ''}${result.total} matching published items · page ${result.page}${result.available ? '' : ' · Database search unavailable'}`,
          );
        },
      })
      .on('#search-kind option', {
        element(el) {
          if (el.getAttribute('value') === (u.searchParams.get('kind') || 'all'))
            el.setAttribute('selected', '');
        },
      })
      .on('#search-page-input', {
        element(el) {
          el.setAttribute('value', q);
        },
      })
      .transform(response);
  }
  return response;
}
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    let response: Response;
    try {
      response = await route(request, env, ctx);
    } catch (error) {
      console.error('request_failure', error instanceof Error ? error.name : 'unknown');
      response = json({ error: 'The service is temporarily unavailable. Please retry.' }, 503, 0);
    }
    const secured = securityHeaders(
      response,
      new URL(request.url).pathname,
      env.ENVIRONMENT === 'production',
      !!approvedPublisher(env),
    );
    if (env.ENVIRONMENT !== 'production') secured.headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (request.method === 'HEAD')
      return new Response(null, { status: secured.status, headers: secured.headers });
    return secured;
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      ingest(env).catch((e) =>
        console.error('ingestion_failure', e instanceof Error ? e.name : 'unknown'),
      ),
    );
  },
};
