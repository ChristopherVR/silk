import { HEROES } from '../../sim/data.ts';
import type { HeroId } from '../../sim/types.ts';
import { drawHero } from './hero.ts';
import { paint } from './paint.ts';

/** Use the character painting on the title and in the book. For a second local
 * player, show the outfit in the colour they will actually wear on this screen. */
export function portrait(id: HeroId, slot: number, outfit = false): HTMLCanvasElement {
  const art = document.createElement('canvas');
  art.width = art.height = 260;
  art.setAttribute('aria-hidden', 'true');
  const c = art.getContext('2d')!;
  c.translate(130, 256);
  if (outfit || !paint(c, `portrait_${id}`, 0)) {
    c.translate(-23, -19);
    c.scale(1.26, 1.26);
    drawHero(c, id, slot, 'idle', 1, false, HEROES[id].start);
  }
  return art;
}
