import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { disc, fill } from '../brush.ts';
import { line, type Ctx } from '../ink.ts';
import type { WallPaint } from '../walls.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS, turned } from './materials.ts';

/** Snow, as the wind left it. */
const bank: WallPaint = (c, w, h, r) => {
  fill(c, '#d3e4f0', 0, -h, w + 0.5, h);
  for (let k = 0; k < 4; k++) disc(c, r() * w, -h * r(), 14 + r() * 18, 'rgba(255,255,255,.75)');
  line(c, [[0, -6], [w * 0.5, -12 - r() * 6], [w, -6]], 7, 'rgba(120,160,196,.5)');
};

/** January, about four in the afternoon. */
export class SillLook extends Look {
  readonly void = '#a9c4dc';
  readonly trim = '#ffffff';
  readonly skin: Skin = SKINS.snow!;
  readonly air: Air = 'snow';
  readonly under: Skin = {
    tile: 520,
    paint: (c, n, r, _ix, iy) => {
      // Rooftops, a very long way below, going blue.
      fill(c, iy % 2 ? '#a9c4dc' : '#b1cae0', 0, 0, n, n);
      for (let i = 0; i < 3; i++) {
        const [x, y, w] = [r() * n * 0.8, 120 + r() * 340, 70 + r() * 80];
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + w / 2, y - 50);
        c.lineTo(x + w, y);
        c.closePath();
        c.fillStyle = 'rgba(240,247,252,.65)';
        c.fill();
        fill(c, 'rgba(120,150,184,.5)', x + 8, y, w - 16, 36);
        fill(c, 'rgba(255,214,120,.75)', x + w / 2 - 7, y + 10, 14, 14);
      }
    },
  };
  readonly rims: [number, string][] = [[40, 'rgba(120,160,196,.6)'], [30, '#ffffff'], [6, '#c4dbea']];
  readonly side: [number, string] = [64, '#7f9fbe'];
  readonly worn: [string, string] = ['rgba(130,170,205,.24)', 'rgba(90,130,170,.55)'];
  readonly mood: Mood = mood(0xdce6f4, 0xffe6b8, 0xffffff, 4, -40, 60);
  readonly wall: WallPaint = bank;

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.6) return;
    for (let i = 0; i < 5; i++) disc(c, -64 + i * 32, r() * 18, 26 + r() * 24, 'rgba(255,255,255,.4)');
  }

  override mark(c: Ctx, r: Rnd, q: number): void {
    if (r() < 0.5) for (let i = 0; i < 8; i++) turned(c, -q + i * q * 0.27, i % 2 ? 16 : -16, 0.1, () => {
      // Bird feet.
      for (const a of [-0.6, 0, 0.6]) line(c, [[0, 0], [Math.cos(a) * 20, Math.sin(a) * 20]], 4, 'rgba(96,136,174,.6)');
    });
    else for (const k of [1, 0.7]) line(c, [[-q * k, 20 * k], [0, -24 * k], [q * k, 20 * k]], 13, 'rgba(150,190,218,.32)');
  }

  /** A bank of snow. Anything more would hide the view. */
  override height(f: Floor, _zone: Zone, arena?: Arena): number {
    return arena ? 90 : f.kind === 'lane' ? 26 : 44;
  }
}
