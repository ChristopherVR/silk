import type { StrayKind } from '../../sim/types.ts';
import { TAU } from '../../sim/math.ts';
import { disc, fill, ringOf, starAt } from './brush.ts';
import { INK, line, type Ctx, type Pt } from './ink.ts';

type Ring = (c: Ctx, R: number, r: () => number) => void;
const around = (n: number, d: number, at: (x: number, y: number, a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) at(Math.cos((i / n) * TAU) * d, Math.sin((i / n) * TAU) * d, (i / n) * TAU, i);
};
const scatter = (n: number, R: number, r: () => number, at: (x: number, y: number, i: number) => void) => {
  for (let i = 0; i < n; i++) {
    const [a, d] = [r() * TAU, Math.sqrt(r()) * R];
    at(Math.cos(a) * d, Math.sin(a) * d, i);
  }
};
const petal = (c: Ctx, x: number, y: number, rx: number, ry: number, a: number, color: string) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fillStyle = color;
  c.fill();
};

/** What is painted on the floor of each stray's ring. Origin at its middle, facing the camera. */
export const STRAY_RINGS: Record<StrayKind, Ring> = {
  // A clock face big enough to be late on.
  cuckoo: (c, R) => {
    disc(c, 0, 0, R, '#a8713d');
    disc(c, 0, 0, R - 34, '#f7ecd0');
    ringOf(c, 0, 0, R - 34, 9, '#6b3f25');
    ringOf(c, 0, 0, R - 118, 5, '#c8a878', [14, 10]);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '58px Limelight, serif';
    c.fillStyle = '#3b2219';
    ['III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'I', 'II'].forEach((n, i) => {
      c.save();
      c.rotate((i / 12) * TAU);
      c.translate(R - 78, 0);
      c.rotate(Math.PI / 2);
      c.fillText(n, 0, 0);
      c.restore();
    });
    c.textBaseline = 'alphabetic';
    around(60, R - 44, (x, y, _a, i) => disc(c, x, y, i % 5 ? 3 : 7, '#6b3f25'));
    around(8, 90, (x, y, a, i) => petal(c, x, y, 46, 20, a, i % 2 ? '#c8412f' : '#5d8a45'));
    disc(c, 0, 0, 42, '#f2c230');
  },
  // Green baize, chalk marks, a rack waiting.
  eight: (c, R, r) => {
    disc(c, 0, 0, R, '#7a3f22');
    disc(c, 0, 0, R - 30, '#2f7a52');
    around(6, R - 16, (x, y) => disc(c, x, y, 25, '#16100f'));
    scatter(420, R - 40, r, (x, y) => line(c, [[x, y], [x + 7, y + 2]], 2, r() < 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(10,40,24,.2)'));
    line(c, [[-R * 0.45, -R * 0.72], [-R * 0.45, R * 0.72]], 5, 'rgba(240,255,240,.55)');
    c.beginPath();
    c.arc(-R * 0.45, 0, 90, Math.PI / 2, -Math.PI / 2);
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(240,255,240,.55)';
    c.stroke();
    line(c, [[60, 0], [200, -84], [200, 84], [60, 0]], 9, '#d9a560');
    const balls = ['#f2c230', '#5b7fc4', '#c8412f', '#7d6bb0', '#e8902c', '#23202c'];
    let k = 0;
    for (let row = 0; row < 3; row++) for (let j = 0; j <= row; j++) {
      const [x, y] = [98 + row * 38, (j - row / 2) * 43];
      disc(c, x, y, 20, INK);
      disc(c, x, y, 17, balls[k++]!);
      disc(c, x - 5, y - 5, 5, 'rgba(255,255,255,.7)');
    }
  },
  // One stripe short of a rug.
  oddsock: (c, R) => {
    const colors = ['#d8432f', '#f4e7c5', '#2f7f7a', '#f4e7c5'];
    for (let q = R, i = 0; q > 10; q -= 46, i++) {
      disc(c, 0, 0, q, colors[i % 4]!);
      ringOf(c, 0, 0, q - 7, 4, 'rgba(70,30,30,.28)', [12, 9]);
    }
    // The other footprint, left empty.
    c.setLineDash([16, 12]);
    c.lineWidth = 8;
    c.strokeStyle = '#3b2219';
    c.beginPath();
    c.moveTo(-34, -124);
    c.lineTo(34, -124);
    c.lineTo(34, 20);
    c.quadraticCurveTo(120, 34, 116, 78);
    c.quadraticCurveTo(100, 112, -10, 104);
    c.quadraticCurveTo(-44, 90, -34, -124);
    c.stroke();
    c.setLineDash([]);
  },
  // A doily and a great deal of plate.
  wobble: (c, R, r) => {
    disc(c, 0, 0, R, '#d9e4ea');
    ringOf(c, 0, 0, R - 18, 12, '#5b7fc4');
    ringOf(c, 0, 0, R - 44, 5, '#d9b252');
    disc(c, 0, 0, R - 92, '#fffaf0');
    around(26, R - 92, (x, y) => disc(c, x, y, 26, '#fffaf0'));
    around(26, R - 90, (x, y) => disc(c, x, y, 9, '#d9e4ea'));
    for (const q of [R - 140, R - 210]) around(18, q, (x, y, a) => petal(c, x, y, 20, 8, a, '#d9c8cf'));
    around(5, 62, (x, y, a) => petal(c, x, y, 42, 24, a, '#f4b9c8'));
    disc(c, 0, 0, 24, '#d8242f');
    scatter(16, R - 60, r, (x, y) => petal(c, x, y, 9 + r() * 12, 6 + r() * 7, r() * 3, 'rgba(184,32,60,.6)'));
  },
  // Bare boards, dust, and lost things.
  underbed: (c, R, r) => {
    disc(c, 0, 0, R, '#4c3f5c');
    for (let y = -R; y < R; y += 74) {
      fill(c, (Math.round(y / 74) & 1) ? '#564867' : '#483b58', -R, y, R * 2, 70);
      line(c, [[-R, y], [R, y]], 5, 'rgba(18,10,26,.6)');
    }
    // Moonlight, only as far as the edge of the blanket.
    const g = c.createLinearGradient(0, R, 0, -R * 0.2);
    g.addColorStop(0, 'rgba(190,205,255,.4)');
    g.addColorStop(1, 'rgba(190,205,255,0)');
    c.fillStyle = g;
    c.fillRect(-R, -R, R * 2, R * 2);
    scatter(26, R - 30, r, (x, y) => {
      for (let k = 0; k < 4; k++) disc(c, x + r() * 26, y + r() * 18, 9 + r() * 11, 'rgba(185,168,189,.28)');
    });
    for (const [x, y, color] of [[-170, 90, '#c8412f'], [150, 170, '#f2c230'], [190, -110, '#5b7fc4']] as const) {
      disc(c, x, y, 25, INK);
      disc(c, x, y, 20, color);
      disc(c, x - 7, y - 7, 5, 'rgba(255,255,255,.6)');
    }
    around(2, 34, (x) => {
      petal(c, x, -40, 21, 28, 0, 'rgba(255,226,122,.35)');
      petal(c, x, -36, 7, 17, 0, 'rgba(20,12,30,.6)');
    });
  },
  // The wheel of what is going to happen.
  fortune: (c, R) => {
    disc(c, 0, 0, R, '#2c2a58');
    const colors = ['#8f2f3c', '#3a7d86', '#7d2f6b', '#c98a2e'];
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, R - 40, (i / 12) * TAU, ((i + 1) / 12) * TAU);
      c.closePath();
      c.fillStyle = colors[i % 4]!;
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = '#d9b252';
      c.stroke();
    }
    around(24, R - 20, (x, y, _a, i) => disc(c, x, y, 9, i % 2 ? '#f2c230' : '#fff3cf'));
    around(12, R - 100, (x, y, a, i) => {
      const [cx, cy] = [x * Math.cos(0.26) - y * Math.sin(0.26), x * Math.sin(0.26) + y * Math.cos(0.26)];
      if (i % 3 === 0) starAt(c, cx, cy, 30, '#fff3cf');
      else if (i % 3 === 1) {
        disc(c, cx, cy, 25, '#fff3cf');
        disc(c, cx + 11, cy - 5, 22, colors[i % 4]!);
      } else {
        petal(c, cx, cy, 30, 17, a + 0.26, '#fff3cf');
        disc(c, cx, cy, 10, '#2c2a58');
      }
    });
    disc(c, 0, 0, 100, '#d9b252');
    disc(c, 0, 0, 86, '#2c2a58');
    starAt(c, 0, 0, 72, '#f2c230');
  },
  // A village green with a pond in it, and everything else is goose's.
  goose: (c, R, r) => {
    disc(c, 0, 0, R, '#7fae5a');
    scatter(260, R - 12, r, (x, y) => line(c, [[x, y], [x + 4, y - 14]], 4, r() < 0.5 ? '#94c26a' : '#668f45'));
    petal(c, 30, 20, 176, 124, 0.2, '#5a8a48');
    petal(c, 30, 20, 164, 112, 0.2, '#7fc3d8');
    for (const [x, y, q] of [[0, 0, 40], [70, 46, 56], [-50, 40, 28]] as const) {
      c.beginPath();
      c.ellipse(x, y, q, q * 0.55, 0.2, 0, TAU);
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(255,255,255,.6)';
      c.stroke();
    }
    scatter(22, R - 30, r, (x, y) => {
      if (Math.hypot(x - 30, y - 20) < 180) return;
      around(5, 9, (px, py) => disc(c, x + px, y + py, 6, '#fffaf0'));
      disc(c, x, y, 5, '#f2c230');
    });
    // Footprints. All of them hers.
    for (let i = 0; i < 9; i++) {
      const a = 2.2 + i * 0.32;
      const [x, y] = [Math.cos(a) * (R - 70 - (i % 2) * 30), Math.sin(a) * (R - 70 - (i % 2) * 30)];
      for (const k of [-0.5, 0, 0.5]) line(c, [[x, y], [x + Math.cos(a + 1.57 + k) * 24, y + Math.sin(a + 1.57 + k) * 24]], 6, 'rgba(70,60,30,.55)');
    }
  },
  // Cobbles in the rain.
  brolly: (c, R, r) => {
    disc(c, 0, 0, R, '#4d5866');
    for (let q = R - 20, k = 0; q > 20; q -= 38, k++) {
      const n = Math.max(4, Math.round((q * TAU) / 62));
      for (let i = 0; i < n; i++) petal(c, Math.cos(((i + (k % 2) / 2) / n) * TAU) * q, Math.sin(((i + (k % 2) / 2) / n) * TAU) * q, 27, 16, ((i + (k % 2) / 2) / n) * TAU + Math.PI / 2, ['#75828f', '#68747f', '#84909a'][Math.floor(r() * 3)]!);
    }
    for (const [x, y, q] of [[-130, 60, 92], [140, -90, 74], [90, 150, 58]] as const) {
      petal(c, x, y, q, q * 0.55, 0, 'rgba(150,205,230,.62)');
      for (const s of [0.4, 0.7]) {
        c.beginPath();
        c.ellipse(x + 8, y, q * s, q * 0.55 * s, 0, 0, TAU);
        c.lineWidth = 4;
        c.strokeStyle = 'rgba(255,255,255,.55)';
        c.stroke();
      }
    }
  },

  // ---------------------------------------------------------------- behind the cracks
  tape: (c, R) => {
    // A cutting mat.
    disc(c, 0, 0, R, '#2a6f63');
    for (let i = -8; i <= 8; i++) {
      line(c, [[i * 46, -R], [i * 46, R]], i % 4 ? 2.5 : 5, 'rgba(235,255,240,.38)');
      line(c, [[-R, i * 46], [R, i * 46]], i % 4 ? 2.5 : 5, 'rgba(235,255,240,.38)');
    }
    for (const a of [0.785, -0.785]) line(c, [[-Math.cos(a) * R, -Math.sin(a) * R], [Math.cos(a) * R, Math.sin(a) * R]], 4, 'rgba(255,240,170,.5)');
    c.font = '34px Ranchers, sans-serif';
    c.textAlign = 'left';
    c.fillStyle = 'rgba(255,240,170,.75)';
    for (let i = -6; i <= 6; i += 2) c.fillText(String(i + 7), i * 46 + 6, -6);
    ringOf(c, 0, 0, R - 26, 30, '#f2d67a');
    around(72, R - 26, (x, y, a, i) => line(c, [[x + Math.cos(a) * 14, y + Math.sin(a) * 14], [x - Math.cos(a) * (i % 4 ? 0 : 10), y - Math.sin(a) * (i % 4 ? 0 : 10)]], 3, '#3b2219'));
  },
  soak: (c, R, r) => {
    // The scullery drain, and all it could not swallow.
    disc(c, 0, 0, R, '#d6dfdc');
    const n = 58;
    for (let y = -7; y < 7; y++) for (let x = -7; x < 7; x++) fill(c, (x + y) & 1 ? '#c3d2d2' : '#e8eeea', x * n + 2, y * n + 2, n - 4, n - 4);
    petal(c, 0, 0, R * 0.8, R * 0.66, 0.3, 'rgba(120,190,215,.5)');
    petal(c, 10, 0, R * 0.55, R * 0.46, 0.3, 'rgba(90,165,200,.5)');
    disc(c, 0, 0, 76, INK);
    disc(c, 0, 0, 68, '#9aa6aa');
    around(8, 40, (x, y) => disc(c, x, y, 11, '#26232e'));
    scatter(34, R - 20, r, (x, y) => ringOf(c, x, y, 7 + r() * 18, 3.5, 'rgba(255,255,255,.75)'));
  },
  cheese: (c, R, r) => {
    // A board, a cloth and the scene of several crimes.
    disc(c, 0, 0, R, '#7a2f3a');
    for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) if ((i + j) & 1) fill(c, 'rgba(255,240,220,.16)', i * 68, j * 68, 68, 68);
    disc(c, 0, 0, R - 84, '#b9793f');
    for (let q = R - 104; q > 20; q -= 36) ringOf(c, 0, 0, q, 5, 'rgba(90,46,16,.35)', [60, 22]);
    scatter(30, R - 110, r, (x, y) => {
      const s = 9 + r() * 13;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + s * 1.6, y + s * 0.4);
      c.lineTo(x + s * 0.4, y + s);
      c.closePath();
      c.fillStyle = r() < 0.6 ? '#f2d58a' : '#5f86a8';
      c.fill();
    });
    for (const [x, y] of [[-150, -110], [150, 120]] as const) {
      fill(c, '#e8c98a', x - 44, y - 44, 88, 88);
      for (const k of [-24, 0, 24]) for (const j of [-24, 0, 24]) disc(c, x + k, y + j, 5, '#a8713d');
    }
  },
  dapple: (c, R, r) => {
    // A worn track round and round a nursery rug.
    disc(c, 0, 0, R, '#e6c98a');
    ringOf(c, 0, 0, R - 74, 100, '#c79a5c');
    for (let i = 0; i < 130; i++) {
      const [a, d] = [r() * TAU, R - 74 + (r() - 0.5) * 90];
      ringOf(c, Math.cos(a) * d, Math.sin(a) * d, 9, 4, 'rgba(110,70,30,.35)', [18, 40]);
    }
    disc(c, 0, 0, R - 136, '#5b7fa8');
    ringOf(c, 0, 0, R - 154, 9, '#fff3cf', [22, 14]);
    const shoe = (q: number, w: number, color: string) => {
      c.beginPath();
      c.arc(0, 0, q, Math.PI * 0.75, Math.PI * 0.25);
      c.lineWidth = w;
      c.lineCap = 'round';
      c.strokeStyle = color;
      c.stroke();
    };
    shoe(92, 58, INK);
    shoe(92, 44, '#c8ccd0');
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.8 + (i / 6) * Math.PI * 1.4;
      disc(c, Math.cos(a) * 92, Math.sin(a) * 92, 8, INK);
    }
  },

  // ---------------------------------------------------------------- Easter eggs
  bunny: (c, R, r) => {
    // A perfectly ordinary meadow, if you do not look at what is in the grass.
    disc(c, 0, 0, R, '#93c47a');
    scatter(240, R - 10, r, (x, y) => line(c, [[x, y], [x + 5, y - 15]], 4, r() < 0.5 ? '#a9d68c' : '#7aa862'));
    scatter(20, R - 30, r, (x, y, i) => {
      if (i % 4 === 0) {
        // Weapons, mostly. Of previous visitors.
        c.save();
        c.translate(x, y);
        c.rotate(r() * TAU);
        line(c, [[-28, 0], [34, 0]], 9, INK);
        line(c, [[-28, 0], [34, 0]], 4, '#c8ccd0');
        line(c, [[-14, -12], [-14, 12]], 8, INK);
        c.restore();
        return;
      }
      around(5, 10, (px, py) => disc(c, x + px, y + py, 7, i % 2 ? '#f0a9bd' : '#fffaf0'));
      disc(c, x, y, 5, '#f2c230');
    });
    disc(c, 0, -30, 62, '#6b4a2e');
    disc(c, 0, -26, 50, '#2a1a14');
  },
  enough: (c, R) => {
    // A target, seen from the target's side.
    const colors = ['#c8412f', '#fff3cf'];
    for (let i = 0, q = R; q > 24; q -= (R - 24) / 6, i++) disc(c, 0, 0, q, colors[i % 2]!);
    around(28, R - 12, (x, y) => disc(c, x, y, 5, '#7a4a2c'));
    const marks: Pt[] = [[-150, -80], [120, -150], [190, 60], [-70, 160], [40, -60], [-210, 70]];
    for (const [x, y] of marks) {
      line(c, [[x - 15, y - 15], [x + 15, y + 15]], 8, '#3b2219');
      line(c, [[x + 15, y - 15], [x - 15, y + 15]], 8, '#3b2219');
    }
  },
};
