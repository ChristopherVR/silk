import { isBoss } from '../sim/enemies/cast.ts';
import type { Enemy, Player } from '../sim/types.ts';
import { px, py } from './iso.ts';

type Foe = Pick<Enemy, 'id' | 'kind' | 'x' | 'y' | 'z' | 'hp' | 'state'>;
type Me = Pick<Player, 'x' | 'y' | 'dx' | 'dy'>;
/** How far off something can be picked out, how far it may then wander, and the same for a boss. */
const PICK = 950;
const LOSE = 1250;
const BOSS = 2400;

const far = (p: Me, e: Foe) => Math.hypot(e.x - p.x, e.y - p.y);
/** A boss asleep in its ring is scenery until the fight begins, and nobody under the floor can be looked at. */
const there = (e: Foe) => e.hp > 0 && e.state !== 'dead' && e.z >= 0 && !(isBoss(e) && e.state === 'sleep');

/**
 * Keeping your eyes on one enemy. It only ever turns the aim that this browser sends, so the server
 * needs to know nothing about it, and it can do nothing that a mouse could not.
 */
export class LockOn {
  id: number | null = null;

  private choices(p: Me, foes: Foe[]): Foe[] {
    return foes.filter((e) => there(e) && far(p, e) < (isBoss(e) ? BOSS : PICK));
  }

  /** Whoever is nearest to where you are looking. */
  private best(p: Me, foes: Foe[]): Foe | undefined {
    const cost = (e: Foe) => {
      const d = far(p, e);
      const ahead = d > 1 ? ((e.x - p.x) * p.dx + (e.y - p.y) * p.dy) / d : 1;
      return d * (1.5 - 0.5 * ahead) * (isBoss(e) ? 0.4 : 1);
    };
    return this.choices(p, foes).sort((a, b) => cost(a) - cost(b))[0];
  }

  /** Lock on, or let go. */
  toggle(p: Me, foes: Foe[]): void {
    this.id = this.id === null ? (this.best(p, foes)?.id ?? null) : null;
  }

  /** One button for all of it, for a thumb: lock on, then each of the others in turn, then let go. */
  cycle(p: Me, foes: Foe[]): void {
    if (this.id === null) {
      this.toggle(p, foes);
      this.first = this.id;
      return;
    }
    this.swap(p, foes, 1);
    if (this.id === this.first) this.id = null;
  }
  private first: number | null = null;

  /** The next one to the right on the page, or to the left, and round again from the far side. */
  swap(p: Me, foes: Foe[], way: 1 | -1): void {
    const row = this.choices(p, foes).sort((a, b) => px(a.x, a.y) - px(b.x, b.y) || a.id - b.id);
    if (!row.length) return;
    const at = row.findIndex((e) => e.id === this.id);
    this.id = at < 0 ? (this.best(p, foes)?.id ?? null) : row[(at + way + row.length) % row.length]!.id;
  }

  /** Who it is, if they are still there. When they fall, the eye goes to the next one close by. */
  target<T extends Foe>(p: Me, foes: T[]): T | null {
    if (this.id === null) return null;
    const e = foes.find((o) => o.id === this.id);
    if (e && there(e) && far(p, e) < (isBoss(e) ? BOSS * 1.3 : LOSE)) return e;
    // Still there, only under the floor or in the wings for a moment: hold on.
    if (e && e.hp > 0 && e.z < 0) return null;
    const next = this.best(p, foes.filter((o) => o.id !== this.id && far(p, o) < 620 && o.state !== 'sleep'));
    this.id = next?.id ?? null;
    return (next as T | undefined) ?? null;
  }

  drop(): void {
    this.id = null;
  }
}

/** The way from one to the other, in floor directions. */
export function towards(p: { x: number; y: number }, e: { x: number; y: number }): { ax: number; ay: number } {
  const [dx, dy] = [e.x - p.x, e.y - p.y];
  const d = Math.hypot(dx, dy);
  return d < 1 ? { ax: 0, ay: 0 } : { ax: dx / d, ay: dy / d };
}
/** Where on the page to hang the mark: about the middle of them. */
export const markAt = (e: Foe & { radius: number }, tall: number): [number, number] => [px(e.x, e.y), py(e.x, e.y) - e.z - tall];
