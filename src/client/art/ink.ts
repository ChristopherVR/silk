/**
 * The house pen. Everything on screen is drawn with these strokes so it all looks like it came
 * off the same animator's desk: heavy brown-black outlines, layered gouache, a little wobble.
 */
import { detail } from './paint.ts';

export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];

export const INK = '#1d1410';
export const PAPER = '#f4e7c5';
export const PINK = '#ff7fb0';

/** Small deterministic noise source; one per drawn frame gives the lines their "boil". */
export function pen(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/** Closed smooth curve through points. */
export function blobPath(c: Ctx, pts: Pt[]): void {
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n]!;
  c.beginPath();
  c.moveTo((at(-1)[0] + at(0)[0]) / 2, (at(-1)[1] + at(0)[1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = at(i);
    const q = at(i + 1);
    c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  c.closePath();
}

/** Ellipse as wobbly points. */
export function round(x: number, y: number, rx: number, ry: number, r: () => number, wobble = 0.02, n = 14): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1.012 + (r() - 0.5) * 2 * wobble;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as const;
  });
}

/** Fill, inner shade on the lower right, then outline. Works on whatever path `path` traces. */
export function gouache(c: Ctx, path: () => void, fill: string | CanvasGradient, o: { line?: number; shade?: number; dx?: number; dy?: number } = {}): void {
  const { line = 5, shade = 0.16, dx = -7, dy = -8 } = o;
  path();
  c.fillStyle = fill;
  c.fill();
  if (shade > 0) {
    c.save();
    c.clip();
    // Shade everything except a copy of the shape nudged toward the light.
    path();
    c.fillStyle = `rgba(40,12,30,${shade})`;
    c.fill();
    c.translate(dx, dy);
    path();
    c.fillStyle = fill;
    c.fill();
    c.restore();
    // A second, narrower painted edge on the side facing the window. Kept inside the ink.
    if (line >= 3 && shade > 0.07) {
      c.save();
      path();
      c.clip();
      c.translate(-dx * 0.45, -dy * 0.4);
      path();
      c.strokeStyle = 'rgba(255,225,157,.35)';
      c.lineWidth = line * 0.82;
      c.stroke();
      c.restore();
    }
  }
  if (line > 0) {
    path();
    c.lineWidth = line;
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.stroke();
  }
}

export function blob(c: Ctx, pts: Pt[], fill: string | CanvasGradient, o?: Parameters<typeof gouache>[3]): void {
  gouache(c, () => blobPath(c, pts), fill, o);
}

/** Soft modelling on a round surface, with a little reflected colour inside the ink. */
export function wash(c: Ctx, x: number, y: number, r: number, light: string, middle: string, deep: string): CanvasGradient {
  const paint = c.createRadialGradient(x - r * 0.42, y - r * 0.48, 0, x, y, r * 1.04);
  paint.addColorStop(0, light);
  paint.addColorStop(0.42, middle);
  paint.addColorStop(0.9, deep);
  paint.addColorStop(1, middle);
  return paint;
}

/** A rubber-hose limb: no elbows, just a bend. */
export function hose(c: Ctx, a: Pt, b: Pt, bend: number, width: number, fill: string = INK): void {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / l) * bend;
  const cy = my + (dx / l) * bend;
  c.lineCap = 'round';
  for (const [w, s] of fill === INK ? ([[width, INK]] as const) : ([[width + 7, INK], [width, fill]] as const)) {
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo(cx, cy, b[0], b[1]);
    c.lineWidth = w;
    c.strokeStyle = s;
    c.stroke();
  }
}

