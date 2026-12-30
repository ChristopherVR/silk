import type { Graphics } from 'pixi.js';
import type { Guide } from './guide.ts';
import { px, py } from './iso.ts';
import { apart, type Point } from './path.ts';
import { settings } from './settings.ts';

const GOLD = 0xffc14d, SILK = 0xffefae, SHADE = 0x592a13;
const SPACING = 49;

interface Stitch extends Point { dx: number; dy: number; n: number }

/** Fix the stitches to the actual floor. The player can move the pool of light,
 * but the needle holes, bends and ends stay where we first placed them. */
export class FloorThread {
  private key = '';
  private marks: Stitch[] = [];
  private tail?: Point;
  private offset = 0;
  private head = 0;
  private length = 0;

  private sew(start: Point, path: Point[]) {
    let a = start;
    for (const b of path) {
      const d = apart(a, b);
      if (d < 0.01) continue;
      const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d;
      while (this.offset < d) {
        this.marks.push({ x: a.x + this.offset * dx, y: a.y + this.offset * dy,
          dx, dy, n: this.length++ });
        this.offset += SPACING;
      }
      this.offset -= d;
      a = b;
    }
    this.tail = { x: a.x, y: a.y };
  }

  read(guide: Guide, ground: string): readonly Stitch[] {
    const { kind, steps, from, end, title } = guide;
    // Don't lay a trail after a running enemy or across open water to a moving raft.
    if (!steps.length || kind === 'fight' || (kind === 'cross' && !end && steps.length === 1)) {
      this.key = '';
      return [];
    }
    const to = guide.target ?? end ?? steps.at(-1)!;
    const key = [ground, kind, title, to.x, to.y].join('/');
    let best = Infinity;
    if (key === this.key) {
      for (let i = 0; i < this.marks.length; i++) {
        const d = apart(this.marks[i]!, from);
        if (d < best) { best = d; this.head = i; }
      }
    }
    if (best > 142) {
      this.key = key;
      this.marks = [];
      this.head = this.length = 0;
      this.offset = SPACING * 0.5;
      this.sew(from, steps);
    } else if (this.tail && guide.target && this.marks.length - this.head < 24) {
      // Paths returns only the next stretch. Extend from the same grid vertex,
      // carrying the unfinished gap to the next piece of thread.
      const i = steps.findIndex(a => a.x === this.tail!.x && a.y === this.tail!.y);
      if (i >= 0 && i + 1 < steps.length) {
        const drop = Math.max(0, this.head - 5);
        this.marks.splice(0, drop);
        this.head -= drop;
        this.sew(this.tail, steps.slice(i + 1));
      }
    }
    return this.marks;
  }

  draw(g: Graphics, guide: Guide, ground: string, tick: number): void {
    const marks = this.read(guide, ground);
    const thread = guide.kind === 'cut' ? 0xff8a61 : GOLD;
    for (let i = this.head; i < Math.min(marks.length, this.head + 17); i++) {
      const s = marks[i]!;
      const d = apart(guide.from, s);
      const fade = Math.min(1, (d - 66) / 78, (735 - d) / 275);
      if (fade <= 0 || (guide.end && apart(guide.end, s) < 51)) continue;
      const x = px(s.x, s.y), y = py(s.x, s.y);
      const dx = 8.8 * px(s.dx, s.dy), dy = 8.8 * py(s.dx, s.dy);
      const gleam = settings.calm ? 0 : Math.max(0, 1 - Math.abs(((tick / 7 - s.n) % 19 + 28.5) % 19 - 9.5) / 1.8);
      const alpha = fade * (0.77 + 0.23 * gleam);
      g.moveTo(x - dx, y - dy + 1).lineTo(x + dx, y + dy + 1)
        .stroke({ width: 6, color: SHADE, alpha: 0.84 * alpha, cap: 'round' });
      g.moveTo(x - dx, y - dy).lineTo(x + dx, y + dy)
        .stroke({ width: 3.9, color: thread, alpha, cap: 'round' });
      g.moveTo(x - dx * 0.65, y - dy * 0.65 - 0.6).lineTo(x + dx * 0.8, y + dy * 0.8 - 0.6)
        .stroke({ width: 1.8, color: SILK, alpha, cap: 'round' });
      if (gleam > 0) g.circle(x + dx, y + dy, 3.4).fill({ color: SILK, alpha: gleam * fade });
    }
  }
}
