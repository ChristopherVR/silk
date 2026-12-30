/**
 * Plays the real game in headless Chrome and saves screenshots to ./shots.
 * Needs the dev build running (pnpm dev:up). Exits non-zero on any page error.
 *   pnpm shots                    everything
 *   pnpm shots zones bosses       only some: menus conversations controls scenes cameras poses models world zones biomes bosses theatre secrets strays voyages journey road moments pads online peers far phone
 *   pnpm shots bosses:jack        one boss, more pictures
 *   pnpm shots models:all         every weapon, hero and facing on the GPU
 *   pnpm shots stills             rebuild the eleven WebP thumbnails for Films
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import pkg from '../package.json' with { type: 'json' };
import { loadMods } from '../src/server/mods.ts';
import { BOSSES, STRAYS } from '../src/sim/enemies/bosses/index.ts';
import { SCENES, cardTicks, lineStart } from '../src/sim/story.ts';
import { FILMS } from '../src/client/programme.ts';
import { puzzleFlag } from '../src/sim/puzzles.ts';
import { standAt } from '../src/sim/stage.ts';
import type { Campaign, Player } from '../src/sim/types.ts';
import { PATIENCE } from '../src/sim/world.ts';
import { PLACES, PLACE_IDS } from '../src/sim/voyage.ts';
import { ALLY_IDS } from '../src/sim/allies.ts';
import { LAMPS, ZONES, zoneById } from '../src/sim/zone.ts';

// Before anything lists the zones, so that expansions get their pictures taken too.
loadMods(join(import.meta.dirname, '../mods'), () => {});
const out = join(import.meta.dirname, '../shots');
mkdirSync(out, { recursive: true });
const URL_ = process.env.SILK_URL ?? `http://localhost:${pkg.config.webPort}`;
const browser = await chromium.launch({ channel: 'chrome', args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const errors: string[] = [];
const wants = process.argv.slice(2);

const SEEN = ['intro', 'audience', 'door', 'quilt'].map((s) => `seen:${s}`);
const story = (lamp: string, flags: string[] = []): Campaign => ({ flags: [...SEEN, 'lamp:box', `lamp:${lamp}`, ...flags], loop: 0, difficulty: 'snug', lamp });
const TIPS = 'move,hit,parry,heal,special,thread,kit';

async function open(save?: Campaign, url = URL_): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  // Without a graphics card the game runs at a fraction of its speed, and so do its cues.
  page.setDefaultTimeout(45_000);
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message') && errors.push(`${m.text()} (${m.location().url.slice(0, 160)})`));
  if (save) await page.addInitScript(([s, t, packs]) => {
    localStorage.setItem('silk:story', s!);
    localStorage.setItem('silk:tips', t!);
    localStorage.setItem('silk:packs', packs!);
  }, [JSON.stringify(save), TIPS, JSON.stringify(save.flags.flatMap((f) => (f.startsWith('pack:') ? [f.slice(5)] : [])))]);
  await page.goto(url);
  await page.waitForSelector('.title');
  return page;
}
const shot = (p: Page, name: string) => p.screenshot({ path: join(out, `${name}.png`) });
const press = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click();
/** Reach into the loopback room to skip the walk. Offline only. */
const cheat = (p: Page, code: string) => p.evaluate(`{ const w = window.silk.session().debugWorld; ${code} }`);
async function begin(p: Page, two = false): Promise<void> {
  await p.locator('.title .btn.main').click();
  await p.waitForFunction(() => (window as any).silk.view());
  if (!two) return;
  await p.waitForTimeout(250);
  await p.keyboard.press('NumpadEnter');
  await p.locator('.veil .hero').nth(1).click();
  await p.waitForFunction(() => (window as any).silk.view().players.length === 2);
}
const state = (p: Page) => p.evaluate(() => {
  const v = (window as any).silk.view();
  const boss = v.enemies.find((e: any) => e.kind === v.arena);
  return { tick: v.tick, zone: v.zone, fight: v.fight, players: v.players.map((q: any) => ({ x: Math.round(q.x), y: Math.round(q.y), hp: q.hp, state: q.state })), boss: boss && `${boss.state} ${boss.move} ${boss.hp}/${boss.maxHp} p${boss.phase}` };
});

