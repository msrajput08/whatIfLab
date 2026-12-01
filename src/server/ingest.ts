import { providers, indicators } from '../lib/providers';
import { safeFetch, parseStories, parseFx, parseIndicator } from './adapters';
import type { Env, Story } from './types';
export async function upsertStory(db: D1Database, s: Story) {
  return db
    .prepare(
      `INSERT INTO stories(id,url,title,source_id,topic,country,region,language,published_at,updated_at,fetched_at,cluster_key,status,source_status,geo_inferred,correction,revision,related_tool) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=CASE WHEN stories.correction IS NULL THEN excluded.title ELSE stories.title END, updated_at=excluded.updated_at,fetched_at=excluded.fetched_at,source_status=excluded.source_status`,
    )
    .bind(
      s.id,
      s.url,
      s.title,
      s.source_id,
      s.topic,
      s.country,
      s.region,
      s.language,
      s.published_at,
      s.updated_at,
      s.fetched_at,
      s.cluster_key,
      s.status,
      s.source_status,
      s.geo_inferred,
      s.correction,
      s.revision,
      s.related_tool,
    )
    .run();
}
export async function ingest(env: Env) {
  if (!env.DB) throw Error('D1 database is not configured.');
  await cleanupRetention(env.DB);
  if (env.INGESTION_ENABLED !== 'true') return { status: 'disabled', items: 0 };
  const db = env.DB,
    now = new Date().toISOString(),
    jobId = crypto.randomUUID(),
    expiry = Date.now() + 180000;
  const lock = await db
    .prepare(
      `INSERT INTO locks(id,expires_at) VALUES('ingest',?) ON CONFLICT(id) DO UPDATE SET expires_at=excluded.expires_at WHERE locks.expires_at<?`,
    )
    .bind(expiry, Date.now())
    .run();
  if (!lock.meta.changes) return { status: 'already-running', items: 0 };
  let count = 0;
  const errors: string[] = [];
  try {
    const key = `ingest:${now.slice(0, 10)}`;
    const budget = Math.min(200, Math.max(1, Number(env.MAX_DAILY_INGESTIONS) || 96));
    const admission = await db
      .prepare(
        'INSERT INTO usage_counters(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<? RETURNING count',
      )
      .bind(key, budget)
      .first();
    if (!admission) {
      await db
        .prepare(
          "INSERT INTO operational_alerts(id,severity,message,observed_at,resolved_at) VALUES('ingest-budget','warning','Daily ingestion limit reached; fresh downloads resume next UTC day.',?,NULL) ON CONFLICT(id) DO UPDATE SET observed_at=excluded.observed_at,resolved_at=NULL",
        )
        .bind(now)
        .run();
      return { status: 'daily-budget-exhausted', items: 0 };
    }
    await db
      .prepare("UPDATE operational_alerts SET resolved_at=? WHERE id='ingest-budget'")
      .bind(now)
      .run();
    await db
      .prepare('INSERT INTO jobs(id,started_at,status) VALUES(?,?,?)')
      .bind(jobId, now, 'running')
      .run();
    const cap = Math.min(100, Math.max(1, Number(env.MAX_ITEMS_PER_RUN) || 60));
    for (const p of providers) {
      const state = await db.prepare('SELECT * FROM sources WHERE id=?').bind(p.id).first<any>();
      if (
        !state?.enabled ||
        (state.next_retry && state.next_retry > now) ||
        (state.last_success &&
          Date.parse(now) - Date.parse(state.last_success) < p.intervalMinutes * 60000)
      )
        continue;
      await db.prepare('UPDATE sources SET last_attempt=? WHERE id=?').bind(now, p.id).run();
      try {
        if (p.type === 'indicators') {
          for (const i of indicators) {
            const r = await safeFetch(
              `${p.url}country/all/indicator/${i.id}?format=json&mrnev=1&per_page=400`,
            );
            const data = parseIndicator(r.text, i.id);
            await storeDataset(db, i.id, data, now, data.updated);
          }
        } else {
          const h: Record<string, string> = {};
          if (state.etag) h['If-None-Match'] = state.etag;
          if (state.last_modified) h['If-Modified-Since'] = state.last_modified;
          const r = await safeFetch(p.url, h);
          if (!r.notModified) {
            let validatorsComplete = true;
            if (p.type === 'fx') {
              const data = parseFx(r.text);
              await storeDataset(db, 'fx', data, now, data.date);
            } else {
              const stories = await parseStories(p.id, r.text, now);
              if (!stories.length && ['rss', 'atom'].includes(p.type))
                throw Error('No valid entries in source response.');
              const existing = stories.length
                ? await db
                    .prepare(
                      `SELECT id,title,updated_at,correction FROM stories WHERE id IN (${stories.map(() => '?').join(',')})`,
                    )
                    .bind(...stories.map((s) => s.id))
                    .all<{
                      id: string;
                      title: string;
                      updated_at: string;
                      correction: string | null;
                    }>()
                : { results: [] };
              const known = new Map(existing.results.map((s) => [s.id, s]));
              const pending = stories.filter((s) => {
                const previous = known.get(s.id);
                return (
                  !previous ||
                  previous.updated_at !== s.updated_at ||
                  (!previous.correction && previous.title !== s.title)
                );
              });
              const selected = pending.slice(0, Math.max(0, cap - count));
              validatorsComplete = selected.length === pending.length;
              for (const s of selected) {
                await upsertStory(db, s);
                count++;
              }
            }
            await db
              .prepare('UPDATE sources SET etag=?,last_modified=? WHERE id=?')
              .bind(
                validatorsComplete ? r.response.headers.get('etag') : null,
                validatorsComplete ? r.response.headers.get('last-modified') : null,
                p.id,
              )
              .run();
          }
        }
        await db
          .prepare('UPDATE operational_alerts SET resolved_at=? WHERE id=?')
          .bind(now, 'source:' + p.id)
          .run();
        await db
          .prepare(
            'UPDATE sources SET last_success=?,failures=0,next_retry=NULL,last_error=NULL WHERE id=?',
          )
          .bind(now, p.id)
          .run();
      } catch (e) {
        const failures = (state.failures || 0) + 1;
        const delay = Math.min(1440, 15 * 2 ** Math.min(failures - 1, 7));
        const error = String((e as Error).message).slice(0, 300);
        errors.push(`${p.id}: ${error}`);
        await db
          .prepare(
            'INSERT INTO operational_alerts(id,severity,message,observed_at,resolved_at) VALUES(?,?,?,?,NULL) ON CONFLICT(id) DO UPDATE SET message=excluded.message,observed_at=excluded.observed_at,resolved_at=NULL',
          )
          .bind('source:' + p.id, 'warning', p.name + ': ' + error, now)
          .run();
        await db
          .prepare('UPDATE sources SET failures=?,next_retry=?,last_error=? WHERE id=?')
          .bind(failures, new Date(Date.now() + delay * 60000).toISOString(), error, p.id)
          .run();
      }
    }
    await db
      .prepare('UPDATE jobs SET finished_at=?,status=?,items=?,detail=? WHERE id=?')
      .bind(
        new Date().toISOString(),
        errors.length ? 'partial' : 'succeeded',
        count,
        errors.join('; '),
        jobId,
      )
      .run();
    return { status: errors.length ? 'partial' : 'succeeded', items: count, errors };
  } catch (e) {
    await db
      .prepare('UPDATE jobs SET finished_at=?,status=?,detail=? WHERE id=?')
      .bind(new Date().toISOString(), 'failed', String((e as Error).message).slice(0, 500), jobId)
      .run();
    throw e;
  } finally {
    await db.prepare("DELETE FROM locks WHERE id='ingest' AND expires_at=?").bind(expiry).run();
  }
}
async function storeDataset(db: D1Database, id: string, data: unknown, now: string, date: string) {
  await db
    .prepare(
      'INSERT INTO datasets(id,payload,fetched_at,source_date) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,source_date=excluded.source_date,version=version+1',
    )
    .bind(id, JSON.stringify(data), now, date)
    .run();
}

export async function cleanupRetention(db: D1Database) {
  await db.batch([
    db.prepare('DELETE FROM public_rate_limits WHERE expires_at<?').bind(Date.now()),
    db
      .prepare('DELETE FROM analytics_events WHERE created_at<?')
      .bind(new Date(Date.now() - 7 * 86400000).toISOString()),
    db
      .prepare('DELETE FROM analytics_daily WHERE day<?')
      .bind(new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)),
    db
      .prepare('DELETE FROM analytics_sessions WHERE day<?')
      .bind(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)),
    db
      .prepare(
        "DELETE FROM stories WHERE published_at<? AND status='published' AND correction IS NULL",
      )
      .bind(new Date(Date.now() - 30 * 86400000).toISOString()),
    db
      .prepare('DELETE FROM jobs WHERE started_at<?')
      .bind(new Date(Date.now() - 30 * 86400000).toISOString()),
    db
      .prepare('DELETE FROM audit_log WHERE created_at<?')
      .bind(new Date(Date.now() - 90 * 86400000).toISOString()),
    db
      .prepare('DELETE FROM usage_counters WHERE key<?')
      .bind(`ingest:${new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)}`),
  ]);
}
