import type { MobKind } from '../../types.ts';
import { ClothesMoth } from './moth.ts';

/** Hangs back like a moth, but closer, and quicker to let fly. */
export class PinBee extends ClothesMoth {
  override id: MobKind = 'bee';
  override name = 'Pin Bee';
  override hp = 38; override poise = 14; override radius = 24; override speed = 225;
  override sight = 560; override range = 270; override damage = 13; override buttons = 18;
  override windup = 22; override active = 10; override recover = 56;
}
