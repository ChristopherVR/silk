import { Texture } from 'pixi.js';
import type { Ctx } from './ink.ts';

export interface Cel {
  texture: Texture;
  anchor: { x: number; y: number };
  /** World units per texture pixel. */
  scale: number;
}

const cache = new Map<string, Cel>();
/** Phones have small screens and not much room for paint, so they get smaller drawings. */
const SMALL = matchMedia('(pointer: coarse)').matches;
const detail = (w: number, h: number, res: number) => (SMALL ? Math.min(res * 0.7, 4096 / w, 4096 / h, Math.sqrt(9e6 / (w * h))) : res);

/**
 * Paint a drawing once and reuse it. This is the seam for real art: to ship hand-drawn frames,
 * register textures under the same keys and the draw function is never called.
 */
export function cel(key: string, box: { l: number; t: number; r: number; b: number }, res: number, draw: (c: Ctx) => void): Cel {
  const hit = cache.get(key);
  if (hit) return hit;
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
  const made = { texture: Texture.from(canvas), anchor: { x: -box.l / w, y: -box.t / h }, scale: 1 / res };
  cache.set(key, made);
  return made;
}

/** Free drawings that belong to somewhere we have left. A boss alone is a hundred megabytes of paint. */
export function dropCels(...prefixes: string[]): void {
  for (const [key, c] of cache) {
    if (!prefixes.some((p) => key.startsWith(p))) continue;
    c.texture.destroy(true);
    cache.delete(key);
  }
}

export function registerCel(key: string, made: Cel): void {
  cache.set(key, made);
}
