import { sameOrigin, readJson } from './security';
import { validCountry, languageCodes } from '../lib/i18n';
import type { Env } from './types';
const events = new Set([
  'page_view',
  'tool_complete',
  'share',
  'download',
  'embed_view',
  'search',
  'session_start',
  'return_visit',
  'LCP',
  'INP',
  'CLS',
]);
export async function digest(value: string) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}
export async function allowRequest(db: D1Database, request: Request, scope: string, limit: number) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const minute = Math.floor(Date.now() / 60000);
  const key = `rate:${scope}:${minute}:${await digest(ip + ':' + Math.floor(minute / 1440))}`;
  return !!(await db
    .prepare(
      'INSERT INTO public_rate_limits(id,count,expires_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1 WHERE count<? RETURNING count',
    )
    .bind(key, (minute + 1) * 60000, limit)
    .first());
}
export async function collect(request: Request, env: Env) {
  const response = (status: number) =>
    new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return response(405);
  if (!sameOrigin(request)) return response(403);
  if (!env.DB) return response(503);
  if (
    (
      await env.DB.prepare("SELECT value FROM settings WHERE key='analytics_enabled'").first<{
        value: string;
      }>()
    )?.value !== 'true'
  )
    return response(204);
  if (!(await allowRequest(env.DB, request, 'events', 90))) return response(429);
  let d: any;
  try {
    d = await readJson(request, 2048);
  } catch {
    return response(400);
  }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return response(400);
  if (
    d.consent !== true ||
    !events.has(d.event) ||
    !/^[-a-f0-9]{36}$/.test(d.id || '') ||
    !/^[-a-f0-9]{36}$/.test(d.session || '')
  )
    return response(400);
  if (
    typeof d.path !== 'string' ||
    d.path.length > 180 ||
    !/^\/[a-z]{2}\/[a-z0-9/-]*$/.test(d.path) ||
    d.path.includes('admin')
  )
    return response(400);
  const locale = languageCodes.includes(d.locale) ? d.locale : 'en';
  const country = validCountry(d.country) ? d.country : 'GLOBAL';
  const performance = ['LCP', 'INP', 'CLS'].includes(d.event);
  if (performance && typeof d.value !== 'number') return response(400);
  const value = performance ? d.value : 0;
  if (!Number.isFinite(value) || value < 0 || value > (d.event === 'CLS' ? 100 : 120000))
    return response(400);
  const now = new Date().toISOString(),
    day = now.slice(0, 10);
  const result = await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO analytics_events(id,created_at) VALUES(?,?)').bind(
      d.id,
      now,
    ),
    env.DB.prepare(
      'INSERT INTO analytics_daily(day,event,path,country,locale,count,total) SELECT ?,?,?,?,?,1,? WHERE changes()=1 ON CONFLICT(day,event,path,country,locale) DO UPDATE SET count=count+1,total=total+excluded.total',
    ).bind(day, d.event, d.path, country, locale, value),
  ]);
  if (result[0].meta.changes && d.event === 'page_view')
    await env.DB.prepare(
      'INSERT INTO analytics_sessions(day,session_hash,pages) VALUES(?,?,1) ON CONFLICT(day,session_hash) DO UPDATE SET pages=pages+1',
    )
      .bind(day, await digest(day + ':' + d.session))
      .run();
  return response(204);
}
export async function analyticsReport(db: D1Database) {
  const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [events, dimensions, paths, sessions] = await Promise.all([
    db
      .prepare(
        'SELECT event,SUM(count) AS count,SUM(total) AS total FROM analytics_daily WHERE day>=? GROUP BY event',
      )
      .bind(since)
      .all(),
    db
      .prepare(
        "SELECT country,locale,SUM(count) AS views FROM analytics_daily WHERE day>=? AND event='page_view' GROUP BY country,locale ORDER BY views DESC LIMIT 100",
      )
      .bind(since)
      .all(),
    db
      .prepare(
        'SELECT path,event,SUM(count) AS count FROM analytics_daily WHERE day>=? GROUP BY path,event ORDER BY count DESC LIMIT 100',
      )
      .bind(since)
      .all(),
    db
      .prepare(
        'SELECT COUNT(*) AS sessions,SUM(pages) AS pages FROM analytics_sessions WHERE day>=?',
      )
      .bind(since)
      .first(),
  ]);
  return {
    status: 'first-party-consented',
    since,
    events: events.results,
    dimensions: dimensions.results,
    paths: paths.results,
    sessions,
    limitations:
      'Opt-in observations only. Not total traffic or bot-verified billing metrics. Web Vitals are arithmetic averages of recorded samples, not field p75. Country is the visitor-selected edition.',
  };
}
