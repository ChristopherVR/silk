import { disc, ringOf, starAt } from '../brush.ts';
import { line, type Ctx } from '../ink.ts';
import { ZONES, type Patch } from '../../../sim/zone.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Mood, type Rnd, type Skin } from './look.ts';
import { quilt } from './materials.ts';

/** The cloth each island is cut from. */
const PATCHES: Record<Patch, string[]> = {
  middle: ['#c9a878', '#b8685a', '#6f8f86', '#d6bd8a', '#93708a', '#c08f4e'],
  baize: ['#6f9462', '#7ea36c', '#5f8558', '#93ad72'],
  wash: ['#cfe0e4', '#a9cbd6', '#e8e6d8', '#8fb8c8'],
  crumbs: ['#e2ad5c', '#d08a48', '#e9cd94', '#c06a48'],
  moonlit: ['#6d74a8', '#5c6396', '#7f86b8', '#8a72a4'],
  cove: ['#5fa8a0', '#e0c58a', '#78b8a8', '#d9a878'],
  rock: ['#a7a3b0', '#8d98a4', '#b9b4c0'],
  step: ['#a8946c', '#8f7f5c', '#7f8f62', '#b8a67c'],
};
/** What is sewn on here and there. */
const SPRIGS: Record<Patch, (c: Ctx, x: number, y: number, r: Rnd) => void> = {
  middle: (c, x, y) => starAt(c, x, y, 30, '#f4e7c5'),
  baize: (c, x, y, r) => {
    for (let k = 0; k < 5; k++) disc(c, x + Math.cos(k * 1.26) * 13, y + Math.sin(k * 1.26) * 13, 9, r() < 0.5 ? '#f4e7c5' : '#f7d9c0');
    disc(c, x, y, 7, '#e3a72f');
  },
  wash: (c, x, y, r) => { for (let k = 0; k < 4; k++) ringOf(c, x + r() * 60 - 30, y + r() * 60 - 30, 7 + r() * 12, 4, 'rgba(255,255,255,.85)'); },
  crumbs: (c, x, y, r) => { for (let k = 0; k < 7; k++) disc(c, x + r() * 80 - 40, y + r() * 80 - 40, 3 + r() * 6, '#8a4f2c'); },
  moonlit: (c, x, y) => {
    disc(c, x, y, 26, '#f7e9c8');
    disc(c, x + 11, y - 7, 22, '#5c6396');
  },
  cove: (c, x, y) => { for (const k of [-16, 0, 16]) line(c, [[x - 34, y + k], [x - 12, y + k - 10], [x + 10, y + k]], 5, '#f4efe2'); },
  rock: (c, x, y) => { for (let k = 0; k < 9; k++) disc(c, x - 24 + (k % 3) * 24, y - 24 + Math.floor(k / 3) * 24, 7, 'rgba(40,36,50,.45)'); },
  step: (c, x, y) => { for (const [a, b] of [[-14, -30], [0, -42], [14, -28]] as const) line(c, [[x, y + 18], [x + a * 0.4, y - 10], [x + a, y + b]], 6, '#5f8a48'); },
};

/** Every island is cut from something she had in the house, and the rest is the blue underneath. */
export class QuiltLook extends Look {
  readonly void = '#7fb4c4';
  readonly drape: [string, string] = ['#c98a5c', '#8a4f4a'];
  readonly deep: [string, string] = ['#a8d6de', '#5c96b2'];
  readonly trim = '#f4e7c5';
  readonly skin: Skin = {
    tile: 128,
    paint: (c, n, r, ix, iy) => {
      const [x, y] = [(ix - 999.5) * n, (iy - 999.5) * n];
      const near = (ZONES.quilt!.isles ?? []).reduce((q, i) => (Math.hypot(i.x - x, i.y - y) - i.r < Math.hypot(q.x - x, q.y - y) - q.r ? i : q));
      // The bridges are strips of the binding.
      if (Math.hypot(near.x - x, near.y - y) > near.r + 90) return quilt(['#d9b98a', '#c98a5c', '#b9654f']).paint(c, n, r, ix, iy);
      quilt(PATCHES[near.id]).paint(c, n, r, ix, iy);
      if (r() < 0.2) SPRIGS[near.id](c, n / 2, n / 2, r);
    },
  };
  readonly mood: Mood = mood(0xf0e6e0, 0xffe8b8, 0xffffff, 4.4, 16, -6);
  readonly wall: WallPaint = WALLS.quilt;

  override beyond(c: Ctx, r: Rnd): void {
    // Clouds of wadding.
    const color = 'rgba(255,255,255,.16)';
    for (const [x, y, q] of [[-60, 0, 34], [-20, -18, 46], [34, -10, 40], [70, 4, 26]] as const) disc(c, x, y, q + r() * 8, color);
  }

  /** Out in the open a wall is only a fence, so you can see the next island from this one. */
  override height(): number {
    return 46;
  }
  override mark(): void {}
}
