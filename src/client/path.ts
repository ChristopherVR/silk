import { PLAYER } from '../sim/data.ts';
import { dist } from '../sim/math.ts';
import { boundsOf, nearestInside, type Shape } from '../sim/shape.ts';
import { floorsOf, type Zone } from '../sim/zone.ts';

export interface Point { x: number; y: number }
export const apart = (a: Point, b: Point) => dist(a.x, a.y, b.x, b.y);
export interface Crossing {
  via: 'ribbon' | 'spring' | 'boat' | 'train' | 'ferry';
  from: Point;
  to: Point;
}
export interface Route {
  steps: Point[];
  /** First change of transport. Never draw a line walking across a gap. */
  crossing?: Crossing;
}

const CELL = 48;
const R = PLAYER.radius + 7;
const FLOOR = 14;
const TRAIL = 9;
const MAX_AREA = 320_000;

/** A min heap of cells. Pushing a shorter distance leaves a stale entry that is skipped on pop. */
class Frontier {
  private cells: number[] = [];
  private costs: number[] = [];

  push(id: number, cost: number): void {
    let i = this.cells.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.costs[parent]! <= cost) break;
      this.cells[i] = this.cells[parent]!;
      this.costs[i] = this.costs[parent]!;
      i = parent;
    }
    this.cells[i] = id;
    this.costs[i] = cost;
  }

  pop(): number {
    const top = this.cells[0] ?? -1;
    const cell = this.cells.pop(), cost = this.costs.pop();
    const n = this.cells.length;
    if (!n) return top;
    let i = 0;
    while (2 * i + 1 < n) {
      let j = 2 * i + 1;
      if (j + 1 < n && this.costs[j + 1]! < this.costs[j]!) j++;
      if (this.costs[j]! >= cost!) break;
      this.cells[i] = this.cells[j]!;
      this.costs[i] = this.costs[j]!;
      i = j;
    }
    this.cells[i] = cell!;
    this.costs[i] = cost!;
    return top;
  }
}

/**
 * A reverse shortest-path field. Walking to a different part of the room, turning round or
 * returning from a side trip only needs a lookup. Rebuild when the destination or floor changes.
 * Painted trails cost less, but opening a shortcut lets the guiding thread take it.
 */
export class Paths {
  private readonly l: number;
  private readonly t: number;
  private readonly width: number;
  private readonly cost: Uint8Array;
  private readonly next: Int32Array;
  private readonly moves: number[];
  private readonly links = new Map<number, { from: number; crossing: Crossing; cost: number }[]>();
  private readonly boarding = new Map<number, Crossing>();
  private target?: Point;

