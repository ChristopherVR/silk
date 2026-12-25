import type { Arena, Floor, Zone } from '../../../sim/zone.ts';
import { fill, ringOf } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { WALLS, type WallPaint } from '../walls.ts';
import { Look, mood, type Air, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS } from './materials.ts';

/** Red heat below, and girders. */
export class MachineLook extends Look {
  readonly void = '#1c1014';
  readonly trim = '#d9b252';
  readonly skin: Skin = SKINS.steel!;
  readonly air: Air = 'sparks';
  readonly under: Skin = {
    tile: 480,
    paint: (c, n, r) => {
      fill(c, '#1c1014', 0, 0, n, n);
      const g = c.createRadialGradient(n / 2, n / 2, 10, n / 2, n / 2, n * 0.5);
      g.addColorStop(0, `rgba(214,74,26,${0.25 + r() * 0.25})`);
      g.addColorStop(1, 'rgba(120,30,16,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      for (const [a, b] of [[[0, 60], [n, 60]], [[60, 0], [60, n]]] as const) {
        line(c, [a!, b!], 40, '#0c070a');
        line(c, [a!, b!], 22, '#4a2a24');
      }
    },
  };
  readonly rims: [number, string][] = [[24, INK], [18, '#e3a72f'], [10, INK]];
  readonly side: [number, string] = [60, '#2f2a35'];
  readonly worn: [string, string] = ['rgba(255,220,150,.07)', 'rgba(242,194,48,.6)'];
  readonly mood: Mood = mood(0xc0aaa8, 0xffa860, 0xffa050, 3, 10, -46);
  readonly wall: WallPaint = WALLS.machine;

  override beyond(c: Ctx, r: Rnd): void {
    const q = 60 + r() * 80;
    ringOf(c, 0, 0, q, 26, 'rgba(150,84,40,.5)', [30, 18]);
    ringOf(c, 0, 0, q * 0.55, 14, 'rgba(150,84,40,.45)');
  }

  override mark(c: Ctx, r: Rnd, q: number): void {
    c.globalAlpha = 0.5;
    c.font = `${Math.round(q * 0.8)}px Ranchers, sans-serif`;
    c.textAlign = 'center';
    c.fillStyle = '#e3a72f';
    c.fillText(String(1 + Math.floor(r() * 9)), 0, q * 0.3);
    ringOf(c, 0, 0, q * 0.62, 8, '#e3a72f', [40, 16]);
    c.globalAlpha = 1;
    c.textAlign = 'start';
  }

  override height(f: Floor, zone: Zone, arena?: Arena): number {
    return arena ? super.height(f, zone, arena) : f.kind === 'lane' ? 54 : 128;
  }
}
