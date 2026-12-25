/**
 * Builds the game as a folder of plain files, dist-solo, for hosting with no server behind it.
 *   pnpm build:solo
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(root, 'dist-solo');
execFileSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'solo', '--base', './', '--outDir', out], { cwd: root, stdio: 'inherit' });

// Some hosts will not serve a file called .opus. It is Ogg inside either way; `load` in audio.ts knows.
for (const name of readdirSync(join(out, 'audio'), { recursive: true }) as string[]) {
  if (name.endsWith('.opus')) renameSync(join(out, 'audio', name), join(out, 'audio', name.replace(/\.opus$/, '.ogg')));
}

const about = 'Silk, a playable action RPG about a haunted sewing box, drawn like a 1930s rubber-hose cartoon and seen from a low, turned camera. '
  + 'Pick one of four heroes, fight soulslike bosses, collect weapons and charms, and watch a storybook opening. '
  + 'Has touch controls for phones, and plays with a keyboard, mouse or gamepad on a computer.';
const page = join(out, 'index.html');
writeFileSync(page, readFileSync(page, 'utf8').replace('<title>Silk</title>', `<title>Silk</title>\n    <meta name="claude:search" content="${about}">`));
