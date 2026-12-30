import { PAGES, scrapbook, type Entry, type Page } from '../sim/scrapbook.ts';
import { rigOf } from './art/bodies.ts';
import { drawBoss, turnHue } from './art/boss.ts';
import { drawProp } from './art/props.ts';
import { sheet } from './menus.ts';
import { button, el } from './ui.ts';

/** What something looks like, or only its shape if you have not met it. */
function portrait(e: Entry): HTMLCanvasElement {
  const art = el('canvas');
  art.width = art.height = 200;
  const c = art.getContext('2d')!;
  c.save();
  if (e.boss) {
    c.translate(92, 184);
    const k = 0.56 / rigOf(e.boss).size;
    c.scale(k, k);
    drawBoss(c, e.boss, 'stalk', 1, 1, false);
    turnHue(c, e.boss);
  } else {
    c.translate(100, 158);
    c.scale(0.98, 0.98);
    drawProp(c, e.look!, e.look === 'letter' ? 63 : 0);
  }
  c.restore();
  if (!e.found) {
    c.globalCompositeOperation = e.count ? 'source-atop' : 'source-in';
    c.fillStyle = e.count ? '#88664299' : '#5a4638';
    c.fillRect(0, 0, 200, 200);
  }
  return art;
}

/** Everyone and everything met so far, with a gap for each one still to find. */
export function openBook(host: HTMLElement, flags: string[]): void {
  const grid = el('div', 'book');
  const says = el('div', 'entry');
  says.setAttribute('aria-live', 'polite');
  const tabs = PAGES.map((page) => {
    const all = scrapbook(page, flags);
    const b = button(`${page}  ${all.filter((e) => e.found).length}/${all.length}`, 'tab', () => show(page));
    return { page, all, b };
  });
  const show = (page: Page) => {
    tabs.forEach((t) => t.b.setAttribute('aria-pressed', String(t.page === page)));
    const label = (e: Entry) => e.found || e.count ? e.name : 'Not found yet';
    const read = (e: Entry) => says.replaceChildren(el('b', '', label(e)), el('span', '', e.says));
    const { all } = tabs.find((t) => t.page === page)!;
    grid.classList.toggle('patches', page === 'Patches');
    grid.replaceChildren(...all.map((e) => {
      const caption = el('small', '', e.name);
      if (e.count) caption.append(el('span', '', e.count));
      const b = button('', `cell${e.found ? '' : ' lost'}`, () => read(e), portrait(e), caption);
      b.setAttribute('aria-label', label(e));
      if (e.count) b.setAttribute('aria-description', e.count);
      b.onfocus = b.onmouseenter = () => read(e);
      return b;
    }));
    grid.scrollTop = 0;
    if (all[0]) read(all[0]);
  };
  show('Keepers');
  sheet(host, 'Scrapbook', [el('div', 'tabs', '', ...tabs.map((t) => t.b)), grid, says], 'Close the book');
}
