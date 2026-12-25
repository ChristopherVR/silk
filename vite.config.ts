import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

// Each game and worktree has its own ports, so their dev builds can run side by side.
const webPort = Number(process.env.SILK_WEB_PORT ?? pkg.config.webPort);
const gamePort = Number(process.env.PORT ?? pkg.config.gamePort);

const ABOUT = 'Silk is a playable top-down action game drawn like a 1930s cartoon. Small sewing heroes fight bosses, solve puzzles and look for hidden odds and ends around an old house. It works on a phone with touch controls, and on a computer with a keyboard or a gamepad.';

export default defineConfig(({ mode }) => ({
  // The build published as a page of its own: files beside it, and its sound comes as MP3s. See scripts/artifact.ts.
  ...(mode === 'artifact' ? { base: './', publicDir: false as const, plugins: [{ name: 'about', transformIndexHtml: (html: string) => html.replace('</title>', `</title>\n    <meta name="claude:search" content="${ABOUT}" />`) }] } : {}),
  server: {
    port: webPort,
    // Fail instead of drifting to another port: the review URL must stay put.
    strictPort: true,
    // Work in progress lives in nested worktrees; it must not reload the review build. Anchored to
    // this folder because this checkout may itself be one.
    watch: { ignored: [`${import.meta.dirname.replaceAll('\\', '/')}/.worktrees/**`] },
    proxy: { '/ws': { target: `ws://localhost:${gamePort}`, ws: true }, '/mods.json': `http://localhost:${gamePort}` },
  },
  build: { target: 'es2023', chunkSizeWarningLimit: 900 },
  // The balance and map tests play out hundreds of whole fights and walks. On a busy machine that can
  // take longer than the usual five seconds without anything being wrong.
  test: { include: ['test/**/*.test.ts'], testTimeout: 30_000 },
}));
