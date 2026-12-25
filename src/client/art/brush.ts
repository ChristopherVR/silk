import { TAU } from '../../sim/math.ts';
import type { Ctx } from './ink.ts';

/** Plain marks for floors: no ink line round them. */
export const fill = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
export const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
};
export const ringOf = (c: Ctx, x: number, y: number, r: number, w: number, color: string, dash: number[] = []) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.setLineDash(dash);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
  c.setLineDash([]);
};
export function starAt(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU;
    c.lineTo(x + Math.cos(a) * (k % 2 ? r * 0.45 : r), y + Math.sin(a) * (k % 2 ? r * 0.45 : r));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
