import { gouache, line, star, type Ctx } from '../ink.ts';
import { SHEET_TOP, SetPiece, box, cloth, cloud, cutout, poly, row, strings, sun, type Flat } from './set.ts';

function tower(c: Ctx, x: number, w: number, h: number, fill: string, roof: string): void {
  cutout(c, box(c, x - w / 2, -h, w, h + 90, 2), fill);
  for (let y = -h + 40; y < 0; y += 58) for (let k = 0; k < 3; k++) line(c, [[x - w * 0.36 + k * w * 0.3 + (Math.round(y / 58) % 2) * 14, y], [x - w * 0.24 + k * w * 0.3 + (Math.round(y / 58) % 2) * 14, y]], 5, 'rgba(60,40,70,.3)');
  cutout(c, poly(c, [[x - w * 0.68, -h + 6], [x, -h - w * 1.15], [x + w * 0.68, -h + 6]]), roof);
  gouache(c, () => { c.beginPath(); c.moveTo(x - 17, -h + 118); c.lineTo(x - 17, -h + 76); c.arc(x, -h + 76, 17, Math.PI, 0); c.lineTo(x + 17, -h + 118); c.closePath(); }, '#ffd878', { line: 5, shade: 0 });
  line(c, [[x, -h - w * 1.15], [x, -h - w * 1.15 - 46]], 5);
  gouache(c, poly(c, [[x + 2, -h - w * 1.15 - 46], [x + 46, -h - w * 1.15 - 34], [x + 2, -h - w * 1.15 - 22]]), '#d8432f', { line: 4, shade: 0 });
}

/** Once upon a time, in two coats of distemper. */
export class CastleSet extends SetPiece {
  readonly sky = '#f3b27a';
  readonly flats: Flat[] = [
    {
      depth: 0.3,
      paint: (c, w, r) => {
        cloth(c, w, ['#5f7fae', '#7f97b8', '#b9aebb', '#f0b98c', '#f7d08e'], r);
        sun(c, w * 0.46, -330, 92, '#ffe08a', 'rgba(255,236,170,.24)');
        for (let i = 0; i < 9; i++) star(c, r() * w, SHEET_TOP + 80 + r() * 200, 9, 'rgba(255,246,214,.7)', 4, 0);
      },
    },
    { depth: 0.42, slide: { by: 70, every: 2600 }, paint: (c, w) => { for (let x = 260, i = 0; x < w; x += 560, i++) { strings(c, x, -560 - (i % 2) * 130, 50); cloud(c, x, -540 - (i % 2) * 130, 0.9); } } },
    {
      depth: 0.56,
      paint: (c, w) => {
        row(c, w, -90, 420, 62, '#7f9f86');
        for (const x of [w * 0.3, w * 0.52, w * 0.74]) {
          tower(c, x - 92, 78, 330, '#c9b3b8', '#5b6fa8');
          tower(c, x + 96, 84, 270, '#c9b3b8', '#5b6fa8');
          tower(c, x, 124, 420, '#d8c2c0', '#a8485a');
        }
      },
    },
    {
      depth: 0.78,
      paint: (c, w) => {
        row(c, w, -34, 270, 44, '#5f8a5a');
        // Trees on braces, with the braces showing.
        for (let x = 150, i = 0; x < w; x += 370, i++) {
          line(c, [[x + 40, 30], [x + 4, -170]], 13);
          line(c, [[x + 40, 30], [x + 4, -170]], 7, '#c79a63');
          cutout(c, box(c, x - 13, -110, 26, 150, 3), '#8a5a34');
          for (const [q, y] of [[78, -96], [62, -168], [42, -236]] as const) cutout(c, poly(c, [[x - q, y], [x, y - 110], [x + q, y]]), i % 2 ? '#3f7a52' : '#4f8f5a');
        }
      },
    },
    // Far left and right, the flats that make the wings.
    { depth: 0.92, paint: (c, w) => { for (const x of [-30, w - 190]) { cutout(c, box(c, x, -760, 220, 860, 4), '#b9a3b0'); for (let y = -700; y < 0; y += 84) for (let k = 0; k < 2; k++) gouache(c, box(c, x + 22 + k * 96 + (Math.round(y / 84) % 2) * 20, y, 74, 38, 5), '#c9b6be', { line: 3, dx: -4, dy: -4 }); } } },
  ];
}
