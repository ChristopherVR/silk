import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { disc, fill } from '../brush.ts';
import { line, type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS } from './materials.ts';

/** Earth and rubble, and nothing to see it by. */
export class FloorLook extends Look {
  readonly void = '#17121c';
  readonly trim = '#4a3c46';
  readonly skin: Skin = SKINS.dust!;
  readonly air: Air = 'embers';
  readonly under: Skin = {
    tile: 200,
    paint: (c, n, r) => {
      fill(c, '#17121c', 0, 0, n, n);
      for (let i = 0; i < 5; i++) disc(c, r() * n, r() * n, 8 + r() * 22, 'rgba(60,46,58,.4)');
    },
  };
  readonly rims: [number, string][] = [[40, '#231b28'], [24, '#3a2e3a'], [8, '#1a1218']];
  readonly side: [number, string] = [70, '#0a070d'];
  readonly worn: [string, string] = ['rgba(255,225,170,.09)', 'rgba(216,67,47,.75)'];
  readonly mood: Mood = mood(0xa8acc8, 0xffc890, 0xc8d6ff, 2.8, 4, 8);
  readonly wall: WallPaint = WALLS.floor;

  override mark(c: Ctx, r: Rnd, q: number): void {
    if (r() < 0.5) for (let i = 0; i < 3; i++) line(c, [[-q + i * 24, -q * 0.4], [i * 24, 0], [q * 0.8 + i * 24, q * 0.5]], 5, 'rgba(20,12,20,.4)');
    else for (let i = 0; i < 9; i++) disc(c, (r() - 0.5) * q * 1.6, (r() - 0.5) * q, 5 + r() * 10, 'rgba(216,200,170,.4)');
  }

  /** Rock, and no two bits of it the same height. */
  override height(f: Floor, zone: Zone, arena?: Arena): number {
    return arena ? super.height(f, zone, arena) : f.kind === 'lane' ? 90 : 170;
  }
}
