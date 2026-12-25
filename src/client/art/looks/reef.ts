import { disc, fill, ringOf, starAt } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { PLACE_WALLS } from '../souvenirs/places.ts';
import type { WallPaint } from '../walls.ts';
import { Look, type Mood, type Rnd, type Skin } from './look.ts';

/** Aquarium gravel, painted shells, light wobbling down from above. */
export class ReefLook extends Look {
  readonly void = '#0d3d4d';
  readonly drape: [string, string] = ['#1c6f80', '#082733'];
  readonly trim = '#ff9d7a';
  readonly skin: Skin = {
    tile: 150,
    paint: (c, n, r) => {
      fill(c, '#d9c795', 0, 0, n, n);
      for (let i = 0; i < 26; i++) disc(c, r() * n, r() * n, 5 + r() * 6, ['#e8dbb0', '#c9b27c', '#8fc9c2', '#f0a98c', '#b7a1cf'][Math.floor(r() * 5)]!);
      fill(c, 'rgba(30,130,150,.34)', 0, 0, n, n);
      // Caustics.
      for (let i = 0; i < 3; i++) {
        const [x, y] = [r() * n, r() * n];
        line(c, [[x - 40, y], [x, y - 24 + r() * 12], [x + 40, y + 4]], 5, 'rgba(225,255,245,.3)');
      }
      const kind = r();
      const [x, y] = [n / 2, n / 2];
      if (kind < 0.12) {
        disc(c, x, y, 26, INK);
        for (let i = -3; i <= 3; i++) line(c, [[x, y + 18], [x + i * 6.5, y - 18 + Math.abs(i) * 4]], 6, i % 2 ? '#ffd9c2' : '#ff9d7a');
      } else if (kind < 0.22) starAt(c, x, y, 26, '#e8604f');
    },
  };
  readonly mood: Mood = { ambient: 0xa8d4dc, glow: 0xd8fff0, motes: { color: 0xd8fff8, size: 3.6, vx: 4, vy: -26 } };
  readonly wall: WallPaint = PLACE_WALLS.reef;

  override beyond(c: Ctx, r: Rnd): void {
    for (let i = 0; i < 5; i++) ringOf(c, r() * 120 - 60, -i * 40, 9 + r() * 20, 5, 'rgba(200,245,245,.2)');
    line(c, [[-60, 120], [-20 + r() * 40, 0], [-60, -120]], 26, 'rgba(80,190,150,.13)');
  }
}
