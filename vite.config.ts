import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };
import { archive } from './src/client/art/illustrations.ts';

// Each game and worktree has its own ports, so their dev builds can run side by side.
const webPort = Number(process.env.SILK_WEB_PORT ?? pkg.config.webPort);
const gamePort = Number(process.env.PORT ?? pkg.config.gamePort);

const ABOUT = 'Silk is a 2.5D action adventure in the style of a 1930s theatrical cartoon. Tiny sewing heroes fight bosses, solve puzzles and rescue friends around an old house. Play on a phone with touch controls or on a computer with a keyboard or a gamepad.';
const assets = join(import.meta.dirname, 'public');
const studio = new Set(archive.map(id => join(assets, 'art', id + '.webp')));

export default defineConfig(({ mode }) => ({
  // The build published as a page of its own: files beside it, and its sound comes as MP3s. See scripts/artifact.ts.
  ...(mode === 'artifact' ? { base: './', publicDir: false as const } : {}),
  plugins: [{
    name: 'silk-assets',
    apply: 'build',
    transformIndexHtml(html) {
      return mode === 'artifact' ? html.replace('</title>', `</title>\n    <meta name="claude:search" content="${ABOUT}" />`) : html;
    },
    // Leave the studio paintings available to the art browser in development.
    // In the portable edition scripts/artifact.ts handles sound conversion.
    writeBundle({ dir }) {
      if (!dir) return;
      cpSync(assets, dir, { recursive: true, filter: src =>
        !studio.has(src) && (mode !== 'artifact' || src !== join(assets, 'audio')) });
    },
  }],
  server: {
    port: webPort,
    // Fail instead of drifting to another port: the review URL must stay put.
    strictPort: true,
    // Work in progress lives in nested worktrees; it must not reload the review build. Anchored to
    // this folder because this checkout may itself be one.
    // A copy of the standalone HTML in shots/ should not interrupt a live run either.
    watch: { ignored: ['.worktrees', 'shots'].map(dir => `${import.meta.dirname.replaceAll('\\', '/')}/${dir}/**`) },
    proxy: { '/ws': { target: `ws://localhost:${gamePort}`, ws: true }, '/mods.json': `http://localhost:${gamePort}` },
  },
  build: {
    copyPublicDir: false,
    target: 'es2023',
    license: { fileName: 'notices.txt' },
    // The simulation doesn't depend on Pixi or the HUD. Keep it cacheable
    // across changes to the artwork and controls.
    rolldownOptions: { output: { codeSplitting: { groups: [
      { name: 'simulation', test: /[\\/]src[\\/]sim[\\/]/ },
      { name: 'stage', test: /[\\/]three[\\/]/ },
      // The sets and character rigs can be cached together. Keep the
      // three Pixi entry points with the renderer to preserve its lazy imports.
      { name: 'cast', test: /[\\/]src[\\/]client[\\/]miniature[\\/](?!(?:index|lens|plates)\.ts$)/ },
    ] } } },
    chunkSizeWarningLimit: 900,
  },
  // The balance and map tests play out hundreds of whole fights and walks. On a busy machine that can
  // take longer than the usual five seconds without anything being wrong.
  test: { include: ['test/**/*.test.ts'], testTimeout: 30_000 },
}));
