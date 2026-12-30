import { MOBS } from '../../sim/enemies/mobs/index.ts';
import type { MobKind } from '../../sim/types.ts';
import { detail } from './paint.ts';
import { drawPicture, hasPicture } from './pictures.ts';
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
  const stretch = at(b, { sleep: 0.82 + s * 0.05, stalk: 1 + s * 0.14, windup: 0.85 - i * 0.12, active: 1.12, recover: 0.8 + s * 0.05 }, 0.9);
  const leap = anim === 'active';
  c.translate(0, -(anim === 'stalk' ? Math.max(0, s) * 20 : leap ? 24 : 0));
  for (const x of [-12, 13]) {
    hose(c, [x, -14], [x + (leap ? -14 : 0), -2], 3, 6);
    shoe(c, x + (leap ? -14 : 0), -2, 8, leap ? 0.6 : 0, '#6b3a22', r);
  }
  c.translate(0, -32 * stretch - 4);
  c.rotate(leap ? 0.25 : anim === 'stagger' ? s * 0.3 : 0);
  c.scale(1 / Math.sqrt(stretch), stretch);
  blob(c, round(-32, 11, 12, 11, r, 0.2), '#edd9cd', { line: 3.5, dx: -4, dy: -5 });
  for (const x of [-13, 12]) {
    const flop = anim === 'sleep' || anim === 'recover' ? 0.88 : leap ? -1.25 : anim === 'windup' ? -0.56 * i : 0.13 * s - 0.18;
    c.save();
    c.translate(x, -23);
    c.rotate(flop + Math.sign(x) * 0.18);
    if (!detail(c, 'tuft', -13, -59, 26, 65)) {
      blob(c, [[-7, 4], [-12, -36], [-4, -53], [8, -50], [11, -27], [6, 8]], '#b7a397', { line: 4, dx: -2, dy: -2 });
      blob(c, [[-3, 1], [-7, -36], [1, -47], [6, -32], [3, 1]], '#ea9484', { line: 1.5, dx: -2, dy: -3 });
      line(c, [[-6, -34], [-7, -40], [-2, -45]], 2.3, '#ffe3c6');
    }
    c.restore();
  }
  if (!detail(c, 'dust', -43, -41, 86, 82)) {
    const fuzz = Array.from({ length: 48 }, (_, k): Pt => {
      const a = (k / 48) * Math.PI * 2;
      const q = [32, 39, 33][k % 3]! + r() * 5;
      return [Math.cos(a) * q, Math.sin(a) * q * 0.93];
    });
    blob(c, fuzz, '#ac97a1', { line: 4.2, shade: 0.24, dx: -5, dy: -7 });
    for (let k = 0; k < 18; k++) {
      const angle = (k / 18) * Math.PI * 2;
      c.save();
      c.rotate(angle);
      line(c, [[25, -6], [35 + r() * 2, -1], [29, 5]], 2.6, k > 9 && k < 17 ? '#f9e2c6' : '#6b505e');
      line(c, [[17, 4], [23, -3], [21, -5]], 1.7, '#7356609e');
      c.restore();
    }
  }
  blob(c, round(9, 8, 18, 13, r), '#ecd5bc', { line: 0, dx: -3, dy: -5 });
  pieEye(c, -1, -8, 8.5, 10.5, b.eye, [0.6, 0.3], -0.47);
  pieEye(c, 17, -8, 7.5, 10, b.eye, [0.6, 0.3], 0.47);
  if (anim === 'windup' || leap) grin(c, 9, 11, 14, 10, 4);
  else {
    line(c, [[-3, 13], [8, 7], [20, 13]], 3);
    blob(c, [[7, 10], [17, 11], [16, 20], [7, 19]], '#fff4dd', { line: 2, shade: 0 });
    line(c, [[12, 12], [11, 18]], 1.5);
  }
  blob(c, round(11, 2, 5.8, 4.2, r), '#df584c', { line: 2, dx: -2, dy: -1 });
  line(c, [[9, 1], [11, 0]], 2, '#ffdbb2');
  for (const k of [-1, 1]) for (const d of [0, 7]) line(c, [[10 + k * 13, 5 + d * 0.6], [10 + k * 32, 4 + d]], 1.6, '#472729');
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
    if (!detail(c, 'mothwing', 0, -47, 63, 81)) {
      gouache(c, () => blobPath(c, [[0, -8], [26, -42], [58, -38], [56, -6], [30, 8]]), '#c7b48c', { line: 4, dx: -4, dy: -4 });
      gouache(c, () => blobPath(c, [[0, 4], [32, 8], [40, 30], [16, 28]]), '#a8946c', { line: 4, dx: -3, dy: -3 });
      line(c, [[15, -16], [26, -35], [50, -34]], 3, '#efcf7c');
      line(c, [[15, 4], [39, 1], [48, -13]], 3, '#775244');
      for (const [q, tone] of [[11, '#793837'], [8, '#e79737'], [5, '#133e4d']] as const) blob(c, round(39, -22, q, q, r), tone, { line: 1.5, shade: 0 });
      for (const [x, y] of [[32, 16], [27, 20], [21, 23], [36, 11]] as const) blob(c, round(x, y, 2, 2, r), '#ffdfa4', { line: 1, shade: 0 });
    }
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
      c.scale(1, j);
      if (!detail(c, 'jaw', -12, 0, 53, 15)) {
        gouache(c, () => blobPath(c, [[-10, 2], [32, 2], [36, 9], [6, 13], [-10, 9]]), '#d9a560', { line: 4, dx: -2, dy: -3 });
      }
      c.restore();
    }
  }
  if (!detail(c, 'shell', -37, -51, 74, 46)) {
    blob(c, [[-34, -14], [-30, -38], [0, -48], [30, -38], [34, -14], [0, -6]], '#d8694a', { line: 5, dx: -6, dy: -6 });
  }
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
  if (!detail(c, 'coat', -23, -67, 46, 46)) {
    gouache(c, () => { c.beginPath(); c.roundRect(-18, -62, 36, 38, 8); }, '#c8412f', { line: 4.5, dx: -4, dy: -4 });
    line(c, [[-14, -58], [14, -30]], 4, '#fffaf0');
    line(c, [[14, -58], [-14, -30]], 4, '#fffaf0');
  }
  blob(c, round(1, -76, 16, 15, r), '#f7dfb6', { line: 4, dx: -3, dy: -3 });
  pieEye(c, -2, -77, 5, 7, b.eye, [0.6, 0], -0.3);
  pieEye(c, 10, -77, 5, 7, b.eye, [0.6, 0], 0.3);
  if (!detail(c, 'shako', -21, -132, 46, 50)) {
    gouache(c, () => { c.beginPath(); c.roundRect(-15, -116, 32, 32, 6); }, '#26232e', { line: 4.5, dx: -3, dy: -3 });
    line(c, [[-16, -88], [22, -88]], 5);
    star(c, 2, -101, 6, '#f2c230');
  }
  // Popgun: up while marching, level to fire.
  const aim = anim === 'windup' || anim === 'active';
  c.save();
  c.translate(12, aim ? -52 : -44);
  c.rotate(aim ? 0 : -1.2);
  if (!detail(c, 'popgun', -23, -11, 71, 24)) {
    line(c, [[-14, 0], [42, 0]], 12);
    line(c, [[-14, 0], [42, 0]], 5.5, '#8a5a34');
  }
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
  if (!detail(c, 'socktoe', -27, -30, 82, 49)) {
    blob(c, [[-22, 12], [-24, -18], [6, -28], [44, -18], [48, 4], [20, 16]], '#5fa3bd', { line: 5, dx: -5, dy: -5 });
    blob(c, round(40, -8, 13, 15, r), '#fffaf0', { line: 4, shade: 0 });
  }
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
  if (hot) c.filter = 'hue-rotate(-21deg) saturate(1.4)';
  if (!detail(c, 'kernel', -26, -34, 52, 61)) {
    gouache(c, () => blobPath(c, [[0, -30], [20, -10], [22, 12], [0, 24], [-22, 12], [-20, -10]]), hot ? '#e8602c' : '#e8a92f', { line: 4.5, dx: -5, dy: -5 });
  }
  if (hot) c.filter = 'none';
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
  if (!detail(c, 'watch', -41.5, -41.5, 83, 83)) {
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
    blob(c, round(0, 0, 21, 21, r, 0.01), '#e8cf8a', { line: 4, dx: -3, dy: -3 });
  }
  c.restore();
  pieEye(c, -5, -3, 6, 9, b.eye, [0.5, 0], -0.3);
  pieEye(c, 9, -3, 6, 9, b.eye, [0.5, 0], 0.3);
  if (rolling || anim === 'windup') grin(c, 3, 9, 10, 6, 4);
  else line(c, [[-3, 11], [3, 9], [9, 11]], 3);
  if (rolling) for (const k of [0, 1]) line(c, [[-44 - k * 8, -12 + k * 22], [-64 - k * 8, -12 + k * 22]], 5);
};

