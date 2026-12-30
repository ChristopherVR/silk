import type { Graphics } from 'pixi.js';
import type { Card, CardArt } from '../../sim/story.ts';
import { drawBoss } from './boss.ts';
import { drawHero } from './hero.ts';
import { INK, blob, blobPath, gouache, hose, line, pen, pieEye, round, star, type Ctx, type Pt, shoe } from './ink.ts';
import { drawProp } from './props.ts';
import { CALL_PICTURES, backdrop, detail, hasBackdrop, hasFlutter, picture, type Plate } from './paint.ts';
import { bezel, needle, oval, sheen, spindle, wheel as flywheel } from './brass.ts';

/**
 * Storybook plates, 1600 x 900, painted as sheets of glass one behind another. The stage slides
 * a camera past them, so near things move more than far ones: the multiplane trick of the era.
 */
export const CARD = { w: 1600, h: 900 };
/** Every sheet is painted this far past the frame, so the camera can wander. */
export const BLEED = { l: -260, t: -150, r: 1860, b: 1050 };

/** Where a shot has got to. */
export interface Beat {
  /** Ticks since the shot opened. */
  t: number;
  /** 0..1 through the shot. */
  p: number;
  /** Ticks since its nth line began; negative before. */
  since: (n: number) => number;
}
export interface Sheet {
  /** 1 moves with the picture, less is further away, more is nearer. */
  depth: number;
  /** Local rectangle for a small moving part. A full painting uses BLEED. */
  bounds?: typeof BLEED;
  /** Drawings to cycle. 1 is a held painting. */
  frames?: number;
  /** Light rather than paint. */
  add?: boolean;
  draw?: (c: Ctx, i: number, r: () => number, card: Card) => void;
  /** Drawn afresh each frame, for what has to happen on cue. */
  live?: (g: Graphics, b: Beat, card: Card) => void;
  /** Choose the drawing instead of cycling. */
  pose?: (b: Beat) => number;
  alpha?: (b: Beat) => number;
  shift?: (b: Beat) => Pt;
}

const rect = (c: Ctx, x: number, y: number, w: number, h: number, q = 6) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
function sky(c: Ctx, top: string, bottom: string): void {
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(BLEED.l, BLEED.t, 2120, 1200);
  // Brushwork.
  const r = pen(71);
  for (let i = 0; i < 90; i++) {
    const [x, y, w] = [r() * 2120 - 260, r() * 1200 - 150, 160 + r() * 420];
    c.globalAlpha = 0.03 + r() * 0.03;
    line(c, [[x - w, y], [x, y + r() * 40 - 20], [x + w, y + r() * 30 - 15]], 26 + r() * 70, i % 2 ? '#fff' : '#201018');
  }
  c.globalAlpha = 1;
}
function glow(c: Ctx, x: number, y: number, q: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, q);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - q, y - q, q * 2, q * 2);
}
function at(c: Ctx, x: number, y: number, k: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  draw();
  c.restore();
}
function floorboards(c: Ctx, y: number, a: string, b: string): void {
  c.fillStyle = a;
  c.fillRect(BLEED.l, y, 2120, BLEED.b - y);
  for (let i = -13; i < 14; i++) line(c, [[800 + i * 95, y], [800 + i * 95 + (i * 165 * (BLEED.b - y)) / 240, BLEED.b]], 6, b);
  line(c, [[BLEED.l, y], [BLEED.r, y]], 9);
}
function wallpaper(c: Ctx, base: string, stripe: string, motif: string): void {
  c.fillStyle = base;
  c.fillRect(BLEED.l, BLEED.t, 2120, 1200);
  for (let x = -240; x < BLEED.r; x += 120) {
    c.fillStyle = stripe;
    c.fillRect(x, BLEED.t, 60, 1200);
    c.globalAlpha = 0.5;
    for (let y = -60; y < 700; y += 120) star(c, x + 90, y + (Math.abs(x / 120) % 2) * 60, 12, motif, 5);
    c.globalAlpha = 1;
  }
}

function house(c: Ctx, at: 'day' | 'night' | 'dark', r: () => number): void {
  const lit = at !== 'dark';
  const day = at === 'day';
  const wall = day ? '#c9a878' : lit ? '#7d6a80' : '#5b5270';
  gouache(c, () => blobPath(c, [[560, 760], [530, 430], [610, 400], [1000, 380], [1070, 440], [1050, 760], [800, 772]]), wall, { line: 10, dx: -20, dy: -10 });
  gouache(c, () => blobPath(c, [[480, 450], [660, 220], [720, 160], [900, 190], [1130, 420], [1120, 460], [800, 430], [500, 470]]), day ? '#a9604f' : '#4d3a5a', { line: 11, dx: -16, dy: -16 });
  gouache(c, rect(c, 930, 150, 70, 130), day ? '#8a5a4a' : '#4a3448', { line: 9 });
  // Shingles, and in winter a thick quilt of snow.
  for (let y = 0; y < 3; y++) for (let k = 0; k < 6; k++) line(c, [[620 + k * 80 - y * 26, 300 + y * 46], [645 + k * 80 - y * 24, 316 + y * 46], [670 + k * 80 - y * 22, 298 + y * 46]], 5, 'rgba(30,12,24,.35)');
  if (!day) {
    gouache(c, () => blobPath(c, [[560, 344], [660, 212], [722, 146], [906, 176], [1080, 350], [1020, 330], [960, 262], [880, 250], [820, 218], [740, 232], [690, 282], [630, 316]]), '#dfe6f8', { line: 8, shade: 0.14 });
    gouache(c, () => blobPath(c, [[920, 156], [930, 130], [966, 120], [1004, 132], [1010, 158], [966, 164]]), '#dfe6f8', { line: 7, shade: 0.14 });
  }
  for (const [x, y] of [[640, 520], [900, 510]] as const) {
    gouache(c, rect(c, x, y, 110, 110, 10), lit ? '#ffe08a' : '#3a3350', { line: 9, shade: 0.1 });
    line(c, [[x + 55, y], [x + 55, y + 110]], 8);
    line(c, [[x, y + 55], [x + 110, y + 55]], 8);
  }
  gouache(c, () => blobPath(c, [[770, 764], [766, 640], [812, 604], [860, 640], [856, 764]]), day ? '#5b7f86' : '#3c5a62', { line: 9 });
  blob(c, round(842, 700, 7, 7, r), '#f2c230', { line: 4, shade: 0 });
}
function letter(c: Ctx, torn: boolean, silver: boolean): void {
  c.save();
  c.rotate(-0.09);
  const edge: Pt[] = [[-230, -290], [230, -290]];
  if (torn && !silver) for (let k = 0; k <= 10; k++) edge.push([230 - k * 46, 10 + (k % 2 ? 34 : -8) + Math.sin(k) * 18]);
  else edge.push([230, 250], [-230, 250]);
  gouache(c, () => {
    c.beginPath();
    edge.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }, '#f7eeda', { line: 9, dx: -10, dy: -10 });
  c.fillStyle = INK;
  c.font = '40px Limelight, serif';
  c.textAlign = 'left';
  const rows = ['My dear old thing,', 'Gone to have my', 'eyes seen to.', ...(torn && !silver ? [] : ['Home by spring.', 'Do try to rest.'])];
  rows.forEach((t, k) => c.fillText(t, -190, -216 + k * 78 + (k > 2 ? 12 : 0)));
  if (silver) {
    line(c, [[-236, -22], [0, -12], [236, -26]], 10);
    line(c, [[-236, -22], [0, -12], [236, -26]], 4, '#cfdcff');
    for (let k = 0; k < 9; k++) line(c, [[-212 + k * 52, -30], [-204 + k * 52, -4]], 7, '#cfdcff');
  }
  c.restore();
}
function spool(c: Ctx, color: string, i: number): void {
  const r = pen(i + 4);
  blob(c, round(0, 150, 190, 48, r, 0.008), '#b97a3d', { line: 11 });
  gouache(c, () => blobPath(c, [[-140, -150], [0, -130], [140, -150], [156, 0], [140, 140], [0, 158], [-140, 140], [-156, 0]]), color, { line: 11, dx: -30, dy: -12 });
  c.globalAlpha = 0.4;
  for (let y = -130; y < 140; y += 20) line(c, [[-146, y], [0, y + 26], [146, y]], 5);
  c.globalAlpha = 1;
  blob(c, round(0, -160, 186, 46, r, 0.008), '#d79c57', { line: 11, dx: -8, dy: -8 });
  blob(c, round(0, -164, 46, 12, r, 0.01), INK, { line: 2, shade: 0 });
  for (const [w, k] of [[17, INK], [8, color]] as const) {
    c.beginPath();
    c.moveTo(150, 40);
    c.bezierCurveTo(330, 40 + Math.sin(i) * 14, 300, 250, 640, 190);
    c.lineWidth = w;
    c.lineCap = 'round';
    c.strokeStyle = k;
    c.stroke();
  }
}
function sleeve(c: Ctx, a: Pt, b: Pt, bend: number, width: number, far = false): void {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const q = bend / Math.hypot(dx, dy);
  const elbow: Pt = [a[0] + dx / 2 - dy * q, a[1] + dy / 2 + dx * q];
  for (const [off, w, color] of [[0, width + 6, '#1b151e'], [0, width, '#092936'], [4, width - 10, far ? '#123d46' : '#0f4c51'], [9, width - 24, far ? '#1e5352' : '#196362'], [13, 2.4, far ? '#497663' : '#98ae83']] as const) {
    line(c, [[a[0], a[1] - off], [elbow[0], elbow[1] - off], [b[0], b[1] - off]], w, color);
  }
}

function oak(c: Ctx, x: number, y: number, w: number): void {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, 46, 10);
  c.fillStyle = sheen(c, x, y, 0, 46, ['#f2b467', '#934827', '#bf7641', '#73331d', '#572516', '#884524']);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.stroke();
  c.clip();
  const rand = pen(873);
  for (let i = 0; i < 95; i++) {
    const a = x + w * rand(), b = y + 5 + rand() * 35;
    line(c, [[a, b], [a + 50, b + 6 * rand() - 3], [a + 70 + rand() * 100, b]], 1.7, rand() > 0.66 ? '#ffdf763c' : '#2d0c153d');
  }
  for (const a of [x + 24, x + w - 24]) oval(c, a, y + 21, 7, 8, sheen(c, a - 7, y + 13, 14, 16), 2);
  c.restore();
}

