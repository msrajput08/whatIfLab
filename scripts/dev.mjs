import { spawnSync, spawn } from 'node:child_process';
const built = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
if (built.status) process.exit(built.status);
const args = process.argv.slice(2);
const pi = args.indexOf('--port');
const port = pi >= 0 ? args[pi + 1] : process.env.PORT || '4321';
const child = spawn(
  'npx',
  ['wrangler', 'dev', '--ip', '127.0.0.1', '--port', port, '--inspector-port', '9231'],
  { stdio: 'inherit' },
);
child.on('exit', (c) => process.exit(c || 0));
