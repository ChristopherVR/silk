import { INK, blob, gouache, line, round, star, type Ctx } from '../ink.ts';
import { detail } from '../paint.ts';
import { SHEET_FOOT, SHEET_TOP, SetPiece, box, poly, type Flat } from './set.ts';

const say = (c: Ctx, text: string, x: number, y: number, size: number, fill: string) => {
  c.font = `${size}px Limelight, serif`;
  c.textAlign = 'center';
  c.fillStyle = fill;
  c.fillText(text, x, y);
};

/** Red paper, brass, and a smell of oranges. */
export class FoyerSet extends SetPiece {
  readonly sky = '#6b2433';
  override readonly light = 0xf4dcd4;
  readonly flats: Flat[] = [
    {
      depth: 0.8,
      paint: (c, w) => {
        c.fillStyle = '#8a2f3e';
        c.fillRect(0, SHEET_TOP, w, SHEET_FOOT - SHEET_TOP);
        detail(c, 'curtain', 0, SHEET_TOP, w, SHEET_FOOT - SHEET_TOP);
        for (let x = 0; x < w; x += 92) {
          c.fillStyle = 'rgba(255,214,150,.07)';
          c.fillRect(x, SHEET_TOP, 46, SHEET_FOOT - SHEET_TOP);
          for (let y = SHEET_TOP + 30; y < -190; y += 92) star(c, x + (((y - SHEET_TOP) / 92) % 2 | 0) * 46 + 23, y, 10, 'rgba(255,214,150,.2)', 4, 0);
        }
        // Panelling, and a rail along the top of it.
        for (let x = 0; x < w; x += 170) {
          gouache(c, box(c, x, -176, 171, 250, 0), '#6b3f28', { line: 4, dx: -4, dy: -4 });
          gouache(c, box(c, x + 22, -146, 126, 170, 6), '#7d4c30', { line: 4, dx: -5, dy: -5 });
        }
        gouache(c, box(c, -20, -196, w + 40, 24, 4), '#c89a4a', { line: 5, dx: 0, dy: -6 });
      },
    },
    {
      depth: 1,
      paint: (c, w, r) => {
        // The box office. Nobody is in it.
        gouache(c, box(c, 330, -330, 250, 330, 10), '#a8713d', { line: 7, dx: -9, dy: -9 });
        gouache(c, () => { c.beginPath(); c.moveTo(372, -86); c.lineTo(372, -196); c.arc(455, -196, 83, Math.PI, 0); c.lineTo(538, -86); c.closePath(); }, '#2a1a22', { line: 6, shade: 0 });
        for (let x = 396; x < 530; x += 28) line(c, [[x, -88], [x, -258 + Math.abs(x - 455) * 0.5]], 5, '#d9b252');
        gouache(c, box(c, 350, -92, 210, 22, 5), '#d9b252', { line: 5, dx: -3, dy: -5 });
        gouache(c, box(c, 366, -384, 178, 60, 10), '#f0dfb0', { line: 6, dx: -5, dy: -5 });
        say(c, 'TICKETS', 455, -342, 34, INK);
        blob(c, round(492, -104, 13, 10, r), '#d9b252', { line: 4 });
        // Playbills, up the wall and along it.
        for (const [x, y, a, col] of [[660, -360, -0.03, '#f0dfb0'], [1260, -330, 0.04, '#cfe0d4'], [1420, -350, -0.02, '#f0dfb0'], [1700, -340, 0.03, '#f3d0c0']] as const) {
          c.save();
          c.translate(x, y);
          c.rotate(a);
          gouache(c, box(c, -52, -76, 104, 152, 3), col, { line: 5, dx: -4, dy: -5 });
          say(c, 'TONIGHT', 0, -44, 20, '#8a2f3e');
          star(c, 0, -4, 28, '#c8412f', 8);
          for (const q of [40, 52, 62]) line(c, [[-34, q], [34, q]], 4, 'rgba(29,20,16,.5)');
          c.restore();
        }
        for (const x of [230, 780, 1560, 2020]) {
          line(c, [[x, -400], [x, -446]], 8);
          for (const s of [-1, 1]) {
            line(c, [[x, -404], [x + s * 26, -390], [x + s * 32, -424]], 9);
            line(c, [[x, -404], [x + s * 26, -390], [x + s * 32, -424]], 4, '#d9b252');
            blob(c, round(x + s * 32, -442, 17, 19, r), '#fff0b8', { line: 5, shade: 0.06 });
          }
        }
        // This way to the stage: a proper arch with proper curtains.
        gouache(c, poly(c, [[w - 470, 20], [w - 470, -560], [w - 60, -560], [w - 60, 20]]), '#2a1420', { line: 8, shade: 0 });
        for (const s of [0, 1]) for (let k = 0; k < 4; k++) {
          const x = s ? w - 60 - k * 34 : w - 470 + k * 34;
          gouache(c, () => { c.beginPath(); c.moveTo(x - 20, -560); c.quadraticCurveTo(x + (s ? 26 : -26) + 10, -250, x + (s ? 34 : -34) * (k / 5) - 4, 10); c.lineTo(x + 30, 10); c.quadraticCurveTo(x + 10, -250, x + 26, -560); c.closePath(); }, k % 2 ? '#c23a34' : '#a82c30', { line: 5, dx: -4, dy: 0 });
        }
        gouache(c, box(c, w - 510, -640, 490, 90, 12), '#d9b252', { line: 8, dx: -6, dy: -8 });
        say(c, 'THE PENNY THEATRE', w - 265, -582, 42, INK);
        for (const x of [w - 474, w - 123]) detail(c, 'footlight', x, -93, 86, 96);
      },
    },
  ];
}
