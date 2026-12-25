import type { MobKind } from '../../types.ts';
import { HotKernel } from './popper.ts';

/**  */
export class ColdSnap extends HotKernel {
  override id: MobKind = 'flake';
  override name = 'Cold Snap';
  override hp = 28; override poise = 12; override radius = 24; override speed = 210;
  override sight = 520; override range = 80; override damage = 28; override buttons = 14;
  override windup = 44; override active = 4; override recover = 1;
}
