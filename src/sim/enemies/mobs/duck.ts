import type { MobKind } from '../../types.ts';
import { LooseCog } from './cog.ts';

/** The Washing Line: skims about the place until it runs out of puff. */
export class BathDuck extends LooseCog {
  override id: MobKind = 'duck';
  override name = 'Bath Duck';
  override hp = 60; override poise = 40; override radius = 30; override speed = 300;
  override sight = 520; override range = 520; override damage = 16; override buttons = 20;
  override windup = 34; override active = 150; override recover = 80;
}
