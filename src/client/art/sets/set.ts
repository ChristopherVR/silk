import { TAU } from '../../../sim/math.ts';
import { INK, gouache, line, type Ctx, type Pt } from '../ink.ts';

export type Rnd = () => number;
/** How much of the page each sheet covers, from the top of the flies to a little below the boards. */
export const [SHEET_TOP, SHEET_FOOT] = [-960, 70];

/**
 * A sheet of scenery. `depth` 1 stands on the boards and moves with them; nearer 0 is further off and
 * hardly moves at all. Paint it from x = 0 to `w`, with the boards along y = 0 and up being minus.
 */
export interface Flat {
  depth: number;
  paint: (c: Ctx, w: number, r: Rnd) => void;
  /** Slides along by itself, this many units each way: rollers, clouds on strings. */
  slide?: { by: number; every: number; dip?: number };
}

/** What is behind one act: a backcloth and what stands in front of it, furthest first. One class each. */
export abstract class SetPiece {
  /** Behind everything, in case a sheet does not reach. */
  abstract readonly sky: string;
  abstract readonly flats: Flat[];
  /** The colour of the light, and of the footlights. */
  readonly light: number = 0xf2e2e6;
  readonly glow: number = 0xffd890;
}

// ---- a few things that more than one set is made of

export const poly = (c: Ctx, pts: Pt[]) => () => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 6) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
/** A backcloth: bands of colour, widest at the top, and the folds nobody ironed out. */
export function cloth(c: Ctx, w: number, bands: string[], r: Rnd): void {
  const h = SHEET_FOOT - SHEET_TOP;
  bands.forEach((color, i) => {
    const y = SHEET_TOP + (h * i) / bands.length;
    c.beginPath();
    c.moveTo(-10, y);
    for (let x = 0; x <= w + 60; x += 60) c.lineTo(x, y + (i ? Math.sin(x / 130 + i * 2) * 9 : 0));
    c.lineTo(w + 60, SHEET_FOOT);
    c.lineTo(-10, SHEET_FOOT);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  });
  for (let x = 160 + r() * 80; x < w; x += 300 + r() * 160) line(c, [[x, SHEET_TOP], [x + 14, SHEET_TOP + h / 2], [x, SHEET_FOOT]], 13, 'rgba(40,16,40,.06)');
}
/** Cut out of board, with the brown edge showing. */
export function cutout(c: Ctx, path: () => void, fill: string, shade = 0.16): void {
  c.save();
  c.translate(9, 7);
  path();
  c.fillStyle = '#a87d4c';
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = INK;
  c.stroke();
  c.restore();
  gouache(c, path, fill, { line: 6, shade, dx: -10, dy: -10 });
}
export function cloud(c: Ctx, x: number, y: number, k: number, fill = '#fff6e4'): void {
  cutout(c, () => {
    c.beginPath();
    c.moveTo(x - 118 * k, y);
    c.arc(x - 84 * k, y - 20 * k, 38 * k, Math.PI * 0.8, Math.PI * 1.7);
    c.arc(x - 24 * k, y - 48 * k, 52 * k, Math.PI * 1.1, Math.PI * 1.85);
    c.arc(x + 48 * k, y - 32 * k, 44 * k, Math.PI * 1.3, Math.PI * 0.02);
    c.arc(x + 96 * k, y - 10 * k, 26 * k, Math.PI * 1.4, Math.PI * 0.3);
    c.closePath();
  }, fill, 0.1);
}
export const strings = (c: Ctx, x: number, y: number, gap: number): void => {
  for (const s of [-1, 1]) line(c, [[x + s * gap, y], [x + s * gap, SHEET_TOP]], 4, 'rgba(29,20,16,.55)');
};
/** A row of the same hill, wave or hedge all along the bottom. */
export function row(c: Ctx, w: number, y: number, step: number, up: number, fill: string, pointed = false): void {
  cutout(c, () => {
    c.beginPath();
    c.moveTo(-40, SHEET_FOOT + 40);
    c.lineTo(-40, y);
    for (let x = -40; x < w + step; x += step) {
      if (pointed) {
        c.quadraticCurveTo(x + step * 0.62, y + up * 0.2, x + step * 0.66, y - up);
        c.quadraticCurveTo(x + step * 0.78, y - up * 0.1, x + step, y);
      } else c.quadraticCurveTo(x + step / 2, y - up * 2, x + step, y);
    }
    c.lineTo(w + step + 40, SHEET_FOOT + 40);
    c.closePath();
  }, fill);
}
export function sun(c: Ctx, x: number, y: number, r0: number, fill: string, ray: string): void {
  for (let i = 0; i < 16; i++) {
    const [a, b] = [(i / 16) * TAU, ((i + 0.5) / 16) * TAU];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * r0 * 2.7, y + Math.sin(a) * r0 * 2.7);
    c.lineTo(x + Math.cos(b) * r0 * 2.7, y + Math.sin(b) * r0 * 2.7);
    c.fillStyle = ray;
    c.fill();
  }
  gouache(c, () => { c.beginPath(); c.arc(x, y, r0, 0, TAU); }, fill, { line: 6, shade: 0.12, dx: -9, dy: -9 });
}
