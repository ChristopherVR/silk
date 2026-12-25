/**
 * Builds the game as plain files that need no server: couch play only, MP3 sound, relative paths.
 * Usage: pnpm artifact [folder]. Needs ffmpeg. Output: dist/artifact.
 */
import { execFile, execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { loadMods } from '../src/server/mods.ts';

const root = join(import.meta.dirname, '..');
const out = process.argv[2] ?? join(root, 'dist/artifact');
/** Converted sound is kept between builds: it takes longer than everything else put together. */
const kept = join(root, 'node_modules/.cache/silk-mp3');

execFileSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'artifact', '--outDir', out, '--emptyOutDir'], { cwd: root, stdio: 'inherit' });
writeFileSync(join(out, 'mods.json'), JSON.stringify(loadMods(join(root, 'mods'))));

const run = promisify(execFile);
const jobs: (() => Promise<unknown>)[] = [];
for (const kind of ['music', 'voice']) {
  const [from, to, cache] = [join(root, 'public/audio', kind), join(out, 'audio', kind), join(kept, kind)];
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  mkdirSync(cache, { recursive: true });
  for (const f of readdirSync(from).filter((n) => n.endsWith('.opus'))) {
    const mp3 = f.replace('.opus', '.mp3');
    const [a, b] = [join(from, f), join(cache, mp3)];
    jobs.push(async () => {
      if (!existsSync(b) || statSync(b).mtimeMs < statSync(a).mtimeMs) await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', a, '-c:a', 'libmp3lame', '-b:a', kind === 'music' ? '96k' : '56k', b]);
      copyFileSync(b, join(to, mp3));
    });
  }
}
// A few at a time, and leave the machine some room.
await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() - 2)) }, async () => {
  for (let job = jobs.pop(); job; job = jobs.pop()) await job();
}));
const all = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
const bytes = all.reduce((n, f) => n + statSync(join(f.parentPath, f.name)).size, 0);
console.log(`${out}: ${all.length} files, ${(bytes / 1e6).toFixed(1)} MB`);