async function menus(): Promise<void> {
  const a = await open();
  if (await a.evaluate(() => !!(window as any).silk.session() || !!(window as any).silk.view() || !!localStorage.getItem('silk:story'))) {
    errors.push('title: preparing the room started a game');
  }
  await a.waitForTimeout(700);
  await shot(a, 'menu-title');
  for (const name of ['Settings', 'Controls', 'Credits']) {
    await press(a, name);
    await a.waitForTimeout(120);
    await shot(a, `menu-${name.toLowerCase()}`);
    await a.keyboard.press('Escape');
  }
  await press(a, 'Play online');
  await a.waitForTimeout(120);
  await shot(a, 'menu-online');
  await a.keyboard.press('Escape');
  await press(a, 'Extras');
  await a.waitForTimeout(120);
  await a.locator('.extras .opt').first().click();
  await shot(a, 'menu-extras');
  // A broken mod is explained, a good one works at once.
  const file = (text: string) => a.locator('input[type=file]').setInputFiles({ name: 'mod.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await file('{"silk":1,"id":"hatbox","name":"Mine","says":"x","charms":{"hem":{"name":"Hem","says":"x","mod":{"armor":1}}}}');
  await a.locator('.trouble li').first().waitFor();
  await shot(a, 'menu-extras-trouble');
  await file('{"silk":1,"id":"pocket","name":"Pocket Money","by":"A Player","says":"One very good pocket.","charms":{"pocket":{"name":"Deep Pocket","says":"A quarter more buttons.","mod":{"greed":1.25}}},"shop":[{"kind":"charm","id":"pocket","price":10}]}');
  await a.getByText('Pocket Money').waitFor();
  await shot(a, 'menu-extras-mine');
  await a.keyboard.press('Escape');
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await a.keyboard.press(key);
  if (!(await a.locator('.title .note').textContent())?.includes('Thirty')) errors.push('menus: the knock did nothing');
  await shot(a, 'menu-knock');
  await a.close();
  const book = await open(story('machine', ['lamp:drawer', 'lamp:laundry', 'lamp:attic', 'boss:baron', 'boss:mangle', 'book:measure', 'book:crust', 'puzzle:taps', 'curio:cube', 'curio:beads', 'curio:pipe', 'curio:ember']));
  const save = () => book.evaluate(() => localStorage.getItem('silk:story'));
  const before = await save();
  await press(book, 'Films');
  await shot(book, 'menu-films');
  await press(book, 'Play Auntie’s call');
  await book.getByText('You’re up!', { exact: false }).first().waitFor();
  await press(book, 'Pause');
  await shot(book, 'menu-call');
  await press(book, 'Resume');
  await book.keyboard.press('Escape');
  if (!(await book.locator('.film-tile:focus').textContent())?.includes('Auntie')) errors.push('films: lost the selected film');
  await press(book, 'Play Baron Pincushion');
  await press(book, 'Back to films');
  await press(book, 'Back to title');
  if (await save() !== before || await book.evaluate(() => !!(window as any).silk.session())) errors.push('films: replay changed the game');
  if (await book.locator('#stage canvas').isVisible()) errors.push('films: replay left the projector on');
  await press(book, 'Scrapbook');
  await book.waitForTimeout(200);
  await shot(book, 'menu-book');
  for (const page of ['Secrets', 'Curios']) {
    await book.getByRole('button', { name: page }).click();
    await book.locator('.book .cell').nth(1).hover();
    await book.waitForTimeout(120);
    await shot(book, `menu-book-${page.toLowerCase()}`);
  }
  await press(book, 'Close the book');
  await begin(book);
  if ((await state(book)).zone !== 'machine') errors.push('films: continuing after replay lost the saved lamp');
  await book.close();
  const b = await open(story('box', ['boss:baron', 'boss:mangle', 'thread:red', 'thread:blue']));
  await begin(b, true);
  await b.waitForTimeout(1500);
  await shot(b, 'zone-box');
  await cheat(b, `w.players.forEach((p) => p.buttons = 900);
    Object.assign([...w.bags.values()][0].bag, { wax: 9, weapons: { darning: 2, crank: 0, silver: 1, pinking: 0 }, charms: ['spare', 'wing', 'medal', 'tooth'], worn: ['spare', 'wing'], items: { pepper: 3, patchkit: 1 } });
    [...w.bags.values()][0].rev++;`);
  const near = async (x: number, y: number, name: string) => {
    await cheat(b, `Object.assign(w.players[0], { x: ${x}, y: ${y} });`);
    await b.waitForTimeout(250);
    await b.keyboard.press('KeyE', { delay: 40 });
    await b.waitForTimeout(400);
    await shot(b, name);
  };
  await near(-170, 0, 'menu-talk');
  await b.keyboard.press('Escape');
  await near(0, 120, 'menu-lamp');
  for (const tab of ['Weapons', 'Charms', 'Travel', 'Knots']) {
    await press(b, tab);
    await b.waitForTimeout(120);
    await shot(b, `menu-lamp-${tab.toLowerCase()}`);
  }
  await b.keyboard.press('Escape');
  await cheat(b, `w.flags.push('ally:iron', 'ally:penny');`);
  await b.evaluate(async () => (await import('/src/sim/world.ts' as string)).embark((window as any).silk.session().debugWorld, 'quilt'));
  await b.waitForFunction(() => (window as any).silk.view().zone === 'quilt');
  await b.waitForTimeout(400);
  const who = (id: string) => ZONES.quilt!.npcs.find((n) => n.id === id)!;
  for (const [x, y, name] of [[who('iron').x, who('iron').y + 70, 'smith'], [who('penny').x, who('penny').y + 70, 'shop']] as const) {
    await near(x, y, `menu-${name}-talk`);
    while (await b.locator('.talk .btn.main').count()) await b.locator('.talk .btn.main').click();
    await b.waitForTimeout(200);
    await shot(b, `menu-${name}`);
    await b.keyboard.press('Escape');
  }
  await b.waitForTimeout(100);
  await b.keyboard.press('Escape');
  await b.waitForTimeout(150);
  await shot(b, 'menu-pause');
  await b.close();
}

/** A visitor may stand anywhere inside the talk radius, even on the host's spot.
 * Vary the length of the reply and the side the player approached from. */
async function conversations(): Promise<void> {
  const visits = [
    ['Bobbin', 'specs', 5, 70, 1280, 720], ['Patch', 'iron', -43, -43, 1280, 720],
    ['Zip', 'penny', 61, -60, 1280, 720], ['Thimble', 'specs', 0, 0, 1280, 720],
    ['Zip', 'specs', 61, 60, 390, 844], ['Patch', 'specs', 56, -44, 844, 390],
    ['Thimble', 'specs', -40, -59, 320, 568], ['Bobbin', 'penny', 64, -39, 720, 360],
    ['Zip', 'iron', 21, 76, 568, 320], ['Patch', 'specs', 61, 60, 1024, 768],
    ['Patch', 'tuppence', -53, 38, 1280, 720], ['Zip', 'dolly', 49, 30, 844, 390],
    ['Bobbin', 'lather', 36, 59, 1280, 720], ['Thimble', 'crumb', -58, 45, 320, 568],
    ['Zip', 'cosy', 31, 68, 1280, 720], ['Patch', 'colette', -52, -43, 390, 844],
    ['Thimble', 'wick', 60, 15, 568, 320], ['Bobbin', 'flurry', 44, 50, 1280, 720],
    ['Patch', 'salt', -43, 44, 1280, 720], ['Zip', 'cork', -38, 61, 1280, 720],
    ['Bobbin', 'bulb', 22, -60, 844, 390], ['Thimble', 'nod', 61, 22, 1280, 720],
  ] as const;
  for (const [hero, npc, dx, dy, width, height] of visits) {
    const home = npc === 'specs';
    const host = ZONES[home ? 'box' : 'quilt']!.npcs.find(n => n.id === npc)!;
    const allies = (home ? ['penny', 'iron'] : ALLY_IDS).map(id => 'ally:' + id);
    const page = await open(story(home ? 'box' : 'qmiddle', ['thread:red', 'boss:baron', ...allies]));
    const name = `talk-${hero}-${npc}-${width}`;
    try {
      await page.setViewportSize({ width, height });
      await page.locator('.title .hero').filter({ hasText: hero }).first().click();
      await begin(page);
      await cheat(page, `Object.assign(w.players[0], { x: ${host.x + dx}, y: ${host.y + dy} })`);
      await page.waitForTimeout(600);
      await page.keyboard.press('KeyE', { delay: 75 });
      await page.waitForSelector('.dialogue');
      await page.waitForTimeout(1400);
      await shot(page, name);
      const framed = await page.evaluate(([hero, npc]) => {
        const s = (window as any).silk, r = s.renderer, p = s.view().players[0];
        const a = r.actors.get('p' + p.id), b = r.actors.get('npc' + npc);
        // Paint only the pixels actually occupied by a character. Cut out
        // everything drawn in front, including lamps, houses and bystanders.
        const projected = new Map<unknown, HTMLCanvasElement>();
        const visible = (person: any) => {
          const sheet = document.createElement('canvas');
          sheet.width = 218;
          sheet.height = 194;
          const c = sheet.getContext('2d', { willReadFrequently: true })!;
          const paint = (s: any) => {
            if (!s.visible || s.alpha < .01) return;
            // The posed models live in GPU textures without a backing canvas.
            let img = s.texture.source.resource ?? projected.get(s.texture);
            if (!img) {
              img = r.app.renderer.extract.canvas(s.texture);
              projected.set(s.texture, img);
            }
            c.save();
            c.translate(109 + s.x - person.x, 187 + s.y - person.y);
            c.rotate(s.rotation);
            c.scale(s.scale.x, s.scale.y);
            c.globalAlpha = s.alpha;
            c.drawImage(img, -s.anchor.x * img.width, -s.anchor.y * img.height);
            c.restore();
          };
          const area = () => {
            const pixels = c.getImageData(0, 0, sheet.width, sheet.height).data;
            let ink = 0;
            for (let i = 3; i < pixels.length; i += 4) ink += pixels[i]!;
            return ink;
          };
          paint(person);
          const ink = area();
          c.globalCompositeOperation = 'destination-out';
          const sprites = r.things.children;
          for (let i = sprites.indexOf(person) + 1; i < sprites.length; i++) paint(sprites[i]);
          return ink > 100_000 && area() / ink > .98;
        };
        const feet = [a, b].map(c => c.sprite.toGlobal({ x: 0, y: 0 }).y);
        const edge = document.querySelector('.dialogue')!.getBoundingClientRect().top;
        return p.hero === hero.toLowerCase() && r.listening.has(p.id) && a.flip * b.flip === -1
          && Math.abs(a.sprite.x - b.sprite.x) > 125 && Math.max(...feet) < edge && Math.min(...feet) > 140 * r.cam.zoom
          && visible(a.sprite) && visible(b.sprite);
      }, [hero, npc] as const);
      if (!framed) errors.push(name + ': the pair overlapped, turned away or was covered by scenery or the reply');
      await page.keyboard.press('Escape');
      // The next house can be within greeting range of the old one.
      await cheat(page, 'Object.assign(w.players[0], { x: 0, y: 60 })');
      await page.waitForFunction(() => !(window as any).silk.renderer.listening.size);
    } finally {
      await page.close();
    }
  }
}

/** Paint into a larger canvas, then erase exactly what the game's sprite
 * would have retained. Anything left is a clipped weapon, glove or boot. */
async function poses(): Promise<void> {
  const page = await open();
  const { clipped, count } = await page.evaluate(async () => {
    const root = '/src/';
    const { HERO_FRAMES, heroBox, drawHero }: typeof import('../src/client/art/hero.ts') = await import(root + 'client/art/hero.ts');
    const { WEAPON_IDS }: typeof import('../src/sim/items.ts') = await import(root + 'sim/items.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 250;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const failures = new Set<string>();
    const heroes = ['bobbin', 'thimble', 'zip', 'patch'] as const;
    let count = 0;
    for (const [slot, hero] of heroes.entries()) {
      for (const anim of Object.keys(HERO_FRAMES) as (keyof typeof HERO_FRAMES)[]) {
        for (let i = 0; i < HERO_FRAMES[anim]; i++) for (const weapon of WEAPON_IDS) for (const back of [false, true]) {
          const box = heroBox(anim, i, weapon);
          c.clearRect(0, 0, canvas.width, canvas.height);
          c.save();
          c.translate(180, 180);
          c.scale(.5, .5);
          drawHero(c, hero, slot, anim, i, back, weapon);
          c.clearRect(box.l, box.t, box.r - box.l, box.b - box.t);
          c.restore();
          const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let k = 3; k < pixels.length; k += 4) if (pixels[k]! > 20) {
            failures.add([hero, anim, i, weapon, back ? 'back' : 'front'].join(' '));
            break;
          }
          count++;
        }
      }
    }
    return { clipped: [...failures], count };
  });
  console.log(`checked ${count} hero drawings, ${clipped.length} clipped`);
  if (clipped.length) errors.push('poses: ' + clipped.slice(0, 12).join(', '));
  const bosses = await page.evaluate(async () => {
    const root = '/src/';
    const { BOSS_FRAMES, bossBox, drawBoss }: typeof import('../src/client/art/boss.ts') = await import(root + 'client/art/boss.ts');
    const { BOSSES }: typeof import('../src/sim/enemies/bosses/index.ts') = await import(root + 'sim/enemies/bosses/index.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 360;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.lineCap = c.lineJoin = 'round';
    const clipped = new Set<string>();
    let count = 0;
    for (const kind of Object.keys(BOSSES) as (keyof typeof BOSSES)[]) {
      const moves = Object.values(BOSSES[kind].moves);
      for (const anim of Object.keys(BOSS_FRAMES) as (keyof typeof BOSS_FRAMES)[]) {
        const here = moves.filter(m => anim === m.pose + '_w' || anim === m.pose + '_a');
        if (!here.length && anim.includes('_')) continue;
        const pink = here.some(m => m.tell?.pink);
        const box = bossBox(kind, anim);
        for (const phase of [1, 2, 3]) for (let i = 0; i < BOSS_FRAMES[anim]; i++) {
          c.clearRect(0, 0, canvas.width, canvas.height);
          c.save();
          c.translate(210, 282);
          c.scale(1 / 3, 1 / 3);
          drawBoss(c, kind, anim, i, phase, pink);
          c.clearRect(box.l, box.t, box.r - box.l, box.b - box.t);
          c.restore();
          const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let k = 3; k < pixels.length; k += 4) if (pixels[k]! > 20) {
            clipped.add([kind, anim, i, phase].join(' '));
            break;
          }
          count++;
        }
      }
    }
    return { count, clipped: [...clipped] };
  });
  console.log(`checked ${bosses.count} boss drawings, ${bosses.clipped.length} clipped`);
  if (bosses.clipped.length) errors.push('boss poses: ' + bosses.clipped.slice(0, 12).join(', '));
  await page.close();
}

/** The live models have a separate crop for the isometric camera. Read
 * their actual GPU textures, including the hands and both ends of each
 * weapon. An empty centre or ink on a border points to a bad pose. */
async function models(only: string[]): Promise<void> {
  const page = await open();
  try {
    const stats = await page.evaluate(async every => {
      const { renderer: r } = (window as any).silk;
      const m: import('../src/client/miniature/plates.ts').Plates | undefined = r.miniatures?.models;
      if (!m) return;
      const root = '/src/';
      const { HERO_FRAMES }: typeof import('../src/client/art/hero.ts') = await import(root + 'client/art/hero.ts');
      const { WEAPON_IDS }: typeof import('../src/sim/items.ts') = await import(root + 'sim/items.ts');
      const { BOSS_FRAMES }: typeof import('../src/client/art/boss.ts') = await import(root + 'client/art/boss.ts');
      const { BOSSES }: typeof import('../src/sim/enemies/bosses/index.ts') = await import(root + 'sim/enemies/bosses/index.ts');
      const { hasModel }: typeof import('../src/client/miniature/plates.ts') = await import(root + 'client/miniature/plates.ts');
      const faults: string[] = [];
      let count = 0;
      const read = (id: string, frame: import('../src/client/art/cels.ts').Cel) => {
        const { pixels, width: w, height: h } = r.app.renderer.extract.pixels(frame.texture);
        const ink = (x: number, y: number) => pixels[4 * (x + y * w) + 3] > 12;
        let centre = false, clipped = false;
        for (let x = 0; x < w; x++) clipped ||= ink(x, 0) || ink(x, h - 1);
        for (let y = 0; y < h; y++) {
          clipped ||= ink(0, y) || ink(w - 1, y);
          centre ||= ink(w >> 1, y);
        }
        if (clipped || !centre) faults.push((clipped ? 'clipped ' : 'empty ') + id);
        count++;
      };
      const yieldFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const heroes = ['bobbin', 'thimble', 'zip', 'patch'] as const;
      const animations = Object.keys(HERO_FRAMES) as (keyof typeof HERO_FRAMES)[];
      // Keep the routine check short by rotating seats and facing on
      // successive frames. For a full check render all eight combinations.
      for (let pass = 0; pass < (every ? 8 : 1); pass++) for (const [k, weapon] of WEAPON_IDS.entries()) {
        for (const [n, anim] of animations.entries()) {
          for (let i = 0; i < HERO_FRAMES[anim]; i++) {
            const slot = every ? pass % 4 : (k + n + i) % 4, hero = heroes[slot]!;
            const back = every ? pass >= 4 : !!((k + i) % 2);
            read([hero, weapon, anim, i, back ? 'back' : 'front'].join(' '),
              m.hero({ id: slot, slot, hero, weapon, x: 0, y: 0 }, anim, i, back));
          }
        }
        await yieldFrame();
      }
      for (const id of Object.keys(BOSSES) as (keyof typeof BOSSES)[]) {
        if (!hasModel(id)) continue;
        const moves = Object.values(BOSSES[id].moves);
        for (const a of Object.keys(BOSS_FRAMES) as (keyof typeof BOSS_FRAMES)[]) {
          const poses = moves.filter(m => a === m.pose + '_w' || a === m.pose + '_a');
          if (!poses.length && a.includes('_')) continue;
          for (const phase of every ? [1, 2, 3] : [1, 3]) for (let i = 0; i < BOSS_FRAMES[a]; i++) {
            read([id, a, phase, i].join(' '), m.keeper(id, a, i, phase, poses.some(m => m.tell?.pink)));
          }
        }
        await yieldFrame();
      }
      for (const id of ['iron', 'penny', 'specs'] as const) for (const gesture of ['point', 'rest', 'wave'] as const) {
        for (let i = 0; i < 24; i++) {
          const turns = id === 'specs' ? 0 : i % 5;
          read([id, gesture, i, turns].join(' '), m.friend(id, { gesture, mouth: i % 4, face: i % 6, frame: i }, turns));
        }
      }
      const gl = r.app.renderer.gl;
      if (gl.isContextLost() || gl.getError()) faults.push('WebGL error');
      return { faults, count };
    }, only.includes('all'));
    if (!stats) return console.log('Skipped model crops on WebGL 1');
    console.log(`checked ${stats.count} projected models, ${stats.faults.length} faults`);
    if (stats.faults.length) errors.push('models: ' + stats.faults.slice(0, 18).join(', '));
  } finally { await page.close(); }
}

/** Reduced-resolution touch drawings must still fill the camera aperture. */
async function filmOnPhone(): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => errors.push('phone film: ' + e.message));
  await page.goto(URL_);
  await page.locator('.title .btn.main').first().tap();
  await page.waitForFunction(() => (window as any).silk.view()?.scene);
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  const reel = SCENES.intro!.cards;
  for (const [name, width, height] of [['wide', 844, 390], ['tall', 390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (const [art, elapsed] of [['duet', 76], ['letter', 150], ['oath', 96], ['lamp', 96], ['title', 68]] as const) {
      const index = reel.findIndex((c) => c.art === art);
      const t = reel.slice(0, index).reduce<number>((ticks, c) => ticks + cardTicks(c), elapsed);
      await cheat(page, `w.scene = { id:'intro', t:${t}, votes:[] };`);
      await page.waitForTimeout(300);
      const defect = await page.evaluate(art => {
        const { renderer } = (window as any).silk;
        const { width, height } = renderer.app.screen;
        const stage = renderer.miniatures;
        if (!renderer.set.visible) return 'game hidden';
        const rect = document.querySelector('#hud .words:not([hidden])')?.getBoundingClientRect();
        if (rect && (rect.bottom > innerHeight || rect.left < 0 || rect.right > innerWidth)) return 'caption off screen';
        if (stage && stage.layer.visible !== (art !== 'title')) return 'wrong camera at the lamp handoff';
        if (stage?.layer.visible) {
          const { camera, root, pixi } = stage.lens;
          if (!(camera.fov > 0 && camera.fov < 180) || !root.children.some((set: any) => set.visible)) return 'set or camera missing';
          const bounds = stage.sprite.getBounds();
          if (bounds.width < width * .9 || stage.plate.width < 200) return 'projection too small';
          if (Math.abs(bounds.width / bounds.height - camera.aspect) > .01 || bounds.left < -1 || bounds.right > width + 1) {
            return 'distorted or cropped frame after rotation';
          }
          if (pixi.gl.getError() !== pixi.gl.NO_ERROR) return 'GPU error in scene';
          if (art === 'duet' || art === 'letter') {
            const lead = stage.prologue;
            if (!lead?.machine.root.visible || !(art === 'duet' ? lead.woman : lead.letter).root.visible) return 'missing cast at the workshop';
          } else if (art === 'oath' && !stage.audience?.root.visible) return 'missing court';
          else if (art === 'lamp' && !stage.lamp?.root.visible) return 'missing lamp';
          return;
        }
        if (!renderer.world.visible || !renderer.ground.container.visible) return 'game room hidden';
        const match = [...renderer.actors.keys()].filter((key: string) => key.startsWith('scene:'));
        if (!match.length || !(renderer.cam.zoom > 0)) return 'missing live cast or camera';
        if (!match.some((k: string) => {
          const actor = renderer.actors.get(k).sprite;
          const point = actor.getBounds();
          return actor.visible && point.right > 0 && point.left < width && point.top < height && point.bottom > 0;
        })) return 'all the actors are out of frame';
      }, art);
      if (defect) errors.push(`phone film ${name} ${art}: ${defect}`);
      await shot(page, `phone-${name}-film-${art}`);
    }
  }
  await page.close();
}

/** Listen at the Web Audio boundary. Late joins must seek the score, and
 * a solo pause must hold both playheads, even across the next camera cut. */
async function filmSound(a: Page): Promise<void> {
  const monitor = await a.evaluateHandle(() => {
    const original = AudioBufferSourceNode.prototype.start;
    const takes: { node: AudioBufferSourceNode; offset: number; tick: number }[] = [];
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof original>) {
      const scene = (window as any).silk.view()?.scene;
      if (scene?.id === 'audience' && !this.loop && args.length === 2) {
        takes.push({ node: this, offset: args[1]!, tick: scene.t });
      }
      return original.apply(this, args);
    };
    return {
      read() {
        const music = takes.filter(t => t.node.buffer?.numberOfChannels === 2);
        const voice = takes.find(t => t.node.buffer?.numberOfChannels === 1);
        const cue = music[0];
        return {
          tick: (window as any).silk.view().scene?.t, count: music.length,
          band: cue?.node.playbackRate.value, voice: voice?.node.playbackRate.value,
          error: cue ? Math.abs(cue.offset * 60 - cue.tick) : Infinity,
        };
      },
      close() { AudioBufferSourceNode.prototype.start = original; },
    };
  });
  try {
    const cut = cardTicks(SCENES.audience!.cards[0]!);
    await cheat(a, `w.scene = { id: 'audience', t: ${cut - 80}, votes: [] };`);
    await a.waitForFunction(() => {
      const state = (window as any).silk.audio();
      return state.track === 'fencing' && state.speaking;
    });
    await a.keyboard.press('Escape', { delay: 55 });
    await a.getByText('Paused', { exact: true }).waitFor();
    await a.waitForFunction(m => m.read().band === 0, monitor);
    const held = await monitor.evaluate(m => m.read());
    await a.waitForTimeout(550);
    const still = await monitor.evaluate(m => m.read());
    if (held.tick !== still.tick || still.voice !== 0 || still.band !== 0 || still.error > 1) {
      errors.push('film audio: pause or seek failed ' + JSON.stringify({ held, still }));
    }
    await a.keyboard.press('Escape', { delay: 60 });
    await a.waitForFunction(t => (window as any).silk.view().scene?.t > t, cut + 12);
    const next = await monitor.evaluate(m => m.read());
    if (next.count !== 1 || next.band !== 1 || next.voice !== 1) {
      errors.push('film audio: cue restarted or failed to resume ' + JSON.stringify(next));
    }
  } finally {
    await monitor.evaluate(m => m.close());
    await monitor.dispose();
    await cheat(a, 'w.scene = null;');
  }
}

/** Recover both cached combat poses and full frames after a GPU switch.
 * Then use a fresh WebGL 1 tab for the older isometric camera. */
async function cameras(): Promise<void> {
  const a = await open(story('drawer'));
  try {
    await begin(a);
    await filmSound(a);
    // Cut from the tea to the wide shot of Jack. The first exposure on a
    // new set must be the same as the one we see a frame later.
    const cuts = (['gold', 'green', 'green'] as const).map((id, i) => {
      const cards = SCENES[id]!.cards;
      const t = cards.slice(0, 2).reduce((sum, c) => sum + cardTicks(c), [43, 130, 131][i]!);
      return { id, t, votes: [] };
    });
    const levels = await a.evaluate(cuts => {
      const { renderer: r, view } = (window as any).silk;
      if (!r.miniatures) return [];
      const v = view();
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 27;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      return cuts.map(scene => {
        r.draw({ ...v, scene, now: scene.t }, [v.players[0].id], false, 1 / 60);
        ctx.drawImage(r.app.canvas, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let level = 0;
        for (let i = 0; i < data.length; i += 4) level += data[i]! + 2 * data[i + 1]! + data[i + 2]!;
        return level / data.length;
      });
    }, cuts);
    if (levels.length && (levels[1]! < 32 || Math.abs(levels[1]! - levels[2]!) > 4)) {
      errors.push('cameras: exposure jumped at a cut ' + levels.join(', '));
    }
    const restored = await a.evaluate(async () => {
      const { renderer } = (window as any).silk;
      const gl: WebGLRenderingContext = renderer.app.renderer.gl;
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!renderer.miniatures || !ext) return false;
      const surface = renderer.app.canvas as HTMLCanvasElement;
      return new Promise<boolean>((resolve, reject) => {
        const alarm = setTimeout(() => reject(Error('GPU context did not recover')), 8000);
        surface.addEventListener('webglcontextlost', e => {
          e.preventDefault();
          setTimeout(() => ext.restoreContext(), 125);
        }, { once: true });
        surface.addEventListener('webglcontextrestored', () => {
          clearTimeout(alarm);
          resolve(true);
        }, { once: true });
        ext.loseContext();
      });
    });
    if (restored) {
      await a.waitForFunction(() => (window as any).silk.renderer.miniatures.models.frames.size > 0);
      await shot(a, 'restored-field');
      await cheat(a, "w.scene = { id: 'intro', t: 110, votes: [] };");
      await a.waitForFunction(() => (window as any).silk.renderer.miniatures.layer.visible);
      await shot(a, 'restored-projector');
      if (await a.evaluate(() => (window as any).silk.renderer.app.renderer.gl.getError())) errors.push('cameras: WebGL error after restore');
    } else console.log('Skipped GPU loss simulation on this browser');
  } finally { await a.close(); }

  const legacy = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  legacy.on('pageerror', e => errors.push('WebGL 1: ' + e.message));
  legacy.on('console', m => {
    if (m.type() === 'error' || m.text().includes('destroyed while still bound')) errors.push('WebGL 1: ' + m.text());
  });
  try {
    await legacy.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: any[]) {
        return args[0] === 'webgl2' ? null : Reflect.apply(get, this, args);
      } as typeof get;
    });
    await legacy.goto(URL_);
    await begin(legacy);
    const cards = SCENES.intro!.cards;
    for (const art of ['duet', 'oath', 'title']) {
      const t = cards.slice(0, cards.findIndex(c => c.art === art)).reduce((sum, c) => sum + cardTicks(c), 50);
      await cheat(legacy, `w.scene = { id: 'intro', t: ${t}, votes: [] };`);
      await legacy.waitForFunction(t => (window as any).silk.view()?.scene?.t >= t, t);
      const active = await legacy.evaluate(() => {
        const { renderer: r } = (window as any).silk;
        return !r.miniatures && r.field.visible && r.cam.zoom > 0 && r.app.renderer.gl.getError() === 0
          && [...r.actors.keys()].some((key: string) => key.startsWith('scene:') && r.actors.get(key).sprite.visible);
      });
      if (!active) errors.push('cameras: missing WebGL 1 cast in ' + art);
      await shot(legacy, 'legacy-' + art);
    }
  } finally { await legacy.close(); }
}

