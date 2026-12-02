import { readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { buildEnvironment, productionConfig, resolveDatabase } from './deployment.mjs';
const base = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const env = buildEnvironment(base, { ...process.env, ENVIRONMENT: 'production' });
// Check the target before any cloud mutation, including database creation.
productionConfig(base, '11111111-1111-4111-8111-111111111111', env);
env.CLOUDFLARE_ACCOUNT_ID = base.account_id;
env.CI = 'true';
env.WRANGLER_SEND_METRICS = 'false';
const temporaryConfig = '.wrangler-production.json';
const run = (args, capture = false) => {
  const result = spawnSync(process.execPath, args, {
    env, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (capture && result.stderr) process.stderr.write(result.stderr);
    throw Error('Command failed: ' + args.slice(0, 4).join(' ') + ' (exit ' + result.status + ').');
  }
  return result.stdout || '';
};
const wrangler = (args, capture = false) => run(['node_modules/wrangler/bin/wrangler.js', ...args], capture);
const npm = (...args) => {
  if (!process.env.npm_execpath) throw Error('Run this release with npm run deploy.');
  return run([process.env.npm_execpath, ...args]);
};
try {
  // All verification precedes provisioning/migrations. A failed check stops the release.
  npm('run', 'check');
  npm('test');
  npm('run', 'build');
  npm('run', 'audit:site');
  npm('run', 'test:integration');
  npm('audit', '--audit-level=high');
  const databaseId = await resolveDatabase({
    name: base.d1_databases.find(d => d.binding === 'DB').database_name,
    requestedId: env.WHATIFLAB_D1_DATABASE_ID,
    list: async () => {
      try { return JSON.parse(wrangler(['d1', 'list', '--json'], true)); }
      catch (error) {
        throw Error('Cannot resolve D1. The deployment identity needs D1 Edit permission on the configured account. ' + error.message);
      }
    },
    create: async name => wrangler(['d1', 'create', name, '--update-config=false']),
  });
  const config = productionConfig(base, databaseId, env);
  await writeFile(temporaryConfig, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
  run(['scripts/preflight.mjs', temporaryConfig]);
  // Apply only recorded pending migrations. Never reset, delete or import fixture news.
  wrangler(['d1', 'migrations', 'apply', 'DB', '--remote', '--config', temporaryConfig]);
  wrangler(['deploy', '--config', temporaryConfig]);
  run(['scripts/smoke-production.mjs']);
} catch (error) {
  console.error('Production release stopped: ' + error.message);
  process.exitCode = 1;
} finally {
  await rm(temporaryConfig, { force: true });
}
