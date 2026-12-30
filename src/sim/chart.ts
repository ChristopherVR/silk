import { dist, segmentDistance } from './math.ts';
import { nearestInside } from './shape.ts';
import type { MobKind } from './types.ts';
import type { Floor, Zone, ZonePlan } from './zone.ts';
import { ZIP_R } from './terrain.ts';

/**
 * For drawing up big places. A chart is open ground ("spots") joined by ways, and everything else is
 * placed by saying which spot it is in and how far from the middle. Scenery is scattered by `dress`,
 * the same way every time, clear of anything that matters.
 */
export type Spots = Record<string, readonly [x: number, y: number, r: number, needs?: string]>;
type Point = { x: number; y: number };
interface Extras {
  /** Square rooms, by name: middle, width, height and skin. */
  rooms?: Record<string, readonly [x: number, y: number, w: number, h: number, skin?: string]>;
  /** What the spots are made of. */
  skins?: Record<string, string>;
  /** Names for places that are not floor themselves. */
  pts?: Record<string, readonly [x: number, y: number]>;
  more?: Floor[];
}
/** Which spot, how far from its middle, who (`lint*3 soldier`), and where the first of them walks to, if they do. */
export type Camp = [spot: string, dx: number, dy: number, who: string, walk?: [dx: number, dy: number]];

const dice = (seed: number) => {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) / 0x7fffff;
  };
};

export function chart(spots: Spots, ways: string[], { rooms = {}, skins = {}, pts = {}, more = [] }: Extras = {}) {
  const named: Spots = {
    ...Object.fromEntries(Object.entries(pts).map(([k, [x, y]]) => [k, [x, y, 0]])),
    ...Object.fromEntries(Object.entries(rooms).map(([k, [x, y, w, h]]) => [k, [x, y, Math.min(w, h) / 2]])),
    ...spots,
  };
  const of = (name: string) => {
    const s = named[name];
    if (!s) throw new Error(`No spot called ${name}`);
    return s;
  };
  const floor: Floor[] = [
    ...Object.values(rooms).map(([x, y, w, h, skin]): Floor => ({ kind: 'rect', x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2, ...(skin ? { skin } : {}) })),
    ...more,
    ...Object.entries(spots).map(([k, [x, y, r, needs]]): Floor => ({ kind: 'circle', x, y, r, ...(needs ? { needs } : {}), ...(skins[k] ? { skin: skins[k] } : {}) })),
    // 'from to halfWidth [flag] [~skin]'
    ...ways.map((w): Floor => {
      const words = w.split(' ');
      const skin = words.find((q) => q.startsWith('~'))?.slice(1);
      const [from, to, r, needs] = words.filter((q) => !q.startsWith('~'));
      const [a, b] = [of(from!), of(to!)];
      return { kind: 'lane', x: a[0], y: a[1], x2: b[0], y2: b[1], r: Number(r), ...(needs ? { needs } : {}), ...(skin ? { skin } : {}) };
    }),
  ];
  const at = (name: string, dx = 0, dy = 0): Point => ({ x: of(name)[0] + dx, y: of(name)[1] + dy });
  return {
    floor,
    at,
    /** The edge of one spot, on the side facing another. */
    rim(from: string, to: string, inset = 20): Point {
      const [a, b] = [of(from), of(to)];
      const d = dist(a[0], a[1], b[0], b[1]);
      return { x: Math.round(a[0] + ((b[0] - a[0]) / d) * (a[2] - inset)), y: Math.round(a[1] + ((b[1] - a[1]) / d) * (a[2] - inset)) };
    },
    arena: (id: string, name: string) => ({ id, x: of(name)[0], y: of(name)[1], r: of(name)[2], ...(of(name)[3] ? { needs: of(name)[3] } : {}) }) as Zone['arenas'][number],
    trail: (names: string): [number, number][] => names.split(' ').map((n) => [of(n)[0], of(n)[1]]),
    camps: (all: Camp[]): Zone['mobs'] => all.flatMap(([spot, dx, dy, who, walk]) => {
      const kinds = who.split(' ').flatMap((w) => {
        const [kind, n] = w.split('*');
        return Array.from({ length: Number(n ?? 1) }, () => kind as MobKind);
      });
      return kinds.map((kind, i) => {
        const [a, d] = [i * 2.4 + 0.6, kinds.length > 1 ? 74 + i * 24 : 0];
        const p = at(spot, dx + Math.round(Math.cos(a) * d), dy + Math.round(Math.sin(a) * d));
        return { kind, ...p, ...(walk && i === 0 ? { walk: at(spot, walk[0], walk[1]) } : {}) };
      });
    }),
  };
}

export interface Dressing {
  seed: number;
  /** What to scatter, and how wide each is at its ordinary size. */
  kinds: [kind: string, r: number][];
  /** Something else to scatter on floors with this skin. */
  by?: Record<string, [kind: string, r: number][]>;
  /** Open floor to each thing, in square units. */
  every: number;
  /** One in this many is a landmark: the same thing, several times the size. */
  big?: number;
}