/** Use the same renderer as the scene itself. No captions, skip affordance,
 * screenshot of a menu or separate illustration. Take every picture before
 * touching public/ as those writes can reload the development build. */
async function stills(): Promise<void> {
  const frames: Record<string, [string, number]> = {
    intro: ['intro3', 41], advice: ['wake1', 238], audience: ['halt', 202],
    red: ['red3', 126], blue: ['blue2', 126], gold: ['gold2', 96], green: ['green2', 136],
    silver: ['silver2', 89], door: ['door1', 133], ending: ['end4', 69], truth: ['true5', 102],
  };
  const a = await open();
  const prints = new Map<string, Buffer>();
  try {
    await a.setViewportSize({ width: 672, height: 378 });
    await begin(a);
    for (const { id } of FILMS) {
      const [line, elapsed] = frames[id]!;
      const cards = SCENES[id]!.cards;
      const i = cards.findIndex(c => c.lines.includes(line));
      const card = cards[i]!;
      const offset = lineStart(card, card.lines.indexOf(line)) + elapsed;
      if (offset >= cardTicks(card)) throw new Error('Missed frame for ' + id);
      const t = cards.slice(0, i).reduce((sum, c) => sum + cardTicks(c), offset);
      const data = await a.evaluate(scene => {
        const { renderer, view } = (window as any).silk;
        const v = view();
        renderer.draw({ ...v, scene, now: scene.t }, [v.players[0].id], false, 1 / 60);
        const canvas: HTMLCanvasElement = renderer.app.canvas;
        return canvas.toDataURL('image/webp', .88);
      }, { id, t, votes: [] });
      if (!data.startsWith('data:image/webp;base64,')) throw new Error('WebP export failed for ' + id);
      const print = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
      if (print.length < 4096) throw new Error('Empty frame for ' + id);
      prints.set(id, print);
    }
  } finally { await a.close(); }
  if (!errors.length) for (const [id, print] of prints) {
    writeFileSync(join(import.meta.dirname, '../public/art/film-' + id + '.webp'), print);
  }
}

async function scenes(only: string[]): Promise<void> {
  const all = Object.keys(SCENES).filter((id) => !only.length || only.includes(id));
  if (all.includes('intro')) await filmOnPhone();
  const plates = all.flatMap((id) => SCENES[id]!.cards.map((_, i) => [id, i] as const));
  // A few projectors at once: each plate is a shot of its own, so nothing is lost by it.
  await Promise.all([0, 1, 2, 3].map(async (n) => {
    const mine = plates.filter((_, k) => k % 4 === n);
    if (!mine.length) return;
    const a = await open();
    await a.locator('.title .btn.main').click();
    await a.waitForFunction(() => (window as any).silk.view()?.scene);
    for (const [id, i] of mine) {
      const t = SCENES[id]!.cards.slice(0, i).reduce((s, c) => s + cardTicks(c), 0) + 75;
      await a.evaluate(([id, t]) => void ((window as any).silk.session().debugWorld.scene = { id, t, votes: [] }), [id, t] as const);
      await a.waitForTimeout(450);
      const defect = await a.evaluate(art => {
        const { renderer, view } = (window as any).silk;
        const stage = renderer.miniatures;
        if (!view()?.scene) return 'scene ended early';
        if (!stage) return renderer.field.visible ? null : 'no fallback';
        if (stage.layer.visible !== (art !== 'title') || renderer.field.visible === stage.layer.visible) return 'wrong active camera';
        if (stage.layer.visible) {
          const { root, camera } = stage.lens;
          if (!root.children.some((r: any) => r.visible)) return 'empty set';
          if (!camera.projectionMatrix.elements.every(Number.isFinite)) return 'bad projection';
        }
        const gl = stage.lens.pixi.gl;
        return gl.isContextLost() || gl.getError() !== gl.NO_ERROR ? 'GPU error' : null;
      }, SCENES[id]!.cards[i]!.art);
      if (defect) errors.push(`scene ${id} ${i}: ${defect}`);
      await shot(a, `scene-${id}-${i}`);
    }
    await a.close();
  }));
}

