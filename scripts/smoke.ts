/**
 * Exercise all three production editions with a fresh profile and normal controls.
 * pnpm build && pnpm portable && pnpm smoke
 * pnpm smoke <copy of Silk.html> tests just that file, with the network switched off.
 * pnpm smoke --films [copy of Silk.html] watches the entire offline programme.
 * pnpm smoke --site https://example.org/silk/ checks a published static edition.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Page } from 'playwright-core';
import { Files } from '../src/server/files.ts';
import { loadMods } from '../src/server/mods.ts';
import { FILMS } from '../src/client/programme.ts';
import { filmScore } from '../src/client/score.ts';
import { cardTicks, LINES, SCENES, sceneTicks } from '../src/sim/story.ts';
import { VOICE_TICKS } from '../src/sim/voice.gen.ts';

const root = resolve(import.meta.dirname, '..');
const browser = await chromium.launch({
  channel: 'chrome',
  args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--mute-audio'],
});

/** The MP3 encoder can overshoot on a sharp consonant even when the Opus was clean.
 * A dialogue edit can also leave a musical accent on the wrong side of a cut. */
async function checkRecordings(page: Page): Promise<void> {
  const cues: Record<string, number> = {};
  for (const { id, zone } of FILMS) {
    let t = 0;
    for (const card of SCENES[id]!.cards) {
      t += cardTicks(card);
      const { track, position } = filmScore({ id, t: t - 1 }, zone);
      if (position !== undefined) cues[track] = Math.round(position * 60) + 1;
    }
  }
  const count = await page.evaluate(async ({ ticks, cues }) => {
    const ctx = new OfflineAudioContext(1, 1, 48000);
    const embedded = (file: string) => document.getElementById('silk-file/' + file)?.textContent;
    const check = async (id: string, url?: string | null, length?: number, stereo = false) => {
      if (!url?.startsWith('data:audio/')) throw new Error('Missing recording ' + id);
      const clip = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
      // The score fades to silence up to one frame before a cut.
      if (length && Math.abs(clip.duration * 60 - length) > (stereo ? 2 : 1)) throw new Error('Timing changed for ' + id);
      if (clip.numberOfChannels !== (stereo ? 2 : 1)) throw new Error('Wrong channel count for ' + id);
      for (let channel = 0; channel < clip.numberOfChannels; channel++) {
        let peak = 0;
        for (const x of clip.getChannelData(channel)) peak = Math.max(peak, Math.abs(x));
        if (!(peak > 0 && peak < 1)) throw new Error(`Bad recording level for ${id}: ${peak}`);
      }
    };
    for (const [id, length] of Object.entries(ticks)) await check(id, embedded('audio/voice/' + id + '.mp3'), length);
    for (const [id, length] of Object.entries(cues)) await check(id, embedded('audio/music/' + id + '.mp3'), length, true);
    const mods: { packs: { id: string; sounds?: Record<string, string> }[] } = await (await fetch(embedded('mods.json')!)).json();
    const hats = mods.packs.find(p => p.id === 'hatbox');
    const extra = hats ? ['greet', 'huff', 'gloat', 'gift'] : [];
    for (const id of extra) await check('hatbox/' + id, hats?.sounds?.[id]);
    return Object.keys(ticks).length + extra.length;
  }, { ticks: VOICE_TICKS, cues });
  console.log(`offline checked timing and levels for ${count} lines and ${Object.keys(cues).length} film cues`);
}

