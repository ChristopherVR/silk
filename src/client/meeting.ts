import { confine, type Zone } from '../sim/zone.ts';
import { px, py, toFloor } from './iso.ts';

interface Point { x: number; y: number }

/** The visitor stays put. The host takes one step to make room for both
 * silhouettes. Check the actual floor and the solid houses at the edge of
 * each island before deciding which side of the visitor to stand on. */
export function meet(z: Zone, open: number, host: Point, guest: Point, facing: number, space: number) {
  const across = px(guest.x - host.x, guest.y - host.y);
  const depth = py(guest.x - host.x, guest.y - host.y);
  let best = { x: 0, y: 0, face: facing }, cost = Infinity;
  for (const face of [facing, -facing]) {
    for (const dy of [0, 41, -41, 78, -78]) {
      const [u, v] = toFloor(across - face * space, dy);
      const [x, y] = confine(z, host.x + u, host.y + v, 26, open, null);
      const gap = face * px(guest.x - x, guest.y - y);
      if (gap < 128 || z.props.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 24)) continue;
      const step = Math.hypot(x - host.x, y - host.y);
      const score = step + Math.abs(gap - space) * 4 + Math.abs(py(x - host.x, y - host.y) - depth) * .6 + (face === facing ? 0 : 95);
      if (score < cost) {
        best = { x: x - host.x, y: y - host.y, face };
        cost = score;
      }
    }
  }
  return best;
}

/** Foreground at conversational distance. Even a low chest covering the
 * speaker's glove matters here, as does somebody else's face in the gap. */
export function intervenes(pair: readonly Point[], prop: Point, width: number, top: number): boolean {
  return pair.some(p => prop !== p && prop.y >= p.y && prop.y - p.y < top - 5 && Math.abs(prop.x - p.x) < width / 2 + 45);
}
