import { clamp } from '../sim/math.ts';
import { exitsOf, type Zone } from '../sim/zone.ts';

export interface Source {
  kind: 'lamp' | 'candle' | 'wick' | 'door';
  x: number;
  y: number;
  radius: number;
  gain: number;
}

/** Only actual lamps and openings cast shadows. Hit flashes, player readability fills
 * and attention cues are deliberately too diffuse to move a whole room's shadows. */
export function sources(z: Zone, flags: string[]): Source[] {
  const has = (f: string) => flags.includes(f);
  const lit: Source[] = [];
  for (const l of z.lamps) if (has(`lamp:${l.id}`)) lit.push({ kind: 'lamp', x: l.x, y: l.y, radius: 520, gain: 1 });
  for (const o of z.props) if (o.kind === 'candle') lit.push({ kind: 'candle', x: o.x, y: o.y, radius: 420, gain: 1 });
  for (const o of z.switches) if (o.kind === 'wick' && has(o.sets)) lit.push({ kind: 'wick', x: o.x, y: o.y, radius: 900, gain: 1 });
  for (const e of exitsOf(z, flags)) {
    if (e.art === 'boat' || (e.needs && !e.needs.every(has))) continue;
    lit.push({ kind: 'door', x: e.x, y: e.y, radius: 260, gain: 1 });
  }
  return lit;
}

/** A direction on the turned floor before perspective compression, per unit height.
 * The high window is to the upper left. Local sources take over smoothly. Opposing
 * lamps shorten the shadow and wash it out instead of flipping a full-length cast. */
export function shadowRay(lights: readonly Source[], x: number, y: number, dark: number) {
  let u = 0, v = 0, total = 0;
  for (const l of lights) {
    const dx = x - l.x, dy = y - l.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= l.radius * l.radius) continue;
    const k = 1 - Math.sqrt(d2) / l.radius;
    const weight = k * k * (3 - 2 * k) * l.gain * (l.kind === 'door' ? 0.45 : 1);
    const scale = weight * Math.SQRT1_2 * 1.16 / Math.sqrt(d2 + 62 * 62);
    u += (dx - dy) * scale;
    v += (dx + dy) * scale;
    total += weight;
  }
  const sky = (1 - clamp(total * 1.3, 0, 1)) * (1 - dark * 0.86);
  const divisor = Math.max(1, total + sky);
  u = (u + 0.35 * sky) / divisor;
  v = (v + 0.59 * sky) / divisor;
  const reach = Math.hypot(u, v);
  // A small flame makes a denser umbra than the wide window. Let it
  // read against dark velvet without darkening the sunlit snow.
  const density = 0.43 + 0.11 * Math.min(1, total);
  return { u, v, reach, alpha: clamp(reach * density, 0, 0.48) };
}

/** The dark spot gets broader and fainter as a foot lifts off the floor. */
export function contact(radius: number, lift: number) {
  const k = Math.max(0, lift) / Math.max(40, radius * 1.6);
  return { size: radius * (1.65 + Math.min(0.7, k * 0.35)), alpha: 0.61 / (1 + k * k) };
}

/** Project the local axes after an actor leans or a prop spins. A pixel
 * at (x, y) above the floor lands at (x - y*u, -y*v) in the shadow layer.
 * Pixi measures the angles of its two axes independently. */
export function turnedShadow(angle: number, ray: { u: number; v: number }) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const xx = c - s * ray.u, xy = -s * ray.v;
  const yx = -s - c * ray.u, yy = -c * ray.v;
  return {
    tilt: Math.atan2(xy, xx), rotation: Math.atan2(-yx, yy),
    width: Math.hypot(xx, xy), height: Math.hypot(yx, yy),
  };
}

/** How much of the player's body a foreground object covers. A brim crossing
 * the boots shouldn't make an entire lamp disappear. Both axes are on screen. */
export function cover(width: number, height: number, dx: number, behind: number): number {
  if (behind <= 0) return 0;
  const across = clamp((width / 2 + 26 - Math.abs(dx)) / 44, 0, 1);
  const body = clamp((height - behind - 60) / 62, 0, 1);
  return across * body;
}
