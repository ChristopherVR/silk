import { SHEET_TOP, box, cutout, poly } from './set.ts';
import { INK, blob, blobPath, gouache, line, pen, round, type Ctx } from '../ink.ts';
import type { Rnd } from './set.ts';

/** What there is to stand on, by name. The top of each is y = 0, from x = 0 to w. */
type Step = (c: Ctx, w: number, r: Rnd) => void;
const ropes = (c: Ctx, w: number, inset = 16) => {
  for (const x of [inset, w - inset]) {
    line(c, [[x, 4], [x, SHEET_TOP]], 9);
    line(c, [[x, 4], [x, SHEET_TOP]], 4.5, '#d9b98a');
  }
};
/** How much room each needs above it: only the ones on ropes reach the flies. */
export const HUNG = new Set(['shelf', 'sandbag', 'cloud']);

export const STEPS: Record<string, Step> = {
  shelf: (c, w) => {
    ropes(c, w);
    gouache(c, box(c, 0, 0, w, 22, 5), '#c58a4c', { line: 6, dx: 0, dy: -7 });
    line(c, [[12, 7], [w - 12, 7]], 4, 'rgba(255,240,200,.5)');
  },
  trunk: (c, w) => {
    gouache(c, box(c, 0, 0, w, 100, 10), '#7a4a2c', { line: 7, dx: -8, dy: -9 });
    for (const x of [18, w - 32]) gouache(c, box(c, x, 0, 14, 100, 2), '#c89a4a', { line: 4, shade: 0.1 });
    line(c, [[4, 30], [w - 4, 30]], 6);
    gouache(c, box(c, w / 2 - 12, 22, 24, 24, 4), '#e8bd4a', { line: 4 });
  },
  battlement: (c, w) => {
    ropes(c, w, 26);
    cutout(c, box(c, 0, 0, w, 46, 3), '#cdb9c0');
    for (let x = 8; x < w - 30; x += 62) gouache(c, box(c, x, 14, 46, 20, 4), '#dccbd0', { line: 3, dx: -3, dy: -3 });
    for (let x = 0; x < w - 20; x += 54) cutout(c, poly(c, [[x + 6, 46], [x + 40, 46], [x + 34, 64], [x + 12, 64]]), '#b9a3b0');
    line(c, [[6, 4], [w - 6, 4]], 5, 'rgba(255,255,255,.6)');
  },
  sandbag: (c, w, r) => {
    ropes(c, w, w / 2 - 10);
    gouache(c, () => blobPath(c, [[4, 4], [w / 2, -2], [w - 4, 4], [w + 2, 34], [w - 22, 72], [w / 2, 80], [22, 72], [-2, 34]]), '#c9ad7c', { line: 7, dx: -8, dy: -9 });
    line(c, [[14, 30], [w / 2, 40], [w - 14, 30]], 4, 'rgba(29,20,16,.35)');
    blob(c, round(w / 2, 6, 24, 9, r), '#8a5a34', { line: 5 });
  },
  boat: (c, w) => {
    line(c, [[w / 2, 60], [w / 2, 300]], 17);
    line(c, [[w / 2, 60], [w / 2, 300]], 9, '#c79a63');
    cutout(c, () => blobPath(c, [[-14, -6], [w * 0.2, 2], [w * 0.8, 2], [w + 14, -6], [w - 16, 56], [w / 2, 66], [16, 56]]), '#c8553a');
    line(c, [[10, 24], [w / 2, 36], [w - 10, 24]], 8, '#fff0d0');
    gouache(c, box(c, -2, -3, w + 4, 13, 5), '#e8c48a', { line: 5, dx: 0, dy: -4 });
  },
  cloud: (c, w) => {
    ropes(c, w, 40);
    cutout(c, () => {
      c.beginPath();
      c.moveTo(10, 0);
      c.lineTo(w - 10, 0);
      c.quadraticCurveTo(w + 16, 20, w - 14, 40);
      const n = Math.max(3, Math.round(w / 62));
      for (let i = n; i > 0; i--) c.quadraticCurveTo(((i - 0.5) / n) * w, 84 + (i % 2) * 14, ((i - 1) / n) * (w - 28) + 14, 40);
      c.quadraticCurveTo(-16, 20, 10, 0);
      c.closePath();
    }, '#fff6e4', 0.12);
    line(c, [[24, 9], [w - 24, 9]], 6, 'rgba(255,255,255,.95)');
  },
};