const mouse: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const dash = anim === 'active';
  const low = anim === 'sleep' || anim === 'recover';
  c.translate(anim === 'windup' ? -i * 5 : 0, dash ? -4 : anim === 'stalk' ? -Math.abs(s) * 4 : 0);
  for (const x of [-20, 18]) {
    blob(c, round(x, -8, 11, 11, r, 0.01), '#d9a13a', { line: 4.5, dx: -2, dy: -2 });
    line(c, [[x + Math.cos(b.t * 6.28) * 7, -8 + Math.sin(b.t * 6.28) * 7], [x - Math.cos(b.t * 6.28) * 7, -8 - Math.sin(b.t * 6.28) * 7]], 3);
  }
  hose(c, [-38, -22], [-76, -30 + s * 9], 14, 5);
  if (!detail(c, 'tinmouse', -45, -62, 103, 54)) {
    gouache(c, () => blobPath(c, [[-42, -14], [-40, -46], [-6, -60], [30, -42], [54, -20], [44, -10], [0, -8]]), '#8d98a4', { line: 5, dx: -6, dy: -6 });
    line(c, [[-20, -54], [-14, -32], [-18, -12]], 3, 'rgba(29,20,16,.55)');
    for (const [x, y] of [[-30, -22], [-8, -18], [8, -46]] as const) blob(c, round(x, y, 2.6, 2.6, r), INK, { line: 0, shade: 0 });
  }
  blob(c, round(10, -58, 13, 14, r), '#e8b0a0', { line: 4.5, dx: -2, dy: -2 });
  blob(c, round(54, -20, 6, 5, r), '#d8432f', { line: 3.5, shade: 0 });
  pieEye(c, 30, -34, 6.5, 9, b.eye, [0.5, 0.2], 0.3);
  if (dash || anim === 'windup') grin(c, 38, -16, 9, 7, 4, false);
  // The key. It stops when the mouse does.
  c.save();
  c.translate(-18, -62);
  c.scale(low ? 1 : Math.cos(b.t * Math.PI * 2) || 0.2, 1);
  if (!detail(c, 'windup', -20, -28, 40, 36)) {
    line(c, [[0, 6], [0, -8]], 8);
    for (const k of [-1, 1]) {
      c.beginPath();
      c.ellipse(k * 9, -17, 9, 8, 0, 0, Math.PI * 2);
      c.lineWidth = 9;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#e8bd4a';
      c.stroke();
    }
  }
  c.restore();
  if (dash) for (const k of [0, 1]) line(c, [[-60 - k * 8, -20 - k * 16], [-82 - k * 8, -20 - k * 16]], 5);
};