/** The Patchwork: every island at the start and with everybody home, the map, and somebody being cut loose. */
async function world(only: string[]): Promise<void> {
  const quilt = ZONES.quilt!;
  const bosses = ['baron', 'mangle', 'kettle', 'jack', 'biglint'].map((b) => `boss:${b}`);
  for (const [name, flags] of [['early', []], ['late', [...bosses, ...ALLY_IDS.map((id) => `ally:${id}`), ...quilt.lamps.map((l) => `lamp:${l.id}`)]]] as [string, string[]][]) {
    if (only.length && !only.includes(name)) continue;
    const a = await open(story('qmiddle', flags));
    await begin(a);
    await a.waitForTimeout(1500);
    for (const i of quilt.isles!.filter((o) => flags.length || ['middle', 'baize', 'step'].includes(o.id))) {
      const l = quilt.lamps.find((o) => o.id === i.lamp)!;
      await cheat(a, `Object.assign(w.players[0], { x: ${l.x}, y: ${l.y} + 70, iframes: 900 });`);
      await a.waitForTimeout(2600);
      await shot(a, `world-${name}-${i.id}`);
    }
    await a.keyboard.press('Tab');
    await press(a, 'Friends');
    await a.waitForTimeout(500);
    await shot(a, `world-${name}-friends`);
    await a.close();
  }
  if (only.length && !only.includes('rescue')) return;
  const home = ZONES.pantry!;
  const c = home.captives.find((o) => o.id === 'cosy')!;
  const a = await open(story(home.lamps[0]!.id, ['boss:kettle', 'boss:marshal']));
  await begin(a);
  await cheat(a, `Object.assign(w.players[0], { x: ${c.x} + 60, y: ${c.y} + 40 });`);
  await a.waitForTimeout(2000);
  await shot(a, 'world-rescue-0');
  await a.keyboard.press('KeyE', { delay: 60 });
  await a.waitForFunction(() => (window as any).silk.view().flags.includes('ally:cosy'));
  await a.waitForTimeout(700);
  await shot(a, 'world-rescue-1');
  await a.close();
}

/** Each place in the trunk: arriving, its regulars, both keepers, and choosing a trimming. */
async function voyages(only: string[]): Promise<void> {
  for (const place of PLACE_IDS.filter((p) => !only.length || only.includes(p))) {
    const a = await open(story('box', ['boss:baron', 'thread:red']));
    await begin(a, true);
    const id = `${PLACES[place].letter}~shots`;
    const z = zoneById(id)!;
    await a.evaluate(async (id) => (await import('/src/sim/world.ts' as string)).embark((window as any).silk.session().debugWorld, id), id);
    await a.waitForTimeout(3500);
    await shot(a, `voyage-${place}-0`);
    const m = z.mobs[0]!;
    await cheat(a, `w.players.forEach((p, i) => Object.assign(p, { x: ${m.x} + i * 90 - 45, y: ${m.y} + 150, iframes: 600 }));`);
    await a.waitForTimeout(1500);
    await shot(a, `voyage-${place}-1`);
    for (const ring of [...z.arenas].reverse()) {
      await cheat(a, `w.players.forEach((p, i) => { p.x = ${ring.x} + i * 240 - 120; p.y = ${ring.y} + ${ring.r} * 0.4; p.mods.hp = p.hp = 3000; });`);
      for (let i = 0; i < 4; i++) {
        await a.waitForTimeout(i ? 1100 : 2600);
        if (i === 2) await cheat(a, `const e = w.enemies.find((o) => o.kind === '${ring.id}'); e.hp = e.maxHp * 0.2;`);
        await shot(a, `voyage-${place}-${ring.id}-${i}`);
      }
      console.log(ring.id, JSON.stringify(await state(a)), JSON.stringify(await a.evaluate(() => (window as any).silk.audio())));
      await cheat(a, `w.enemies.find((o) => o.kind === '${ring.id}').hp = 0;`);
      await a.waitForSelector('.panel');
      await a.waitForTimeout(200);
      await shot(a, `voyage-${place}-${ring.id}-trim`);
      for (let i = 0; i < 2; i++) {
        await a.locator('.panel .item').first().click();
        await a.waitForTimeout(300);
        if (!i) await a.waitForFunction(() => (window as any).silk.view().players.some((p: any) => p.offer.length === 0));
        await a.waitForTimeout(1900);
      }
      if (await a.evaluate(() => (window as any).silk.view().players.some((p: any) => p.offer.length || !p.trims.length))) errors.push(`${place}: somebody could not choose a trimming`);
    }
    await a.close();
  }
}

const HOME: Record<string, string> = Object.fromEntries(Object.values(ZONES).flatMap((z) => z.arenas.map((r) => [r.id, z.lamps[0]!.id])));
async function zones(only: string[]): Promise<void> {
  for (const z of Object.values(ZONES).filter((z) => !['box', 'quilt'].includes(z.id) && (!only.length || only.includes(z.id)))) {
    const a = await open(story(LAMPS.find((l) => l.zone === z.id)!.id, z.pack ? [`pack:${z.pack}`] : []));
    await begin(a, true);
    await a.waitForTimeout(1300);
    await shot(a, `zone-${z.id}`);
    const m = z.mobs[Math.floor(z.mobs.length / 2)];
    if (m) {
      await cheat(a, `w.players.forEach((p, i) => Object.assign(p, { x: ${m.x} + i * 90 - 45, y: ${m.y} + 190, iframes: 400 }));`);
      await a.waitForTimeout(1500);
      await shot(a, `zone-${z.id}-mobs`);
    }
    await a.close();
  }
}

/** The trick each place has, caught in the act. `until` is something true of the world when it is worth a picture. */
const TRICKS: Record<string, [name: string, x: number, y: number, until?: string][]> = {
  drawer: [['ribbon', 300, -1700, "p.state === 'zip' && Math.abs(p.y + 2600) < 300"], ['pins', 2900, 4100], ['buttons', -3900, 1500]],
  laundry: [['boat', -2130, 3900, 'p.x > -1500'], ['suds', 1000, 900], ['island', 3900, 2000]],
  pantry: [['honey', -5600, 2750], ['hob', 300, -1950, "w.hazards.some((h) => h.kind === 'fire' && h.delay <= 0)"], ['jam', 500, 700]],
  attic: [['town', -500, 2300], ['train', -1800, 100, 'p.y < -1300'], ['books', 5500, 2300]],
  machine: [['press', 60, 4150, "w.hazards.some((h) => h.trap === 'press' && h.delay > 0 && h.delay < 7)"], ['wheel', 500, -500], ['oil', -4700, -1300, "w.hazards.some((h) => h.trap === 'steam' && h.delay <= 0)"]],
  floor: [['dark', 1600, 3500], ['wick', 3100, -900], ['web', -3700, -500]],
  musicbox: [['petals', 0, -3650, "w.tick % 320 > 40 && w.tick % 320 < 90"], ['ring', 4100, 0], ['stars', 1700, 1500]],
  sill: [['lake', -2300, 1300], ['luge', 3000, -2650, 'p.x < 2700'], ['icicle', 2500, 500, "w.hazards.some((h) => h.trap === 'icicle' && h.delay > 0 && h.delay < 7)"]],
};
async function biomes(only: string[]): Promise<void> {
  for (const [id, spots] of Object.entries(TRICKS).filter(([z]) => !only.length || only.includes(z))) {
    const a = await open(story(ZONES[id]!.lamps[0]!.id, id === 'floor' ? ['wick:deep', 'wick:two'] : []));
    await begin(a);
    await cheat(a, 'w.enemies = w.enemies.filter((e) => e.hp > 0 && e.state !== "x"); w.players[0].mods.hp = w.players[0].hp = 3000;');
    for (const [name, x, y, until] of spots) {
      await cheat(a, `Object.assign(w.players[0], { x: ${x}, y: ${y}, state: 'free', t: 0, dx: 0, dy: -1 });`);
      await a.waitForTimeout(1100);
      if (name === 'ribbon') for (const k of ['KeyW', 'KeyD']) await a.keyboard.down(k);
      if (name === 'luge') await a.keyboard.down('KeyA');
      if (until) await a.waitForFunction(`(() => { const w = window.silk.session().debugWorld; const p = w.players[0]; return ${until}; })()`, undefined, { timeout: 30_000 }).catch(() => errors.push(`biomes: never saw ${id} ${name}`));
      await shot(a, `biome-${id}-${name}`);
      for (const k of ['KeyW', 'KeyA', 'KeyD']) await a.keyboard.up(k);
    }
    await a.close();
  }
}

async function bosses(only: string[]): Promise<void> {
  const ids = (Object.keys(BOSSES) as (keyof typeof BOSSES)[]).filter((id) => HOME[id] && !(STRAYS as string[]).includes(id) && (!only.length || only.includes(id)));
  for (const id of ids) {
    const arena = Object.values(ZONES).flatMap((z) => z.arenas).find((r) => r.id === id)!;
    const home = Object.values(ZONES).find((z) => z.arenas.includes(arena))!;
    const a = await open(story(HOME[id]!, [...(arena.needs ? [arena.needs] : []), ...(home.pack ? [`pack:${home.pack}`] : [])]));
    await begin(a, true);
    await cheat(a, `w.players.forEach((p, i) => { p.x = ${arena.x} + i * 260 - 130; p.y = ${arena.y} + ${arena.r} * 0.45; p.mods.hp = p.hp = 2000; });`);
    // Every other picture is taken with the boss driven into its last phase.
    const n = only.length ? 10 : 4;
    for (let i = 0; i < n; i++) {
      await a.waitForTimeout(i ? 950 : 1500);
      if (i === n / 2) await cheat(a, `const e = w.enemies.find((o) => o.kind === '${id}'); e.hp = e.maxHp * 0.3;`);
      await a.mouse.click(800, 250);
      await a.waitForTimeout(110);
      await shot(a, `boss-${id}-${i}`);
    }
    console.log(id, JSON.stringify(await state(a)), JSON.stringify(await a.evaluate(() => (window as any).silk.audio())));
    if (id === 'baron') {
      const gaps = await a.evaluate(() => new Promise<number[]>((done) => {
        const out: number[] = [];
        let last = performance.now();
        const tick = (now: number) => {
          out.push(now - last);
          last = now;
          if (out.length < 90) requestAnimationFrame(tick);
          else done(out.sort((x, y) => x - y));
        };
        requestAnimationFrame(tick);
      }));
      console.log(`frame ms: median ${gaps[45]!.toFixed(1)}, 95th ${gaps[85]!.toFixed(1)}, worst ${gaps[89]!.toFixed(1)}`);
    }
    await a.close();
  }
}