async function play(edition: 'server' | 'static' | 'offline', url: string) {
  const offline = edition === 'offline';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline });
  page.setDefaultTimeout(45_000);
  const errors: string[] = [];
  page.on('requestfailed', r => errors.push(r.url().slice(0, 140) + ' ' + r.failure()?.errorText));
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 140));
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || m.text().includes('Could not load')) errors.push(m.text().slice(0, 200));
  });
  if (offline) page.on('request', r => {
    if (r.url() !== url && !/^(data|blob):/.test(r.url())) errors.push('External file ' + r.url().slice(0, 120));
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const start = page.locator('.title .btn.main').first();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await start.waitFor();
    if (edition !== 'server') {
      const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      assert.match(policy ?? '', offline ? /script-src 'sha256-[^']+';/ : /script-src 'self';/);
      assert.equal(await page.locator('meta[name="referrer"]').getAttribute('content'), 'no-referrer');
    }
    assert.equal(await button('Play online').isVisible(), edition === 'server');
    assert(await button('Play together').isVisible());
    if (offline) await checkRecordings(page);
    const saved = () => page.evaluate(() => localStorage.getItem('silk:story'));
    const before = await saved();
    await button('Films').click();
    const thumbnails = page.locator('.film-tile img');
    await thumbnails.first().waitFor();
    assert.equal(await thumbnails.count(), 3);
    await thumbnails.evaluateAll(imgs => Promise.all(imgs.map(async el => {
      const img = el as HTMLImageElement;
      try { await img.decode(); }
      catch (error) { throw new Error(`Film still ${img.src.slice(0, 100)} (${img.naturalWidth} px) failed to decode: ${error}`); }
    })));
    const premiere = button('Play Baron Pincushion');
    await premiere.click();
    const words = page.locator('#hud .words');
    await words.filter({ hasText: LINES.halt!.text }).waitFor();
    assert(await page.locator('#stage canvas').isVisible());
    await button('Pause').click();
    await button('Resume').click();
    await button('Back to films').click();
    assert(await premiere.evaluate(b => b === document.activeElement));
    await button('Back to title').click();
    assert.equal(await saved(), before);
    assert(!(await page.locator('#stage canvas').isVisible()));
    if (offline) {
      const embedded = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[id^="silk-file/art/film-"]'), e => e.id.slice(10)));
      assert.deepEqual(embedded.sort(), FILMS.map(f => 'art/film-' + f.id + '.webp').sort());
    }
    await button('Credits').click();
    const [download] = await Promise.all([page.waitForEvent('download'), button('Save licences').click()]);
    const text = await readFile(await download.path(), 'utf8');
    for (const name of ['ranchers', 'limelight', 'pixi.js', '## three -']) assert(text.toLowerCase().includes(name), name);
    await page.keyboard.press('Escape');
    await start.click();
    await page.waitForSelector('#hud .skip');
    await page.keyboard.press('Space', { delay: 90 });
    await page.waitForSelector('.quest');
    await words.filter({ hasText: LINES.wake1!.text }).waitFor();
    assert(await words.locator('canvas.locket').isVisible());
    await page.keyboard.down('KeyW');
    await page.locator('.quest').filter({ hasText: 'Dust bunnies' }).waitFor();
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyJ', { delay: 90 });
    await page.keyboard.press('KeyM');
    const run = page.locator('[data-route="snag:pearls"]');
    await run.click();
    assert.equal(await run.getAttribute('aria-pressed'), 'true');
    await button('Fold it up').click();
    await page.keyboard.press('NumpadEnter', { delay: 90 });
    await page.locator('.veil .hero').nth(1).click();
    await page.waitForSelector('#hud .party .plate:nth-child(2)');
    await page.keyboard.press('Escape');
    // The title appears before its music and ambience have finished loading.
    // Reloading immediately cancels both downloads on a remote host.
    const titleTracks = offline ? [] : ['music', 'air'].map(async group => {
      const ext = edition === 'server' ? 'opus' : 'mp3';
      const response = await page.waitForResponse(`**/audio/${group}/title.${ext}`);
      assert.equal(await response.finished(), null, response.url());
    });
    await Promise.all([...titleTracks, button('Save and leave').click()]);
    await start.waitFor();
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 120_000 });
    await start.waitFor();
    assert.match(await start.innerText(), /Continue/i);
    await start.click();
    await page.waitForSelector('.quest');
    assert.deepEqual(errors, []);
    console.log(edition, 'passed film replay, credits, wake-up call, first ambush, route choice, couch join and save reload');
  } catch (error) {
    if (errors.length) console.error(edition, errors.slice(0, 12));
    throw error;
  } finally {
    await page.close();
  }
}

/** Play the actual offline file in a fresh browser profile. Match each
 * decoded take to the line shown on screen, without a development API. */
