import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { disc, fill, ringOf, starAt } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import type { WallPaint } from '../walls.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS, fluff } from './materials.ts';

/** A gilt gallery, with the pins of the works showing behind it. */
const gallery: WallPaint = (c, w, h, _r, i) => {
  fill(c, '#5a1c3c', 0, -h, w + 0.5, h);
  for (const x of [w * 0.25, w * 0.75]) {
    line(c, [[x, 0], [x, -h]], 13);
    line(c, [[x, 0], [x, -h]], 7, '#f2cc74');
    if (h > 50) disc(c, x, -h * 0.52, 8, i % 2 ? '#f7e2a8' : '#a8762a');
  }
  fill(c, INK, 0, -16, w + 0.5, 16);
  fill(c, '#a8762a', 0, -13, w + 0.5, 10);
};

export class MusicboxLook extends Look {
  readonly void = '#3a0f2a';
  readonly trim = '#f2cc74';
  readonly skin: Skin = SKINS.satin!;
  readonly air: Air = 'glitter';
  readonly under: Skin = {
    tile: 300,
    paint: (c, n, r) => {
      fill(c, '#3a0f2a', 0, 0, n, n);
      fluff(c, n, r, 70, 'rgba(210,90,150,.16)');
      starAt(c, r() * n, r() * n, 8, 'rgba(242,204,116,.45)');
    },
  };
  readonly rims: [number, string][] = [[34, INK], [28, '#f2cc74'], [18, '#a8762a'], [12, '#f2cc74'], [4, INK]];
  readonly side: [number, string] = [44, '#7a4a1c'];
  readonly worn: [string, string] = ['rgba(255,250,230,.14)', 'rgba(255,248,220,.75)'];
  readonly mood: Mood = mood(0xd4b8cc, 0xffe0a0, 0xfff0b8, 3, 3, 12);
  readonly wall: WallPaint = gallery;

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.6) return;
    for (let i = 0; i < 7; i++) line(c, [[-60 + i * 20, 60], [-60 + i * 20, -20 - i * 9 - r() * 12]], 9, 'rgba(242,204,116,.3)');
  }

  override mark(c: Ctx, _r: Rnd, q: number): void {
    ringOf(c, 0, 0, q * 0.8, 7, 'rgba(255,240,200,.45)', [4, 14]);
    starAt(c, 0, 0, q * 0.6, 'rgba(255,240,200,.28)');
  }

  override height(f: Floor, zone: Zone, arena?: Arena): number {
    return arena ? super.height(f, zone, arena) : f.kind === 'lane' ? 40 : 72;
  }
}
