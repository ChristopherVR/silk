import type { MobKind } from '../../types.ts';
import { LintBunny } from './lint.ts';

/**  */
export class CrossRobin extends LintBunny {
  override id: MobKind = 'robin';
  override name = 'Cross Robin';
  override hp = 44; override poise = 18; override radius = 24; override speed = 240;
  override sight = 540; override range = 260; override damage = 15; override buttons = 18;
  override windup = 26; override active = 22; override recover = 48;
}
