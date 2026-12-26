import { TAU } from '../../../sim/math.ts';
import { blob, blobPath, gouache, line, round, type Ctx } from '../ink.ts';
import { SetPiece, box, cloth, cloud, cutout, poly, row, strings, type Flat } from './set.ts';

function galleon(c: Ctx, x: number, k: number): void {
  c.save();
  c.translate(x, -96);
  c.scale(k, k);
  line(c, [[0, -30], [0, -260]], 12);
  line(c, [[92, -30], [92, -200]], 11);
  cutout(c, poly(c, [[-70, -236], [70, -236], [58, -84], [-58, -84]]), '#fff0d0', 0.08);
  cutout(c, poly(c, [[52, -186], [136, -186], [128, -80], [58, -80]]), '#fff0d0', 0.08);
  for (const x0 of [-46, -6, 34]) line(c, [[x0, -232], [x0 - 2, -88]], 13, 'rgba(200,65,47,.75)');
  cutout(c, () => blobPath(c, [[-130, -62], [-96, -30], [120, -30], [172, -84], [140, 30], [-90, 30]]), '#a8613d');
  for (const x0 of [-56, 0, 56]) gouache(c, box(c, x0 - 11, -10, 22, 18, 4), '#2a1a22', { line: 4, shade: 0 });
  c.restore();
}

/** The high seas, on rollers. */
export class SeaSet extends SetPiece {
  readonly sky = '#2f6f8a';
  override readonly light = 0xe4ecf2;
  readonly flats: Flat[] = [
    {
      depth: 0.28,
      paint: (c, w, r) => {
        cloth(c, w, ['#234a72', '#2f6488', '#4f8a9c', '#8fb8ac', '#f0d8a0'], r);
        // A moon with a face, since the moon was free that night.
        gouache(c, () => { c.beginPath(); c.arc(w * 0.44, -520, 84, 0, TAU); }, '#fff0c4', { line: 6, shade: 0.12, dx: -9, dy: -9 });
        for (const s of [-1, 1]) line(c, [[w * 0.44 + s * 28 - 11, -534], [w * 0.44 + s * 28, -526], [w * 0.44 + s * 28 + 11, -534]], 5);
        line(c, [[w * 0.44 - 26, -494], [w * 0.44, -476], [w * 0.44 + 26, -494]], 5);
      },
    },
    { depth: 0.4, slide: { by: 90, every: 3000 }, paint: (c, w) => { for (let x = 200, i = 0; x < w; x += 640, i++) { strings(c, x, -600 - (i % 2) * 90, 46); cloud(c, x, -580 - (i % 2) * 90, 0.8, '#cfdce4'); } } },
    { depth: 0.5, slide: { by: 160, every: 1900, dip: 8 }, paint: (c, w) => { for (const [x, k] of [[w * 0.3, 0.8], [w * 0.62, 1.05]] as const) galleon(c, x, k); } },
    { depth: 0.6, slide: { by: 40, every: 420 }, paint: (c, w) => row(c, w, -104, 150, 46, '#3f7f9c', true) },
    {
      depth: 0.72, slide: { by: -46, every: 360 },
      paint: (c, w) => row(c, w, -52, 176, 54, '#2f6f92', true),
    },
    {
      depth: 0.86, slide: { by: 40, every: 300 },
      paint: (c, w, r) => {
        row(c, w, 6, 200, 50, '#255a80', true);
        for (let x = 90; x < w; x += 200) blob(c, round(x + 40, -18, 26, 11, r), 'rgba(255,255,255,.4)', { line: 0, shade: 0 });
      },
    },
    // Lighthouses in the wings, holding up the ends of the ocean.
    {
      depth: 0.94,
      paint: (c, w) => {
        for (const x of [70, w - 90]) {
          cutout(c, poly(c, [[x - 62, 90], [x - 40, -470], [x + 40, -470], [x + 62, 90]]), '#f4ecd8');
          for (const y of [-380, -220, -60]) gouache(c, poly(c, [[x - 47 - (y + 470) * 0.04, y], [x + 47 + (y + 470) * 0.04, y], [x + 50 + (y + 540) * 0.04, y + 78], [x - 50 - (y + 540) * 0.04, y + 78]]), '#c8412f', { line: 4, dx: -6, dy: -4 });
          cutout(c, box(c, x - 34, -548, 68, 80, 6), '#ffe08a', 0.05);
          cutout(c, poly(c, [[x - 48, -546], [x, -606], [x + 48, -546]]), '#2b3b66');
        }
      },
    },
  ];
}
