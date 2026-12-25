import type { MobKind } from '../../types.ts';
import { LintBunny } from './lint.ts';

/** Under the floor: waits on its thread, and then does not wait. */
export class BobbinSpider extends LintBunny {
  override id: MobKind = 'spider';
  override name = 'Bobbin Spider';
  override hp = 56; override poise = 26; override radius = 28; override speed = 215;
  override sight = 380; override range = 250; override damage = 20; override buttons = 20;
  override windup = 26; override active = 26; override recover = 52;
}
