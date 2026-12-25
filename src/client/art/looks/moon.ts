import { disc, fill, ringOf, starAt } from '../brush.ts';
import { line, type Pt, type Ctx } from '../ink.ts';
import { PLACE_WALLS, daub } from '../souvenirs/places.ts';
import type { WallPaint } from '../walls.ts';
import { Look, type Mood, type Rnd, type Skin } from './look.ts';

/** Midnight-blue sugar paper with a pencilled star chart. */
export class MoonLook extends Look {
  readonly void = '#0f1230';
  readonly drape: [string, string] = ['#2b2f66', '#090a1f'];
  readonly trim = '#f6e3a1';
  readonly skin: Skin = {
    tile: 190,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#3f4690' : '#454c98', 0, 0, n, n);
      line(c, [[0, 0], [n, 0]], 2.5, 'rgba(190,200,255,.22)');
      line(c, [[0, 0], [0, n]], 2.5, 'rgba(190,200,255,.22)');
      const pts = Array.from({ length: 3 }, (): Pt => [20 + r() * (n - 40), 20 + r() * (n - 40)]);
      if (r() < 0.45) for (let i = 0; i < 2; i++) {
        c.setLineDash([9, 8]);
        line(c, [pts[i]!, pts[i + 1]!], 2.5, 'rgba(246,227,161,.6)');
        c.setLineDash([]);
      }
      pts.forEach(([x, y], i) => (r() < 0.5 ? starAt(c, x, y, i ? 9 : 15, '#f6e3a1') : disc(c, x, y, 3.5, '#dfe4ff')));
      if (r() < 0.1) {
        ringOf(c, n / 2, n / 2, 40, 6, 'rgba(246,227,161,.45)');
        ringOf(c, n / 2, n / 2, 24, 4, 'rgba(246,227,161,.45)', [8, 7]);
      }
    },
  };
  readonly mood: Mood = { ambient: 0xa8acdc, glow: 0xfff0b0, motes: { color: 0xfff0b0, size: 3.2, vx: -6, vy: 12 } };
  readonly wall: WallPaint = PLACE_WALLS.moon;

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.5) daub(c, [[-110, 20], [-60, -34], [0, -14], [50, -44], [120, 18], [0, 34]], 'rgba(150,160,230,.14)');
    else starAt(c, 0, 0, 12 + r() * 18, 'rgba(246,227,161,.45)');
  }
}