const bee: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const down = anim === 'sleep' || anim === 'recover';
  c.translate(0, -(down ? 26 : 66 + s * 9));
  c.rotate(anim === 'active' ? 0.55 : anim === 'windup' ? -0.3 : anim === 'stagger' ? s * 0.5 : 0);
  const flap = down ? 0.35 : i % 2 ? 0.55 : 1;
  for (const k of [-0.5, 0.25]) {
    c.save();
    c.translate(-4, -18);
    c.rotate(k);
    c.scale(1, flap);
    blob(c, [[0, 0], [-15, -34], [0, -52], [15, -34]], 'rgba(214,236,240,.85)', { line: 4, shade: 0 });
    c.restore();
  }
  // A dressmaker's pin where the sting should be.
  line(c, [[-30, 4], [-62, 14]], 8);
  line(c, [[-30, 4], [-62, 14]], 3.5, '#dfe6e4');
  if (!detail(c, 'bee_fur', -43, -27, 76, 53)) {
    const body = () => blobPath(c, round(-6, 0, 31, 23, pen(4), 0.01));
    gouache(c, body, '#f2c230', { line: 5, dx: -5, dy: -5 });
    c.save();
    body();
    c.clip();
    for (const x of [-24, -6]) line(c, [[x, -26], [x + 5, 0], [x, 26]], 9, '#3b2a24');
    c.restore();
  }
  blob(c, round(24, -4, 18, 17, r), '#fbe08a', { line: 4.5, dx: -3, dy: -3 });
  for (const x of [18, 30]) {
    hose(c, [x, -20], [x + 8, -36], 5, 3);
    blob(c, round(x + 8, -38, 4, 4, r), '#d8432f', { line: 2.5, shade: 0 });
  }
  pieEye(c, 20, -6, 5.5, 8, b.eye, [0.5, 0.2], -0.3);
  pieEye(c, 32, -6, 5, 7.5, b.eye, [0.5, 0.2], 0.3);
};

