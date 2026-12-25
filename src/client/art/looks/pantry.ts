import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { disc, fill } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS } from './materials.ts';

/** The back of the cupboard, in wallpaper. */
export class PantryLook extends Look {
  readonly void = '#5a2a1e';
  readonly trim = '#e8dcb8';
  readonly skin: Skin = SKINS.paper!;
  readonly air: Air = 'crumbs';
  readonly under: Skin = {
    tile: 240,
    paint: (c, n, _r, ix, iy) => {
      fill(c, '#5f2d20', 0, 0, n, n);
      fill(c, '#55281c', 0, 0, n / 2, n);
      if ((ix + iy) % 2) return;
      line(c, [[n / 2, 170], [n / 2 - 12, 120], [n / 2, 80]], 7, 'rgba(214,150,90,.35)');
      for (const [x, y] of [[-24, 0], [24, 0], [0, -26], [0, 18]] as const) disc(c, n / 2 + x, 74 + y, 15, 'rgba(214,120,80,.35)');
    },
  };
  readonly rims: [number, string][] = [[18, INK], [13, '#e8dcb8'], [4, INK]];
  readonly side: [number, string] = [86, '#a8683a'];
  readonly worn: [string, string] = ['rgba(255,246,220,.16)', 'rgba(255,250,232,.65)'];
  readonly mood: Mood = mood(0xd8c0b0, 0xffb868, 0xfff3dc, 2.6, 6, 11);
  readonly wall: WallPaint = WALLS.pantry;

  override mark(c: Ctx, r: Rnd, q: number): void {
    // Flour, and whoever walked through it.
    for (let i = 0; i < 9; i++) disc(c, (r() - 0.5) * q * 1.3, (r() - 0.5) * q * 0.8, 10 + r() * 24, 'rgba(255,250,236,.28)');
    for (let i = 0; i < 5; i++) disc(c, -q + i * 40, (i % 2) * 22, 7, 'rgba(90,50,30,.3)');
  }

  /** Shelves have a back to them. */
  override height(f: Floor, zone: Zone, arena?: Arena): number {
    return arena ? super.height(f, zone, arena) : f.kind === 'rect' ? 210 : f.kind === 'lane' ? 40 : 130;
  }
}
