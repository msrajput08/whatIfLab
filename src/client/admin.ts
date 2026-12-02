import { escapeHtml } from '../lib/math';
const status = document.getElementById('admin-status')!;
async function api(path = '', body?: unknown) {
  const r = await fetch('/api/admin' + path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || `Request failed (${r.status})`);
  return data;
}
async function refresh() {
  try {
    const d = await api();
    document.getElementById('admin-identity')!.textContent = `Signed in as ${d.actor}`;
    document.getElementById('admin-summary')!.innerHTML = [
      ['Ingestion', d.ingestionEnabled ? 'Enabled' : 'Disabled'],
      [
        'Published stories',
        String(d.stories.find((s: any) => s.status === 'published')?.count || 0),
      ],
      [
        'Measured page views (30 days)',
        String(d.analytics.events.find((x: any) => x.event === 'page_view')?.count || 0),
      ],
    ]
      .map(
        ([k, v]) =>
          `<div class="admin-section"><span class="small muted">${k}</span><h2>${escapeHtml(v)}</h2></div>`,
      )
      .join('');
    const analytics = await api('?resource=analytics');
    document.getElementById('analytics-report')!.innerHTML =
      '<p>' +
      escapeHtml(analytics.limitations) +
      '</p>' +
      table(
        analytics.events.map((r: any) => ({
          event: r.event,
          samples: r.count,
          mean: ['LCP', 'INP', 'CLS'].includes(r.event)
            ? Number(r.total / r.count).toFixed(3)
            : 'Not applicable',
        })),
      ) +
      '<h3>Consented sessions</h3>' +
      table([
        {
          sessions: analytics.sessions?.sessions || 0,
          pagesPerSession: analytics.sessions?.sessions
            ? (analytics.sessions.pages / analytics.sessions.sessions).toFixed(2)
            : 'No samples',
        },
      ]) +
      '<h3>Country and language</h3>' +
      table(analytics.dimensions) +
      '<h3>Pages and events</h3>' +
      table(analytics.paths);
    const operations = await api('?resource=operations');
    document.getElementById('operations-report')!.innerHTML =
      '<p>' +
      escapeHtml(operations.externalSearchConsole) +
      '</p><p>' +
      escapeHtml(operations.billing) +
      '</p><h3>Ingestion counts</h3>' +
      table(operations.usage) +
      '<h3>Alerts</h3>' +
      table(operations.alerts);
    await records();
  } catch (e) {
    status.textContent = (e as Error).message;
  }
}
function table(rows: any[]) {
  if (!rows.length) return '<p>No measurements yet.</p>';
  return (
    '<table><thead><tr>' +
    Object.keys(rows[0])
      .map((k) => '<th scope="col">' + escapeHtml(k) + '</th>')
      .join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (r) =>
          '<tr>' +
          Object.values(r)
            .map((v) => '<td>' + escapeHtml(v === null ? 'Unavailable' : v) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}
async function records() {
  const resource = (document.getElementById('admin-resource') as HTMLSelectElement).value;
  try {
    const data = await api('?resource=' + resource);
    const rows = data.rows;
    document.getElementById('admin-records')!.innerHTML = rows.length
      ? `<table><caption>${escapeHtml(resource)} — up to 100 records</caption><thead><tr>${Object.keys(
          rows[0],
        )
          .map((k) => `<th scope="col">${escapeHtml(k)}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .map(
            (r: any) =>
              `<tr>${Object.values(r)
                .map(
                  (v) =>
                    `<td>${escapeHtml(v === null ? 'Unavailable' : typeof v === 'object' ? JSON.stringify(v) : v)}</td>`,
                )
                .join('')}</tr>`,
          )
          .join('')}</tbody></table>`
      : '<p>No records yet.</p>';
  } catch (e) {
    status.textContent = (e as Error).message;
  }
}
const specs: Record<string, [string, string, string, unknown][]> = {
  source: [
    ['id', 'Source ID', 'text', 'nasa'],
    ['enabled', 'Enable source', 'checkbox', true],
    ['licenseReviewed', 'I reviewed discovery-metadata licensing', 'checkbox', false],
  ],
  story: [
    ['id', 'Story ID', 'text', ''],
    ['title', 'Corrected title', 'text', ''],
    ['status', 'Review state', 'select', 'draft|published|retracted'],
    ['reason', 'Correction / review reason', 'textarea', ''],
    ['revision', 'Current revision', 'number', 1],
  ],
  category: [
    ['slug', 'Category identifier', 'text', ''],
    ['name', 'Display name', 'text', ''],
    ['description', 'Description (at least 20 characters)', 'textarea', ''],
    ['enabled', 'Enabled', 'checkbox', true],
  ],
  article: [
    ['slug', 'Article identifier', 'text', ''],
    ['title', 'Title', 'text', ''],
    ['body', 'Body (plain text, at least 150 characters)', 'textarea', ''],
    ['category', 'Existing category identifier', 'text', ''],
    ['status', 'Review state', 'select', 'draft|published|retracted'],
    ['sources', 'Source HTTPS URLs (one per line)', 'textarea', ''],
    ['relatedTool', 'Related calculator slug (optional)', 'text', ''],
    ['revision', 'Current revision (0 for new)', 'number', 0],
  ],
  'content-translation': [
    ['locale', 'Target language code', 'text', 'es'],
    ['sourcePath', 'Published English article path', 'text', ''],
    ['title', 'Translated title', 'text', ''],
    ['description', 'Translated description (30–320 characters)', 'textarea', ''],
    ['body', 'Complete translated article', 'textarea', ''],
    ['status', 'Review state', 'select', 'draft|reviewed|published'],
    ['verified', 'I checked the translation, numbers and source meaning', 'checkbox', false],
    ['revision', 'Current translation revision (0 for new)', 'number', 0],
  ],
  translation: [
    ['locale', 'Language code', 'text', 'es'],
    ['key', 'Content key', 'text', ''],
    ['text', 'Translation', 'textarea', ''],
    ['status', 'Review state', 'select', 'draft|reviewed'],
  ],
  'ad-placement': [
    ['id', 'Placement', 'select', 'content-end|article-end'],
    ['slot', 'Publisher numeric ad slot', 'text', ''],
    ['enabled', 'Enable placement after deployment approval', 'checkbox', false],
  ],
  setting: [
    ['key', 'Feature', 'select', 'maintenance|news_paused|analytics_enabled|ads_enabled'],
    ['value', 'Enabled', 'checkbox', false],
  ],
};
function fields() {
  const action = (document.getElementById('admin-action') as HTMLSelectElement).value;
  document.getElementById('admin-fields')!.innerHTML = specs[action]
    .map(
      ([key, label, type, value]) =>
        `<label for="field-${key}">${label}</label>${
          type === 'textarea'
            ? `<textarea id="field-${key}" name="${key}" rows="5" maxlength="20000"></textarea>`
            : type === 'select'
              ? `<select id="field-${key}" name="${key}">${String(value)
                  .split('|')
                  .map((o) => `<option>${o}</option>`)
                  .join('')}</select>`
              : `<input id="field-${key}" name="${key}" type="${type}" ${type === 'checkbox' ? (value ? 'checked' : '') : `value="${value}"`} ${type === 'checkbox' ? 'style="width:auto"' : ''}/>`
        }`,
    )
    .join('');
}
document.getElementById('admin-action')!.addEventListener('change', fields);
document.getElementById('admin-resource')!.addEventListener('change', records);
document.getElementById('refresh-admin')!.addEventListener('click', refresh);
document.getElementById('run-ingestion')!.addEventListener('click', async (e) => {
  const b = e.target as HTMLButtonElement;
  b.disabled = true;
  status.textContent = 'Running bounded source refresh…';
  try {
    const d = await api('', { action: 'ingest' });
    status.textContent = JSON.stringify(d);
    await refresh();
  } catch (e) {
    status.textContent = (e as Error).message;
  } finally {
    b.disabled = false;
  }
});
document.getElementById('admin-editor')!.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement,
    action = (document.getElementById('admin-action') as HTMLSelectElement).value,
    body: Record<string, unknown> = { action };
  for (const [key, , type] of specs[action]) {
    const el = form.elements.namedItem(key) as HTMLInputElement;
    body[key] = type === 'checkbox' ? el.checked : type === 'number' ? Number(el.value) : el.value;
  }
  if (action === 'article')
    body.sources = String(body.sources)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  const button = form.querySelector('button')!;
  button.disabled = true;
  try {
    const data = await api('', body);
    status.textContent = data.message || 'Saved. Audit event recorded.';
    await refresh();
  } catch (e) {
    status.textContent = (e as Error).message;
  } finally {
    button.disabled = false;
  }
});
fields();
void refresh();
