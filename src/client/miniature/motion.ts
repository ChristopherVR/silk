import { lineTicks } from '../../sim/story.ts';
import { lerp } from '../../sim/math.ts';
import { articulation, type Shot } from '../stage/plan.ts';
import type { Lens } from './lens.ts';

export type Mark = [number, number, number, number, number, number, number?];

/** The orbit, field of view and focal distance all move with the dolly.
 * A stationary alternative uses the middle of the move. */
export function frame(lens: Lens, shot: Shot, a: Mark, b: Mark = a, progress = shot.p, aperture = 13) {
  const t = shot.calm ? 0.5 : progress;
  const zoom = lerp(a[3], b[3], t);
  lens.aim(
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
    zoom,
    lerp(a[4], b[4], t),
    lerp(a[5], b[5], t),
    zoom * lerp(a[6] ?? 1.16, b[6] ?? 1.16, t),
  );
  lens.aperture = aperture;
}

/** The mouth track has one sample every four ticks. Ease in half a
 * frame early on consonants so a short sound never leaves a frozen jaw. */
export function vowel(shot: Shot, who: string) {
  if (shot.voice !== who) return 0;
  const id = shot.at.line;
  const t = shot.at.progress * lineTicks(id) + 0.45;
  const k = Math.floor(t / 4) * 4;
  return lerp(articulation(id, k), articulation(id, k + 4), (t - k) / 4);
}
