import type { Player } from '../sim/types.ts';
import { exitsOf, floorsOf, isleAt, type Zone, zoneById } from '../sim/zone.ts';
import { boundsOf, type Shape } from '../sim/shape.ts';
import { npcsOf } from '../sim/world.ts';
import { isVoyage } from '../sim/voyage.ts';
import { TAU } from '../sim/math.ts';
import { SLOT_COLORS } from './art/hero.ts';
import { INK, type Ctx } from './art/ink.ts';
import { ONTO_FLOOR, fromAbove, px, py } from './iso.ts';
import { land, landBox } from './map.ts';
import type { View } from './session.ts';
import { store } from './store.ts';

/**
 * The map draws itself as you walk. It shows the ground you have covered and nothing else: a way
 * that is not open yet, or a wall that is not really a wall, is not on it, because you have not
 * been there. What each browser has walked is kept in that browser.
 */
const CELL = 240;
const SIGHT = 760;
const KEY = 'silk:walked';
const LONG = 1500;

interface Grid { x0: number; y0: number; w: number; h: number }
const gridOf = (z: Zone): Grid => {
  const all = z.floor.map(boundsOf);
  const [x0, y0] = [Math.min(...all.map((b) => b[0])), Math.min(...all.map((b) => b[1]))];
  return { x0, y0, w: Math.ceil((Math.max(...all.map((b) => b[2])) - x0) / CELL) + 1, h: Math.ceil((Math.max(...all.map((b) => b[3])) - y0) / CELL) + 1 };
};
const grids = new Map<string, Grid>();
const grid = (z: Zone): Grid => {
  let g = grids.get(z.id);
  if (!g) grids.set(z.id, (g = gridOf(z)));
  return g;
};

/** Which squares of each place have been walked, a bit each. */
export class Walked {
  private readonly bits = new Map<string, Uint8Array>();
  /** Goes up whenever there is more to draw. */
  rev = 0;

  constructor(saved: string | null) {
    try {
      for (const [id, text] of Object.entries(JSON.parse(saved ?? '{}') as Record<string, string>)) this.bits.set(id, Uint8Array.from(atob(text), (c) => c.charCodeAt(0)));
    } catch { /* A map can always be drawn again. */ }
  }
  private of(z: Zone): Uint8Array {
    const { w, h } = grid(z);
    const size = Math.ceil((w * h) / 8);
    let b = this.bits.get(z.id);
    // A place that has changed shape since is a place to walk again.
    if (b?.length !== size) this.bits.set(z.id, (b = new Uint8Array(size)));
    return b;
  }
  has(z: Zone, x: number, y: number): boolean {
    const g = grid(z);
    const [i, j] = [Math.floor((x - g.x0) / CELL), Math.floor((y - g.y0) / CELL)];
    if (i < 0 || j < 0 || i >= g.w || j >= g.h) return false;
    const n = j * g.w + i;
    return !!(this.of(z)[n >> 3]! & (1 << (n & 7)));
  }
  see(z: Zone, x: number, y: number, r = SIGHT): void {
    const g = grid(z);
    const b = this.of(z);
    for (let j = Math.max(0, Math.floor((y - r - g.y0) / CELL)); j <= Math.min(g.h - 1, Math.floor((y + r - g.y0) / CELL)); j++) {
      for (let i = Math.max(0, Math.floor((x - r - g.x0) / CELL)); i <= Math.min(g.w - 1, Math.floor((x + r - g.x0) / CELL)); i++) {
        if (Math.hypot(g.x0 + (i + 0.5) * CELL - x, g.y0 + (j + 0.5) * CELL - y) > r) continue;
        const n = j * g.w + i;
        if (b[n >> 3]! & (1 << (n & 7))) continue;
        b[n >> 3]! |= 1 << (n & 7);
        this.rev++;
      }
    }
  }
  been(id: string): boolean {
    return !!this.bits.get(id)?.some((b) => b);
  }
  cells(z: Zone): [number, number][] {
    const g = grid(z);
    const b = this.of(z);
    const out: [number, number][] = [];
    for (let n = 0; n < g.w * g.h; n++) if (b[n >> 3]! & (1 << (n & 7))) out.push([g.x0 + ((n % g.w) + 0.5) * CELL, g.y0 + (Math.floor(n / g.w) + 0.5) * CELL]);
    return out;
  }
  /** Places in the trunk are never the same twice, so there is no use keeping them. */
  save(): string {
    return JSON.stringify(Object.fromEntries([...this.bits].filter(([id]) => !isVoyage(id)).map(([id, b]) => [id, btoa(String.fromCharCode(...b))])));
  }
  clear(): void {
    this.bits.clear();
    this.rev++;
  }
}