const duck: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const go = anim === 'active';
  c.translate(anim === 'windup' ? -i * 5 : 0, go ? -4 : 0);
  c.rotate(go ? 0.12 * s : anim === 'windup' ? -0.14 : anim === 'stagger' ? s * 0.3 : s * 0.04);
  if (!detail(c, 'duckling', -58, -99, 111, 100)) {
    gouache(c, () => blobPath(c, [[-52, -30], [-40, -8], [4, -2], [40, -12], [42, -34], [10, -44], [-30, -38], [-58, -52]]), '#f7c92e', { line: 5, dx: -6, dy: -6 });
    blob(c, [[-28, -30], [-4, -36], [12, -24], [-8, -14]], '#e8a91c', { line: 4, shade: 0 });
    blob(c, round(24, -64, 27, 26, r, 0.01), '#fbd84a', { line: 5, dx: -5, dy: -5 });
  }
  const open = go || anim === 'windup' ? 9 : 2;
  blob(c, [[44, -68], [74, -66 - open], [70, -58 - open], [46, -58]], '#e8602c', { line: 4, shade: 0 });
  blob(c, [[44, -56], [70, -54 + open], [46, -48]], '#d04a1c', { line: 4, shade: 0 });
  pieEye(c, 20, -70, 7, 10, b.eye, [0.5, 0], -0.3);
  pieEye(c, 35, -70, 6, 9, b.eye, [0.5, 0], 0.3);
  if (go) for (const [x, y] of [[-66, -10], [-80, -26], [-60, -32]] as const) blob(c, round(x, y, 8, 8, r), 'rgba(255,255,255,.9)', { line: 3, shade: 0 });
};

const ant: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const run = anim === 'stalk' || anim === 'active';
  c.translate(anim === 'windup' ? -i * 4 : 0, anim === 'active' ? -8 : 0);
  for (const [x, k] of [[-14, 1], [0, -1], [14, 1]] as const) for (const o of [0, 1]) hose(c, [x, -16], [x + (o ? 10 : -10) + (run ? s * k * 9 : 0), 0], o ? 6 : -6, 4);
  blob(c, round(-28, -20, 20, 15, r, 0.01), '#7a2f24', { line: 4.5, dx: -4, dy: -4 });
  blob(c, round(0, -18, 11, 9, r), '#8f3a2c', { line: 4 });
  blob(c, round(24, -26, 18, 17, r, 0.01), '#a04432', { line: 4.5, dx: -4, dy: -4 });
  for (const k of [-6, 8]) hose(c, [22 + k * 0.5, -40], [28 + k, -56 + s * 3], 6, 3);
  pieEye(c, 21, -29, 5.5, 8, b.eye, [0.5, 0], -0.3);
  pieEye(c, 33, -29, 5, 7.5, b.eye, [0.5, 0], 0.3);
  if (anim === 'active' || anim === 'windup') line(c, [[38, -18], [48, -14], [40, -10]], 4);
  // Whatever it has made off with.
  if (!detail(c, 'sugarcube', -42, -61, 29, 29)) {
    gouache(c, () => { c.beginPath(); c.roundRect(-40, -54, 24, 20, 3); }, '#fffaf0', { line: 4, dx: -3, dy: -3 });
  }
};

