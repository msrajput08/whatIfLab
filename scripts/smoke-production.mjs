import { readFile } from 'node:fs/promises';
import { assertHealth } from './deployment.mjs';
const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const origin = config.vars.PUBLIC_SITE_URL;
const expectedSha = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || '';
const get = async path => {
  try {
    const response = await fetch(origin + path, {
      redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000),
      headers: { 'Cache-Control': 'no-cache' },
    });
    console.log('Live check', path, 'HTTP', response.status);
    return response;
  } catch (error) {
    throw Error('Live fetch failed for ' + path + ': ' + error.message +
      (error.cause?.code ? ' (' + error.cause.code + ')' : ''));
  }
};
let failure;
for (let attempt = 0; attempt < 6; attempt++) {
  try {
    const response = await get('/api/health');
    if (response.status !== 200) throw Error('Health returned HTTP ' + response.status);
    const health = await response.json();
    console.log('Live release', health.release || '(missing)', 'expected', expectedSha || '(unpinned)');
    assertHealth(health, expectedSha);
    failure = undefined;
    break;
  } catch (error) {
    failure = error;
    console.error('Readiness attempt', attempt + 1, error.message);
    if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 5000));
  }
}
if (failure) throw failure;
for (const [path, expected] of [
  ['/en/', origin + '/en/'],
  ['/en/contact/', 'mailto:' + config.vars.PUBLIC_CONTACT_EMAIL],
  ['/robots.txt', 'Allow: /'],
  ['/sitemap-index.xml', origin],
  ['/en/search/?q=interest', 'interest'],
]) {
  const response = await get(path);
  if (response.status !== 200 || !(await response.text()).includes(expected))
    throw Error('Live page smoke test failed: ' + path);
  console.log('PASS live', path);
}
for (const path of ['/admin/', '/api/admin']) {
  const response = await get(path);
  const location = response.headers.get('location');
  const accessRedirect = response.status >= 300 && response.status < 400 && location &&
    new URL(location, origin).hostname.endsWith('.cloudflareaccess.com');
  if (![401, 403].includes(response.status) && !accessRedirect)
    throw Error('Anonymous admin access is not denied: ' + path);
}
const missingPage = await get('/__whatiflab_missing_page__/');
if (missingPage.status !== 404 || !(await missingPage.text()).includes('Explore the tools'))
  throw Error('Missing pages must return HTTP 404 with the site recovery page.');
console.log('PASS live readiness, release identity, public routes and anonymous admin denial.');
console.log('This smoke test does not verify signed-in admin, scheduled ingestion or full commercial acceptance.');
