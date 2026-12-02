const zeroId = '00000000-0000-0000-0000-000000000000';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function validDatabaseId(value) {
  return typeof value === 'string' && uuid.test(value) && value !== zeroId;
}
export function buildEnvironment(config, supplied = {}) {
  const env = { ...supplied };
  for (const key of ['PUBLIC_SITE_URL', 'PUBLIC_CONTACT_EMAIL', 'ENVIRONMENT'])
    env[key] = supplied[key] || config.vars[key];
  const url = new URL(env.PUBLIC_SITE_URL);
  if (url.protocol !== 'https:' || url.origin !== env.PUBLIC_SITE_URL ||
      /\.(invalid|example|test)$/.test(url.hostname))
    throw Error('PUBLIC_SITE_URL must be an exact real HTTPS origin with no trailing slash.');
  if (!['staging', 'production'].includes(env.ENVIRONMENT))
    throw Error('ENVIRONMENT must be staging or production.');
  if (env.ENVIRONMENT === 'production' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.PUBLIC_CONTACT_EMAIL || ''))
    throw Error('Set PUBLIC_CONTACT_EMAIL to the monitored support mailbox.');
  return env;
}
export function productionConfig(base, databaseId, env) {
  if (!validDatabaseId(databaseId)) throw Error('A real D1 database UUID is required.');
  if (env.ENVIRONMENT !== 'production' ||
      env.PUBLIC_SITE_URL !== base.vars.PUBLIC_SITE_URL ||
      env.PUBLIC_CONTACT_EMAIL !== base.vars.PUBLIC_CONTACT_EMAIL)
    throw Error('Production build values must match the committed Wrangler configuration.');
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_ACCOUNT_ID !== base.account_id)
    throw Error('CLOUDFLARE_ACCOUNT_ID does not match the configured owner account.');
  const config = structuredClone(base);
  config.d1_databases = config.d1_databases.map(d => d.binding === 'DB' ? { ...d, database_id: databaseId } : d);
  const sha = env.WORKERS_CI_COMMIT_SHA || env.GITHUB_SHA || '';
  if (sha && !/^[0-9a-f]{40}$/i.test(sha)) throw Error('Invalid release commit SHA.');
  config.vars.RELEASE_SHA = sha;
  return config;
}
export async function resolveDatabase({ name, requestedId, list, create }) {
  if (requestedId && !validDatabaseId(requestedId)) throw Error('Invalid WHATIFLAB_D1_DATABASE_ID.');
  const find = async () => {
    const databases = await list();
    if (!Array.isArray(databases)) throw Error('Unexpected D1 list response; refusing to create a database.');
    const matches = databases.filter(d => d.name === name);
    if (matches.length > 1) throw Error('Multiple matching D1 databases; resolve the ambiguity before deploying.');
    const match = matches[0];
    if (match && !validDatabaseId(match.uuid)) throw Error('Cloudflare returned an invalid D1 UUID.');
    if (requestedId && (!match || match.uuid !== requestedId))
      throw Error('The requested D1 ID does not match the named database in this account.');
    return match;
  };
  let match = await find();
  if (!match) {
    // Never create after a failed list/auth request. A racing deploy may create it first.
    let creationError;
    try { await create(name); } catch (error) { creationError = error; }
    match = await find();
    if (!match) throw creationError || Error('D1 creation did not return a discoverable database.');
  }
  return match.uuid;
}
export function assertHealth(health, expectedSha) {
  if (health.status !== 'ready' || health.database !== 'reachable' || health.ingestionEnabled !== true)
    throw Error('The deployed API is not ready with ingestion enabled.');
  if (expectedSha && health.release !== expectedSha)
    throw Error('The live Worker does not serve this commit yet.');
}
