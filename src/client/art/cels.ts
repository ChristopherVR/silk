import { CanvasSource, Texture } from 'pixi.js';
import type { Ctx, Pt } from './ink.ts';

export interface Cel {
  texture: Texture;
  anchor: { x: number; y: number };
  /** World units per texture pixel. */
  scale: number;
  /** Contact points in model space before the sprite is mirrored. */
  soles?: readonly Pt[];
  /** When it was last asked for: see sweepCels. */
  used?: number;
}

const cache = new Map<string, Cel>();
/** Frames drawn so far, and dots of paint in the cache. */
let now = 0;
let dots = 0;
const dotsIn = (c: Cel) => c.texture.source.pixelWidth * c.texture.source.pixelHeight;
/** Phones have small screens and not much room for paint, so they get smaller drawings. */
const SMALL = matchMedia('(pointer: coarse)').matches;
const detail = (w: number, h: number, res: number) => (SMALL ? Math.min(res * 0.7, 4096 / w, 4096 / h, Math.sqrt(9e6 / (w * h))) : res);

/**
 * Paint a drawing once and reuse it. This is the seam for real art: to ship hand-drawn frames,
 * register textures under the same keys and the draw function is never called.
 */
export function cel(key: string, box: { l: number; t: number; r: number; b: number; soles?: readonly Pt[] }, res: number, draw: (c: Ctx) => void): Cel {
  const hit = cache.get(key);
  if (hit) {
    hit.used = now;
    return hit;
  }
  const w = box.r - box.l;
  const h = box.b - box.t;
  res = detail(w, h, res);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * res);
  canvas.height = Math.ceil(h * res);
  const c = canvas.getContext('2d')!;
  c.scale(res, res);
  c.translate(-box.l, -box.t);
  draw(c);
  // Not Texture.from: that keeps a list of its own, and would hold on to the canvas after we let go.
  const made: Cel = { texture: new Texture({ source: new CanvasSource({ resource: canvas }) }), anchor: { x: -box.l / w, y: -box.t / h }, scale: 1 / res, soles: box.soles, used: now };
  cache.set(key, made);
  dots += dotsIn(made);
  return made;
}

/** Free drawings that belong to somewhere we have left. A boss alone is a hundred megabytes of paint. */
export function dropCels(...prefixes: string[]): void {
  for (const [key, c] of cache) {
    if (!prefixes.some((p) => key.startsWith(p))) continue;
    drop(key, c);
  }
}
function drop(key: string, c: Cel): void {
  dots -= dotsIn(c);
  c.texture.destroy(true);
  cache.delete(key);
}

/** Drawings asked for again on every frame that shows them. The rest are held by whoever hung them up, and must not go from under them. */
const PASSING = /^(hero|prop|mob|boss|shot|fx):/;
/** Dots of paint to keep, at four bytes each and as much again on the graphics card. */
const ROOM = SMALL ? 24e6 : 64e6;
/** Frames a drawing is safe for after it was last seen: a couple of seconds. */
const SAFE = 150;

/**
 * Call once a frame, when everything has been drawn. One hero with one weapon is two hundred
 * drawings, so an evening of trying things on would otherwise fill the machine. When there is too
 * much, whatever has gone longest without being looked at is let go, and painted again if it is wanted.
 */
export function sweepCels(): void {
  now++;
  if (dots <= ROOM || now % 30) return;
  const old = [...cache].filter(([key, c]) => PASSING.test(key) && now - (c.used ?? now) > SAFE).sort(([, a], [, b]) => a.used! - b.used!);
  // A little further than needed, so as not to be back here at once.
  for (const [key, c] of old) {
    if (dots <= ROOM * 0.8) break;
    drop(key, c);
  }
}
/** For the soak test and the console. */
export const celState = () => ({ drawings: cache.size, megabytes: Math.round((dots * 4) / 1e6) });

export function registerCel(key: string, made: Cel): void {
  const old = cache.get(key);
  if (old) drop(key, old);
  // Hand-drawn art cannot be painted again, so it is never swept away.
  cache.set(key, { ...made, used: Infinity });
  dots += dotsIn(made);
}
