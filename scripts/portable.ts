/**
 * One offline HTML file for a couch playtest. Run after scripts/artifact.ts so
 * the MP3s and house packs are identical to the hosted couch build.
 */
import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';
import { mediaFiles, securedPage } from './assets.ts';

const root = join(import.meta.dirname, '..');
const source = join(root, 'dist/artifact');
const target = join(root, 'dist/Silk.html');
// No file:// module requests, font requests or imports. All of the code is the
// same module as the static game, including Pixi's no-eval implementations.
const bundle = await build({
  root, mode: 'artifact',
  build: {
    write: false, cssCodeSplit: false, modulePreload: false, assetsInlineLimit: 1e6,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const files = new Map<string, string>();
for (const part of Array.isArray(bundle) ? bundle : [bundle]) {
  if (!('output' in part)) throw new Error('Expected a production build');
  for (const file of part.output) {
    files.set(file.fileName, file.type === 'chunk' ? file.code : Buffer.from(file.source).toString('utf8'));
  }
}

function take(name: string): string {
  const path = name.replace(/^\.\//, '');
  const text = files.get(path);
  if (!text) throw new Error('Missing ' + name);
  files.delete(path);
  return text;
}

function url(path: string): string {
  const mime = path.endsWith('.webp') ? 'image/webp' : path.endsWith('.mp3') ? 'audio/mpeg' : 'application/json';
  return `data:${mime};base64,${readFileSync(join(source, path)).toString('base64')}`;
}
const scripts: string[] = [];
const page = take('index.html')
  .replace(/<script type="module"[^>]* src="([^"]+)"><\/script>/g, (_, src: string) => {
    const code = take(src).replace(/<\/script/gi, '<\\/script').replace(/\r\n?/g, '\n');
    scripts.push(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
    return `<script type="module">${code}</script>`;
  })
  .replace(/<link rel="stylesheet"[^>]* href="([^"]+)">/g, (_, href: string) =>
    `<style>${take(href)}</style>`)
  .replace(/src="\.\/(art\/[\w-]+\.webp)"/g, (_, path: string) => `src="${url(path)}"`);
if (!scripts.length) throw new Error('Missing game script');
const html = securedPage(page, scripts.join(' '));
const notices = take('notices.txt');
// Vite can emit the host clock even after it has removed online play.
for (const name of files.keys()) {
  if (name.includes('metronome.worker-') && !html.includes(name)) files.delete(name);
}
if (files.size) throw new Error('Unpacked resources: ' + [...files.keys()].join(', '));
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('The game page is missing its body');

// Stream each recording to disk individually. The browser keeps it as inert
// text until the mixer requests it, with no need to parse a huge JS literal.
const fd = openSync(target, 'w');
try {
  writeFileSync(fd, html.slice(0, end));
  const embed = (path: string, contents?: string) => {
    if (!/^[\w./-]+$/.test(path)) throw new Error('Unexpected asset name ' + path);
    writeFileSync(fd, `<script type="application/octet-stream" id="silk-file/${path}">${contents ?? url(path)}</script>\n`);
  };
  embed('notices.txt', 'data:text/plain;charset=utf-8;base64,' + Buffer.from(notices).toString('base64'));
  embed('mods.json');
  for (const folder of ['art', 'audio']) {
    const names = mediaFiles(join(source, folder), folder === 'art' ? '.webp' : '.mp3');
    for (const name of names.sort()) embed(folder + '/' + name.replaceAll('\\', '/'));
  }
  writeFileSync(fd, html.slice(end));
} finally {
  closeSync(fd);
}
console.log(`${target} • ${(statSync(target).size / 1e6).toFixed(1)} MB`);