/** The Seamstress: seen from behind, or in silhouette, until the very end. */
function seamstress(c: Ctx, front: boolean, r: () => number): void {
  const jacket = () => blobPath(c, [[-120, 250], [-104, 60], [-90, 9], [0, -30], [90, 9], [104, 60], [126, 250], [0, 268]]);
  gouache(c, jacket, '#135759', { line: 6, dx: -14, dy: -10 });
  c.save();
  jacket();
  c.clip();
  c.fillStyle = sheen(c, -123, 0, 246, 9, ['#d7b069', '#315d54', '#13464b', '#12525a', '#0a3038', '#585a39']);
  c.fillRect(-126, -32, 256, 308);
  for (let x = -90; x < 100; x += 30) line(c, [[x * 0.72, 40], [x * 0.73, 156], [x, 277]], 3, '#021e304e');
  for (const [offset, width, fill] of [[0, 18, '#3e241d'], [-7, 3, '#ffdb94'], [6, 2, '#dbac5a']] as const) {
    line(c, [[-115, 117 + offset], [0, 135 + offset], [115, 117 + offset]], width, fill);
  }
  c.restore();
  for (const s of [-1, 1]) {
    const y = s < 0 ? 150 : 119;
    sleeve(c, [s * 82, 31], [s * 145, y], s * 20, 44);
    oval(c, s * 145, y + 3, 22, 12, '#e2bd83', 3);
    oval(c, s * 151, y + 16, 16, 17, '#ad5942', 3);
  }
  if (front) for (const y of [66, 94, 125, 162, 198]) oval(c, 0, y, 8, 8, sheen(c, -8, y - 8, 16, 16), 2);
  if (!detail(c, front ? 'returning' : 'depart', -136, -259, 272, 304)) {
    blob(c, round(0, -96, 72, 76, r, 0.01), '#f0cfa8', { line: 9 });
    gouache(c, () => blobPath(c, [[-80, -92], [-84, -160], [0, -196], [84, -160], [80, -92], [40, -140], [-40, -140]]), '#e6e2de', { line: 8 });
    if (!front) {
      // Grey hair, combed down to a bun with a pin through it.
      blob(c, round(0, -110, 72, 74, r, 0.01), '#c4bcc2', { line: 8, dx: -9, dy: -9 });
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.3;
        line(c, [[Math.cos(a) * 60, -108 + Math.sin(a) * 62], [Math.cos(a + 0.35) * 46, -110 + Math.sin(a + 0.35) * 46], [Math.cos(a + 0.6) * 30, -112 + Math.sin(a + 0.6) * 28]], 4, 'rgba(70,56,66,.4)');
      }
      blob(c, round(0, -134, 40, 27, r, 0.01), '#b3aab2', { line: 6, dx: -6, dy: -6 });
      for (const q of [20, 10]) line(c, [[-q * 1.4, -128], [0, -134 - q * 0.9], [q * 1.4, -126]], 4, 'rgba(70,56,66,.6)');
    }
    else {
      for (const x of [-27, 33]) {
        blob(c, round(x, -98, 27, 27, r, 0.01), '#e6f3f2', { line: 8, shade: 0 });
        line(c, [[x - 13, -96], [x, -106], [x + 13, -96]], 6);
      }
      line(c, [[-6, -98], [6, -98]], 7);
      line(c, [[-22, -56], [4, -40], [30, -58]], 6);
      for (const x of [-46, 52]) blob(c, round(x, -66, 13, 9, r), '#e88f7f', { line: 0, shade: 0 });
    }
    gouache(c, () => blobPath(c, [[-110, -160], [0, -182], [110, -160], [70, -150], [58, -224], [0, -244], [-58, -224], [-70, -150]]), '#7a3d52', { line: 9 });
    star(c, 46, -176, 18, '#f2c230');
  }
}

// ---- light and lens

