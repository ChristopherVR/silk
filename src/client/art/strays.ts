import type { StrayKind } from '../../sim/types.ts';
import { box, crossStitch, dot, face, poly, steam, type Rig } from './bodies.ts';
import { INK, blob, blobPath, gouache, grin, line, pen, pieEye, round, star, type Ctx, type Pt } from './ink.ts';

const TAU = Math.PI * 2;
const tube = (c: Ctx, pts: Pt[], w: number, fill: string) => {
  for (const [q, color] of [[w + 9, INK], [w, fill]] as const) line(c, pts, q, color);
};
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, a = 0) => () => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.closePath();
};

/** The bosses nobody has to fight. Same rig as everybody else: see `Rig` in bodies.ts. */
export const STRAY_RIGS: Record<StrayKind, Rig> = {
  // ---------------------------------------------------------------- a cuckoo clock in a shawl
  cuckoo: {
    size: 0.9, shoes: '#5a3a2a', limb: '#8a5a34', shoulder: 92,
    behind: (c, p, cy) => {
      // Pine-cone weights on their chains, swinging in time.
      for (const s of [-1, 1]) {
        const w = Math.sin(p.t * TAU + s) * 12;
        line(c, [[s * 36, cy + 60], [s * 42 + w, -34]], 5, '#d9b252');
        gouache(c, () => blobPath(c, [[s * 42 + w - 12, -40], [s * 42 + w + 12, -40], [s * 42 + w + 15, -18], [s * 42 + w, 2], [s * 42 + w - 15, -18]]), '#7a4a2c', { line: 5, dx: -3, dy: -3 });
      }
    },
    body: (c, p, r) => {
      const late = p.phase > 1;
      gouache(c, box(c, -84, -66, 168, 152, 10), late ? '#a8502f' : '#a8713d', { line: 8, shade: 0.24, dx: -13, dy: -11 });
      // Fretwork leaves down each side.
      for (const s of [-1, 1]) for (const y of [-36, 8, 52]) gouache(c, () => blobPath(c, [[s * 72, y - 18], [s * 108, y - 14], [s * 116, y + 10], [s * 82, y + 14]]), '#5d8a45', { line: 5, dx: -3, dy: -4 });
      gouache(c, poly(c, [[-112, -58], [0, -142], [112, -58], [94, -46], [0, -112], [-94, -46]]), '#6b3f25', { line: 8, dx: -5, dy: -6 });
      // Her own little front door, and who lives there.
      const out = p.mouth === 'roar' ? 34 : p.busy ? 14 : 0;
      gouache(c, () => { c.beginPath(); c.moveTo(-24, -60); c.lineTo(-24, -86); c.arc(0, -86, 24, Math.PI, 0); c.lineTo(24, -60); c.closePath(); }, '#2a1a1c', { line: 5, shade: 0 });
      if (out) {
        blob(c, round(out * 0.6, -80, 19, 17, r), '#f2c230', { line: 5, dx: -4, dy: -4 });
        gouache(c, poly(c, [[out * 0.6 + 14, -88], [out + 34, -80], [out * 0.6 + 14, -72]]), '#e8602c', { line: 4 });
        dot(c, out * 0.6 + 5, -85, 3.5, 5, INK);
      }
      gouache(c, oval(c, 4, 10, 66, 62), '#fbf3dc', { line: 7, dx: -6, dy: -7 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        line(c, [[4 + Math.cos(a) * 53, 10 + Math.sin(a) * 49], [4 + Math.cos(a) * 59, 10 + Math.sin(a) * 55]], i % 3 ? 3 : 6);
      }
      face(c, p, 10, -8, 0.72, { gap: 26, teeth: 6, mouthY: 48 });
      // The hands are her moustache and her temper.
      const wind = p.busy ? p.t * TAU : -0.35;
      line(c, [[4, 16], [4 + Math.cos(wind) * 44, 16 + Math.sin(wind) * 41]], 6);
      line(c, [[4, 16], [4 - Math.cos(wind * 0.5) * 30, 16 + Math.sin(0.35) * 26]], 7);
      blob(c, round(4, 16, 7, 7, r), '#d8432f', { line: 3, shade: 0 });
      // A knitted shawl with a brooch.
      gouache(c, () => blobPath(c, [[-96, 62], [-50, 84], [0, 90], [50, 84], [96, 62], [82, 100], [0, 118], [-82, 100]]), '#7d6bb0', { line: 6, dx: -5, dy: -6 });
      blob(c, round(0, 94, 10, 10, r), '#f2c230', { line: 4 });
      if (late) steam(c, -60, -70, p.t, 3, r);
    },
    held: (c, tint, r) => {
      // The pendulum, taken down for the purpose.
      line(c, [[-40, 0], [120, 0]], 13);
      line(c, [[-40, 0], [120, 0]], 6, '#d9b252');
      gouache(c, oval(c, 146, 0, 36, 36), tint ?? '#e8bd4a', { line: 7, dx: -6, dy: -7 });
      star(c, 146, 0, 17, tint ? '#fff' : '#fbf3dc', 6);
      void r;
    },
  },

  // ---------------------------------------------------------------- a billiard ball with a waistcoat's worth of attitude
  eight: {
    size: 0.86, shoes: '#fffaf0', limb: '#1d1a24', shoulder: 92,
    body: (c, p, r) => {
      gouache(c, oval(c, 0, 0, 102, 100), p.phase > 1 ? '#3a1522' : '#23202c', { line: 8, shade: 0.5, dx: -16, dy: -16 });
      dot(c, -48, -58, 26, 14, 'rgba(255,255,255,.5)');
      dot(c, -76, -28, 7, 11, 'rgba(255,255,255,.35)');
      // The eight, worn like a crest.
      gouache(c, oval(c, 10, 54, 32, 27), '#fffaf0', { line: 5, dx: -4, dy: -4 });
      c.font = '44px Ranchers, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = INK;
      c.fillText('8', 10, 70);
      gouache(c, () => blobPath(c, [[-64, -46], [10, -62], [84, -46], [88, 2], [66, 28], [-42, 28], [-66, 2]]), '#fffaf0', { line: 5, dx: -6, dy: -6 });
      face(c, p, 12, -26, 0.84, { teeth: 8, mouthY: 38 });
      // Flat cap, chalk behind the ear.
      gouache(c, () => blobPath(c, [[-88, -74], [-62, -118], [10, -128], [76, -104], [122, -74], [90, -66], [10, -84], [-70, -66]]), '#3f7a5c', { line: 7, dx: -6, dy: -7 });
      line(c, [[-60, -84], [10, -104], [84, -86]], 4, '#2c5a42');
      gouache(c, box(c, -100, -84, 24, 22, 4), '#5f9fd0', { line: 5 });
      if (p.phase > 1) for (const [x, y] of [[-86, 30], [74, 62]] as const) line(c, [[x, y], [x + 12, y + 12], [x + 6, y + 26]], 4, '#fffaf0');
      void r;
    },
    held: (c, tint) => {
      gouache(c, poly(c, [[-90, -10], [150, -5], [150, 5], [-90, 10]]), '#d9a560', { line: 6, dx: 0, dy: -4 });
      gouache(c, box(c, -90, -11, 70, 22, 5), '#7a2f2a', { line: 5 });
      gouache(c, box(c, 148, -7, 24, 14, 4), tint ?? '#5f9fd0', { line: 5 });
    },
  },

  // ---------------------------------------------------------------- one half of a pair
  oddsock: {
    size: 0.92, limb: '#d8694a', shoulder: 66,
    behind: (c, p, cy, r) => {
      // He stands on his toe, folded under.
      const s = Math.sin(p.t * TAU) * 6;
      gouache(c, () => blobPath(c, [[-46, cy + 60], [46, cy + 60], [54, -46], [120, -40 + s], [138, -12], [104, 4], [-30, 4], [-60, -26]]), '#f4e7c5', { line: 8, dx: -9, dy: -9 });
      gouache(c, () => blobPath(c, [[84, -42 + s], [122, -40 + s], [140, -12], [104, 5], [82, 4]]), '#d8432f', { line: 6, dx: -5, dy: -5 });
      gouache(c, () => blobPath(c, [[-56, -40], [-22, -30], [-18, 0], [-40, 4], [-64, -16]]), '#d8432f', { line: 6, dx: -4, dy: -5 });
      void r;
    },
    body: (c, p, r) => {
      const wild = p.phase > 1;
      const gape = p.mouth === 'roar' ? 26 : p.mouth === 'teeth' ? 14 : 5;
      const stripes = ['#d8432f', '#f4e7c5', '#2f7f7a', '#f4e7c5'];
      // The leg of the sock, stripe by stripe, up to a head made of the cuff.
      for (let i = 0; i < 5; i++) gouache(c, () => blobPath(c, [[-56 + i, 92 - i * 24], [56 - i, 92 - i * 24], [58 - i, 60 - i * 24], [-58 + i, 60 - i * 24]]), stripes[i % 4]!, { line: 5, dx: -7, dy: -4 });
      gouache(c, () => blobPath(c, [[-66, -4], [-74, -70], [-40, -112], [30, -116], [94, -96], [122, -62 - gape * 0.3], [96, -40 - gape * 0.5], [30, -30], [10, -10]]), wild ? '#e0563c' : '#f4e7c5', { line: 8, shade: 0.2, dx: -11, dy: -11 });
      if (gape > 8) blob(c, [[20, -34], [96, -44 - gape * 0.4], [110, -30], [90, -16 + gape * 0.5], [26, -18]], '#5a0f24', { line: 5, shade: 0 });
      gouache(c, () => blobPath(c, [[0, -26], [44, -26 + gape * 0.3], [104, -30 + gape], [98, -8 + gape], [40, 8 + gape * 0.6], [-10, 8]]), '#d8432f', { line: 7, dx: -6, dy: -6 });
      // Button eyes, and the darn he is shy about.
      for (const [x, y, q, fill] of [[6, -78, 23, '#2f7f7a'], [56, -84, 18, '#f2c230']] as const) {
        if (p.eye === 'cross' || p.eye === 'shut') { pieEye(c, x, y, q * 0.8, q, p.eye); continue; }
        blob(c, round(x, y, q, q, r, 0.01), fill, { line: 5, dx: -4, dy: -4 });
        for (const a of [0.8, 2.4, 3.9, 5.5]) dot(c, x + Math.cos(a) * q * 0.34 + p.look[0] * 3, y + Math.sin(a) * q * 0.34 + p.look[1] * 3, 3.4, 3.4, INK);
        if (p.eye === 'angry') line(c, [[x - q, y - q * 1.25], [x + q, y - q * 0.85]], 7);
      }
      crossStitch(c, [[-44, -52], [-26, -40]], '#2f7f7a');
      // A loose thread for a forelock.
      line(c, [[-30, -110], [-46, -150], [-14, -156 + Math.sin(p.t * TAU) * 6]], 7);
      line(c, [[-30, -110], [-46, -150], [-14, -156 + Math.sin(p.t * TAU) * 6]], 3, '#d8432f');
    },
    held: (c, tint, r) => {
      // The coat hanger he came home on.
      for (const [w, color] of [[15, INK], [7, tint ?? '#c8ccd0']] as const) {
        c.beginPath();
        c.moveTo(-30, 0);
        c.lineTo(70, 0);
        c.lineTo(110, -40);
        c.lineTo(168, 0);
        c.lineTo(110, 40);
        c.closePath();
        c.moveTo(168, 0);
        c.quadraticCurveTo(196, -4, 188, -22);
        c.lineWidth = w;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
      void r;
    },
  },

  // ---------------------------------------------------------------- pudding, unattended
  wobble: {
    size: 0.98, limb: '#f0a9bd', shoulder: 96,
    behind: (c, _p, _cy, r) => {
      blob(c, round(0, -4, 136, 24, r, 0.01, 18), '#fbf3dc', { line: 7, dx: -5, dy: -6 });
      blob(c, round(0, -10, 108, 15, r, 0.01, 18), '#dfe8ea', { line: 4, shade: 0 });
    },
    body: (c, p, r) => {
      const s = Math.sin(p.t * TAU) * (p.busy ? 12 : 6);
      const jam = p.phase > 1;
      // Three tiers out of a mould, each a little behind the one below.
      for (const [y, w, h, k, fill] of [[62, 122, 56, 0, jam ? '#e0708c' : '#f4a9be'], [10, 98, 56, 0.6, jam ? '#e8849c' : '#f8bccd'], [-42, 74, 54, 1.2, jam ? '#f09aae' : '#fbcfdb']] as const) {
        const x = s * k;
        gouache(c, () => blobPath(c, [[x - w * 0.82, y - h * 0.5], [x + w * 0.82, y - h * 0.5], [x + w, y + h * 0.1], [x + w * 0.96, y + h * 0.56], [x + w * 0.5, y + h * 0.62], [x, y + h * 0.52], [x - w * 0.5, y + h * 0.62], [x - w * 0.96, y + h * 0.56], [x - w, y + h * 0.1]]), fill, { line: 7, shade: 0.18, dx: -11, dy: -10 });
        for (const q of [-0.55, -0.1, 0.4]) line(c, [[x + w * q, y - h * 0.3], [x + w * q * 1.1, y + h * 0.34]], 4, 'rgba(190,70,100,.35)');
        dot(c, x - w * 0.6, y - h * 0.18, w * 0.1, 7, 'rgba(255,255,255,.7)');
      }
      // Sauce, and more of it later.
      gouache(c, () => blobPath(c, [[s * 1.4 - 60, -66], [s * 1.4, -84], [s * 1.4 + 62, -66], [s * 1.4 + 56, -40], [s * 1.4 + 40, -48], [s * 1.4 + 22, -26], [s * 1.4 - 4, -46], [s * 1.4 - 30, -30], [s * 1.4 - 50, -46]]), '#b8203c', { line: 6, dx: -5, dy: -5 });
      blob(c, round(s * 1.8 + 4, -96, 21, 20, r), '#d8242f', { line: 6, dx: -5, dy: -5 });
      line(c, [[s * 1.8 + 6, -114], [s * 2 + 18, -142], [s * 2.2 + 38, -148]], 5, '#4f7a3a');
      dot(c, s * 1.8 - 3, -102, 6, 4, '#fff');
      face(c, p, s * 0.5 + 12, 6, 0.95, { teeth: 0, mouthY: 46 });
      for (const x of [-42, 66]) dot(c, x + s * 0.5, 34, 14, 9, 'rgba(216,36,70,.4)');
      if (p.eye !== 'cross') for (const x of [-16, 40]) for (const k of [-1, 0, 1]) line(c, [[x + s * 0.5 + k * 9, -18], [x + s * 0.5 + k * 15, -30]], 4);
    },
    held: (c, tint) => {
      line(c, [[-40, 0], [106, 0]], 14);
      line(c, [[-40, 0], [106, 0]], 7, '#dfe6e4');
      gouache(c, oval(c, 140, 0, 42, 27), tint ?? '#dfe6e4', { line: 7, dx: -5, dy: -6 });
      dot(c, 138, 3, 27, 15, tint ? '#ffd0e2' : '#b5c0c4');
    },
  },

  // ---------------------------------------------------------------- the dark, with its slippers on
  underbed: {
    size: 1.06, limb: '#2b2440', shoulder: 104,
    behind: (c, p, _cy, r) => {
      const s = Math.sin(p.t * TAU) * 8;
      // It has no bottom edge. It just goes on into the floor.
      gouache(c, () => blobPath(c, [[-150 + s, 0], [-128, -44], [-96, -110], [96, -110], [128, -44], [152 - s, 0], [104, 10], [54, -4], [0, 12], [-58, -4], [-106, 10]]), '#1f1a33', { line: 8, shade: 0.3, dx: -10, dy: -8 });
      for (const x of [-52, 40]) gouache(c, () => blobPath(c, [[x - 34, -10], [x - 26, -30], [x + 14, -28], [x + 42, -12], [x + 38, 4], [x - 30, 5]]), '#b8433a', { line: 6, dx: -4, dy: -5 });
      for (const x of [-32, 60]) blob(c, round(x, -26, 11, 10, r), '#fbf3dc', { line: 4 });
    },
    body: (c, p, r) => {
      const s = Math.sin(p.t * TAU) * 5;
      const pts: Pt[] = Array.from({ length: 22 }, (_, i): Pt => {
        const a = (i / 22) * TAU;
        const q = i % 2 ? 1 : 1.13;
        return [Math.cos(a) * 112 * q, Math.sin(a) * 98 * q + (Math.sin(a) > 0 ? 10 : 0)];
      });
      gouache(c, () => blobPath(c, pts), p.phase > 2 ? '#43234f' : '#2b2440', { line: 8, shade: 0.34, dx: -14, dy: -14 });
      // Far too many eyes, and not all of them agree.
      const more: [number, number, number][] = [[-66, -34, 12], [82, -46, 11], [-44, 34, 10], [74, 30, 9], [4, -82, 12]];
      for (const [i, [x, y, q]] of more.slice(0, 1 + p.phase * 2).entries()) {
        if (p.eye === 'shut' || p.eye === 'cross') pieEye(c, x, y, q, q * 1.2, p.eye);
        else {
          dot(c, x, y + s * 0.3, q, q * 1.2, '#ffe27a');
          dot(c, x + p.look[0] * 4 + Math.sin(i * 2) * 2, y + s * 0.3 + p.look[1] * 4, q * 0.36, q * 0.8, INK);
        }
      }
      pieEye(c, -14, -30, 23, 31, p.eye, p.look, -0.32);
      pieEye(c, 42, -30, 23, 31, p.eye, p.look, 0.32);
      if (p.mouth === 'puff') blob(c, round(16, 32, 12, 13, r), '#4a0f1a', { line: 4, shade: 0 });
      else grin(c, 14, 22, p.mouth === 'roar' ? 74 : 60, p.mouth === 'roar' ? 46 : p.mouth === 'teeth' ? 28 : 18, 13, p.mouth === 'roar');
      // A dust bunny who has got used to it, and a lost jigsaw piece.
      blob(c, round(-72, -92 + s, 21, 16, r, 0.09), '#b9a8bd', { line: 5 });
      dot(c, -78, -94 + s, 3, 4, INK);
      dot(c, -66, -94 + s, 3, 4, INK);
      gouache(c, box(c, 58, -104, 26, 22, 5), '#5f9fd0', { line: 4.5 });
      blob(c, round(88, -94, 6, 6, r), '#5f9fd0', { line: 3.5, shade: 0 });
    },
    held: (c, tint, r) => {
      // One long arm's worth of claw, holding somebody's lost umbrella-handled torch, unlit.
      gouache(c, box(c, -36, -12, 90, 24, 8), '#8d8794', { line: 6, dx: 0, dy: -5 });
      gouache(c, poly(c, [[52, -14], [92, -28], [92, 28], [52, 14]]), '#c8ccd0', { line: 6 });
      gouache(c, poly(c, [[96, -24], [196, -50], [206, 0], [196, 50], [96, 24]]), tint ?? 'rgba(66,50,104,.85)', { line: 5, shade: 0 });
      void r;
    },
  },

  // ---------------------------------------------------------------- a fortune-teller out of a seaside machine
  fortune: {
    size: 0.92, limb: '#3a7d86', shoulder: 82,
    behind: (c, p, _cy, r) => {
      // Her booth. She has never seen her own feet.
      gouache(c, box(c, -98, -92, 196, 92, 8), '#8f2f3c', { line: 8, shade: 0.24, dx: -11, dy: -9 });
      gouache(c, box(c, -106, -106, 212, 22, 6), '#d9b252', { line: 6 });
      for (const x of [-62, 0, 62]) star(c, x, -46, 20, '#f2c230', x ? 5 : 8, -Math.PI / 2 + (p.busy ? p.t * 3 : 0));
      gouache(c, box(c, 74, -78, 12, 22, 3), '#26232e', { line: 3 });
      void r;
    },
    body: (c, p, r) => {
      const seen = p.phase > 1;
      gouache(c, () => blobPath(c, [[-88, 78], [-76, 6], [-34, -22], [34, -22], [76, 6], [88, 78], [0, 88]]), '#3a7d86', { line: 7, dx: -10, dy: -9 });
      for (let i = 0; i < 6; i++) blob(c, round(-62 + i * 25, 66 - Math.abs(i - 2.5) * 3, 8, 8, r), '#f2c230', { line: 4 });
      gouache(c, () => blobPath(c, [[-66, -24], [-72, -78], [-20, -116], [40, -112], [78, -70], [62, -18], [2, 4]]), '#e9c39a', { line: 7, shade: 0.18, dx: -9, dy: -9 });
      face(c, p, 10, -58, 0.86, { gap: 27, teeth: 5, mouthY: 42 });
      if (p.eye !== 'cross') for (const x of [-14, 34]) for (const k of [-1, 0, 1]) line(c, [[x + k * 9, -82], [x + k * 15, -94]], 4);
      dot(c, 48, -28, 4, 4, INK);
      // Headscarf, coins, one good earring.
      gouache(c, () => blobPath(c, [[-82, -62], [-74, -118], [0, -142], [72, -116], [84, -74], [40, -104], [-30, -104]]), seen ? '#7d2f6b' : '#c8412f', { line: 7, dx: -6, dy: -7 });
      gouache(c, () => blobPath(c, [[-78, -74], [-118, -58], [-124, -20], [-98, -38], [-72, -50]]), seen ? '#7d2f6b' : '#c8412f', { line: 6 });
      for (let i = 0; i < 6; i++) blob(c, round(-52 + i * 23, -100 - Math.sin((i / 5) * Math.PI) * 11, 8, 8, r), '#f2c230', { line: 3.5 });
      c.beginPath();
      c.ellipse(-66, -20, 12, 14, 0, 0, TAU);
      c.lineWidth = 9;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#f2c230';
      c.stroke();
      if (seen) {
        // The third eye opens, and is as surprised as anybody.
        blob(c, round(8, -122, 16, 11, r), '#fffdf4', { line: 5, shade: 0 });
        dot(c, 8 + p.look[0] * 5, -122, 5, 8, '#7d2f6b');
      }
    },
    held: (c, tint, r) => {
      line(c, [[-20, 0], [40, 0]], 14);
      gouache(c, () => blobPath(c, [[30, -18], [56, -24], [62, 0], [56, 24], [30, 18]]), '#d9b252', { line: 6 });
      gouache(c, oval(c, 100, 0, 48, 48), tint ?? '#b9a7e8', { line: 7, shade: 0.2, dx: -8, dy: -9 });
      star(c, 104, 4, 17, tint ? '#fff' : '#fbf3dc', 5);
      dot(c, 80, -20, 11, 7, 'rgba(255,255,255,.8)');
      void r;
    },
  },

  // ---------------------------------------------------------------- it is a goose
  goose: {
    size: 0.86, armless: true, upright: true, shoes: '#f0902c', limb: '#f0902c',
    behind: (c, p, cy) => {
      gouache(c, () => blobPath(c, [[-60, cy + 10], [-128, cy - 20], [-150, cy + 2], [-122, cy + 18], [-140, cy + 34], [-70, cy + 52]]), '#e6eaee', { line: 7, dx: -5, dy: -6 });
      void p;
    },
    body: (c, p, r) => {
      const cross = p.phase > 1;
      const flap = p.busy ? Math.sin(p.t * TAU * 2) * 0.5 - 0.5 : Math.sin(p.t * TAU) * 0.06;
      gouache(c, () => blobPath(c, [[-104, 0], [-70, -40], [0, -44], [70, -26], [92, 20], [66, 66], [0, 82], [-70, 62]]), '#fbfdff', { line: 8, shade: 0.18, dx: -12, dy: -12 });
      // A neck with opinions.
      const reach = p.mouth === 'roar' ? 30 : p.busy ? 12 : 0;
      tube(c, [[58, 0], [104 + reach * 0.4, -46], [70 + reach, -116]], 42, '#fbfdff');
      gouache(c, () => blobPath(c, [[34 + reach, -124], [48 + reach, -160], [92 + reach, -166], [116 + reach, -140], [106 + reach, -108], [60 + reach, -100]]), '#fbfdff', { line: 7, shade: 0.16, dx: -7, dy: -7 });
      const gape = p.mouth === 'roar' ? 19 : p.mouth === 'teeth' ? 10 : 0;
      if (gape) blob(c, [[100 + reach, -138], [142 + reach, -138 - gape * 0.5], [138 + reach, -122 + gape * 0.5], [100 + reach, -120]], '#5a0f24', { line: 4, shade: 0 });
      gouache(c, () => blobPath(c, [[98 + reach, -150], [132 + reach, -150 - gape * 0.6], [170 + reach, -132 - gape], [130 + reach, -128 - gape * 0.4], [98 + reach, -130]]), '#f0902c', { line: 6, dx: -3, dy: -5 });
      gouache(c, () => blobPath(c, [[96 + reach, -130], [130 + reach, -124 + gape * 0.6], [156 + reach, -118 + gape], [122 + reach, -108 + gape * 0.6], [96 + reach, -114]]), '#d97820', { line: 5 });
      if (gape) for (let i = 0; i < 4; i++) line(c, [[112 + reach + i * 10, -131 - gape * 0.4], [114 + reach + i * 10, -125 - gape * 0.4]], 3, '#fffaf0');
      pieEye(c, 82 + reach, -140, 12, 16, p.eye, p.look, -0.34);
      if (cross) line(c, [[62 + reach, -166], [84 + reach, -160], [98 + reach, -150]], 7);
      // Bonnet, tied on by somebody braver than you.
      gouache(c, () => blobPath(c, [[34 + reach, -128], [28 + reach, -164], [58 + reach, -186], [96 + reach, -178], [92 + reach, -160], [58 + reach, -158], [50 + reach, -124]]), '#5b7fc4', { line: 6, dx: -5, dy: -6 });
      for (const [x, y] of [[44, -160], [62, -174], [82, -172]] as const) dot(c, x + reach, y, 4, 4, '#fffaf0');
      gouache(c, () => blobPath(c, [[64 + reach, -98], [44 + reach, -84], [44 + reach, -110]]), '#5b7fc4', { line: 5 });
      gouache(c, () => blobPath(c, [[70 + reach, -98], [92 + reach, -80], [90 + reach, -108]]), '#5b7fc4', { line: 5 });
      // The wing that can break your arm.
      c.save();
      c.translate(-10, -6);
      c.rotate(flap);
      gouache(c, () => blobPath(c, [[24, -22], [30, 14], [-20, 40], [-92, 40], [-116, 20], [-84, 16], [-98, -2], [-62, -4], [-68, -20], [-20, -28]]), '#eef3f6', { line: 7, shade: 0.16, dx: -7, dy: -8 });
      for (const y of [4, 22]) line(c, [[-74, y], [-30, y - 4]], 4, '#aebac2');
      c.restore();
      if (cross) for (const [x, y] of [[-40, -60], [10, -78], [-86, -50]] as const) blob(c, [[x, y], [x + 16, y - 8 + Math.sin(p.t * TAU) * 8], [x + 24, y + 2], [x + 8, y + 6]], '#fff', { line: 3.5, shade: 0 });
      void r;
    },
  },

  // ---------------------------------------------------------------- the umbrella by the door
  brolly: {
    size: 0.96, shoes: '#2f7f55', limb: '#22304a', shoulder: 70,
    body: (c, p, r) => {
      const pour = p.phase > 1;
      // Furled body, buttoned like a greatcoat.
      gouache(c, () => blobPath(c, [[-66, -40], [66, -40], [58, 30], [30, 96], [0, 110], [-30, 96], [-58, 30]]), '#22304a', { line: 8, shade: 0.28, dx: -10, dy: -9 });
      for (const x of [-30, 0, 32]) line(c, [[x * 1.4, -30], [x, 40], [x * 0.3, 96]], 4, '#3f5680');
      gouache(c, box(c, -62, 22, 124, 18, 8), '#d9b252', { line: 5 });
      blob(c, round(8, 31, 9, 9, r), '#fffaf0', { line: 4 });
      gouache(c, oval(c, 6, -48, 66, 54), '#e9c39a', { line: 7, shade: 0.18, dx: -9, dy: -9 });
      face(c, p, 14, -56, 0.84, { teeth: 6, mouthY: 44 });
      gouache(c, () => blobPath(c, [[12, -36], [34, -44], [66, -32], [84, -44], [78, -22], [44, -16], [14, -26], [-16, -16], [-50, -22], [-56, -44], [-38, -32], [-6, -44]]), '#e6eaee', { line: 5, dx: -3, dy: -4 });
      // The canopy he wears for a hat, scalloped and dripping.
      const w = p.busy ? 1.12 : 1;
      const edge: Pt[] = Array.from({ length: 6 }, (_, i): Pt => [(-124 + i * 49.6) * w, -84 + (i % 2 ? -4 : 3)]);
      gouache(c, () => {
        c.beginPath();
        c.moveTo(edge[0]![0], edge[0]![1]);
        c.quadraticCurveTo(-90 * w, -176, 0, -182);
        c.quadraticCurveTo(90 * w, -176, edge[5]![0], edge[5]![1]);
        for (let i = 4; i >= 0; i--) c.quadraticCurveTo((edge[i]![0] + edge[i + 1]![0]) / 2, edge[i]![1] - 22, edge[i]![0], edge[i]![1]);
        c.closePath();
      }, pour ? '#3f5680' : '#2f4769', { line: 8, shade: 0.26, dx: -8, dy: -10 });
      for (const x of [-60, 0, 60]) line(c, [[0, -180], [x * 0.8 * w, -150], [x * 1.24 * w, -92]], 4, '#22304a');
      line(c, [[0, -180], [0, -204]], 10);
      blob(c, round(0, -206, 7, 7, r), '#d9b252', { line: 4 });
      for (const [i, x] of [-122, -72, 74, 124].entries()) {
        const k = (p.t + i * 0.27) % 1;
        blob(c, [[x * w, -78 + k * 70], [x * w + 7, -62 + k * 70], [x * w, -54 + k * 70], [x * w - 7, -62 + k * 70]], '#9fd4ea', { line: 3.5, shade: 0 });
      }
      if (pour) for (const [x, y] of [[-40, -230], [34, -236]] as const) blob(c, round(x, y, 34, 19, r, 0.05), '#8d98a4', { line: 6 });
    },
    held: (c, tint) => {
      line(c, [[-60, 0], [150, 0]], 15);
      line(c, [[-60, 0], [150, 0]], 7, '#8a5a34');
      gouache(c, () => blobPath(c, [[10, -9], [60, -22], [140, -10], [186, 0], [140, 10], [60, 22], [10, 9]]), tint ?? '#2f7f55', { line: 6, dx: 0, dy: -6 });
      line(c, [[186, 0], [204, 0]], 9);
      for (const [q, color] of [[15, INK], [7, '#8a5a34']] as const) {
        c.beginPath();
        c.arc(-60, 20, 20, -Math.PI / 2, Math.PI * 0.6, true);
        c.lineWidth = q;
        c.strokeStyle = color;
        c.stroke();
      }
    },
  },

  // ================================================================ behind the cracks
  tape: {
    size: 0.84, shoes: '#2f7f7a', limb: '#e8bd4a', shoulder: 86,
    body: (c, p, r) => {
      // A tape measure: the case is the head, and the rest of him is up to sixty inches.
      gouache(c, oval(c, 0, 0, 100, 94), '#2f9c95', { line: 8, shade: 0.26, dx: -14, dy: -13 });
      gouache(c, oval(c, 0, 0, 76, 71), '#c8ccd0', { line: 6, dx: -8, dy: -8 });
      face(c, p, 10, -16, 0.92, { teeth: 7, mouthY: 48 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + (p.busy ? p.t * TAU : 0);
        line(c, [[Math.cos(a) * 82, Math.sin(a) * 77], [Math.cos(a) * 92, Math.sin(a) * 86]], 5, '#1f6f6a');
      }
      // The end hangs out like a tongue, or a tie.
      const s = Math.sin(p.t * TAU) * 10;
      const pts: Pt[] = [[-14, 66], [-26 + s, 100], [-10 + s, 128]];
      line(c, pts, 34);
      line(c, pts, 25, '#f2d67a');
      for (const y of [78, 92, 106, 120]) line(c, [[-30 + s * ((y - 66) / 60), y], [-16 + s * ((y - 66) / 60), y]], 3);
      gouache(c, box(c, -28 + s, 124, 34, 13, 3), '#8d8794', { line: 4.5 });
      // Pencil behind the ear, and spectacles of the measuring kind.
      c.save();
      c.translate(-78, -64);
      c.rotate(-0.5);
      gouache(c, box(c, -12, -9, 84, 17, 3), '#f2c230', { line: 5 });
      gouache(c, poly(c, [[72, -9], [94, 0], [72, 8]]), '#f4e7c5', { line: 4 });
      c.restore();
      void r;
    },
    held: (c, tint) => {
      gouache(c, box(c, -40, -13, 236, 26, 3), tint ?? '#f2d67a', { line: 6, dx: 0, dy: -6 });
      for (let i = 0; i < 14; i++) line(c, [[-28 + i * 16, 12], [-28 + i * 16, i % 4 ? 4 : -4]], 3);
      gouache(c, box(c, 190, -16, 14, 32, 3), '#8d8794', { line: 5 });
    },
  },

  soak: {
    size: 0.94, shoes: '#5f7f8c', limb: '#b0705c', shoulder: 104,
    behind: (c, p, _cy, r) => {
      // He leaves a puddle wherever he stands, and always has.
      blob(c, round(0, 0, 124 + Math.sin(p.t * TAU) * 6, 21, r, 0.03), '#8fc6da', { line: 5, shade: 0.06 });
    },
    body: (c, p, r) => {
      const q = p.busy ? 0.94 : 1;
      // A real one, off the sea bed: all lumps, and no two sides alike.
      const lumps = Array.from({ length: 26 }, (_, i): Pt => {
        const a = (i / 26) * TAU;
        const k = (i % 2 ? 0.93 : 1.08) + Math.sin(a * 3 + 1) * 0.05;
        return [Math.cos(a) * 116 * k * q, Math.sin(a) * 96 * k + (Math.sin(a) > 0 ? 6 : 0)];
      });
      gouache(c, () => blobPath(c, lumps), '#c98a72', { line: 8, shade: 0.26, dx: -14, dy: -13 });
      const holes = pen(41);
      for (let i = 0; i < 17; i++) {
        const [x, y, z] = [(holes() - 0.5) * 180, (holes() - 0.5) * 150, 5 + holes() * 9];
        if (Math.abs(x - 10) < 60 && y > -56 && y < 48) continue;
        dot(c, x * 0.94, y * 0.94, z, z * 0.8, '#8f5546');
      }
      face(c, p, 10, -20, 1.02, { teeth: 5, mouthY: 50 });
      // Bags under his eyes: he has seen things spilled.
      for (const x of [-18, 38]) line(c, [[x - 14, 12], [x, 18], [x + 14, 12]], 4, '#8f5546');
      // Mop-cap and a dribble.
      gouache(c, () => blobPath(c, [[-92, -78], [-76, -124], [-20, -142], [44, -136], [86, -110], [96, -74], [40, -88], [-30, -86]]), '#e6f3f2', { line: 7, dx: -6, dy: -7 });
      for (const x of [-60, -10, 44]) line(c, [[x, -92], [x * 0.9, -120]], 4, '#9fb6bf');
      for (const [i, x] of [-94, -30, 58, 100].entries()) {
        const k = (p.t + i * 0.3) % 1;
        dot(c, x, 78 + k * 40, 5 * (1 - k * 0.4), 8 * (1 - k * 0.4), '#8fc6da');
      }
      if (p.mouth === 'roar') for (const s of [-1, 1]) blob(c, round(s * 120, -20, 14, 12, r), '#bfe6f5', { line: 4, shade: 0 });
    },
    held: (c, tint, r) => {
      line(c, [[-60, 0], [110, 0]], 15);
      line(c, [[-60, 0], [110, 0]], 7, '#8a5a34');
      for (const [i, y] of [-26, -13, 0, 13, 26].entries()) tube(c, [[108, y * 0.3], [146, y], [178 + (i % 2) * 12, y * 1.5]], 13, tint ?? '#e6eaee');
      void r;
    },
  },

  cheese: {
    size: 1, shoes: '#26232e', limb: '#26232e', shoulder: 100,
    body: (c, p, r) => {
      // A wedge in a pinstripe suit.
      gouache(c, () => { c.beginPath(); c.moveTo(-112, 96); c.lineTo(-118, -20); c.quadraticCurveTo(-60, -58, 118, -96); c.quadraticCurveTo(126, 0, 112, 96); c.closePath(); }, '#f2d58a', { line: 8, shade: 0.22, dx: -13, dy: -12 });
      gouache(c, () => { c.beginPath(); c.moveTo(-118, -20); c.quadraticCurveTo(-60, -58, 118, -96); c.quadraticCurveTo(20, -104, -84, -72); c.closePath(); }, '#fbe9b4', { line: 6, shade: 0 });
      // Veins. He says they are breeding.
      for (const pts of [[[-96, 4], [-78, 20], [-90, 40]], [[92, -60], [84, -34], [102, -14]], [[-70, -40], [-50, -28], [-56, -10]]] as Pt[][]) line(c, pts, 7, '#5f86a8');
      for (const [x, y, q] of [[-86, -8, 10], [98, 14, 12], [70, -72, 9]] as const) blob(c, round(x, y, q, q * 0.85, r), '#c99a3c', { line: 4, shade: 0 });
      gouache(c, () => blobPath(c, [[-116, 40], [-40, 26], [6, 54], [52, 26], [118, 40], [114, 98], [-114, 98]]), '#3b3448', { line: 7, dx: -8, dy: -7 });
      for (const x of [-88, -60, 72, 98]) line(c, [[x, 44], [x * 0.98, 92]], 2.5, '#8d8794');
      gouache(c, poly(c, [[-20, 34], [6, 54], [32, 34], [20, 96], [-8, 96]]), '#fffaf0', { line: 5 });
      gouache(c, poly(c, [[-4, 50], [16, 50], [12, 60], [20, 90], [6, 98], [-8, 90], [0, 60]]), '#c8412f', { line: 4.5 });
      face(c, p, 12, -22, 0.96, { teeth: 6, mouthY: 38 });
      // Fedora, cracker-cornered; a cocktail stick to chew.
      gouache(c, () => blobPath(c, [[-104, -78], [-50, -98], [60, -106], [124, -98], [80, -84], [-40, -72]]), '#26232e', { line: 7, dx: -5, dy: -5 });
      gouache(c, () => blobPath(c, [[-54, -92], [-50, -142], [-8, -150], [12, -140], [36, -154], [66, -140], [66, -100], [4, -94]]), '#3b3448', { line: 7, dx: -6, dy: -7 });
      line(c, [[-50, -100], [8, -108], [66, -112]], 12, '#c8412f');
      line(c, [[44, 20], [92, 8]], 7);
      line(c, [[44, 20], [92, 8]], 3.5, '#d9a560');
      blob(c, round(94, 7, 8, 8, r), '#6fa650', { line: 4 });
    },
    held: (c, tint) => {
      line(c, [[-46, 0], [20, 0]], 19);
      line(c, [[-46, 0], [20, 0]], 10, '#8a5a34');
      // A cheese knife, with the prongs.
      gouache(c, () => blobPath(c, [[16, -14], [130, -26], [186, -34], [176, -14], [188, 4], [130, 18], [16, 14]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -6 });
      for (const x of [60, 92, 122]) blob(c, round(x, -3, 8, 6, pen(4)), tint ? '#fff' : '#8d98a4', { line: 3.5, shade: 0 });
    },
  },

  dapple: {
    size: 0.98, armless: true, upright: true,
    behind: (c, p, cy) => {
      const rock = Math.sin(p.t * TAU) * 0.08;
      c.save();
      c.translate(0, -8);
      c.rotate(rock);
      for (const [w, color] of [[27, INK], [16, '#c8412f']] as const) {
        c.beginPath();
        c.arc(0, -214, 218, Math.PI * 0.24, Math.PI * 0.76);
        c.lineWidth = w;
        c.lineCap = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
      for (const s of [-1, 1]) for (const k of [0, 1]) tube(c, [[s * (46 + k * 22), cy + 40], [s * (68 + k * 26), -22 - k * 4]], 17, k ? '#d9dfe6' : '#eef2f4');
      c.restore();
      // A tail of real wool.
      for (const k of [0, 1, 2]) line(c, [[-96, cy - 6], [-140 - k * 6, cy + 4 + k * 12], [-138 + k * 10, cy + 56 + Math.sin(p.t * TAU + k) * 8]], 13 - k * 2, k % 2 ? '#7a4a2c' : '#8a5a34');
    },
    body: (c, p, r) => {
      const wild = p.phase > 1;
      gouache(c, () => blobPath(c, [[-104, -14], [-60, -40], [20, -36], [78, -30], [92, 22], [50, 58], [-50, 58], [-102, 30]]), '#eef2f4', { line: 8, shade: 0.2, dx: -12, dy: -12 });
      for (const [x, y, q] of [[-74, 4, 15], [-46, 30, 12], [-26, -14, 11], [60, 26, 12], [-86, 26, 8]] as const) dot(c, x, y, q, q * 0.86, 'rgba(120,136,152,.5)');
      gouache(c, () => blobPath(c, [[-44, -46], [26, -46], [34, 6], [14, 26], [-30, 26], [-50, 4]]), '#c8412f', { line: 6, dx: -6, dy: -7 });
      line(c, [[-38, 14], [22, 14]], 5, '#f2c230');
      const reach = p.mouth === 'roar' ? 14 : 0;
      gouache(c, () => blobPath(c, [[34, 10], [40, -62], [58, -124], [94, -132], [112, -96], [104, -30], [88, 26]]), '#eef2f4', { line: 8, shade: 0.2, dx: -9, dy: -9 });
      gouache(c, () => blobPath(c, [[58, -122], [84, -152], [126 + reach, -128], [172 + reach, -88], [170 + reach, -58], [136 + reach, -54], [102, -74], [72, -80]]), '#eef2f4', { line: 8, shade: 0.16, dx: -8, dy: -9 });
      gouache(c, () => blobPath(c, [[138 + reach, -96], [174 + reach, -88], [174 + reach, -56], [142 + reach, -52]]), '#f0b9a8', { line: 5 });
      dot(c, 162 + reach, -82, 4, 6, INK);
      if (p.mouth === 'roar' || p.mouth === 'teeth') grin(c, 146 + reach, -60, 25, 16, 6, false);
      else line(c, [[128 + reach, -62], [146 + reach, -56], [162 + reach, -62]], 5);
      pieEye(c, 104, -114, 14, 20, p.eye, p.look, 0.3);
      for (const x of [66, 88]) gouache(c, poly(c, [[x - 10, -142], [x + 2, -178], [x + 14, -142]]), '#eef2f4', { line: 6 });
      for (let i = 0; i < 7; i++) blob(c, round(66 - i * 6, -148 + i * 22, 20, 17, r, 0.06), i % 2 ? '#7a4a2c' : '#8a5a34', { line: 5, dx: -4, dy: -4 });
      // Bridle and bells, and a fairground plume when she gets going.
      line(c, [[92, -146], [122, -108], [118, -74]], 7, '#c8412f');
      line(c, [[118, -76], [60, -34], [20, -30]], 6, '#c8412f');
      blob(c, round(120, -106, 7, 7, r), '#f2c230', { line: 3.5 });
      if (wild) for (const [k, color] of [[0, '#c8412f'], [1, '#f2c230'], [2, '#2f9c95']] as const) line(c, [[80, -158], [56 - k * 8, -204 + k * 6], [18 - k * 4, -196 + k * 20 + Math.sin(p.t * TAU) * 8]], 14, color);
    },
  },

  // ================================================================ Easter eggs
  bunny: {
    size: 0.62, armless: true, upright: true,
    behind: (c, p, _cy, r) => {
      const wild = p.phase > 1;
      for (const s of [-1, 1]) blob(c, round(s * 48, -10, 44, 20, r, 0.03), wild ? '#e8d6d6' : '#f3ead9', { line: 7, dx: -5, dy: -5 });
      blob(c, round(-96, -56, 32, 30, r, 0.08), '#fffaf0', { line: 7, dx: -5, dy: -5 });
    },
    body: (c, p, r) => {
      const wild = p.phase > 1;
      const fur = wild ? '#e8d6d6' : '#f3ead9';
      const twitch = Math.sin(p.t * TAU * 2) * (p.busy ? 8 : 3);
      for (const s of [-1, 1]) {
        const back = wild ? -0.5 : 0;
        gouache(c, () => blobPath(c, [[s * 20 + 6, -60], [s * 34 + back * 60 + twitch, -170], [s * 58 + back * 80 + twitch, -190], [s * 74 + back * 70 + twitch, -150], [s * 56 + 8, -56]]), fur, { line: 7, dx: -6, dy: -5 });
        line(c, [[s * 36 + 8, -76], [s * 48 + back * 50 + twitch, -128], [s * 56 + back * 70 + twitch, -160]], 13, '#f0a9bd');
      }
      gouache(c, () => blobPath(c, round(0, 6, 98, 92, pen(6), 0.035, 20)), fur, { line: 8, shade: 0.2, dx: -13, dy: -13 });
      blob(c, round(12, 56, 52, 36, r, 0.04), '#fffaf0', { line: 0, shade: 0 });
      if (!wild) {
        // Two dots, a nose, and no reason at all to worry.
        for (const x of [-18, 44]) {
          if (p.eye === 'cross' || p.eye === 'shut') pieEye(c, x, -8, 11, 13, p.eye);
          else {
            dot(c, x, -8, 11, 14, INK);
            dot(c, x - 4, -13, 4, 5, '#fff');
          }
        }
        for (const x of [-42, 68]) dot(c, x, 18, 14, 9, 'rgba(240,120,150,.45)');
        blob(c, [[4, 10], [22, 10], [13, 20]], '#f0819c', { line: 3.5, shade: 0 });
        line(c, [[13, 20], [6, 30], [-4, 27]], 4);
        line(c, [[13, 20], [20, 30], [30, 27]], 4);
      } else {
        for (const [x, lean] of [[-20, -0.45], [48, 0.45]] as const) {
          pieEye(c, x, -16, 24, 28, p.eye, p.look, lean);
          if (p.eye === 'angry' || p.eye === 'wide') dot(c, x + p.look[0] * 9, -16 + p.look[1] * 9, 7, 10, '#d8242f');
        }
        grin(c, 14, 30, 64, p.mouth === 'roar' ? 54 : 38, 11, p.mouth === 'roar');
        for (const x of [0, 28]) gouache(c, poly(c, [[x - 12, 20], [x + 12, 20], [x + 8, 62], [x - 8, 62]]), '#fffaf0', { line: 5, shade: 0.1 });
      }
    },
  },

  enough: {
    size: 0.88, limb: '#d9b98c', shoulder: 78, upright: true,
    behind: (c, p, cy) => {
      // Still on the stand, but walking it.
      const s = Math.sin(p.t * TAU) * 12;
      tube(c, [[0, cy + 70], [0, -40]], 14, '#c58a4a');
      for (const k of [-1, 1]) tube(c, [[0, -44], [k * 52 + s * k, -6]], 13, '#c58a4a');
      tube(c, [[0, -44], [s, -2]], 13, '#a8713d');
    },
    body: (c, p, r) => {
      const wild = p.phase > 1;
      gouache(c, () => blobPath(c, [[-50, 84], [-44, 34], [-82, -10], [-66, -48], [0, -58], [66, -48], [82, -10], [44, 34], [50, 84], [0, 96]]), '#d9b98c', { line: 8, shade: 0.24, dx: -11, dy: -11 });
      for (const [q, color] of [[40, '#c8412f'], [27, '#fff3cf'], [14, '#c8412f']] as const) blob(c, round(2, 2, q, q, r, 0.01), color, { line: 4.5, shade: 0 });
      // Every blow you ever landed, mended and remembered.
      crossStitch(c, [[-52, -18], [50, -26], [-26, 58], [30, 62]], '#7a4a2c');
      if (wild) for (const [x, y] of [[-70, 4], [62, 24]] as const) blob(c, [[x, y], [x + 16, y - 10], [x + 24, y + 6], [x + 8, y + 14]], '#fff3d6', { line: 4, shade: 0 });
      gouache(c, () => blobPath(c, round(4, -104, 64, 58, pen(5), 0.02, 16)), '#efe0bd', { line: 8, shade: 0.2, dx: -9, dy: -10 });
      face(c, p, 14, -114, 0.84, { teeth: 8, mouthY: 42 });
      // Sweatband with loose ends, and a pincushion bobble.
      gouache(c, () => blobPath(c, [[-60, -124], [4, -146], [66, -126], [66, -144], [4, -166], [-60, -142]]), '#c8412f', { line: 6, dx: -4, dy: -5 });
      const f = Math.sin(p.t * TAU) * 9;
      for (const k of [0, 14]) line(c, [[-58, -132], [-92, -126 + k + f], [-118, -112 + k * 1.6 - f]], 10, '#c8412f');
      blob(c, round(4, -172, 18, 14, r), '#2f7f7a', { line: 6 });
    },
    held: (c, tint, r) => {
      // A needle, a mallet and a hook tied together: whatever you brought, he has been hit with it.
      line(c, [[-40, 0], [120, 0]], 16);
      line(c, [[-40, 0], [120, 0]], 8, '#c58a4a');
      gouache(c, () => blobPath(c, round(132, 0, 30, 42, r, 0.01)), tint ?? '#2f9c95', { line: 7, dx: -5, dy: -7 });
      for (const [x, y] of [[126, -12], [140, -12], [126, 12], [140, 12]] as const) dot(c, x, y, 4, 5, INK);
      gouache(c, poly(c, [[156, -7], [206, 0], [156, 7]]), tint ?? '#dfe6e4', { line: 5 });
      for (const x of [70, 84]) line(c, [[x, -10], [x + 6, 10]], 6, '#c8412f');
    },
  },
};
