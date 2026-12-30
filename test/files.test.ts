import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { mediaFiles } from '../scripts/assets.ts';
import { Files } from '../src/server/files.ts';
import { bringIn, loadMods } from '../src/server/mods.ts';

const temp = mkdtempSync(join(tmpdir(), 'silk-files-'));
const root = join(temp, 'public');
const outside = join(temp, 'private');
mkdirSync(root);
mkdirSync(outside);
writeFileSync(join(outside, 'take.mp3'), 'private audio');
writeFileSync(join(outside, 'take.opus'), 'private audio');
symlinkSync(outside, join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir');

afterAll(() => {
  rmSync(temp, { recursive: true, force: true });
});

test('builds include only regular finished media inside the public folder', () => {
  mkdirSync(join(root, '.private'));
  mkdirSync(join(root, 'voice'));
  writeFileSync(join(root, 'voice', 'line.opus'), 'finished');
  writeFileSync(join(root, '.private', 'take.opus'), 'private');
  writeFileSync(join(root, 'voice', '.copy.opus'), 'private');
  writeFileSync(join(root, 'voice', 'take.wav'), 'private');
  expect(mediaFiles(root, '.opus')).toEqual([join('voice', 'line.opus')]);
  expect(() => mediaFiles(join(root, 'link'), '.opus')).toThrow();
});

test('the file server serves game files and keeps private files out, even through directory links', async () => {
  writeFileSync(join(root, 'index.html'), 'Silk');
  writeFileSync(join(root, '.env'), 'private');
  writeFileSync(join(root, '.hidden.json'), '{}');
  writeFileSync(join(root, 'signing.key'), 'private');
  const files = new Files(root);
  files.add('/mods.json', 'application/json', '[]');
  const server = createServer((req, res) => void files.serve(req, res).catch(() => res.destroy()));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP server');
  const status = (path: string, method = 'GET') => new Promise<number>((resolve, reject) => {
    request({ host: '127.0.0.1', port: address.port, path, method }, res => {
      res.resume();
      resolve(res.statusCode!);
    }).on('error', reject).end();
  });
  try {
    expect(await status('/')).toBe(200);
    expect(await status('/index.html?x', 'HEAD')).toBe(200);
    expect(await status('/mods.json')).toBe(200);
    expect(await status('/', 'POST')).toBe(405);
    expect(await status('/%')).toBe(400);
    for (const path of ['/.env', '/%2ehidden.json', '/signing.key', '/link/take.mp3', '/%2e%2e/private/take.mp3', '/..%5cprivate%5ctake.mp3']) {
      expect([403, 404], path).toContain(await status(path));
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

test('a pack cannot publish a linked file or embed oversized media', () => {
  writeFileSync(join(root, 'large.webp'), Buffer.alloc(301_000));
  const pack = { sounds: { track: 'link/take.mp3' }, pictures: { hero: 'large.webp' } };
  expect(bringIn(pack, root)).toHaveLength(2);
  expect(pack.sounds.track).toBe('link/take.mp3');
  expect(pack.pictures.hero).toBe('large.webp');
});

test('the mod loader skips hidden files and keeps JSON fragments out of its logs', () => {
  writeFileSync(join(root, '.hidden.json'), '{}');
  writeFileSync(join(root, 'broken.json'), 'private contents');
  const log: string[] = [];
  expect(loadMods(root, msg => log.push(msg)).packs).toEqual([]);
  expect(log).toHaveLength(1);
  expect(log[0]).toContain('broken.json');
  expect(log[0]).not.toContain('private');
});
