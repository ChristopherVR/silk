import type { Away } from './places.ts';
import { detail } from '../paint.ts';
import { oval, sheen } from '../brass.ts';
import { box, crossStitch, dot, face, poly, steam, type Rig } from '../bodies.ts';
import { INK, blob, blobPath, gouache, grin, hose, line, pen, pieEye, round, star, wash, type Ctx, type Pt } from '../ink.ts';

const tube = (c: Ctx, pts: Pt[], w: number, fill: string) => {
  for (const [q, color] of [[w + 9, INK], [w, fill]] as const) line(c, pts, q, color);
};
/** A row of the same thing along an arc. */
const fringe = (n: number, x: number, y: number, rx: number, ry: number, from: number, to: number, at: (x: number, y: number, a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) {
    const a = from + (i / (n - 1)) * (to - from);
    at(x + Math.cos(a) * rx, y + Math.sin(a) * ry, a, i);
  }
};

export const CAST: Record<Away, Rig> = {
  // ---------------------------------------------------------------- a walrus who went down with his ship, slowly
  tusk: {
    size: 1.12, shoes: '#22304a', limb: '#2f4769', shoulder: 112,
    behind: (c, _p, cy, r) => {
      blob(c, [[-70, cy + 80], [-150, -26], [-196, -40], [-184, -8], [-206, 14], [-150, 8], [-40, cy + 96]], '#8a6a5c', { line: 7, dx: -6, dy: -8 });
      void r;
    },
    body: (c, p, r) => {
      const cold = p.phase > 1;
      gouache(c, () => blobPath(c, [[-122, 40], [-116, -30], [-70, -92], [0, -108], [70, -92], [116, -30], [122, 40], [84, 98], [0, 108], [-84, 98]]), wash(c, 0, 0, 123, '#e7c09a', '#b18469', '#673e3b'), { line: 8, shade: 0.24, dx: -15, dy: -14 });
      // Dress coat, straining.
      gouache(c, () => blobPath(c, [[-122, 28], [-60, 34], [-16, 46], [0, 108], [-84, 98]]), wash(c, 0, 20, 125, '#57818c', '#274566', '#191c32'), { line: 6, dx: -6, dy: -6 });
      gouache(c, () => blobPath(c, [[122, 28], [72, 34], [34, 46], [14, 108], [84, 98]]), wash(c, 0, 20, 125, '#57818c', '#274566', '#191c32'), { line: 6, dx: -6, dy: -6 });
      for (const s of [-1, 1]) {
        line(c, [[s * 104, 33], [s * 64, 60], [s * 14 + 6, 44]], 3, '#edbb64');
        line(c, [[s * 77, 85], [s * 68, 89], [s * 51, 94]], 2, '#ffce62');
      }
      for (const [x, y] of [[-42, 66], [-34, 88], [56, 66], [46, 88]] as const) oval(c, x, y, 7, 7, sheen(c, x - 7, y - 7, 12, 10), 2.5);
      for (const s of [-1, 1]) {
        gouache(c, box(c, s * 104 - 27, 8, 54, 19, 9), '#d9b252', { line: 6 });
        for (let i = -2; i < 3; i++) line(c, [[s * 104 + i * 10, 27], [s * 104 + i * 10, 40]], 5, '#b98a2e');
      }
      star(c, -66, 58, 13, '#c8412f');
      // Tusks behind the moustache, moustache behind nothing.
      for (const s of [-1, 1]) gouache(c, () => blobPath(c, [[14 + s * 20, 10], [14 + s * 38, 12], [14 + s * 38, 62], [14 + s * 26, 92], [14 + s * 20, 58]]), '#fbf3dc', { line: 6, dx: -4, dy: -3 });
      if (p.mouth === 'roar' || p.mouth === 'teeth') grin(c, 14, 28, 25, 22, 0);
      gouache(c, () => blobPath(c, [[14, -6], [46, -18], [84, 0], [92, 34], [62, 28], [36, 26], [14, 14], [-8, 26], [-34, 28], [-64, 34], [-56, 0], [-18, -18]]), wash(c, 14, 4, 80, '#fffae3', '#e6c48d', '#986f48'), { line: 6, shade: 0.12, dx: -6, dy: -7 });
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
        const x = 14 + s * (12 + k * 7);
        line(c, [[x, -5 + k], [x + s * 7, 0], [x + s * (3 + k * 0.8), 15 + k * 1.2]], 2.2, k % 2 ? '#fff3cb' : '#93705b');
      }
      blob(c, round(14, -14, 17, 12, r), '#5a3a34', { line: 5, dx: -3, dy: -4 });
      pieEye(c, -14, -40, 16, 22, p.eye, p.look, -0.32);
      pieEye(c, 42, -40, 16, 22, p.eye, p.look, 0.32);
      // Bicorne, with a rime of frost.
      if (!detail(c, 'bicorne', -123, -180, 246, 121)) {
        gouache(c, () => blobPath(c, [[-106, -72], [-72, -118], [0, -166], [78, -118], [112, -72], [50, -92], [-44, -92]]), '#22304a', { line: 7, dx: -7, dy: -7 });
        line(c, [[-92, -78], [2, -106], [98, -78]], 7, '#d9b252');
        blob(c, round(2, -128, 15, 15, r), '#c8412f', { line: 5 });
      }
      if (cold) {
        for (const [x, h] of [[-84, 34], [-60, 22], [64, 26], [90, 38]] as const) gouache(c, poly(c, [[x - 9, -80], [x + 9, -80], [x, -80 + h]]), '#d3eefa', { line: 4, shade: 0 });
        steam(c, 40, 20, p.t, 3, r);
      }
    },
    held: (c, tint) => {
      const blade = sheen(c, 0, -19, 0, 35, ['#464860', '#adbbbc', '#fffcea', '#7f8798', '#353049', '#ffecad']);
      gouache(c, () => blobPath(c, [[0, -9], [90, -22], [176, -18], [188, -2], [150, 12], [90, 8], [0, 9]]), tint ?? blade, { line: 6, dx: 0, dy: -5 });
      line(c, [[24, -3], [82, -9], [156, -8]], 2.5, '#fffad4');
      for (const x of [10, 16]) line(c, [[x, -9], [x, 7]], 5, '#e4ad47');
      c.beginPath();
      c.ellipse(-8, 0, 17, 29, 0, 0, Math.PI * 2);
      c.lineWidth = 13;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 6;
      c.strokeStyle = '#d9b252';
      c.stroke();
    },
  },

  // ---------------------------------------------------------------- a scorpion strung together from dried chillies
  cayenne: {
    size: 1, limb: '#c8321f', shoulder: 92, upright: true,
    behind: (c, p, cy, r) => {
      // The tail comes over the top, pepper by pepper.
      const curl = Math.sin(p.t * Math.PI * 2) * 10 + (p.busy ? -16 : 0);
      const pts: Pt[] = [[-56, cy + 40], [-98, cy + 20], [-126, cy - 16], [-139, cy - 58], [-132, cy - 100 + curl * 0.6], [-106, cy - 136 + curl], [-68, cy - 160 + curl], [-28, cy - 170 + curl], [6, cy - 172 + curl]];
      pts.forEach(([x, y], i) => blob(c, round(x, y, 34 - i * 1.6, 30 - i * 1.4, r), i % 2 ? '#e8502c' : '#c8321f', { line: 6, dx: -6, dy: -6 }));
      gouache(c, () => blobPath(c, [[8, cy - 194 + curl], [44, cy - 186 + curl], [78, cy - 140 + curl], [40, cy - 156 + curl], [10, cy - 152 + curl]]), p.phase > 1 ? '#ffb23c' : '#5a1610', { line: 6, dx: -4, dy: -5 });
      if (p.phase > 1) for (const [x, y, q] of [[80, -134, 15], [92, -158, 10]] as const) star(c, x, cy + y + curl, q, '#ffd36a', 6, p.t * 5);
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
        const step = Math.sin(p.t * Math.PI * 2 + k * 2 + s) * 8;
        hose(c, [s * 44, cy + 56], [s * (72 + k * 34) + step, -2], s * -26, 10, '#8f2016');
      }
    },
    body: (c, p, r) => {
      const hot = p.phase > 1;
      // Skirts of peppers, and a high collar.
      fringe(9, 0, 34, 84, 46, Math.PI * 0.02, Math.PI * 0.98, (x, y, a, i) => {
        c.save();
        c.translate(x, y);
        c.rotate(a - Math.PI / 2 + 0.15);
        gouache(c, () => blobPath(c, [[-15, -16], [15, -16], [13, 18], [2, 48], [-12, 18]]), i % 2 ? '#d8432f' : '#a8261a', { line: 5, dx: -4, dy: -4 });
        c.restore();
      });
      gouache(c, () => blobPath(c, [[-82, 40], [-70, -18], [0, -36], [70, -18], [82, 40], [0, 62]]), wash(c, 0, 15, 84, '#f79445', hot ? '#ef6a2c' : '#c8321f', '#6e071c'), { line: 7, shade: 0.24, dx: -11, dy: -10 });
      gouache(c, () => blobPath(c, [[-94, -92], [-46, -24], [0, -8], [46, -24], [94, -92], [70, -14], [0, 16], [-70, -14]]), '#5f8f3a', { line: 6, dx: -5, dy: -6 });
      if (!detail(c, 'capsicum', -75, -155, 158, 171)) {
        gouache(c, () => blobPath(c, round(4, -56, 66, 56, pen(6), 0.015, 16)), hot ? '#ff8a3c' : '#e8502c', { line: 7, shade: 0.2, dx: -11, dy: -11 });
        dot(c, -28, -88, 18, 8, 'rgba(255,240,215,.5)');
        // Stalk for a hairpin.
        gouache(c, poly(c, [[-34, -100], [-16, -120], [0, -106], [18, -124], [28, -104], [46, -104], [30, -92], [-22, -92]]), '#5f8f3a', { line: 5 });
        hose(c, [4, -110], [-16, -144], 9, 9, '#5f8f3a');
      }
      face(c, p, 12, -62, 0.8, { teeth: 7, mouthY: 44 });
      if (p.eye !== 'cross') for (const [x, s] of [[-14, -1], [38, 1]] as const) for (const k of [0, 1]) line(c, [[x + s * (12 + k * 5), -78 + k * 6], [x + s * (24 + k * 7), -90 + k * 7]], 4);
      blob(c, round(46, -20, 4, 4, r), INK, { line: 1, shade: 0 });
      for (const x of [-22, 4, 30]) blob(c, round(x, 2 + Math.abs(x - 4) * -0.16, 8, 8, r), '#f0b23c', { line: 4, dx: -2, dy: -2 });
      if (hot) steam(c, -46, -100, p.t, 3, r);
    },
    held: (c, tint) => {
      // Tongs, naturally.
      for (const s of [-1, 1]) {
        gouache(c, () => blobPath(c, [[-30, s * 3], [20, s * 24], [96, s * 34], [150, s * 14], [158, s * 3], [138, s * 6], [92, s * 17], [30, s * 9]]), tint ?? '#e8502c', { line: 6, dx: -3, dy: -5 });
      }
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) line(c, [[96 + i * 13, s * (17 - i * 3)], [100 + i * 13, s * (9 - i * 2.4)]], 4, '#fff3cf');
    },
  },

  // ---------------------------------------------------------------- an octopus with tenure
  octavo: {
    size: 1.08, limb: '#8a4f9c', shoulder: 100,
    behind: (c, p, cy, r) => {
      for (const [k, x] of [-150, -98, -44, 44, 98, 150].entries()) {
        const w = Math.sin(p.t * Math.PI * 2 + k * 1.3) * 14;
        tube(c, [[x * 0.34, cy + 60], [x * 1.04 + w, cy + 74], [x + w * 0.5, -8]], 25 - Math.abs(x) * 0.04, k % 2 ? '#8a4f9c' : '#a063b0');
        const tip = Math.sign(x);
        tube(c, [[x + w * 0.5, -8], [x + tip * 26, 2], [x + tip * 30, -20]], 13, k % 2 ? '#8a4f9c' : '#a063b0');
        for (const q of [0.35, 0.6, 0.82]) blob(c, round(x * (0.5 + q * 0.55) + w * q, cy + 70 + (-cy - 84) * q * q, 5, 4.4, r), '#f0c9d8', { line: 2.5, shade: 0 });
      }
    },
    body: (c, p, r) => {
      const cross = p.phase > 1;
      gouache(c, () => blobPath(c, [[-78, 40], [-60, 76], [0, 90], [60, 76], [78, 40], [0, 26]]), wash(c, 0, 33, 90, '#fac1cd', '#b562b6', '#4e2261'), { line: 7, dx: -8, dy: -7 });
      // Copper breastplate and the helmet's bolts.
      gouache(c, () => blobPath(c, [[-88, 30], [-62, 4], [62, 4], [88, 30], [60, 58], [0, 66], [-60, 58]]), '#b97a3d', { line: 7, shade: 0.24, dx: -9, dy: -8 });
      for (const x of [-60, -30, 0, 30, 60]) blob(c, round(x, 42 - Math.abs(x) * 0.12, 6, 6, r), '#e8c06a', { line: 3.5 });
      if (!detail(c, 'diver', -111, -148, 241, 202)) {
        gouache(c, () => blobPath(c, round(0, -46, 94, 82, pen(7), 0.01, 18)), '#d9a13a', { line: 8, shade: 0.24, dx: -13, dy: -13 });
        for (const s of [-1, 1]) {
          blob(c, round(s * 92, -44, 17, 25, r), '#b97a3d', { line: 6 });
          for (const y of [-54, -44, -34]) line(c, [[s * 92 - 8, y], [s * 92 + 8, y]], 3.5);
        }
        gouache(c, box(c, -17, -146, 34, 26, 6), '#b97a3d', { line: 6 });
        hose(c, [-8, -144], [-88, -150], 26, 13, '#5f6b52');
      }
      // Behind the glass.
      blob(c, round(12, -46, 68, 60, r, 0.006, 18), '#7a5420', { line: 6, shade: 0 });
      c.save();
      blobPath(c, round(12, -46, 59, 51, pen(4), 0.006, 18));
      c.fillStyle = cross ? '#d8607c' : '#b57ac4';
      c.fill();
      c.clip();
      face(c, p, 14, -58, 0.74, { teeth: 0, mouthY: 48 });
      c.fillStyle = 'rgba(150,225,235,.24)';
      c.fillRect(-60, -110, 150, 130);
      c.fillStyle = 'rgba(80,170,190,.45)';
      const level = cross ? -30 : -14;
      c.fillRect(-60, level + Math.sin(p.t * Math.PI * 2) * 4, 150, 80);
      c.restore();
      line(c, [[-28, -70], [-12, -90], [12, -94]], 7, 'rgba(255,255,255,.75)');
      blobPath(c, round(12, -46, 59, 51, pen(4), 0.006, 18));
      c.lineWidth = 5;
      c.strokeStyle = INK;
      c.stroke();
      // Mortarboard, held on by habit.
      gouache(c, poly(c, [[-66, -152], [4, -178], [74, -152], [4, -128]]), '#26232e', { line: 6, dx: -4, dy: -5 });
      line(c, [[4, -154], [54, -146], [58, -112]], 4.5, '#f2c230');
      blob(c, round(58, -106, 7, 10, r), '#f2c230', { line: 3.5 });
      if (cross) {
        line(c, [[36, -86], [48, -62], [40, -44], [58, -26]], 3.5, '#fff');
        for (let i = 0; i < 3; i++) blob(c, round(70 + i * 9, -92 - ((p.t + i / 3) % 1) * 70, 9 - i * 2, 9 - i * 2, r), 'rgba(200,240,245,.8)', { line: 3.5, shade: 0 });
      }
    },
    held: (c, tint) => {
      line(c, [[-46, 0], [168, 0]], 15);
      line(c, [[-46, 0], [168, 0]], 7, tint ?? '#d9a560');
      blob(c, round(172, 0, 12, 12, pen(5)), tint ?? '#c8412f', { line: 5 });
      for (let i = 0; i < 7; i++) line(c, [[-10 + i * 24, -4], [-10 + i * 24, i % 2 ? 1 : 4]], 3);
    },
  },

  // ---------------------------------------------------------------- the diva of the conservatory
  flora: {
    size: 1.12, limb: '#4d8240', shoulder: 86,
    behind: (c, p, cy, r) => {
      const sway = Math.sin(p.t * Math.PI * 2) * 6;
      gouache(c, () => blobPath(c, [[-92, -62], [92, -62], [74, -4], [40, 6], [-40, 6], [-74, -4]]), '#c4683c', { line: 8, dx: -10, dy: -7 });
      gouache(c, box(c, -104, -82, 208, 30, 9), '#d98054', { line: 7, dx: -6, dy: -5 });
      line(c, [[-60, -34], [-30, -20], [0, -34], [30, -20], [60, -34]], 6, '#f4e7c5');
      tube(c, [[0, -76], [sway * 2, (cy - 76) / 2], [0, cy + 40]], 28, '#5f9447');
      for (const s of [-1, 1]) {
        blob(c, [[s * 8, -84], [s * 80, -128 + sway], [s * 164, -98 + sway], [s * 92, -72]], '#4d8240', { line: 7, dx: -7, dy: -7 });
        line(c, [[s * 22, -86], [s * 90, -104 + sway], [s * 142, -98 + sway]], 4, '#2f5a30');
      }
      void r;
    },
    body: (c, p, r) => {
      const wild = p.phase > 1;
      // A ruff of petals.
      for (const [n, q, size, color] of [[11, 96, 40, wild ? '#8a1f4a' : '#a82f56'], [9, 78, 36, wild ? '#d8306a' : '#e0567f']] as const) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + (n === 9 ? 0.3 : 0) + Math.sin(p.t * Math.PI * 2) * 0.03;
          c.save();
          c.translate(Math.cos(a) * q * 0.72, Math.sin(a) * q * 0.66 - 8);
          c.rotate(a);
          if (n === 9 && !wild) c.globalAlpha *= 0.9;
          if (!detail(c, 'peony', -size * 0.6, -size * 0.83, size * 1.9, size * 1.7)) {
            gouache(c, () => blobPath(c, [[-size * 0.5, 0], [size * 0.1, -size * 0.72], [size, -size * 0.3], [size * 1.12, 0], [size, size * 0.3], [size * 0.1, size * 0.72]]), color, { line: 6, dx: -4, dy: -5 });
          }
          c.restore();
        }
      }
      // Two great lobes, hinged at the back, and she sings with all of it.
      const gape = p.mouth === 'roar' ? 0.5 : p.mouth === 'teeth' ? 0.26 : p.mouth === 'puff' ? 0.16 : 0.08;
      c.save();
      c.translate(-52, 0);
      blob(c, [[0, -30], [120, -58 * (gape * 2)], [136, 0], [120, 66 * (gape * 2)], [0, 30]], '#5a0f24', { line: 5, shade: 0 });
      if (gape > 0.2) blob(c, round(86, 24 * gape + 8, 34, 14 + gape * 16, r), '#e0566b', { line: 4 });
      for (const s of [1, -1]) {
        c.save();
        c.rotate(s * gape);
        const teeth = Array.from({ length: 13 }, (_, i): Pt => [18 + i * 10.4, i % 2 ? s * -13 : s * 7]);
        gouache(c, poly(c, [[14, s * 9], ...teeth, [148, s * 9]]), '#fffaf0', { line: 4, shade: 0 });
        gouache(c, () => blobPath(c, [[-26, s * 3], [60, s * 3], [142, s * 5], [156, s * 20], [118, s * 62], [40, s * 74], [-20, s * 46]]), wash(c, 65, 0, 94, '#c4e771', wild ? '#739428' : '#7fbb57', '#1f5533'), { line: 7, shade: 0.2, dx: -8, dy: -9 });
        for (const [x, y, q] of [[30, 42, 7], [64, 54, 9], [96, 40, 6]] as const) dot(c, x, s * y, q, q * 0.8, '#5f9447');
        c.restore();
      }
      c.restore();
      const lift = -52 - gape * 44;
      pieEye(c, -14, lift, 17, 24, p.eye, p.look, -0.32);
      pieEye(c, 34, lift - 2, 17, 24, p.eye, p.look, 0.32);
      if (p.eye !== 'cross') for (const x of [-14, 34]) for (const k of [-1, 0, 1]) line(c, [[x + k * 10, lift - 22], [x + k * 17, lift - 36]], 4.5);
      star(c, 74, lift + 20, 6, INK, 4);
      // Tiara of dew.
      for (const [x, y, q] of [[-24, -40, 8], [10, -48, 12], [44, -42, 8]] as const) blob(c, round(x, lift + y, q, q * 1.2, r), '#bfe6f5', { line: 4, dx: -2, dy: -3 });
    },
    held: (c, tint) => {
      // A thorned vine for a whip.
      const pts: Pt[] = [[-30, 0], [70, -34], [176, 6]];
      tube(c, pts, 12, tint ?? '#5f9447');
      for (const [x, y, s] of [[20, -17, -1], [58, -17, 1], [98, -16, -1], [136, -5, 1]] as const) gouache(c, poly(c, [[x - 7, y], [x + 7, y], [x + 4, y + s * 19]]), tint ?? '#cf4a72', { line: 4, shade: 0 });
      blob(c, round(180, 6, 13, 11, pen(4)), tint ?? '#e0567f', { line: 5 });
    },
  },

  // ---------------------------------------------------------------- cut out with the good scissors
  lune: {
    size: 1.06, shoes: '#2b2f66', limb: '#4a4f9c', hover: 26, shoulder: 78,
    behind: (c, p, cy, r) => {
      // Strings to the flies: he is scenery, and knows it.
      for (const x of [-46, 30]) line(c, [[x, cy - 70], [x * 1.4, cy - 260]], 3, 'rgba(246,227,161,.75)');
      const sway = Math.sin(p.t * Math.PI * 2) * 10;
      gouache(c, () => blobPath(c, [[-44, cy + 10], [44, cy + 10], [86 + sway, cy + 118], [40 + sway, cy + 104], [sway, cy + 126], [-44 + sway, cy + 104], [-92 + sway, cy + 118]]), '#2b2f66', { line: 7, dx: -8, dy: -6 });
      for (const [x, y] of [[-40, 74], [8, 88], [48, 68], [-8, 48]] as const) star(c, x + sway * 0.6, cy + y, 9, '#f6e3a1', 4);
      void r;
    },
    body: (c, p, r) => {
      const dark = p.phase - 1;
      const paper = ['#f6e3a1', '#f2c98a', '#e89a7a'][dark] ?? '#e89a7a';
      // A crescent with a face in profile inside the curve, over the shadowed rest of the disc.
      blob(c, round(0, -18, 98, 98, pen(9), 0.006, 22), ['#4a5098', '#333878', '#1c1f4c'][dark] ?? '#1c1f4c', { line: 7, shade: 0.12 });
      for (const [x, y] of [[52, -60], [70, -10], [48, 34]] as const) star(c, x, y, 7, 'rgba(246,227,161,.9)', 4);
      gouache(c, () => {
        c.beginPath();
        c.moveTo(30, -116);
        c.arc(0, -18, 102, -1.27, 1.27, true);
        c.quadraticCurveTo(14, 60, 22, 34);
        // Chin, lips, nose.
        c.quadraticCurveTo(44, 28, 32, 12);
        c.quadraticCurveTo(44, 2, 30, -8);
        c.quadraticCurveTo(70, -12, 58, -28);
        c.quadraticCurveTo(28, -40, 22, -62);
        c.quadraticCurveTo(20, -96, 30, -116);
        c.closePath();
      }, wash(c, 0, -18, 104, '#fff6cd', paper, dark > 0 ? '#b04725' : '#c18643'), { line: 8, shade: 0.18, dx: -11, dy: -10 });
      for (const [x, y, q] of [[-66, -62, 13], [-78, -4, 9], [-52, 40, 12], [-30, -92, 8]] as const) dot(c, x, y, q, q * 0.9, 'rgba(150,110,50,.35)');
      // Fold lines.
      c.globalAlpha = 0.35;
      line(c, [[-96, -30], [20, -30]], 2.5, '#8a6a34');
      c.globalAlpha = 1;
      pieEye(c, -28, -42, 14, 20, p.eye, p.look, -0.32);
      pieEye(c, 10, -44, 13, 19, p.eye, p.look, 0.32);
      blob(c, round(-34, 2, 13, 9, r), 'rgba(232,96,79,.5)', { line: 0, shade: 0 });
      if (p.mouth === 'roar') grin(c, 4, 20, 26, 22, 6);
      else if (p.mouth === 'teeth') grin(c, 4, 20, 24, 14, 6, false);
      else if (p.mouth === 'puff') blob(c, round(20, 24, 9, 10, r), '#4a0f1a', { line: 4, shade: 0 });
      else line(c, [[-18, 18], [6, 32], [28, 14]], 5.5);
      // Nightcap at a rake.
      const flop = Math.sin(p.t * Math.PI * 2) * 8;
      c.save();
      c.translate(-36, -98);
      c.rotate(-0.23 + flop / 160);
      const cap = detail(c, 'nightcap', -114, -113, 188, 133);
      c.restore();
      if (!cap) {
        gouache(c, () => blobPath(c, [[-86, -84], [-64, -136], [-8, -160], [-60, -196], [-128, -168 + flop], [-138, -140 + flop], [-108, -146], [-104, -104]]), '#4a4f9c', { line: 7, dx: -6, dy: -7 });
        tube(c, [[-94, -78], [-40, -122], [26, -122]], 15, '#fffaf0');
        star(c, -138, -130 + flop, 18, '#f2c230');
      }
      if (dark > 0) crossStitch(c, [[-60, -28], [-70, 18]], '#4a4f9c');
      if (dark > 1) for (let i = 0; i < 5; i++) star(c, Math.cos(p.t * 6.28 + i * 1.26) * 128, -18 + Math.sin(p.t * 6.28 + i * 1.26) * 46, 13, '#f6d25a');
    },
    held: (c, tint, r) => {
      // A shepherd's crook, for stars.
      line(c, [[-70, 0], [120, 0]], 15);
      line(c, [[-68, 0], [120, 0]], 7, tint ?? '#d9b252');
      for (const [w, color] of [[17, INK], [8, tint ?? '#d9b252']] as const) {
        c.beginPath();
        c.arc(120, -28, 28, Math.PI / 2, -Math.PI * 0.75, true);
        c.lineWidth = w;
        c.lineCap = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
      star(c, 122, -28, 15, tint ?? '#f6e3a1');
      void r;
    },
  },

  // ================================================================ doorkeepers
  slump: {
    size: 0.82, limb: '#7a4a2c', shoulder: 84,
    behind: (c, _p, cy, r) => {
      blob(c, [[-112, -2], [-104, -52], [-50, cy + 74], [50, cy + 74], [104, -52], [112, -2], [60, 8], [-60, 8]], '#eaf4fa', { line: 8, dx: -10, dy: -10 });
      blob(c, round(-78, 0, 38, 10, r), '#cfe6f2', { line: 5 });
    },
    body: (c, p, r) => {
      blob(c, round(0, 36, 94, 66, pen(3), 0.03, 14), wash(c, 0, 36, 94, '#fffef1', '#f1f9ff', '#91adce'), { line: 7, shade: 0.18, dx: -11, dy: -11 });
      for (const y of [22, 50, 76]) blob(c, round(10, y, 9, 9, r), INK, { line: 2, shade: 0 });
      // The head has slid.
      c.save();
      c.rotate(0.12);
      blob(c, round(6, -52, 74, 62, pen(4), 0.03, 14), wash(c, 6, -52, 76, '#fffef1', '#f3fbff', '#93abd2'), { line: 8, shade: 0.18, dx: -11, dy: -11 });
      pieEye(c, -14, -66, 15, 21, p.eye, p.look, -0.32);
      pieEye(c, 36, -66, 15, 21, p.eye, p.look, 0.32);
      if (p.mouth === 'roar' || p.mouth === 'teeth') grin(c, 10, -26, 36, p.mouth === 'roar' ? 26 : 15, 5, false);
      else fringe(5, 10, -40, 32, 18, Math.PI * 0.12, Math.PI * 0.88, (x, y) => blob(c, round(x, y, 5, 5, r), INK, { line: 1, shade: 0 }));
      gouache(c, () => blobPath(c, [[8, -56], [20, -58], [92, -36], [18, -38]]), '#f0902c', { line: 5, dx: -3, dy: -4 });
      if (!detail(c, 'topper', -87, -198, 177, 111)) {
        gouache(c, box(c, -48, -170, 96, 66, 8), '#26232e', { line: 7, dx: -7, dy: -5 });
        line(c, [[-46, -116], [46, -116]], 13, '#c8412f');
        tube(c, [[-72, -104], [0, -96], [72, -104]], 12, '#26232e');
      }
      c.restore();
      tube(c, [[-66, -4], [0, 14], [70, -8]], 20, '#c8412f');
      tube(c, [[-50, 2], [-66, 40], [-56, 66]], 18, '#c8412f');
    },
    held: (c, tint) => {
      line(c, [[-60, 0], [104, 0]], 15);
      line(c, [[-60, 0], [104, 0]], 7, '#8a5a34');
      gouache(c, () => blobPath(c, [[96, -13], [120, -26], [176, -36], [184, 0], [176, 36], [120, 26], [96, 13]]), tint ?? '#e3b04a', { line: 6, dx: -4, dy: -6 });
      for (const y of [-18, -6, 6, 18]) line(c, [[124, y * 0.8], [172, y * 1.4]], 3, '#8a5a24');
    },
  },

  humps: {
    size: 0.86, armless: true, upright: true, shoes: '#7a3a1c', limb: '#c98a44',
    behind: (c, p, cy) => {
      for (const s of [-1, 1]) hose(c, [s * 74 - 20, cy + 56], [s * 86 - 20 + Math.sin(p.t * Math.PI * 2) * s * 8, -4], s * 5, 17, '#b5762f');
      hose(c, [-104, cy + 6], [-150, cy + 44 + Math.sin(p.t * 6.28) * 10], -14, 8, '#b5762f');
    },
    body: (c, p, r) => {
      // Teapot-bodied: a hump for a lid, a neck for a spout.
      gouache(c, () => blobPath(c, round(-26, 14, 100, 74, pen(5), 0.012, 18)), wash(c, -26, 14, 100, '#fff4b7', '#e8a345', '#884321'), { line: 8, shade: 0.24, dx: -13, dy: -13 });
      gouache(c, () => blobPath(c, [[-92, -40], [-76, -92], [-28, -112], [20, -92], [36, -44], [-28, -34]]), '#c8412f', { line: 7, dx: -8, dy: -8 });
      line(c, [[-84, -52], [-28, -44], [28, -54]], 8, '#f0b23c');
      blob(c, round(-28, -120, 13, 12, r), '#f0b23c', { line: 5 });
      for (let i = 0; i < 5; i++) star(c, -84 + i * 29, 30 + Math.sin(i * 1.5) * 8, 11, i % 2 ? '#2f7f7a' : '#c8412f', 4);
      for (const x of [-100, 40]) line(c, [[x, -40], [x + 2, -18]], 6, '#f0b23c');
      const reach = p.mouth === 'roar' ? 16 : p.busy ? 6 : 0;
      tube(c, [[54, 18], [112 + reach, 26], [104 + reach, -58]], 38, '#d99a4e');
      gouache(c, () => blobPath(c, [[72 + reach, -100], [108 + reach, -116], [162 + reach, -92], [176 + reach, -62], [150 + reach, -46], [96 + reach, -52], [70 + reach, -70]]), wash(c, 113 + reach, -79, 58, '#ffd789', '#d99a4e', '#904121'), { line: 7, dx: -8, dy: -8 });
      blob(c, [[72 + reach, -100], [58 + reach, -128], [84 + reach, -114]], '#b5762f', { line: 5 });
      // Fez.
      if (!detail(c, 'fez', 66 + reach, -169, 73, 65)) {
        gouache(c, poly(c, [[84 + reach, -110], [90 + reach, -148], [124 + reach, -150], [130 + reach, -112]]), '#8f2a1c', { line: 6, dx: -5, dy: -4 });
        line(c, [[107 + reach, -149], [76 + reach, -146], [74 + reach, -122]], 4, '#f0b23c');
      }
      pieEye(c, 102 + reach, -88, 11, 15, p.eye === 'angry' ? 'open' : p.eye, p.look);
      pieEye(c, 130 + reach, -86, 11, 15, p.eye === 'angry' ? 'open' : p.eye, p.look);
      // Half-shut lids: he has seen it all.
      if (p.eye === 'angry' || p.eye === 'open') for (const x of [102, 130]) gouache(c, () => { c.beginPath(); c.ellipse(x + reach, -92, 13, 12, 0, Math.PI, 0); c.closePath(); }, '#b5762f', { line: 4, shade: 0 });
      if (p.mouth === 'roar' || p.mouth === 'puff') blob(c, round(164 + reach, -62, 12, 13, r), '#4a0f1a', { line: 5, shade: 0 });
      else line(c, [[126 + reach, -58], [150 + reach, -50], [168 + reach, -64]], 5);
      if (p.busy) steam(c, 168 + reach, -72, p.t, 3, r);
    },
  },

  pinch: {
    size: 0.8, limb: '#e8604f', shoulder: 84, upright: true,
    behind: (c, p, cy) => {
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) hose(c, [s * 30 + 14, cy + 22], [s * (66 + k * 30) + Math.sin(p.t * 6.28 + k * 2) * 9, -2], s * -20, 11, '#c8432f');
    },
    body: (c, p, r) => {
      // Teacup on its side for a house, the tenant hanging out of it.
      c.beginPath();
      c.ellipse(-112, -44, 30, 36, 0.2, 0, Math.PI * 2);
      for (const [w, color] of [[25, INK], [13, '#f4efe2']] as const) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.stroke();
      }
      gouache(c, () => blobPath(c, [[-104, -84], [-40, -128], [36, -116], [66, -54], [50, 14], [-10, 36], [-84, 18], [-114, -34]]), wash(c, -31, -44, 94, '#fffdf0', '#ebeddc', '#8092aa'), { line: 8, shade: 0.18, dx: -11, dy: -11 });
      for (const [x, y, q] of [[-66, -66, 17], [-14, -88, 14], [-58, -8, 12], [-20, -30, 19]] as const) {
        star(c, x, y, q, '#5b7fc4', 5);
        blob(c, round(x, y, q * 0.3, q * 0.3, r), '#f2c230', { line: 2, shade: 0 });
      }
      c.save();
      c.translate(38, -30);
      c.rotate(0.3);
      blob(c, round(0, 0, 32, 76, r, 0.01, 18), '#3a2a34', { line: 7, shade: 0 });
      c.beginPath();
      c.ellipse(0, 0, 32, 76, 0, 0, Math.PI * 2);
      c.lineWidth = 4;
      c.strokeStyle = '#d9b252';
      c.stroke();
      c.restore();
      line(c, [[8, -106], [22, -88], [14, -70], [30, -58]], 4);
      gouache(c, () => blobPath(c, [[22, 38], [28, -20], [62, -44], [98, -26], [106, 24], [78, 60], [40, 62]]), '#e8604f', { line: 7, shade: 0.2, dx: -8, dy: -8 });
      for (const [x, y] of [[44, -76], [84, -78]] as const) {
        line(c, [[x + 4, -34], [x, y + 14]], 13);
        line(c, [[x + 4, -34], [x, y + 14]], 5.5, '#e8604f');
        pieEye(c, x + 2, y, 15, 20, p.eye, p.look, x < 60 ? -0.32 : 0.32);
      }
      if (p.mouth === 'roar' || p.mouth === 'teeth') grin(c, 70, 14, 25, p.mouth === 'roar' ? 23 : 14, 5);
      else line(c, [[48, 20], [68, 10], [90, 22]], 5.5);
      for (const s of [-1, 1]) line(c, [[68 + s * 24, -30], [68 + s * 52, -58], [68 + s * 66, -34]], 4, '#a82f22');
    },
    held: (c, tint, r) => {
      // One claw much bigger than any crab needs.
      for (const s of [-1, 1]) gouache(c, () => blobPath(c, [[-10, s * 4], [16, s * 46], [84, s * 56], [150, s * 22], [156, s * 6], [104, s * 14], [40, s * 6]]), tint ?? '#e8604f', { line: 7, dx: -6, dy: -8 });
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) blob(c, round(72 + i * 19, s * (15 - i * 2), 6, 6, r), '#fffaf0', { line: 3, shade: 0 });
    },
  },

  stag: {
    size: 0.84, shoes: '#3a2436', limb: '#3f7a5c', shoulder: 86, upright: true,
    body: (c, p, r) => {
      // Mandibles first, so the visor sits over them.
      const nip = p.busy ? 0.16 : 0;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(6 + s * 26, -92);
        c.rotate(s * (0.1 - nip));
        gouache(c, () => blobPath(c, [[s * -10, 10], [s * 20, -8], [s * 66, -54], [s * 58, -112], [s * 14, -138], [s * 34, -100], [s * 30, -76], [s * 8, -72], [s * 22, -56], [s * 2, -30]]), '#7a3a2c', { line: 7, dx: -5, dy: -6 });
        c.restore();
      }
      gouache(c, () => blobPath(c, [[-92, 44], [-82, -26], [-36, -60], [36, -60], [82, -26], [92, 44], [48, 96], [-48, 96]]), wash(c, 0, 16, 96, '#86aa88', '#266553', '#0d3038'), { line: 8, shade: 0.28, dx: -13, dy: -12 });
      line(c, [[4, -50], [4, 92]], 6);
      for (const s of [-1, 1]) {
        line(c, [[4 + s * 24, -34], [4 + s * 46, 20], [4 + s * 34, 74]], 4, 'rgba(170,230,190,.5)');
        gouache(c, () => blobPath(c, [[s * 70, -44], [s * 116, -34], [s * 118, 4], [s * 78, 6]]), '#aab4ba', { line: 6, dx: -5, dy: -5 });
      }
      // Tabard: a compost heap, rampant.
      gouache(c, poly(c, [[-34, 8], [42, 8], [42, 58], [4, 86], [-34, 58]]), '#f4e7c5', { line: 6, dx: -4, dy: -4 });
      blob(c, [[-20, 56], [4, 22], [28, 56]], '#6b4a2e', { line: 4 });
      blob(c, [[4, 26], [14, 10], [20, 24]], '#6fa650', { line: 3.5 });
      if (!detail(c, 'helm', -77, -144, 165, 138)) {
        gouache(c, () => blobPath(c, [[-56, -46], [-54, -104], [4, -126], [64, -104], [66, -46], [4, -26]]), '#3f8a6c', { line: 7, shade: 0.24, dx: -9, dy: -9 });
      }
      // Visor, up for shouting.
      const up = p.mouth === 'roar' ? -30 : 0;
      gouache(c, () => blobPath(c, [[-42, -92], [6, -102], [56, -92], [54, -62], [6, -54], [-40, -62]]), '#1d1a26', { line: 5, shade: 0 });
      pieEye(c, -10, -78, 13, 17, p.eye, p.look, -0.32);
      pieEye(c, 30, -78, 13, 17, p.eye, p.look, 0.32);
      gouache(c, () => blobPath(c, [[-54, -106 + up], [6, -124 + up], [66, -106 + up], [64, -94 + up], [6, -108 + up], [-52, -94 + up]]), '#aab4ba', { line: 6 });
      if (p.mouth === 'roar' || p.mouth === 'teeth') grin(c, 8, -44, 24, 15, 5, false);
      hose(c, [-20, -118 + up], [-86, -146 + up], 26, 16, '#c8412f');
      void r;
    },
    held: (c, tint) => {
      // A garden fork for a lance.
      line(c, [[-90, 0], [130, 0]], 16);
      line(c, [[-88, 0], [130, 0]], 8, '#8a5a34');
      line(c, [[130, -24], [130, 24]], 15);
      line(c, [[130, -24], [130, 24]], 7, tint ?? '#c8ccd0');
      for (const y of [-24, 0, 24]) {
        line(c, [[130, y], [186, y]], 13);
        line(c, [[130, y], [184, y]], 6, tint ?? '#c8ccd0');
      }
    },
  },

  comet: {
    size: 0.7, shoes: '#c8412f', limb: '#4a4f9c', shoulder: 70, hover: 10,
    behind: (c, p, cy, r) => {
      const w = Math.sin(p.t * Math.PI * 2) * 14;
      for (const [q, color] of [[1, '#f0702c'], [0.72, '#f7a52c'], [0.42, '#fff0b0']] as const) {
        gouache(c, () => blobPath(c, [[-10, cy - 74 * q], [-96 * q, cy - 92 * q + w], [-210 * q, cy - 96 + w * 1.4], [-150 * q, cy - 40 * q], [-236 * q, cy - 20 + w], [-140 * q, cy + 20 * q], [-180 * q, cy + 62 - w], [-60 * q, cy + 74 * q], [0, cy + 66 * q]]), color, { line: q === 1 ? 7 : 0, shade: 0.1 });
      }
      void r;
    },
    body: (c, p, r) => {
      const pts = Array.from({ length: 16 }, (_, i): Pt => {
        const a = (i / 16) * Math.PI * 2 + 0.2;
        const q = i % 2 ? 84 : 106;
        return [Math.cos(a) * q, Math.sin(a) * q * 0.96];
      });
      gouache(c, () => blobPath(c, pts), '#ffd45a', { line: 8, shade: 0.2, dx: -14, dy: -14 });
      blob(c, round(10, 2, 74, 68, r, 0.01), wash(c, 10, 2, 76, '#fffdd7', '#ffe595', '#ffac39'), { line: 0, shade: 0 });
      for (const x of [-42, 72]) blob(c, round(x, 20, 17, 12, r), '#f79a6a', { line: 0, shade: 0 });
      face(c, p, 16, -18, 1.02, { teeth: 4, mouthY: 48 });
      // Goggles pushed up, propeller beanie on.
      tube(c, [[-78, -50], [0, -84], [84, -46]], 11, '#8a5a34');
      if (!detail(c, 'goggles', -58, -105, 131, 62)) {
        for (const x of [-22, 34]) {
          blob(c, round(x, -76, 23, 18, r), '#a9d2e6', { line: 7, dx: -4, dy: -4 });
          line(c, [[x - 10, -80], [x + 2, -86]], 4, '#fff');
        }
      }
      gouache(c, () => blobPath(c, [[-50, -90], [-34, -126], [6, -138], [46, -126], [62, -88], [6, -100]]), '#c8412f', { line: 6, dx: -5, dy: -6 });
      line(c, [[6, -136], [6, -156]], 7);
      const spin = Math.cos(p.t * Math.PI * 4) * 44 || 6;
      blob(c, [[6 - spin, -160], [6, -166], [6 + spin, -160], [6, -152]], '#5b8fb0', { line: 5, shade: 0.1 });
    },
  },
};