const car: Draw = (c, b) => {
  const { anim, i, t, s, r } = b;
  const go = anim === 'active';
  c.translate(anim === 'windup' ? -i * 7 : 0, go ? -Math.abs(s) * 4 : 0);
  c.rotate(go ? -0.08 : anim === 'stagger' ? s * 0.2 : 0);
  if (!detail(c, 'saloon', -58, -72, 121, 65)) {
    gouache(c, () => blobPath(c, [[-54, -14], [-52, -36], [-30, -42], [-18, -66], [18, -66], [28, -42], [54, -36], [58, -14], [0, -8]]), '#d8432f', { line: 5, dx: -6, dy: -6 });
    gouache(c, () => { c.beginPath(); c.roundRect(-14, -60, 28, 19, 4); }, '#bfe0ee', { line: 4, shade: 0 });
    line(c, [[-50, -24], [54, -24]], 5, '#fffaf0');
  }
  for (const x of [-30, 32]) {
    c.save();
    c.translate(x, -10);
    c.rotate(t * Math.PI * 2 * (go ? 2 : 1));
    if (!detail(c, 'wheel', -17, -17, 34, 34)) {
      blob(c, round(0, 0, 14, 14, r, 0.01), '#2c2a33', { line: 4.5 });
      line(c, [[8, 0], [-8, 0]], 4, '#f2c230');
    }
    c.restore();
  }
  pieEye(c, 36, -38, 7, 9, b.eye, [0.5, 0], -0.3);
  pieEye(c, 50, -38, 6, 8, b.eye, [0.5, 0], 0.3);
  if (go || anim === 'windup') grin(c, 47, -18, 11, 7, 4, false);
  // Key in the roof.
  c.save();
  c.translate(0, -68);
  c.scale(anim === 'recover' ? 1 : Math.cos(t * 6.28) || 0.2, 1);
  if (!detail(c, 'windup', -20, -33, 40, 36)) {
    line(c, [[0, 2], [0, -10]], 7);
    for (const k of [-1, 1]) blob(c, round(k * 9, -16, 9, 8, r), '#e8bd4a', { line: 4, shade: 0 });
  }
  c.restore();
  if (go) for (const k of [0, 1]) line(c, [[-68 - k * 8, -14 - k * 16], [-92 - k * 8, -14 - k * 16]], 5);
};

const snip: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const gape = at(b, { windup: 0.5 + i * 0.12, active: 0.02, recover: 0.12 }, 0.28 + s * 0.05);
  for (const [x, k] of [[-22, 1], [-6, -1], [12, 1]] as const) hose(c, [x, -20], [x - 6 + (anim === 'stalk' ? s * k * 7 : 0), 0], -7, 5);
  // The blades go in front, and so does it.
  for (const k of [-1, 1]) {
    c.save();
    c.translate(20, -30);
    c.rotate(k * gape);
    c.scale(1, -k);
    if (!detail(c, 'blade', -11, -11, 91, 23)) {
      gouache(c, () => blobPath(c, [[0, -7], [40, -9], [76, 0], [40, 6], [0, 7]]), '#dfe6e4', { line: 4.5, dx: -3, dy: -3 });
      line(c, [[8, 0], [60, 0]], 2.5, 'rgba(29,20,16,.4)');
    }
    c.restore();
  }
  if (!detail(c, 'beetle', -49, -64, 77, 59)) {
    gouache(c, () => blobPath(c, [[-46, -16], [-44, -48], [-10, -62], [22, -48], [26, -20], [-8, -8]]), '#3f8a6a', { line: 5, dx: -6, dy: -6 });
    line(c, [[-14, -61], [-10, -10]], 4);
    for (const [x, y] of [[-30, -42], [-28, -24], [4, -46]] as const) blob(c, round(x, y, 5, 5, r), '#f2c230', { line: 2.5, shade: 0 });
  }
  blob(c, round(20, -30, 8, 8, r), '#d9b252', { line: 4 });
  pieEye(c, 10, -56, 7, 9, b.eye, [0.5, 0.2], -0.3);
  pieEye(c, 25, -53, 6, 8, b.eye, [0.5, 0.2], 0.3);
};

const spark: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const low = anim === 'sleep' || anim === 'recover';
  const hot = anim === 'windup' || anim === 'active';
  c.translate(0, -(low ? 26 : 52 + s * 7));
  const q = (low ? 35 : 48) + (hot ? i * 5 : 0);
  c.save();
  c.rotate(i * 0.2);
  if (!detail(c, 'glint', -q, -q, q * 2, q * 2)) {
    const burst = (q: number, fill: string, turn: number, ink: number) => gouache(c, () => {
      c.beginPath();
      for (let k = 0; k < 16; k++) c.lineTo(Math.cos((k / 16) * 6.283 + turn) * q * (k % 2 ? 0.6 : 1), Math.sin((k / 16) * 6.283 + turn) * q * (k % 2 ? 0.6 : 1));
      c.closePath();
    }, fill, { line: ink, shade: 0 });
    burst((low ? 32 : 46) + (hot ? i * 5 : 0), '#f2a52c', 0, 5);
    burst((low ? 24 : 34) + (hot ? i * 3 : 0), '#ffe38a', -i * 0.4, 0);
  }
  c.restore();
  blob(c, round(0, 0, 18, 17, r), '#fffbe6', { line: 4, shade: 0 });
  pieEye(c, -5, -3, 5.5, 8, b.eye, [0.5, 0], -0.3);
  pieEye(c, 8, -3, 5.5, 8, b.eye, [0.5, 0], 0.3);
  if (hot) grin(c, 2, 8, 9, 5, 3, false);
  if (!low) for (const k of [0, 1, 2]) {
    const a = k * 2.1 + i * 0.7;
    line(c, [[Math.cos(a) * 40, Math.sin(a) * 40], [Math.cos(a + 0.16) * 50, Math.sin(a + 0.16) * 50], [Math.cos(a) * 60, Math.sin(a) * 60]], 4, '#fff3b0');
  }
};

