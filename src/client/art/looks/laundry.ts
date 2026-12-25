import { disc } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS, WATER } from './materials.ts';

/** All water, all morning. */
export class LaundryLook extends Look {
  readonly void = '#50a8ba';
  readonly trim = '#ffffff';
  readonly skin: Skin = SKINS.stripes!;
  readonly under: Skin = WATER;
  readonly air: Air = 'bubbles';
  readonly rims: [number, string][] = [[64, 'rgba(232,250,252,.35)'], [44, 'rgba(255,255,255,.75)'], [16, '#d5eef2'], [6, INK]];
  readonly side: [number, string] = [14, 'rgba(24,82,104,.55)'];
  readonly worn: [string, string] = ['rgba(255,255,255,.2)', 'rgba(60,40,70,.35)'];
  readonly mood: Mood = mood(0xeaf1f6, 0xfff0c8, 0xffffff, 5, 34, -14);
  readonly afloat = true;

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.6) return;
    for (let i = 0; i < 7; i++) disc(c, (r() - 0.5) * 130, (r() - 0.5) * 60, 14 + r() * 20, 'rgba(255,255,255,.65)');
  }

  override mark(c: Ctx, _r: Rnd, q: number): void {
    c.globalAlpha = 0.35;
    line(c, [[-q, 0], [-q * 0.3, -18], [q * 0.4, 8], [q, -6]], 6, '#7a6a80');
    line(c, [[-q * 0.8, 30], [0, 16], [q * 0.7, 36]], 5, '#7a6a80');
    c.globalAlpha = 1;
  }
}
