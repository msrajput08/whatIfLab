import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildEnvironment, productionConfig, resolveDatabase, assertHealth } from '../scripts/deployment.mjs';
const base = JSON.parse(await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
const id = '12345678-1234-4234-8234-123456789abc';
const name = base.d1_databases[0].database_name;
const database = { name, uuid: id };

test('production metadata uses the owner domain and distinct support/admin mailboxes', () => {
  const env = buildEnvironment(base, {});
  assert.equal(env.PUBLIC_SITE_URL, 'https://whatiflab.msrdp08.workers.dev');
  assert.equal(env.PUBLIC_CONTACT_EMAIL, 'minty.12.shar@gmail.com');
  assert.equal(base.vars.ADMIN_EMAILS, 'msrdp08@gmail.com');
  const result = productionConfig(base, id, { ...env, GITHUB_SHA: 'a'.repeat(40) });
  assert.equal(result.name, 'whatiflab');
  assert.equal(result.vars.RELEASE_SHA, 'a'.repeat(40));
  assert.equal(result.d1_databases[0].database_id, id);
  assert.notEqual(base.d1_databases[0].database_id, id);
  assert.equal(result.keep_vars, true);
  assert.equal(result.vars.ACCESS_AUD, undefined);
});
test('placeholder origin, path, trailing slash and missing contact cannot become production', () => {
  for (const PUBLIC_SITE_URL of ['http://host.com', 'https://lab.invalid', 'https://lab.example', 'https://host.com/', 'https://host.com/path']) {
    assert.throws(() => buildEnvironment(base, { PUBLIC_SITE_URL }));
  }
  assert.throws(() => buildEnvironment({ ...base, vars: { ...base.vars, PUBLIC_CONTACT_EMAIL: '' } }));
});
test('a build cannot deploy to another account, origin or an unresolved database', () => {
  const env = buildEnvironment(base);
  assert.throws(() => productionConfig(base, id, { ...env, CLOUDFLARE_ACCOUNT_ID: 'wrong' }));
  assert.throws(() => productionConfig(base, id, { ...env, PUBLIC_SITE_URL: 'https://other.com' }));
  assert.throws(() => productionConfig(base, id, { ...env, ENVIRONMENT: 'staging' }));
  assert.throws(() => productionConfig(base, '00000000-0000-0000-0000-000000000000', env));
  assert.throws(() => productionConfig(base, id, { ...env, GITHUB_SHA: 'bad' }));
});
test('an existing exact database is reused without creating anything', async () => {
  let creates = 0;
  assert.equal(await resolveDatabase({ name, list: async () => [{ name: 'unrelated', uuid: id }, database], create: async () => creates++ }), id);
  assert.equal(creates, 0);
});
test('first deploy creates once and resolves the new UUID; redeploy reuses it', async () => {
  const rows = [];
  let creates = 0;
  const options = { name, list: async () => rows, create: async () => { creates++; rows.push(database); } };
  assert.equal(await resolveDatabase(options), id);
  assert.equal(await resolveDatabase(options), id);
  assert.equal(creates, 1);
});
test('auth/list failures and malformed responses never trigger database creation', async () => {
  let creates = 0;
  for (const list of [async () => { throw Error('Forbidden'); }, async () => ({}), async () => [{ name, uuid: 'bad' }], async () => [database, database]]) {
    await assert.rejects(resolveDatabase({ name, list, create: async () => creates++ }));
  }
  assert.equal(creates, 0);
});
test('an explicitly pinned ID cannot select another database or silently create a replacement', async () => {
  let creates = 0;
  const create = async () => creates++;
  for (const requestedId of ['invalid', '22222222-2222-4222-8222-222222222222']) {
    await assert.rejects(resolveDatabase({ name, requestedId, list: async () => [database], create }));
  }
  await assert.rejects(resolveDatabase({ name, requestedId: id, list: async () => [], create }));
  assert.equal(creates, 0);
});
test('a concurrent creator is tolerated, while a failed creation is not reported as success', async () => {
  let rows = [];
  assert.equal(await resolveDatabase({ name, list: async () => rows, create: async () => { rows = [database]; throw Error('Already exists'); } }), id);
  await assert.rejects(resolveDatabase({ name, list: async () => [], create: async () => { throw Error('Forbidden'); } }), /Forbidden/);
});
test('health rejects stale releases, missing D1 and disabled scheduled ingestion', () => {
  const health = { status: 'ready', database: 'reachable', ingestionEnabled: true, release: 'a'.repeat(40) };
  assert.doesNotThrow(() => assertHealth(health, health.release));
  for (const partial of [{ release: 'b'.repeat(40) }, { database: 'unavailable' }, { status: 'unavailable' }, { ingestionEnabled: false }]) {
    assert.throws(() => assertHealth({ ...health, ...partial }, health.release));
  }
});
