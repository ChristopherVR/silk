import { TAU } from '../../sim/math.ts';
import { boundsOf, type Shape } from '../../sim/shape.ts';
import type { Spill } from '../../sim/terrain.ts';
import { floorsOf, type Arena, type Floor, type Zone } from '../../sim/zone.ts';
import { ONTO_FLOOR, SQUASH, px, py, toFloor } from '../iso.ts';
import { arenaPaint, stageOf } from './arenas.ts';
import { disc, fill, ringOf, starAt } from './brush.ts';
import { INK, line, pen, type Ctx } from './ink.ts';
import { lookOf } from './looks/index.ts';
import type { Rnd, Skin } from './looks/look.ts';
import { SKINS } from './looks/materials.ts';
import { CORNER, rim, type Run } from './rim.ts';
import { hem, raise } from './walls.ts';
import { detail, hasDepth, rug } from './paint.ts';

/** How far down the side of the floor can be seen. */
const DEPTH = 170;
/** How far a wall, a side or a rim can reach over the edge of the piece it stands in. */
const REACH = 330;

/** Part of the painting, on the page. */
export interface Box { l: number; t: number; r: number; b: number }
const pageBox = (f: Shape): Box => {
  const [x0, y0, x1, y1] = boundsOf(f);
  // A disc is as wide on the page as on the floor; a room is as wide as its corners.
  if (f.kind === 'circle' || f.kind === 'ring') return { l: px(f.x, f.y) - f.r, r: px(f.x, f.y) + f.r, t: py(f.x, f.y) - f.r * SQUASH, b: py(f.x, f.y) + f.r * SQUASH };
  return { l: px(x0, y1), r: px(x1, y0), t: py(x0, y0), b: py(x1, y1) };
};
const meets = (a: Box, b: Box, m = 0) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
/** The whole painting: the floor, its walls and its sides. Far too big to paint at once: see tiles.ts. */
export function groundBox(z: Zone): Box {
  const all = z.floor.map(pageBox);
  return {
    l: Math.floor(Math.min(...all.map((o) => o.l))) - 50, r: Math.ceil(Math.max(...all.map((o) => o.r))) + 50,
    t: Math.floor(Math.min(...all.map((o) => o.t))) - REACH, b: Math.ceil(Math.max(...all.map((o) => o.b))) + DEPTH + 40,
  };
}

/** Loose washes of colour so flats never look like flats. */
function washes(c: Ctx, x: number, y: number, w: number, h: number, n: number, r: Rnd): void {
  for (let i = 0; i < n; i++) {
    const px = x + r() * w;
    const py = y + r() * h;
    const q = 60 + r() * 190;
    const g = c.createRadialGradient(px, py, 0, px, py, q);
    const tint = r() < 0.5 ? '255,236,190' : '52,20,36';
    g.addColorStop(0, `rgba(${tint},${0.05 + r() * 0.08})`);
    g.addColorStop(0.8, `rgba(${tint},.05)`);
    g.addColorStop(1, `rgba(${tint},0)`);
    c.fillStyle = g;
    c.fillRect(px - q, py - q, q * 2, q * 2);
  }
}

/** Add one floor shape, grown by `g`, to a path. */
function shape(p: Path2D, f: Shape, g: number): void {
  if (f.kind === 'rect') p.roundRect(f.x0 - g, f.y0 - g, f.x1 - f.x0 + g * 2, f.y1 - f.y0 + g * 2, CORNER + g);
  else if (f.kind === 'circle') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
  } else if (f.kind === 'ring') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
    // The hole goes round the other way, so that anything lying across it still shows.
    p.moveTo(f.x + f.r0 - g, f.y);
    p.arc(f.x, f.y, f.r0 - g, TAU, 0, true);
  } else {
    // Clockwise, like the others: where two overlap they must agree about which side is in.
    const a = Math.atan2(f.y2 - f.y, f.x2 - f.x);
    p.moveTo(f.x + Math.cos(a + Math.PI / 2) * (f.r + g), f.y + Math.sin(a + Math.PI / 2) * (f.r + g));
    p.arc(f.x, f.y, f.r + g, a + Math.PI / 2, a - Math.PI / 2);
    p.arc(f.x2, f.y2, f.r + g, a - Math.PI / 2, a + Math.PI / 2);
    p.closePath();
  }
}

