import type { ShotKind } from '../../sim/types.ts';
import { box, poly } from './bodies.ts';
import { INK, blob, blobPath, gouache, line, round, star, type Ctx, type Pt } from './ink.ts';

type Draw = (c: Ctx, i: number, r: () => number) => void;
const TAU = Math.PI * 2;

/** One striped sock, standing on its own foot. `s` is the way its toe points. */
function sock(c: Ctx, i: number, r: () => number, s: number, eyes: [string, string]): void {
  const sway = Math.sin((i / 8) * TAU) * 3;
  c.save();
  c.scale(s, 1);
  gouache(c, () => blobPath(c, [[-24, -40], [22, -40], [26, -26], [54, -24], [62, -8], [48, 2], [-16, 2], [-28, -12]]), '#f4e7c5', { line: 6, dx: -5, dy: -5 });
  gouache(c, () => blobPath(c, [[40, -26], [56, -23], [62, -8], [48, 2], [38, 1]]), '#d8432f', { line: 5 });
  ['#2f7f7a', '#f4e7c5', '#d8432f', '#f4e7c5'].forEach((fill, k) => gouache(c, () => blobPath(c, [[-25 + sway * k * 0.3, -36 - k * 17], [23 + sway * k * 0.3, -36 - k * 17], [23 + sway * k * 0.35, -57 - k * 17], [-25 + sway * k * 0.35, -57 - k * 17]]), fill, { line: 4.5, dx: -4, dy: -3 }));
  gouache(c, () => blobPath(c, [[-31 + sway, -100], [29 + sway, -100], [31 + sway, -124], [-33 + sway, -124]]), '#d8432f', { line: 6, dx: -4, dy: -4 });
  for (const [k, x] of [-7, 13].entries()) {
    if (i === 5) line(c, [[x - 7 + sway, -76], [x + 7 + sway, -76]], 4);
    else {
      blob(c, round(x + sway, -78, 10, 10, r), eyes[k]!, { line: 4, dx: -2, dy: -2 });
      for (const [q, w] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) blob(c, round(x + sway + q, -78 + w, 1.4, 1.4, r), INK, { line: 0.5, shade: 0 });
    }
  }
  line(c, [[-6 + sway, -62], [4 + sway, -56], [15 + sway, -62]], 4);
  c.restore();
}

