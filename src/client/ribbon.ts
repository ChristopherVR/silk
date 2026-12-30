import { clamp } from '../sim/math.ts';
import { ZIP_LAND, type Zip } from '../sim/terrain.ts';
import type { Player } from '../sim/types.ts';

export const POST = 236;
export const SAG = 26;
export const HOOK = 165;

/** Match the curve drawn between the posts. The simulation starts anywhere in
 * reach of a post, so project onto the ribbon before positioning the wheels. */
export function ribbonPose(p: Pick<Player, 'x' | 'y' | 'tx' | 'ty'>, lines: readonly Zip[]) {
  for (const l of lines) {
    const length = Math.hypot(l.tx - l.x, l.ty - l.y);
    if (length < 1) continue;
    const u = (l.tx - l.x) / length, v = (l.ty - l.y) / length;
    const distance = (p.x - l.x) * u + (p.y - l.y) * v;
    const forward = Math.hypot(p.tx - l.tx - u * ZIP_LAND, p.ty - l.ty - v * ZIP_LAND) < 4;
    if (!forward && Math.hypot(p.tx - l.x + u * ZIP_LAND, p.ty - l.y + v * ZIP_LAND) >= 4) continue;
    const exit = clamp((forward ? distance - length : -distance) / ZIP_LAND, 0, 1);
    if (exit > 0) {
      return { x: p.x, y: p.y, lift: (POST - HOOK + 88 * exit) * (1 - exit), exit };
    }
    const t = clamp(distance / length, 0, 1);
    return { x: l.x + (l.tx - l.x) * t, y: l.y + (l.ty - l.y) * t, lift: POST - HOOK - SAG * 4 * t * (1 - t), exit };
  }
}
