import type { BossKind } from '../../sim/types.ts';
import type { Look } from './boss.ts';
import { INK, blob, blobPath, gouache, grin, hose, line, pen, pieEye, round, star, type Ctx, type Pt } from './ink.ts';
import { CAST } from './souvenirs/cast.ts';
import { STRAY_RIGS } from './strays.ts';

/** A boss is a body, something to hold, and a few proportions. The rig in boss.ts does the acting. */
export interface Rig {
  size: number;
  /** Origin at the middle of the body, roughly 200 units across, facing right. */
  body: (c: Ctx, p: Look, r: () => number) => void;
  /** Along +x from the grip. `tint` is set when the attack can be parried. */
  held?: (c: Ctx, tint: string | null, r: () => number, phase: number) => void;
  /** Drawn first: wings, springs, plinths. `cy` is the body's height. */
  behind?: (c: Ctx, p: Look, cy: number, r: () => number) => void;
  shoes?: string;
  limb?: string;
  shoulder?: number;
  reach?: number;
  hover?: number;
  armless?: true;
  /** Charges on its feet rather than rolling into a ball. */
  upright?: true;
}

export const poly = (c: Ctx, pts: Pt[]) => () => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 12) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
export const dot = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};

/** Two pie eyes and whatever the mouth is up to. */
export function face(c: Ctx, p: Look, x: number, y: number, k: number, o: { gap?: number; teeth?: number; mouthY?: number } = {}): void {
  const { gap = 28, teeth = 8, mouthY = 50 } = o;
  pieEye(c, x - gap * k, y, 18 * k, 26 * k, p.eye, p.look, -0.32);
  pieEye(c, x + gap * k, y, 18 * k, 26 * k, p.eye, p.look, 0.32);
  const m = y + mouthY * k;
  if (p.mouth === 'smirk') grin(c, x, m, 38 * k, 14 * k, teeth, false);
  else if (p.mouth === 'teeth') grin(c, x, m - 2, 44 * k, 24 * k, teeth, false);
  else if (p.mouth === 'roar') grin(c, x, m - 6, 48 * k, 38 * k, teeth);
  else if (p.mouth === 'puff') blob(c, round(x, m + 4, 10 * k, 11 * k, pen(3)), '#4a0f1a', { line: 4, shade: 0 });
  else line(c, [[x - 30 * k, m + 10 * k], [x - 15 * k, m], [x, m + 10 * k], [x + 15 * k, m], [x + 30 * k, m + 10 * k]], 5.5 * k);
}
export function steam(c: Ctx, x: number, y: number, t: number, n: number, r: () => number): void {
  for (let i = 0; i < n; i++) {
    const k = (i / n + t) % 1;
    blob(c, round(x + Math.sin((k + i) * 6) * 14, y - k * 90, 10 + k * 18, 9 + k * 14, r, 0.05, 9), '#fbf3e0', { line: 4 * (1 - k), shade: 0.08, dx: -2, dy: -3 });
  }
}
export const crossStitch = (c: Ctx, pts: Pt[], color: string) => {
  for (const [x, y] of pts) {
    line(c, [[x - 9, y - 9], [x + 9, y + 9]], 5, color);
    line(c, [[x + 9, y - 9], [x - 9, y + 9]], 5, color);
  }
};

const PIN_COLORS = ['#f2c230', '#2f9c95', '#fff3cf', '#e86f9c', '#5b7fc4'];