/** Things worth a second look, and who turns up if you give them one. */
export const CURIO_ART: Record<string, Draw> = {
  rightsock: (c, i, r) => sock(c, i, r, -1, ['#f2c230', '#2f7f7a']),
  pair: (c, i, r) => {
    c.save();
    c.translate(-36, 0);
    sock(c, i, r, 1, ['#2f7f7a', '#f2c230']);
    c.restore();
    c.save();
    c.translate(40, -4);
    sock(c, (i + 4) % 8, r, -1, ['#f2c230', '#2f7f7a']);
    c.restore();
    blob(c, [[2, -146], [14, -158], [24, -148], [2, -126], [-20, -148], [-10, -158]], '#d8432f', { line: 4.5, dx: -2, dy: -3 });
  },
  poster: (c) => {
    for (const x of [-46, 46]) line(c, [[x, 0], [x, -150]], 12), line(c, [[x, 0], [x, -150]], 6, '#a8713d');
    gouache(c, box(c, -58, -172, 116, 140, 5), '#f0dfb0', { line: 6, dx: -5, dy: -6 });
    c.font = '23px Limelight, serif';
    c.textAlign = 'center';
    c.fillStyle = '#8a2f3e';
    c.fillText('TONIGHT', 0, -142);
    c.beginPath();
    for (let k = 0; k < 16; k++) c.lineTo(Math.cos((k / 16) * TAU) * (k % 2 ? 14 : 28), -104 + Math.sin((k / 16) * TAU) * (k % 2 ? 14 : 28));
    c.closePath();
    c.fillStyle = '#c8412f';
    c.fill();
    for (const y of [-66, -58]) line(c, [[-36, y], [36, y]], 3.5, 'rgba(29,20,16,.5)');
    // Somebody small, in crayon.
    line(c, [[-34, -46], [-16, -42], [-2, -48], [14, -42], [34, -46]], 4.5, '#3f7fc4');
  },
  telescope: (c, _i, r) => {
    for (const x of [-34, 0, 34]) {
      line(c, [[0, -70], [x, -2]], 12);
      line(c, [[0, -70], [x, -2]], 5.5, '#a8713d');
    }
    c.save();
    c.translate(0, -78);
    c.rotate(-0.62);
    gouache(c, box(c, -56, -11, 44, 22, 5), '#d9b252', { line: 5.5, dx: -3, dy: -4 });
    gouache(c, box(c, -16, -15, 46, 30, 5), '#8f2f3c', { line: 5.5, dx: -3, dy: -5 });
    gouache(c, box(c, 26, -20, 44, 40, 6), '#d9b252', { line: 6, dx: -4, dy: -6 });
    gouache(c, () => { c.beginPath(); c.ellipse(70, 0, 7, 19, 0, 0, TAU); c.closePath(); }, '#bfe6f5', { line: 5 });
    c.restore();
    blob(c, round(0, -72, 9, 9, r), '#d9b252', { line: 4.5 });
  },
  mat: (c, _i, r) => {
    // Lying down, but with one corner up. There is a reason for the corner.
    gouache(c, poly(c, [[-74, -8], [-52, -52], [78, -52], [66, -8]]), '#a8713d', { line: 6, dx: -5, dy: -4 });
    for (let k = 0; k < 14; k++) for (const [y, w] of [[-6, 7], [-53, -7]] as const) line(c, [[-70 + k * 10.3 + (y < -20 ? 20 : 0), y], [-70 + k * 10.3 + (y < -20 ? 20 : 0), y + w]], 3.5);
    c.font = '22px Ranchers, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.save();
    c.transform(1, 0, -0.3, 1, 0, 0);
    c.fillText('WELCOME', -6, -21);
    c.restore();
    gouache(c, poly(c, [[66, -8], [40, -8], [58, -34], [73, -34]]), '#d9a560', { line: 5 });
    star(c, 54, -2, 6, '#f2c230', 4);
    void r;
  },
  sampler: (c, _i, r) => {
    // A child's first stitching, in a frame, leaning on nothing much.
    for (const s of [-1, 1]) line(c, [[s * 34, -30], [s * 46, -2]], 10);
    gouache(c, box(c, -56, -128, 112, 108, 5), '#8a5a34', { line: 6, dx: -5, dy: -6 });
    gouache(c, box(c, -44, -116, 88, 84, 3), '#fbf3dc', { line: 4 });
    const cross = (x: number, y: number, color: string) => {
      line(c, [[x - 3, y - 3], [x + 3, y + 3]], 2.6, color);
      line(c, [[x + 3, y - 3], [x - 3, y + 3]], 2.6, color);
    };
    for (let k = 0; k < 9; k++) for (const y of [-108, -40]) cross(-36 + k * 9, y, k % 2 ? '#c8412f' : '#2f7f7a');
    // A house, a big person, and rather a lot of small ones.
    for (const [x, y] of [[-24, -92], [-32, -84], [-16, -84], [-32, -74], [-16, -74], [-32, -64], [-24, -64], [-16, -64]] as Pt[]) cross(x, y, '#c8412f');
    for (const [x, y] of [[6, -94], [6, -84], [-1, -78], [13, -78], [6, -74], [1, -64], [11, -64]] as Pt[]) cross(x, y, '#7d6bb0');
    for (const x of [22, 30, 38]) for (const y of [-72, -64]) cross(x, y, '#d9a13a');
    cross(-30, -52, '#5f9e5a');
    cross(34, -52, '#5f9e5a');
    void r;
  },
};

export const STRAY_SHOTS: Record<Extract<ShotKind, 'egg' | 'drop'>, (c: Ctx, pink: boolean, i: number, r: () => number) => void> = {
  egg: (c, pink, i, r) => {
    c.rotate(i * 0.7);
    gouache(c, () => blobPath(c, [[-24, 0], [-14, -17], [8, -15], [25, 0], [8, 15], [-14, 17]]), pink ? '#ff7fb0' : '#fbf3dc', { line: 5, dx: -4, dy: -5 });
    for (const [x, y] of [[-8, 4], [5, -5], [-12, -6]] as const) blob(c, round(x, y, 2.4, 2, r), pink ? '#fff' : '#b98a5a', { line: 0, shade: 0 });
  },
  drop: (c, pink, i, r) => {
    gouache(c, () => blobPath(c, [[-34 - (i % 2) * 5, 0], [-6, -12], [12, -13], [21, 0], [12, 13], [-6, 12]]), pink ? '#ff7fb0' : '#6fb8d8', { line: 5, dx: -3, dy: -4 });
    blob(c, round(8, -5, 4, 3, r), '#fff', { line: 0, shade: 0 });
  },
};
