import { clamp } from '../../sim/math.ts';
import type { Shape } from '../../sim/zone.ts';
import { climb, px, py } from '../iso.ts';

/** Corner radius of painted rooms. */
export const CORNER = 26;
const STEP = 12;

/** Distance outside a floor shape; negative inside. */
export function outside(f: Shape, x: number, y: number): number {
  if (f.kind === 'circle') return Math.hypot(x - f.x, y - f.y) - f.r;
  const qx = Math.abs(x - (f.x0 + f.x1) / 2) - (f.x1 - f.x0) / 2 + CORNER;
  const qy = Math.abs(y - (f.y0 + f.y1) / 2) - (f.y1 - f.y0) / 2 + CORNER;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - CORNER;
}

/** One point on the edge of the floor, on the page. `h` is how tall the wall may stand here. */
export interface RimPoint {
  x: number;
  y: number;
  h: number;
  /** Along the edge, in floor units. */
  s: number;
}
export interface Run {
  /** Index of the floor this edge belongs to. */
  floor: number;
  /** true: a back wall. false: the side of the slab, facing us. */
  wall: boolean;
  /** Left to right. */
  pts: RimPoint[];
}

/** Walk once round a shape grown by `g`: position and outward normal, evenly spaced. */
function around(f: Shape, g: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const arc = (x: number, y: number, r: number, from: number, sweep: number) => {
    const n = Math.max(2, Math.ceil((r * sweep) / STEP));
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * sweep;
      out.push([x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
  };
  if (f.kind === 'circle') {
    arc(f.x, f.y, f.r + g, 0, Math.PI * 2);
    return out;
  }
  const corners = [[f.x1 - CORNER, f.y1 - CORNER], [f.x0 + CORNER, f.y1 - CORNER], [f.x0 + CORNER, f.y0 + CORNER], [f.x1 - CORNER, f.y0 + CORNER]] as const;
  corners.forEach(([x, y], i) => {
    arc(x, y, CORNER + g, (i * Math.PI) / 2, Math.PI / 2);
    // Then the straight to the next corner.
    const [tx, ty] = corners[(i + 1) % 4]!;
    const a = ((i + 1) * Math.PI) / 2;
    const [nx, ny] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / STEP));
    for (let k = 0; k < n; k++) out.push([x + ((tx - x) * k) / n + nx * (CORNER + g), y + ((ty - y) * k) / n + ny * (CORNER + g), nx, ny]);
  });
  return out;
}

/**
 * The outline of the joined-up floor, split into back walls and front sides. A wall is as tall as
 * `height` asks unless another piece of floor lies behind it: it never hides anywhere you can stand.
 */
export function rim(floors: Shape[], g: number, height: (floor: number) => number): Run[] {
  const runs: Run[] = [];
  floors.forEach((f, floor) => {
    const loop = around(f, g).map(([x, y, nx, ny]) => {
      const kept = floors.every((o, i) => i === floor || outside(o, x, y) >= g - 1);
      return { x, y, side: !kept ? 0 : nx + ny < -1e-6 ? 1 : -1 };
    });
    const n = loop.length;
    const start = loop.findIndex((p, i) => p.side !== loop[(i + n - 1) % n]!.side);
    if (start < 0) return;
    let run: { x: number; y: number }[] = [];
    const at = (i: number) => loop[(i + n) % n]!;
    for (let k = 0; k < n; k++) {
      const p = loop[(start + k) % n]!;
      const next = loop[(start + k + 1) % n]!;
      run.push(p);
      if (next.side === p.side && k < n - 1) continue;
      // Sides run on a little under whatever they meet, so no light shows between them.
      if (p.side < 0) run = [at(start + k - run.length), ...run, next, at(start + k + 2)];
      if (p.side && run.length > 1) runs.push(finish(run, floor, p.side === 1));
      run = [];
    }
  });

  function finish(line: { x: number; y: number }[], floor: number, wall: boolean): Run {
    const tall = height(floor);
    const room = line.map((p) => {
      if (!wall) return tall;
      for (let up = STEP; up < tall + 40; up += 3) {
        const d = climb(up);
        if (floors.some((o, i) => outside(o, p.x + d, p.y + d) < (i === floor ? g - 1 : g + 14))) return clamp(up - 26, 14, tall);
      }
      return tall;
    });
    // Slope between tall and short instead of stepping, without ever rising above the room there is.
    for (const dir of [1, -1]) {
      for (let i = dir > 0 ? 1 : room.length - 2; i >= 0 && i < room.length; i += dir) room[i] = Math.min(room[i]!, room[i - dir]! + STEP * 1.2);
    }
    let s = 0;
    const pts = line.map((p, i) => {
      if (i) s += Math.hypot(p.x - line[i - 1]!.x, p.y - line[i - 1]!.y);
      return { x: px(p.x, p.y), y: py(p.x, p.y), h: room[i]!, s };
    });
    if (pts[0]!.x > pts.at(-1)!.x) {
      pts.reverse();
      for (const p of pts) p.s = s - p.s;
    }
    return { floor, wall, pts };
  }
  return runs;
}