const RIGS: Record<BossKind, Rig> = {
  ...CAST,
  ...STRAY_RIGS,
  // ---------------------------------------------------------------- a tomato pincushion with airs
  baron: {
    size: 1, shoes: '#2c2430',
    body: (c, p, r) => {
      const count = p.phase > 1 ? 8 : 13;
      const q = pen(99);
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI * (0.12 + (i / 12) * 0.76);
        const deep = 0.72 + q() * 0.3;
        const len = 30 + q() * 16;
        if (i >= count) continue;
        const [x, y] = [Math.cos(a) * 112 * deep, Math.sin(a) * 92 * deep];
        const tip: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len];
        line(c, [[x, y], tip], 6);
        line(c, [[x, y], tip], 2.4, '#dfe6e4');
        blob(c, round(tip[0], tip[1], 9, 9, q, 0.02), PIN_COLORS[i % 5]!, { line: 3.5, shade: 0.2, dx: -2, dy: -3 });
      }
      gouache(c, () => blobPath(c, round(0, 0, 122, 96, pen(3), 0.035, 18)), p.phase > 1 ? '#b8231f' : '#db4a30', { line: 8, shade: 0.24, dx: -16, dy: -16 });
      c.globalAlpha = 0.5;
      for (const [x, bend] of [[-74, -30], [-34, -14], [34, 14], [74, 30]] as const) line(c, [[x * 0.35, -88], [x + bend, 0], [x * 0.45, 88]], 3.5, '#6d130f');
      c.globalAlpha = 1;
      dot(c, -62, -48, 24, 12, 'rgba(255,240,215,.5)');
      if (p.phase > 1) {
        // Burst seam, stuffing everywhere.
        blob(c, [[52, 28], [70, 16], [86, 30], [102, 22], [98, 50], [80, 58], [62, 50]], '#fff3d6', { line: 4.5, shade: 0.1, dx: -3, dy: -3 });
        for (const x of [58, 74, 90]) line(c, [[x - 5, 14], [x + 5, 64]], 3);
      }
      const leaf = Array.from({ length: 10 }, (_, i): Pt => {
        const a = (i / 10) * Math.PI * 2;
        const k = i % 2 ? 24 : 66;
        return [Math.cos(a) * k, -84 + Math.sin(a) * k * 0.36];
      });
      gouache(c, poly(c, leaf), '#4f8a45', { line: 6, dx: -4, dy: -5 });
      hose(c, [0, -88], [14, -118], 6, 11, '#4f8a45');
      if (p.mouth === 'puff') for (const x of [-34, 64]) blob(c, round(x, 34, 20, 18, r), '#f08a63', { line: 4, shade: 0.1 });
      face(c, p, 14, -16, 1, { teeth: 9 });
      if (p.eye !== 'cross') {
        c.beginPath();
        c.ellipse(42, -16, 29, 33, 0, 0, Math.PI * 2);
        c.lineWidth = 9;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 4;
        c.strokeStyle = '#e8bd4a';
        c.stroke();
        line(c, [[70, -8], [96, 24], [98, 52]], 2.5, '#e8bd4a');
      }
      gouache(c, () => blobPath(c, [[16, 22], [36, 16], [62, 26], [88, 8], [82, 34], [54, 42], [26, 34], [16, 30], [6, 34], [-22, 42], [-50, 34], [-56, 8], [-30, 26], [-4, 16]]), '#3b2219', { line: 3, shade: 0 });
    },
    held: (c, tint) => {
      gouache(c, () => blobPath(c, [[-54, -8], [-40, -13], [70, -9], [168, 0], [70, 9], [-40, 13], [-54, 8]]), tint ?? '#dfe6e4', { line: 6, shade: 0.18, dx: 0, dy: -5 });
      line(c, [[-44, 0], [-20, 0]], 7);
      line(c, [[10, -3], [110, -2]], 3, '#fff');
    },
  },

  // ---------------------------------------------------------------- a washtub with rollers for a hat
  mangle: {
    size: 1.04, shoes: '#7a3d52', limb: '#c9879c',
    body: (c, p, r) => {
      const hot = p.phase > 1;
      if (hot) steam(c, -60, -90, p.t, 4, r);
      // The wringer.
      for (const x of [-92, 92]) gouache(c, box(c, x - 13, -150, 26, 104, 8), '#8a5a34', { line: 6 });
      for (const [y, tilt] of [[-128, 0], [-92, 0.4]] as const) {
        gouache(c, box(c, -84, y - 17, 168, 34, 17), '#f1ead6', { line: 6, shade: 0.2, dx: 0, dy: -10 });
        for (let i = 0; i < 6; i++) {
          const x = -70 + ((i + (p.busy ? p.t * 4 : p.t) + tilt) % 6) * 26;
          line(c, [[x, y - 12], [x + 8, y + 12]], 3, '#b9ab8d');
        }
      }
      line(c, [[104, -110], [132, -110], [132, -140]], 9);
      blob(c, round(132, -146, 12, 12, r), '#d8432f', { line: 5 });
      // The tub.
      gouache(c, () => blobPath(c, [[-116, -52], [0, -60], [116, -52], [112, 30], [84, 88], [0, 98], [-84, 88], [-112, 30]]), hot ? '#d98a7c' : '#9fb6bf', { line: 8, shade: 0.24, dx: -14, dy: -12 });
      c.globalAlpha = 0.45;
      for (const x of [-84, -56, 62, 90]) line(c, [[x, -44], [x * 0.96, 20], [x * 0.8, 82]], 4, '#42545c');
      c.globalAlpha = 1;
      blob(c, round(0, -54, 120, 15, r, 0.012), '#c5d5da', { line: 6, shade: 0.1 });
      for (const [x, q] of [[-70, 15], [-44, 20], [30, 17], [62, 22], [90, 13]] as const) blob(c, round(x, -58 - q * 0.4, q, q * 0.8, r), '#ffffff', { line: 4, shade: 0.06 });
      face(c, p, 8, -10, 0.95, { teeth: 6 });
      for (const x of [-52, 68]) dot(c, x, 22, 15, 10, 'rgba(230,80,90,.45)');
      // Lashes, because she takes trouble over them.
      if (p.eye !== 'cross') for (const x of [-32, 48]) for (const k of [-1, 0, 1]) line(c, [[x + k * 10, -34], [x + k * 16, -46]], 4);
    },
    held: (c, tint, r) => {
      gouache(c, box(c, -40, -9, 100, 18, 8), '#a8713d', { line: 6 });
      gouache(c, () => blobPath(c, [[52, -20], [90, -32], [152, -28], [164, 0], [152, 28], [90, 32], [52, 20]]), tint ?? '#d9a560', { line: 6, dx: -5, dy: -8 });
      for (const [x, y] of [[92, -10], [118, -10], [92, 12], [118, 12], [142, 0]] as const) blob(c, round(x, y, 6, 6, r), INK, { line: 1, shade: 0 });
    },
  },

  // ---------------------------------------------------------------- an iron kettle, head chef, no patience
  kettle: {
    size: 1.06, shoes: '#22252c',
    body: (c, p, r) => {
      const hot = p.phase > 1;
      // Handle over the top.
      c.beginPath();
      c.ellipse(0, -84, 92, 74, 0, Math.PI, 0);
      c.lineWidth = 22;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 11;
      c.strokeStyle = '#9b5d34';
      c.stroke();
      // Spout.
      gouache(c, () => blobPath(c, [[84, 10], [130, -14], [150, -66], [176, -72], [172, -36], [150, 24], [92, 52]]), hot ? '#7e2f22' : '#3c424d', { line: 7, dx: -5, dy: -6 });
      if (p.busy || hot) steam(c, 170, -76, p.t, hot ? 4 : 2, r);
      gouache(c, () => blobPath(c, round(0, 8, 120, 98, pen(5), 0.02, 18)), hot ? '#8f3323' : '#454c58', { line: 8, shade: 0.3, dx: -14, dy: -14 });
      const glow = c.createRadialGradient(0, 96, 10, 0, 96, 130);
      glow.addColorStop(0, hot ? 'rgba(255,190,60,.95)' : 'rgba(255,140,50,.5)');
      glow.addColorStop(1, 'rgba(255,120,40,0)');
      c.save();
      blobPath(c, round(0, 8, 116, 94, pen(5), 0.02, 18));
      c.clip();
      c.fillStyle = glow;
      c.fillRect(-130, -20, 260, 160);
      c.restore();
      dot(c, -60, -44, 26, 13, 'rgba(255,255,255,.35)');
      // The lid is his collar, the toque sits on top of that.
      const hop = p.busy ? Math.abs(Math.sin(p.t * 12)) * 12 : 0;
      blob(c, round(0, -78 - hop, 62, 15, r, 0.01), hot ? '#a8422d' : '#5b6472', { line: 6 });
      gouache(c, () => blobPath(c, [[-34, -88 - hop], [-40, -124 - hop], [-62, -146 - hop], [-36, -178 - hop], [0, -172 - hop], [38, -180 - hop], [62, -146 - hop], [40, -124 - hop], [34, -88 - hop]]), '#fffaf0', { line: 6, dx: -8, dy: -8 });
      for (const x of [-14, 12]) line(c, [[x, -96 - hop], [x * 1.4, -130 - hop]], 3, '#c9bfa8');
      face(c, p, 10, -10, 1, { teeth: 7 });
      gouache(c, () => blobPath(c, [[10, 24], [34, 14], [66, 22], [84, -4], [96, 14], [78, 40], [40, 38], [10, 32], [-20, 38], [-58, 40], [-76, 14], [-64, -4], [-46, 22], [-14, 14]]), '#1f1a1c', { line: 2, shade: 0 });
    },
    held: (c, tint, r) => {
      line(c, [[-46, 0], [112, 0]], 16);
      line(c, [[-44, 0], [112, 0]], 8, '#aab4ba');
      gouache(c, () => blobPath(c, round(136, 8, 34, 28, r)), tint ?? '#aab4ba', { line: 6 });
      dot(c, 136, 0, 22, 11, tint ? '#fff' : '#d3541f');
    },
  },

  // ---------------------------------------------------------------- jack-in-the-box
  jack: {
    size: 1, limb: '#5a3a86', shoulder: 62, upright: true,
    behind: (c, p, cy, r) => {
      const loose = p.phase > 1;
      const base = loose ? -4 : -62;
      // The spring.
      const coils = 6;
      for (const [w, color] of [[20, INK], [11, '#c8ccd0']] as const) {
        c.beginPath();
        for (let i = 0; i <= coils * 8; i++) {
          const k = i / (coils * 8);
          const y = base + (cy + 40 - base) * k;
          c.lineTo(Math.sin(k * coils * Math.PI * 2) * 34, y);
        }
        c.lineWidth = w;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
      if (loose) return void blob(c, round(0, -8, 58, 16, r), '#d8432f', { line: 6 });
      gouache(c, box(c, -84, -96, 168, 98, 8), '#d8432f', { line: 8, shade: 0.24, dx: -12, dy: -10 });
      star(c, 0, -46, 36, '#f2c230');
      for (const x of [-68, 68]) for (const y of [-80, -14]) blob(c, round(x, y, 6, 6, r), '#f2c230', { line: 3, shade: 0 });
      gouache(c, poly(c, [[-84, -96], [-112, -134], [-104, -142], [-70, -98]]), '#2f7f7a', { line: 6 });
      line(c, [[88, -50], [116, -50], [116, -80]], 9);
      blob(c, round(116, -84, 11, 11, r), '#f2c230', { line: 5 });
    },
    body: (c, p, r) => {
      // Ruff, then a big round head on top.
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * Math.PI;
        blob(c, round(Math.cos(a) * 70, 48 + Math.sin(a) * 22, 24, 20, r), i % 2 ? '#f2c230' : '#fffaf0', { line: 5, dx: -3, dy: -4 });
      }
      const sway = Math.sin(p.t * Math.PI * 2) * 12;
      for (const [s, fill] of [[-1, '#5a3a86'], [1, '#2f9c95']] as const) {
        gouache(c, () => blobPath(c, [[s * 8, -60], [s * 70, -96 + sway * 0.4], [s * 132 + sway, -52 + sway], [s * 122 + sway, -34 + sway], [s * 86, -52], [s * 72, -14]]), fill, { line: 7, dx: -6, dy: -6 });
        blob(c, round(s * 130 + sway, -36 + sway, 14, 14, r), '#f2c230', { line: 5, dx: -3, dy: -3 });
      }
      gouache(c, () => blobPath(c, round(0, -8, 84, 76, pen(8), 0.02, 16)), '#f7e3c0', { line: 8, dx: -12, dy: -12 });
      for (const x of [-46, 62]) blob(c, round(x, 18, 16, 14, r), '#e8604f', { line: 0, shade: 0 });
      face(c, p, 10, -20, 1, { teeth: 10, mouthY: 48 });
      blob(c, round(12, 6, 13, 12, r), '#d8432f', { line: 5, dx: -3, dy: -4 });
      if (p.phase > 1) crossStitch(c, [[-54, -40], [-60, -10]], '#5a3a86');
    },
    held: (c, tint) => {
      gouache(c, box(c, -44, -9, 70, 18, 8), '#5a3a86', { line: 6 });
      gouache(c, poly(c, [[24, -18], [164, -26], [168, -8], [24, -2]]), tint ?? '#e9c179', { line: 6 });
      gouache(c, poly(c, [[24, 2], [168, 8], [164, 26], [24, 18]]), tint ?? '#d3a052', { line: 6 });
    },
  },

  // ---------------------------------------------------------------- the sewing machine herself
  stitcher: {
    size: 1.3, shoulder: 118, upright: true, limb: '#b99a4e',
    behind: (c, p, cy, r) => {
      // Cast-iron treadle legs.
      for (const s of [-1, 1]) {
        for (const [w, color] of [[17, INK], [9, '#4b4350']] as const) {
          line(c, [[s * 80, cy + 76], [s * 116, -40], [s * 92, -4]], w, color);
          line(c, [[s * 80, cy + 76], [s * 30, -30], [s * 58, -4]], w, color);
        }
        blob(c, round(s * 76, -4, 42, 10, r), '#4b4350', { line: 5 });
      }
      const spin = p.t * Math.PI * 2 * (p.busy ? 1 : 0.25);
      for (const [q, w, color] of [[54, 20, INK], [54, 10, '#b99a4e']] as const) {
        c.beginPath();
        c.ellipse(-128, cy - 18, q * 0.7, q, 0, 0, Math.PI * 2);
        c.lineWidth = w;
        c.strokeStyle = color;
        c.stroke();
      }
      for (let i = 0; i < 5; i++) line(c, [[-128, cy - 18], [-128 + Math.cos(spin + i * 1.257) * 36, cy - 18 + Math.sin(spin + i * 1.257) * 52]], 6);
    },
    body: (c, p, r) => {
      const wild = p.phase > 2;
      const skin = wild ? '#3a1b2a' : '#26232e';
      // Bed, pillar, arm and head in one familiar silhouette.
      gouache(c, () => {
        c.beginPath();
        c.moveTo(-124, 78);
        c.lineTo(-124, 48);
        c.quadraticCurveTo(-96, 40, -98, 0);
        c.quadraticCurveTo(-112, -92, -40, -96);
        c.lineTo(72, -98);
        c.quadraticCurveTo(128, -96, 128, -40);
        c.lineTo(126, 6);
        c.quadraticCurveTo(100, 18, 82, 4);
        c.lineTo(80, -18);
        c.quadraticCurveTo(76, -34, 48, -34);
        c.lineTo(6, -34);
        c.quadraticCurveTo(-26, -30, -20, 4);
        c.quadraticCurveTo(-18, 42, 6, 48);
        c.lineTo(134, 48);
        c.lineTo(134, 78);
        c.closePath();
      }, skin, { line: 8, shade: 0.4, dx: -8, dy: -10 });
      // Gilt scrollwork.
      for (const [a, b, d] of [[[-70, -72], [-10, -88], [40, -72]], [[-110, 62], [0, 56], [120, 62]], [[-80, -40], [-92, 0], [-62, 34]]] as const) line(c, [a, b, d], 4.5, '#d9b252');
      for (const x of [-58, 28]) star(c, x, -74, 8, '#d9b252', 4);
      // Needle bar, thread and foot.
      const drop = p.busy ? Math.abs(Math.sin(p.t * 9)) * 22 : 6;
      gouache(c, box(c, 92, 6 + drop * 0.4, 20, 20, 4), '#c8ccd0', { line: 4 });
      line(c, [[102, 24], [102, 40 + drop * 0.4]], 7);
      line(c, [[102, 24], [102, 40 + drop * 0.4]], 3, '#fff');
      hose(c, [14, -108], [104, -30], -34, 3, ['#d8432f', '#d8432f', '#e8e6f4'][p.phase - 1] ?? '#d8432f');
      blob(c, round(12, -112, 17, 9, r), '#d79c57', { line: 4 });
      gouache(c, box(c, 0, -142, 24, 30, 5), wild ? '#e8e6f4' : '#d8432f', { line: 5 });
      // The lamp-lit face.
      blob(c, round(46, -66, 74, 40, r, 0.01), wild ? '#ffd2a0' : '#f3e3b8', { line: 5, dx: -6, dy: -6 });
      face(c, p, 48, -76, 0.72, { gap: 34, teeth: 9, mouthY: 40 });
      if (p.phase > 1) for (const [x, y] of [[-84, -70], [-104, 20], [-70, 62], [70, 62]] as const) crossStitch(c, [[x, y]], '#d8432f');
      if (wild) steam(c, -40, -96, p.t, 4, r);
    },
    held: (c, tint, r) => {
      // Dressmaking shears.
      for (const s of [-1, 1]) {
        gouache(c, poly(c, [[10, s * 3], [60, s * 16], [172, s * 9], [60, s * 1]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -4 });
        c.beginPath();
        c.ellipse(-24, s * 17, 24, 14, s * 0.4, 0, Math.PI * 2);
        c.lineWidth = 14;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 6;
        c.strokeStyle = '#b8433a';
        c.stroke();
      }
      blob(c, round(22, 0, 7, 7, r), '#d9b252', { line: 3 });
    },
  },

  // ---------------------------------------------------------------- moth-eaten royalty
  mothking: {
    size: 1, shoes: '#4a3a52', limb: '#6a5a72', hover: 34, reach: 0.95, shoulder: 60,
    behind: (c, p, cy, r) => {
      const flap = Math.sin(p.t * Math.PI * 2 * (p.busy ? 2 : 1));
      const burn = p.phase > 2;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s * 34, cy);
        c.scale(s * (0.86 + flap * 0.2), 1);
        gouache(c, () => blobPath(c, [[0, -30], [70, -150], [190, -168], [212, -90], [150, -10], [60, 14]]), burn ? '#c25a34' : '#8d7a96', { line: 7, shade: 0.22, dx: -10, dy: -12 });
        gouache(c, () => blobPath(c, [[0, 0], [90, 12], [150, 50], [126, 112], [60, 108], [10, 50]]), burn ? '#93402c' : '#75647f', { line: 7, shade: 0.22, dx: -8, dy: -8 });
        blob(c, round(136, -92, 32, 30, r), '#f0d9a0', { line: 5 });
        blob(c, round(138, -92, 15, 15, r), INK, { line: 1, shade: 0 });
        for (const [x, y, q] of [[182, -128, 11], [80, -60, 8], [96, 66, 12], [124, 86, 7]] as const) dot(c, x, y, q, q * 0.9, '#1a1018');
        line(c, [[8, -26], [80, -90], [180, -150]], 3.5, 'rgba(30,16,30,.5)');
        if (burn) for (const [x, y] of [[196, -150], [208, -96], [140, 92]] as const) star(c, x, y - Math.abs(flap) * 8, 17, '#f7a52c', 6, p.t * 6);
        c.restore();
      }
    },
    body: (c, p, r) => {
      gouache(c, () => blobPath(c, [[-46, 0], [46, 0], [52, 50], [26, 104], [0, 118], [-26, 104], [-52, 50]]), '#5c4a66', { line: 7 });
      for (const y of [44, 66, 86]) line(c, [[-42, y], [0, y + 12], [42, y]], 5, '#d9c08a');
      const fluff = Array.from({ length: 24 }, (_, i): Pt => {
        const a = (i / 24) * Math.PI * 2;
        const q = i % 2 ? 60 : 78;
        return [Math.cos(a) * q, 14 + Math.sin(a) * q * 0.56];
      });
      gouache(c, poly(c, fluff), '#efe3c6', { line: 6, dx: -7, dy: -7 });
      for (const s of [-1, 1]) {
        hose(c, [s * 20, -72], [s * 74, -128], s * 22, 5);
        for (let i = 0; i < 5; i++) line(c, [[s * (34 + i * 9), -96 - i * 7], [s * (28 + i * 12), -114 - i * 7]], 4);
      }
      gouache(c, () => blobPath(c, round(0, -32, 62, 52, pen(4), 0.02, 14)), '#a48fae', { line: 7, dx: -9, dy: -9 });
      face(c, p, 8, -40, 0.86, { teeth: 8 });
      // A crown made of a brass thimble rim.
      gouache(c, poly(c, [[-36, -76], [-42, -118], [-18, -98], [0, -126], [18, -98], [42, -118], [36, -76]]), p.phase > 1 ? '#f2c230' : '#d9b252', { line: 6, dx: -5, dy: -5 });
      for (const x of [-22, 0, 22]) blob(c, round(x, -86, 5, 5, r), '#d8432f', { line: 3, shade: 0 });
    },
    held: (c, tint, r) => {
      // Candle snuffer for a sceptre.
      line(c, [[-60, 0], [120, 0]], 15);
      line(c, [[-58, 0], [120, 0]], 7, '#d9b252');
      gouache(c, poly(c, [[112, -8], [160, -30], [160, 30], [112, 8]]), tint ?? '#d9b252', { line: 6 });
      blob(c, round(-62, 0, 10, 10, r), '#d8432f', { line: 5 });
    },
  },

  // ---------------------------------------------------------------- mini-bosses
  biglint: {
    size: 0.74, shoes: '#6b3a22',
    body: (c, p, r) => {
      for (const s of [-1, 1]) blob(c, [[s * 24, -70], [s * 14, -150], [s * 44, -186], [s * 66, -150], [s * 58, -66]], '#968b9c', { line: 7, dx: -5, dy: -5 });
      const fuzz = Array.from({ length: 34 }, (_, i): Pt => {
        const a = (i / 34) * Math.PI * 2;
        const q = (i % 2 ? 92 : 122) + r() * 9;
        return [Math.cos(a) * q, Math.sin(a) * q * 0.86];
      });
      gouache(c, poly(c, fuzz), '#b0a6b4', { line: 8, shade: 0.24, dx: -16, dy: -16 });
      // Everything it has eaten.
      for (const [x, y, f] of [[-66, 34, '#d8432f'], [-78, -22, '#2f9c95'], [64, 52, '#e3a72f']] as const) {
        blob(c, round(x, y, 15, 14, r), f, { line: 4 });
        for (const k of [-4, 4]) dot(c, x + k, y, 2, 2.4, INK);
      }
      line(c, [[-30, 66], [0, 86], [38, 62]], 5, '#d8432f');
      face(c, p, 14, -20, 1.05, { teeth: 6 });
    },
  },
  snapper: {
    size: 0.76, armless: true, shoes: '#3f6b3a', upright: true,
    behind: (c, p, cy) => {
      const w = Math.sin(p.t * Math.PI * 2) * 22;
      hose(c, [-60, cy + 30], [-196, -40 + w], 40, 34, '#6f9a52');
      for (let i = 0; i < 4; i++) star(c, -84 - i * 30, cy + 44 + i * 14 + w * 0.2 * i, 13, '#d9a560', 3);
    },
    body: (c, p, r) => {
      gouache(c, () => blobPath(c, round(-20, 20, 100, 72, pen(6), 0.02, 16)), '#7ba85a', { line: 8, shade: 0.24, dx: -12, dy: -12 });
      blob(c, round(-6, 46, 66, 38, r), '#f0dfae', { line: 0, shade: 0.06 });
      // Two clothes-peg legs make the jaws.
      const gape = p.mouth === 'roar' ? 0.42 : p.mouth === 'teeth' ? 0.2 : p.busy ? 0.3 : 0.06;
      for (const s of [1, -1]) {
        c.save();
        c.translate(-10, -30);
        c.rotate(s * gape * 0.8 - 0.05);
        const teeth = Array.from({ length: 9 }, (_, i): Pt => [40 + i * 18, i % 2 ? s * 3 : s * 21]);
        gouache(c, poly(c, [[36, s * 2], ...teeth, [190, s * 2]]), '#fffaf0', { line: 4, shade: 0 });
        gouache(c, () => blobPath(c, [[-54, s * 16], [0, s * 4], [180, s * 8], [204, s * 20], [190, s * 42], [40, s * 50], [-50, s * 42]]), '#d9a560', { line: 7, dx: -4, dy: -7 });
        line(c, [[0, s * 28], [150, s * 26]], 3, 'rgba(110,60,20,.5)');
        c.restore();
      }
      // The spring.
      for (const q of [26, 17, 8]) {
        c.beginPath();
        c.ellipse(4, -30, q, q * 1.3, 0.3, 0, Math.PI * 2);
        c.lineWidth = 8;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 3.5;
        c.strokeStyle = '#c8ccd0';
        c.stroke();
      }
      for (const x of [22, 62]) {
        blob(c, round(x, -88, 26, 26, r), '#7ba85a', { line: 6 });
        pieEye(c, x + 2, -90, 14, 19, p.eye, p.look, x < 40 ? -0.3 : 0.3);
      }
    },
  },
  marshal: {
    size: 0.78, shoes: '#26232e', limb: '#8a5a34',
    body: (c, p, r) => {
      gouache(c, box(c, -96, -92, 192, 184, 12), '#d3a05a', { line: 8, shade: 0.22, dx: -10, dy: -10 });
      c.globalAlpha = 0.35;
      for (const y of [-64, -20, 30, 66]) line(c, [[-88, y], [0, y + 10], [88, y]], 3, '#7a4a20');
      c.globalAlpha = 1;
      // The bar, half sprung.
      const snap = p.busy ? -70 : -26;
      line(c, [[-78, 60], [-78, snap], [78, snap], [78, 60]], 15);
      line(c, [[-78, 60], [-78, snap], [78, snap], [78, 60]], 7, '#c8ccd0');
      for (const x of [-52, 52]) for (const k of [0, 1, 2]) blob(c, round(x + (k - 1) * 13, 62, 8, 13, r), '#c8ccd0', { line: 4 });
      gouache(c, poly(c, [[-24, 86], [24, 86], [28, 56], [-14, 50]]), '#f2c230', { line: 5 });
      dot(c, 6, 72, 5, 5, '#b98a1e');
      face(c, p, 8, -30, 0.92, { teeth: 6 });
      gouache(c, () => blobPath(c, [[8, 6], [30, 0], [52, 10], [60, -4], [58, 18], [30, 20], [8, 14], [-14, 20], [-42, 18], [-44, -4], [-36, 10], [-14, 0]]), '#6b6470', { line: 2, shade: 0 });
      // Cocked hat.
      gouache(c, () => blobPath(c, [[-104, -84], [-70, -132], [0, -152], [70, -132], [104, -84], [40, -98], [-40, -98]]), '#2c3a5e', { line: 7, dx: -7, dy: -7 });
      line(c, [[-84, -98], [0, -118], [84, -98]], 6, '#d9b252');
      star(c, 0, -122, 14, '#f2c230');
    },
    held: (c, tint) => {
      line(c, [[-40, 0], [146, 0]], 17);
      line(c, [[-40, 0], [146, 0]], 8, tint ?? '#c8ccd0');
      line(c, [[140, -26], [140, 26]], 17);
      line(c, [[140, -26], [140, 26]], 8, tint ?? '#c8ccd0');
    },
  },
  crackjaw: {
    size: 0.84, shoes: '#1d1410', limb: '#c8412f', upright: true,
    body: (c, p, r) => {
      gouache(c, box(c, -70, 10, 140, 92, 18), '#c8412f', { line: 8, shade: 0.24, dx: -10, dy: -8 });
      for (const x of [-34, 34]) line(c, [[x, 18], [x, 96]], 7, '#fffaf0');
      for (const y of [36, 60, 84]) blob(c, round(0, y, 7, 7, r), '#f2c230', { line: 3.5, shade: 0 });
      for (const s of [-1, 1]) {
        gouache(c, box(c, s * 78 - 26, 4, 52, 20, 10), '#f2c230', { line: 6 });
        for (let i = -2; i < 3; i++) line(c, [[s * 78 + i * 9, 24], [s * 78 + i * 9, 38]], 5, '#d9a52c');
      }
      // Jaw drops on a hinge, as a nutcracker's should.
      const drop = p.mouth === 'roar' ? 34 : p.mouth === 'teeth' ? 14 : 2;
      gouache(c, box(c, -40, -26 + drop, 80, 42, 6), '#f0cfa0', { line: 6 });
      gouache(c, box(c, -62, -98, 124, 80, 14), '#f7dfb6', { line: 7, dx: -8, dy: -8 });
      if (drop > 5) {
        c.fillStyle = '#4a0f1a';
        c.fillRect(-34, -20, 68, drop + 2);
      }
      for (let i = 0; i < 6; i++) {
        gouache(c, box(c, -34 + i * 11.5, -24, 10.5, 13, 2), '#fffaf0', { line: 3, shade: 0 });
        gouache(c, box(c, -34 + i * 11.5, -14 + drop, 10.5, 12, 2), '#fffaf0', { line: 3, shade: 0 });
      }
      gouache(c, () => blobPath(c, [[0, -36], [24, -42], [54, -30], [40, -22], [0, -26], [-40, -22], [-54, -30], [-24, -42]]), '#fffaf0', { line: 4, shade: 0.08 });
      pieEye(c, -16, -68, 15, 20, p.eye, p.look, -0.3);
      pieEye(c, 24, -68, 15, 20, p.eye, p.look, 0.3);
      gouache(c, () => blobPath(c, [[-60, -96], [-68, -190], [0, -206], [68, -190], [60, -96]]), '#26232e', { line: 7, dx: -10, dy: -6 });
      line(c, [[-60, -106], [0, -96], [60, -106]], 9, '#f2c230');
      star(c, 0, -146, 22, '#f2c230');
      hose(c, [0, -200], [16, -236], 8, 15, '#d8432f');
    },
    held: (c, tint) => {
      gouache(c, () => blobPath(c, [[0, -8], [90, -18], [172, -40], [164, -14], [90, 6], [0, 8]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -5 });
      c.beginPath();
      c.ellipse(-4, 0, 14, 28, 0, 0, Math.PI * 2);
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.stroke();
      line(c, [[-36, 0], [0, 0]], 11, '#d9b252');
    },
  },
};
export { RIGS };
