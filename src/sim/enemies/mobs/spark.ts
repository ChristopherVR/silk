import type { MobKind, ShotKind } from '../../types.ts';
import { ClothesMoth } from './moth.ts';

/** The Machine: keeps its distance and spits. */
export class LooseSpark extends ClothesMoth {
  override id: MobKind = 'spark';
  override name = 'Loose Spark';
  override hp = 40; override poise = 14; override radius = 22; override speed = 260;
  override sight = 560; override range = 300; override damage = 15; override buttons = 18;
  override windup = 20; override active = 10; override recover = 48;
  override throws: ShotKind = 'spark';
}
