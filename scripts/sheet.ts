/** Saves contact sheets of the art to ./shots/sheet-*.png. Usage: pnpm sheet bosses,mobs,ground:attic */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import pkg from '../package.json' with { type: 'json' };

const out = join(import.meta.dirname, '../shots');
mkdirSync(out, { recursive: true });
const base = process.env.SILK_URL ?? `http://localhost:${pkg.config.webPort}`;
const browser = await chromium.launch({ channel: 'chrome' });
let bad = false;
await Promise.all((process.argv[2] ?? 'bosses,mobs,heroes,weapons,props,cards').split(',').map(async (show) => {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', (e) => ((bad = true), console.error(show, e.stack)));
  await page.goto(`${base}/dev/sheet.html?show=${show}`);
  await page.waitForFunction(() => document.title === 'ready', undefined, { timeout: 20_000 }).catch(() => (bad = true));
  await page.screenshot({ path: join(out, `sheet-${show.replace(':', '-')}.png`), fullPage: true });
}));
await browser.close();
process.exit(bad ? 1 : 0);
