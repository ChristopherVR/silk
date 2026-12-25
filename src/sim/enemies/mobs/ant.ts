import type { MobKind } from '../../types.ts';
import { LintBunny } from './lint.ts';

/** The Pantry: never one. */
export class SugarAnt extends LintBunny {
  override id: MobKind = 'ant';
  override name = 'Sugar Ant';
  override hp = 24; override poise = 10; override radius = 20; override speed = 235;
  override sight = 520; override range = 130; override damage = 9; override buttons = 8;
  override windup = 20; override active = 16; override recover = 34;
}
