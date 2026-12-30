import { Container, Graphics } from 'pixi.js';
import type { Arena } from '../sim/zone.ts';
import { px, py } from './iso.ts';

const INK = 0x1d1410;
const CREAM = 0xfff3d2;
const TAU = Math.PI * 2;
/** Ticks for each drawing of the thread. Like everything else here, it is animated on twos. */
const HOLD = 5;

/**
 * Pins and thread, closing the arena while a fight is on. It is a great deal of line, so it is only
 * drawn when it changes: the pins once, and the thread, which sways, twelve times a second.
 */
export class Fence {
  /** The far half stands behind everybody, the near half in front. */
  readonly far = new Container();
  readonly near = new Container();
  private readonly pins = [new Graphics(), new Graphics()] as const;
  private readonly thread = [new Graphics(), new Graphics()] as const;
  private ring: Arena | null = null;
  private drawn = -1;

  constructor() {
    [this.far, this.near].forEach((half, i) => half.addChild(this.thread[i]!, this.pins[i]!));
  }

  update(ring: Arena | null, clock: number): void {
    if (ring !== this.ring) {
      this.clear();
      this.ring = ring;
      if (ring) this.plant(ring);
    }
    const beat = Math.floor(clock / HOLD);
    if (!ring || beat === this.drawn) return;
    this.drawn = beat;
    this.string(ring, beat * HOLD);
  }

  clear(): void {
    this.ring = null;
    this.drawn = -1;
    for (const g of [...this.pins, ...this.thread]) g.clear();
  }

  private at(a: Arena, i: number, up: number): [number, number] {
    const q = (i / Math.round(a.r / 17)) * TAU;
    const [x, y] = [a.x + Math.cos(q) * (a.r + 14), a.y + Math.sin(q) * (a.r + 14)];
    return [px(x, y), py(x, y) - up];
  }

  private plant(a: Arena): void {
    const middle = py(a.x, a.y);
    for (const [half, g] of this.pins.entries()) {
      const mine = Array.from({ length: Math.round(a.r / 17) }, (_, i) => [...this.at(a, i, 0), i] as const).filter(([, y]) => Number(y >= middle) === half);
      for (const [x, y] of mine) g.ellipse(x, y, 10, 4);
      g.fill({ color: 0x1c0d19, alpha: 0.46 });
      for (const [color, width, dx] of [[INK, 9, 0], [0x91a2b4, 5, 0], [0xfff7dc, 2, -1]] as const) {
        for (const [x, y] of mine) g.moveTo(x + dx, y).lineTo(x + dx, y - 58);
        g.stroke({ color, width, cap: 'round' });
      }
      for (const [x, y] of mine) g.circle(x, y - 62, 12);
      g.fill(INK);
      for (const [x, y, i] of mine) {
        g.circle(x, y - 62, 8.5).fill(i % 2 ? 0xb3550b : 0x17575a);
        g.circle(x - 1.5, y - 64, 6.5).fill(i % 2 ? 0xffca32 : 0x38b8a5);
      }
      for (const [x, y] of mine) g.circle(x - 3.5, y - 66, 2.5).rect(x - 4, y - 49, 8, 2);
      g.fill(CREAM);
    }
  }

  private string(a: Arena, clock: number): void {
    const n = Math.round(a.r / 17);
    const middle = py(a.x, a.y);
    for (const [half, g] of this.thread.entries()) {
      g.clear();
      for (const [up, color] of [[24, CREAM], [44, 0xd8432f]] as const) {
        for (const [width, c, dy] of [[8, INK, 0], [4, color, 0], [1.3, up === 24 ? 0xfffcf1 : 0xffab76, -1]] as const) {
          for (let i = 0; i < n; i++) {
            const [x0, y0] = this.at(a, i, up);
            if (Number(y0 + up >= middle) !== half) continue;
            const [x1, y1] = this.at(a, i + 1, up);
            const w = Math.sin(clock * 0.09 + i * 1.7) * 6 + 5;
            g.moveTo(x0, y0 + dy).quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + w + dy, x1, y1 + dy);
          }
          // All in one go: a line at a time is what made this dear.
          g.stroke({ color: c, width });
        }
      }
    }
  }
}
