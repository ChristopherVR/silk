import type { MobKind } from '../../types.ts';
import { PegCrab } from './peg.ts';

/** The Drawer and the Machine: shears on legs. All blade in front, all hinge behind. */
export class SnipBeetle extends PegCrab {
  override id: MobKind = 'snip';
  override name = 'Snip Beetle';
  override hp = 66; override poise = 38; override radius = 30; override speed = 120;
  override sight = 430; override range = 130; override damage = 18; override buttons = 18;
  override windup = 32; override active = 9; override recover = 58;

  /** Blades cut. They do not stop anything. */
  override blocks(): boolean {
    return false;
  }
}
