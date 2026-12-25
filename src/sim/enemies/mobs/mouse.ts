import type { MobKind } from '../../types.ts';
import { LintBunny } from './lint.ts';

/** Comes at you twice as fast as a lint bunny, then stops dead while somebody winds it up. */
export class ClockworkMouse extends LintBunny {
  override id: MobKind = 'mouse';
  override name = 'Clockwork Mouse';
  override hp = 48; override poise = 22; override radius = 26; override speed = 250;
  override sight = 520; override range = 210; override damage = 15; override buttons = 18;
  override windup = 22; override active = 24; override recover = 74;
}
