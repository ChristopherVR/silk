import type { MobKind, ShotKind } from '../../types.ts';
import { TinSoldier } from './soldier.ts';

/** The Windowsill, in its winter coat. */
export class SnowBobby extends TinSoldier {
  override id: MobKind = 'snowman';
  override name = 'Snow Bobby';
  override hp = 70; override poise = 34; override radius = 30; override speed = 90;
  override sight = 660; override range = 520; override damage = 18; override buttons = 20;
  override windup = 50; override active = 8; override recover = 46;
  override throws: ShotKind = 'snow';
}
