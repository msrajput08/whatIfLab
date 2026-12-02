import { readFile, mkdir, writeFile } from 'node:fs/promises';

const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const origin = config.vars.PUBLIC_SITE_URL;
if (new URL(origin).origin !== origin || !origin.startsWith('https://'))
  throw Error('Expected the configured HTTPS production origin.');
const checks = [
  { path: '/api/health', statuses: [200], health: true },
  { path: '/en/', statuses: [200], contains: origin + '/en/' },
  { path: '/en/contact/', statuses: [200], contains: 'mailto:' + config.vars.PUBLIC_CONTACT_EMAIL },
  { path: '/robots.txt', statuses: [200], contains: 'Allow: /' },
  { path: '/sitemap-index.xml', statuses: [200], contains: origin },
  { path: '/en/search/?q=interest', statuses: [200], contains: 'interest' },
  { path: '/en/news/', statuses: [200], contains: 'WhatIf Live' },
  { path: '/en/status/', statuses: [200], contains: 'Recorded provider state' },
  { path: '/admin/', statuses: [401, 403], access: true },
  { path: '/api/admin', statuses: [401, 403], access: true },
  { path: '/__whatiflab_missing_page__/', statuses: [404] },
];
const results = [];
for (const check of checks) {
  const result = { path: check.path };
  try {
    const response = await fetch(origin + check.path, {
      redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(20000),
      headers: { 'Cache-Control': 'no-cache' },
    });
    const body = await response.text();
    result.status = response.status;
    result.contentType = response.headers.get('content-type');
    result.bytes = Buffer.byteLength(body);
    const location = response.headers.get('location');
    const target = location ? new URL(location, origin) : null;
    if (target) result.redirect = target.origin + target.pathname;
    const accessRedirect = check.access && response.status >= 300 && response.status < 400 &&
      target?.protocol === 'https:' && target.hostname.endsWith('.cloudflareaccess.com');
    result.ok = check.statuses.includes(response.status) || Boolean(accessRedirect);
    if (check.contains) {
      result.expectedContentPresent = body.includes(check.contains);
      result.ok &&= result.expectedContentPresent;
    }
    if (check.health) {
      const data = JSON.parse(body);
      result.health = {
        status: data.status, database: data.database,
        release: data.release, ingestionEnabled: data.ingestionEnabled,
      };
      result.ok &&= data.status === 'ready' && data.database === 'reachable' &&
        data.ingestionEnabled === true;
    }
  } catch (error) {
    result.ok = false;
    result.error = error.message;
    if (error.cause?.code) result.code = error.cause.code;
  }
  results.push(result);
  console.log(JSON.stringify(result));
}
const report = { checkedAt: new Date().toISOString(), origin, results };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/production-probe.json', JSON.stringify(report, null, 2) + '\n');
if (results.some(result => !result.ok)) process.exitCode = 1;
console.log('This is a read-only check of the currently served release, not rollout or commercial acceptance.');
