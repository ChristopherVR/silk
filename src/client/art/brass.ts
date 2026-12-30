import { INK, line, type Ctx } from './ink.ts';

const GOLD = ['#79380f', '#ffaa33', '#fff4ba', '#b66114', '#f2b637', '#6b270a', '#f2a844'];
const METAL = ['#28222e', '#90a8bb', '#fcf9d7', '#718397', '#2c324d', '#b3d6db'];

/** The piston of a stamping press, rising up into the works overhead. */
export function piston(c: Ctx): void {
  c.fillStyle = INK;
  c.fillRect(-31, -890, 62, 890);
  c.fillStyle = sheen(c, -28, 0, 56, 0, METAL);
  c.fillRect(-28, -890, 56, 890);
  for (let v = -18; v > -850; v -= 182) {
    c.fillStyle = INK;
    c.fillRect(-36, v, 72, 16);
    c.fillStyle = sheen(c, -35, 0, 70, 0);
    c.fillRect(-34, v + 3, 68, 10);
    c.fillStyle = '#220b1538';
    c.fillRect(-28, v + 16, 56, 7);
  }
  const fog = c.createLinearGradient(0, -890, 0, -170);
  fog.addColorStop(0, '#0000');
  fog.addColorStop(1, '#000');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = fog;
  c.fillRect(-37, -890, 74, 890);
}

/** A reflection across a rolled lip, the edge of a wheel or the barrel of a needle. */
export function sheen(c: Ctx, x: number, y: number, w: number, h: number, colours = GOLD): CanvasGradient {
  const light = c.createLinearGradient(x, y, x + w, y + h);
  colours.forEach((colour, i) => light.addColorStop(i / (colours.length - 1), colour));
  return light;
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rim = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (rim) {
    c.strokeStyle = INK;
    c.lineWidth = rim;
    c.stroke();
  }
}

export function wheel(c: Ctx, x: number, y: number, rx: number, ry: number, angle: number): void {
  c.save();
  c.translate(x, y);
  c.scale(rx / 42, ry / 62);
  const alloy = sheen(c, -38, -28, 80, 63);
  for (let i = 0; i < 6; i++) {
    const u = Math.cos(angle + i * Math.PI / 3), v = Math.sin(angle + i * Math.PI / 3);
    line(c, [[0, 0], [u * 41, v * 60]], 9, INK);
    line(c, [[0, -1], [u * 41, v * 60 - 1]], 4, '#c49345');
  }
  for (const [width, color, dx] of [[22, INK, 0], [16, '#62301c', -1], [11, alloy, -4], [2, '#fff7c3', -8]] as const) {
    c.beginPath();
    c.ellipse(dx, 0, 42, 62, 0, 0, Math.PI * 2);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  oval(c, -2, 0, 13, 17, alloy, 4);
  oval(c, -6, -1, 7, 10, '#40221a', 2);
  oval(c, -7, -4, 3, 4, '#eb9d34');
  const ax = Math.cos(angle) * 27, ay = Math.sin(angle) * 38;
  oval(c, ax, ay, 6, 8, '#fcbb51', 3);
  oval(c, ax - 2, ay - 3, 2, 2, '#fff8c8');
  c.restore();
}

export function spindle(c: Ctx, x: number, y: number, size: number, silver: boolean, turn: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const alloy = sheen(c, -34, 0, 68, 2);
  line(c, [[0, -46], [0, 54]], 11);
  line(c, [[0, -46], [0, 54]], 5, '#b19569');
  oval(c, 0, 45, 21, 6, alloy, 3);
  oval(c, 0, 27, 34, 8, alloy, 4);
  const silk = silver ? METAL : ['#5b0d28', '#bf2028', '#ff6935', '#fb3b22', '#9e0b1d', '#4b0f29'];
  c.fillStyle = sheen(c, -26, 0, 52, -3, silk);
  c.fillRect(-25, -27, 50, 54);
  for (let i = 0; i < 14; i++) {
    const y = -25 + i * 3.6;
    const wind = Math.sin(turn + i) * 2;
    line(c, [[-25, y], [-2, y + 6], [25, y + wind]], 1.7, '#41153078');
    line(c, [[-14, y + 2], [-10, y + 3.5], [-4, y + 3]], 1.5, '#fff3bd90');
  }
  oval(c, 0, -27, 34, 8, alloy, 4);
  oval(c, 0, -29, 31, 5, '#e5a14d');
  oval(c, 0, -30, 7, 3, '#321828');
  line(c, [[-28, -30], [-18, -34], [8, -34]], 2.2, '#fff2a5');
  c.restore();
}

export function needle(c: Ctx, x: number, y: number, drop: number): void {
  const iron = sheen(c, x - 13, 0, 26, 0, METAL);
  c.fillStyle = iron;
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(x - 13, y - 40 + drop, 26, 28, 4);
  c.fill();
  c.stroke();
  oval(c, x - 9, y - 21 + drop, 6, 5, '#f4ad42', 2);
  line(c, [[x, y - 11 + drop], [x, y + 13 + drop]], 6, '#27191c');
  line(c, [[x - 1, y - 11 + drop], [x - 1, y + 15 + drop]], 3, '#ffffed');
  line(c, [[x + 9, y - 11 + drop], [x + 6, y + 15 + drop]], 1.7, '#ff4529');
}

export function bezel(c: Ctx, x: number, y: number, rx: number, ry: number, hot = false): void {
  const alloy = sheen(c, x - rx, y - ry, 2 * rx, 2 * ry);
  oval(c, x, y + 4, rx + 7, ry + 6, '#301b1a', 5);
  oval(c, x, y, rx + 7, ry + 6, alloy, 3);
  const enamel = c.createRadialGradient(x - rx * 0.28, y - ry * 0.23, 5, x, y, rx);
  enamel.addColorStop(0, hot ? '#fff9b7' : '#fff7ce');
  enamel.addColorStop(1, hot ? '#eb7736' : '#edba74');
  oval(c, x, y, rx, ry, enamel, 3.5);
  for (const s of [-1, 1]) oval(c, x + s * (rx + 3), y, 2.5, 2.5, '#ffd074', 1.4);
}
