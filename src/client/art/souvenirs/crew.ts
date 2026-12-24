import type { MobKind } from '../../../sim/types.ts';
import { INK, blob, blobPath, gouache, grin, hose, line, pieEye, round, shoe, star, type Pt } from '../ink.ts';
import type { MobAnim, MobDraw } from '../mobs.ts';

export type AwayMob = Extract<MobKind, 'waddle' | 'scarab' | 'puffer' | 'sprout' | 'twinkle'>;
const hot = (a: MobAnim) => a === 'windup' || a === 'active';

export const PLACE_MOBS: Record<AwayMob, MobDraw> = {
  // A clockwork penguin. Upright until it isn't.
  waddle: (c, { anim, i, t, s, eye, r }) => {
    const slide = anim === 'active';
    c.translate(0, slide ? -20 : -44);
    c.rotate(slide ? 1.35 : anim === 'windup' ? -0.14 - i * 0.08 : anim === 'stalk' ? s * 0.2 : anim === 'stagger' ? s * 0.4 : 0);
    if (!slide) for (const k of [-1, 1]) shoe(c, k * 12, 40 - (anim === 'stalk' ? Math.max(0, s * k) * 9 : 0), 9, 0, '#f0902c', r);
    // The key in its back.
    c.save();
    c.translate(-30, -4);
    c.scale(1, anim === 'sleep' ? 1 : Math.cos(t * Math.PI * 2) || 0.1);
    line(c, [[0, 0], [-12, 0]], 8);
    for (const k of [-1, 1]) blob(c, round(-19, k * 9, 9, 9, r), '#d9a13a', { line: 4 });
    c.restore();
    const flap = hot(anim) ? 22 : 6 + Math.abs(s) * 6;
    for (const k of [-1, 1]) blob(c, [[k * 20, -16], [k * (28 + flap), 4], [k * (24 + flap * 0.8), 18], [k * 18, 12]], '#26364f', { line: 4.5, dx: -2, dy: -3 });
    gouache(c, () => blobPath(c, [[-26, 34], [-31, 0], [-24, -34], [0, -46], [24, -34], [31, 0], [26, 34], [0, 42]]), '#2f4769', { line: 5, dx: -6, dy: -5 });
    blob(c, [[-14, 32], [-18, 2], [-10, -24], [6, -28], [22, -20], [22, 8], [16, 34]], '#fbf6e6', { line: 3.5, shade: 0.07 });
    pieEye(c, 0, -22, 5.5, 8, eye, [0.6, 0], -0.3);
    pieEye(c, 14, -22, 5.5, 8, eye, [0.6, 0], 0.3);
    blob(c, [[2, -14], [28, -10], [4, -4]], '#f0902c', { line: 4, dx: -2, dy: -2 });
    // A ship's scarf.
    line(c, [[-22, 1], [2, 8], [25, 0]], 11);
    line(c, [[-22, 1], [2, 8], [25, 0]], 6, '#d8432f');
    if (slide) for (const k of [0, 1, 2]) line(c, [[-16 + k * 14, 58], [-16 + k * 14, 76 + k * 5]], 4.5);
  },

  // A beetle in a nutmeg shell, with a spoon.
  scarab: (c, { anim, i, s, eye, r }) => {
    for (const x of [-26, -8, 12, 28]) hose(c, [x * 0.7, -16], [x + (anim === 'stalk' ? s * 5 * (x % 4 ? 1 : -1) : 0), -1], x > 0 ? 6 : -6, 5.5);
    c.translate(0, anim === 'stalk' ? -Math.abs(s) * 4 : 0);
    blob(c, round(28, -28, 18, 16, r), '#5a2e1c', { line: 4.5, dx: -3, dy: -3 });
    gouache(c, () => blobPath(c, [[-40, -10], [-38, -42], [-8, -62], [22, -48], [28, -18], [0, -6]]), '#b5702c', { line: 5, dx: -7, dy: -7 });
    c.globalAlpha = 0.55;
    for (const k of [-24, -10, 6]) line(c, [[k, -10], [k - 5, -34], [k + 4, -52]], 3.5, '#5a2e1c');
    c.globalAlpha = 1;
    pieEye(c, 24, -33, 5.5, 8, eye, [0.6, 0], -0.3);
    pieEye(c, 38, -33, 5.5, 8, eye, [0.6, 0], 0.3);
    if (hot(anim)) grin(c, 32, -21, 9, 6, 3);
    for (const k of [-1, 1]) line(c, [[30 + k * 6, -44], [34 + k * 13, -60]], 4);
    // Spoon cocked back, then let fly.
    const a = anim === 'windup' ? -2.3 - i * 0.16 : anim === 'active' ? -0.5 : -1.5;
    c.save();
    c.translate(-8, -48);
    c.rotate(a);
    line(c, [[0, 0], [42, 0]], 10);
    line(c, [[0, 0], [42, 0]], 4.5, '#c8ccd0');
    blob(c, round(52, 0, 15, 11, r), '#c8ccd0', { line: 4.5, dx: -3, dy: -3 });
    if (anim !== 'active' && anim !== 'recover') blob(c, round(52, -7, 11, 10, r), '#8a4a22', { line: 4, dx: -2, dy: -3 });
    c.restore();
  },

  // A pincushion of a fish.
  puffer: (c, { anim, i, s, eye, r }) => {
    const down = anim === 'sleep' || anim === 'recover';
    const big = anim === 'windup' ? 1.08 + i * 0.16 : anim === 'active' ? 0.82 : down ? 0.8 + s * 0.03 : 0.92 + s * 0.03;
    c.translate(0, down ? -30 : -58 + s * 6);
    c.rotate(anim === 'stagger' ? s * 0.6 : 0);
    blob(c, [[-30 * big, 0], [-56 * big, -18 + s * 6], [-50 * big, 0], [-56 * big, 18 + s * 6]], '#f0902c', { line: 4.5, dx: -3, dy: -3 });
    const n = 15;
    if (anim !== 'active') for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const q = 34 * big;
      const len = anim === 'windup' ? 22 : 9;
      line(c, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a) * (q + len), Math.sin(a) * (q + len)]], 5);
      line(c, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(a) * (q + len - 2), Math.sin(a) * (q + len - 2)]], 2, '#dfe6e4');
    }
    gouache(c, () => blobPath(c, round(0, 0, 35 * big, 33 * big, r, 0.015)), anim === 'windup' ? '#f7b23c' : '#f2c84a', { line: 5, dx: -7, dy: -7 });
    blob(c, round(4, 15 * big, 22 * big, 13 * big, r), '#fff6dd', { line: 0, shade: 0.05 });
    blob(c, [[-6, 2], [-20, 12 + s * 5], [-4, 16]], '#f0902c', { line: 3.5 });
    pieEye(c, 5, -9, 7.5, 10, eye, [0.5, 0], -0.3);
    pieEye(c, 23, -9, 7, 9.5, eye, [0.5, 0], 0.3);
    if (hot(anim)) blob(c, round(17, 9, 7, 8, r), '#4a0f1a', { line: 3.5, shade: 0 });
    else line(c, [[10, 9], [17, 6], [24, 10]], 3.4);
  },

  // Rooted in its own flowerpot, and rude about it.
  sprout: (c, { anim, i, s, eye, r }) => {
    const tall = anim === 'sleep' ? 30 : anim === 'windup' ? 40 - i * 6 : anim === 'active' ? 66 : anim === 'recover' ? 40 + s * 2 : 56 + s * 4;
    const lean = anim === 'active' ? 14 : anim === 'windup' ? -12 - i * 4 : s * 6;
    const head: Pt = [lean, -34 - tall];
    hose(c, [0, -30], head, -lean * 0.6, 11, '#5f9447');
    for (const k of [-1, 1]) blob(c, [[k * 3, -44], [k * 24, -62 + s * 4], [k * 42, -52 + s * 4], [k * 24, -44]], '#6fa650', { line: 4.5, dx: -3, dy: -3 });
    gouache(c, () => blobPath(c, [[-28, -38], [28, -38], [22, -4], [0, 2], [-22, -4]]), '#c4683c', { line: 5, dx: -6, dy: -3 });
    gouache(c, () => { c.beginPath(); c.roundRect(-33, -44, 66, 14, 5); }, '#d98054', { line: 5, dx: -3, dy: -3 });
    c.save();
    c.translate(head[0], head[1]);
    c.rotate(anim === 'active' ? 0.1 : anim === 'windup' ? -0.3 : anim === 'stagger' ? s * 0.5 : 0);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + 0.3;
      blob(c, round(Math.cos(a) * 24 - 4, Math.sin(a) * 23, 13, 12, r), k % 2 ? '#ea7f9e' : '#cf4a72', { line: 4, dx: -2, dy: -2 });
    }
    blob(c, round(0, 0, 24, 22, r), '#7fbb57', { line: 4.5, dx: -5, dy: -5 });
    pieEye(c, -2, -7, 5.5, 8, eye, [0.6, 0], -0.3);
    pieEye(c, 12, -7, 5.5, 8, eye, [0.6, 0], 0.3);
    // A spout for a mouth.
    blob(c, round(22, 7, anim === 'active' ? 14 : 10, 9, r), '#4d8240', { line: 4.5 });
    blob(c, round(26, 7, 5, anim === 'active' ? 7 : 4, r), INK, { line: 1, shade: 0 });
    c.restore();
  },

  // It fell off the sky and it wants to be put back.
  twinkle: (c, { anim, i, s, eye, r }) => {
    const air = anim === 'active';
    const squash = anim === 'windup' ? 0.74 - i * 0.05 : air ? 1.16 : anim === 'recover' ? 0.8 + s * 0.05 : 1 + s * 0.05;
    for (const k of [-1, 1]) {
      const y = air ? -16 : -2;
      hose(c, [k * 11, -20], [k * 13 + (anim === 'stalk' ? s * k * 9 : 0), y], k * 4, 5.5);
      shoe(c, k * 13 + (anim === 'stalk' ? s * k * 9 : 0), y, 8, 0, '#4a4f9c', r);
    }
    c.translate(0, -44 * squash - (anim === 'stalk' ? Math.abs(s) * 9 : 0));
    c.rotate(air ? i * 0.5 : anim === 'stagger' ? s * 0.5 : s * 0.07);
    c.scale(1 / Math.sqrt(squash), squash);
    const pts: Pt[] = Array.from({ length: 10 }, (_, k): Pt => {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const q = k % 2 ? 25 : 48;
      return [Math.cos(a) * q, Math.sin(a) * q];
    });
    gouache(c, () => {
      c.beginPath();
      pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    }, '#f6d25a', { line: 6, dx: -6, dy: -6 });
    for (const x of [-15, 19]) blob(c, round(x, 9, 6, 4.5, r), '#f79a6a', { line: 0, shade: 0 });
    pieEye(c, -4, -4, 6, 9, eye, [0.5, 0], -0.3);
    pieEye(c, 11, -4, 6, 9, eye, [0.5, 0], 0.3);
    if (hot(anim)) grin(c, 4, 10, 9, 7, 4);
    else line(c, [[-2, 12], [4, 9], [10, 12]], 3);
    if (anim !== 'sleep') star(c, -40, -34 + s * 6, 8, '#fffdf0', 4);
  },
};
