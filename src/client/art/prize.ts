import { INK, star, type Ctx } from './ink.ts';

/** A brass four-hole button turning on its edge, with a travelling reflection. */
export function drawPrize(c: Ctx, frame: number): void {
  c.save();
  c.translate(0, -46);
  c.rotate(-0.19);
  const angle = frame * Math.PI / 12;
  const w = 24 * Math.abs(Math.cos(angle));
  const d = 9 * Math.sin(angle);
  const oval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, edge = '', weight = 2) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.lineWidth = weight;
      c.strokeStyle = edge;
      c.stroke();
    }
  };
  c.shadowColor = '#ffb625';
  c.shadowBlur = 18;
  oval(0, 0, w + d * 0.6, 25, '#ffc752', INK, 4);
  c.shadowBlur = 0;
  const metal = c.createLinearGradient(0, -26, 0, 26);
  ['#fffcca', '#f8a61c', '#ffffe7', '#ffdc56', '#cb6506', '#713211'].forEach((f, i) => metal.addColorStop(i / 5, f));
  oval(0, 0, w + d * 0.55, 25, metal);
  if (w > 1) {
    c.translate(-d / 2, 0);
    c.scale(w / 24, 1);
    oval(0, 0, 24, 25, metal, '#834112', 2);
    oval(0, 0, 18, 18, '#ffd14b', '#9c420d', 2.5);
    oval(0, 1, 16, 16, metal);
    for (const x of [-6, 6]) for (const y of [-6, 6]) {
      oval(x, y + 1, 4, 4, '#fff795');
      oval(x, y, 3.5, 3.5, '#642708');
    }
  }
  c.restore();
  if (frame <= 3) star(c, -16, -64, [6, 13, 9, 4][frame]!, '#fffde3', 4);
}
