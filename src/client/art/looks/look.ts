import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { TAU } from '../../../sim/math.ts';
import { disc, fill, ringOf } from '../brush.ts';
import { line, type Ctx } from '../ink.ts';
import type { WallPaint } from '../walls.ts';

export type Rnd = () => number;
/** One material, painted a square at a time. */
export interface Skin {
  /** Paints one square of this size at 0,0. `ix`, `iy` say which. */
  tile: number;
  paint: (c: Ctx, n: number, r: Rnd, ix: number, iy: number) => void;
}
/** The weather of a place. */
export interface Mood {
  /** What unlit things are multiplied by. Keep it above half, or telegraphs get lost. */
  ambient: number;
  /** Lamps, doors and the beams from above. */
  glow: number;
  /** Specks in the air: colour, size, and drift in units a second. */
  motes: { color: number; size: number; vx: number; vy: number };
}
export const mood = (ambient: number, glow: number, color: number, size: number, vx: number, vy: number): Mood => ({ ambient, glow, motes: { color, size, vx, vy } });
export type Air = 'bubbles' | 'crumbs' | 'sparks' | 'embers' | 'glitter' | 'snow';

/**
 * What a place looks like: one class each, in the files beside this one. Say what the floor, the edges,
 * the light and the drop below are made of, and change how any part is painted by overriding it.
 */
export abstract class Look {
  /** Beyond the edge of the floor. */
  abstract readonly void: string;
  abstract readonly trim: string;
  /** What the floor is when a chart does not say. */
  abstract readonly skin: Skin;
  abstract readonly mood: Mood;
  /** Cloth hanging off the edge of the floor, light side and shaded side. */
  readonly drape: [string, string] = ['#4a2c3a', '#17101a'];
  /** What drifts about far below. Left out, it is the colours of the drape. */
  readonly deep?: [string, string];
  /** A proper floor to the void, if it has one: water, or boards a long way down. */
  readonly under?: Skin;
  /** `under` is level with the floor, as the sea is with an island, and not far below it. */
  readonly afloat: boolean = false;
  /** Bands round the edge of the floor, widest first: how far out, and what colour. */
  readonly rims?: [number, string][];
  /** A solid side to the floor in place of the drape: how thick, and what colour. */
  readonly side?: [number, string];
  /** Where feet have worn it, and the stitches along that. */
  readonly worn: [string, string] = ['rgba(255,238,200,.14)', 'rgba(255,244,214,.5)'];
  /** The back wall. Left out, there is none. */
  readonly wall?: WallPaint;
  /** Something hanging in the air besides the motes. */
  readonly air?: Air;

  /** How high the wall may stand behind this piece of floor. */
  height(f: Floor, _zone: Zone, arena?: Arena): number {
    if (f.kind === 'circle') return arena || f.r <= 600 ? (f.r > 600 ? 280 : 200) : 120;
    if (f.kind === 'rect') return Math.min(f.x1 - f.x0, f.y1 - f.y0) < 240 ? 66 : 176;
    return 66;
  }
  /** One of the loose things out in the void. Keep it big and simple. */
  beyond(_c: Ctx, _r: Rnd): void {}
  /** Whatever is laid over the whole floor before anybody walks on it. */
  dress(_c: Ctx, _zone: Zone): void {}
  /** Now and then, something on the floor bigger than a tile: open ground needs things to steer by. */
  mark(c: Ctx, r: Rnd, q: number): void {
    const kind = Math.floor(r() * 5);
    if (kind === 0) for (const k of [1, 0.72, 0.42]) stitched(c, 0, 0, q * k, q * k, 0, 'rgba(255,240,205,.3)', 7);
    else if (kind === 1) {
      // A patch, let in by somebody in a hurry.
      fill(c, r() < 0.5 ? 'rgba(255,236,190,.16)' : 'rgba(40,16,30,.16)', -q, -q * 0.7, q * 2, q * 1.4);
      c.setLineDash([24, 14]);
      c.lineWidth = 6;
      c.strokeStyle = this.trim;
      c.globalAlpha = 0.55;
      c.strokeRect(-q + 12, -q * 0.7 + 12, q * 2 - 24, q * 1.4 - 24);
      c.setLineDash([]);
      c.globalAlpha = 1;
    } else if (kind === 2) {
      // Loose thread, going nowhere.
      const pts = Array.from({ length: 9 }, (_, i): [number, number] => [-q * 1.4 + i * q * 0.35, (r() - 0.5) * q]);
      line(c, pts, 9, 'rgba(29,20,16,.4)');
      line(c, pts, 5, ['#d8432f', '#e8b03a', '#3f7fc4', '#f4e7c5'][Math.floor(r() * 4)]!);
    } else if (kind === 3) {
      // A stain that never came out.
      disc(c, 0, 0, q * 0.8, 'rgba(60,24,20,.13)');
      ringOf(c, 0, 0, q * 0.8, 9, 'rgba(60,24,20,.2)');
      disc(c, q * 0.7, q * 0.4, q * 0.22, 'rgba(60,24,20,.15)');
    } else for (let i = 0; i < 6; i++) stitched(c, Math.cos((i / 6) * TAU) * q * 0.5, Math.sin((i / 6) * TAU) * q * 0.5, q * 0.42, q * 0.2, (i / 6) * TAU, 'rgba(255,240,205,.32)', 6);
  }
}

export function stitched(c: Ctx, x: number, y: number, rx: number, ry: number, a: number, color: string, w: number): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.setLineDash([22, 9]);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
  c.setLineDash([]);
}
