import { TAU } from '../../../sim/math.ts';
import { disc, fill } from '../brush.ts';
import { type Ctx } from '../ink.ts';
import { PLACE_WALLS, daub, leaf, ringPts } from '../souvenirs/places.ts';
import type { WallPaint } from '../walls.ts';
import { Look, type Mood, type Rnd, type Skin } from './look.ts';

/** Terracotta tiles that the garden has nearly taken back. */
export class JungleLook extends Look {
  readonly void = '#123322';
  readonly drape: [string, string] = ['#2c6a3c', '#0a2016'];
  readonly trim = '#c4683c';
  readonly skin: Skin = {
    tile: 140,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#a9654a' : '#b57052', 0, 0, n, n);
      c.lineWidth = 9;
      c.strokeStyle = '#4f7a3c';
      c.strokeRect(0, 0, n, n);
      const [x, y] = [r() * n, r() * n];
      if (r() < 0.62) daub(c, ringPts(x, y, 48, 38, 9, () => 0.7 + r() * 0.5), ['#5f9447', '#6fa650', '#4d8240'][Math.floor(r() * 3)]!);
      if (r() < 0.4) for (let i = 0; i < 4; i++) leaf(c, x, y, r() * TAU, 34 + r() * 24, r() < 0.5 ? '#7fbb57' : '#3f7a3e');
      if (r() < 0.14) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        disc(c, n / 2 + Math.cos(a) * 11, n / 2 + Math.sin(a) * 11, 9, '#f6d9ec');
      }
      if (r() < 0.14) disc(c, n / 2, n / 2, 7, '#f2c230');
    },
  };
  readonly mood: Mood = { ambient: 0xccdcb8, glow: 0xffe8a0, motes: { color: 0xe8ff9a, size: 3, vx: 8, vy: -8 } };
  readonly wall: WallPaint = PLACE_WALLS.jungle;

  override beyond(c: Ctx, r: Rnd): void {
    for (let i = 0; i < 6; i++) leaf(c, 0, 0, (i / 6) * TAU + r(), 110 + r() * 90, 'rgba(90,170,90,.13)');
  }
}