function paintArena(c: Ctx, a: Arena, trim: string, r: Rnd): void {
  c.save();
  c.translate(a.x, a.y);
  disc(c, 0, 0, a.r + 40, INK);
  disc(c, 0, 0, a.r + 34, '#8d5527');
  disc(c, 0, 0, a.r + 22, trim);
  disc(c, 0, 0, a.r + 5, INK);
  c.beginPath();
  c.arc(0, 0, a.r, 0, TAU);
  c.clip();
  c.save();
  // Turned back to face the camera, so pictures and lettering are the right way up.
  c.rotate(-Math.PI / 4);
  // Stretch the inlay to the exact lip of the playable circle. Keep a quiet
  // central area for tells and let a few strands of the weave catch the light.
  const radius = a.r * 1.014;
  if (!detail(c, 'ring_' + a.id, -radius, -radius, radius * 2, radius * 2)) arenaPaint(a.id)(c, a.r, r);
  c.restore();
  washes(c, -a.r, -a.r, a.r * 2, a.r * 2, 40, r);
  const edge = c.createRadialGradient(0, 0, a.r * 0.72, 0, 0, a.r);
  edge.addColorStop(0, 'rgba(50,20,30,0)');
  edge.addColorStop(1, 'rgba(50,20,30,.29)');
  c.fillStyle = edge;
  c.fillRect(-a.r, -a.r, a.r * 2, a.r * 2);
  c.restore();
}

/** The same dice for the same place, whichever piece of the painting it turns up in. */
const diceAt = (x: number, y: number, salt: number) => pen((((x + 900) * 7919 + (y + 900) * 104_729 + salt * 1_299_709) % 2_147_483_647) + 1);
/** Every cell of a grid that something in the box could reach into. */
function* cells(l: number, t: number, r: number, b: number, n: number, reach: number): Generator<[number, number]> {
  for (let y = Math.floor((t - reach) / n); y * n < b + reach; y++) for (let x = Math.floor((l - reach) / n); x * n < r + reach; x++) yield [x, y];
}

/** Where the ferries go, drawn on the water; and where the trains go, laid over everything. */
function drawRoutes(c: Ctx, zone: Zone, rails: boolean): void {
  const drawn = new Set<string>();
  for (const q of zone.rides ?? []) {
    if (!!q.loop !== rails || drawn.has(String(q.stops))) continue;
    drawn.add(String(q.stops));
    const path = new Path2D();
    q.stops.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (rails) path.closePath();
    c.lineJoin = c.lineCap = 'round';
    const run = (w: number, color: string, dash: number[] = []) => {
      c.setLineDash(dash);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke(path);
      c.setLineDash([]);
    };
    if (!rails) {
      run(120, 'rgba(255,255,255,.13)');
      run(9, 'rgba(255,255,255,.75)', [4, 44]);
      continue;
    }
    c.lineCap = 'butt';
    run(150, 'rgba(20,14,30,.55)');
    run(128, '#8a7a72');
    run(112, INK, [20, 26]);
    run(106, '#8f5a34', [15, 31]);
    // Two rails: a wide line with its middle taken out again would hide the sleepers, so offset them.
    for (const o of [-34, 34]) {
      c.save();
      const pts = q.stops;
      c.beginPath();
      pts.forEach((p, i) => {
        const [a, b] = [pts[(i + pts.length - 1) % pts.length]!, pts[(i + 1) % pts.length]!];
        const [u, v] = [Math.atan2(p[1] - a[1], p[0] - a[0]), Math.atan2(b[1] - p[1], b[0] - p[0])];
        const m = (u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2) + Math.PI / 2;
        const k = o / Math.max(0.4, Math.cos(Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2));
        c.lineTo(p[0] + Math.cos(m) * k, p[1] + Math.sin(m) * k);
      });
      c.closePath();
      c.lineWidth = 13;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 6;
      c.strokeStyle = '#dfe3ea';
      c.stroke();
      c.restore();
    }
  }
}

