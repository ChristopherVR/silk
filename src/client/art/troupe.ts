import type { StageKind } from '../../sim/types.ts';
import { box, crossStitch, dot, face, poly, type Rig } from './bodies.ts';
import { blob, blobPath, gouache, hose, line, pieEye, round, shoe, star, type Ctx, type Pt } from './ink.ts';

const TAU = Math.PI * 2;
/** Brown card, where the paint stops. */
const CARD = '#c79a63';
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, a = 0) => () => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.closePath();
};

/** The company of the Penny Theatre. All of them are props, and all of them would rather you did not say so. */
export const TROUPE_RIGS: Record<StageKind, Rig> = {
  // ---------------------------------------------------------------- two men in a dragon
  panto: {
    size: 1, shoes: '#7a3f22', limb: '#4f8a45', armless: true, upright: true,
    behind: (c, p, cy, r) => {
      const step = Math.sin(p.t * TAU);
      const cross = p.phase > 1;
      // Basil: his own legs, his own shoes, and about a yard behind.
      for (const s of [-1, 1]) {
        hose(c, [-170 + s * 24, -70], [-172 + s * 32 - s * step * 12, -Math.max(0, s * step) * 20], 8 * s, 15, '#4f8a45');
        shoe(c, -172 + s * 32 - s * step * 12, -5 - Math.max(0, s * step) * 20, 22, 0, '#35527a', r);
      }
      // The tail goes up when he is pleased, which is when he is steering.
      const up = cross ? -70 : 0;
      gouache(c, () => blobPath(c, [[-220, -96], [-262, -98 + up * 0.4 + step * 10], [-306, -134 + up + step * 16], [-318, -118 + up + step * 16], [-280, -66 + up * 0.4], [-226, -52]]), '#5f9a4c', { line: 7, dx: -5, dy: -6 });
      gouache(c, poly(c, [[-300, -138 + up + step * 16], [-346, -150 + up + step * 16], [-318, -100 + up + step * 16]]), '#d8432f', { line: 6, dx: -3, dy: -3 });
      // The cloth between them, which has been let out twice.
      gouache(c, () => blobPath(c, [[-236, -112], [-190, -166 + step * 4], [-120, -156], [-60, cy - 40], [0, cy - 60], [30, cy], [10, -44], [-60, -52], [-120, -48], [-210, -46], [-242, -72]]), '#5f9a4c', { line: 8, dx: -10, dy: -12 });
      for (let k = 0; k < 5; k++) gouache(c, poly(c, [[-214 + k * 42, -146 - (k > 2 ? (k - 2) * 12 : 0)], [-196 + k * 42, -190 - (k > 2 ? (k - 2) * 13 : 0)], [-174 + k * 42, -148 - (k > 2 ? (k - 2) * 13 : 0)]]), '#f0b13c', { line: 6, dx: -4, dy: -4 });
      gouache(c, box(c, -158, -122, 52, 46, 4), '#d8b04a', { line: 4, dx: -4, dy: -4 });
      crossStitch(c, [[-158, -122], [-106, -122], [-158, -76], [-106, -76]], '#fff3cf');
      // Two eyes at a hole he has cut for himself.
      dot(c, -204, -106, 24, 19, '#241814');
      for (const x of [-212, -196]) pieEye(c, x, -106, 6.5, 9.5, p.eye === 'shut' ? 'shut' : cross ? 'angry' : 'open', [0.6, 0], x < -204 ? -0.3 : 0.3);
    },
    body: (c, p, r) => {
      const jaw = p.mouth === 'roar' ? 46 : p.mouth === 'teeth' ? 24 : p.mouth === 'daze' ? 30 : 9;
      const hot = p.phase > 1;
      gouache(c, () => blobPath(c, [[-66, 78], [-74, 6], [-40, -52], [30, -54], [58, 6], [44, 80], [0, 92]]), '#5f9a4c', { line: 8, dx: -10, dy: -10 });
      gouache(c, () => blobPath(c, [[-14, 80], [-20, 18], [22, -8], [48, 12], [38, 78], [12, 88]]), '#f0dfa0', { line: 5, dx: -4, dy: -6 });
      for (const y of [22, 42, 62]) line(c, [[-14, y], [14, y + 7], [42, y]], 4, 'rgba(29,20,16,.5)');
      // The one who can see out, seeing out.
      dot(c, 13, 4, 21, 12, '#241814');
      for (const x of [6, 20]) dot(c, x, 4, 4.5, 6, '#fffdf4');
      // Papier-mache, hinged at the back.
      gouache(c, () => blobPath(c, [[-30, -46], [40, -50 + jaw * 0.3], [128, -44 + jaw], [138, -30 + jaw], [90, -16 + jaw], [0, -18 + jaw * 0.3], [-36, -28]]), '#4f8a45', { line: 7, dx: -6, dy: -7 });
      if (jaw > 12) {
        gouache(c, poly(c, [[-8, -52], [124, -62], [118, -42 + jaw], [10, -36 + jaw * 0.4]]), '#7a1f2c', { line: 0, shade: 0 });
        gouache(c, () => blobPath(c, [[30, -40 + jaw * 0.5], [96, -46 + jaw], [152, -54 + jaw * 0.7], [150, -40 + jaw * 0.8], [90, -34 + jaw]]), '#d8432f', { line: 5, dx: -3, dy: -4 });
      }
      gouache(c, () => blobPath(c, [[-58, -58], [-58, -118], [-16, -146], [36, -132], [64, -104], [126, -106], [152, -84], [142, -60], [80, -54], [0, -48]]), '#6aa856', { line: 8, dx: -10, dy: -10 });
      for (const x of [56, 82, 108, 130]) gouache(c, poly(c, [[x - 11, -60], [x + 11, -60], [x, -38]]), '#fffaf0', { line: 4, shade: 0 });
      for (const x of [118, 138]) blob(c, round(x, -96, 7, 5, r), '#2f5a34', { line: 3, shade: 0 });
      gouache(c, () => blobPath(c, [[-34, -128], [-72, -168], [-86, -200], [-62, -190], [-12, -142]]), '#f0b13c', { line: 6, dx: -4, dy: -4 });
      gouache(c, () => blobPath(c, [[8, -138], [-10, -184], [-14, -214], [8, -198], [34, -136]]), '#f0b13c', { line: 6, dx: -4, dy: -4 });
      // Ping-pong balls.
      for (const [x, y, s] of [[8, -120, 23], [46, -112, 21]] as const) pieEye(c, x, y, s, s * 1.12, p.eye, p.look, x < 20 ? -0.3 : 0.3);
      if (p.mouth === 'smirk') line(c, [[52, -58], [96, -50], [140, -66]], 6);
      if (hot) for (const x of [-46, -26]) line(c, [[x, -88], [x + 13, -76]], 5, CARD);
      if (hot && p.busy) for (let k = 0; k < 3; k++) star(c, 168 + k * 20, -66 + jaw * 0.5 + Math.sin(k * 2 + p.t * TAU) * 12, 11 - k * 2, ['#f2c230', '#f08a2c', '#d8432f'][k]!, 5, k + p.t * 3);
    },
  },

  // ---------------------------------------------------------------- the sea serpent, painted on both sides
  undertow: {
    size: 1, armless: true, upright: true,
    behind: (c, p, cy, r) => {
      const bob = Math.sin(p.t * TAU) * 6;
      // What he would call "the mechanism".
      for (const x of [-120, 10]) {
        line(c, [[x, 60], [x, cy + 40]], 15);
        line(c, [[x, 60], [x, cy + 40]], 8, CARD);
      }
      for (const [x, k, q] of [[-250, 0.62, 1], [-150, 0.86, -1]] as const) {
        const hump = () => {
          c.beginPath();
          c.moveTo(x - 62 * k, 6);
          c.bezierCurveTo(x - 66 * k, -170 * k + bob * q, x + 66 * k, -170 * k + bob * q, x + 62 * k, 6);
          c.lineTo(x + 22 * k, 6);
          c.bezierCurveTo(x + 24 * k, -86 * k + bob * q, x - 24 * k, -86 * k + bob * q, x - 22 * k, 6);
          c.closePath();
        };
        gouache(c, hump, '#2f8f9c', { line: 7, dx: -7, dy: -9 });
        for (const a of [-0.7, 0, 0.7]) gouache(c, poly(c, [[x + Math.sin(a) * 44 * k - 11, -118 * k * Math.cos(a) - 6 + bob * q], [x + Math.sin(a) * 58 * k, -150 * k * Math.cos(a) - 8 + bob * q], [x + Math.sin(a) * 44 * k + 11, -118 * k * Math.cos(a) - 2 + bob * q]]), '#f0784a', { line: 4, dx: -2, dy: -2 });
      }
      gouache(c, () => blobPath(c, [[-312, -8], [-352, -60 + bob], [-330, -64 + bob], [-300, -40], [-286, -72 + bob], [-272, -58 + bob], [-286, -4]]), '#f0784a', { line: 6, dx: -4, dy: -5 });
      void r;
    },
    body: (c, p, r) => {
      const jaw = p.mouth === 'roar' ? 44 : p.mouth === 'teeth' ? 20 : p.mouth === 'puff' ? 14 : 6;
      const wet = p.phase > 2 ? '#1f6f8f' : p.phase > 1 ? '#287f96' : '#2f8f9c';
      // A thin brown edge all round: he is flat, and turns side-on with great care.
      const neck: Pt[] = [[-66, 122], [-78, 30], [-52, -34], [-6, -66], [44, -40], [30, 20], [36, 122]];
      gouache(c, () => blobPath(c, neck.map(([x, y]) => [x + 9, y + 6] as const)), CARD, { line: 7, shade: 0 });
      gouache(c, () => blobPath(c, neck), wet, { line: 7, dx: -9, dy: -9 });
      gouache(c, () => blobPath(c, [[-10, 118], [-20, 40], [4, -20], [30, -20], [22, 24], [28, 118]]), '#ffe2a6', { line: 4, dx: -3, dy: -4 });
      for (let y = 4; y < 112; y += 21) line(c, [[-12, y], [6, y + 7], [24, y]], 4, 'rgba(29,20,16,.45)');
      for (const [x, y] of [[-54, 10], [-36, 34], [-56, 58], [-38, 82], [-34, -8]] as const) {
        c.beginPath();
        c.arc(x, y, 11, 0.2, Math.PI - 0.2);
        c.lineWidth = 4;
        c.strokeStyle = 'rgba(255,255,255,.4)';
        c.stroke();
      }
      for (const [x, y] of [[-76, 60], [-80, 18], [-62, -26]] as const) gouache(c, poly(c, [[x + 8, y - 20], [x - 34, y - 26], [x + 6, y + 14]]), '#f0784a', { line: 5, dx: -3, dy: -3 });
      gouache(c, () => blobPath(c, [[-20, -52], [40, -46 + jaw * 0.4], [118, -40 + jaw], [116, -22 + jaw], [40, -16 + jaw * 0.6], [-14, -24]]), wet, { line: 7, dx: -5, dy: -6 });
      if (jaw > 10) gouache(c, poly(c, [[6, -56], [120, -58], [112, -38 + jaw], [24, -34 + jaw * 0.5]]), '#5a1f3c', { line: 0, shade: 0 });
      gouache(c, () => blobPath(c, [[-50, -48], [-54, -100], [-14, -130], [36, -118], [60, -92], [126, -92], [146, -72], [134, -50], [70, -46], [0, -40]]), wet, { line: 8, dx: -10, dy: -10 });
      for (const x of [58, 82, 106]) gouache(c, poly(c, [[x - 9, -50], [x + 9, -50], [x, -32]]), '#fffaf0', { line: 4, shade: 0 });
      // Frill, eyebrow, and a moustache he painted on himself.
      gouache(c, () => blobPath(c, [[-40, -112], [-98, -134], [-78, -100], [-112, -84], [-72, -70], [-86, -44], [-44, -52]]), '#f0784a', { line: 6, dx: -5, dy: -5 });
      pieEye(c, 14, -94, 22, 25, p.eye, p.look, -0.3);
      pieEye(c, 52, -90, 17, 21, p.eye, p.look, 0.3);
      if (p.eye === 'angry') line(c, [[-12, -124], [18, -118], [40, -104]], 9);
      for (const s of [0, 1]) line(c, [[128 - s * 16, -60], [150 - s * 30, -34 + p.look[1] * 6], [166 - s * 60, -52 + s * 26]], 7, '#241814');
      gouache(c, box(c, -36, -164, 74, 40, 6), '#f4ecd8', { line: 6, dx: -5, dy: -5 });
      gouache(c, box(c, -50, -130, 104, 13, 5), '#2b3b66', { line: 5, shade: 0 });
      blob(c, round(2, -146, 9, 9, r), '#e8bd4a', { line: 4, shade: 0 });
      if (p.phase > 1) for (const [x, y] of [[-30, 60], [-46, 98], [60, -80]] as const) line(c, [[x, y], [x + 8, y + 26]], 6, 'rgba(255,255,255,.55)');
    },
  },

  // ---------------------------------------------------------------- a sheet of tin, for thunder
  rumble: {
    size: 1, limb: '#8a93a4', shoulder: 84, reach: 1.02,
    behind: (c, p, cy) => {
      // Up to the flies, and nobody has ever found the other end.
      for (const x of [-66, 66]) {
        line(c, [[x, cy - 70], [x * 0.9, cy - 420]], 12);
        line(c, [[x, cy - 70], [x * 0.9, cy - 420]], 6, '#d9b98a');
      }
      const storm = p.phase > 1 ? '#5b5f86' : '#8f9bb8';
      for (const [x, y, q] of [[-104, 20, 44], [104, 26, 42], [-80, 70, 46], [82, 74, 44], [0, 88, 52]] as const) gouache(c, oval(c, x, cy + y + Math.sin(p.t * TAU + x) * 5, q, q * 0.8), storm, { line: 6, dx: -6, dy: -8 });
      if (p.phase > 2) for (const s of [-1, 1]) gouache(c, poly(c, [[s * 88, cy + 78], [s * 120, cy + 84], [s * 104, cy + 112], [s * 130, cy + 114], [s * 82, cy + 168], [s * 96, cy + 126], [s * 72, cy + 124]]), '#f2c230', { line: 5, shade: 0 });
    },
    body: (c, p, r) => {
      const w = Math.sin(p.t * TAU) * (p.busy ? 15 : 6);
      const sheet = () => {
        c.beginPath();
        c.moveTo(-82, -92);
        c.bezierCurveTo(-30, -92 + w, 30, -92 - w, 82, -92);
        c.bezierCurveTo(82 + w, -30, 82 - w, 30, 80, 92);
        c.bezierCurveTo(30, 92 - w, -30, 92 + w, -80, 92);
        c.bezierCurveTo(-82 - w, 30, -82 + w, -30, -82, -92);
        c.closePath();
      };
      gouache(c, sheet, p.phase > 1 ? '#aeb8cc' : '#c6cedb', { line: 8, shade: 0.26, dx: -13, dy: -11 });
      c.save();
      sheet();
      c.clip();
      for (const x of [-52, -4, 48]) line(c, [[x + w, -110], [x - w * 1.6, 0], [x + w, 110]], 13, 'rgba(255,255,255,.36)');
      for (const [x, y] of [[-60, 52], [58, -48], [40, 66]] as const) dot(c, x, y, 13, 9, 'rgba(70,80,110,.25)');
      c.restore();
      gouache(c, box(c, -94, -108, 188, 24, 8), '#8a5a34', { line: 7, dx: -4, dy: -5 });
      for (const x of [-66, 0, 66]) blob(c, round(x, -96, 6, 6, r), '#e8bd4a', { line: 3, shade: 0 });
      // White eyebrows and a full set of whiskers: he was going to be Lear.
      face(c, p, 6, -28, 0.9, { gap: 27, teeth: 7, mouthY: 62 });
      for (const s of [-1, 1]) {
        gouache(c, () => blobPath(c, [[6 + s * 8, -62], [6 + s * 34, -76], [6 + s * 62, -58], [6 + s * 34, -60]]), '#fbf6ea', { line: 5, dx: -2, dy: -3 });
        gouache(c, () => blobPath(c, [[6 + s * 2, 8], [6 + s * 34, 4], [6 + s * 66, 22], [6 + s * 74, 8], [6 + s * 62, 40], [6 + s * 26, 28]]), '#fbf6ea', { line: 5, dx: -3, dy: -4 });
      }
      gouache(c, poly(c, [[-20, 88], [0, 78], [-22, 66], [0, 80], [26, 66], [6, 78], [28, 90], [4, 82]]), '#c8412f', { line: 5, shade: 0 });
      if (p.phase > 1) line(c, [[-78, -40], [-58, -26], [-66, -10], [-46, 4]], 5, '#5b5f86');
    },
    held: (c, tint, r) => {
      // The big soft drumstick.
      line(c, [[-34, 0], [112, 0]], 14);
      line(c, [[-34, 0], [112, 0]], 7, '#d79c57');
      blob(c, round(138, 0, 34, 31, r), tint ?? '#fbf3dc', { line: 7, dx: -6, dy: -7 });
      line(c, [[120, -22], [130, 0], [120, 22]], 5, 'rgba(29,20,16,.35)');
    },
  },
};