interface Sheet { canvas: HTMLCanvasElement; k: number; l: number; t: number }
const paper = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return [canvas, canvas.getContext('2d')!];
};
function trace(p: Path2D, f: Shape, g: number): void {
  if (f.kind === 'rect') p.roundRect(f.x0 - g, f.y0 - g, f.x1 - f.x0 + g * 2, f.y1 - f.y0 + g * 2, 60);
  else if (f.kind === 'circle') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
  } else if (f.kind === 'ring') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
    p.moveTo(f.x + f.r0 - g, f.y);
    p.arc(f.x, f.y, Math.max(1, f.r0 - g), 0, TAU, true);
  } else {
    const a = Math.atan2(f.y2 - f.y, f.x2 - f.x);
    const q = f.r + g;
    p.moveTo(f.x + Math.cos(a + TAU / 4) * q, f.y + Math.sin(a + TAU / 4) * q);
    p.arc(f.x, f.y, q, a + TAU / 4, a - TAU / 4);
    p.arc(f.x2, f.y2, q, a - TAU / 4, a + TAU / 4);
    p.closePath();
  }
}

export class Atlas {
  readonly walked = new Walked(store.get(KEY));
  private readonly bases = new Map<string, Sheet>();
  private drawn: { key: string; sheet: Sheet } | null = null;
  private savedRev = 0;

  /** Everybody here opens the map up as they go. */
  walk(view: View, mine: number[], z: Zone): void {
    if (z.stage) return;
    for (const p of view.players) if (mine.includes(p.id) && p.state !== 'dead') this.walked.see(z, p.x, p.y);
    for (const l of z.lamps) if (view.flags.includes(`lamp:${l.id}`)) this.walked.see(z, l.x, l.y);
  }
  save(): void {
    if (this.savedRev === this.walked.rev) return;
    this.savedRev = this.walked.rev;
    store.set(KEY, this.walked.save());
  }
  forget(): void {
    this.walked.clear();
    this.save();
  }

  /** The bare ground, on paper. */
  private base(z: Zone, open: number): Sheet {
    const key = `${z.id}:${open}`;
    const old = this.bases.get(key);
    if (old) return old;
    const made = fromAbove((): Sheet => {
      if (z.id === 'quilt') {
        const box = landBox();
        return { canvas: land(open), k: box.k, l: box.l, t: box.t };
      }
      const corners = z.floor.map(boundsOf).flatMap(([x0, y0, x1, y1]) => [[x0, y1], [x1, y0], [x0, y0], [x1, y1]] as const);
      const [l, r] = [Math.min(...corners.map(([x, y]) => px(x, y))) - 260, Math.max(...corners.map(([x, y]) => px(x, y))) + 260];
      const [t, b] = [Math.min(...corners.map(([x, y]) => py(x, y))) - 260, Math.max(...corners.map(([x, y]) => py(x, y))) + 260];
      const k = LONG / Math.max(r - l, b - t);
      const [canvas, c] = paper((r - l) * k, (b - t) * k);
      c.scale(k, k);
      c.translate(-l, -t);
      c.transform(...ONTO_FLOOR);
      const floors = floorsOf(z, open);
      for (const [g, fill] of [[46, INK], [0, '#ecd9ae']] as const) {
        const p = new Path2D();
        for (const f of floors) trace(p, f, g);
        c.fillStyle = fill;
        c.fill(p, 'nonzero');
        // A hole in a ring stays a hole even where shapes of the other sort overlap it.
      }
      for (const way of z.trails ?? []) {
        c.beginPath();
        way.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.setLineDash([90, 70]);
        c.lineWidth = 26;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = 'rgba(164,85,63,.6)';
        c.stroke();
        c.setLineDash([]);
      }
      return { canvas, k, l, t };
    });
    if (this.bases.size > 6) this.bases.delete(this.bases.keys().next().value!);
    this.bases.set(key, made);
    return made;
  }