/** Each puzzle as you find it and as you leave it, and a curio in each place. */
async function secrets(only: string[]): Promise<void> {
  await Promise.all(Object.values(ZONES).filter((z) => (z.puzzles?.length || z.curios?.length) && (!only.length || only.includes(z.id))).map(async (z) => {
    const a = await open(story(z.lamps[0]!.id, [...(z.pack ? [`pack:${z.pack}`] : []), ...(z.curios ?? []).flatMap((c) => c.needs ?? [])]));
    await begin(a);
    const to = (x: number, y: number) => cheat(a, `w.enemies = w.enemies.filter((e) => e.kind in {}); Object.assign(w.players[0], { x: ${x}, y: ${y}, iframes: 9999 });`);
    for (const p of z.puzzles ?? []) {
      // Together if they are together; the first, if they are scattered about.
      const seen = p.parts.filter((o) => Math.hypot(o.x - p.parts[0]!.x, o.y - p.parts[0]!.y) < 700);
      const mid = (k: 'x' | 'y') => seen.reduce((s, o) => s + o[k], 0) / seen.length;
      await to(mid('x') + 40, mid('y') + 150);
      await a.waitForTimeout(1500);
      await shot(a, `secret-${p.id}`);
      await to(p.gate.x + 60, p.gate.y + 130);
      await a.waitForTimeout(700);
      await shot(a, `secret-${p.id}-shut`);
      // One hit, or step, away from done, then done with a real key.
      const last = p.parts[p.kind === 'echo' ? p.start!.at(-1)! : p.parts.length - 1]!;
      const state = p.kind === 'order' ? p.parts.map((_, i) => Number(i < p.parts.length - 1)) : p.kind === 'turn' ? p.faces!.map((f, i) => (i < p.parts.length - 1 ? 0 : f.length - 1))
        : p.kind === 'flip' ? p.parts.map((_, i) => Number(i < p.parts.length - 2)) : p.kind === 'step' ? p.parts.map(() => p.need!)
          : p.kind === 'path' ? p.parts.map((_, i) => Number(i < p.parts.length - 1)) : p.kind === 'echo' ? [2, p.start!.length, p.start!.length - 1, 900, 0] : p.kind === 'whack' ? [p.parts.length, 900, p.need! - 1] : [p.need!];
      const stand = ['step', 'lure', 'path'].includes(p.kind);
      // Up on the turned floor means approaching from positive x AND y.
      const approach = () => to(last.x + (stand ? 0 : 66), last.y + (stand ? 0 : 66));
      await approach();
      await cheat(a, `w.puzzles[0] = ${JSON.stringify(state)};`);
      if (p.kind === 'lure') await cheat(a, `w.flags.push('${puzzleFlag(p)}');`);
      // Let the camera catch up, or the click aims from where they were.
      await a.waitForTimeout(600);
      // A gust can push the player in front of the wrong pot while the camera pans.
      if (z.gusts) await approach();
      if (p.kind === 'step') await cheat(a, `w.puzzles[0] = ${JSON.stringify(state)};`);
      const aim = await a.evaluate(o => (window as any).silk.renderer.toScreen(o.x, o.y), last);
      await a.mouse.click(aim.x, aim.y);
      await a.waitForFunction((f) => (window as any).silk.view().flags.includes(f), puzzleFlag(p)).catch(() => errors.push(`secrets: ${p.id} did not open`));
      await a.waitForTimeout(500);
      await shot(a, `secret-${p.id}-done`);
    }
    for (const c of z.curios ?? []) {
      // A playbill is at floor level, but a player's origin is above their feet.
      const visit = () => z.stage ? to(...standAt(z.stage, c.x + 20, c.y)) : to(c.x + 20, c.y + 50);
      await visit();
      await a.waitForTimeout(500);
      await shot(a, `curio-${c.id}-there`);
      // Out on the sill the wind may have moved them on.
      await visit();
      await a.keyboard.press('KeyE', { delay: 60 });
      if (c.line) {
        // These only say something. There is no card to close.
        await a.waitForFunction((f) => (window as any).silk.view().flags.includes(f), `curio:${c.id}`).catch(() => errors.push(`secrets: nothing came of ${c.id}`));
        await a.waitForTimeout(400);
        await shot(a, `curio-${c.id}`);
        continue;
      }
      await a.waitForSelector('.curio').catch(() => errors.push(`secrets: ${c.id} has no card`));
      await a.waitForTimeout(200);
      await shot(a, `curio-${c.id}`);
      await a.keyboard.press('Escape');
      await a.waitForTimeout(150);
    }
    await a.close();
  }));
}
/** Bosses nobody has to fight, the practice dummy's patience, and the map with some of them on it. */
async function strays(only: string[]): Promise<void> {
  const cracks = [...Object.values(ZONES).flatMap((z) => [...z.switches.map((s) => s.sets), ...(z.puzzles ?? []).map(puzzleFlag)]), 'egg:dummy', 'out'];
  await Promise.all((STRAYS as string[]).filter((k) => !only.length || only.includes(k)).map(async (id) => {
    const z = Object.values(ZONES).find((o) => o.arenas.some((r) => r.id === id))!;
    const ring = z.arenas.find((r) => r.id === id)!;
    const a = await open(story(z.lamps[0]!.id, cracks));
    await begin(a);
    await cheat(a, `const p = w.players[0]; p.x = ${ring.x} - 60; p.y = ${ring.y} + ${ring.r} * 0.55; p.mods.hp = p.hp = 3000;`);
    await a.waitForFunction(() => (window as any).silk.view().fight === 'active');
    for (let i = 0; i < 4; i++) {
      await a.waitForTimeout(i ? 1300 : 2400);
      if (i === 2) await cheat(a, `const e = w.enemies.find((o) => o.kind === '${id}'); e.hp = e.maxHp * 0.3;`);
      await shot(a, `stray-${id}-${i}`);
    }
    console.log(id, JSON.stringify(await state(a)), JSON.stringify(await a.evaluate(() => (window as any).silk.audio())));
    await cheat(a, `w.enemies.find((o) => o.kind === '${id}').hp = 0;`);
    await a.waitForFunction((id) => (window as any).silk.view().flags.includes(`boss:${id}`), id);
    await a.waitForTimeout(900);
    await shot(a, `stray-${id}-won`);
    await a.close();
  }));
  if (only.length && !only.includes('dummy')) return;
  // Hit the dummy until it has had enough.
  const dummy = ZONES.box!.mobs.find((m) => m.kind === 'dummy')!;
  const a = await open(story('box'));
  await begin(a);
  await cheat(a, `Object.assign(w.players[0], { x: ${dummy.x} - 70, y: ${dummy.y} }); w.enemies.find((e) => e.kind === 'dummy').mem.fed = ${PATIENCE[1] - 2};`);
  for (let i = 0; i < 30 && !(await a.evaluate(() => (window as any).silk.view().flags.includes('egg:dummy'))); i++) {
    const at = await a.evaluate(() => { const v = (window as any).silk.view(); const [p, d] = [v.players[0], v.enemies.find((e: any) => e.kind === 'dummy')]; return [d.x - p.x, d.y - p.y]; });
    await a.mouse.move(800 + (at[0]! - at[1]!) * 2, 450 + at[0]! + at[1]!);
    await a.mouse.down();
    await a.waitForTimeout(90);
    await a.mouse.up();
    await a.waitForTimeout(260);
  }
  await a.waitForFunction(() => (window as any).silk.view().flags.includes('egg:dummy'));
  await a.waitForTimeout(500);
  await shot(a, 'secret-dummy');
  await a.close();
  const c = await open(story('qmiddle', ['out', 'curio:sock', ...['cuckoo', 'oddsock', 'goose', 'enough', 'eight'].map((k) => `boss:${k}`)]));
  await begin(c);
  const pair = ZONES.quilt!.npcs.find((n) => n.id === 'pair')!;
  await cheat(c, `Object.assign(w.players[0], { x: ${pair.x}, y: ${pair.y} + 90 });`);
  await c.waitForTimeout(1500);
  await shot(c, 'secret-pair');
  await c.keyboard.press('Tab');
  await press(c, 'Friends');
  await c.waitForTimeout(600);
  await shot(c, 'secret-map');
  await c.close();
}

const hold = async (p: Page, key: string, ms: number) => {
  await p.keyboard.down(key);
  await p.waitForTimeout(ms);
  await p.keyboard.up(key);
};
/** Steer with the key of whichever way is furthest off on screen, where the floor lies turned an eighth. */
async function walk(p: Page, x: number, y: number): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const q = (await state(p)).players[0];
    const [dx, dy] = [(x - q.x - y + q.y) * Math.SQRT1_2, (x - q.x + y - q.y) * Math.SQRT1_2];
    if (Math.hypot(dx, dy) < 30) return;
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    await hold(p, Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 's' : 'w') : dx > 0 ? 'd' : 'a', Math.max(40, far * 2.6));
  }
}
/** Go through the door we are standing at. A slow machine can miss a short press, so ask again. */
async function enter(p: Page, zone: string): Promise<void> {
  for (let i = 0; i < 8 && (await state(p)).zone !== zone; i++) {
    await hold(p, 'e', 90);
    await p.waitForTimeout(700);
  }
  const now = await state(p);
  if (now.zone !== zone) throw new Error(`could not walk to ${zone}, stuck at ${JSON.stringify(now)}`);
}
/** Use the font's own line midpoint as a reference, including the key's
 * raised foot. This also catches drift when the controls change mid-film. */
async function checkCaps(page: Page, container: string, count: number) {
  const offsets = await page.locator(container + ' .glyph').evaluateAll(keys => keys.map(key => {
    const ref = document.createElement('span');
    ref.style.cssText = 'display:inline-block; vertical-align:middle; width:0; height:0';
    key.before(ref);
    const b = key.getBoundingClientRect();
    const center = b.y + (b.height + Number.parseFloat(getComputedStyle(key).marginBottom)) / 2;
    const diff = center - ref.getBoundingClientRect().y;
    ref.remove();
    return diff;
  }));
  if (offsets.length !== count || offsets.some(dy => Math.abs(dy) > 1))
    errors.push(`${container} expected ${count} centred keycaps, measured ${JSON.stringify(offsets)}`);
}

/** A first game, played with real keys and no cheating until the boss. */
async function journey(): Promise<void> {
  const a = await open();
  await a.locator('.title .btn.main').click();
  await a.waitForFunction(() => (window as any).silk.view()?.scene?.t > 45);
  await checkCaps(a, '#hud .skip', 1);
  await a.keyboard.press('Space', { delay: 60 });
  await a.waitForFunction(() => !(window as any).silk.view().scene);
  await a.locator('.words.friend .locket').waitFor();
  await a.waitForTimeout(1200);
  await shot(a, 'journey-0-arrive');
  await checkCaps(a, '#hud .prompt', 5);
  await a.locator('.words.friend').filter({ hasText: 'gold stitches' }).waitFor();
  if (await a.locator('.prompt:visible').filter({ hasText: 'rest at the lamp' }).count()) {
    errors.push('journey: the lamp asked us to rest while Auntie was giving directions');
  }
  await shot(a, 'journey-0-directions');
  // The lamp we woke beside, then north into the lint.
  await hold(a, 'e', 60);
  await a.waitForSelector('.panel');
  const caption = a.locator('.veil > .words.friend').filter({ hasText: 'gold stitches' });
  await caption.waitFor();
  const shelf = await caption.boundingBox();
  const card = await a.locator('.panel').boundingBox();
  if (!shelf || !card || shelf.y < card.y + card.height || shelf.y + shelf.height > a.viewportSize()!.height)
    errors.push('journey: the lamp obscured the directions');
  await shot(a, 'journey-0-lamp');
  await a.keyboard.press('Escape');
  await a.waitForTimeout(150);
  if (!await a.locator('#hud .words.friend').isVisible()) errors.push('journey: closing the lamp lost the directions');
  // Up the screen, out into the open. Holding the roll key runs.
  const up = async () => (({ x, y }) => -(x + y) * Math.SQRT1_2)((await state(a)).players[0]);
  const from = await up();
  await a.keyboard.down('Space');
  await hold(a, 'w', 3000);
  await a.keyboard.up('Space');
  const ran = (await up()) - from;
  if (ran < 700) errors.push(`journey: ran only ${Math.round(ran)} in 3 seconds`);
  await a.mouse.move(800, 200);
  for (let i = 0; i < 4; i++) {
    await a.mouse.click(800, 200);
    await a.waitForTimeout(260);
  }
  await shot(a, 'journey-1-fight');
  // Out to the quilt, across it to the sewing box, and hear Auntie Specs out.
  const at = (o: { x: number; y: number }, dx = 0, dy = 60) => cheat(a, `Object.assign(w.players[0], { x: ${o.x + dx}, y: ${o.y + dy}, state: 'free', iframes: 9999 });`);
  const den = ZONES.drawer!.arenas.find((r) => r.id === 'biglint')!;
  // Behind a wall with a thread loose. Hit it, with a real click.
  const wall = ZONES.drawer!.switches.find((s) => s.sets === den.needs)!;
  const far = Math.hypot(den.x - wall.x, den.y - wall.y);
  await at(wall, (-70 * (den.x - wall.x)) / far, (-70 * (den.y - wall.y)) / far);
  await a.waitForTimeout(700);
  const [wx, wy] = [den.x - wall.x, den.y - wall.y];
  for (let i = 0; i < 8 && !(await a.evaluate((f) => (window as any).silk.view().flags.includes(f), wall.sets)); i++) {
    await a.mouse.click(800 + ((wx - wy) / far) * 200, 450 + ((wx + wy) / far) * 100);
    await a.waitForTimeout(300);
  }
  await at(den, 0, 300);
  await a.waitForFunction(() => (window as any).silk.view().fight === 'active');
  await cheat(a, `w.enemies.find((e) => e.kind === 'biglint').hp = 0;`);
  await a.waitForFunction(() => (window as any).silk.view().flags.includes('out'));
  await at(ZONES.drawer!.exits.find((e) => e.to === 'quilt')!);
  await enter(a, 'quilt');
  await a.waitForTimeout(1000);
  await shot(a, 'journey-1-patchwork');
  await at(ZONES.quilt!.exits.find((e) => e.to === 'box')!);
  await enter(a, 'box');
  await walk(a, -170, -5);
  await hold(a, 'e', 60);
  await a.waitForSelector('.talk');
  await a.waitForTimeout(500);
  await shot(a, 'journey-2-specs');
  for (let i = 0; i < 3; i++) await a.keyboard.press('e');
  await a.waitForSelector('.talk', { state: 'detached' });
  // And back for the Baron.
  await at(ZONES.box!.exits.find((e) => e.to === 'quilt')!);
  await enter(a, 'quilt');
  await at(ZONES.quilt!.exits.find((e) => e.to === 'drawer')!);
  await enter(a, 'drawer');
  await at(ZONES.drawer!.arenas.find((r) => r.id === 'baron')!, 0, 400);
  await a.waitForFunction(() => (window as any).silk.view().scene?.id === 'audience' && (window as any).silk.view().scene.t > 75);
  await shot(a, 'journey-2-warning');
  await a.keyboard.press('Space', { delay: 60 });
  await a.waitForFunction(() => (window as any).silk.view().fight === 'active');
  await a.waitForTimeout(2600);
  await cheat(a, `w.enemies.find((e) => e.kind === 'baron').hp = 0;`);
  await a.waitForTimeout(700);
  await shot(a, 'journey-3-victory');
  await a.waitForFunction(() => (window as any).silk.view().scene?.id === 'red');
  await a.waitForTimeout(900);
  await shot(a, 'journey-4-red');
  await a.keyboard.press('Space', { delay: 60 });
  await a.waitForFunction(() => !(window as any).silk.view().scene);
  await a.waitForTimeout(1200);
  await shot(a, 'journey-5-colour');
  // Penny is still sewn up at the side of the ring.
  const penny = ZONES.drawer!.captives.find((c) => c.id === 'penny')!;
  await cheat(a, `Object.assign(w.players[0], { x: ${penny.x} + 90, y: ${penny.y} });`);
  await a.waitForTimeout(400);
  await shot(a, 'journey-6-captive');
  await hold(a, 'e', 90);
  await a.waitForFunction(() => (window as any).silk.view().flags.includes('ally:penny'));
  await a.waitForTimeout(250);
  await shot(a, 'journey-7-free');
  // Coming back later finds everything where it was.
  await a.waitForTimeout(200);
  await a.reload();
  await a.waitForSelector('.title');
  const kept = await a.evaluate(() => JSON.parse(localStorage.getItem('silk:story') ?? '{}').flags ?? []);
  if (!['boss:baron', 'ally:penny'].every((f) => kept.includes(f))) errors.push('journey: progress was not saved');
  if (!(await a.locator('.tag').textContent())?.includes('level')) errors.push('journey: the title does not say where you were');
  await a.close();
}

