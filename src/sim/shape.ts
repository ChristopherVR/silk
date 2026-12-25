import { clamp, dist } from './math.ts';

export type Shape =
  | { kind: 'rect'; x0: number; y0: number; x1: number; y1: number }
  | { kind: 'circle'; x: number; y: number; r: number }
  /** A path with round ends, from x, y to x2, y2 and `r` to either side. */
  | { kind: 'lane'; x: number; y: number; x2: number; y2: number; r: number }
  /** A band round x, y, from `r0` out to `r`. */
  | { kind: 'ring'; x: number; y: number; r: number; r0: number };

/** [left, top, right, bottom] */
export function boundsOf(s: Shape): [number, number, number, number] {
  if (s.kind === 'rect') return [s.x0, s.y0, s.x1, s.y1];
  if (s.kind === 'circle' || s.kind === 'ring') return [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r];
  return [Math.min(s.x, s.x2) - s.r, Math.min(s.y, s.y2) - s.r, Math.max(s.x, s.x2) + s.r, Math.max(s.y, s.y2) + s.r];
}

/** Closest spot to x, y at least `r` inside the edge. */
export function nearestInside(s: Shape, x: number, y: number, r: number): [number, number] {
  if (s.kind === 'rect') return [clamp(x, s.x0 + r, s.x1 - r), clamp(y, s.y0 + r, s.y1 - r)];
  if (s.kind === 'ring') {
    const d = dist(x, y, s.x, s.y);
    const k = clamp(d, s.r0 + r, s.r - r);
    return k === d ? [x, y] : d < 0.01 ? [s.x + k, s.y] : [s.x + ((x - s.x) / d) * k, s.y + ((y - s.y) / d) * k];
  }
  let [cx, cy] = [s.x, s.y];
  if (s.kind === 'lane') {
    const [lx, ly] = [s.x2 - s.x, s.y2 - s.y];
    const k = clamp(((x - s.x) * lx + (y - s.y) * ly) / Math.max(1, lx * lx + ly * ly), 0, 1);
    cx += lx * k;
    cy += ly * k;
  }
  const d = dist(x, y, cx, cy);
  const max = s.r - r;
  return d <= max ? [x, y] : [cx + ((x - cx) / d) * max, cy + ((y - cy) / d) * max];
}