/** Paint it out of focus: near the lens, or far off. */
function soft(c: Ctx, px: number, draw: (c: Ctx) => void): void {
  const k = 0.5;
  const pad = document.createElement('canvas');
  pad.width = (BLEED.r - BLEED.l) * k;
  pad.height = (BLEED.b - BLEED.t) * k;
  const q = pad.getContext('2d')!;
  q.scale(k, k);
  q.translate(-BLEED.l, -BLEED.t);
  draw(q);
  c.save();
  c.filter = `blur(${px}px)`;
  c.drawImage(pad, BLEED.l, BLEED.t, BLEED.r - BLEED.l, BLEED.b - BLEED.t);
  c.restore();
}
/** Darkness everywhere but a pool of light. */
function pool(c: Ctx, x: number, y: number, inner: number, outer: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, inner, x, y, outer);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${a})`);
  c.fillStyle = g;
  c.fillRect(BLEED.l, BLEED.t, BLEED.r - BLEED.l, BLEED.b - BLEED.t);
}
/** A slanting beam, soft at the edges. */
function shaft(c: Ctx, pts: Pt[], rgb: string, a: number): void {
  soft(c, 16, (q) => {
    const g = q.createLinearGradient(pts[0]![0], pts[0]![1], pts[2]![0], pts[2]![1]);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    q.fillStyle = g;
    q.beginPath();
    pts.forEach(([x, y], k) => (k ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.fill();
  });
}
const wide = (c: Ctx, top: Pt[], fill: string, o?: Parameters<typeof gouache>[3]) => gouache(c, () => blobPath(c, [[-420, 1300], [-420, top[0]![1]], ...top, [2020, top.at(-1)![1]], [2020, 1300]]), fill, o);
const clamp = (k: number) => Math.max(0, Math.min(1, k));
const ease = (k: number) => clamp(k) ** 2 * (3 - 2 * clamp(k));
/** A flame's unsteadiness, 0..1. */
const flicker = (t: number) => 0.86 + Math.sin(t * 0.21) * 0.05 + Math.sin(t * 0.087 + 2) * 0.06 + Math.sin(t * 0.53) * 0.03;

const shade = (rgb: string, a: number, x = 800, y = 450, inner = 260, outer = 1050): Sheet => ({ depth: 1, draw: (c) => pool(c, x, y, inner, outer, rgb, a) });
const lamplight = (x: number, y: number, q: number, rgb: string, a: number, depth = 1): Sheet => ({ depth, add: true, draw: (c) => glow(c, x, y, q, rgb, a), alpha: (b) => flicker(b.t) });

// ---- scenery

function bough(c: Ctx, side: 1 | -1): void {
  const x = side > 0 ? 1900 : -300;
  const to = (dx: number, y: number): Pt => [x - side * dx, y];
  line(c, [to(0, 1080), to(150, 620), to(130, -160)], 150, '#0c0913');
  for (const [a, b, d, w] of [[to(140, 420), to(360, 260), to(560, 210), 44], [to(150, 250), to(340, 60), to(620, 20), 36], [to(380, 262), to(450, 160), to(560, 100), 18], [to(430, 236), to(520, 270), to(640, 300), 15], [to(420, 66), to(520, 110), to(660, 120), 14]] as const) line(c, [a, b, d], w, '#0c0913');
  for (const [a, b] of [[to(230, 330), to(540, 206)], [to(260, 130), to(590, 14)]] as const) line(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 34], b], 12, '#8f9ac2');
}
function pines(c: Ctx, y: number, tint: string, n: number, seed: number): void {
  const r = pen(seed);
  for (let k = 0; k < n; k++) {
    const x = -260 + (k / n) * 2120 + r() * 60;
    const h = 120 + r() * 130;
    if (Math.abs(x - 800) < 330) continue;
    c.fillStyle = tint;
    for (let q = 0; q < 3; q++) {
      const [w, top] = [h * (0.16 + q * 0.1), y - h + q * h * 0.25];
      c.beginPath();
      c.moveTo(x, top);
      c.quadraticCurveTo(x + w * 0.4, top + h * 0.3, x + w, top + h * 0.46);
      c.lineTo(x - w, top + h * 0.46);
      c.quadraticCurveTo(x - w * 0.4, top + h * 0.3, x, top);
      c.fill();
    }
  }
}
function moon(c: Ctx, x: number, y: number, q: number, r: () => number): void {
  glow(c, x, y, q * 5, '190,205,255', 0.5);
  blob(c, round(x, y, q, q, r, 0.006), '#f3efdc', { line: 0, shade: 0.12, dx: -14, dy: -12 });
  for (const [a, b, d] of [[-0.3, -0.2, 0.2], [0.35, 0.15, 0.13], [-0.05, 0.45, 0.16]] as const) blob(c, round(x + a * q, y + b * q, d * q, d * q, r), '#dcd8c8', { line: 0, shade: 0 });
}
/** The room where everything happens. The same wall in lamplight, at dusk and in spring. */
function wall(c: Ctx, base: string, stripe: string, motif: string, board: string, seam: string): void {
  wallpaper(c, base, stripe, motif);
  floorboards(c, 690, board, seam);
  c.fillStyle = seam;
  c.fillRect(BLEED.l, 640, 2120, 44);
  line(c, [[BLEED.l, 640], [BLEED.r, 640]], 7);
}
function windowPane(c: Ctx, x: number, y: number, w: number, h: number, frame: string, view: (c: Ctx) => void): void {
  c.save();
  rect(c, x, y, w, h, 10)();
  c.clip();
  view(c);
  c.restore();
  for (const [q, col] of [[30, INK], [18, frame]] as const) {
    rect(c, x, y, w, h, 10)();
    c.lineWidth = q;
    c.strokeStyle = col;
    c.stroke();
    line(c, [[x + w / 2, y], [x + w / 2, y + h]], q * 0.7, col);
    line(c, [[x, y + h * 0.45], [x + w, y + h * 0.45]], q * 0.7, col);
  }
  gouache(c, rect(c, x - 34, y + h + 4, w + 68, 30, 8), frame, { line: 8 });
}
function curtains(c: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  for (const s of [-1, 1]) {
    const e = x + w / 2 + s * (w / 2 + 46);
    gouache(c, () => blobPath(c, [[e, y - 44], [e - s * 130, y - 40], [e - s * 116, y + h * 0.4], [e - s * 40, y + h * 0.7], [e - s * 60, y + h + 70], [e + s * 26, y + h + 76], [e + s * 20, y + h * 0.4]]), fill, { line: 9, shade: 0.25 });
    for (const k of [30, 66]) line(c, [[e - s * k, y - 30], [e - s * (k + 4), y + h * 0.35], [e - s * (k * 0.5), y + h * 0.66]], 5, 'rgba(30,10,20,.4)');
  }
  line(c, [[x - 80, y - 46], [x + w + 80, y - 46]], 20);
  line(c, [[x - 80, y - 46], [x + w + 80, y - 46]], 9, '#d9b252');
}
function clock(c: Ctx, x: number, y: number): void {
  gouache(c, () => blobPath(c, [[x - 70, y - 90], [x, y - 150], [x + 70, y - 90], [x + 76, y + 200], [x, y + 226], [x - 76, y + 200]]), '#6d4629', { line: 9 });
  blob(c, round(x, y - 40, 56, 56, pen(4), 0.005), '#f4e7c5', { line: 8 });
  for (let k = 0; k < 12; k++) line(c, [[x + Math.sin(k * 0.5236) * 42, y - 40 - Math.cos(k * 0.5236) * 42], [x + Math.sin(k * 0.5236) * 48, y - 40 - Math.cos(k * 0.5236) * 48]], 4);
  gouache(c, rect(c, x - 40, y + 40, 80, 140, 8), '#2a1810', { line: 6, shade: 0 });
}
function armchair(c: Ctx, dark = false): void {
  for (const s of [-1, 1]) line(c, [[s * 130, -40], [s * 150, 20]], 24, '#6d4629');
  gouache(c, () => blobPath(c, [[-150, -60], [-170, -420], [0, -480], [170, -420], [150, -60]]), dark ? '#4a3348' : '#a9604f', { line: 11, dx: -14, dy: -14 });
  for (const [x, y] of [[-60, -350], [60, -350], [0, -270], [-70, -230], [70, -230]] as const) blob(c, round(x, y, 9, 8, pen(3)), dark ? '#33233a' : '#7f4238', { line: 4, shade: 0 });
  gouache(c, () => blobPath(c, [[-180, 0], [-190, -150], [0, -180], [190, -150], [180, 0], [0, 20]]), dark ? '#5a3f55' : '#c47a5c', { line: 11, dx: -12, dy: -12 });
  // Her shawl, where she left it.
  gouache(c, () => blobPath(c, [[-10, -480], [120, -470], [176, -380], [190, -190], [130, -170], [104, -300], [20, -420]]), dark ? '#4c6070' : '#5b9aa0', { line: 8, shade: 0.2 });
}

/** The Machine as it used to be: small, neat, and pleased to be asked. */
function oldMachine(c: Ctx, o: { eye: 'open' | 'shut' | 'wide'; mouth: 'smile' | 'flat' | 'oh'; look?: Pt; spin?: number; body?: string; /** How far down the needle is. */ stab?: number }, r: () => number): void {
  const body = o.body ?? '#2c2936';
  const wheel = o.spin ?? 0;
  flywheel(c, -190, -120, 42, 62, wheel);
  if (!detail(c, 'enamel', -207, -239, 430, 246)) {
    gouache(c, () => {
      c.beginPath();
      c.moveTo(-200, 0);
      c.lineTo(-200, -34);
      c.quadraticCurveTo(-164, -42, -164, -90);
      c.quadraticCurveTo(-176, -214, -80, -218);
      c.lineTo(120, -222);
      c.quadraticCurveTo(200, -218, 200, -140);
      c.lineTo(196, -86);
      c.quadraticCurveTo(160, -70, 134, -90);
      c.lineTo(130, -118);
      c.quadraticCurveTo(124, -138, 86, -138);
      c.lineTo(10, -138);
      c.quadraticCurveTo(-36, -134, -30, -86);
      c.quadraticCurveTo(-26, -40, 10, -34);
      c.lineTo(214, -34);
      c.lineTo(214, 0);
      c.closePath();
    }, body, { line: 10, shade: 0.4, dx: -10, dy: -12 });
    for (const [a, b, d] of [[[-126, -186], [-150, -120], [-112, -50]], [[-104, -40], [-60, -64], [-54, -110]], [[-170, -16], [0, -24], [190, -16]]] as const) line(c, [a, b, d], 5, '#d9b252');
    star(c, -96, -150, 13, '#d9b252');
  }
  spindle(c, 4, -247, 1, false, wheel);
  line(c, [[4, -272], [90, -300], [164, -226]], 5.5, '#6e1119');
  line(c, [[4, -273], [90, -301], [164, -227]], 2.4, '#ff5630');
  needle(c, 166, -51, o.stab ?? 0);
  bezel(c, 108, -172, 80, 44);
  for (const x of [80, 134]) {
    if (o.eye === 'shut') line(c, [[x - 15, -180], [x, -170], [x + 15, -180]], 7);
    else pieEye(c, x, -182, o.eye === 'wide' ? 17 : 13, o.eye === 'wide' ? 24 : 18, 'open', o.look ?? [0.2, 0.2]);
  }
  if (o.mouth === 'smile') line(c, [[78, -150], [106, -134], [136, -150]], 7);
  else if (o.mouth === 'flat') line(c, [[86, -146], [108, -147], [130, -145]], 7);
  else blob(c, round(108, -146, 10, 9, r), '#3a1b22', { line: 5, shade: 0 });
  for (const x of [52, 164]) blob(c, round(x, -158, 11, 7, r), '#e88f7f', { line: 0, shade: 0 });
}
function bench(c: Ctx, y: number): void {
  oak(c, 380, y, 1000);
  for (const x of [440, 1270]) gouache(c, rect(c, x, y + 44, 44, 500), '#7a4d2c', { line: 9 });
  for (const [x, w] of [[520, 180], [860, 240], [1130, 120]] as const) line(c, [[x, y + 20], [x + w / 2, y + 25], [x + w, y + 19]], 4, 'rgba(60,30,20,.45)');
}
/**
 * The two of them at work, the way it is really done: she sits at the needle end, both hands flat
 * on the cloth either side of the needle, and her foot rocks the treadle that turns the wheel.
 * `i` is one of four drawings of a single stitch.
 */
function sewing(c: Ctx, i: number, r: () => number): void {
  const push = [0, 7, 14, 6][i]!;
  const rock = [-0.13, -0.03, 0.11, 0.03][i]!;
  const turn = (i / 4) * Math.PI * 2;
  const top = 560;
  // The stool, and the iron stand with its flywheel, belt and treadle.
  for (const [x, dx] of [[510, -22], [610, 20]] as const) line(c, [[x, 650], [x + dx, 838]], 20), line(c, [[x, 650], [x + dx, 838]], 9, '#8a5a34');
  gouache(c, rect(c, 466, 630, 190, 30, 14), '#a86f40', { line: 9 });
  for (const [w, col] of [[22, INK], [10, '#4b4656']] as const) {
    line(c, [[850, top + 40], [820, 700], [800, 836]], w, col);
    line(c, [[1230, top + 40], [1260, 700], [1280, 836]], w, col);
    line(c, [[822, 740], [1262, 740]], w, col);
  }
  line(c, [[1192, top - 130], [1210, 690]], 6, '#6a3f24');
  line(c, [[1254, top - 130], [1066, 690]], 6, '#6a3f24');
  for (const [w, col] of [[24, INK], [12, '#6a6478']] as const) {
    c.beginPath();
    c.arc(1138, 690, 74, 0, Math.PI * 2);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  for (let k = 0; k < 6; k++) line(c, [[1138, 690], [1138 + Math.cos(turn + k * 1.047) * 66, 690 + Math.sin(turn + k * 1.047) * 66]], 7);
  c.save();
  c.translate(900, 822);
  c.rotate(rock);
  gouache(c, rect(c, -110, -10, 220, 24, 8), '#5a5468', { line: 9 });
  for (const x of [-70, -30, 10, 50]) line(c, [[x, 2], [x + 22, 2]], 5);
  c.restore();
  line(c, [[1000, 822 + rock * 100], [1138 + Math.cos(turn) * 34, 690 + Math.sin(turn) * 34]], 9);
  // Her far arm goes round behind the needle.
  sleeve(c, [640, 402], [912 + push, top - 26], 38, 35, true);
  // The bench, and the machine turned to face its needle toward her.
  oak(c, 720, top, 660);
  for (const [x, w] of [[1010, 180], [1230, 100]] as const) line(c, [[x, top + 20], [x + w / 2, top + 25], [x + w, top + 19]], 4, 'rgba(60,30,20,.45)');
  c.save();
  c.translate(1040, top + 4);
  c.scale(-1.06, 1.06);
  oldMachine(c, { eye: 'open', mouth: 'smile', look: [0.7, 0.35], spin: -turn, stab: [0, 12, 4, -6][i]! }, r);
  c.restore();
  // The cloth: out of her lap, flat under the needle, and off the back of the bench.
  gouache(c, () => blobPath(c, [[640, 640], [676, 580], [722, top - 12], [800, top - 16], [960, top - 14], [1010, top - 4], [990, top + 12], [900, top + 10], [850, top + 40], [800, top + 96], [742, top + 70], [700, top + 110], [650, 690]]), '#e9dcc0', { line: 8 });
  c.save();
  c.setLineDash([12, 10]);
  c.lineDashOffset = -push * 1.6;
  line(c, [[868, top - 6], [930, top - 5], [1000, top - 1]], 5, '#d8432f');
  c.restore();
  for (const [x, y, col] of [[748, top + 24, '#e8b03a'], [690, 640, '#3f7fc4']] as const) gouache(c, rect(c, x, y, 40, 36, 4), col, { line: 6 });
  blob(c, round(930 + push, top - 20, 27, 15, r, 0.02), '#e2bd94', { line: 7, shade: 0.08 });
  // Her: skirt over the knee, one shoe on the treadle.
  c.save();
  c.translate(872, 800 + rock * -20);
  c.rotate(rock);
  shoe(c, 0, 0, 27, 0, '#7a3d52', r);
  c.restore();
  hose(c, [768, 672], [866, 786 + rock * -16], -14, 28, '#c9879c');
  gouache(c, () => blobPath(c, [[480, 600], [540, 548], [640, 560], [764, 604], [812, 660], [796, 744], [704, 742], [600, 700], [500, 700], [468, 650]]), '#4d6f76', { line: 9, dx: -10, dy: -10 });
  const dress = () => blobPath(c, [[484, 640], [492, 500], [540, 384], [620, 350], [676, 396], [668, 500], [650, 640], [560, 668]]);
  gouache(c, dress, '#10404b', { line: 7, dx: -12, dy: -8 });
  c.save();
  dress();
  c.clip();
  c.fillStyle = sheen(c, 480, 496, 186, 46, ['#fbcb7d', '#2e776b', '#115a57', '#0f393f', '#205851', '#0a3034']);
  c.fillRect(474, 340, 220, 340);
  for (let j = 0; j < 8; j++) line(c, [[548 + j * 17, 397], [508 + j * 22, 484], [486 + j * 24, 640]], 2.8, '#00163130');
  c.restore();
  for (const [offset, width, fill] of [[0, 18, '#4a2618'], [-7, 3, '#f8c267'], [6, 2, '#c7833a']] as const) {
    line(c, [[499, 588 + offset], [580, 612 + offset], [655, 590 + offset]], width, fill);
  }
  gouache(c, () => blobPath(c, [[566, 392], [590, 330], [640, 320], [664, 392], [620, 412]]), '#f0cfa8', { line: 8 });
  gouache(c, () => blobPath(c, [[540, 384], [600, 366], [680, 392], [668, 420], [600, 400], [548, 416]]), '#e6d9c0', { line: 7 });
  if (!detail(c, 'profile', 519 + push * 0.2, 134, 267, 296)) {
    // Head bent over her work, so there is only hair, an ear, and the rim of the old spectacles.
    c.save();
    c.translate(656 + push * 0.2, 286);
    c.rotate(0.2);
    gouache(c, () => blobPath(c, [[-10, 72], [44, 76], [76, 38], [88, 10], [74, -34], [0, -70], [-60, -10]]), '#f0cfa8', { line: 9 });
    for (const [w, col] of [[14, INK], [6, '#d9b252']] as const) {
      line(c, [[18, 4], [66, 6]], w, col);
      c.beginPath();
      c.ellipse(74, 10, 9, 22, 0, 0, Math.PI * 2);
      c.lineWidth = w * 0.8;
      c.strokeStyle = col;
      c.stroke();
    }
    blob(c, round(56, 42, 12, 8, r), '#e88f7f', { line: 0, shade: 0 });
    gouache(c, () => blobPath(c, [[-66, 44], [-82, -20], [-40, -76], [30, -72], [62, -30], [30, -8], [16, 30], [-10, 66]]), '#c4bcc2', { line: 8, dx: -8, dy: -8 });
    for (const q of [0, 1, 2, 3]) line(c, [[34 - q * 12, -26 + q * 6], [-6 - q * 8, 4 + q * 8], [-44 - q * 4, 14 + q * 6]], 4, 'rgba(70,56,66,.4)');
    blob(c, round(12, 14, 13, 17, r, 0.01), '#f0cfa8', { line: 6 });
    blob(c, round(-76, 22, 36, 34, r, 0.01), '#b3aab2', { line: 7, dx: -6, dy: -6 });
    line(c, [[-96, 10], [-78, 20], [-62, 38]], 4, 'rgba(70,56,66,.6)');
    line(c, [[-116, 2], [-40, 40]], 5, '#d9b252');
    gouache(c, () => blobPath(c, [[-96, -42], [0, -70], [104, -52], [66, -38], [56, -116], [0, -138], [-58, -112], [-64, -34]]), '#7a3d52', { line: 9 });
    star(c, 20, -70, 17, '#f2c230');
    c.restore();
  }
  // The near arm last: it is nearest.
  sleeve(c, [572, 426], [790 + push, top - 27], 66, 46);
  for (let j = -2; j <= 2; j++) oval(c, 776 + push - j, top - 29 + j * 10, 11, 9, '#e7c798', 1.7);
  oval(c, 788 + push, top - 28, 12, 23, '#f0dca4', 3.6);
  oval(c, 785 + push, top - 29, 5, 6, '#fda935', 2);
  blob(c, round(818 + push, top - 20, 29, 15, r, 0.02), '#f0cfa8', { line: 7, shade: 0.08 });
  for (const q of [0, 1, 2]) line(c, [[826 + push, top - 26 + q * 6], [842 + push, top - 25 + q * 6]], 4);
}
/** Shears, pins and thread, big and dark against the lens. */
function clutter(c: Ctx, y: number, col: string): void {
  c.fillStyle = col;
  for (const [x, w, h] of [[-60, 190, 270], [150, 130, 190], [1490, 230, 320]] as const) {
    rect(c, x, y - h, w, h, 14)();
    c.fill();
    for (const q of [y - h, y - 18]) {
      rect(c, x - 26, q - 14, w + 52, 40, 14)();
      c.fill();
    }
  }
  blobPath(c, [[1180, y + 60], [1210, y - 90], [1320, y - 140], [1440, y - 90], [1470, y + 60]]);
  c.fill();
  for (const [x, t] of [[1250, -210], [1310, -270], [1375, -220]] as const) {
    line(c, [[1320, y - 60], [x, y + t]], 9, col);
    blob(c, round(x, y + t, 20, 20, pen(2)), col, { line: 0, shade: 0 });
  }
  c.fillRect(BLEED.l, y, 2120, 500);
}
const kite = (c: Ctx) => {
  gouache(c, () => { c.beginPath(); c.moveTo(0, -130); c.lineTo(90, 0); c.lineTo(0, 150); c.lineTo(-90, 0); c.closePath(); }, '#d8432f', { line: 9 });
  line(c, [[0, -130], [0, 150]], 6);
  line(c, [[-90, 0], [90, 0]], 6);
  gouache(c, rect(c, 14, -56, 44, 40, 4), '#e3a72f', { line: 5 });
  line(c, [[0, 150], [40, 210], [10, 280]], 6, '#f2c230');
};
const coat = (c: Ctx) => {
  line(c, [[-80, -110], [0, -150], [80, -110]], 9);
  gouache(c, () => blobPath(c, [[-100, -110], [100, -110], [160, 60], [90, 60], [96, 230], [-96, 230], [-90, 60], [-160, 60]]), '#3d5a86', { line: 9 });
  gouache(c, rect(c, 10, 80, 60, 64), '#e3a72f', { line: 5 });
  for (const y of [-60, 0, 60]) blob(c, round(-14, y, 9, 9, pen(2)), '#f2c230', { line: 4 });
};
const winterView = (c: Ctx) => {
  if (backdrop(c, 'road')) return;
  sky(c, '#1a2140', '#6576a8');
  pines(c, 470, '#2b355c', 26, 9);
  wide(c, [[600, 470], [1300, 450]], '#c9d3ec', { line: 0, dx: 0, dy: -10 });
};
const springView = (c: Ctx) => {
  if (backdrop(c, 'homecoming')) return;
  sky(c, '#9ed0d8', '#fff0c0');
  wide(c, [[500, 470], [1000, 400], [1500, 450]], '#8fae62', { line: 6, dx: 0, dy: -12 });
  line(c, [[900, 560], [1040, 470], [1240, 420]], 24, '#e0c48c');
};
const STITCH = '#d8432f';
/** Match each light to an object in the finished plate. Positions are in the 1600 x 900 aperture. */
const scenes: Partial<Record<CardArt, Plate>> = {
  duet: 'stitchwork', leaving: 'farewell', letter: 'postscript', waiting: 'midnight', shroud: 'locksmith',
  machine: 'command', oath: 'oath', lamp: 'waking', warning: 'warning', velvet: 'velvet', home: 'spring',
  king: 'regret', door: 'locksmith', needle: 'stitch', dawn: 'daylight', cloth: 'coverlet', chair: 'coverlet',
  silver: 'pardon', quiet: 'silence', key: 'threshold', curtain: 'encore',
};
const after: Partial<Record<NonNullable<Card['boss']>, Plate>> = {
  baron: 'undone', mangle: 'rinsed', kettle: 'cooled', jack: 'jackbox',
};
const reveals: Record<string, Plate> = {
  ...CALL_PICTURES,
  red3: 'hearth', blue3: 'rinse', gold3: 'steam', green3: 'toybox', silver3: 'scrap', true2: 'pardon',
};

/** A fleeting reflection on brass or polished glass. */
const glint = (x: number, y: number, time: number, size = 18): Sheet => ({
  depth: 1, add: true, live(g, b) {
    const t = (b.t - time) / 23;
    if (Math.abs(t) >= 1) return;
    const light = 0.5 + 0.5 * Math.cos(Math.PI * t);
    const r = size * light;
    const u = r * 0.16;
    g.poly([x, y - r, x + u, y - u, x + r, y, x + u, y + u, x, y + r, x - u, y + u, x - r, y, x - u, y - u])
      .fill({ color: 0xfff4c4, alpha: 0.94 * light });
  },
});
const lightAt = (x: number, y: number, radius: number, intensity: number, color = '255,162,49'): Sheet => ({
  depth: 1, add: true, draw: c => glow(c, x, y, radius, color, intensity), alpha: b => flicker(b.t) * (0.65 + 0.35 * Math.sin(b.t / 28)),
});

// The table stays still. The moth drops onto a loose corner, tugs once and
// carries it away at "vanished". All six drawings register on its front feet.
const wing = [0, 1, 2, 3, 4, 5, 2, 1];
const fly = (t: number): Pt => {
  const arrive = 1 - ease((t + 93) / 147);
  const lift = ease((t - 125) / 112);
  const effort = Math.sin(clamp((t - 93) / 32) * Math.PI);
  const x = 1217 + 527 * arrive + 638 * lift + 8 * effort;
  const y = 634 - 135 * arrive - 313 * lift - 10 * effort
    + Math.sin(t * .17) * (arrive + lift) * 11 - Math.sin(arrive * Math.PI * 2) * 43 + Math.sin(lift * Math.PI * 2) * 23;
  return [x, y];
};
const theft: Sheet[] = [
  {
    depth: 1, bounds: { l: -98, t: -46, r: 98, b: 46 },
    draw(c) {
      c.scale(1, .45);
      glow(c, 0, 0, 94, '25,4,13', .67);
    },
    shift(b) {
      const t = b.since(1), [x, y] = fly(t);
      const height = Math.max(0, 634 - y);
      return [x + 22 + height * .29, y + 7 + height * .9];
    },
    alpha: b => ease((b.since(1) + 66) / 112) * (1 - ease((b.since(1) - 118) / 78)),
  },
  {
    depth: 1, bounds: { l: -202, t: -15, r: 22, b: 94 },
    shift: b => fly(Math.max(54, b.since(1))),
    draw(c) {
      c.shadowColor = '#3c1408a1';
      c.shadowBlur = 5;
      c.shadowOffsetY = 5;
      const fold = c.createLinearGradient(0, 0, 30, 75);
      fold.addColorStop(0, '#facc84');
      fold.addColorStop(.38, '#ffecbe');
      fold.addColorStop(.43, '#ffc275');
      fold.addColorStop(1, '#b57041');
      c.fillStyle = fold;
      c.beginPath();
      c.moveTo(4, -3);
      c.bezierCurveTo(-53, 12, -103, 38, -180, 52);
      for (const [x, y] of [[-162, 57], [-156, 63], [-150, 60], [-125, 69], [-114, 66], [-90, 75], [-82, 70], [-69, 73]] as const) c.lineTo(x, y);
      c.quadraticCurveTo(-19, 65, 4, -3);
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = '#fff2c1';
      c.lineWidth = 2;
      c.stroke();
    },
  },
  {
    depth: 1, frames: 6, bounds: { l: -75, t: -144, r: 133, b: 78 },
    shift: b => fly(b.since(1)),
    pose(b) {
      const t = b.since(1);
      return t >= 54 && t < 96 ? 0 : wing[Math.floor(b.t / 2) % wing.length]!;
    },
    draw(c, i) {
      detail(c, 'flutter_' + i, -66, i < 3 ? -136 : -124, 190, 190);
    },
  },
];

function closeUp(card: Card, still: boolean): Sheet[] | null {
  let print = card.art === 'freed' && card.boss ? after[card.boss]
    : reveals[card.lines[0] ?? ''] ?? scenes[card.art];
  if (print === 'postscript' && !still && hasBackdrop('notepaper') && hasFlutter()) print = 'notepaper';
  if (!print || !hasBackdrop(print)) return null;
  const base: Sheet = { depth: 1, draw: c => picture(c, print, 800, 450, 1620) };
  const lights: Sheet[] = [];
  switch (print) {
    case 'keyhole':
      lights.push(lightAt(52, 744, 308, .38), glint(646, 306, 97, 16), glint(1135, 398, 284, 15));
      break;
    case 'goldpath':
      lights.push(lightAt(424, 131, 290, .38), lightAt(1220, 124, 290, .38),
        glint(705, 718, 37, 20), glint(847, 646, 60, 19), glint(773, 577, 78, 17), glint(842, 501, 97, 15), glint(583, 241, 258));
      break;
    case 'dearie':
      lights.push(lightAt(1077, 528, 274, .4), lightAt(118, 262, 190, .21), glint(488, 373, 133), glint(1102, 335, 318));
      break;
    case 'stitchwork':
      lights.push(glint(871, 696, 91, 22), glint(622, 281, 158, 14));
      break;
    case 'farewell':
      lights.push(lightAt(155, 392, 180, .31), glint(574, 106, 144, 16));
      break;
    case 'postscript':
    case 'notepaper':
      lights.push(lightAt(104, 95, 470, .24), glint(764, 93, 86, 17));
      if (print === 'notepaper') lights.push(...theft);
      break;
    case 'midnight':
      lights.push(lightAt(853, 573, 245, .31), {
        depth: 1, add: true, draw: c => glow(c, 916, 683, 145, '255,151,62', .66),
        alpha: b => card.lines[0] === 'intro8' ? ease((b.since(0) + 15) / 72) * flicker(b.t) : .1,
      });
      break;
    case 'locksmith':
      lights.push(lightAt(842, 431, 270, .32), glint(829, 83, 94));
      break;
    case 'command':
      lights.push(lightAt(357, 675, 189, .42), glint(709, 185, 116));
      break;
    case 'oath':
      lights.push(glint(976, 324, 37, 19), lightAt(1460, 126, 190, .3));
      break;
    case 'waking':
      lights.push(lightAt(812, 501, 465, .58), {
        depth: 1, draw: c => pool(c, 810, 493, 40, 890, '6,5,19', .96),
        alpha: b => .92 - .62 * ease((b.since(0) + 6) / 83) - .3 * ease(b.since(1) / 42),
      }, {
        depth: 1, add: true, draw: c => glow(c, 810, 504, 1060, '255,218,115', .8),
        alpha: b => ease((b.since(1) - 32) / 80),
      });
      break;
    case 'warning':
      lights.push(glint(535, 117, 80));
      break;
    case 'velvet':
      lights.push(glint(195, 118, 19, 44), glint(799, 191, 154, 25));
      break;
    case 'undone':
      lights.push(glint(781, 418, 176, 12));
      break;
    case 'rinsed':
      lights.push(glint(403, 180, 100), glint(705, 514, 248, 12));
      break;
    case 'cooled':
      lights.push(lightAt(137, 240, 383, .3), glint(825, 490, 109, 13));
      break;
    case 'jackbox':
      lights.push(glint(1103, 411, 200), glint(801, 784, 50));
      break;
    case 'regret':
      lights.push(lightAt(1484, 420, 299, .46), glint(781, 454, 117, 14));
      break;
    case 'hearth':
      lights.push(lightAt(1360, 80, 530, .3), glint(898, 636, 86, 19), glint(1352, 587, 240));
      break;
    case 'rinse':
      lights.push(glint(871, 280, 73, 28), glint(292, 538, 147), glint(1245, 469, 238));
      break;
    case 'steam':
      lights.push(lightAt(120, 105, 318, .38), glint(763, 385, 91, 23));
      break;
    case 'toybox':
      lights.push(glint(685, 427, 128, 24), glint(1049, 232, 363, 27));
      break;
    case 'scrap':
      lights.push(lightAt(1443, 129, 361, .32), glint(807, 382, 78), glint(1226, 603, 263, 26));
      break;
    case 'pardon':
      lights.push(lightAt(119, 114, 384, .18), glint(674, 501, 122), glint(1023, 507, 158));
      break;
    case 'silence':
      lights.push(glint(1058, 384, 166, 13), lightAt(887, 553, 250, .17));
      break;
    case 'threshold':
      lights.push(glint(720, 320, 92), {
        depth: 1, add: true, draw: c => glow(c, 766, 619, 344, '255,215,105', .58),
        alpha: b => ease((b.p - .72) / .13),
      });
      break;
    case 'stitch':
      lights.push(glint(789, 551, 75), glint(774, 737, 158, 26));
      break;
    case 'encore':
      lights.push({ depth: 1, draw: c => {
        c.textAlign = 'center';
        c.font = '44px Ranchers, sans-serif';
        c.fillStyle = '#311019';
        c.fillText('The knots are tighter next time', 802, 683);
        c.fillStyle = '#ffe8b3';
        c.fillText('The knots are tighter next time', 800, 680);
      }, alpha: b => ease((b.t - 108) / 60) });
      break;
    case 'spring':
      lights.push(glint(761, 101, 119, 20), glint(899, 295, 436, 15));
      break;
  }
  return [base, ...lights, shade('7,4,14', .46, 800, 430, 528, 1080)];
}

const signature: Sheet[] = [
  { depth: .85, draw(c) {
    sky(c, '#092131', '#103d3d');
    glow(c, 800, 428, 780, '100,175,141', .23);
    for (let j = -1; j < 19; j++) for (let i = -1; i < 22; i++) {
      const x = i * 84 + (j % 2) * 42;
      const y = j * 56;
      c.strokeStyle = 'rgba(224,181,116,.085)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - 42, y);
      c.lineTo(x, y + 56);
      c.lineTo(x + 42, y);
      c.stroke();
      c.fillStyle = 'rgba(245,207,127,.25)';
      c.beginPath();
      c.arc(x, y + 1, 1.8, 0, 2 * Math.PI);
      c.fill();
    }
    pool(c, 800, 425, 340, 1000, '2,3,12', .97);
  } },
  { depth: 1, draw(c) {
    c.save();
    c.shadowBlur = 25;
    c.shadowColor = '#100617cf';
    c.shadowOffsetY = 19;
    if (!picture(c, 'wordmark', 800, 444, 1130)) {
      c.font = '258px Limelight, serif';
      c.textAlign = 'center';
      c.fillStyle = '#ffd475';
      c.fillText('SILK', 800, 515);
    }
    c.restore();
  }, alpha: b => ease((b.t + 1) / 24) },
  glint(532, 222, 39, 29), glint(981, 391, 73, 26), glint(759, 581, 103, 18),
];

// ---- the plates

const night: Sheet[] = [
  { depth: 0.15, draw: (c, _i, r) => {
    sky(c, '#0d1230', '#5b628f');
    const q = pen(17);
    for (let k = 0; k < 120; k++) blob(c, round(q() * 2100 - 250, q() * 620 - 140, 1.5 + q() * 2.5, 1.5 + q() * 2.5, r), '#fff', { line: 0, shade: 0 });
    moon(c, 1240, 170, 92, r);
  } },
  { depth: 0.4, draw: (c) => {
    soft(c, 3, (q) => {
      pines(q, 690, '#28305a', 30, 3);
      wide(q, [[100, 660], [700, 610], [1300, 650]], '#7e8ab8', { line: 0, shade: 0.2, dx: 0, dy: -20 });
      pines(q, 740, '#1b2146', 22, 12);
    });
  } },
];
const snowfield = (c: Ctx) => {
  wide(c, [[-80, 740], [300, 672], [800, 736], [1300, 662], [1700, 740]], '#cdd6ee', { line: 10, dx: 0, dy: -26, shade: 0.2 });
  line(c, [[240, 1100], [560, 830], [812, 772]], 78, '#aab4d6');
  for (const [x, y] of [[480, 880], [548, 842], [610, 818], [672, 798], [728, 784]] as const) blob(c, round(x, y, 11, 6, pen(3)), '#7f8ab4', { line: 0, shade: 0 });
};
const fence: Sheet = { depth: 1.7, draw: (c) => soft(c, 7, (q) => {
  for (let k = 0; k < 13; k++) line(q, [[-240 + k * 170, 1060], [-240 + k * 170 + (k % 3) * 8, 880 - (k % 2) * 16]], 30, '#0c0913');
  for (const y of [930, 1000]) line(q, [[-300, y], [800, y + 16], [1900, y - 6]], 20, '#0c0913');
  bough(q, 1);
  bough(q, -1);
}) };

const PLATES: Record<CardArt, Sheet[]> = {
  lane: [
    ...night,
    { depth: 0.9, draw: (c, _i, r) => { if (!backdrop(c, 'lane')) { snowfield(c); house(c, 'night', r); } } },
    { depth: 0.9, live: (g, b) => {
      const brick = hasBackdrop('lane');
      for (let k = 0; k < 6; k++) {
        const a = ((b.t / 210 + k / 6) % 1 + 1) % 1;
        g.circle((brick ? 996 : 966) + Math.sin(b.t / 50 + k) * 10 + a * 90, (brick ? 29 : 130) - a * 250, 16 + a * 44).fill({ color: 0xd6dcf2, alpha: 0.5 * (1 - a) });
      }
    } },
    { depth: 0.9, add: true, draw: (c) => {
      const lit = hasBackdrop('lane');
      for (const x of lit ? [600, 1010] : [695, 955]) glow(c, x, lit ? 487 : 570, 214, '255,182,64', 0.38);
      glow(c, 812, 714, 300, '255,196,96', 0.18);
    }, alpha: (b) => flicker(b.t) },
    fence,
    shade('8,6,24', 0.75, 800, 540, 340, 1150),
  ],
  duet: [
    { depth: 0.6, draw: (c) => {
      if (backdrop(c, 'atelier')) return;
      wall(c, '#c99f6e', '#bd915f', '#a4553f', '#8a5a3a', '#5f3a24');
      at(c, 300, 300, 1.05, () => kite(c));
      at(c, 1420, 300, 1, () => coat(c));
      // Shelves of things waiting, and things made whole.
      for (const y of [150]) {
        gouache(c, rect(c, 520, y, 640, 26, 6), '#7a4d2c', { line: 8 });
        for (const [x, col, h] of [[570, '#d8432f', 60], [640, '#3f7fc4', 76], [716, '#e8b03a', 54], [790, '#4f9a4a', 70], [866, '#8562b8', 58]] as const) {
          gouache(c, rect(c, x, y - h, 44, h - 4, 8), col, { line: 7 });
          for (const q of [y - h, y - 6]) line(c, [[x - 6, q], [x + 50, q]], 11, '#7a4d2c');
        }
        at(c, 1040, y - 2, 0.9, () => { gouache(c, () => blobPath(c, [[-70, 0], [-60, -80], [0, -100], [60, -80], [70, 0]]), '#e6d9c0', { line: 7 }); star(c, 0, -46, 20, '#c9879c'); });
      }
    } },
    lamplight(860, 330, 820, '255,200,120', 0.24, 0.8),
    { depth: 1, frames: 4, draw: (c, i, r) => at(c, 124, 122, 0.86, () => sewing(c, i, r)) },
    { depth: 1.55, draw: (c) => soft(c, 10, (q) => clutter(q, 1000, '#24140f')) },
    shade('40,14,10', 0.7, 860, 430, 380, 1100),
  ],
  leaving: [
    { depth: 0.5, draw: (c) => { c.save(); c.beginPath(); c.rect(520, 60, 560, 780); c.clip(); winterView(c); c.restore(); } },
    { depth: 0.75, frames: 4, shift: (b) => [Math.sin(b.t / 9) * 3 * (1 - b.p), -28 * b.p], draw: (c, _i, r) => at(c, 800, 560, 1.12, () => {
      seamstress(c, false, r);
      if (!detail(c, 'valise', 106, 106, 150, 125)) {
        gouache(c, rect(c, 118, 130, 130, 96, 14), '#7a4d2c', { line: 9 });
        line(c, [[150, 130], [183, 98], [216, 130]], 9);
        line(c, [[118, 172], [248, 172]], 6, '#d9b252');
      }
    }) },
    { depth: 1, draw: (c) => {
      // The wall with a hole in it where the door was.
      c.save();
      c.beginPath();
      c.rect(BLEED.l, BLEED.t, 2120, 1200);
      c.rect(1080, 60, -560, 760);
      c.clip('evenodd');
      if (!backdrop(c, 'atelier', '#10153084')) wallpaper(c, '#4d4054', '#453950', '#6b5566');
      c.restore();
      c.save();
      floorboards(c, 820, '#4a3530', '#2c1d1e');
      c.restore();
      for (const [w, col] of [[52, INK], [34, '#5b4038']] as const) line(c, [[520, 830], [520, 60], [1080, 60], [1080, 830]].map((q) => q as unknown as Pt), w, col);
      for (const x of [520, 1080]) {
        const wood = sheen(c, x - 18, 0, 36, 0, ['#2e1c27', '#99502d', '#7c3d26', '#542d26', '#bf7841', '#2a1320']);
        c.fillStyle = wood;
        c.fillRect(x - 18, 64, 36, 761);
        for (const y of [162, 694]) {
          c.fillStyle = sheen(c, x - 17, y, 35, 12);
          c.fillRect(x - 17, y, 34, 36);
          oval(c, x, y + 17, 5, 5, '#f9c264', 2);
        }
      }
      if (hasBackdrop('atelier')) return;
      line(c, [[1240, 300], [1330, 300]], 16, '#7a4d2c');
      for (const x of [1250, 1320]) blob(c, round(x, 316, 10, 10, pen(2)), '#d9b252', { line: 5 });
      at(c, 1400, 830, 0.9, () => { gouache(c, () => blobPath(c, [[-60, 0], [-70, -160], [70, -160], [60, 0]]), '#5b7f86', { line: 9 }); hose(c, [10, -150], [40, -300], 14, 12, '#d8432f'); line(c, [[40, -300], [90, -330], [96, -290]], 14, '#d9b252'); });
    } },
    // The door swings to, and takes the light with it.
    { depth: 1, live: (g, b) => {
      const k = ease((b.p - 0.62) / 0.3);
      if (k <= 0) return;
      const x = 1064 - 528 * k;
      const lean = 60 * (1 - k);
      g.poly([1064, 76, x, 76 - lean, x, 830 + lean, 1064, 830]).fill('#3c5a62').stroke({ color: INK, width: 11 });
      for (const [q, w] of [[0.1, 0.36], [0.54, 0.36]] as const) for (const [y, h] of [[150, 250], [470, 270]] as const) g.poly([1064 - 528 * k * q, y, 1064 - 528 * k * (q + w), y, 1064 - 528 * k * (q + w), y + h, 1064 - 528 * k * q, y + h]).stroke({ color: INK, width: 6, alpha: 0.7 });
      if (k > 0.5) g.circle(x + 46, 470, 15).fill('#d9b252').stroke({ color: INK, width: 6 });
    } },
    { depth: 1, add: true, draw: (c) => { glow(c, 800, 480, 620, '150,180,255', 0.4); shaft(c, [[560, 830], [1040, 830], [1400, 1060], [200, 1060]], '170,195,255', 0.75); }, alpha: (b) => 1 - ease((b.p - 0.62) / 0.3) },
    shade('10,6,22', 0.72, 800, 480, 380, 1150),
  ],
  letter: [
    { depth: 0.5, draw: (c) => { sky(c, '#241c30', '#4a3038'); soft(c, 12, (q) => { backdrop(q, 'atelier', '#2713279a'); armchairAt(q, 260, 720); clockAt(q, 1420, 250); }); } },
    { depth: 0.9, draw: (c) => { wide(c, [[0, 640], [800, 596], [1600, 640]], '#7a4d2c', { line: 11, dx: 0, dy: -18 }); for (const [x, w, y] of [[300, 460, 740], [900, 520, 790], [500, 380, 860]] as const) line(c, [[x, y], [x + w / 2, y - 8], [x + w, y + 3]], 6, 'rgba(50,24,14,.5)'); } },
    { depth: 1, draw: (c, _i, _r, card) => {
      const eaten = card.lines.includes('silver3');
      soft(c, 18, (q) => { q.fillStyle = 'rgba(20,6,14,.55)'; q.beginPath(); q.ellipse(830, 690, 300, 44, 0, 0, 7); q.fill(); });
      at(c, 800, 420, 1.12, () => letter(c, true, eaten));
    } },
    { depth: 1.05, frames: 4, draw: (c, i) => at(c, 1230, 730, 1.7, () => drawProp(c, 'candle', i)) },
    lamplight(1230, 520, 720, '255,190,96', 0.55),
    // Something with wings goes over the page.
    { depth: 1.3, live: (g, b) => {
      const k = (b.since(1) + 40) / 200;
      if (k <= 0 || k >= 1) return;
      const [x, y] = [300 + k * 1050, 560 - Math.sin(k * Math.PI) * 190 + Math.sin(b.t / 7) * 20];
      const flap = 0.35 + Math.abs(Math.sin(b.t / 4)) * 0.75;
      for (const s of [-1, 1]) {
        const w = s * flap;
        g.moveTo(x, y).bezierCurveTo(x + w * 40, y - 130, x + w * 190, y - 150, x + w * 176, y - 40).bezierCurveTo(x + w * 170, y + 10, x + w * 90, y + 10, x, y + 14).bezierCurveTo(x + w * 110, y + 10, x + w * 140, y + 70, x + w * 84, y + 104).bezierCurveTo(x + w * 40, y + 116, x + w * 10, y + 60, x, y + 20).fill({ color: 0x120a14, alpha: 0.8 });
        g.moveTo(x, y - 34).quadraticCurveTo(x + s * 14, y - 84, x + s * 44, y - 92).stroke({ color: 0x120a14, width: 5, alpha: 0.8 });
      }
      g.ellipse(x, y + 12, 13, 52).fill({ color: 0x120a14, alpha: 0.8 });
    } },
    shade('14,6,14', 0.86, 860, 440, 330, 1000),
  ],
  waiting: [
    { depth: 0.6, draw: (c) => {
      if (backdrop(c, 'atelier', '#0b1531a0')) return clock(c, 470, 250);
      wall(c, '#4a4560', '#433e59', '#5f5876', '#3d3044', '#2a2032');
      windowPane(c, 880, 110, 380, 380, '#5b5470', winterView);
      curtains(c, 880, 110, 380, 380, '#5c3348');
      clock(c, 470, 250);
    } },
    { depth: 0.6, live: (g, b) => {
      const a = Math.sin(b.t / 19) * 0.32;
      const [x, y] = [470 + Math.sin(a) * 104, 296 + Math.cos(a) * 104];
      g.moveTo(470, 296).lineTo(x, y).stroke({ color: '#d9b252', width: 6 }).circle(x, y, 17).fill('#d9b252').stroke({ color: INK, width: 5 });
      // The hands run through a whole winter while nobody comes.
      for (const [w, q, n] of [[8, 26, b.t / 170], [5, 40, b.t / 14]] as const) g.moveTo(470, 210).lineTo(470 + Math.sin(n) * q, 210 - Math.cos(n) * q).stroke({ color: INK, width: w, cap: 'round' });
    } },
    { depth: 0.8, add: true, draw: (c) => { shaft(c, [[1110, 190], [1350, 260], [880, 900], [180, 900]], '150,180,255', 0.32); glow(c, 1220, 254, 420, '150,180,255', 0.25); } },
    { depth: 1, draw: (c) => bench(c, 650) },
    { depth: 1.02, frames: 3, pose: (b) => (b.since(0) < -8 ? 0 : b.t % 190 < 7 ? 2 : 1), draw: (c, i, r) => at(c, 960, 654, 1.12, () => oldMachine(c, { eye: i === 0 ? 'shut' : i === 1 ? 'wide' : 'shut', mouth: i ? 'flat' : 'oh', look: [0.7, -0.3], body: '#232030' }, r)) },
    { depth: 1.5, draw: (c) => soft(c, 8, (q) => armchairAt(q, 150, 1060, 1.5)) },
    shade('8,6,24', 0.85, 960, 430, 300, 1000),
  ],
  shroud: [
    { depth: 1, draw(c, _i, r) { if (!backdrop(c, 'lane', '#0e092881')) { snowfield(c); house(c, 'dark', r); } } },
    fence,
  ],
  oath: [{ depth: 1, draw: (c, i) => { sky(c, '#381120', '#804430'); at(c, 800, 752, 2.5, () => drawBoss(c, 'baron', 'sleep', i, 1, false)); } }],
  warning: [{ depth: 1, draw: (c, i) => { sky(c, '#381120', '#804430'); at(c, 800, 704, 3, () => drawProp(c, 'penny', i)); } }],
  velvet: [{ depth: 1, draw: (c, i) => { sky(c, '#381120', '#804430'); at(c, 800, 752, 3, () => drawBoss(c, 'baron', 'wake', i, 1, false)); } }],
  machine: [
    { depth: 0.3, draw: (c) => { sky(c, '#0c0812', '#4a1420'); backdrop(c, 'atelier', '#210515ca'); glow(c, 800, 560, 900, '255,84,40', 0.4); } },
    { depth: 1, frames: 4, draw: (c, i) => at(c, 800, 860, 2.25, () => drawBoss(c, 'stitcher', 'cast_a', i % 4, 1, false)) },
  ],
  lamp: [
    { depth: 0.4, draw: (c) => {
      if (backdrop(c, 'lamplight')) return;
      // The back of the drawer: rough boards, cards of buttons, and the crack it was never quite shut to.
      sky(c, '#2a1a14', '#6a4028');
      for (let y = 90; y < 780; y += 138) {
        gouache(c, rect(c, -260, y, 2120, 132, 6), y % 276 === 90 ? '#7a4c2c' : '#6e4327', { line: 7, shade: 0.35, dx: 0, dy: -14 });
        for (let k = 0; k < 5; k++) line(c, [[-180 + k * 430 + (y % 7) * 30, y + 44 + (k % 3) * 22], [40 + k * 430 + (y % 7) * 30, y + 50 + (k % 3) * 22]], 4, '#4a2a18');
      }
      gouache(c, rect(c, -260, 34, 2120, 26, 4), '#ffdf9a', { line: 8 });
      for (const [x, y, col, tilt] of [[250, 200, '#d8432f', -0.07], [610, 170, '#3f7fc4', 0.04], [1240, 190, '#e8b03a', 0.08]] as const) at(c, x, y, 1, () => {
        c.rotate(tilt);
        gouache(c, rect(c, -92, 0, 184, 236, 10), '#efe0bd', { line: 8, shade: 0.3 });
        for (let k = 0; k < 6; k++) {
          const [bx, by] = [k % 2 ? 42 : -42, 48 + Math.floor(k / 2) * 70];
          blob(c, round(bx, by, 26, 26, pen(k + 2)), col, { line: 6 });
          for (const d of [-7, 7]) blob(c, round(bx + d, by, 4, 4, pen(1)), INK, { line: 0 });
        }
      });
    } },
    { depth: 0.8, draw: (c) => {
      if (hasBackdrop('lamplight')) return;
      soft(c, 3, (q) => {
        for (const [x, col, h] of [[110, '#d8432f', 300], [330, '#3f7fc4', 230], [1290, '#4f9a4a', 260], [1480, '#e8b03a', 330]] as const) {
          gouache(q, rect(q, x, 720 - h, 150, h, 18), col, { line: 10, shade: 0.35 });
          for (const y of [720 - h, 712]) gouache(q, rect(q, x - 24, y - 16, 198, 34, 12), '#a8703f', { line: 9 });
        }
      });
    } },
    { depth: 1, draw: (c) => {
      if (!hasBackdrop('lamplight')) wide(c, [[0, 730], [800, 690], [1600, 730]], '#a9604f', { line: 10, dx: 0, dy: -14 });
      soft(c, 9, (q) => {
        q.fillStyle = 'rgba(14,5,13,.66)';
        for (const x of [300, 620, 960, 1250, 1420]) {
          q.beginPath();
          q.ellipse(x, 748, x === 960 ? 217 : 110, x === 960 ? 45 : 26, 0, 0, 7);
          q.fill();
        }
      });
    } },
    { depth: 1, frames: 4, draw: (c, i) => { at(c, 960, 760, 3.1, () => drawProp(c, 'lamp', i)); for (const [x, h, s] of [[300, 'thimble', 1], [1250, 'patch', 3], [1420, 'zip', 2]] as const) at(c, x, 748, 1.9, () => drawHero(c, h, s, 'down', i, false, 'mallet')); } },
    // The last line belongs to whoever sits up.
    { depth: 1.05, frames: 6, pose: (b) => { const s = b.since(1); return s < 24 ? Math.floor(b.t / 14) % 2 : s < 30 ? 2 : s < 36 ? 3 : 4 + (Math.floor(b.t / 12) % 2); }, draw: (c, i) => at(c, 620, 760, 2.7, () => (i < 2 ? drawHero(c, 'bobbin', 0, 'down', i, false, 'darning') : i < 4 ? drawHero(c, 'bobbin', 0, 'hurt', i - 2, false, 'darning') : drawHero(c, 'bobbin', 0, 'idle', (i - 4) * 3, false, 'darning'))) },
    { depth: 1, draw: (c) => { pool(c, 960, 480, 40, 760, '6,3,12', 0.97); }, alpha: (b) => 1 - 0.72 * ease((b.since(0) + 6) / 40) },
    { depth: 1, add: true, draw: (c) => { glow(c, 960, 520, 700, '255,206,110', 0.6); shaft(c, [[900, 480], [1020, 480], [1340, 900], [520, 900]], '255,220,140', 0.4); }, alpha: (b) => ease((b.since(0) + 6) / 26) * flicker(b.t) },
    { depth: 1.7, draw: (c) => soft(c, 11, (q) => clutter(q, 1040, '#120a10')) },
  ],
  title: signature,
  freed: [
    { depth: 0.4, draw: (c, _i, _r, card) => { sky(c, '#0e0b14', '#2f2430'); soft(c, 14, (q) => { for (let k = 0; k < 8; k++) line(q, [[-100 + k * 260, -160], [-60 + k * 250, 1060]], 60, 'rgba(0,0,0,.25)'); }); glow(c, 800, 200, 700, rgbOf(card.tint), 0.22); } },
    { depth: 0.9, draw: (c) => { wide(c, [[0, 790], [800, 760], [1600, 790]], '#3a2a34', { line: 0, dx: 0, dy: -16 }); soft(c, 14, (q) => { q.fillStyle = 'rgba(6,2,8,.7)'; q.beginPath(); q.ellipse(800, 812, 330, 40, 0, 0, 7); q.fill(); }); } },
    // The thread lets go of its own accord and goes looking for the light.
    { depth: 1, live: (g, b, card) => {
      const k = ease(b.t / 170);
      for (const [w, col] of [[17, INK], [9, card.tint ?? STITCH]] as const) {
        for (let i = 0; i <= 46 * k; i++) {
          const a = i / 46;
          const [x, y] = [800 + Math.sin(a * 8 + b.t / 44) * (30 + a * 210), 600 - a * 660 + Math.cos(a * 6 + b.t / 50) * 18];
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke({ width: w, color: col, cap: 'round', join: 'round' });
      }
    } },
    { depth: 1, frames: 4, draw: (c, i, _r, card) => at(c, 800, 810, 1.9, () => drawBoss(c, card.boss ?? 'baron', 'sleep', i * 2, 1, false)) },
    { depth: 1, draw: (c) => pool(c, 800, 560, 120, 780, '10,6,18', 0.86) },
    { depth: 1, add: true, draw: (c, _i, _r, card) => { shaft(c, [[700, -160], [900, -160], [1130, 860], [470, 860]], rgbOf(card.tint), 0.5); shaft(c, [[760, -160], [840, -160], [960, 860], [640, 860]], '255,240,205', 0.4); }, alpha: (b) => 0.7 + 0.3 * Math.sin(b.t / 60) },
  ],
  spool: [
    { depth: 0.4, draw: (c, _i, _r, card) => { sky(c, '#2a1c26', '#6d3d3a'); glow(c, 800, 450, 900, rgbOf(card.tint), 0.35); } },
    { depth: 0.7, add: true, live: (g, b) => {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + b.t / 420;
        const w = k % 2 ? 0.05 : 0.09;
        g.poly([800, 450, 800 + Math.cos(a - w) * 1500, 450 + Math.sin(a - w) * 1500, 800 + Math.cos(a + w) * 1500, 450 + Math.sin(a + w) * 1500]).fill({ color: 0xffe7b0, alpha: 0.1 });
      }
    } },
    { depth: 1, add: true, draw: (c) => glow(c, 800, 450, 620, '255,232,170', 0.6), alpha: (b) => flicker(b.t) + 0.6 * Math.exp(-b.t / 20) },
    { depth: 1, frames: 4, shift: (b) => [0, Math.sin(b.t / 34) * 10], draw: (c, i, _r, card) => at(c, 780, 450, 1.35, () => spool(c, card.tint ?? STITCH, i)) },
    shade('24,8,16', 0.7, 800, 450, 420, 1100),
  ],
  king: [
    { depth: 0.3, draw: (c, _i, r) => { sky(c, '#0a0812', '#3a2440'); moon(c, 800, 210, 150, r); } },
    { depth: 0.7, draw: (c) => soft(c, 4, (q) => { for (let k = 0; k < 9; k++) line(q, [[-240 + k * 260, -160], [-240 + k * 260, 1060]], 34, '#150e1a'); for (const y of [120, 620]) line(q, [[-260, y], [1860, y + 14]], 44, '#150e1a'); }) },
    { depth: 1, draw: (c) => { wide(c, [[0, 800], [800, 774], [1600, 800]], '#2a1c30', { line: 0, dx: 0, dy: -14 }); at(c, 800, 800, 1.9, () => drawBoss(c, 'mothking', 'dead', 0, 3, false)); } },
    { depth: 1, draw: (c) => pool(c, 800, 560, 160, 820, '8,4,16', 0.84) },
    { depth: 1, add: true, draw: (c) => shaft(c, [[690, 200], [910, 200], [1180, 860], [420, 860]], '190,205,255', 0.55), alpha: (b) => 0.8 + 0.2 * Math.sin(b.t / 50) },
    // He goes to dust from the edges in.
    { depth: 1.1, live: (g, b) => {
      for (let k = 0; k < 90; k++) {
        const a = (b.t / (150 + (k % 7) * 30) + k * 0.137) % 1;
        const x = 800 + Math.sin(k * 12.9) * 420 + Math.sin(b.t / 40 + k) * 30 + a * 90;
        g.circle(x, 760 - a * 640, 2 + (k % 4) * 1.6).fill({ color: k % 3 ? 0xc9b4d6 : 0xe8a060, alpha: Math.sin(a * Math.PI) * 0.8 });
      }
    } },
  ],
  door: [
    { depth: 0.5, draw: (c) => { sky(c, '#0e0a12', '#3b1c24'); } },
    { depth: 0.75, add: true, draw: (c) => glow(c, 800, 560, 560, '255,104,44', 0.95), alpha: (b) => flicker(b.t * 1.6) * (0.75 + 0.25 * Math.sin(b.t / 14)) },
    // Behind the bars of light, the needle that never stops.
    { depth: 0.8, live: (g, b) => {
      const y = 330 + Math.abs(Math.sin(b.t / 13)) * 170;
      g.rect(760, 120, 80, y - 100).fill(0x140a10);
      g.poly([784, y, 816, y, 808, y + 200, 800, y + 250, 792, y + 200]).fill(0x140a10);
      g.rect(560, 760, 480, 60).fill(0x140a10);
    } },
    { depth: 1, draw: (c, _i, r) => {
      c.save();
      c.beginPath();
      c.rect(BLEED.l, BLEED.t, 2120, 1200);
      const hole: Pt[] = [[540, 1200], [530, 320], [630, 190], [800, 160], [970, 190], [1070, 320], [1060, 1200]];
      hole.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.clip('evenodd');
      sky(c, '#211826', '#2f1f2a');
      for (let k = 0; k < 40; k++) { const q = pen(k + 5); line(c, [[-260 + q() * 2100, -150 + q() * 1200], [-260 + q() * 2100, -150 + q() * 1200]], 3, 'rgba(120,80,100,.14)'); }
      gouache(c, () => blobPath(c, [[440, 1300], [430, 260], [560, 90], [800, 50], [1040, 90], [1170, 260], [1160, 1300]]), '#4b4350', { line: 14, dx: -20, dy: -20, shade: 0.35 });
      c.restore();
      c.lineJoin = 'round';
      c.beginPath();
      hole.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.lineWidth = 16;
      c.strokeStyle = INK;
      c.stroke();
      for (let k = 0; k < 10; k++) { const a = Math.PI + (k / 9) * Math.PI; blob(c, round(800 + Math.cos(a) * 320, 340 + Math.sin(a) * 210, 14, 14, r), '#d9b252', { line: 5 }); }
    } },
    { depth: 1.05, live: (g, b, card) => {
      ['#d8432f', '#3f7fc4', '#e8b03a', '#4f9a4a'].forEach((col, k) => {
        // Each thread is lit as the narrator names it.
        const on = card.lines[0] === 'door1' ? ease((b.since(0) - k * 40) / 20) : 1;
        const y = 300 + k * 110;
        const hum = Math.sin(b.t / 2.3 + k * 2) * 5 * (0.4 + on);
        for (const [w, q, a] of [[34, col, 0.28 * on], [22, INK, 1], [12, col, 0.35 + 0.65 * on]] as const) g.moveTo(430, y).quadraticCurveTo(800, y + 50 + hum, 1170, y).stroke({ width: w, color: q, alpha: a, cap: 'round' });
      });
    } },
    { depth: 1.25, frames: 4, draw: (c, i) => (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, 560 + k * 160, 815, 1.35, () => drawHero(c, h, k, 'idle', (i * 2 + k) % 8, true, 'darning'))) },
    shade('8,3,10', 0.86, 800, 480, 340, 1000),
  ],
  needle: [
    { depth: 0.3, draw: (c) => { sky(c, '#26202e', '#c98a5a'); } },
    { depth: 0.5, add: true, draw: (c) => { glow(c, 800, 380, 760, '255,226,170', 0.45); shaft(c, [[900, -150], [1300, -150], [900, 900], [300, 900]], '255,236,190', 0.5); }, alpha: (b) => 0.4 + 0.6 * ease(b.p * 1.4) },
    { depth: 0.95, draw: (c) => { wide(c, [[-60, 720], [800, 690], [1660, 720]], '#ead9ae', { line: 10, dx: 0, dy: -14 }); for (let k = -4; k < 9; k++) line(c, [[120 + k * 80, 770], [165 + k * 80, 770]], 10, STITCH); } },
    { depth: 1, frames: 2, shift: (b) => { const s = b.since(0) - 100; return [0, s < 0 ? 270 + Math.min(0, Math.sin(b.t / 9)) * 40 : 270 * (1 - ease(s / 110))]; }, draw: (c, i, r) => at(c, 800, 90, 1, () => {
      gouache(c, rect(c, -70, -660, 140, 660, 16), '#aab4ba', { line: 11 });
      gouache(c, () => blobPath(c, [[-24, -10], [24, -10], [20, 300], [0, 440], [-20, 300]]), '#eef3f0', { line: 9, dx: -10, dy: 0 });
      blob(c, round(0, 300, 7, 26, r), INK, { line: 2, shade: 0 });
      line(c, [[0, 300], [170 + i * 8, 400], [60, 660]], 8, STITCH);
    }) },
    shade('30,10,20', 0.75, 800, 460, 380, 1050),
  ],
  dawn: [
    { depth: 0.15, draw: (c, _i, r) => { sky(c, '#e8875a', '#ffe9b0'); glow(c, 1160, 480, 1000, '255,250,220', 0.9); blob(c, round(1160, 470, 120, 120, r, 0.006), '#fff6d2', { line: 0, shade: 0 }); for (const [x, y, w] of [[200, 180, 230], [620, 90, 170], [1480, 210, 240]] as const) blob(c, round(x, y, w, 34, r, 0.05), '#fbd9a8', { line: 0, shade: 0.06 }); } },
    { depth: 0.4, draw: (c) => soft(c, 3, (q) => { pines(q, 690, '#a8845a', 30, 3); wide(q, [[100, 660], [700, 610], [1300, 650]], '#c4b06a', { line: 0, dx: 0, dy: -20 }); }) },
    { depth: 0.9, frames: 2, draw: (c, _i, r) => { wide(c, [[-80, 740], [300, 672], [800, 736], [1300, 662], [1700, 740]], '#8fae62', { line: 10, dx: 0, dy: -22 }); line(c, [[240, 1100], [560, 830], [812, 772]], 78, '#e0c48c'); const q = pen(8); for (let k = 0; k < 60; k++) { const x = q() * 2000 - 200; if (Math.abs(x - 800) > 280) star(c, x, 760 + q() * 260, 9, ['#fff', '#f2c230', '#e88fa6'][k % 3]!, 5); } house(c, 'day', r); } },
    { depth: 1, add: true, draw: (c) => { shaft(c, [[1100, 440], [1220, 440], [600, 1040], [-200, 1040]], '255,240,190', 0.5); glow(c, 1160, 470, 800, '255,230,170', 0.2); } },
  ],
  cloth: [
    { depth: 0.6, draw: (c) => { wall(c, '#cdb48c', '#c3a97e', '#8fa86a', '#9a6a44', '#6d4629'); windowPane(c, 1180, 110, 340, 360, '#a9825a', springView); curtains(c, 1180, 110, 340, 360, '#c4705a'); clock(c, 330, 260); } },
    { depth: 1, draw: (c) => {
      bench(c, 690);
      gouache(c, () => blobPath(c, [[540, 706], [580, 470], [650, 380], [940, 368], [1100, 404], [1150, 520], [1190, 706], [1040, 746], [840, 726], [670, 752]]), '#f1ead6', { line: 11, dx: -16, dy: -16 });
      for (const [a, b, d] of [[[660, 410], [640, 570], [600, 706]], [[870, 390], [890, 570], [850, 718]], [[1090, 440], [1090, 590], [1130, 706]]] as const) line(c, [a, b, d], 6, 'rgba(90,60,60,.4)');
      for (let k = 0; k < 7; k++) star(c, 660 + k * 74, 656 + (k % 2) * 24, 16, '#c9879c');
    } },
    { depth: 1.05, frames: 4, draw: (c, i) => { at(c, 1260, 698, 1.2, () => drawHero(c, 'patch', 3, 'idle', i * 2, false, 'darning')); at(c, 470, 698, 1.2, () => drawHero(c, 'thimble', 1, 'idle', (i * 2 + 3) % 8, false, 'darning')); } },
    { depth: 1, add: true, draw: (c) => shaft(c, [[1190, 120], [1510, 120], [1100, 1000], [300, 1000]], '255,240,190', 0.6) },
    { depth: 1.6, draw: (c) => soft(c, 10, (q) => clutter(q, 1040, '#4a2a1c')) },
    shade('60,26,14', 0.55, 860, 470, 420, 1100),
  ],
  chair: [
    { depth: 0.6, draw: (c) => { wall(c, '#b9a585', '#ae9a79', '#7f9a8a', '#8a6040', '#5f3f28'); windowPane(c, 860, 90, 420, 420, '#a9825a', springView); curtains(c, 860, 90, 420, 420, '#7f9a8a'); } },
    { depth: 0.62, frames: 4, draw: (c, i) => at(c, 1130, 528, 0.8, () => drawHero(c, 'bobbin', 0, 'idle', i * 2, true, 'darning')) },
    { depth: 1, draw: (c) => { soft(c, 14, (q) => { q.fillStyle = 'rgba(40,16,14,.5)'; q.beginPath(); q.ellipse(540, 850, 260, 36, 0, 0, 7); q.fill(); }); at(c, 540, 840, 1.05, () => armchair(c)); } },
    { depth: 1, add: true, draw: (c) => { shaft(c, [[880, 100], [1260, 100], [1000, 1000], [200, 1000]], '255,240,190', 0.6); glow(c, 1070, 300, 560, '255,246,200', 0.35); } },
    shade('50,24,20', 0.62, 800, 470, 400, 1100),
  ],
  silver: [
    { depth: 0.3, draw: (c) => { sky(c, '#1a1828', '#7f88b8'); at(c, 800, 1000, 3, () => drawBoss(c, 'stitcher', 'stalk', 0, 1, false)); c.fillStyle = 'rgba(38,36,70,.62)'; c.fillRect(BLEED.l, BLEED.t, 2120, 1200); } },
    { depth: 0.9, add: true, draw: (c) => { glow(c, 800, 380, 760, '225,232,255', 0.8); }, alpha: (b) => flicker(b.t) },
    { depth: 1, shift: (b) => [0, 120 - 120 * ease(b.p * 1.6)], draw: (c) => at(c, 800, 330, 0.86, () => letter(c, true, true)) },
    { depth: 1.15, frames: 4, draw: (c, i) => (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, 440 + k * 240, 752, 1.7, () => drawHero(c, h, k, k % 3 ? 'idle' : 'special', k % 3 ? i * 2 : 4, true, 'darning'))) },
    { depth: 1.2, live: (g, b) => { for (let k = 0; k < 20; k++) { const q = Math.abs(Math.sin(b.t / 24 + k * 1.7)); g.star(160 + ((k * 337) % 1300), 60 + ((k * 191) % 560), 4, 6 + q * 13, 2 + q * 3, 0).fill({ color: 0xffffff, alpha: q }); } } },
    shade('14,12,34', 0.75, 800, 430, 400, 1080),
  ],
  quiet: [
    { depth: 0.4, draw: (c) => { sky(c, '#141726', '#3d4663'); soft(c, 8, (q) => windowPane(q, 260, 60, 420, 420, '#2a2f48', winterView)); } },
    { depth: 1, draw: (c) => wide(c, [[0, 800], [800, 780], [1600, 800]], '#2a2c42', { line: 0, dx: 0, dy: -14 }) },
    { depth: 1, frames: 8, draw: (c, i) => at(c, 800, 810, 1.8, () => drawBoss(c, 'stitcher', 'sleep', i, 1, false)) },
    { depth: 1, draw: (c) => pool(c, 830, 470, 220, 900, '10,12,30', 0.8) },
    { depth: 1, add: true, draw: (c) => { shaft(c, [[280, 60], [680, 60], [1240, 900], [560, 900]], '200,220,255', 0.55); glow(c, 860, 430, 420, '255,226,170', 0.3); }, alpha: (b) => 0.7 + 0.3 * ease(b.p) },
    // One tear, of machine oil.
    { depth: 1, live: (g, b, card) => { const s = b.since(0) - 70; if (card.lines[0] !== 'true3' || s < 0 || s > 150) return; const y = 470 + (s / 150) ** 2 * 190; g.circle(905, y, 9).fill('#cfe0ff').stroke({ color: INK, width: 4 }); } },
  ],
  key: [
    { depth: 0.8, draw: (c) => {
      wallpaper(c, '#8a7a78', '#80706e', '#a99a86');
      gouache(c, rect(c, 460, 30, 680, 1100, 16), '#5b7f86', { line: 14, dx: -14, dy: -8 });
      for (const [x, y] of [[530, 90], [840, 90], [530, 480], [840, 480]] as const) gouache(c, rect(c, x, y, 230, 320, 10), '#6d939a', { line: 8 });
    } },
    { depth: 0.85, frames: 2, pose: (b) => (b.t > 60 && b.t % 70 < 24 ? Math.floor(b.t / 5) % 2 : 0), draw: (c, i, r) => at(c, 1050, 500, 1.7, () => {
      gouache(c, () => blobPath(c, [[-34, -60], [34, -60], [40, 60], [0, 80], [-40, 60]]), '#d9b252', { line: 8 });
      blob(c, round(0, -16, 12, 12, r), INK, { line: 1, shade: 0 });
      line(c, [[0, -12], [0, 26]], 11);
      c.save();
      c.rotate(i * 0.16);
      line(c, [[-10, 6], [-88, 34]], 13);
      line(c, [[-10, 6], [-88, 34]], 6, '#e8cf8a');
      c.restore();
    }) },
    { depth: 0.85, add: true, draw: (c) => { glow(c, 1050, 480, 420, '255,226,150', 0.4); shaft(c, [[1040, 470], [1060, 470], [500, 1040], [100, 1040]], '255,232,160', 0.5); }, alpha: (b) => 0.4 + 0.6 * ease(b.p * 1.5) },
    { depth: 1.5, frames: 4, draw: (c, i) => (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, 330 + k * 170, 980, 1.6, () => drawHero(c, h, k, 'idle', (i * 2 + k) % 8, true, 'darning'))) },
    shade('24,14,24', 0.75, 900, 480, 330, 1000),
  ],
  home: [
    { depth: 0.4, draw: (c) => springView(c) },
    { depth: 0.5, add: true, draw: (c) => glow(c, 800, 340, 900, '255,244,205', 0.45) },
    { depth: 0.85, frames: 4, draw: (c, _i, r) => at(c, 800, 540, 1.45, () => seamstress(c, true, r)) },
    { depth: 1, draw: (c) => {
      c.save();
      c.beginPath();
      c.rect(BLEED.l, BLEED.t, 2120, 1200);
      c.rect(1180, -200, -760, 1040);
      c.clip('evenodd');
      wallpaper(c, '#cdb48c', '#c3a97e', '#8fa86a');
      c.restore();
      floorboards(c, 840, '#9a6a44', '#6d4629');
      for (const [w, col] of [[50, INK], [32, '#8a5a34']] as const) for (const x of [420, 1180]) line(c, [[x, 846], [x, -160]], w, col);
    } },
    { depth: 1.1, frames: 4, draw: (c, i) => (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, [290, 480, 1120, 1310][k]!, 822, 1.5, () => drawHero(c, h, k, 'idle', (i * 2 + k * 3) % 8, false, 'darning'))) },
    { depth: 1, add: true, draw: (c) => shaft(c, [[440, -100], [1160, -100], [1500, 1040], [100, 1040]], '255,238,190', 0.26) },
    shade('70,34,14', 0.45, 800, 450, 480, 1150),
  ],
  curtain: [
    { depth: 1, draw: (c) => {
      c.fillStyle = '#7a1f22';
      c.fillRect(BLEED.l, BLEED.t, 2120, 1200);
      for (let x = -320; x < BLEED.r; x += 80) {
        const g = c.createLinearGradient(x, 0, x + 80, 0);
        g.addColorStop(0, 'rgba(20,4,10,.55)');
        g.addColorStop(0.5, 'rgba(255,150,110,.22)');
        g.addColorStop(1, 'rgba(20,4,10,.55)');
        c.fillStyle = g;
        c.fillRect(x, BLEED.t, 80, 1200);
      }
    } },
    { depth: 1, add: true, draw: (c) => glow(c, 800, 470, 720, '255,210,140', 0.5) },
    { depth: 1.05, draw: (c) => {
      c.textAlign = 'center';
      for (const [d, col] of [[9, INK], [0, '#f4e7c5']] as const) {
        c.fillStyle = col;
        c.font = '210px Limelight, serif';
        c.fillText('The End', 800 + d, 480 + d);
        c.font = '50px Ranchers, sans-serif';
        c.fillText('The knots are tighter next time', 800 + d / 3, 620 + d / 3);
      }
    }, alpha: (b) => ease((b.t - 20) / 50) },
    { depth: 1.4, draw: (c) => { c.fillStyle = '#5a1418'; c.fillRect(BLEED.l, BLEED.t, 2120, 190); for (let x = -300; x < 1900; x += 100) line(c, [[x - 50, 40], [x, 120], [x + 50, 40]], 34, '#d9b252'); } },
    shade('10,2,6', 0.7, 800, 460, 460, 1100),
  ],
};

function armchairAt(c: Ctx, x: number, y: number, k = 1): void {
  at(c, x, y, k, () => armchair(c, true));
}
function clockAt(c: Ctx, x: number, y: number): void {
  clock(c, x, y);
}
function rgbOf(hex = STITCH): string {
  const n = parseInt(hex.slice(1), 16);
  return `${n >> 16},${(n >> 8) & 255},${n & 255}`;
}

export function sheetsOf(card: Card, still = false): Sheet[] {
  const painted = closeUp(card, still);
  if (painted) return painted;
  const all = PLATES[card.art];
  if (card.art === 'lane' && hasBackdrop('lane')) return all.slice(night.length);
  if (card.art === 'lamp' && hasBackdrop('lamplight')) return all.filter((s) => s.depth !== 0.8);
  return all;
}
/** Paint one sheet. `i` is the drawing number, so held shots still breathe. */
export function drawSheet(c: Ctx, s: Sheet, card: Card, i: number): void {
  s.draw?.(c, i, pen(i + 9), card);
}

/** A whole plate on one canvas, as it stands at the end of its shot, for contact sheets. */
export function drawPlate(c: Ctx, card: Card): void {
  const end: Beat = { t: 400, p: 1, since: () => 400 };
  for (const s of sheetsOf(card)) {
    if (!s.draw) continue;
    c.save();
    const [x, y] = s.shift?.(end) ?? [0, 0];
    c.translate(x, y);
    c.globalAlpha = clamp(s.alpha?.(end) ?? 1);
    if (s.add) c.globalCompositeOperation = 'lighter';
    const sheet = document.createElement('canvas');
    const box = s.bounds ?? BLEED;
    [sheet.width, sheet.height] = [box.r - box.l, box.b - box.t];
    const q = sheet.getContext('2d')!;
    q.translate(-box.l, -box.t);
    drawSheet(q, s, card, s.pose?.(end) ?? 0);
    c.drawImage(sheet, box.l, box.t);
    c.restore();
  }
}
