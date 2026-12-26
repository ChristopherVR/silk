import { gouache, line, star } from '../ink.ts';
import { SHEET_TOP, SetPiece, box, cloth, cloud, cutout, poly, strings, type Flat } from './set.ts';

/** Up above the weather, where they keep the weather. */
export class SkySet extends SetPiece {
  readonly sky = '#3a2f5c';
  override readonly light = 0xe2dcf2;
  override readonly glow = 0xffe6b0;
  readonly flats: Flat[] = [
    {
      depth: 0.26,
      paint: (c, w, r) => {
        cloth(c, w, ['#2b2450', '#453a72', '#6a5490', '#a8749a', '#f0a890'], r);
        for (let i = 0; i < 60; i++) star(c, r() * w, SHEET_TOP + 40 + r() * 460, 5 + r() * 9, `rgba(255,240,200,${0.4 + r() * 0.5})`, i % 3 ? 4 : 5, 0);
      },
    },
    {
      // Stars that come down on strings, as ordered.
      depth: 0.4, slide: { by: 10, every: 700, dip: 16 },
      paint: (c, w, r) => {
        for (let x = 120; x < w; x += 250) {
          const y = -700 + r() * 260;
          line(c, [[x, y], [x, SHEET_TOP]], 4, 'rgba(29,20,16,.5)');
          star(c, x + 6, y + 6, 34, '#a87d4c');
          star(c, x, y, 34, '#ffd878');
          star(c, x - 4, y - 4, 15, '#fff0c4');
        }
      },
    },
    { depth: 0.52, slide: { by: 110, every: 2400 }, paint: (c, w) => { for (let x = 180, i = 0; x < w; x += 480, i++) { strings(c, x, -400 - (i % 3) * 80, 60); cloud(c, x, -380 - (i % 3) * 80, 1.15, '#8f86b4'); } } },
    { depth: 0.68, slide: { by: -90, every: 2000 }, paint: (c, w) => { for (let x = 60, i = 0; x < w + 200; x += 330, i++) cloud(c, x, -70 - (i % 2) * 50, 1.6, i % 2 ? '#b3a3c8' : '#c4b2d0'); } },
    {
      // The machine that does the lightning. It has a handle.
      depth: 0.8,
      paint: (c, w) => {
        for (const x of [w * 0.25, w * 0.7]) {
          cutout(c, box(c, x - 80, -190, 160, 250, 8), '#7a5a8a');
          for (const s of [-1, 1]) {
            gouache(c, () => { c.beginPath(); c.arc(x + s * 38, -136, 28, 0, Math.PI * 2); }, '#d9b252', { line: 6, dx: -5, dy: -5 });
            for (let k = 0; k < 6; k++) line(c, [[x + s * 38, -136], [x + s * 38 + Math.cos(k) * 22, -136 + Math.sin(k) * 22]], 4);
          }
          cutout(c, poly(c, [[x - 10, -300], [x + 40, -300], [x + 14, -246], [x + 44, -246], [x - 24, -176], [x - 4, -226], [x - 34, -226]]), '#ffd878', 0.08);
        }
        for (let x = 0, i = 0; x < w + 200; x += 300, i++) cloud(c, x, 34, 1.5, i % 2 ? '#d8c8dc' : '#e6d8e2');
      },
    },
    { depth: 0.94, paint: (c, w) => { for (const x of [20, w - 30]) for (let y = 40; y > SHEET_TOP; y -= 170) cloud(c, x, y, 1.5, '#e6d8e2'); } },
  ];
}