type Lay = (skin: Skin, near: (x: number, y: number, n: number) => boolean) => void;
const SPILT: Record<Spill['kind'], { edge: string; skin: Skin }> = {
  ice: { edge: '#e8f6fb', skin: SKINS.ice! },
  suds: {
    edge: '#ffffff',
    skin: { tile: 110, paint: (c, n, r) => { fill(c, '#cfeaf0', 0, 0, n, n); for (let i = 0; i < 8; i++) { const [x, y, q] = [r() * n, r() * n, 9 + r() * 18]; disc(c, x, y, q, 'rgba(255,255,255,.7)'); ringOf(c, x, y, q, 2.5, 'rgba(110,170,190,.6)'); } } },
  },
  honey: { edge: '#a8620c', skin: { tile: 160, paint: (c, n, r) => { fill(c, '#e8a01c', 0, 0, n, n); for (let i = 0; i < 3; i++) disc(c, r() * n, r() * n, 18 + r() * 26, 'rgba(255,214,110,.5)'); line(c, [[20, 40 + r() * 80], [70, 30 + r() * 80]], 9, 'rgba(255,246,206,.75)'); } } },
  jam: { edge: '#5a0f22', skin: { tile: 150, paint: (c, n, r) => { fill(c, '#a8203c', 0, 0, n, n); for (let i = 0; i < 6; i++) disc(c, r() * n, r() * n, 5 + r() * 5, '#e8c07a'); disc(c, r() * n, r() * n, 26, 'rgba(230,80,100,.5)'); line(c, [[20, 40 + r() * 60], [60, 34 + r() * 60]], 8, 'rgba(255,220,226,.65)'); } } },
  drift: { edge: '#b9d4e6', skin: { tile: 180, paint: (c, n, r) => { fill(c, '#ffffff', 0, 0, n, n); for (let i = 0; i < 4; i++) { const [x, y] = [r() * n, r() * n]; line(c, [[x - 30, y + 8], [x, y - 10], [x + 30, y + 8]], 11, 'rgba(170,202,224,.45)'); } } } },
};
function drawSpill(c: Ctx, q: Spill, lay: Lay, touches: (all: Shape[]) => (x: number, y: number, n: number) => boolean): void {
  const { edge, skin } = SPILT[q.kind];
  // Lumpy round the rim, the same lumps every time. What you see is a little more than what you feel.
  const p = new Path2D();
  shape(p, q.at, 8);
  const [x0, y0, x1, y1] = boundsOf(q.at);
  const r = diceAt(Math.round(x0), Math.round(y0), 5);
  const lumps = Math.round((x1 - x0 + y1 - y0) / 110);
  for (let i = 0; i < lumps && q.at.kind === 'circle'; i++) {
    const [a, s] = [((i + r() * 0.6) / lumps) * TAU, 34 + r() * 40];
    const [x, y] = [q.at.x + Math.cos(a) * (q.at.r - s * 0.45), q.at.y + Math.sin(a) * (q.at.r - s * 0.45)];
    p.moveTo(x + s, y);
    p.arc(x, y, s, 0, TAU);
  }
  c.save();
  c.lineJoin = 'round';
  c.lineWidth = 26;
  c.strokeStyle = edge;
  c.stroke(p);
  c.clip(p);
  lay(skin, touches([q.at]));
  c.restore();
}

/** What a trap looks like when it is minding its own business. */
function drawPlateOf(c: Ctx, t: NonNullable<Zone['traps']>[number]): void {
  c.save();
  c.translate(t.x, t.y);
  if (t.kind === 'burner') {
    disc(c, 0, 0, t.r + 12, '#8a8a96');
    disc(c, 0, 0, t.r + 2, INK);
    for (let q = t.r - 14; q > 20; q -= 34) ringOf(c, 0, 0, q, 17, '#7a2a1c');
    for (let q = t.r - 14; q > 20; q -= 34) ringOf(c, 0, 0, q, 6, '#c8482a');
  } else if (t.kind === 'steam') {
    disc(c, 0, 0, t.r * 0.62 + 8, INK);
    disc(c, 0, 0, t.r * 0.62, '#8d95a0');
    for (let i = -2; i < 3; i++) line(c, [[-t.r * 0.4, i * 22], [t.r * 0.4, i * 22]], 10);
  } else if (t.kind === 'press') {
    const q = t.r * 0.86;
    c.lineWidth = 26;
    c.strokeStyle = INK;
    c.strokeRect(-q, -q, q * 2, q * 2);
    c.setLineDash([40, 30]);
    c.lineWidth = 14;
    c.strokeStyle = '#f2c230';
    c.strokeRect(-q, -q, q * 2, q * 2);
    c.setLineDash([]);
  } else {
    // Splinters from the last one.
    for (let i = 0; i < 7; i++) line(c, [[Math.cos(i * 0.9) * 30, Math.sin(i * 0.9) * 30], [Math.cos(i * 0.9) * (54 + (i % 3) * 14), Math.sin(i * 0.9) * (54 + (i % 3) * 14)]], 9, '#8fc4dc');
  }
  c.restore();
}