/**
 * Runs the whole trail to each boss with nobody in the way, timing every frame: the floor is painted
 * as you go, and that must never show. SILK_SLOW=4 pretends to be a phone.
 */
async function road(only: string[]): Promise<void> {
  const slow = Number(process.env.SILK_SLOW ?? 1);
  for (const z of Object.values(ZONES).filter((z) => z.trails?.length && (!only.length || only.includes(z.id)))) {
    const a = await open(story(z.lamps[0]!.id, z.pack ? [`pack:${z.pack}`] : []));
    await begin(a);
    if (slow > 1) await (await a.context().newCDPSession(a)).send('Emulation.setCPUThrottlingRate', { rate: slow });
    await cheat(a, 'w.enemies = [];');
    await a.waitForTimeout(500);
    const path = z.trails!.flat();
    const gaps = await a.evaluate((path) => new Promise<number[]>((done) => {
      const w = (window as any).silk.session().debugWorld;
      const [out, start] = [[] as number[], performance.now()];
      let [last, i] = [start, 1];
      let [x, y] = path[0]!;
      const tick = () => {
        // Not the time the browser hands over: that is when the frame was due, not when it came.
        const now = performance.now();
        out.push(now - last);
        let step = ((now - last) / 1000) * 460;
        last = now;
        while (step > 0 && i < path.length) {
          const [tx, ty] = path[i]!;
          const d = Math.hypot(tx - x, ty - y);
          const k = Math.min(1, step / Math.max(d, 1));
          [x, y] = [x + (tx - x) * k, y + (ty - y) * k];
          step -= d;
          if (k === 1) i++;
        }
        Object.assign(w.players[0], { x, y, iframes: 99 });
        if (i < path.length && now - start < 9000) requestAnimationFrame(tick);
        else done(out);
      };
      requestAnimationFrame(tick);
    }), path);
    const late = gaps.flatMap((g, i) => (g > 30 ? [`${i}:${Math.round(g)}`] : []));
    gaps.sort((p, q) => p - q);
    const q = (k: number) => gaps[Math.floor((gaps.length - 1) * k)]!.toFixed(1);
    console.log(`${z.id.padEnd(9)} frame ms: median ${q(0.5)}, 95th ${q(0.95)}, worst ${q(1)}, over 30 (frame:ms): ${late.join(' ') || 'none'}`);
    await shot(a, `road-${z.id}`);
    await a.close();
  }
}

/** The states that are hard to walk into on purpose. */
async function moments(): Promise<void> {
  const a = await open(story('drawer'));
  await begin(a, true);
  const at = Object.fromEntries(Object.values(ZONES).flatMap((z) => z.arenas.map((r) => [r.id, r])));
  await cheat(a, `const [p, q] = w.players; Object.assign(p, { state: 'pinned', t: 0, struggle: 3 }); Object.assign(q, { x: p.x + 70, y: p.y });`);
  await a.waitForTimeout(120);
  await shot(a, 'moment-pinned');
  await cheat(a, `const [p, q] = w.players; Object.assign(p, { state: 'down', t: 0, bleed: 900, revive: 40, hp: 0 }); Object.assign(q, { x: p.x + 70, y: p.y });`);
  await hold(a, 'Numpad5', 350);
  await shot(a, 'moment-down');
  await cheat(a, `for (const p of w.players) Object.assign(p, { state: 'free', hp: 100, x: ${at.baron!.x} + (p.slot ? 200 : -200), y: ${at.baron!.y} + 330 });`);
  await a.waitForTimeout(400);
  await a.keyboard.down('Shift');
  await a.keyboard.down('NumpadDecimal');
  await a.waitForTimeout(350);
  await shot(a, 'moment-thread');
  await a.keyboard.up('Shift');
  await a.keyboard.up('NumpadDecimal');
  const rite = (kind: string, pts: string, who: string) => cheat(a, `w.rites = [{ id: 9999, kind: '${kind}', pts: ${pts}, r: ${kind === 'tether' ? 620 : kind === 'soak' ? 170 : 80}, who: ${who}, t: 60, life: 400, damage: 1 }];`);
  await rite('tether', '[]', 'w.players.map((p) => p.id)');
  await a.waitForTimeout(200);
  await shot(a, 'moment-tether');
  await rite('soak', `[{ x: ${at.baron!.x}, y: ${at.baron!.y + 300} }]`, '[w.players[0].id]');
  await a.waitForTimeout(200);
  await shot(a, 'moment-soak');
  await cheat(a, `w.rites = []; const [x, y] = [${at.baron!.x}, ${at.baron!.y}];
    const h = (kind, dx, dy, r, delay, life, dx2 = dx, dy2 = dy) => ({ id: w.nextId++, kind, x: x + dx, y: y + dy, x2: x + dx2, y2: y + dy2, r, delay, warn: 90, life, damage: 0, struck: [] });
    w.hazards = [h('fire', -420, 100, 80, 0, 600), h('puddle', -250, 330, 90, 0, 600), h('mend', 0, 400, 130, 0, 600), h('ember', 230, 380, 60, 0, 600), h('seam', -500, -200, 30, 60, 60, 500, -120), h('blast', 420, 150, 110, 50, 20), h('steam', 330, 300, 80, 0, 600)];
    w.players.forEach((p) => p.iframes = 900);`);
  await a.waitForTimeout(150);
  await shot(a, 'moment-hazards');
  await cheat(a, `w.players.forEach((p) => { p.hp = 0; p.state = 'dead'; p.buttons = 50; });`);
  await a.waitForTimeout(1300);
  await shot(a, 'moment-wipe');
  await a.waitForFunction(() => (window as any).silk.view().fight === 'none' && !(window as any).silk.view().wipe);
  const lamp = ZONES.drawer!.lamps[0]!;
  await cheat(a, `w.graves.forEach((g, i) => { g.x = ${lamp.x - 80} + i * 160; g.y = ${lamp.y - 160}; });`);
  await a.waitForTimeout(1500);
  await shot(a, 'moment-grave');
  await a.close();
}

// Change fake hardware between actual polls. On a busy machine, a wall-clock
// delay can miss the poll altogether or hold a direction until it repeats.
function padTaps(page: Page) {
  return (pad: number, key: number, axis = false) => page.evaluate(async ({ pad, key, axis }) => {
    const controller = (window as any).pads[pad];
    const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
    const press = (pressed: boolean) => {
      const value = Number(pressed);
      if (axis) controller.axes[key] = value;
      else Object.assign(controller.buttons[key], { pressed, touched: pressed, value });
    };
    await frame();
    press(true);
    const frames = !axis && key >= 12 && key <= 15 ? 1 : 4;
    for (let i = 0; i < frames; i++) await frame();
    press(false);
    await frame();
    await frame();
  }, { pad, key, axis });
}

/** Two pretend gamepads, from the title to a panel and back. Real ones still deserve a try. */
async function pads(): Promise<void> {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  await page.addInitScript(([s, t]) => {
    localStorage.setItem('silk:story', s!);
    localStorage.setItem('silk:tips', t!);
    const pad = (index: number) => ({ index, id: 'Xbox 360 Controller', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });
    const all = [pad(0), pad(1), null, null];
    navigator.getGamepads = () => all as any;
    (window as any).pads = all;
  }, [JSON.stringify(story('box')), TIPS]);
  await page.goto(URL_);
  await page.waitForSelector('.title');
  await page.waitForTimeout(500);
  const tap = padTaps(page);
  const expect = async (what: string, ok: Promise<boolean>) => void ((await ok) || errors.push(`pads: ${what}`));
  // Up to the heroes, pick one, back down to Continue.
  await tap(0, 12);
  await tap(0, 12);
  await expect('d-pad reaches the menu', page.evaluate(() => document.activeElement!.closest('.title') !== null));
  await page.evaluate(() => document.querySelector<HTMLElement>('.title .btn.main')!.focus());
  await tap(0, 0);
  await page.waitForFunction(() => (window as any).silk.view());
  await page.waitForTimeout(300);
  await expect('the first press of A starts the game without rolling', page.evaluate(() => (window as any).silk.view().players[0].state === 'free'));
  /** How far right of the middle the first player is on screen, in floor units. */
  const across = () => page.evaluate(() => (({ x, y }) => (x - y) * Math.SQRT1_2)((window as any).silk.view().players[0]));
  const before = await across();
  await page.evaluate(() => void ((window as any).pads[0].axes[0] = 1));
  await page.waitForTimeout(500);
  await page.evaluate(() => void ((window as any).pads[0].axes[0] = 0));
  await expect('the stick walks to the right', across().then((x) => x - before > 25));
  await tap(1, 0);
  await page.waitForSelector('.veil .hero');
  await tap(0, 15);
  await expect('only the newcomer chooses', page.evaluate(() => document.activeElement === document.querySelector('.veil .hero')));
  await tap(1, 15);
  await tap(1, 15);
  await shot(page, 'pads-join');
  await tap(1, 0);
  await page.waitForFunction(() => (window as any).silk.view().players.length === 2);
  await expect('the second pad picked the third hero', page.evaluate(() => (window as any).silk.view().players[1].hero === 'zip'));
  await tap(1, 8);
  await page.waitForSelector('.panel');
  await tap(1, 1);
  await expect('B closes the kit', page.evaluate(() => !document.querySelector('.panel')!.checkVisibility()));
  await tap(0, 9);
  await page.getByText('Paused').waitFor();
  await expect('Map is the first pause action', page.evaluate(() => document.activeElement?.textContent === 'Map'));
  await tap(0, 0);
  await page.waitForSelector('.map-spread');
  await tap(0, 13);
  await tap(0, 0);
  await expect('the pad can pin Auntie Specs', page.evaluate(() => document.querySelector('[data-route="npc:specs"]')?.getAttribute('aria-pressed') === 'true'));
  await tap(0, 1);
  await tap(0, 9);
  await page.getByText('Paused').waitFor();
  await tap(0, 13);
  await tap(0, 13);
  await tap(0, 13);
  await expect('down through Map, Scrapbook and Settings to Controls', page.evaluate(() => document.activeElement?.textContent === 'Controls'));
  await tap(0, 0);
  await page.getByRole('heading', { name: 'Controls' }).waitFor();
  await tap(0, 1);
  await tap(0, 9);
  await expect('Start closes the pause menu', page.evaluate(() => !document.querySelector('.veil:not([hidden])')));
  await page.close();
}

