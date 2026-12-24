import type { MobKind } from '../../sim/types.ts';
import { INK, blob, blobPath, glove, gouache, grin, hose, line, pen, pieEye, round, shoe, star, type Ctx, type EyeMood, type Pt } from './ink.ts';
import { PLACE_MOBS } from './souvenirs/crew.ts';

export type MobAnim = 'sleep' | 'stalk' | 'windup' | 'active' | 'recover' | 'stagger';
export const MOB_FRAMES: Record<MobAnim, number> = { sleep: 6, stalk: 6, windup: 3, active: 4, recover: 4, stagger: 4 };

interface Beat {
  anim: MobAnim;
  i: number;
  /** Sine of the cycle. */
  s: number;
  t: number;
  eye: EyeMood;
  r: () => number;
}
type Draw = (c: Ctx, b: Beat) => void;
export type MobDraw = Draw;
const at = <T>(b: Beat, o: Partial<Record<MobAnim, T>>, rest: T): T => o[b.anim] ?? rest;

const lint: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const stretch = at(b, { sleep: 0.82 + s * 0.05, stalk: 1 + s * 0.14, windup: 0.66 + i * 0.03, active: 1.12, recover: 0.8 + s * 0.05 }, 0.9);
  const leap = anim === 'active';
  c.translate(0, -(anim === 'stalk' ? Math.max(0, s) * 20 : leap ? 24 : 0));
  for (const x of [-12, 13]) {
    hose(c, [x, -14], [x + (leap ? -14 : 0), -2], 3, 6);
    shoe(c, x + (leap ? -14 : 0), -2, 8, leap ? 0.6 : 0, '#6b3a22', r);
  }
  c.translate(0, -32 * stretch - 4);
  c.rotate(leap ? 0.25 : anim === 'stagger' ? s * 0.3 : 0);
  c.scale(1 / Math.sqrt(stretch), stretch);
  for (const x of [-13, 12]) {
    const flop = anim === 'sleep' || anim === 'recover' ? 18 : 0;
    blob(c, [[x - 6, -22], [x - 9 + flop, -56 + flop], [x + 3 + flop, -64 + flop], [x + 9 + flop * 0.6, -50 + flop], [x + 7, -22]], '#a39aa6', { line: 4.5, dx: -2, dy: -2 });
  }
  const fuzz = Array.from({ length: 26 }, (_, k): Pt => {
    const a = (k / 26) * Math.PI * 2;
    const q = (k % 2 ? 27 : 35) + r() * 4;
    return [Math.cos(a) * q, Math.sin(a) * q * 0.94];
  });
  gouache(c, () => {
    c.beginPath();
    fuzz.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }, '#b9b0bb', { line: 4.5, shade: 0.2, dx: -5, dy: -6 });
  pieEye(c, -2, -6, 7.5, 11, b.eye, [0.5, 0.2], -0.3);
  pieEye(c, 16, -6, 7, 10.5, b.eye, [0.5, 0.2], 0.3);
  if (anim === 'windup' || leap) grin(c, 8, 9, 13, 11, 5);
  else line(c, [[1, 11], [8, 14], [15, 11]], 3);
};

const moth: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const down = anim === 'sleep' || anim === 'recover';
  const lift = down ? 18 : 62 + s * 8;
  const flap = down ? 0.5 : anim === 'windup' ? 1.1 : 0.8 + Math.cos(i * Math.PI) * 0.25;
  c.translate(0, -lift);
  c.rotate(anim === 'active' ? 0.5 : anim === 'stagger' ? s * 0.5 : 0);
  for (const k of [-1, 1]) {
    c.save();
    c.scale(k * flap, 1);
    gouache(c, () => blobPath(c, [[0, -8], [26, -42], [58, -38], [56, -6], [30, 8]]), '#c7b48c', { line: 4, dx: -4, dy: -4 });
    gouache(c, () => blobPath(c, [[0, 4], [32, 8], [40, 30], [16, 28]]), '#a8946c', { line: 4, dx: -3, dy: -3 });
    blob(c, round(42, -24, 8, 8, r), '#7a4a3a', { line: 2.5, shade: 0 });
    c.restore();
  }
  blob(c, [[-11, -8], [11, -8], [10, 20], [0, 32], [-10, 20]], '#8a7a5c', { line: 4, dx: -3, dy: -3 });
  for (const x of [-1, 1]) hose(c, [x * 6, -20], [x * 20, -40], x * 6, 3);
  blob(c, round(2, -14, 17, 15, r), '#efe3c6', { line: 4, dx: -3, dy: -3 });
  pieEye(c, -3, -15, 5.5, 8, b.eye, [0.5, 0.2], -0.3);
  pieEye(c, 10, -15, 5.5, 8, b.eye, [0.5, 0.2], 0.3);
};

