import type { MobKind } from '../../types.ts';
import { LintBunny } from './lint.ts';

/** The Attic: a long run-up and no brakes. */
export class WindUpCar extends LintBunny {
  override id: MobKind = 'car';
  override name = 'Wind-up Car';
  override hp = 58; override poise = 34; override radius = 30; override speed = 200;
  override sight = 620; override range = 420; override damage = 18; override buttons = 19;
  override windup = 38; override active = 40; override recover = 70;
}