/** Everything about hands: changing keys, whose pictures are shown, sitting down together, locking on, and maps. */
async function controls(): Promise<void> {
  const expect = async (what: string, ok: Promise<boolean> | boolean) => void ((await ok) || errors.push(`controls: ${what}`));
  const p = await open(story('drawer', ['lamp:sill', 'boss:baron']));
  await press(p, 'Controls');
  await p.waitForTimeout(200);
  await shot(p, 'controls-keys');
  // Move Roll to G, by hand.
  await p.locator('[data-at="dodge:0"]').click();
  await shot(p, 'controls-asking');
  await p.keyboard.press('g');
  await expect('G is on the button', p.locator('[data-at="dodge:0"] .glyph').textContent().then((t) => t === 'G'));
  await p.getByRole('button', { name: 'Done' }).click();
  await p.locator('.title .btn.main').click();
  await p.waitForFunction(() => (window as any).silk.view());
  await p.waitForTimeout(500);
  await p.keyboard.press('g', { delay: 50 });
  await p.waitForFunction(() => (window as any).silk.view().players[0].state === 'dodge', undefined, { timeout: 1500 }).catch(() => errors.push('controls: the new key does not roll'));
  await p.waitForTimeout(700);
  await p.keyboard.press('Space', { delay: 50 });
  await expect('the old key has let go', p.evaluate(() => (window as any).silk.view().players[0].state !== 'dodge'));
  // Three regulars in a row: lock on, swap, and swing at whoever it is without touching the mouse.
  await cheat(p, `const me = w.players[0]; const all = w.enemies.filter((e) => e.state === 'sleep' || e.state === 'roam').slice(0, 3); w.enemies = all;
    [[-220, -40], [40, -240], [250, 40]].forEach(([dx, dy], i) => Object.assign(all[i], { x: me.x + dx, y: me.y + dy, homeX: me.x + dx, homeY: me.y + dy, hp: 900, maxHp: 900 })); me.mods.hp = me.hp = 5000;`);
  await p.waitForTimeout(300);
  await p.keyboard.press('KeyT');
  await p.waitForTimeout(500);
  await expect('T locks on', p.evaluate(() => !!(window as any).silk.eyes?.().length));
  await shot(p, 'controls-lock');
  await p.keyboard.press('KeyX');
  await p.waitForTimeout(400);
  await shot(p, 'controls-lock-next');
  await p.keyboard.press('KeyM');
  await p.waitForTimeout(500);
  await shot(p, 'controls-map');
  await p.keyboard.press('Escape');
  await p.close();

  // The same page with somebody's controller in the machine, for each maker, and one nobody has heard of.
  const makes: [string, string, string][] = [
    ['xbox', 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard'], ['playstation', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'standard'],
    ['nintendo', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'standard'], ['strange', 'USB Gamepad (Vendor: 0079 Product: 0011)', ''],
  ];
  await Promise.all(makes.map(async ([name, id, mapping], n) => {
    const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
    page.setDefaultTimeout(15_000);
    page.on('pageerror', (e) => errors.push(`${name}: ${e.stack ?? e.message}`));
    await page.addInitScript(([id, mapping, s]) => {
      localStorage.setItem('silk:story', s!);
      const pad = (index: number) => ({ id, index, connected: true, mapping, timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });
      const all = [pad(0), pad(1), null, null];
      navigator.getGamepads = () => all as any;
      (window as any).pads = all;
    }, [id, mapping, JSON.stringify(story('drawer', ['lamp:sill']))]);
    await page.goto(URL_);
    await page.waitForSelector('.title');
    const tap = padTaps(page);
    await press(page, 'Controls');
    await page.waitForTimeout(300);
    await shot(page, `controls-pad-${name}`);
    if (name === 'strange') {
      await page.getByRole('button', { name: 'Set it up' }).first().click();
      await page.waitForTimeout(400);
      await shot(page, 'controls-teach');
      // Its buttons are numbered backwards, as somebody's always are.
      for (let b = 0; b < 16; b++) await tap(0, 15 - b);
      for (let axis = 0; axis < 4; axis++) await tap(0, axis, true);
      await expect('it has been learnt', page.getByRole('button', { name: 'Forget' }).first().isVisible());
      await page.close();
      return;
    }
    // Put Parry on the d-pad.
    await page.locator('[data-at="parry:0"]').click();
    await page.waitForTimeout(120);
    await tap(0, 12);
    await expect(`${name}: Parry is on the d-pad`, page.locator('[data-at="parry:0"] .dpad').count().then((c) => c === 1));
    await page.getByRole('button', { name: 'Done' }).click();
    if (n) return void (await page.close());
    // Everybody sits down: two on pads, two on the keyboard.
    await press(page, 'Play together');
    await page.waitForTimeout(150);
    await shot(page, 'lobby-empty');
    await tap(0, 0);
    await tap(1, 0);
    await page.keyboard.press('Enter');
    await page.keyboard.press('NumpadEnter');
    await tap(1, 15);
    await tap(1, 0);
    await page.waitForTimeout(150);
    await shot(page, 'lobby');
    await expect('all four devices have taken a seat', page.locator('.seats .who').count().then(n => n === 4));
    await tap(0, 0);
    await page.keyboard.press('Enter');
    await page.keyboard.press('NumpadEnter');
    await page.waitForTimeout(150);
    await shot(page, 'lobby-ready');
    await expect('all four players are ready', page.getByRole('button', { name: 'Start with 4' }).isVisible());
    await tap(0, 0);
    await page.waitForFunction(() => (window as any).silk.view()?.players.length === 4);
    await page.waitForTimeout(1500);
    await shot(page, 'lobby-play');
    await page.close();
  }));

  // Start together with a fresh save. The owner of the mouse can only vote
  // once and the next prompt should show the other keyboard layout.
  const intro = await open();
  await press(intro, 'Play together');
  for (const key of ['Enter', 'NumpadEnter', 'Enter', 'NumpadEnter']) await intro.keyboard.press(key);
  await press(intro, 'Start with 2');
  const skip = intro.locator('#hud .skip');
  await skip.click();
  await intro.locator('.skip:disabled').filter({ hasText: '1/2' }).waitFor();
  await expect('the second player has the next vote', skip.innerText().then(s => s.includes('P2')));
  await checkCaps(intro, '#hud .skip', 1);
  await shot(intro, 'controls-skip');
  await intro.keyboard.press('Numpad0', { delay: 80 });
  await intro.waitForSelector('.quest');
  await intro.close();
}

/** The Penny Theatre: from the door in the Patchwork, along each act, and every fight from the front row. */
async function theatre(only: string[]): Promise<void> {
  const z = ZONES.theatre!;
  const want = (id: string) => !only.length || only.includes(id);
  const jobs: Promise<void>[] = [];
  if (want('foyer')) jobs.push((async () => {
    const p = await open(story('qstep', ['home']));
    await begin(p);
    const door = ZONES.quilt!.exits.find((e) => e.to === 'theatre')!;
    await cheat(p, `Object.assign(w.players[0], { x: ${door.x + 20}, y: ${door.y + 70} });`);
    await p.waitForTimeout(900);
    await shot(p, 'theatre-door');
    await p.keyboard.press('KeyE', { delay: 40 });
    await p.waitForFunction(() => (window as any).silk.view().zone === 'theatre');
    await p.waitForTimeout(1600);
    await shot(p, 'theatre-foyer');
    const tip = await p.locator('.on-stage .prompt').boundingBox();
    const title = await p.locator('.place').boundingBox();
    if (tip && title && tip.y + tip.height > title.y) errors.push('theatre: instruction overlaps the title');
    // Really jump, really walk.
    const at = () => p.evaluate(() => (({ x, y }) => ({ x, y }))((window as any).silk.view().players[0]));
    const from = await at();
    await p.keyboard.down('Space');
    await p.waitForTimeout(330);
    if ((await at()).y > from.y - 100) errors.push('theatre: Space does not jump');
    await shot(p, 'theatre-jump');
    await p.keyboard.up('Space');
    // Browser clocks can slip when several stage fights render at once.
    // Wait until the landing actually reaches the simulation before walking.
    await p.waitForFunction(y => Math.abs((window as any).silk.view().players[0].y - y) < 1, from.y);
    const poster = z.curios!.find(c => c.id === 'poster')!;
    await p.keyboard.down('KeyD');
    await p.waitForFunction(x => (window as any).silk.view().players[0].x >= x - 40, poster.x);
    await p.keyboard.up('KeyD');
    if ((await at()).x < from.x + 90) errors.push('theatre: D does not walk to the right');
    await p.keyboard.down('KeyE');
    try { await p.waitForFunction(() => (window as any).silk.view().flags.includes('curio:poster')); }
    finally { await p.keyboard.up('KeyE'); }
    await p.waitForTimeout(320);
    await shot(p, 'theatre-poster');
    await cheat(p, `Object.assign(w.players[0], { x: 1000, y: -190, sy: 0 });`);
    await p.waitForTimeout(700);
    await shot(p, 'theatre-ledges');
    await cheat(p, `Object.assign(w.players[0], { x: 1900, y: -50, sy: 0 });`);
    await p.waitForTimeout(900);
    await shot(p, 'theatre-arch');
    await p.close();
  })());
  const flags: Record<string, string[]> = { panto: [], undertow: ['boss:panto'], rumble: ['boss:panto', 'boss:undertow'] };
  for (const a of z.arenas) if (want(a.id)) jobs.push((async () => {
    const p = await open(story('theatre', ['lamp:interval', 'lamp:skybox', ...flags[a.id]!]));
    await begin(p, a.id === 'undertow');
    await cheat(p, `w.players.forEach((q, i) => { Object.assign(q, { x: ${a.x - a.r + 160} + i * 60, y: -46 }); q.mods.hp = q.hp = 5000; });`);
    await p.waitForFunction(() => (window as any).silk.view().fight === 'active');
    await p.waitForTimeout(1200);
    await shot(p, `theatre-${a.id}-wake`);
    // Catch every one of its moves in the act.
    for (const [i, move] of Object.keys(BOSSES[a.id].moves).entries()) {
      await cheat(p, `const e = w.enemies.find((o) => o.kind === '${a.id}'); w.players.forEach((q, i) => Object.assign(q, { x: ${a.x} - 330 + i * 120, y: -46, sy: 0, hp: 5000, state: 'free', t: 0 }));
        w.projectiles = []; w.hazards = []; Object.assign(e, { x: ${a.x} + 260, dx: -1, dy: 0, state: 'windup', move: '${move}', t: 0, target: w.players[0].id, phase: ${i > 6 ? 2 : 1}, hp: e.maxHp });`);
      const m = BOSSES[a.id].moves[move]!;
      await p.waitForTimeout(((m.windup * 0.8) / 60) * 1000);
      await shot(p, `theatre-${a.id}-${i}-${move}-a`);
      await p.waitForTimeout(((m.windup * 0.2 + Math.min(70, m.active * 0.6)) / 60) * 1000);
      await shot(p, `theatre-${a.id}-${i}-${move}-b`);
      await p.waitForTimeout(250);
    }
    await cheat(p, `Object.assign(w.enemies.find((o) => o.kind === '${a.id}'), { hp: 1, poise: 0, state: 'stagger', t: 0 });`);
    await p.waitForTimeout(500);
    await shot(p, `theatre-${a.id}-down`);
    await p.close();
  })());
  await Promise.all(jobs);
}

async function invitation(host: Page): Promise<URL> {
  await host.waitForFunction(() => location.hash.startsWith('#room='));
  const url = new URL(host.url());
  if (url.searchParams.has('room')) throw new Error('Room code in an HTTP request');
  return url;
}

/** Two browsers, one room, over the real server. */
async function online(): Promise<void> {
  const host = await open(story('drawer'));
  await press(host, 'Play online');
  await press(host, 'Host online');
  const link = await invitation(host);
  // A host who loses the server briefly can still use the invitation already shared.
  const resumed = host.waitForEvent('websocket', ws => ws.url().endsWith('/ws'))
    .then(ws => ws.waitForEvent('framereceived'));
  await host.evaluate(() => (window as any).silk.session().link.ws.close());
  const reply = JSON.parse(String((await resumed).payload));
  if (reply.t !== 'line' || link.hash !== '#room=' + reply.room) throw new Error('Room changed after reconnecting');
  const guest = await open(story('box'), link.href);
  await guest.locator('.hero').nth(2).click();
  await shot(guest, 'online-invited');
  await guest.getByRole('button', { name: /^Join room/ }).click();
  await guest.waitForFunction(() => (window as any).silk.view()?.players.length === 2);
  await guest.waitForTimeout(400);
  await guest.keyboard.down('d');
  await guest.waitForTimeout(700);
  await guest.keyboard.up('d');
  await guest.waitForTimeout(500);
  const [h, g] = [await state(host), await state(guest)];
  console.log('host ', JSON.stringify(h));
  console.log('guest', JSON.stringify(g));
  await shot(host, 'online-host');
  if (h.players.length !== 2 || Math.abs(h.players[1].x - g.players[1].x) > 3) errors.push('host and guest disagree about where the guest is');
  await guest.close();
  await host.close();
}

/** Every way two browsers can be put through to each other, and what happens when one of them stops working. */
async function peers(): Promise<void> {
  const via = (p: Page) => p.evaluate(() => (window as any).silk.session()?.via as string | undefined);
  const check = (what: string, ok: boolean, got: unknown = '') => void (ok ? console.log(`ok    ${what}`) : errors.push(`peers: ${what} (${JSON.stringify(got)})`));
  /** The room has moved on by at least this many ticks, as the guest sees it. */
  const alive = async (p: Page, ms = 1500) => {
    const from = (await state(p)).tick;
    await p.waitForTimeout(ms);
    return (await state(p)).tick - from;
  };
  async function pair(o: { button?: string; hidden?: boolean } = {}): Promise<[Page, Page]> {
    const host = await open(story('drawer'));
    await press(host, 'Play online');
    await press(host, o.button ?? 'Host online');
    const link = await invitation(host);
    if (o.button === 'Host on the server') {
      // Invitations from older builds still work.
      link.search = link.hash.slice(1);
      link.hash = '';
    }
    const guest = await open(story('box'), link.href);
    if (o.hidden) {
      await guest.evaluate(() => localStorage.setItem('silk:settings', '{"hidden":true}'));
      await guest.reload();
      await guest.waitForSelector('.title');
    }
    await guest.getByRole('button', { name: /^Join room/ }).click();
    await guest.waitForFunction(() => (window as any).silk.view()?.players.length === 2);
    return [host, guest];
  }
  const agree = async (what: string, host: Page, guest: Page) => {
    await guest.keyboard.down('d');
    await guest.waitForTimeout(500);
    await guest.keyboard.up('d');
    // On a busy machine the two pages can be a few steps apart, so give them time to come to rest.
    let off = Infinity;
    for (let i = 0; i < 12 && off > 3; i++) {
      await guest.waitForTimeout(500);
      const [h, g] = await Promise.all([state(host), state(guest)]);
      off = Math.hypot(h.players[1].x - g.players[1].x, h.players[1].y - g.players[1].y);
    }
    check(`${what}: both see the guest in the same spot`, off <= 3, off);
  };

  await Promise.all([
    (async () => {
      const [host, guest] = await pair();
      check('straight to the host', await via(guest) === 'direct', await via(guest));
      await agree('direct', host, guest);
      // The wire is cut in the middle of the game.
      await guest.evaluate(() => (window as any).silk.session().link.peer.pc.close());
      await guest.waitForFunction(() => (window as any).silk.session().via === 'relay', undefined, { timeout: 8000 });
      const on = await alive(guest);
      check('cut off, it carries on by the relay', on > 30, on);
      await agree('after the switch', host, guest);
      // The host looks at something else. Their page stops drawing, and the friends must not notice.
      await host.evaluate(() => {
        Object.defineProperty(document, 'hidden', { get: () => true });
        window.requestAnimationFrame = () => 0;
      });
      const dark = await alive(guest, 2000);
      check('the game goes on when the host is on another tab', dark > 60, dark);
      await host.close();
      await guest.waitForSelector('.title', { timeout: 20_000 });
      check('and ends when the host is gone', true);
      await shot(guest, 'peers-host-gone');
      await guest.close();
    })(),
    (async () => {
      const [host, guest] = await pair({ hidden: true });
      check('hidden, it goes by the relay', await via(guest) === 'relay', await via(guest));
      await agree('relay', host, guest);
      await guest.keyboard.press('Escape');
      await guest.getByRole('heading', { name: 'Menu' }).waitFor();
      await shot(guest, 'peers-paused');
      await host.keyboard.press('Escape');
      await host.getByRole('button', { name: 'Save and leave' }).click();
      await guest.waitForSelector('.title', { timeout: 5000 });
      const said = await guest.locator('.title').innerText();
      check('a host who leaves says goodbye', /gone home/.test(said), said);
      await Promise.all([guest.close(), host.close()]);
    })(),
  ]);
  const [host, guest] = await pair({ button: 'Host on the server' });
  check('on the server', await via(host) === 'server' && await via(guest) === 'server', [await via(host), await via(guest)]);
  await agree('server', host, guest);
  await host.close();
  const on = await alive(guest);
  check('a room on the server outlives whoever opened it', on > 30, on);
  await guest.close();
}

/** Half a second away, which is what most guests will be. Their own doings must not wait for the room, nor be taken back by it. */
async function far(): Promise<void> {
  const host = await open(story('drawer'));
  await press(host, 'Play online');
  await press(host, 'Host online');
  const link = await invitation(host);
  link.search = 'ping=500&jitter=60&loss=2';
  const guest = await open(story('box'), link.href);
  await guest.getByRole('button', { name: /^Join room/ }).click();
  await guest.waitForFunction(() => (window as any).silk.view()?.players.length === 2);
  await guest.waitForTimeout(4000);
  // Something to hit, right beside the guest, that stays there.
  await cheat(host, `
    const g = w.players[1];
    const e = w.enemies.find((o) => o.kind !== w.arena && o.maxHp > 0 && o.hp > 0 && !o.mem.minion && o.maxPoise < 80);
    Object.assign(e, { hp: 5000, maxHp: 5000, maxPoise: 1e6, poise: 1e6 });
    window.pin = setInterval(() => Object.assign(e, { x: g.x + 8, y: g.y + 8, state: 'roam', t: 0, target: 0, z: 0 }), 5);
    window.foe = e;`);
  await guest.waitForTimeout(2500);
  const seen = await guest.evaluate(async () => {
    const s = (window as any).silk;
    const from = performance.now();
    const at: Record<string, number> = {};
    const hits: number[] = [];
    const near = () => s.view().enemies.find((e: any) => e.maxHp === 5000);
    const full = near()?.hp;
    const old = s.renderer.react.bind(s.renderer);
    s.renderer.react = (e: any, v: any) => {
      at[e.e] ??= Math.round(performance.now() - from);
      if (e.e === 'hit') hits.push(e.n);
      old(e, v);
    };
    const key = (type: string) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyJ', key: 'j', bubbles: true }));
    key('keydown');
    await new Promise((r) => setTimeout(r, 60));
    key('keyup');
    await new Promise((r) => setTimeout(r, 2600));
    s.renderer.react = old;
    return { ping: Math.round(s.session().rtt), at, hits, full, left: near()?.hp };
  });
  await shot(guest, 'far-guest');
  const truth = await host.evaluate(() => (window as any).foe.hp);
  console.log('far  ', JSON.stringify({ ...seen, truth }));
  if (seen.ping < 480) errors.push(`far: that is not half a second (${seen.ping} ms)`);
  if (!(seen.at.swing! < 400)) errors.push(`far: the guest's own swing took ${seen.at.swing} ms to be seen`);
  if (!(seen.at.hit! < 400) || seen.hits.length !== 1) errors.push(`far: the hit took ${seen.at.hit} ms and was shown ${seen.hits.length} times`);
  if (seen.left !== truth) errors.push(`far: guest and room disagree about the enemy (${seen.left}, ${truth})`);
  await guest.close();
  await host.close();
}

/** Thumbs only, both ways up. SILK_URL can point it at the published build, which has no debug handle. */
async function phone(only: string[]): Promise<void> {
  const screens = [['wide', 844, 390], ['tall', 390, 844], ['short', 568, 320], ['small', 320, 568]] as const;
  for (const lefty of [false, true]) {
    const chosen = screens.filter(([name]) => only.length ? only.includes(name + (lefty ? '-left' : '')) : !lefty || name === 'short' || name === 'small');
    for (let i = 0; i < chosen.length; i += 2) await Promise.all(chosen.slice(i, i + 2).map(([name, width, height]) =>
      play(name + (lefty ? '-left' : ''), width, height, lefty)));
  }
  async function play(way: string, width: number, height: number, lefty: boolean): Promise<void> {
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
    page.setDefaultTimeout(30_000);
    if (lefty) await page.addInitScript(() => localStorage.setItem('silk:settings', JSON.stringify({ lefty: true })));
    page.on('pageerror', (e) => errors.push(`phone: ${e.stack ?? e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`phone: ${m.text()}`));
    await page.addInitScript((s) => { if (!localStorage.getItem('silk:story')) localStorage.setItem('silk:story', s); }, JSON.stringify(story('drawer', ['lamp:sill'])));
    await page.goto(URL_);
    await page.waitForSelector('.title');
    await page.waitForTimeout(700);
    const look = (name: string) => shot(page, `phone-${way}-${name}`);
    await look('title');
    const films = await page.getByRole('button', { name: 'Films', exact: true }).boundingBox();
    if (!films || films.y + films.height > height) errors.push(`phone ${way}: Films is below the title screen`);
    for (const name of ['Scrapbook', 'Extras', 'Settings', 'Controls']) {
      await page.getByRole('button', { name, exact: true }).tap();
      await page.waitForTimeout(250);
      await look(name.toLowerCase());
      await page.locator('.veil .card > .btn.main').last().tap();
    }
    await page.locator('.title .btn.main').tap();
    await page.waitForSelector('.key.attack', { state: 'visible' });
    await page.waitForTimeout(1200);
    await look('play');
    const covered = await page.locator('.key:visible, .minimap:visible').evaluateAll(elements => elements.flatMap(el => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return el.contains(hit) ? [] : [el.className];
    }));
    if (covered.length) errors.push(`phone ${way}: taps intercepted on ${covered.join(', ')}`);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', pts: [number, number, number][]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    const [sx, sy] = [width * (lefty ? 0.8 : 0.2), height * 0.72];
    const at = async (cls: string) => {
      const b = (await page.locator(`.key.${cls}`).boundingBox())!;
      return [b.x + b.width / 2, b.y + b.height / 2] as const;
    };
    const where = () => page.evaluate(() => (window as any).silk?.view().players[0]);
    const before = await where();
    await touch('touchStart', [[sx, sy, 1]]);
    await touch('touchMove', [[sx + 6, sy - 50, 1]]);
    await page.waitForTimeout(500);
    // A second finger, while the first is still steering.
    const [hx, hy] = await at('attack');
    await touch('touchStart', [[sx + 6, sy - 50, 1], [hx, hy, 2]]);
    // Sample on animation frames. A single wall-clock sample can miss the whole
    // swing while Chrome is writing a screenshot from the second phone.
    const mid = before ? await page.evaluate(() => new Promise<Player>((resolve) => {
      const start = performance.now();
      const frame = () => {
        const p = (window as any).silk.view().players[0];
        if (p.state === 'attack' || performance.now() - start >= 500) resolve(p);
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    })) : await page.waitForTimeout(90).then(where);
    await look('swing');
    await touch('touchEnd', []);
    await page.waitForTimeout(500);
    if (before && !(mid.x + mid.y < before.x + before.y - 40)) errors.push(`phone ${way}: the stick did not walk`);
    if (before && mid.state !== 'attack') errors.push(`phone ${way}: Hit did not swing (${mid.state})`);
    if (before) {
      const near = async (x: number, y: number) => {
        await cheat(page, `Object.assign(w.players[0], { x: ${x}, y: ${y}, state: 'free' });`);
        await page.waitForTimeout(500);
      };
      // The little map is the way to the big one.
      await page.locator('.minimap').tap();
      await page.waitForSelector('.chart canvas');
      await look('map');
      await page.getByRole('button', { name: 'Fold it up' }).tap();
      const lamp = ZONES.drawer!.lamps[0]!;
      await near(lamp.x, lamp.y + 30);
      await page.locator('.key.use').tap();
      await page.waitForSelector('.panel');
      await page.waitForTimeout(250);
      await look('lamp');
      await page.getByRole('button', { name: 'Charms' }).tap();
      await page.waitForTimeout(200);
      await page.locator('.panel > .btn.main').tap();
      const desk = ZONES.drawer!.curios!.find((c) => c.id === 'desk')!;
      await near(desk.x + 10, desk.y + 45);
      await page.locator('.key.use').tap();
      await page.waitForSelector('.curio');
      await page.waitForTimeout(250);
      await look('curio');
      await page.locator('.curio .btn').tap();
      const a = ZONES.drawer!.arenas.find((r) => r.id === 'snapper' || r.id === 'baron') ?? ZONES.drawer!.arenas[0]!;
      await near(a.x, a.y + a.r * 0.5);
      await page.waitForTimeout(2600);
      await look('boss');
    }
    await page.locator('.key.small.menu').tap();
    await page.waitForTimeout(250);
    await look('pause');
    await page.getByRole('button', { name: 'Save and leave' }).tap();
    await page.waitForSelector('.title', { state: 'visible' });
    await page.close();
  }
}

const all: Record<string, (only: string[]) => Promise<void>> = { menus, conversations, scenes, cameras, poses, models, zones, biomes, bosses, secrets, journey, road, moments, pads, controls, theatre, online, peers, far, phone, world, strays, voyages };
const picked = wants.length ? wants : Object.keys(all);
// Rebuilding game assets is explicit and runs in isolation.
if (wants.length === 1 && wants[0] === 'stills') all.stills = stills;
// Several checks already require multiple tabs. Keep the input and network
// checks responsive when a whole review is requested on one graphics card.
const pending = [...picked];
async function review() {
  for (let w; (w = pending.shift()); ) {
    const [name, ids] = w.split(':');
    try {
      await all[name!]!(ids ? ids.split(',') : []);
      console.log('ran  ', w);
    } catch (e) {
      errors.push(`${w}: ${e}`);
    }
  }
}
await Promise.all([review(), review()]);
await browser.close();
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n${[...new Set(errors)].join('\n')}`);
  process.exit(1);
}
console.log('\nNo page errors. Screenshots in shots/.');