/** The boards: a lip of stage you can see the top of, and the front of it down to the pit. */
export function drawBoards(c: Ctx, w: number, deep: number, left: boolean, right: boolean): void {
  const r = pen(9);
  c.fillStyle = '#3a2230';
  c.fillRect(0, 20, w, deep);
  for (let x = 0; x < w; x += 118) {
    c.fillStyle = (x / 118) % 2 ? '#7a3040' : '#8a3746';
    c.fillRect(x, 26, Math.min(118, w - x), 66);
    if (x + 59 < w) blob(c, [[x + 36, 52], [x + 59, 40], [x + 82, 52], [x + 59, 74]], '#d9b252', { line: 4, shade: 0.12, dx: -2, dy: -3 });
  }
  c.fillStyle = '#d9a86a';
  c.fillRect(0, -13, w, 34);
  for (let x = 30 + r() * 40; x < w; x += 84 + r() * 46) line(c, [[x, -12], [x - 9, 20]], 3.5, 'rgba(80,40,20,.45)');
  line(c, [[0, -13], [w, -13]], 4, 'rgba(255,236,190,.7)');
  for (const y of [22, 94]) line(c, [[0, y], [w, y]], 7);
  const g = c.createLinearGradient(0, 98, 0, 260);
  g.addColorStop(0, 'rgba(120,52,54,.9)');
  g.addColorStop(1, 'rgba(34,18,28,.9)');
  c.fillStyle = g;
  c.fillRect(0, 98, w, deep);
  // Where they stop, you can see how thick they are.
  for (const [on, x] of [[left, 0], [right, w]] as const) if (on) line(c, [[x, -13], [x, 100 + deep]], 9, INK);
}
/** A shell with a light behind it. */
export function drawFootlight(c: Ctx): void {
  gouache(c, () => { c.beginPath(); c.moveTo(-26, 0); c.arc(0, 0, 26, Math.PI, 0); c.closePath(); }, '#e8bd4a', { line: 5, dx: -4, dy: -5 });
  for (const a of [0.7, 1.57, 2.44]) line(c, [[0, 0], [-Math.cos(a) * 22, -Math.sin(a) * 22]], 3, 'rgba(29,20,16,.5)');
}
/** Whoever is in the front row, from behind. */
export function drawHouse(c: Ctx, w: number): void {
  const r = pen(4);
  c.fillStyle = '#160c14';
  for (let x = 40; x < w; x += 118 + r() * 34) {
    const [k, sort] = [0.9 + r() * 0.35, Math.floor(r() * 4)];
    c.beginPath();
    c.arc(x, 40, 34 * k, 0, 7);
    if (sort === 0) for (const s of [-1, 1]) c.moveTo(x + s * 26 * k + 14, 12), c.arc(x + s * 26 * k, 12, 14, 0, 7);
    if (sort === 1) for (const s of [-1, 1]) c.moveTo(x + s * 13, 14), c.ellipse(x + s * 13, -18, 9, 34, s * 0.16, 0, 7);
    if (sort === 2) c.rect(x - 24, -34, 48, 44), c.rect(x - 38, 4, 76, 10);
    if (sort === 3) c.moveTo(x + 16, -2), c.arc(x, -2, 16, 0, 7);
    c.rect(x - 46 * k, 66, 92 * k, 260);
    c.fill();
  }
  c.fillRect(0, 96, w, 300);
}
