import { Container, Sprite } from 'pixi.js';
import { boundsOf } from '../sim/shape.ts';
import type { Zone } from '../sim/zone.ts';
import { drawGround, type Box } from './art/ground.ts';
import { cel, dropCels } from './art/cels.ts';
import { px, py } from './iso.ts';

/** One piece of floor, on the page. */
const [W, H] = [768, 576];
interface Tile { sprite: Sprite; key: string }

/**
 * The floor, painted a piece at a time around whoever is looking. Places are far bigger than any
 * texture, and nobody can see more than a corner of one at once.
 */
export class Tiles {
  readonly container = new Container();
  private readonly laid = new Map<string, Tile>();
  /** What was in view when the last piece went down. Until that changes there is nothing to do. */
  private settled = '';

  /** Lay whatever `seen` needs now, and one piece from just outside it for later. */
  update(z: Zone, open: number, seen: Box): void {
    const view = `${z.id} ${open} ${[seen.l / W, seen.r / W, seen.t / H, seen.b / H].map(Math.floor).join()}`;
    if (view === this.settled) return;
    const near = (o: number) => {
      const out: [number, number][] = [];
      for (let y = Math.floor(seen.t / H) - o; y <= Math.floor(seen.b / H) + o; y++) for (let x = Math.floor(seen.l / W) - o; x <= Math.floor(seen.r / W) + o; x++) out.push([x, y]);
      return out;
    };
    // Only the pieces that a door touches care whether it is open.
    const doors = z.floor.filter((f) => f.needs).map((f, i) => {
      const [x0, y0, x1, y1] = boundsOf(f);
      return [[px(x0, y1), py(x0, y0), px(x1, y0), py(x1, y1)], open & (1 << i) ? 'o' : 's'] as const;
    });
    const lay = ([x, y]: [number, number]): boolean => {
      const box = { l: x * W, t: y * H, r: (x + 1) * W + 1, b: (y + 1) * H + 1 };
      const state = doors.filter(([b]) => b[2]! > box.l - 200 && b[0]! < box.r + 200 && b[3]! > box.t - 330 && b[1]! < box.b + 330).map(([, s]) => s).join('');
      const [at, key] = [`${x},${y}`, `ground:${z.id}:${x},${y}:${state}`];
      const old = this.laid.get(at);
      if (old?.key === key) return false;
      const c = cel(key, box, 1, (g) => drawGround(g, z, open, box));
      const sprite = old?.sprite ?? this.container.addChild(new Sprite());
      sprite.texture = c.texture;
      sprite.scale.set(c.scale);
      sprite.position.set(box.l, box.t);
      if (old) dropCels(old.key);
      this.laid.set(at, { sprite, key });
      return true;
    };
    for (const o of near(0)) lay(o);
    if (!near(1).some(lay)) this.settled = view;
    const keep = new Set(near(2).map(([x, y]) => `${x},${y}`));
    for (const [at, t] of this.laid) if (!keep.has(at)) this.lift(at, t);
  }

  private lift(at: string, t: Tile): void {
    t.sprite.destroy();
    dropCels(t.key);
    this.laid.delete(at);
  }
  clear(): void {
    this.settled = '';
    for (const [at, t] of this.laid) this.lift(at, t);
  }
}