const spider: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const hung = anim === 'sleep';
  const up = hung ? 66 + s * 5 : anim === 'active' ? 22 : 0;
  if (hung) line(c, [[0, -120 - up * 0.3], [0, -400]], 3, 'rgba(240,236,250,.8)');
  c.translate(anim === 'windup' ? -i * 5 : 0, -up);
  for (const k of [-1, 1]) for (const [j, reach] of [[0, 54], [1, 42], [2, 30]] as const) {
    const lift = anim === 'stalk' ? Math.max(0, s * (j % 2 ? k : -k)) * 9 : 0;
    const foot: Pt = hung ? [k * (20 + j * 8), 8 + j * 5] : [k * reach + (anim === 'active' ? 14 : 0), -lift];
    line(c, [[k * 12, -30], [k * (reach * 0.8), -58 + j * 10], foot], 5.5);
  }
  // The body is a bobbin, which is where the thread comes from.
  if (!detail(c, 'purple', -37, -66, 74, 56)) {
    gouache(c, () => { c.beginPath(); c.roundRect(-24, -56, 48, 38, 6); }, '#7a5aa8', { line: 5, dx: -5, dy: -5 });
    for (let y = -50; y < -22; y += 7) line(c, [[-22, y], [22, y]], 2.4, 'rgba(29,20,16,.45)');
    for (const x of [-26, 26]) blob(c, round(x, -37, 7, 25, r, 0.01), '#d79c57', { line: 4.5 });
  }
  for (const [x, y, q] of [[-9, -42, 7], [9, -42, 7], [-3, -28, 4], [6, -28, 4]] as const) q > 5 ? pieEye(c, x, y, q, q + 2, hung ? 'shut' : b.eye, [0.3, 0.2], x < 0 ? -0.3 : 0.3) : blob(c, round(x, y, q, q, r), '#fffaf0', { line: 2.5, shade: 0 });
  if (anim === 'active' || anim === 'windup') for (const x of [-6, 6]) line(c, [[x, -20], [x + 1, -8]], 5, '#fffaf0');
};

const dancer: Draw = (c, b) => {
  const { anim, i, t, s, r } = b;
  const spin = anim === 'active';
  const turn = spin ? Math.cos(t * 6.28) : 1;
  c.translate(0, anim === 'stalk' ? -Math.abs(s) * 6 : 0);
  c.rotate(anim === 'windup' ? -0.12 * i : anim === 'recover' ? 0.16 + s * 0.06 : anim === 'stagger' ? s * 0.4 : 0);
  line(c, [[0, 0], [0, -36]], 6);
  blob(c, [[-7, 0], [0, -12], [7, 0]], '#e58aa0', { line: 3.5, shade: 0 });
  if (!spin) line(c, [[0, -34], [18, -22 + s * 3], [8, -14]], 5);
  if (!detail(c, 'tutu', -44, -86, 88, 62)) {
    gouache(c, () => blobPath(c, [[-42, -36], [-30, -52], [0, -58], [30, -52], [42, -36], [20, -30], [0, -34], [-20, -30]]), '#f7c4d0', { line: 4.5, dx: -5, dy: -5 });
    blob(c, [[-11, -52], [-13, -78], [0, -84], [13, -78], [11, -52]], '#d86a8a', { line: 4.5, dx: -3, dy: -3 });
  }
  const arm = spin ? 34 * turn : 22;
  for (const k of [-1, 1]) hose(c, [k * 9, -76], [k * arm, spin ? -78 : -104 - s * 3], k * 6, 4);
  blob(c, round(0, -100, 19, 19, r, 0.01), '#fff3e2', { line: 4.5, dx: -3, dy: -3 });
  blob(c, round(0, -124, 10, 10, r), '#5b3a24', { line: 4 });
  blob(c, [[-19, -102], [-12, -120], [12, -120], [19, -102], [0, -112]], '#5b3a24', { line: 3.5, shade: 0 });
  pieEye(c, -5 + turn * 3, -98, 5, 8, b.eye, [0.4, 0], -0.3);
  pieEye(c, 8 * (turn || 0.2) + 1, -98, 5, 8, b.eye, [0.4, 0], 0.3);
  if (spin) for (const y of [-40, -80]) line(c, [[-50, y], [-30, y + 7], [30, y + 7], [50, y]], 4, 'rgba(255,250,230,.9)');
};

