import { readFile, stat } from 'node:fs/promises';
const text = await readFile(process.argv[2] || 'wrangler.jsonc', 'utf8'),
  config = JSON.parse(text);
const problems = [];
if ((process.env.ENVIRONMENT || 'staging') !== config.vars.ENVIRONMENT)
  problems.push('Set the same ENVIRONMENT for build and runtime, then rebuild.');
if (config.d1_databases.some((d) => d.database_id === '00000000-0000-0000-0000-000000000000'))
  problems.push('Run npm run deploy to resolve the production D1 database and apply migrations.');
const origin = process.env.PUBLIC_SITE_URL || config.vars.PUBLIC_SITE_URL;
if (
  !origin ||
  !/https:\/\//.test(origin) ||
  origin.includes('.invalid') ||
  origin.includes('.example')
)
  problems.push('Set a real HTTPS PUBLIC_SITE_URL for both build and runtime.');
if (origin !== config.vars.PUBLIC_SITE_URL)
  problems.push('Build and runtime PUBLIC_SITE_URL must agree.');
if (config.vars.ENVIRONMENT === 'production' && !process.env.PUBLIC_CONTACT_EMAIL)
  problems.push('Set the real monitored PUBLIC_CONTACT_EMAIL before commercial launch.');
try {
  const home = await readFile('dist/client/en/index.html', 'utf8');
  if (!home.includes(origin + '/en/'))
    problems.push('Rebuild with the configured PUBLIC_SITE_URL; canonical metadata differs.');
  const expectedRobots =
    config.vars.ENVIRONMENT === 'production' ? 'index,follow' : 'noindex,follow';
  if (!home.includes(`name="robots" content="${expectedRobots}"`))
    problems.push('Rebuild with the correct ENVIRONMENT; crawler metadata differs.');
  await stat('dist/server/index.js');
} catch {
  problems.push('Run the production build first.');
}
if (problems.length) {
  console.error('Deployment blocked:\n' + problems.map((x) => '• ' + x).join('\n'));
  process.exit(1);
}
console.log(
  'Build and deployment inputs are consistent. Live checks run after deploy; signed-in Access and commercial acceptance remain separate checks.',
);