/** Short rounds among the scenery. Keep the authored sentries on their beats, and leave some at home. */
function patrols(z: ZonePlan, roll: () => number): void {
  z.mobs = z.mobs.map((m, i) => {
    if (m.walk || i % 2 || m.kind === 'sock' || m.kind === 'popper' || m.kind === 'flake') return m;
    const angle = roll() * 2 * Math.PI;
    const length = Math.round(185 + 175 * roll());
    for (let k = 0; k < 5; k++) {
      const a = angle + k * 2.4;
      const x = Math.round(m.x + Math.cos(a) * length);
      const y = Math.round(m.y + Math.sin(a) * length);
      if (z.props.some((p) => segmentDistance(p.x, p.y, m.x, m.y, x, y) < p.r + 46)) continue;
      if (z.lamps.some((p) => segmentDistance(p.x, p.y, m.x, m.y, x, y) < 450)) continue;
      if (z.arenas.some((p) => dist(x, y, p.x, p.y) < p.r + 80)) continue;
      const on = (u: number, v: number) => z.floor.some((f) => {
        if (f.needs) return false;
        const [cx, cy] = nearestInside(f, u, v, 52);
        return Math.abs(cx - u) + Math.abs(cy - v) < 1;
      });
      if (on(x, y) && on((m.x + x) / 2, (m.y + y) / 2) && on((m.x + 3 * x) / 4, (m.y + 3 * y) / 4)
        && on((3 * m.x + x) / 4, (3 * m.y + y) / 4)) return { ...m, walk: { x, y } };
    }
    return m;
  });
}

/** Scenery for the open ground of a place that has everything else already. */
export function dress(z: ZonePlan, o: Dressing): ZonePlan {
  const roll = dice(o.seed);
  const clear: [Point, number][] = [
    ...(z.snags ?? []).flatMap((s): [Point, number][] => [...s.points, ...s.waves.flat()].map((p) => [p, s.kind === 'fight' ? 190 : 125])),
    ...z.lamps.map((p): [Point, number] => [p, 290]), ...z.chests.map((p): [Point, number] => [p, 150]), ...z.switches.map((p): [Point, number] => [p, 190]),
    ...z.exits.map((p): [Point, number] => [p, 210]), ...z.npcs.map((p): [Point, number] => [p, 190]), ...z.mobs.flatMap((m): [Point, number][] => [[m, 70], ...(m.walk ? [[m.walk, 70] as [Point, number]] : [])]),
    ...(z.curios ?? []).flatMap((c): [Point, number][] => [[c, 150], ...(c.then ? [[c.then, 150] as [Point, number]] : [])]),
    ...(z.puzzles ?? []).flatMap((p) => [...p.parts.map((q): [Point, number] => [q, (p.r ?? 60) + 130]), [p.gate, 200] as [Point, number]]),
    ...(z.springs ?? []).flatMap((s): [Point, number][] => [[s, 170], [{ x: s.tx, y: s.ty }, 150]]),
    ...(z.discs ?? []).filter((d) => !d.r0).map((d): [Point, number] => [d, d.r + 20]),
    ...(z.zips ?? []).flatMap((l): [Point, number][] => [[l, ZIP_R + 230], [{ x: l.tx, y: l.ty }, ZIP_R + 230]]),
    ...(z.traps ?? []).map((t): [Point, number] => [t, t.r + 40]),
  ];
  const turning = (z.discs ?? []).filter((d) => d.r0);
  const lines = [...(z.trails ?? []).map((t): [[number, number][], number] => [t, 120]), ...(z.rides ?? []).map((r): [[number, number][], number] => [r.loop ? [...r.stops, r.stops[0]!] : r.stops, r.r + 60]),
    ...(z.snags ?? []).map((s): [[number, number][], number] => [s.points.map((p) => [p.x, p.y]), 105]),
    ...z.mobs.flatMap((m): [[number, number][], number][] => (m.walk ? [[[[m.x, m.y], [m.walk.x, m.walk.y]], 50]] : []))];
  for (const f of z.floor) {
    if (f.needs || f.kind === 'lane' || (f.kind === 'ring' && f.r - f.r0 < 500) || z.arenas.some((a) => f.kind === 'circle' && a.x === f.x && a.y === f.y)) continue;
    const [w, h] = f.kind === 'rect' ? [f.x1 - f.x0, f.y1 - f.y0] : [f.r * 2, f.r * 2];
    if (Math.min(w, h) < 700) continue;
    const [cx, cy] = f.kind === 'rect' ? [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2] : [f.x, f.y];
    const kinds = o.by?.[f.skin ?? ''] ?? o.kinds;
    if (!kinds.length) continue;
    const area = f.kind === 'rect' ? w * h : Math.PI * (f.r ** 2 - (f.kind === 'ring' ? f.r0 ** 2 : 0));
    const want = Math.round(area / o.every);
    for (let n = 0, tries = 0; n < want && tries < want * 20; tries++) {
      const [kind, base] = kinds[Math.floor(roll() * kinds.length)]!;
      const r = Math.round(roll() * (o.big ?? 7) < 1 ? base * (2.2 + roll() * 0.9) : base * (0.9 + roll() * 0.25));
      const [x, y] = [Math.round(cx + (roll() - 0.5) * w), Math.round(cy + (roll() - 0.5) * h)];
      // Room to get by on every side.
      const [ix, iy] = nearestInside(f, x, y, r + 90);
      if (Math.abs(ix - x) + Math.abs(iy - y) > 1) continue;
      if (clear.some(([p, d]) => dist(p.x, p.y, x, y) < d + r) || z.props.some((p) => dist(p.x, p.y, x, y) < p.r + r + 64)) continue;
      if (z.arenas.some((a) => dist(a.x, a.y, x, y) < a.r + r + 90)) continue;
      if (lines.some(([t, wide]) => t.some((q, i) => i > 0 && segmentDistance(x, y, t[i - 1]![0], t[i - 1]![1], q[0], q[1]) < r + wide))) continue;
      if (turning.some((t) => dist(x, y, t.x, t.y) > t.r0! - r - 40 && dist(x, y, t.x, t.y) < t.r + r + 40)) continue;
      if (z.belts?.some((b) => x > b.x0 - r - 60 && x < b.x1 + r + 60 && y > b.y0 - r - 60 && y < b.y1 + r + 60)) continue;
      z.props.push({ kind, x, y, r });
      n++;
    }
  }
  if (z.snags) patrols(z, dice(o.seed + 73));
  return z;
}