  constructor(z: Zone, open: number) {
    const floors = floorsOf(z, open);
    const bounds = floors.map(boundsOf);
    this.l = Math.floor(Math.min(...bounds.map((b) => b[0])) / CELL) - 2;
    this.t = Math.floor(Math.min(...bounds.map((b) => b[1])) / CELL) - 2;
    this.width = 3 + Math.ceil(Math.max(...bounds.map((b) => b[2])) / CELL) - this.l;
    const w = this.width;
    this.moves = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
    const height = 3 + Math.ceil(Math.max(...bounds.map((b) => b[3])) / CELL) - this.t;
    const area = height * this.width;
    // Unknown packs can have a very large or empty page.
    this.cost = new Uint8Array(area > 0 && area <= MAX_AREA ? area : 0);
    this.next = new Int32Array(this.cost.length);
    if (!this.cost.length) return;
    for (const f of floors) this.fill(f, FLOOR);
    for (const b of z.blinks ?? []) this.fill(b.at, FLOOR);
    for (const path of z.trails ?? []) {
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1]!, [x2, y2] = path[i]!;
        this.fill({ kind: 'lane', x, y, x2, y2, r: 116 }, TRAIL, true);
      }
    }
    for (const f of floors) if (f.needs?.startsWith('snag:')) this.fill(f, 7, true);
    for (const p of z.props) this.fill({ kind: 'circle', x: p.x, y: p.y, r: p.r + R + 8 }, 0);
    for (const zip of z.zips ?? []) {
      const to = { x: zip.tx, y: zip.ty };
      this.link('ribbon', zip, to, 0.35);
      this.link('ribbon', to, zip, 0.35);
    }
    for (const s of z.springs ?? []) this.link('spring', s, { x: s.tx, y: s.ty }, 0.55);
    for (const boat of z.exits) {
      if (boat.to !== z.id || !boat.lamp) continue;
      const dock = z.lamps.find((p) => p.id === boat.lamp);
      if (dock) this.link('boat', boat, dock, 1);
    }
    for (const r of z.rides ?? []) {
      if (r.loop || r.hits) continue;
      for (let i = 1; i < r.stops.length; i++) {
        const [x, y] = r.stops[i - 1]!, [tx, ty] = r.stops[i]!;
        this.link('ferry', { x, y }, { x: tx, y: ty }, 1.35);
        this.link('ferry', { x: tx, y: ty }, { x, y }, 1.35);
      }
    }
    // Only the trucks can cross the two breaks in the attic track. It is a one-way circuit.
    if (z.id === 'attic') {
      this.link('train', { x: -1800, y: -760 }, { x: -1800, y: -2510 }, 1.2);
      this.link('train', { x: 1800, y: -2510 }, { x: 1800, y: -760 }, 1.2);
    }
  }

  private fill(s: Shape, value: number, over = false): void {
    const [l, t, r, b] = boundsOf(s);
    const inset = value === FLOOR ? R : 0;
    const x0 = Math.max(Math.ceil(l / CELL), this.l + 1);
    const y0 = Math.max(Math.ceil(t / CELL), this.t + 1);
    const x1 = Math.min(Math.floor(r / CELL), this.l + this.width - 2);
    const y1 = Math.min(Math.floor(b / CELL), this.t + this.cost.length / this.width - 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = x - this.l + (y - this.t) * this.width;
      if (over && !this.cost[k]) continue;
      const [cx, cy] = nearestInside(s, x * CELL, y * CELL, inset);
      if (Math.abs(cx - x * CELL) + Math.abs(cy - y * CELL) < 0.1) this.cost[k] = value;
    }
  }

  private point(k: number): Point {
    return { x: (k % this.width + this.l) * CELL, y: (Math.floor(k / this.width) + this.t) * CELL };
  }

  /** Find a nearby safe tile. For ferries the stop can be a little way off the bank. */
  private cell(p: Point, reachable = false): number {
    const cx = Math.round(p.x / CELL) - this.l, cy = Math.round(p.y / CELL) - this.t;
    let best = -1, d = 226;
    for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) {
      const k = x + this.width * y;
      if (x < 0 || x >= this.width || !this.cost[k] || (reachable && this.next[k]! < 0)) continue;
      const length = apart(this.point(k), p);
      if (length < d) { best = k; d = length; }
    }
    return best;
  }

  private link(via: Crossing['via'], from: Point, to: Point, price: number): void {
    const a = this.cell(from), b = this.cell(to);
    if (a < 0 || b < 0 || a === b) return;
    const items = this.links.get(b) ?? [];
    if (items.some(q => q.from === a && q.crossing.via === via)) return;
    const crossing = { via, from, to };
    items.push({ from: a, crossing, cost: Math.ceil(price * apart(from, to) * FLOOR / CELL) });
    this.links.set(b, items);
  }

  /** The two neighbouring squares must be open to walk through a corner. */
  private step(k: number, i: number): number {
    const n = k + this.moves[i]!;
    if (!this.cost[n]) return -1;
    if (i >= 4 && (!this.cost[k + (i % 2 ? 1 : -1)] || !this.cost[k + (i < 6 ? -this.width : this.width)])) return -1;
    return n;
  }

  /** A nearby lamp, patrolling guard or button may be on the other side of a prop.
   * Search just this patch of cloth without disturbing the route back to the main story. */
  local(start: Point, target: Point): Point[] {
    const d = apart(start, target);
    if (d <= CELL) return [target];
    let straight = true;
    for (let k = CELL * 0.5; k < d; k += CELL * 0.5) {
      const x = Math.round((start.x + (target.x - start.x) * k / d) / CELL) - this.l;
      const y = Math.round((start.y + (target.y - start.y) * k / d) / CELL) - this.t;
      if (!this.cost[x + y * this.width]) { straight = false; break; }
    }
    if (straight) return [target];
    const a = this.cell(start), b = this.cell(target);
    if (a < 0 || b < 0) return [];
    const q = new Frontier();
    q.push(a, 0);
    const prior = new Map([[a, -1]]);
    const walk = new Map([[a, 0]]);
    const settled = new Set<number>();
    for (let k = q.pop(); k !== -1 && settled.size < 512; k = q.pop()) {
      if (k === b) {
        const path = [target];
        for (let j = prior.get(k)!; j > -1 && j !== a; j = prior.get(j)!) path.push(this.point(j));
        return path.reverse();
      }
      if (settled.has(k)) continue;
      settled.add(k);
      for (let i = 0; i < 8; i++) {
        const n = this.step(k, i);
        if (n < 0 || settled.has(n)) continue;
        const length = walk.get(k)! + (i < 4 ? CELL : CELL * Math.SQRT2);
        if (length >= (walk.get(n) ?? Infinity)) continue;
        const cost = length + apart(this.point(n), target);
        if (cost > d * 1.6 + 180) continue;
        prior.set(n, k);
        walk.set(n, length);
        q.push(n, cost);
      }
    }
    return [];
  }

  private routeTo(p: Point): void {
    this.target = p;
    this.next.fill(-1);
    this.boarding.clear();
    const dest = this.cell(p);
    if (dest < 0) return;
    const best = new Float64Array(this.cost.length).fill(Infinity);
    const done = new Uint8Array(this.cost.length);
    const q = new Frontier();
    best[dest] = 0;
    this.next[dest] = dest;
    q.push(dest, 0);
    for (let k = q.pop(); k !== -1; k = q.pop()) {
      if (done[k]) continue;
      done[k] = 1;
      for (let i = 0; i < 8; i++) {
        const n = this.step(k, i);
        if (n < 0 || done[n]) continue;
        const price = best[k]! + this.cost[n]! * (i < 4 ? 1 : Math.SQRT2);
        if (best[n]! <= price) continue;
        best[n] = price;
        this.next[n] = k;
        q.push(n, price);
      }
      const links = this.links.get(k);
      if (links) for (const line of links) {
        const n = line.from;
        const price = best[k]! + line.cost;
        if (best[n]! <= price) continue;
        best[n] = price;
        this.next[n] = k;
        this.boarding.set(n, line.crossing);
        q.push(n, price);
      }
    }
  }

  /** Trace as far as requested, ending at a dock when the next move requires transport. */
  from(start: Point, target: Point, limit = 2400): Route {
    if (!this.target || this.target.x !== target.x || this.target.y !== target.y) this.routeTo(target);
    const steps: Point[] = [];
    let k = this.cell(start, true);
    let prev = start;
    while (k >= 0 && limit > 0) {
      const n = this.next[k]!;
      const here = this.point(k);
      const link = this.boarding.get(k);
      const crossing = link && this.links.get(n)?.some((l) => l.crossing === link) ? link : undefined;
      if (n === k || crossing) {
        const at = crossing ? (crossing.via === 'ferry' ? here : crossing.from) : target;
        steps.push({ x: at.x, y: at.y });
        return { steps, crossing };
      }
      limit -= apart(here, prev);
      if (apart(start, here) > CELL * 0.8) steps.push(here);
      prev = here;
      k = n;
    }
    return { steps };
  }
}