  /** The ground you have covered. */
  sheet(z: Zone, open: number): Sheet {
    const base = this.base(z, open);
    // Every island is on the map of the Patchwork from the start.
    if (z.id === 'quilt') return base;
    const key = `${z.id}:${open}:${this.walked.rev}`;
    if (this.drawn?.key === key) return this.drawn.sheet;
    const [canvas, c] = this.drawn && this.drawn.sheet.canvas.width === base.canvas.width && this.drawn.sheet.canvas.height === base.canvas.height
      ? [this.drawn.sheet.canvas, this.drawn.sheet.canvas.getContext('2d')!] : paper(base.canvas.width, base.canvas.height);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, canvas.width, canvas.height);
    fromAbove(() => {
      const r = CELL * base.k;
      c.fillStyle = '#000';
      c.beginPath();
      for (const [x, y] of this.walked.cells(z)) {
        const [sx, sy] = [(px(x, y) - base.l) * base.k, (py(x, y) - base.t) * base.k];
        c.moveTo(sx + r, sy);
        c.ellipse(sx, sy, r, r * 0.68, 0, 0, TAU);
      }
      c.fill();
    });
    c.globalCompositeOperation = 'source-in';
    c.drawImage(base.canvas, 0, 0);
    c.globalCompositeOperation = 'source-over';
    const sheet = { ...base, canvas };
    this.drawn = { key, sheet };
    return sheet;
  }

  /** Lamps, doors, friends, whatever you dropped, and you. `at` puts a floor point on the picture; `s` is the size of a mark. */
  marks(c: Ctx, z: Zone, view: View | null, flags: string[], mine: number[], at: (x: number, y: number) => [number, number], s: number, eyes: number[] = []): void {
    const seen = (o: { x: number; y: number }) => z.id === 'quilt' || this.walked.has(z, o.x, o.y);
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = INK;
    const dot = (x: number, y: number, r: number, fill: string) => {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.lineWidth = s * 0.28;
      c.fillStyle = fill;
      c.stroke();
      c.fill();
    };
    for (const e of exitsOf(z, flags)) {
      if (!seen(e)) continue;
      const [x, y] = at(e.x, e.y);
      const open = !e.needs || e.needs.every((f) => flags.includes(f));
      c.beginPath();
      c.roundRect(x - s * 0.55, y - s * 1.1, s * 1.1, s * 1.4, [s * 0.55, s * 0.55, 0, 0]);
      c.lineWidth = s * 0.3;
      c.fillStyle = open ? '#2f7f7a' : '#8a7566';
      c.stroke();
      c.fill();
    }
    for (const n of npcsOf({ zone: z.id, flags })) if (seen(n)) dot(...at(n.x, n.y), s * 0.45, '#8fd0c4');
    for (const l of z.lamps) {
      if (!seen(l)) continue;
      const lit = flags.includes(`lamp:${l.id}`);
      const [x, y] = at(l.x, l.y);
      // A flame, or the wick of one.
      c.beginPath();
      c.moveTo(x, y - s * 1.3);
      c.quadraticCurveTo(x + s * 0.95, y - s * 0.1, x, y + s * 0.5);
      c.quadraticCurveTo(x - s * 0.95, y - s * 0.1, x, y - s * 1.3);
      c.lineWidth = s * 0.3;
      c.fillStyle = lit ? '#ffb62e' : '#c9b48c';
      c.stroke();
      c.fill();
    }
    if (!view) return;
    for (const g of view.graves) if (g.zone === z.id && mine.includes(g.player)) {
      const [x, y] = at(g.x, g.y);
      for (const [w, col] of [[s * 0.75, INK], [s * 0.4, '#ff7fb0']] as const) {
        c.lineWidth = w;
        c.strokeStyle = col;
        c.beginPath();
        c.moveTo(x - s * 0.5, y - s * 0.5);
        c.lineTo(x + s * 0.5, y + s * 0.5);
        c.moveTo(x + s * 0.5, y - s * 0.5);
        c.lineTo(x - s * 0.5, y + s * 0.5);
        c.stroke();
      }
      c.strokeStyle = INK;
    }
    for (const id of eyes) {
      const e = view.enemies.find((o) => o.id === id);
      if (e) dot(...at(e.x, e.y), s * 0.4, '#c8412f');
    }
    for (const p of [...view.players].sort((a, b) => Number(mine.includes(a.id)) - Number(mine.includes(b.id)))) if (p.state !== 'dead') this.arrow(c, p, at, s);
  }
  private arrow(c: Ctx, p: Player, at: (x: number, y: number) => [number, number], s: number): void {
    const [x, y] = at(p.x, p.y);
    const [fx, fy] = at(p.x + p.dx * 100, p.y + p.dy * 100);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(fy - y, fx - x));
    c.beginPath();
    c.moveTo(s, 0);
    c.lineTo(-s * 0.7, s * 0.75);
    c.lineTo(-s * 0.35, 0);
    c.lineTo(-s * 0.7, -s * 0.75);
    c.closePath();
    c.lineWidth = s * 0.45;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = SLOT_COLORS[p.slot] ?? SLOT_COLORS[0]!;
    c.fill();
    c.restore();
  }
}

