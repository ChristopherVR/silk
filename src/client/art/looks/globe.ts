import { disc, fill } from '../brush.ts';
import { line, type Ctx } from '../ink.ts';
import { PLACE_WALLS, daub, flake, ringPts } from '../souvenirs/places.ts';
import type { WallPaint } from '../walls.ts';
import { Look, type Mood, type Rnd, type Skin } from './look.ts';

/** Ice over deep blue water, under a dome of glass. */
export class GlobeLook extends Look {
  readonly void = '#16304e';
  readonly drape: [string, string] = ['#2f5d8a', '#0f2138'];
  readonly trim = '#e8f4fa';
  readonly skin: Skin = {
    tile: 170,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#a9d2e6' : '#b5dbec', 0, 0, n, n);
      for (let i = 0; i < 3; i++) line(c, [[r() * n, r() * n], [r() * n, r() * n]], 5 + r() * 9, 'rgba(255,255,255,.32)');
      if (r() < 0.4) {
        // A crack, with the dark showing through.
        const [x, y] = [r() * n, r() * n];
        line(c, [[x, y], [x + 26, y + 18]], 4, 'rgba(38,84,128,.55)');
        line(c, [[x + 26, y + 18], [x + 34, y + 52]], 3, 'rgba(38,84,128,.5)');
        line(c, [[x + 26, y + 18], [x + 62, y + 12]], 2.5, 'rgba(38,84,128,.45)');
      }
      if (r() < 0.5) {
        const [x, y, q] = [r() * n, r() * n, 26 + r() * 34];
        daub(c, ringPts(x, y, q * 1.4, q * 0.8, 9, () => 0.8 + r() * 0.35), 'rgba(250,253,255,.85)');
      }
      if (r() < 0.12) flake(c, n / 2, n / 2, 40, 'rgba(255,255,255,.75)');
    },
  };
  readonly mood: Mood = { ambient: 0xc4d4ee, glow: 0xffe2a8, motes: { color: 0xffffff, size: 4.4, vx: 26, vy: 34 } };
  readonly wall: WallPaint = PLACE_WALLS.globe;

  override beyond(c: Ctx, r: Rnd): void {
    const q = 60 + r() * 90;
    daub(c, ringPts(0, 0, q * 1.7, q * 0.8, 10, () => 0.8 + r() * 0.3), 'rgba(214,236,248,.14)');
    disc(c, q, -q, 7 + r() * 6, 'rgba(255,255,255,.4)');
  }
}