/** The dark a long way under the floor: a square that repeats. `near` is the clearer, closer layer. */
export const DEEP = 1024;
export function drawDeep(c: Ctx, zone: Zone, near: boolean): void {
  const look = lookOf(zone);
  const r = pen(near ? 91 : 17);
  /** Draw something near an edge again on the far side, so the seams never show. */
  const wrapped = (x: number, y: number, k: number, seed: number, draw: (r: Rnd) => void) => {
    for (const dx of [-DEEP, 0, DEEP]) {
      for (const dy of [-DEEP, 0, DEEP]) {
        c.save();
        c.translate(x + dx, y + dy);
        c.scale(k, k * SQUASH);
        draw(pen(seed));
        c.restore();
      }
    }
  };
  if (!near) {
    if (detail(c, 'below_' + zone.theme, 0, 0, DEEP, DEEP)) {
      // Atmospheric colour holds the resting plane apart from the distant one.
      const mist = zone.theme === 'sill' ? '#9baad64d' : zone.theme === 'laundry' ? '#2c73995e'
        : zone.theme === 'drawer' ? '#30111b69' : '#180f2487';
      fill(c, mist, 0, 0, DEEP, DEEP);
      return;
    }
    fill(c, look.void, 0, 0, DEEP, DEEP);
    if (look.under) {
      // Its own squares, made to fit an even number of times.
      const { tile, paint } = look.under;
      const many = Math.max(2, Math.round(DEEP / tile / 2) * 2);
      for (let iy = 0; iy < many; iy++) for (let ix = 0; ix < many; ix++) {
        c.save();
        c.translate((ix * DEEP) / many, (iy * DEEP) / many);
        c.beginPath();
        c.rect(0, 0, DEEP / many + 0.5, DEEP / many + 0.5);
        c.clip();
        c.scale(DEEP / many / tile, DEEP / many / tile);
        paint(c, tile, pen(ix * 7919 + iy * 104_729 + 3), ix, iy);
        c.restore();
      }
    } else for (let i = 0; i < 9; i++) {
      const q = 170 + r() * 190;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, q);
      const color = (look.deep ?? look.drape)[i % 2]!;
      g.addColorStop(0, color);
      g.addColorStop(1, `${color}00`);
      wrapped(r() * DEEP, r() * DEEP, 1, 1, () => {
        c.fillStyle = g;
        c.fillRect(-q, -q, q * 2, q * 2);
      });
    }
  }
  for (let i = 0; i < (near ? 9 : look.under ? 0 : 14); i++) wrapped(r() * DEEP, r() * DEEP, near ? 1.9 : 1.1, i + 40, (q) => look.beyond(c, q));
}

/** The edges of the floor as they stand with these doors open. Worked out once: big places have a lot of edge. */
export interface Edges { floors: Floor[]; runs: (Run & { box: Box })[] }
const worked = new Map<string, Edges>();
export function edges(zone: Zone, open: number): Edges {
  const key = `${zone.id}:${open}`;
  const old = worked.get(key);
  if (old) return old;
  const look = lookOf(zone);
  const floors = floorsOf(zone, open);
  const runs = rim(floors, 20, (i) => {
    const f = floors[i]!;
    return look.wall ? look.height(f, zone, ringIn(zone, f)) : 0;
  }).map((run) => {
    const [xs, ys] = [run.pts.map((p) => p.x), run.pts.map((p) => p.y)];
    return { ...run, box: { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) } };
  });
  // Far things first: a side can hang in front of the room below it, never over its floor.
  runs.sort((a, b) => a.pts[0]!.y - b.pts[0]!.y);
  if (worked.size > 3) worked.clear();
  worked.set(key, { floors, runs });
  return { floors, runs };
}
const ringIn = (zone: Zone, f: Floor) => (f.kind === 'circle' ? zone.arenas.find((a) => a.x === f.x && a.y === f.y) : undefined);