const peg: Draw = (c, b) => {
  const { anim, s, r } = b;
  c.translate(0, anim === 'stalk' ? -Math.abs(s) * 4 : 0);
  for (const x of [-34, -18, 18, 34]) hose(c, [x * 0.6, -20], [x + (anim === 'stalk' ? s * 5 * Math.sign(x) : 0), -1], x > 0 ? 8 : -8, 6);
  const raise = at(b, { windup: 26, active: -10, stagger: 8 }, 6);
  // Peg claws held in front, like a guard.
  for (const k of [-1, 1]) {
    const x = k * 20 + 24;
    hose(c, [k * 16 + 8, -26], [x, -34 - raise], k * 6, 7);
    for (const j of [-1, 1]) {
      c.save();
      c.translate(x + 6, -36 - raise);
      c.rotate(j * (anim === 'windup' ? 0.5 : 0.16) + 0.1);
      gouache(c, () => blobPath(c, [[-10, j * 2], [32, j * 2], [36, j * 9], [6, j * 13], [-10, j * 9]]), '#d9a560', { line: 4, dx: -2, dy: -3 });
      c.restore();
    }
  }
  blob(c, [[-34, -14], [-30, -38], [0, -48], [30, -38], [34, -14], [0, -6]], '#d8694a', { line: 5, dx: -6, dy: -6 });
  for (const x of [-4, 14]) {
    line(c, [[x, -42], [x + 1, -58]], 5);
    pieEye(c, x + 1, -62, 7, 9, b.eye, [0.5, 0], x < 0 ? -0.3 : 0.3);
  }
  line(c, [[-2, -22], [8, -18], [18, -23]], 3.4);
  dotRow(c, [[-20, -28], [-14, -20], [-24, -18]], 'rgba(255,240,210,.7)');
  void r;
};
const dotRow = (c: Ctx, pts: Pt[], fill: string) => {
  c.fillStyle = fill;
  for (const [x, y] of pts) {
    c.beginPath();
    c.arc(x, y, 3, 0, Math.PI * 2);
    c.fill();
  }
};

const soldier: Draw = (c, b) => {
  const { anim, s, r } = b;
  const march = anim === 'stalk' ? s : 0;
  c.rotate(anim === 'stagger' ? s * 0.3 : anim === 'active' ? -0.12 : 0);
  for (const k of [-1, 1]) {
    line(c, [[k * 8, -28], [k * 9 + march * k * 9, -4]], 11);
    line(c, [[k * 8, -28], [k * 9 + march * k * 9, -6]], 5, '#2c3a5e');
    shoe(c, k * 9 + march * k * 9, -3, 8, 0, INK, r);
  }
  gouache(c, () => { c.beginPath(); c.roundRect(-18, -62, 36, 38, 8); }, '#c8412f', { line: 4.5, dx: -4, dy: -4 });
  line(c, [[-14, -58], [14, -30]], 4, '#fffaf0');
  line(c, [[14, -58], [-14, -30]], 4, '#fffaf0');
  blob(c, round(1, -76, 16, 15, r), '#f7dfb6', { line: 4, dx: -3, dy: -3 });
  pieEye(c, -2, -77, 5, 7, b.eye, [0.6, 0], -0.3);
  pieEye(c, 10, -77, 5, 7, b.eye, [0.6, 0], 0.3);
  gouache(c, () => { c.beginPath(); c.roundRect(-15, -116, 32, 32, 6); }, '#26232e', { line: 4.5, dx: -3, dy: -3 });
  line(c, [[-16, -88], [22, -88]], 5);
  star(c, 2, -101, 6, '#f2c230');
  // Popgun: up while marching, level to fire.
  const aim = anim === 'windup' || anim === 'active';
  c.save();
  c.translate(12, aim ? -52 : -44);
  c.rotate(aim ? 0 : -1.2);
  line(c, [[-14, 0], [42, 0]], 12);
  line(c, [[-14, 0], [42, 0]], 5.5, '#8a5a34');
  if (aim) blob(c, round(48, 0, 7, 6, r), '#d9a560', { line: 3, shade: 0 });
  c.restore();
  glove(c, 14, aim ? -50 : -42, 8, 0, true, r);
};