const snowman: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const throwing = anim === 'active';
  c.translate(0, anim === 'stalk' ? -Math.abs(s) * 5 : 0);
  c.rotate(anim === 'windup' ? -0.05 * i : throwing ? 0.1 : anim === 'stagger' ? s * 0.25 : s * 0.02);
  blob(c, round(0, -26, 38, 30, r, 0.01), '#f4f9fd', { line: 5, dx: -7, dy: -7 });
  blob(c, round(2, -72, 26, 25, r, 0.01), '#ffffff', { line: 5, dx: -5, dy: -5 });
  for (const y of [-34, -20]) blob(c, round(8, y, 4, 4, r), INK, { line: 1, shade: 0 });
  line(c, [[-22, -52], [0, -46], [26, -52]], 13);
  line(c, [[-22, -52], [0, -46], [26, -52]], 7, '#d8432f');
  line(c, [[-12, -48], [-18, -26]], 11);
  line(c, [[-12, -48], [-18, -26]], 5.5, '#d8432f');
  if (!detail(c, 'cap', -31, -145, 65, 59)) {
    gouache(c, () => blobPath(c, [[-26, -84], [-20, -112], [4, -122], [26, -110], [30, -84], [2, -90]]), '#2f4a7a', { line: 5, dx: -4, dy: -4 });
    star(c, 4, -102, 9, '#f2c230');
  }
  blob(c, [[16, -76], [46, -70], [16, -64]], '#e8802c', { line: 4, shade: 0 });
  pieEye(c, 2, -78, 6, 8, b.eye, [0.5, 0], -0.3);
  pieEye(c, 17, -80, 5, 7, b.eye, [0.5, 0], 0.3);
  const hand: Pt = throwing ? [58, -60] : anim === 'windup' ? [-34, -96 - i * 5] : [34, -36];
  hose(c, [18, -46], hand, 8, 5, '#5b3a24');
  if (anim === 'windup') blob(c, round(hand[0], hand[1] - 8, 13, 13, r), '#ffffff', { line: 4 });
};

const robin: Draw = (c, b) => {
  const { anim, i, s, r } = b;
  const low = anim === 'sleep' || anim === 'recover';
  const fly = anim === 'active';
  c.translate(anim === 'windup' ? -i * 5 : 0, fly ? -26 : anim === 'stalk' ? -Math.abs(s) * 16 : 0);
  c.rotate(fly ? 0.2 : anim === 'windup' ? -0.25 : anim === 'stagger' ? s * 0.4 : 0);
  if (!fly) for (const x of [-6, 8]) line(c, [[x, -14], [x + 2, 0], [x + 11, 0]], 4);
  blob(c, [[-34, -30], [-66, -46], [-60, -28]], '#6a4a34', { line: 4.5, shade: 0 });
  blob(c, round(0, -36, 35, low ? 25 : 30, r, 0.01), '#7a563c', { line: 5, dx: -5, dy: -5 });
  blob(c, [[12, -58], [34, -38], [22, -12], [2, -18], [0, -42]], '#e0502c', { line: 3.5, shade: 0.1, dx: -3, dy: -3 });
  c.save();
  c.translate(-8, -40);
  c.rotate(fly ? -0.9 + (i % 2) * 1.2 : 0.2);
  if (!detail(c, 'feathers', -47, -13, 53, 34)) {
    blob(c, [[0, -6], [-34, -10], [-42, 6], [-10, 12]], '#5a3d2a', { line: 4.5, dx: -3, dy: -3 });
  }
  c.restore();
  blob(c, [[34, -54], [54, -46], [34, -42]], '#e3a72f', { line: 4, shade: 0 });
  pieEye(c, 15, -55, 6, 8, b.eye, [0.5, 0], -0.3);
  pieEye(c, 28, -56, 5.5, 7.5, b.eye, [0.5, 0], 0.3);
};