/** The corner of the map around you. Page units across the little window. */
const SPAN = 3000;
export class MiniMap {
  readonly root = document.createElement('canvas');
  private due = 0;
  private readonly atlas: Atlas;
  constructor(atlas: Atlas) {
    this.atlas = atlas;
    this.root.className = 'minimap';
    this.root.setAttribute('role', 'img');
    this.root.setAttribute('aria-label', 'Map of the ground around you');
  }
  update(view: View, mine: number[], z: Zone, on: boolean, eyes: number[], now: number): void {
    const show = on && !z.stage && !view.scene;
    if (this.root.hidden === show) this.root.hidden = !show;
    if (!show || now < this.due) return;
    this.due = now + 66;
    const own = view.players.filter((p) => mine.includes(p.id));
    if (!own.length) return;
    const size = Math.round((this.root.clientWidth || 190) * Math.min(2, devicePixelRatio || 1));
    if (this.root.width !== size) this.root.width = this.root.height = size;
    const c = this.root.getContext('2d')!;
    const sheet = this.atlas.sheet(z, view.open);
    fromAbove(() => {
      const [x, y] = [own.reduce((s, p) => s + px(p.x, p.y), 0) / own.length, own.reduce((s, p) => s + py(p.x, p.y), 0) / own.length];
      const k = size / SPAN;
      c.clearRect(0, 0, size, size);
      c.save();
      c.beginPath();
      c.arc(size / 2, size / 2, size / 2, 0, TAU);
      c.clip();
      // The Patchwork is an island in every direction, further than its page goes.
      c.fillStyle = z.id === 'quilt' ? '#7fb4c4' : 'rgba(29,20,16,.78)';
      c.fillRect(0, 0, size, size);
      const q = SPAN * sheet.k;
      c.drawImage(sheet.canvas, (x - sheet.l) * sheet.k - q / 2, (y - sheet.t) * sheet.k - q / 2, q, q, 0, 0, size, size);
      this.atlas.marks(c, z, view, view.flags, mine, (fx, fy) => {
        const [mx, my] = [(px(fx, fy) - x) * k, (py(fx, fy) - y) * k];
        // Your own things and people hang on to the rim when they are further off than it reaches.
        const d = Math.hypot(mx, my);
        const rim = size * 0.46;
        const held = d > rim && (view.players.some((p) => p.x === fx && p.y === fy) || view.graves.some((g) => g.x === fx && g.y === fy)) ? rim / d : 1;
        return [size / 2 + mx * held, size / 2 + my * held];
      }, size * 0.045, eyes);
      c.restore();
    });
  }
}

/** One place, as big as the page allows, with its marks on. */
export function drawPlaceMap(atlas: Atlas, id: string, open: number, view: View | null, flags: string[], mine: number[]): HTMLCanvasElement {
  const z = zoneById(id)!;
  const sheet = atlas.sheet(z, open);
  const { width, height } = sheet.canvas;
  const [canvas, c] = paper(width, height);
  fromAbove(() => {
    const onSheet = (x: number, y: number): [number, number] => [(px(x, y) - sheet.l) * sheet.k, (py(x, y) - sheet.t) * sheet.k];
    // Held closer while there is not much on it. There is always some blank paper round what you know.
    const known = z.id === 'quilt' ? [] : atlas.walked.cells(z).map(([x, y]) => onSheet(x, y));
    const box = { x: 0, y: 0, part: 1 };
    if (known.length) {
      const [xs, ys] = [known.map((q) => q[0]), known.map((q) => q[1])];
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      box.part = Math.min(1, Math.max(0.42, (x1 - x0) / width + 0.2, (y1 - y0) / height + 0.2));
      box.x = Math.max(0, Math.min(width * (1 - box.part), (x0 + x1 - width * box.part) / 2));
      box.y = Math.max(0, Math.min(height * (1 - box.part), (y0 + y1 - height * box.part) / 2));
    }
    c.drawImage(sheet.canvas, box.x, box.y, width * box.part, height * box.part, 0, 0, width, height);
    const at = (x: number, y: number): [number, number] => {
      const [sx, sy] = onSheet(x, y);
      return [(sx - box.x) / box.part, (sy - box.y) / box.part];
    };
    for (const l of z.lamps) {
      if (!l.name || !flags.includes(`lamp:${l.id}`)) continue;
      const [x, y] = at(l.x, l.y);
      c.font = '34px Ranchers, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 8;
      c.strokeStyle = INK;
      c.strokeText(l.name, x, y + 56);
      c.fillStyle = '#fff3d2';
      c.fillText(l.name, x, y + 56);
    }
    // Over the names: where you are matters more than what it is called.
    atlas.marks(c, z, view, flags, mine, at, 24);
  });
  return canvas;
}
export const whereIs = (z: Zone, p: { x: number; y: number }) => isleAt(z, p.x, p.y)?.name ?? z.name;