const sock: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  // Under the cloth it is only a moving bump (the renderer draws that); this is the lunge up.
  const h = at(b, { windup: 20 + i * 8, active: 108, recover: 86 + s * 6, stagger: 70 }, 24);
  const sway = anim === 'recover' || anim === 'stagger' ? s * 16 : 0;
  blob(c, round(0, -4, 40, 12, r), '#2a1c26', { line: 4, shade: 0 });
  const mid: Pt = [sway * 0.5, -h * 0.5];
  const top: Pt = [10 + sway, -h];
  for (const [w, color] of [[46, INK], [37, '#4f8fa8']] as const) {
    c.beginPath();
    c.moveTo(0, -4);
    c.quadraticCurveTo(mid[0] - 14, mid[1], top[0], top[1]);
    c.lineWidth = w;
    c.lineCap = 'round';
    c.strokeStyle = color;
    c.stroke();
  }
  c.save();
  for (let k = 1; k < 5; k++) {
    const y = -h * (k / 5);
    if (h > 40) line(c, [[-20 + sway * (k / 5), y], [sway * (k / 5), y + 6], [20 + sway * (k / 5), y]], 6, k % 2 ? '#fffaf0' : '#d8432f');
  }
  c.translate(top[0], top[1]);
  c.rotate(anim === 'active' ? -0.15 : 0.25);
  blob(c, [[-22, 12], [-24, -18], [6, -28], [44, -18], [48, 4], [20, 16]], '#5fa3bd', { line: 5, dx: -5, dy: -5 });
  blob(c, round(40, -8, 13, 15, r), '#fffaf0', { line: 4, shade: 0 });
  if (anim === 'active' || anim === 'windup') grin(c, 22, 0, 22, 14, 6);
  for (const x of [-2, 18]) {
    blob(c, round(x, -26, 11, 11, r), '#fffaf0', { line: 4, shade: 0 });
    pieEye(c, x, -26, 8, 9, b.eye, [0.5, 0.2], x < 5 ? -0.3 : 0.3);
  }
  c.restore();
};

const popper: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const swell = at(b, { windup: 1.1 + i * 0.16, active: 1.5, sleep: 0.9 + s * 0.04 }, 1);
  const hot = anim === 'windup' || anim === 'active';
  c.translate(0, anim === 'stalk' ? -Math.abs(s) * 10 : 0);
  for (const k of [-1, 1]) {
    hose(c, [k * 7, -14], [k * 9 + (anim === 'stalk' ? s * k * 8 : 0), -2], 3, 5);
    shoe(c, k * 9 + (anim === 'stalk' ? s * k * 8 : 0), -2, 7, 0, '#7a3d22', r);
  }
  c.translate(hot ? (i % 2) * 4 - 2 : 0, -30 * swell);
  c.scale(swell, swell);
  gouache(c, () => blobPath(c, [[0, -30], [20, -10], [22, 12], [0, 24], [-22, 12], [-20, -10]]), hot ? '#e8602c' : '#e8a92f', { line: 4.5, dx: -5, dy: -5 });
  if (hot) for (const [x, y] of [[-14, -14], [16, -18], [-4, -28]] as const) blob(c, round(x, y, 9, 8, r), '#fffaf0', { line: 3, shade: 0.05 });
  pieEye(c, -4, -2, 6, 9, b.eye, [0.5, 0], -0.3);
  pieEye(c, 11, -2, 6, 9, b.eye, [0.5, 0], 0.3);
  if (hot) grin(c, 4, 11, 10, 7, 4);
  else line(c, [[-2, 12], [4, 10], [10, 12]], 3);
  if (anim !== 'sleep') for (const k of [-1, 1]) line(c, [[k * 24, -22], [k * 30, -32], [k * 26, -40]], 3.5, '#e8602c');
};

