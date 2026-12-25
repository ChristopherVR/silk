import { disc, fill, ringOf } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Mood, type Rnd, type Skin } from './look.ts';
import { pickOf } from './materials.ts';

export class JarLook extends Look {
  readonly void = '#173630';
  readonly drape: [string, string] = ['#2a5a4c', '#0d2420'];
  readonly trim = '#a9d3c2';
  readonly skin: Skin = {
    tile: 74,
    paint: (c, n, r) => {
      fill(c, '#3f7466', 0, 0, n, n);
      for (let i = 0; i < 3; i++) {
        const [x, y, q] = [r() * n, r() * n, 20 + r() * 14];
        disc(c, x, y, q + 4, 'rgba(29,20,16,.8)');
        disc(c, x, y, q, pickOf(r, ['#d8694a', '#e3a72f', '#5b8fb0', '#efe3c6', '#8562b8', '#c9879c']));
        ringOf(c, x, y, q * 0.7, 2, 'rgba(29,20,16,.35)');
        for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) disc(c, x + a, y + b, 2.6, INK);
      }
    },
  };
  readonly mood: Mood = mood(0xbdd4cb, 0xe8ffe0, 0xe8fff6, 3.4, 4, -12);
  readonly wall: WallPaint = WALLS.jar;

  override beyond(c: Ctx, r: Rnd): void {
    line(c, [[0, -80], [r() * 14, 0], [0, 80]], 14, 'rgba(210,245,230,.12)');
  }
}
