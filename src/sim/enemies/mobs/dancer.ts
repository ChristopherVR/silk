import type { MobKind } from '../../types.ts';
import { LooseCog } from './cog.ts';

/** The Music Box: lovely turn, no idea where it is going. */
export class LittleDancer extends LooseCog {
  override id: MobKind = 'dancer';
  override name = 'Little Dancer';
  override hp = 54; override poise = 30; override radius = 26; override speed = 270;
  override sight = 520; override range = 480; override damage = 17; override buttons = 20;
  override windup = 32; override active = 130; override recover = 74;
}