const cog: Draw = (c, b) => {
  const { anim, i, t, r } = b;
  const rolling = anim === 'active';
  c.translate(0, -36);
  c.save();
  c.rotate(rolling ? t * Math.PI * 0.5 : anim === 'windup' ? -i * 0.2 : anim === 'stagger' ? b.s * 0.4 : 0);
  const teeth: Pt[] = [];
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    const q = k % 4 < 2 ? 37 : 27;
    teeth.push([Math.cos(a) * q, Math.sin(a) * q]);
  }
  gouache(c, () => {
    c.beginPath();
    teeth.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }, '#c29a45', { line: 5, dx: -5, dy: -5 });
  c.restore();
  blob(c, round(0, 0, 21, 21, r, 0.01), '#e8cf8a', { line: 4, dx: -3, dy: -3 });
  pieEye(c, -5, -3, 6, 9, b.eye, [0.5, 0], -0.3);
  pieEye(c, 9, -3, 6, 9, b.eye, [0.5, 0], 0.3);
  if (rolling || anim === 'windup') grin(c, 3, 9, 10, 6, 4);
  else line(c, [[-3, 11], [3, 9], [9, 11]], 3);
  if (rolling) for (const k of [0, 1]) line(c, [[-44 - k * 8, -12 + k * 22], [-64 - k * 8, -12 + k * 22]], 5);
};

/** A dressmaker's bust on a stand, with a target sewn on and a good-natured face. */
const dummy: Draw = (c, b) => {
  const { anim, s, r } = b;
  const hit = anim === 'stagger';
  for (const x of [-20, 20]) line(c, [[0, -20], [x, -2]], 9);
  for (const x of [-20, 20]) line(c, [[0, -20], [x, -2]], 4, '#c58a4a');
  c.translate(0, -22);
  c.rotate(hit ? s * 0.32 : s * 0.03);
  line(c, [[0, 0], [0, -20]], 11);
  line(c, [[0, 0], [0, -20]], 5, '#c58a4a');
  gouache(c, () => blobPath(c, [[-20, -16], [-17, -40], [-29, -64], [-20, -80], [0, -84], [20, -80], [29, -64], [17, -40], [20, -16], [0, -11]]), '#d9b98c', { line: 5, dx: -5, dy: -5 });
  line(c, [[-19, -40], [0, -36], [19, -40]], 2.5);
  for (const [q, k] of [[15, '#c8412f'], [10, '#fff3cf'], [5, '#c8412f']] as const) blob(c, round(0, -57, q, q, r, 0.01), k, { line: 2.5, shade: 0 });
  gouache(c, () => blobPath(c, round(0, -104, 22, 21, r, 0.015)), '#efe0bd', { line: 5, dx: -4, dy: -4 });
  pieEye(c, -4, -106, 5.5, 8.5, hit ? 'cross' : 'open', [0.5, 0], -0.2);
  pieEye(c, 11, -106, 5.5, 8.5, hit ? 'cross' : 'open', [0.5, 0], 0.2);
  line(c, hit ? [[-1, -91], [4, -94], [9, -91]] : [[-4, -95], [4, -90], [12, -95]], 3);
  blob(c, round(0, -127, 8, 6, r), '#2f7f7a', { line: 4, shade: 0.1 });
};

const DRAW: Record<MobKind, Draw> = { lint, moth, peg, soldier, sock, popper, cog, dummy, ...PLACE_MOBS };

/** Origin at the feet, facing right. */
export function drawMob(c: Ctx, kind: MobKind, anim: MobAnim, i: number): void {
  const t = i / MOB_FRAMES[anim];
  const eye: EyeMood = anim === 'sleep' ? 'shut' : anim === 'stagger' ? 'cross' : anim === 'recover' ? 'shut' : 'angry';
  c.save();
  DRAW[kind](c, { anim, i, t, s: Math.sin(t * Math.PI * 2), eye, r: pen(i * 13 + anim.length + kind.length) });
  c.restore();
}
