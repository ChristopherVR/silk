import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { disc } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS, pickOf, planks } from './materials.ts';

/** Honey-coloured wood, and daylight from the gap at the top. */
export class DrawerLook extends Look {
  readonly void = '#c08a4e';
  readonly trim = '#8a5426';
  readonly skin: Skin = SKINS.felt!;
  readonly under: Skin = planks(['#c9945a', '#c28a4f', '#cf9d63'], '#8a5a2a', 330, 'rgba(110,62,24,.45)');
  readonly rims: [number, string][] = [[30, '#7a4720'], [22, '#a86c36'], [7, INK]];
  readonly mood: Mood = mood(0xd1c8ce, 0xffbf68, 0xffdb89, 3.1, 11, -9);
  readonly wall: WallPaint = WALLS.drawer;

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.4) return;
    line(c, [[-60, 0], [60, r() * 20 - 10]], 9, 'rgba(90,50,20,.35)');
    disc(c, -62, 0, 12, pickOf(r, ['#d8432f', '#f2c230', '#2f7f8c']));
  }

  /** The sides of the trays: high enough to be inside one, low enough to see the next. */
  override height(f: Floor, zone: Zone, arena?: Arena): number {
    return arena ? super.height(f, zone, arena) : f.kind === 'lane' ? 34 : 92;
  }
}
