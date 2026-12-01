import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { buildEnvironment } from './deployment.mjs';
const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const env = buildEnvironment(config, process.env);
if (!process.env.npm_execpath) throw Error('Run the build with npm run build.');
for (const args of [[process.env.npm_execpath, 'exec', '--', 'astro', 'build'], ['scripts/build-worker.mjs']]) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
