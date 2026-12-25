import { TAU } from '../../../sim/math.ts';
import { disc, fill, starAt } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { PLACE_WALLS, daub, ringPts } from '../souvenirs/places.ts';
import type { WallPaint } from '../walls.ts';
import { Look, type Mood, type Rnd, type Skin } from './look.ts';

/** Cinnamon dunes and a caravan rug or two. */
export class SpiceLook extends Look {
  readonly void = '#6d2415';
  readonly drape: [string, string] = ['#a8421f', '#4a160f'];
  readonly trim = '#f0b23c';
  readonly skin: Skin = {
    tile: 180,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#dc8f42' : '#e2994a', 0, 0, n, n);
      for (let k = 0; k < 4; k++) {
        const y = 22 + k * 45 + r() * 10;
        line(c, [[-6, y], [n / 2, y - 26 + r() * 14], [n + 6, y]], 5, 'rgba(150,66,26,.3)');
        line(c, [[-6, y + 7], [n / 2, y - 19], [n + 6, y + 7]], 3, 'rgba(255,226,160,.35)');
      }
      const kind = r();
      const [x, y] = [30 + r() * (n - 60), 30 + r() * (n - 60)];
      if (kind < 0.1) starAt(c, x, y, 20, '#7a3a1c');
      else if (kind < 0.24) for (let i = 0; i < 7; i++) disc(c, x + r() * 60 - 30, y + r() * 60 - 30, 4 + r() * 3, i % 2 ? '#3a1a14' : '#c8321f');
      else if (kind < 0.32) {
        c.save();
        c.translate(x, y);
        c.rotate(r() * TAU);
        for (const [q, color] of [[17, INK], [12, '#a5562a']] as const) line(c, [[-34, 0], [34, 0]], q, color);
        line(c, [[-34, -2], [34, -2]], 3, '#d98a4e');
        c.restore();
      } else if (kind < 0.42) daub(c, ringPts(x, y, 44, 26, 8, () => 0.8 + r() * 0.3), 'rgba(196,62,26,.45)');
    },
  };
  readonly mood: Mood = { ambient: 0xf0d0b0, glow: 0xffc070, motes: { color: 0xffd08a, size: 2.8, vx: 44, vy: 6 } };
  readonly wall: WallPaint = PLACE_WALLS.spice;

  override beyond(c: Ctx, r: Rnd): void {
    const q = 120 + r() * 160;
    daub(c, [[-q, 30], [-q * 0.3, -50 - r() * 40], [q * 0.4, -20], [q, 30], [0, 50]], 'rgba(240,170,90,.16)');
  }
}
