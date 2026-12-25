import { ringOf } from '../brush.ts';
import { type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Mood, type Rnd, type Skin } from './look.ts';
import { CLOTHS, quilt } from './materials.ts';

export class BoxLook extends Look {
  readonly void = '#2a1c26';
  readonly drape: [string, string] = ['#4a2c3a', '#17101a'];
  readonly trim = '#b8433a';
  readonly skin: Skin = quilt(CLOTHS);
  readonly mood: Mood = mood(0xc8b5bf, 0xffd08a, 0xffe9c0, 2.6, 7, -9);
  readonly wall: WallPaint = WALLS.box;

  override beyond(c: Ctx, r: Rnd): void {
    ringOf(c, 0, 0, 40 + r() * 60, 12, 'rgba(200,120,90,.14)');
    ringOf(c, 0, 0, 24, 8, 'rgba(200,120,90,.12)');
  }
}
