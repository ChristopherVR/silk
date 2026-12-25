/**
 * Plays the real game in headless Chrome and saves screenshots to ./shots.
 * Needs the dev build running (pnpm dev:up). Exits non-zero on any page error.
 *   pnpm shots                    everything
 *   pnpm shots zones bosses       only some: menus scenes world zones bosses strays voyages journey moments pads online
 *   pnpm shots bosses:jack        one boss, more pictures
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import pkg from '../package.json' with { type: 'json' };
import { BOSSES } from '../src/sim/enemies/bosses.ts';
import type { Campaign } from '../src/sim/types.ts';
import { PATIENCE, STRAY_AT, STRAY_KINDS } from '../src/sim/strays.ts';
import { PLACES, PLACE_IDS } from '../src/sim/voyage.ts';
import { ALLY_IDS } from '../src/sim/allies.ts';
import { LAMPS, ZONES, zoneById } from '../src/sim/zone.ts';

const out = join(import.meta.dirname, '../shots');
mkdirSync(out, { recursive: true });
const URL_ = process.env.SILK_URL ?? `http://localhost:${pkg.config.webPort}`;
const browser = await chromium.launch({ channel: 'chrome', args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const errors: string[] = [];
const wants = process.argv.slice(2);

const SEEN = ['intro', 'door', 'quilt'].map((s) => `seen:${s}`);
const story = (lamp: string, flags: string[] = []): Campaign => ({ flags: [...SEEN, 'lamp:box', `lamp:${lamp}`, ...flags], loop: 0, difficulty: 'snug', lamp });
const TIPS = 'move,hit,parry,heal,special,thread,kit';

async function open(save?: Campaign, url = URL_): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  // Without a graphics card the game runs at a fraction of its speed, and so do its cues.
  page.setDefaultTimeout(45_000);
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message') && errors.push(m.text()));
  if (save) await page.addInitScript(([s, t]) => {
    localStorage.setItem('silk:story', s!);
    localStorage.setItem('silk:tips', t!);
  }, [JSON.stringify(save), TIPS]);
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
  await a.waitForTimeout(700);
  await shot(a, 'menu-title');
  for (const name of ['Settings', 'Controls', 'Credits']) {
    await press(a, name);
    await a.waitForTimeout(120);
    await shot(a, `menu-${name.toLowerCase()}`);
    await a.keyboard.press('Escape');
  }
  await a.close();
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
    while (await b.getByRole('button', { name: 'Go on' }).count()) await press(b, 'Go on');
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

async function scenes(): Promise<void> {
  const a = await open();
  await a.locator('.title .btn.main').click();
  await a.waitForFunction(() => (window as any).silk.view()?.scene);
  for (const id of ['intro', 'red', 'blue', 'gold', 'green', 'door', 'silver', 'truth', 'ending']) {
    const n = await a.evaluate(async (id) => (await import('/src/sim/story.ts' as string)).SCENES[id].cards.length as number, id);
    for (let i = 0; i < n; i++) {
      await a.evaluate(async ([id, i]) => {
        const { SCENES, cardTicks } = await import('/src/sim/story.ts' as string);
        const t = SCENES[id as string].cards.slice(0, i as number).reduce((s: number, c: any) => s + cardTicks(c), 0) + 75;
        (window as any).silk.session().debugWorld.scene = { id, t, votes: [] };
      }, [id, i] as const);
      await a.waitForTimeout(450);
      await shot(a, `scene-${id}-${i}`);
    }
  }
  await a.close();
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
    const a = await open(story(LAMPS.find((l) => l.zone === z.id)!.id));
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

async function bosses(only: string[]): Promise<void> {
  const ids = (Object.keys(BOSSES) as (keyof typeof BOSSES)[]).filter((id) => HOME[id] && !(id in STRAY_AT) && (!only.length || only.includes(id)));
  for (const id of ids) {
    const arena = Object.values(ZONES).flatMap((z) => z.arenas).find((r) => r.id === id)!;
    const a = await open(story(HOME[id]!));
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

/** Bosses nobody has to fight, the things that say something when looked at, and where the Kit keeps count. */
async function strays(only: string[]): Promise<void> {
  const cracks = [...Object.values(ZONES).flatMap((z) => z.switches.map((s) => s.sets)), 'egg:dummy', 'out'];
  for (const id of STRAY_KINDS.filter((k) => !only.length || only.includes(k))) {
    const z = ZONES[STRAY_AT[id].zone]!;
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
  }
  if (!only.length || only.includes('secrets')) {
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
    for (const [z, c] of Object.values(ZONES).flatMap((z) => (z.curios ?? []).map((c) => [z, c] as const))) {
      const b = await open(story(z.lamps[0]!.id, ['out', 'boss:oddsock']));
      await begin(b);
      await cheat(b, `Object.assign(w.players[0], { x: ${c.x} - 50, y: ${c.y} + 50, iframes: 9999 });`);
      await b.waitForTimeout(1500);
      await shot(b, `secret-${c.id}-0`);
      await hold(b, 'e', 90);
      await b.waitForFunction((id) => (window as any).silk.view().flags.includes(`found:${id}`), c.id);
      await b.waitForTimeout(500);
      await shot(b, `secret-${c.id}-1`);
      await b.close();
    }
    const c = await open(story('qmiddle', ['out', 'found:sock', ...['cuckoo', 'oddsock', 'goose', 'enough', 'eight'].map((k) => `boss:${k}`)]));
    await begin(c);
    const pair = ZONES.quilt!.npcs.find((n) => n.id === 'pair')!;
    await cheat(c, `Object.assign(w.players[0], { x: ${pair.x}, y: ${pair.y} + 90 });`);
    await c.waitForTimeout(1500);
    await shot(c, 'secret-pair');
    await c.keyboard.press('Tab');
    await press(c, 'Friends');
    await c.waitForTimeout(600);
    await shot(c, 'secret-map');
    await press(c, 'Strays');
    await c.waitForTimeout(400);
    await shot(c, 'secret-strays');
    await c.close();
  }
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
/** A first game, played with real keys and no cheating until the boss. */
async function journey(): Promise<void> {
  const a = await open();
  await a.locator('.title .btn.main').click();
  await a.waitForFunction(() => (window as any).silk.view()?.scene?.t > 45);
  await a.keyboard.press('Space', { delay: 60 });
  await a.waitForFunction(() => !(window as any).silk.view().scene);
  await a.waitForTimeout(1200);
  await shot(a, 'journey-0-arrive');
  // The lamp we woke beside, then north into the lint.
  await hold(a, 'e', 60);
  await a.waitForSelector('.panel');
  await a.keyboard.press('Escape');
  await a.waitForTimeout(150);
  await hold(a, 'w', 1200);
  await a.mouse.move(800, 200);
  for (let i = 0; i < 4; i++) {
    await a.mouse.click(800, 200);
    await a.waitForTimeout(260);
  }
  await shot(a, 'journey-1-fight');
  // Big Lint has the only way out stuffed shut.
  await cheat(a, `Object.assign(w.players[0], { x: -1000, y: 1150, iframes: 9999 });`);
  await a.waitForFunction(() => (window as any).silk.view().fight === 'active');
  await cheat(a, `w.enemies.find((e) => e.kind === 'biglint').hp = 0;`);
  await a.waitForFunction(() => (window as any).silk.view().flags.includes('out'));
  await cheat(a, `Object.assign(w.players[0], { x: -545, y: 1330 });`);
  await enter(a, 'quilt');
  await a.waitForTimeout(1000);
  await shot(a, 'journey-1-patchwork');
  // Along the ribbon from Baize Hill, into the sewing box, and hear Auntie Specs out.
  await walk(a, -1150, 300);
  await walk(a, -250, 300);
  await walk(a, 60, -385);
  await enter(a, 'box');
  await walk(a, -170, -5);
  await hold(a, 'e', 60);
  await a.waitForSelector('.talk');
  await a.waitForTimeout(500);
  await shot(a, 'journey-2-specs');
  for (let i = 0; i < 3; i++) await a.keyboard.press('e');
  await a.waitForSelector('.talk', { state: 'detached' });
  await a.waitForTimeout(200);
  // And back for the Baron.
  await walk(a, -170, 230);
  await walk(a, -590, 80);
  await enter(a, 'quilt');
  await walk(a, -250, 300);
  await walk(a, -1150, 300);
  await walk(a, -1520, 110);
  await enter(a, 'drawer');
  await cheat(a, `Object.assign(w.players[0], { x: 0, y: -250, iframes: 9999 });`);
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
  if (!(await a.locator('.tag').textContent())?.includes('1 of 6')) errors.push('journey: progress was not saved');
  await a.close();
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
  await rite('soak', '[{ x: 0, y: 0 }]', '[w.players[0].id]');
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
  await cheat(a, `w.graves.forEach((g, i) => { g.x = -80 + i * 160; g.y = 1190; });`);
  await a.waitForTimeout(1500);
  await shot(a, 'moment-grave');
  await a.close();
}

/** Two pretend gamepads, from the title to a panel and back. Real ones still deserve a try. */
async function pads(): Promise<void> {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  await page.addInitScript(([s, t]) => {
    localStorage.setItem('silk:story', s!);
    localStorage.setItem('silk:tips', t!);
    const pad = (index: number) => ({ index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });
    const all = [pad(0), pad(1), null, null];
    navigator.getGamepads = () => all as any;
    (window as any).pads = all;
  }, [JSON.stringify(story('box')), TIPS]);
  await page.goto(URL_);
  await page.waitForSelector('.title');
  await page.waitForTimeout(500);
  const tap = async (pad: number, button: number, ms = 70) => {
    await page.evaluate(([p, b]) => void ((window as any).pads[p!].buttons[b!].pressed = true), [pad, button]);
    await page.waitForTimeout(ms);
    await page.evaluate(([p, b]) => void ((window as any).pads[p!].buttons[b!].pressed = false), [pad, button]);
    await page.waitForTimeout(90);
  };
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
  await tap(0, 13);
  await tap(0, 0);
  await page.getByRole('heading', { name: 'Controls' }).waitFor();
  await tap(0, 1);
  await tap(0, 9);
  await expect('Start closes the pause menu', page.evaluate(() => !document.querySelector('.veil:not([hidden])')));
  await page.close();
}

/** Two browsers, one room, over the real server. */
async function online(): Promise<void> {
  const host = await open(story('drawer'));
  await press(host, 'Host online');
  await host.waitForFunction(() => location.search.includes('room='));
  const guest = await open(story('box'), host.url());
  await guest.locator('.hero').nth(2).click();
  await press(guest, 'Join');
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
}

const all: Record<string, (only: string[]) => Promise<void>> = { menus, scenes, world, zones, bosses, strays, voyages, journey, moments, pads, online };
const picked = wants.length ? wants : Object.keys(all);
const jobs = picked.map((w) => {
  const [name, ids] = w.split(':');
  return all[name!]!(ids ? ids.split(',') : []).catch((e) => void errors.push(`${w}: ${e}`));
});
await Promise.all(jobs);
await browser.close();
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n${[...new Set(errors)].join('\n')}`);
  process.exit(1);
}
console.log('\nNo page errors. Screenshots in shots/.');
