/**
 * Plays the real game in headless Chrome and saves screenshots to ./shots.
 * Needs the dev build running (pnpm dev:up). Exits non-zero on any page error.
 *   pnpm shots                    everything
 *   pnpm shots zones bosses       only some: menus scenes zones bosses online
 *   pnpm shots bosses:jack        one boss, more pictures
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import pkg from '../package.json' with { type: 'json' };
import { BOSSES } from '../src/sim/enemies/bosses.ts';
import type { Campaign } from '../src/sim/types.ts';
import { LAMPS, ZONES } from '../src/sim/zone.ts';

const out = join(import.meta.dirname, '../shots');
mkdirSync(out, { recursive: true });
const URL_ = process.env.SILK_URL ?? `http://localhost:${pkg.config.webPort}`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const errors: string[] = [];
const wants = process.argv.slice(2);

const SEEN = ['intro', 'door'].map((s) => `seen:${s}`);
const story = (lamp: string, flags: string[] = []): Campaign => ({ flags: [...SEEN, 'lamp:box', `lamp:${lamp}`, ...flags], loop: 0, difficulty: 'snug', lamp });
const TIPS = 'move,hit,parry,heal,special,thread,kit';

async function open(save?: Campaign, url = URL_): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.text()));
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
  for (const [x, y, name] of [[330, 130, 'smith'], [-330, 160, 'shop']] as const) {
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
  for (const id of ['intro', 'silver', 'truth', 'ending']) {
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

const HOME: Record<string, string> = Object.fromEntries(Object.values(ZONES).flatMap((z) => z.arenas.map((r) => [r.id, z.lamps[0]!.id])));
async function zones(only: string[]): Promise<void> {
  for (const z of Object.values(ZONES).filter((z) => z.id !== 'box' && (!only.length || only.includes(z.id)))) {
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
  const ids = (Object.keys(BOSSES) as (keyof typeof BOSSES)[]).filter((id) => !only.length || only.includes(id));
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

const all: Record<string, (only: string[]) => Promise<void>> = { menus, scenes, zones, bosses, online };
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
