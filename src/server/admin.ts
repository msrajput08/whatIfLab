import { sameOrigin, readJson, safeOutbound } from './security';
import { bySlug } from '../lib/tools';
import { providers } from '../lib/providers';
import { languageCodes } from '../lib/i18n';
import { ingest } from './ingest';
import type { Env } from './types';
import { analyticsReport } from './analytics';
import { approvedPublisher } from './monetization';
import { saveTranslation } from './translations';
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
const str = (v: unknown, min: number, max: number) => {
  if (typeof v !== 'string' || v.trim().length < min || v.length > max)
    throw Error(`Text must be ${min}–${max} characters.`);
  return v.trim();
};
const slug = (v: unknown) => {
  const s = str(v, 1, 100);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) throw Error('Use a lowercase hyphenated identifier.');
  return s;
};
async function audit(
  db: D1Database,
  actor: string,
  action: string,
  target: string,
  details: unknown,
  conditional = false,
) {
  return db
    .prepare(
      conditional
        ? 'INSERT INTO audit_log(actor,action,target,details,created_at) SELECT ?,?,?,?,? WHERE changes()=1'
        : 'INSERT INTO audit_log(actor,action,target,details,created_at) VALUES(?,?,?,?,?)',
    )
    .bind(actor, action, target, JSON.stringify(details), new Date().toISOString());
}
export async function adminApi(request: Request, env: Env, actor: string) {
  if (!env.DB) return json({ error: 'D1 is not configured.' }, 503);
  const db = env.DB,
    url = new URL(request.url);
  if (request.method === 'GET') {
    const tables = [
      'sources',
      'categories',
      'datasets',
      'jobs',
      'audit_log',
      'stories',
      'articles',
      'translations',
      'settings',
      'ad_placements',
      'operational_alerts',
      'content_translations',
    ];
    const resource = url.searchParams.get('resource') || 'overview';
    if (resource === 'analytics') return json(await analyticsReport(db));
    if (resource === 'operations') {
      const [usage, alerts, translationStatus] = await Promise.all([
        db
          .prepare(
            "SELECT key,count FROM usage_counters WHERE key LIKE 'ingest:%' ORDER BY key DESC LIMIT 7",
          )
          .all(),
        db.prepare('SELECT * FROM operational_alerts ORDER BY observed_at DESC LIMIT 50').all(),
        db
          .prepare(
            'SELECT locale,status,COUNT(*) AS count FROM content_translations GROUP BY locale,status',
          )
          .all(),
      ]);
      return json({
        usage: usage.results,
        alerts: alerts.results,
        translations: translationStatus.results,
        adsDeploymentReady: !!approvedPublisher(env),
        externalSearchConsole: 'Not connected; no impressions or rankings are inferred.',
        billing:
          'Cloudflare account billing must be read in the owner account; ingestion counters are not currency charges.',
      });
    }
    if (resource === 'overview') {
      const [stories, jobs, articles, health] = await Promise.all([
        db.prepare('SELECT status,COUNT(*) AS count FROM stories GROUP BY status').all(),
        db.prepare('SELECT * FROM jobs ORDER BY started_at DESC LIMIT 10').all(),
        db.prepare('SELECT status,COUNT(*) AS count FROM articles GROUP BY status').all(),
        db.prepare('SELECT * FROM sources').all(),
      ]);
      return json({
        stories: stories.results,
        articles: articles.results,
        jobs: jobs.results,
        sources: health.results,
        analytics: await analyticsReport(db),
        ingestionEnabled: env.INGESTION_ENABLED === 'true',
        actor,
      });
    }
    if (!tables.includes(resource)) return json({ error: 'Unknown resource.' }, 404);
    const columns =
      resource === 'datasets'
        ? 'id,fetched_at,source_date,version'
        : resource === 'articles'
          ? 'slug,title,body,category,status,source_urls,related_tool,updated_at,revision'
          : '*';
    const order =
      resource === 'audit_log'
        ? ' ORDER BY id DESC'
        : resource === 'jobs'
          ? ' ORDER BY started_at DESC'
          : resource === 'stories'
            ? ' ORDER BY published_at DESC'
            : '';
    return json({
      rows: (await db.prepare(`SELECT ${columns} FROM ${resource}${order} LIMIT 100`).all())
        .results,
    });
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (!sameOrigin(request)) return json({ error: 'Same-origin JSON request required.' }, 403);
  try {
    const rateKey = `admin:${actor}:${Math.floor(Date.now() / 60000)}`;
    const rate = await db
      .prepare(
        'INSERT INTO usage_counters(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<30 RETURNING count',
      )
      .bind(rateKey)
      .first();
    if (!rate)
      return json({ error: 'Administrative write limit reached. Retry next minute.' }, 429);
    const body = await readJson(request),
      action = str(body.action, 1, 50);
    const now = new Date().toISOString();
    if (action === 'ingest') {
      await db.batch([await audit(db, actor, 'ingest', 'all', {})]);
      return json(await ingest(env));
    }
    if (action === 'source') {
      const id = str(body.id, 1, 30);
      if (!providers.some((p) => p.id === id) || typeof body.enabled !== 'boolean')
        throw Error('Unknown source or invalid state.');
      if (id === 'gdelt' && body.enabled && body.licenseReviewed !== true)
        throw Error('Confirm the discovery-metadata licensing review first.');
      await db.batch([
        db.prepare('UPDATE sources SET enabled=? WHERE id=?').bind(body.enabled ? 1 : 0, id),
        await audit(db, actor, action, id, { enabled: body.enabled }),
      ]);
      return json({ ok: true });
    }
    if (action === 'story') {
      const id = str(body.id, 64, 64),
        status = String(body.status);
      if (!['draft', 'published', 'retracted'].includes(status))
        throw Error('Invalid review state.');
      const title = str(body.title, 5, 300),
        reason = str(body.reason, 10, 1000);
      const existing = await db
        .prepare('SELECT revision FROM stories WHERE id=?')
        .bind(id)
        .first<{ revision: number }>();
      if (!existing) return json({ error: 'Story not found.' }, 404);
      if (body.revision !== existing.revision)
        return json({ error: 'The story changed. Reload before editing.' }, 409);
      const changed = await db.batch([
        db
          .prepare(
            'UPDATE stories SET title=?,status=?,correction=?,revision=revision+1 WHERE id=? AND revision=?',
          )
          .bind(title, status, reason, id, body.revision),
        await audit(db, actor, action, id, { status, reason, fromRevision: body.revision }, true),
      ]);
      if (!changed[0].meta.changes)
        return json({ error: 'The story changed. Reload before editing.' }, 409);
      return json({ ok: true });
    }
    if (action === 'category') {
      const id = slug(body.slug),
        name = str(body.name, 2, 100),
        description = str(body.description, 20, 1500);
      await db.batch([
        db
          .prepare(
            'INSERT INTO categories(slug,name,description,enabled) VALUES(?,?,?,?) ON CONFLICT(slug) DO UPDATE SET name=excluded.name,description=excluded.description,enabled=excluded.enabled',
          )
          .bind(id, name, description, body.enabled === false ? 0 : 1),
        await audit(db, actor, action, id, { name }),
      ]);
      return json({ ok: true });
    }
    if (action === 'article') {
      const id = slug(body.slug),
        title = str(body.title, 5, 180),
        content = str(body.body, 150, 20000),
        category = slug(body.category),
        status = String(body.status);
      if (!['draft', 'published', 'retracted'].includes(status))
        throw Error('Invalid article state.');
      if (body.relatedTool && !bySlug.has(body.relatedTool)) throw Error('Unknown related tool.');
      if (
        !Array.isArray(body.sources) ||
        body.sources.length > 10 ||
        body.sources.some((s: unknown) => typeof s !== 'string' || !safeOutbound(s))
      )
        throw Error('Provide up to ten HTTPS source URLs.');
      if (status === 'published' && !body.sources.length)
        throw Error('Published explainers require sources.');
      const categoryRow = await db
        .prepare('SELECT slug FROM categories WHERE slug=? AND enabled=1')
        .bind(category)
        .first();
      if (!categoryRow) throw Error('Create an enabled category first.');
      const existing = await db
        .prepare('SELECT revision FROM articles WHERE slug=?')
        .bind(id)
        .first<{ revision: number }>();
      if (existing && body.revision !== existing.revision)
        return json({ error: 'The article changed. Reload its current revision.' }, 409);
      if (!existing && body.revision !== 0)
        return json({ error: 'New articles must have revision 0.' }, 409);
      const mutation = existing
        ? db
            .prepare(
              'UPDATE articles SET title=?,body=?,category=?,status=?,source_urls=?,related_tool=?,updated_at=?,revision=revision+1 WHERE slug=? AND revision=?',
            )
            .bind(
              title,
              content,
              category,
              status,
              JSON.stringify(body.sources),
              body.relatedTool || null,
              now,
              id,
              body.revision,
            )
        : db
            .prepare(
              'INSERT INTO articles(slug,title,body,category,status,source_urls,related_tool,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING',
            )
            .bind(
              id,
              title,
              content,
              category,
              status,
              JSON.stringify(body.sources),
              body.relatedTool || null,
              now,
            );
      const changed = await db.batch([
        mutation,
        await audit(db, actor, action, id, { status }, true),
      ]);
      if (!changed[0].meta.changes)
        return json({ error: 'The article changed. Reload its current revision.' }, 409);
      return json({ ok: true });
    }
    if (action === 'content-translation') {
      const result = await saveTranslation(db, actor, body);
      return json(result, result.conflict ? 409 : 200);
    }
    if (action === 'translation') {
      const locale = str(body.locale, 2, 15),
        key = str(body.key, 1, 150),
        content = str(body.text, 1, 12000);
      if (!languageCodes.includes(locale) || !['draft', 'reviewed'].includes(body.status))
        throw Error('Invalid locale or review state.');
      await db.batch([
        db
          .prepare(
            'INSERT INTO translations(locale,content_key,text,status,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(locale,content_key) DO UPDATE SET text=excluded.text,status=excluded.status,updated_at=excluded.updated_at',
          )
          .bind(locale, key, content, body.status, now),
        await audit(db, actor, action, `${locale}:${key}`, { status: body.status }),
      ]);
      return json({
        ok: true,
        message: 'Translation stored for reviewed publication in a subsequent content build.',
      });
    }
    if (action === 'setting') {
      const key = str(body.key, 1, 50);
      if (!['maintenance', 'news_paused', 'ads_enabled', 'analytics_enabled'].includes(key))
        throw Error('Unsupported setting.');
      if (key === 'ads_enabled' && body.value === true && !approvedPublisher(env))
        throw Error(
          'Ad activation requires publisher approval, CMP and a reviewed deployment. It cannot be enabled here.',
        );
      if (typeof body.value !== 'boolean') throw Error('Boolean setting required.');
      await db.batch([
        db
          .prepare(
            'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
          )
          .bind(key, JSON.stringify(body.value)),
        await audit(db, actor, action, key, { value: body.value }),
      ]);
      return json({ ok: true });
    }
    if (action === 'ad-placement') {
      const id = str(body.id, 1, 30),
        slot = str(body.slot, 5, 20);
      if (!['content-end', 'article-end'].includes(id) || !/^\d{5,20}$/.test(slot))
        throw Error(
          'Choose a supported placement and the numeric slot from your publisher account.',
        );
      await db.batch([
        db
          .prepare(
            'INSERT INTO ad_placements(id,slot,enabled,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET slot=excluded.slot,enabled=excluded.enabled,updated_at=excluded.updated_at',
          )
          .bind(id, slot, body.enabled === true ? 1 : 0, now),
        await audit(db, actor, action, id, { enabled: body.enabled === true }),
      ]);
      return json({
        ok: true,
        message: 'Placement saved. Ads still require deployment approval and visitor consent.',
      });
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
}
export function adminHtml(actor: string, css: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Administration | WhatIf Lab</title><meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="${css}"></head><body><header class="container masthead"><a class="brand" href="/en/">WhatIf Lab</a><span>Administration</span></header><main class="container"><h1>Editorial & operations desk</h1><p id="admin-identity"></p><p class="notice">Only configured, measured data appears here. Usage below comes only from opted-in visitors. Search Console and billing remain separate external services.</p><div id="admin-summary" class="admin-grid"></div><div class="actions"><button class="button" id="run-ingestion">Run permitted ingestion</button><button class="button secondary" id="refresh-admin">Refresh records</button></div><p id="admin-status" role="status"></p><section class="admin-section"><h2>Browse records</h2><label for="admin-resource">Resource</label><select id="admin-resource">${['sources', 'stories', 'articles', 'categories', 'translations', 'content_translations', 'datasets', 'jobs', 'audit_log', 'settings', 'ad_placements', 'operational_alerts'].map((t) => `<option>${t}</option>`).join('')}</select><div id="admin-records" class="table-wrap admin-log"></div></section><section class="admin-section"><h2>Review or edit a record</h2><p>Choose an action. Required fields are shown below. Use the current revision when correcting an existing story or article. Article bodies are plain text; no HTML is executed.</p><label for="admin-action">Action</label><select id="admin-action"><option value="source">Source enable / disable</option><option value="story">Story correction / review / retraction</option><option value="category">Category</option><option value="article">Explainer article</option><option value="translation">Interface translation memory</option><option value="content-translation">Article translation and publication</option><option value="setting">Feature settings</option><option value="ad-placement">Advertising placement</option></select><form id="admin-editor"><div id="admin-fields"></div><button class="button" type="submit">Save reviewed change</button></form></section><section class="admin-section"><h2>Measured usage and performance</h2><p>Only consented samples. Performance is shown as a mean, not p75.</p><div id="analytics-report" class="table-wrap"></div></section><section class="admin-section"><h2>Operations and release health</h2><div id="operations-report" class="table-wrap"></div></section></main><script type="module" src="/admin.js"></script></body></html>`;
}