const flake: Draw = (c, b) => {
  const { anim, i, t, s, r } = b;
  const hot = anim === 'windup' || anim === 'active';
  const k = hot ? 1.08 + i * 0.12 : anim === 'sleep' ? 0.85 : 1;
  c.translate(0, -(anim === 'sleep' ? 34 : 46 + s * 6));
  c.scale(k, k);
  c.save();
  c.rotate(t * 1.047 * (hot ? 2 : 1));
  if (!detail(c, 'ice', -52, -52, 104, 104)) {
    for (const [w, col] of [[13, INK], [6.5, '#d6f0fa']] as const) for (let q = 0; q < 6; q++) {
      const a = q * 1.047;
      const p = (d: number, o: number): Pt => [Math.cos(a + o) * d, Math.sin(a + o) * d];
      line(c, [[0, 0], p(42, 0)], w, col);
      line(c, [p(38, -0.34), p(27, 0), p(38, 0.34)], w * 0.8, col);
    }
  }
  c.restore();
  blob(c, round(0, 0, 20, 20, r, 0.01), hot ? '#ffffff' : '#bfe6f5', { line: 4.5, dx: -3, dy: -3 });
  pieEye(c, -5, -3, 6, 8.5, b.eye, [0.5, 0], -0.3);
  pieEye(c, 9, -3, 6, 8.5, b.eye, [0.5, 0], 0.3);
  if (hot) grin(c, 3, 9, 10, 6, 4, false);
  else line(c, [[-3, 10], [3, 8], [9, 10]], 3);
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
  if (!detail(c, 'form', -30, -94, 60, 87)) {
    gouache(c, () => blobPath(c, [[-20, -16], [-17, -40], [-29, -64], [-20, -80], [0, -84], [20, -80], [29, -64], [17, -40], [20, -16], [0, -11]]), '#d9b98c', { line: 5, dx: -5, dy: -5 });
    line(c, [[-19, -40], [0, -36], [19, -40]], 2.5);
  }
  for (const [q, k] of [[15, '#c8412f'], [10, '#fff3cf'], [5, '#c8412f']] as const) blob(c, round(0, -57, q, q, r, 0.01), k, { line: 2.5, shade: 0 });
  gouache(c, () => blobPath(c, round(0, -104, 22, 21, r, 0.015)), '#efe0bd', { line: 5, dx: -4, dy: -4 });
  pieEye(c, -4, -106, 5.5, 8.5, hit ? 'cross' : 'open', [0.5, 0], -0.2);
  pieEye(c, 11, -106, 5.5, 8.5, hit ? 'cross' : 'open', [0.5, 0], 0.2);
  line(c, hit ? [[-1, -91], [4, -94], [9, -91]] : [[-4, -95], [4, -90], [12, -95]], 3);
  blob(c, round(0, -127, 8, 6, r), '#2f7f7a', { line: 4, shade: 0.1 });
};

const DRAW: Record<MobKind, Draw> = { lint, moth, peg, soldier, sock, popper, cog, dummy, mouse, bee, duck, ant, car, snip, spark, spider, dancer, snowman, robin, flake, ...PLACE_MOBS };

/** Origin at the feet, facing right. */
export function drawMob(c: Ctx, kind: MobKind, anim: MobAnim, i: number): void {
  const t = i / MOB_FRAMES[anim];
  const eye: EyeMood = anim === 'sleep' ? 'shut' : anim === 'stagger' ? 'cross' : anim === 'recover' ? 'shut' : 'angry';
  c.save();
  const { looks, art } = MOBS[kind];
  const s = Math.sin(t * Math.PI * 2);
  if (hasPicture(art)) {
    // One picture has to do for everything, so it breathes, rears back and lunges.
    const [squash, tilt, up] = anim === 'sleep' ? [0.94 + s * 0.03, 0, 0] : anim === 'stalk' ? [1 + s * 0.06, s * 0.08, Math.abs(s) * 9] : anim === 'windup' ? [0.84, -0.2 - i * 0.06, 0]
      : anim === 'active' ? [1.12, 0.32, 8] : anim === 'recover' ? [0.86 + s * 0.03, 0.05, 0] : [0.9, s * 0.3, 0];
    c.translate(0, -up);
    c.rotate(tilt);
    c.scale(1 / Math.sqrt(squash), squash);
    drawPicture(c, art, 0, 2, 110, 110);
  } else (DRAW[kind] ?? DRAW[looks ?? 'lint'])(c, { anim, i, t, s, eye, r: pen(i * 13 + anim.length + kind.length) });
  c.restore();
}
