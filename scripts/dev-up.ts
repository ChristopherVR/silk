/**
 * Scripts pass --experimental-strip-types explicitly because NODE_OPTIONS on some machines turns it off.
 * Keeps the review build running (ports: `config` in package.json).
 *   pnpm dev       run it in this terminal
 *   pnpm dev:up    start it in the background unless it is already up (safe to run any time)
 *   pnpm dev:down  stop it
 */
import { spawn, spawnSync, type ChildProcess, type StdioOptions } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { delimiter, join } from 'node:path';

const root = join(import.meta.dirname, '..');
const pidFile = join(root, 'node_modules', '.silk-dev.pid');
const { config } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { config: { webPort: number; gamePort: number } };
const webPort = Number(process.env.SILK_WEB_PORT ?? config.webPort);
const gamePort = Number(process.env.PORT ?? config.gamePort);
const URL_ = `http://localhost:${webPort}`;

const listening = (port: number) =>
  new Promise<boolean>((done) => {
    const s = connect({ port, host: 'localhost' });
    s.once('connect', () => (s.destroy(), done(true)));
    s.once('error', () => done(false));
  });
const up = async () => (await listening(webPort)) && (await listening(gamePort));

function down(): void {
  if (!existsSync(pidFile)) return;
  const pid = Number(readFileSync(pidFile, 'utf8'));
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  else try { process.kill(-pid); } catch { /* already gone */ }
  rmSync(pidFile);
}

function launch(stdio: StdioOptions, detached: boolean): ChildProcess {
  const env: NodeJS.ProcessEnv = { ...process.env, PORT: String(gamePort), SILK_WEB_PORT: String(webPort) };
  // Works as plain `node scripts/dev-up.ts` too, where pnpm has not put local tools on PATH.
  const path = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  env[path] = join(root, 'node_modules/.bin') + delimiter + env[path];
  // `node --watch` does not hand our strip-types flag to its child, but the child does read NODE_OPTIONS.
  env.NODE_OPTIONS = env.NODE_OPTIONS?.replace('--no-experimental-strip-types', '');
  return spawn(process.execPath, [
    join(root, 'node_modules/concurrently/dist/bin/index.js'), '-n', 'web,game',
    '--restart-tries', detached ? '-1' : '0', '--restart-after', '1000',
    'vite', 'node --watch src/server/main.ts --local',
  ], { cwd: root, env, stdio, detached, windowsHide: true });
}

if (process.argv[2] === 'fg') {
  launch('inherit', false).on('exit', (code) => process.exit(code ?? 0));
} else if (process.argv[2] === 'down') {
  down();
  console.log('Dev build stopped.');
} else if (await up()) {
  console.log(`Dev build already running: ${URL_}`);
} else {
  // Clear out a half-dead one we started earlier, then start fresh.
  down();
  const log = openSync(join(root, 'dev.log'), 'w');
  const child = launch(['ignore', log, log], true);
  child.unref();
  closeSync(log);
  writeFileSync(pidFile, String(child.pid));
  const until = Date.now() + 10_000;
  while (Date.now() < until && !(await up())) await new Promise((r) => setTimeout(r, 250));
  if (await up()) console.log(`Dev build running: ${URL_}`);
  else {
    console.error('Dev build did not come up. See dev.log.');
    process.exitCode = 1;
  }
}
