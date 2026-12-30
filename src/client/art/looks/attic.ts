import { disc, fill, ringOf, starAt } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import { Look, mood, type Mood, type Rnd, type Skin } from './look.ts';
import { SKINS, planks, turned } from './materials.ts';

/** Night. The moon comes in at the skylight and lies on the boards a long way down. */
export class AtticLook extends Look {
  readonly void = '#1b1a34';
  readonly trim = '#e3c07a';
  readonly skin: Skin = SKINS.board!;
  readonly under: Skin = planks(['#24223f', '#1f1e39', '#282645'], '#100f20', 420, 'rgba(8,8,20,.6)');
  readonly rims: [number, string][] = [[34, '#6a4a7c'], [26, '#e3c07a'], [16, '#6a4a7c'], [5, INK]];
  readonly side: [number, string] = [26, 'rgba(6,5,18,.65)'];
  readonly worn: [string, string] = ['rgba(255,240,210,.0)', 'rgba(255,240,210,.0)'];
  readonly mood: Mood = mood(0xb0b0da, 0xffd890, 0xe6dcff, 2.8, 6, 6);

  override beyond(c: Ctx, r: Rnd): void {
    if (r() < 0.25) turned(c, 0, 0, -0.5, () => fill(c, 'rgba(190,205,255,.11)', -110, -260, 220, 520));
    disc(c, 0, 0, 3 + r() * 4, 'rgba(255,236,190,.5)');
  }

  override dress(c: Ctx): void {
    drawStreets(c);
    platform(c);
  }
  /** The streets are enough. */
  override mark(): void {}
}

/** The southern track cuts diagonally across the town. Its platform runs
 * parallel to the sleepers, with a gap in the carpet at the crossing. */
function platform(c: Ctx): void {
  turned(c, 3200, 4400, -Math.PI / 4, () => {
    const left = -740, top = -776, width = 1450;
    c.save();
    c.beginPath();
    c.roundRect(left, top, width, 1020, 95);
    c.clip();
    fill(c, '#412522', left, top, width, 1020);
    const boards = ['#b47847', '#965b39', '#ab6b43', '#a45f3b', '#b37442'];
    for (let i = 0; i < 15; i++) {
      const y = top + i * 70;
      fill(c, boards[i % boards.length]!, left, y + 3, width, 66);
      fill(c, '#ffdfa17d', left, y + 4, width, 4);
      fill(c, '#44141c66', left, y + 64, width, 5);
      for (let j = 0; j < 7; j++) {
        const x = left + 18 + ((i * 59 + j * 231) % width);
        const t = y + 15 + (i * 37 + j * 13) % 41;
        line(c, [[x, t], [x + 60, t - 4], [x + 135, t + 1]], 2, '#47202043');
      }
      const joint = left + 113 + (i * 397 % 1213);
      fill(c, '#562c22', joint, y, 4, 69);
      for (const x of [joint - 13, joint + 17, left + 37, 674]) for (const dy of [18, 53]) {
        disc(c, x, y + dy, 5.8, '#40201c');
        disc(c, x, y + dy - 1, 3.6, '#f3c376');
      }
    }
    for (const [w, ink] of [[38, '#422226'], [26, '#cc8533'], [9, '#f0d080']] as const) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.strokeRect(left + 12, top + 12, width - 24, 996);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 151;
      disc(c, x, top + 70, 26, '#532323');
      ringOf(c, x, top + 70, 23, 3, '#e9b359');
      starAt(c, x, top + 70, 17, '#f8d489');
    }
    c.restore();
    c.lineCap = 'butt';
    for (const [w, ink] of [[346, '#291524'], [332, '#e8ae53'], [314, '#712739'], [295, '#b02a35'], [282, '#812337']] as const) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(82, -654);
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.stroke();
    }
    c.setLineDash([10, 12]);
    for (const x of [-129, 129]) line(c, [[x, 0], [x + 82, -654]], 5, '#efbf66');
    c.setLineDash([]);
  });
}

/** The town's streets, between the houses that sim/places/attic.ts puts up. */
function drawStreets(c: Ctx): void {
  const streets: [number, number, number, number][] = [[-3800, 2300, 3800, 2300], [-3800, 900, 3800, 900], [-1400, -900, -1400, 4700], [1400, -900, 1400, 4700]];
  for (const [w, color] of [[300, '#e9dfc2'], [256, '#6a6a78']] as const) for (const [x0, y0, x1, y1] of streets) line(c, [[x0, y0], [x1, y1]], w, color);
  for (const [x0, y0, x1, y1] of streets) {
    c.setLineDash([60, 50]);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.lineWidth = 11;
    c.lineCap = 'butt';
    c.strokeStyle = '#f7e9c0';
    c.stroke();
    c.setLineDash([]);
  }
  // Zebra crossings, and a round pond in the square.
  for (const x of [-1400, 1400]) for (const y of [900, 2300]) for (const [dx, dy, up] of [[-210, 0, 0], [210, 0, 0], [0, -210, 1], [0, 210, 1]] as const) {
    for (let i = -2; i < 3; i++) if (up) fill(c, '#f7f1e2', x + i * 46 - 13, y + dy - 34, 26, 68);
    else fill(c, '#f7f1e2', x + dx - 34, y + i * 46 - 13, 68, 26);
  }
  disc(c, 0, 1600, 270, '#e9dfc2');
  disc(c, 0, 1600, 240, '#f3ead0');
  for (const [x, y, q] of [[2500, 2900, 230]] as const) {
    disc(c, x, y, q + 16, '#4f8f54');
    disc(c, x, y, q, '#5fb0d0');
    ringOf(c, x - 30, y - 20, q * 0.6, 7, 'rgba(255,255,255,.5)');
  }
}
