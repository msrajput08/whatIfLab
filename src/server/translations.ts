import { languageCodes } from '../lib/i18n';
import { escapeHtml as e } from '../lib/math';
import { articleBody } from '../lib/article-format';
export async function saveTranslation(db: D1Database, actor: string, b: any) {
  const locale = String(b.locale || ''),
    source = String(b.sourcePath || '');
  if (
    locale === 'en' ||
    !languageCodes.includes(locale) ||
    !/^\/en\/articles\/[a-z0-9-]+\/$/.test(source)
  )
    throw Error('Choose a registered non-English locale and a published /en/articles/.../ source.');
  const article = await db
    .prepare('SELECT revision,status FROM articles WHERE slug=?')
    .bind(source.split('/')[3])
    .first<{ revision: number; status: string }>();
  if (!article || article.status !== 'published') throw Error('Source article is not published.');
  const title = String(b.title || '').trim(),
    description = String(b.description || '').trim(),
    body = String(b.body || '').trim(),
    state = String(b.status);
  if (
    title.length < 5 ||
    title.length > 180 ||
    description.length < 30 ||
    description.length > 320 ||
    body.length < 150 ||
    body.length > 18000
  )
    throw Error(
      'Complete title, description and article text are required within the published limits.',
    );
  if (!['draft', 'reviewed', 'published'].includes(state)) throw Error('Unknown review state.');
  const prior = await db
    .prepare('SELECT * FROM content_translations WHERE locale=? AND source_path=?')
    .bind(locale, source)
    .first<any>();
  if ((prior?.revision || 0) !== b.revision) return { conflict: true };
  if (state === 'reviewed' && b.verified !== true)
    throw Error(
      'Confirm that you checked the full translation, numerical examples and source meaning.',
    );
  if (
    state === 'published' &&
    (!prior ||
      prior.status !== 'reviewed' ||
      prior.title !== title ||
      prior.description !== description ||
      prior.body !== body ||
      prior.source_revision !== String(article.revision))
  )
    throw Error('Publish the unchanged reviewed revision. Changes require a fresh review.');
  const now = new Date().toISOString(),
    reviewer = state === 'reviewed' ? actor : state === 'published' ? prior.reviewer : null,
    reviewed = state === 'reviewed' ? now : state === 'published' ? prior.reviewed_at : null;
  const mutation = prior
    ? db
        .prepare(
          "UPDATE content_translations SET title=?,description=?,body=?,source_revision=?,status=?,reviewer=?,reviewed_at=?,updated_at=?,revision=revision+1 WHERE locale=? AND source_path=? AND revision=? AND EXISTS(SELECT 1 FROM articles WHERE slug=? AND status='published' AND revision=?)",
        )
        .bind(
          title,
          description,
          body,
          String(article.revision),
          state,
          reviewer,
          reviewed,
          now,
          locale,
          source,
          b.revision,
          source.split('/')[3],
          article.revision,
        )
    : db
        .prepare(
          "INSERT INTO content_translations(locale,source_path,title,description,body,source_revision,status,reviewer,reviewed_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM articles WHERE slug=? AND status='published' AND revision=?) ON CONFLICT(locale,source_path) DO NOTHING",
        )
        .bind(
          locale,
          source,
          title,
          description,
          body,
          String(article.revision),
          state,
          reviewer,
          reviewed,
          now,
          source.split('/')[3],
          article.revision,
        );
  const result = await db.batch([
    mutation,
    db
      .prepare(
        'INSERT INTO audit_log(actor,action,target,details,created_at) SELECT ?,?,?,?,? WHERE changes()=1',
      )
      .bind(
        actor,
        'content-translation',
        locale + ':' + source,
        JSON.stringify({ status: state, sourceRevision: article.revision }),
        now,
      ),
  ]);
  return result[0].meta.changes ? { ok: true } : { conflict: true };
}
export function translatedArticle(
  row: any,
  origin: string,
  alternates: { locale: string }[],
  production: boolean,
) {
  const source = row.source_path,
    slug = source.split('/')[3],
    path = `/${row.locale}/articles/${slug}/`,
    rtl = ['ar', 'he', 'fa', 'ur', 'ps', 'yi'].includes(row.locale),
    dir = rtl ? 'rtl' : 'ltr';
  const links = [{ locale: 'en' }, ...alternates]
    .map(
      (x) =>
        `<link rel="alternate" hreflang="${e(x.locale)}" href="${e(origin + '/' + x.locale + '/articles/' + slug + '/')}">`,
    )
    .join('');
  return {
    path,
    head: `<meta name="description" content="${e(row.description)}">${links}<link rel="alternate" hreflang="x-default" href="${e(origin + source)}">`,
    body: `<article class="prose" lang="${e(row.locale)}" dir="${dir}"><h1>${e(row.title)}</h1>${articleBody(row.body)}<p lang="en" dir="ltr">Reviewed translation of <a href="${e(source)}">the original article and its sources</a>. Source revision ${e(row.source_revision)}. Reviewed ${e(row.reviewed_at)}.</p></article>`,
    index: production,
  };
}