/** Paint whatever part of a zone shows in `box`, as the camera sees it. Outside the floor stays clear. Neighbouring pieces match. */
export function drawGround(c: Ctx, zone: Zone, open: number, box: Box = groundBox(zone)): void {
  const look = lookOf(zone);
  const salt = zone.id.length * 37 + 42;
  const all = edges(zone, open);
  const runs = all.runs.filter((q) => meets(q.box, box, REACH));
  // Paths first, so that they run up to a room and not across it.
  const floors = all.floors.filter((f) => meets(pageBox(f), box, 120)).sort((a, b) => Number(b.kind === 'lane') - Number(a.kind === 'lane'));
  const corners = [toFloor(box.l, box.t), toFloor(box.r, box.t), toFloor(box.l, box.b), toFloor(box.r, box.b)];
  const [l, right] = [Math.min(...corners.map((p) => p[0])), Math.max(...corners.map((p) => p[0]))];
  const [t, b] = [Math.min(...corners.map((p) => p[1])), Math.max(...corners.map((p) => p[1]))];
  /** Is this bit of floor, `m` across, anywhere in the piece? */
  const shows = (x: number, y: number, m: number) => {
    const [sx, sy] = [px(x, y), py(x, y)];
    return sx > box.l - m && sx < box.r + m && sy > box.t - m && sy < box.b + m;
  };
  const inView = (q: [number, number, number, number], m = 80) => q[2] > l - m && q[0] < right + m && q[3] > t - m && q[1] < b + m;
  /** One material, over whatever is clipped. */
  const lay = (skin: Skin, near: (x: number, y: number, n: number) => boolean) => {
    const n = skin.tile;
    for (const [ix, iy] of cells(l, t, right, b, n, 0)) {
      if (!shows((ix + 0.5) * n, (iy + 0.5) * n, n * 0.75) || !near(ix * n, iy * n, n)) continue;
      c.save();
      c.translate(ix * n, iy * n);
      c.beginPath();
      // A hair bigger than its place, so that no seam shows between one and the next.
      c.rect(0, 0, n + 2, n + 2);
      c.clip();
      c.scale((n + 2) / n, (n + 2) / n);
      skin.paint(c, n, pen(((ix + 500) * 7919 + (iy + 500) * 104_729) % 1_000_003), ix + 1000, iy + 1000);
      c.restore();
    }
  };
  const grown = (g: number, of: Shape[] = floors) => {
    const p = new Path2D();
    for (const f of of) shape(p, f, g);
    return p;
  };
  /** Draw on the floor itself, sunk this far down the page. */
  const onFloor = (draw: () => void, down = 0) => {
    c.save();
    c.translate(0, down);
    c.transform(...ONTO_FLOOR);
    draw();
    c.restore();
  };

  if (look.under && look.afloat) onFloor(() => {
    // The wash below the floating platforms is visible through the foam.
    if (!hasDepth(zone.theme)) lay(look.under!, () => true);
    for (const [x, y] of cells(l, t, right, b, 420, 180)) {
      const r = diceAt(x, y, salt + 1);
      const [ax, ay] = [(x + r()) * 420, (y + r()) * 420];
      if (!shows(ax, ay, 200)) continue;
      c.save();
      c.translate(ax, ay);
      look.beyond(c, r);
      c.restore();
    }
  });
  if (zone.rides) onFloor(() => drawRoutes(c, zone, false));
  if (!floors.length && !runs.length) return;

  if (look.side) {
    // The floor is a slab with a side you can see.
    const [thick, side] = look.side;
    onFloor(() => {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fill(grown(24));
    }, thick + 16);
    for (let k = thick; k > 0; k -= 10) onFloor(() => {
      c.fillStyle = side;
      c.fill(grown(18));
    }, k);
  } else if (!look.afloat) for (const run of runs) if (!run.wall) hem(c, run, look.drape, DEPTH, box);

  c.save();
  c.transform(...ONTO_FLOOR);
  for (const [g, color] of look.rims ?? [[20, INK], [14, look.trim], [5, INK]] as [number, string][]) {
    c.fillStyle = color;
    c.fill(grown(g));
  }
  c.save();
  c.clip(grown(0));
  const touches = (of: Shape[]) => {
    const boxes = of.map(boundsOf);
    return (x: number, y: number, n: number) => boxes.some((o) => o[2] > x && o[0] < x + n && o[3] > y && o[1] < y + n);
  };
  // Whatever comes later in the list lies on top, with a hem.
  const skinOf = (f: Floor) => `${f.kind === 'lane' ? 'a' : 'b'}:${f.skin && SKINS[f.skin] ? f.skin : ''}`;
  const names = [...new Set(floors.map(skinOf))];
  for (const name of names) {
    const of = floors.filter((f) => skinOf(f) === name);
    c.save();
    if (names.length > 1) {
      c.fillStyle = 'rgba(29,20,16,.5)';
      c.fill(grown(7, of));
      c.clip(grown(0, of));
    }
    lay(SKINS[name.slice(2)] ?? look.skin, touches(of));
    c.restore();
  }
  for (const q of zone.spills ?? []) if (inView(boundsOf(q.at))) drawSpill(c, q, lay, touches);
  look.dress(c, zone);
  for (const q of zone.traps ?? []) if (inView([q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r])) drawPlateOf(c, q);
  for (const [x, y] of cells(l, t, right, b, 640, 340)) {
    const r = diceAt(x, y, salt + 2);
    if (r() > 0.6) continue;
    const [ax, ay] = [(x + r()) * 640, (y + r()) * 640];
    if (!shows(ax, ay, 340)) continue;
    c.save();
    c.translate(ax, ay);
    // Facing the camera, more or less.
    c.rotate(-Math.PI / 4 + (r() - 0.5) * 1.2);
    look.mark(c, r, 90 + r() * 110);
    c.restore();
  }
  // Where everybody walks: the pile worn flat, and the odd dropped stitch to follow.
  c.lineCap = c.lineJoin = 'round';
  for (const trail of zone.trails ?? []) {
    const path = new Path2D();
    trail.forEach(([x, y], i) => {
      const [x0, y0] = trail[i - 1] ?? [x, y];
      // A little out of true, as paths are.
      if (i) path.quadraticCurveTo((x0 + x) / 2 + (y - y0) * 0.035, (y0 + y) / 2 - (x - x0) * 0.035, x, y);
      else path.moveTo(x, y);
    });
    const [worn, stitch] = look.worn;
    for (const wide of [131, 83]) {
      c.lineWidth = wide;
      c.strokeStyle = worn;
      c.stroke(path);
    }
    c.setLineDash([25, 56]);
    c.lineWidth = 5;
    c.strokeStyle = stitch;
    c.stroke(path);
    c.setLineDash([]);
  }
  for (const [x, y] of cells(l, t, right, b, 400, 250)) if (shows((x + 0.5) * 400, (y + 0.5) * 400, 540)) washes(c, x * 400, y * 400, 400, 400, 5, diceAt(x, y, salt + 3));
  for (const s of zone.snags ?? []) {
    if (s.kind !== 'fight') continue;
    const q = s.points[0]!;
    if (!shows(q.x, q.y, 300)) continue;
    rug(c, zone.id === 'floor' || zone.id === 'musicbox' ? 'moon' : 'tulip', q.x, q.y, 226);
  }
  for (const q of zone.lamps) {
    if (!shows(q.x, q.y, 340)) continue;
    const name = zone.id === 'musicbox' || zone.id === 'floor' ? 'moon' : zone.id === 'laundry' || zone.id === 'pantry' ? 'crochet' : 'oak';
    rug(c, name, q.x, q.y, zone.id === 'quilt' ? 144 : q.id === 'drawer' ? 279 : 217);
  }
  c.restore();
  // Nobody gets to see a room behind a wall until the wall is down.
  const arenas = zone.arenas.filter((a) => floors.some((f) => ringIn(zone, f) === a));
  for (const a of arenas) {
    paintArena(c, a, look.trim, pen(Math.abs(Math.round(a.x * 31 + a.y)) + salt));
    // Lay the path back over the rim, so that it reads as a doorway.
    for (const f of floors) {
      if (f.kind === 'circle' || f.kind === 'ring') continue;
      const [cx, cy] = f.kind === 'rect' ? [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2] : [(f.x + f.x2) / 2, (f.y + f.y2) / 2];
      const ends = f.kind === 'lane' ? [[f.x, f.y], [f.x2, f.y2]] : f.y1 - f.y0 > f.x1 - f.x0 ? [[cx, f.y0], [cx, f.y1]] : [[f.x0, cy], [f.x1, cy]];
      const wide = f.kind === 'lane' ? f.r : Math.min(f.x1 - f.x0, f.y1 - f.y0) / 2;
      const [ex, ey] = ends.reduce((p, q) => (Math.hypot(q[0]! - a.x, q[1]! - a.y) < Math.hypot(p[0]! - a.x, p[1]! - a.y) ? q : p)) as [number, number];
      const d = Math.hypot(ex - a.x, ey - a.y);
      if (d > a.r + 60 || d < a.r - 330) continue;
      c.save();
      c.translate(a.x, a.y);
      c.rotate(Math.atan2(cy - a.y, cx - a.x));
      c.beginPath();
      c.rect(a.r - 24, -wide, 90, wide * 2);
      c.clip();
      fill(c, look.trim, a.r - 24, -wide, 90, wide * 2);
      for (let x = a.r - 20; x < a.r + 70; x += 18) line(c, [[x, -wide], [x, wide]], 4, 'rgba(40,18,20,.35)');
      c.restore();
    }
  }
  if (zone.rides) drawRoutes(c, zone, true);
  c.restore();

  // Brass piping follows the outer silhouette only. Room joins and open doors stay clear.
  if (!look.afloat) for (const run of runs) {
    if (run.wall || run.pts.length < 3) continue;
    const hemline = new Path2D();
    run.pts.forEach((p, i) => i ? hemline.lineTo(p.x, p.y) : hemline.moveTo(p.x, p.y));
    c.save();
    c.lineJoin = c.lineCap = 'round';
    for (const [width, shade] of [[13, '#351622ad'], [8, '#c48642'], [3, '#f2c479']] as const) {
      c.lineWidth = width;
      c.strokeStyle = shade;
      c.stroke(hemline);
    }
    c.translate(0, -11);
    c.setLineDash([10, 9]);
    c.strokeStyle = '#ffe4aa9e';
    c.lineWidth = 2.5;
    c.stroke(hemline);
    c.restore();
  }

  const walls = runs.filter((q) => q.wall && q.pts.some((p) => p.h > 0));
  if (!walls.length || !look.wall) return;
  // The floor darkens where it meets a wall.
  c.save();
  const onPage = new Path2D();
  onPage.addPath(grown(4), new DOMMatrix([...ONTO_FLOOR]));
  c.clip(onPage);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = 'rgba(40,12,36,.055)';
  const feet = new Path2D();
  for (const run of walls) run.pts.forEach((p, i) => (i ? feet.lineTo(p.x, p.y) : feet.moveTo(p.x, p.y)));
  for (const width of [170, 145, 120, 96, 74, 54, 36, 20]) {
    c.lineWidth = width;
    c.stroke(feet);
  }
  c.restore();
  for (const run of walls) {
    const arena = ringIn(zone, all.floors[run.floor]!);
    raise(c, run, (arena && stageOf(arena.id)) ?? look.wall, look.trim, run.floor + 1, box);
  }
}

/** A turning floor, seen from straight above: the renderer squashes and spins it. Origin at its middle. */
export function drawDisc(c: Ctx, R: number): void {
  disc(c, 0, 0, R - 8, 'rgba(255,236,200,.13)');
  const teeth = Math.max(16, Math.round(R / 14));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU;
    line(c, [[Math.cos(a) * (R - 34), Math.sin(a) * (R - 34)], [Math.cos(a) * (R - 12), Math.sin(a) * (R - 12)]], 9, 'rgba(91,38,56,.55)');
  }
  ringOf(c, 0, 0, R - 8, 10, INK);
  ringOf(c, 0, 0, R - 8, 4, '#e8bd6a');
  ringOf(c, 0, 0, R - 40, 4, 'rgba(91,38,56,.5)');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    c.save();
    c.rotate(a);
    line(c, [[R * 0.32, 0], [R * 0.72, 0]], 12, 'rgba(91,38,56,.34)');
    starAt(c, R * 0.76, 0, 20, 'rgba(232,189,106,.9)');
    c.restore();
  }
}
