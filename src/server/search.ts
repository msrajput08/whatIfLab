import { tools } from '../lib/tools';
import type { Env } from './types';
export function searchTerms(q: string) {
  return (
    q
      .normalize('NFKC')
      .match(/[\p{L}\p{N}]+/gu)
      ?.slice(0, 12) || []
  );
}
export async function searchContent(env: Env, q: string, locale = 'all', page = 1, kind = 'all') {
  q = q.trim().slice(0, 100);
  page = Math.max(1, Math.min(100, Math.floor(page) || 1));
  if (!['all', 'tool', 'article', 'news'].includes(kind)) kind = 'all';
  const terms = searchTerms(q);
  if (!terms.length) return { q, page, results: [], total: 0, available: true };
  const found: {
    kind: string;
    id: string;
    path: string;
    title: string;
    excerpt: string;
    locale: string;
  }[] = [];
  if ((locale === 'all' || locale === 'en') && (kind === 'all' || kind === 'tool'))
    for (const t of tools) {
      const hay = (t.title + ' ' + t.description + ' ' + t.category).toLocaleLowerCase();
      if (terms.every((x) => hay.includes(x.toLocaleLowerCase())))
        found.push({
          kind: 'tool',
          id: t.slug,
          path: `/en/tools/${t.slug}/`,
          title: t.title,
          excerpt: t.description,
          locale: 'en',
        });
    }
  let available = false;
  let limited = false;
  if (env.DB) {
    // User FTS operators are never passed through. CJK scripts use literal substring fallback.
    const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(q);
    const match = terms.map((x) => '"' + x + '"*').join(' AND ');
    const clause = cjk ? '(instr(title,?)>0 OR instr(body,?)>0)' : 'content_search MATCH ?';
    const params: any[] = cjk ? [q, q] : [match];
    let filter = '';
    if (locale !== 'all') {
      filter += ' AND locale=?';
      params.push(locale);
    }
    if (kind !== 'all') {
      filter += ' AND kind=?';
      params.push(kind);
    }
    const rows = await env.DB.prepare(
      `SELECT kind,id,path,title,substr(body,1,180) AS excerpt,locale FROM content_search WHERE ${clause}${filter} ORDER BY ${cjk ? 'updated_at DESC' : 'rank'} LIMIT 1000`,
    )
      .bind(...params)
      .all<any>();
    found.push(...rows.results);
    limited = rows.results.length === 1000;
    available = true;
  }
  return {
    q,
    page,
    total: found.length,
    available,
    limited,
    results: found.slice((page - 1) * 20, page * 20),
  };
}