async function screen(url: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || m.text().includes('Could not load')) errors.push(m.text().slice(0, 160));
  });
  await page.addInitScript(flags => {
    localStorage.setItem('silk:story', JSON.stringify({ flags, loop: 2, difficulty: 'snug', lamp: 'drawer' }));
    localStorage.setItem('silk:hero', 'zip');
  }, ['lamp:drawer', 'lamp:box', ...FILMS.map(f => 'seen:' + f.id)]);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click({ timeout: 60_000 });
  await press('Films');
  const save = () => page.evaluate(() => localStorage.getItem('silk:story'));
  const before = await save();
  const samples = await page.evaluateHandle(() => {
    const voices: { at: number; seconds: number }[] = [];
    const captions: { at: number; words: string; visible: boolean }[] = [];
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof original>) {
      if (!this.loop && args.length === 2 && this.buffer?.numberOfChannels === 1) {
        voices.push({ at: performance.now(), seconds: this.buffer.duration });
      }
      return original.apply(this, args);
    };
    let previous = '';
    new MutationObserver(() => {
      const line = document.querySelector('#hud .words:not([hidden])');
      const words = line?.querySelector('span')?.textContent ?? '';
      if (line && words && words !== previous) {
        const { top, left, right, bottom, width } = line.getBoundingClientRect();
        const visible = width > 0 && top >= -1 && left >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1;
        captions.push({ at: performance.now(), words, visible });
      }
      previous = words;
    }).observe(document.getElementById('hud')!, { subtree: true, attributes: true, childList: true, characterData: true });
    return () => ({ voices: voices.splice(0), captions: captions.splice(0) });
  });
  let total = 0;
  for (const { id, title } of FILMS) {
    const lines = SCENES[id]!.cards.flatMap(card => card.lines);
    await press('Play ' + title);
    await page.waitForSelector('.film-controls');
    assert(await page.locator('#stage canvas').isVisible(), id);
    await page.waitForSelector('.film-room', { timeout: sceneTicks(id) * 1000 / 60 + 18_000 });
    const { voices, captions } = await samples.evaluate(take => take());
    assert.deepEqual(captions.map(c => c.words), lines.map(line => LINES[line]!.text), id);
    assert.equal(voices.length, lines.length, id + ' recordings');
    let worst = 0;
    for (const [i, line] of lines.entries()) {
      const voice = voices[i]!, text = captions[i]!;
      assert(text.visible, line + ' off screen');
      assert(Math.abs(voice.seconds * 60 - VOICE_TICKS[line]!) <= 1, line + ' wrong recording length');
      worst = Math.max(worst, Math.abs(text.at - voice.at));
    }
    assert(worst < 250, id + ' voice and caption more than a quarter second apart');
    console.log(title, lines.length, 'lines, largest voice and caption gap', Math.round(worst), 'ms');
    total += lines.length;
  }
  await press('Back to title');
  assert.equal(await save(), before, 'A replay changed the story');
  assert.deepEqual(errors, []);
  console.log(`${FILMS.length} offline films, ${total} lines, save unchanged`);
}

async function hosted(edition: 'server' | 'static') {
  // Check that a static host can put the game anywhere, without a /mods.json server.
  const prefix = edition === 'static' ? '/games/silk' : '';
  const files = new Files(resolve(root, prefix ? 'dist/artifact' : 'dist'));
  if (!prefix) files.add('/mods.json', 'application/json', JSON.stringify(loadMods(resolve(root, 'mods'))));
  const host = createServer((req, res) => {
    if (!req.url?.startsWith(prefix + '/')) return void res.writeHead(404).end();
    req.url = req.url.slice(prefix.length);
    void files.serve(req, res).catch(() => res.destroy());
  });
  try {
    host.listen(0, '127.0.0.1');
    await once(host, 'listening');
    const address = host.address();
    assert(address && typeof address !== 'string');
    await play(edition, `http://127.0.0.1:${address.port}${prefix}/`);
  } finally {
    host.close();
    host.closeAllConnections();
  }
}

async function smoke() {
  if (process.argv[2] === '--site') {
    const url = new URL(process.argv[3] ?? '');
    assert(['https:', 'http:'].includes(url.protocol), 'Supply the URL of the static game');
    await play('static', url.href);
    return;
  }
  const films = process.argv[2] === '--films';
  const file = process.argv[films ? 3 : 2];
  if (!file && !films) {
    await hosted('server');
    await hosted('static');
  }
  const url = pathToFileURL(file ? resolve(file) : resolve(root, 'dist/Silk.html')).href;
  if (films) await screen(url);
  else await play('offline', url);
}

try {
  await smoke();
} finally {
  await browser.close();
}