export function line(c: Ctx, pts: Pt[], width: number, color: string | CanvasGradient = INK): void {
  c.beginPath();
  c.moveTo(pts[0]![0], pts[0]![1]);
  if (pts.length === 3) c.quadraticCurveTo(pts[1]![0], pts[1]![1], pts[2]![0], pts[2]![1]);
  else for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

/** White glove: a mitt with three knuckle lines and a rolled cuff. `grip` closes it. */
export function glove(c: Ctx, x: number, y: number, r: number, angle: number, grip: boolean, rnd: () => number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (Math.cos(angle) < 0) c.scale(1, -1);
  const size = grip ? r * 2.5 : r * 2.95;
  if (detail(c, grip ? 'grip' : 'palm', -1.35 * r, -size * 0.48, size, size * 0.94)) {
    c.restore();
    return;
  }
  if (grip) {
    blob(c, round(0, 0, r, r * 0.92, rnd), '#fffaf0', { line: r * 0.24, shade: 0.1, dx: -3, dy: -3 });
  } else {
    for (const a of [-0.65, 0, 0.65]) {
      c.save();
      c.rotate(a);
      blob(c, round(r * 0.95, 0, r * 0.62, r * 0.34, rnd), '#fffaf0', { line: r * 0.22, shade: 0 });
      c.restore();
    }
    blob(c, round(0, 0, r * 0.9, r * 0.82, rnd), '#fffaf0', { line: r * 0.22, shade: 0 });
    c.beginPath();
    c.arc(r * 0.3, 0, r * 0.62, 0, Math.PI * 2);
    c.fillStyle = '#fffaf0';
    c.fill();
  }
  for (const k of [-0.3, 0, 0.3]) line(c, [[r * 0.02, k * r], [r * 0.4, k * r * 1.1]], r * 0.12);
  blob(c, round(-r * 0.85, 0, r * 0.32, r * 0.68, rnd), '#fffaf0', { line: r * 0.22, shade: 0 });
  c.restore();
}

export function shoe(c: Ctx, x: number, y: number, r: number, angle: number, fill: string, rnd: () => number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  blob(c, round(r * 0.35, -r * 0.35, r * 1.2, r * 0.72, rnd), fill, { line: r * 0.28, shade: 0.22, dx: -2, dy: -4 });
  line(c, [[-r * 0.7, r * 0.12], [r * 0.4, r * 0.32], [r * 1.4, r * 0.08]], r * 0.2);
  c.beginPath();
  c.ellipse(r * 0.75, -r * 0.65, r * 0.32, r * 0.14, -0.2, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.fill();
  c.restore();
}

export type EyeMood = 'open' | 'angry' | 'shut' | 'cross' | 'wide';

/** Pie-cut eye. `look` moves the pupil. */
export function pieEye(c: Ctx, x: number, y: number, rx: number, ry: number, mood: EyeMood, look: Pt = [0, 0], lean = 0): void {
  if (mood === 'shut') {
    line(c, [[x - rx, y], [x, y + ry * 0.5], [x + rx, y]], rx * 0.36);
    return;
  }
  if (mood === 'cross') {
    line(c, [[x - rx * 0.8, y - rx * 0.8], [x + rx * 0.8, y + rx * 0.8]], rx * 0.4);
    line(c, [[x + rx * 0.8, y - rx * 0.8], [x - rx * 0.8, y + rx * 0.8]], rx * 0.4);
    return;
  }
  const k = mood === 'wide' ? 1.2 : 1;
  c.beginPath();
  c.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2);
  c.fillStyle = '#fffdf4';
  c.fill();
  c.lineWidth = rx * 0.3;
  c.strokeStyle = INK;
  c.stroke();
  c.save();
  c.clip();
  const px = x + look[0] * rx * 0.4;
  const py = y + look[1] * ry * 0.35;
  const pr = rx * (mood === 'wide' ? 0.45 : 0.66);
  c.beginPath();
  c.moveTo(px, py);
  // The missing slice faces up and away, as tradition demands.
  c.ellipse(px, py, pr, pr * 1.35, 0, -0.35, Math.PI * 2 - 1.15);
  c.closePath();
  c.fillStyle = INK;
  c.fill();
  if (rx >= 5) {
    c.beginPath();
    c.arc(px - pr * 0.42, py - pr * 0.59, rx * 0.15, 0, Math.PI * 2);
    c.fillStyle = '#fff5cc';
    c.fill();
  }
  c.restore();
  if (mood === 'angry') {
    line(c, [[x - rx * 1.3, y - ry * (1.05 - lean)], [x + rx * 1.3, y - ry * (1.05 + lean)]], rx * 0.5);
  }
}

/** Rubber-hose grin: a dark crescent, optional teeth and tongue. */
export function grin(c: Ctx, x: number, y: number, w: number, h: number, teeth: number, tongue = true): void {
  const path = () => {
    c.beginPath();
    c.moveTo(x - w, y - h * 0.25);
    c.quadraticCurveTo(x, y + h * 0.3, x + w, y - h * 0.25);
    c.quadraticCurveTo(x + w * 0.7, y + h * 1.25, x, y + h * 1.25);
    c.quadraticCurveTo(x - w * 0.7, y + h * 1.25, x - w, y - h * 0.25);
    c.closePath();
  };
  path();
  c.fillStyle = '#4a0f1a';
  c.fill();
  c.save();
  c.clip();
  if (tongue) {
    c.beginPath();
    c.ellipse(x + w * 0.1, y + h * 1.15, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    c.fillStyle = '#e0566b';
    c.fill();
  }
  if (teeth) {
    c.fillStyle = '#fff6dd';
    c.strokeStyle = INK;
    c.lineWidth = w * 0.045;
    const tw = (w * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      c.beginPath();
      const tx = x - w + i * tw;
      c.moveTo(tx, y - h * 0.4);
      c.lineTo(tx + tw / 2, y + h * 0.62);
      c.lineTo(tx + tw, y - h * 0.4);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
  c.restore();
  path();
  c.lineWidth = Math.max(3, w * 0.09);
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.stroke();
}

export function star(c: Ctx, x: number, y: number, r: number, fill: string, points = 5, rot = -Math.PI / 2): void {
  c.beginPath();
  for (let k = 0; k < points * 2; k++) {
    const a = rot + (k / (points * 2)) * Math.PI * 2;
    const q = k % 2 ? r * 0.48 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = Math.max(2.5, r * (points > 6 ? 0.1 : 0.22));
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.stroke();
}
