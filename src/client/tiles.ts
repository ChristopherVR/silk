import { Container, Sprite } from 'pixi.js';
import { boundsOf } from '../sim/shape.ts';
import type { Zone } from '../sim/zone.ts';
import { SQUASH, drawGround, type Box } from './art/ground.ts';
import { cel, dropCels } from './art/cels.ts';

/** One piece of floor, in squashed floor space. */
const [W, H] = [768, 576];
interface Tile { sprite: Sprite; key: string }

/**
 * The floor, painted a piece at a time around whoever is looking. Places are far bigger than any
 * texture, and nobody can see more than a corner of one at once.
 */
export class Tiles {
  readonly container = new Container();
  private readonly laid = new Map<string, Tile>();

  /** Lay whatever `seen` needs now, and one piece from just outside it for later. */
  update(z: Zone, open: number, seen: Box): void {
    const near = (o: number) => {
      const out: [number, number][] = [];
      for (let y = Math.floor(seen.t / H) - o; y <= Math.floor(seen.b / H) + o; y++) for (let x = Math.floor(seen.l / W) - o; x <= Math.floor(seen.r / W) + o; x++) out.push([x, y]);
      return out;
    };
    // Only the pieces that a door touches care whether it is open.
    const doors = z.floor.filter((f) => f.needs).map((f, i) => [boundsOf(f), open & (1 << i) ? 'o' : 's'] as const);
    const lay = ([x, y]: [number, number]): boolean => {
      const box = { l: x * W, t: y * H, r: (x + 1) * W + 1, b: (y + 1) * H + 1 };
      const state = doors.filter(([b]) => b[2] > box.l - 90 && b[0] < box.r + 90 && b[3] * SQUASH > box.t - 90 && b[1] * SQUASH < box.b + 90).map(([, s]) => s).join('');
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
    near(1).some(lay);
    const keep = new Set(near(2).map(([x, y]) => `${x},${y}`));
    for (const [at, t] of this.laid) if (!keep.has(at)) this.lift(at, t);
  }

  private lift(at: string, t: Tile): void {
    t.sprite.destroy();
    dropCels(t.key);
    this.laid.delete(at);
  }
  clear(): void {
    for (const [at, t] of this.laid) this.lift(at, t);
  }
}
