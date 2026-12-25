import { CHARMS, type CharmDef, type CharmId, type ItemId } from '../../sim/data.ts';
import { drawPicture } from './pictures.ts';

/** Small pictures for the menus, drawn in a box from -42 to 42. */
type Draw = (c: CanvasRenderingContext2D) => void;
const INK = '#1d1410';
const TAU = Math.PI * 2;

/** Fill and ink an SVG path. */
function p(c: CanvasRenderingContext2D, d: string, fill: string | null, width = 5): void {
  const path = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (width) c.stroke(path);
}
function o(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | null, width = 5): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  c.lineWidth = width;
  if (width) c.stroke();
  c.lineWidth = 5;
}

const ICONS: Record<CharmId | Exclude<ItemId, 'pepper'>, Draw> = {
  spare: (c) => {
    o(c, 0, 0, 34, '#d24a3a');
    o(c, 0, 0, 24, null, 3);
    for (const [x, y] of [[-8, -8], [8, -8], [-8, 8], [8, 8]] as const) o(c, x, y, 4, INK, 0);
  },
  beeswax: (c) => {
    for (const [x, y] of [[-17, 10], [17, 10], [0, -18]] as const) p(c, `M${x} ${y - 20}l17 10v20l-17 10l-17-10v-20z`, '#eeb13c');
  },
  hem: (c) => {
    p(c, 'M-36-24H36V14Q18 30 0 14T-36 14Z', '#4a9a94');
    c.setLineDash([8, 6]);
    p(c, 'M-34-10H34', null, 1);
    c.setLineDash([]);
  },
  wing: (c) => {
    p(c, 'M-30 32C-40-10-10-42 34-34C40-6 22 6 4 8C18 22-4 38-30 32Z', '#b9a7b4');
    o(c, 12, -14, 9, '#f3e3b6', 4);
    p(c, 'M-30 32L-4 2', null);
  },
  sequin: (c) => {
    o(c, 0, 0, 33, '#bcd9de');
    p(c, 'M-20 2L4-22M-10 16L18-12', null);
    p(c, 'M22-38l4 10l10 4l-10 4l-4 10l-4-10l-10-4l10-4z', '#fffaf0', 3);
  },
  tooth: (c) => p(c, 'M-24-30Q0-40 24-30Q24 8 4 38Q-20 14-24-30Z', '#fbf3dc'),
  oilcan: (c) => {
    p(c, 'M4-4L36-36', null);
    p(c, 'M-34 34L-22 0H12L24 34Z', '#d9a13a');
    p(c, 'M-14 0V-12H4V0', '#d9a13a');
    p(c, 'M34-22q8 12 0 14q-8-2 0-14z', '#8b5a2b', 3);
  },
  knot: (c) => {
    for (const [w, s] of [[15, INK], [7, '#e8cfa0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(new Path2D('M-36 24C-10 24 24 8 16-14C8-34-22-26-14-4C-6 16 20 22 36 20'));
    }
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.stroke(new Path2D('M-36 24l-6-8M-36 24l-6 8M36 20l6-8M36 20l6 8'));
  },
  medal: (c) => {
    p(c, 'M-20-40H20L10-6H-10Z', '#d24a3a');
    o(c, 0, 14, 23, '#c9ccd0');
    p(c, 'M0 1l4 9l10 1l-8 6l3 10l-9-6l-9 6l3-10l-8-6l10-1z', '#fffaf0', 3);
  },
  ribbon: (c) => {
    p(c, 'M-6 4L-22 38L-10 32L-4 40L4 8ZM6 4L22 38L10 32L4 40L-4 8Z', '#b93a2e');
    p(c, 'M0 0C-14-26-40-26-38 0C-38 20-14 16 0 0C14-26 40-26 38 0C38 20 14 16 0 0Z', '#d24a3a');
    o(c, 0, 0, 8, '#d24a3a');
  },
  spool: (c) => {
    p(c, 'M-20-24H20V24H-20Z', '#4a9a94');
    p(c, 'M-20-10L20-16M-20 4L20-2M-20 18L20 12', null);
    p(c, 'M-30-36H30V-24H-30ZM-30 24H30V36H-30Z', '#d79a57');
  },
  penny: (c) => {
    o(c, 0, 0, 34, '#c77b3f');
    o(c, 0, 0, 25, '#dc9252', 3);
    p(c, 'M0 4C-4-14-22-8-14 2C-24 8-10 20 0 4C10 20 24 8 14 2C22-8 4-14 0 4ZM0 4Q2 14 8 20', '#6a9a4b', 4);
  },
  spring: (c) => {
    for (const [w, s] of [[13, INK], [6, '#c9ccd0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(new Path2D('M-22-34H22L-22-17H22L-22 0H22L-22 17H22L-22 34H22'));
    }
  },
  whistle: (c) => {
    p(c, 'M-14 34V-4Q-14-18 0-18T14-4V34Z', '#d9a13a');
    p(c, 'M-22 24H22V36H-22Z', '#d9a13a');
    p(c, 'M-7 0H7V8H-7Z', INK, 0);
    p(c, 'M0-26q-8-8 0-16M-18-22q-10-6-6-16M18-22q10-6 6-16', null);
  },
  padding: (c) => p(c, 'M-24 24C-46 20-40-8-24-8C-26-34 8-40 14-20C36-26 46 2 30 10C34 32 6 36 0 24C-6 34-20 34-24 24Z', '#fbf3dc'),
  gauze: (c) => {
    p(c, 'M-34 30Q-28-8-30-20L-12-2L0-32L12-2L30-20Q28-8 34 30Z', '#cfd3dd');
    p(c, 'M-30 16H30M-14 2V28M0-10V28M14 2V28', null);
    o(c, 0, -34, 5, '#eeb13c', 3);
  },
  tape: (c) => {
    p(c, 'M6 20H40V32H6Z', '#f2dc94', 4);
    p(c, 'M16 20V26M25 20V26M34 20V26', null, 3);
    o(c, -6, 0, 31, '#c8412f');
    o(c, -6, 0, 18, '#fbf3dc', 4);
    o(c, -6, 0, 4, INK, 0);
  },
  pair: (c) => {
    p(c, 'M4-38H30V2L40 12Q46 26 32 30H16Q0 28 4 12Z', '#5b8fb0');
    p(c, 'M5-26H29', null);
    p(c, 'M-36-34H-10V8L6 18Q14 30 0 34H-18Q-36 32-36 16Z', '#d8694a');
    p(c, 'M-35-22H-11M-35-6H-11', null);
  },
  crust: (c) => {
    p(c, 'M-36 6H36L26 32H-26Z', '#aab4ba');
    p(c, 'M-38 6C-34-24-16-32 0-32S34-24 38 6Z', '#dba254');
    p(c, 'M-12-22L-8-10M0-24V-12M12-22L8-10', null, 4);
  },
  wobble: (c) => {
    p(c, 'M0-36C18-30 34 4 30 22C26 38-26 38-30 22C-34 4-18-30 0-36Z', '#fbf3dc');
    p(c, 'M-31 10Q0 20 31 10Q34 36 0 36T-31 10Z', '#2f9c95');
    o(c, -9, -8, 4, INK, 0);
    o(c, 9, -8, 4, INK, 0);
  },
  slipper: (c) => {
    p(c, 'M-36-4C-34-22-18-24-10-10C2 6 22 4 36 14C44 24 32 32 16 30L-26 28C-38 26-38 8-36-4Z', '#e86f9c');
    p(c, 'M-34-8C-22-14-16-8-10 0', null, 3);
    p(c, 'M-30-14C-20-40 0-40 8-28M-14-12C-4-34 14-32 22-20', null, 4);
  },
  winder: (c) => {
    for (const x of [-15, 15]) {
      o(c, x, -18, 13, null, 13);
      c.strokeStyle = '#e8bd4a';
      o(c, x, -18, 13, null, 6);
      c.strokeStyle = INK;
    }
    p(c, 'M-6-14H6V36H-6Z', '#e8bd4a');
    p(c, 'M6 18H18V30H6', '#e8bd4a');
  },
  tempo: (c) => {
    p(c, 'M-12-34H12L28 34H-28Z', '#9a5a34');
    p(c, 'M-6-22H6L14 16H-14Z', '#f4e7c5', 3);
    p(c, 'M0 20L20-34', null);
    p(c, 'M8-22L20-17L15-6L4-11Z', '#e8bd4a', 4);
  },
  compass: (c) => {
    o(c, 0, 4, 32, '#d9a13a');
    o(c, 0, 4, 23, '#fbf3dc', 4);
    p(c, 'M0-16L7 4L0 24L-7 4Z', '#fffaf0', 3);
    p(c, 'M0-16L7 4H-7Z', '#d8432f', 3);
    p(c, 'M-6-30H6V-38H-6Z', '#d9a13a', 4);
  },
  kitetail: (c) => {
    p(c, 'M10-40L34-14L6 12L-14-18Z', '#5b8fb0');
    p(c, 'M10-40L6 12M-14-18L34-14', null, 3);
    p(c, 'M6 12C-10 16 4 28-10 30S-22 38-34 36', null, 4);
    for (const [x, y] of [[-4, 22], [-20, 33]] as const) p(c, `M${x} ${y}l-9-7v13zM${x} ${y}l9-7v13z`, '#d8432f', 3);
  },
  thorns: (c) => {
    p(c, 'M-16 10C-22-34 22-34 16 10Z', '#6fa35a');
    for (const [x, y] of [[-6, -12], [7, -4], [0, -24], [-7, 2]] as const) p(c, `M${x} ${y}l-6-6M${x} ${y}l6-6`, null, 3);
    p(c, 'M-26 8H26L18 36H-18Z', '#c2623d');
    p(c, 'M-28 4H28V14H-28Z', '#d8794f', 4);
  },
  moonlight: (c) => {
    p(c, 'M-26-18Q-32 34 0 36T26-18Z', '#3a4a7a');
    p(c, 'M-20-34H20V-18H-20Z', '#c9ccd0');
    p(c, 'M8-8A17 17 0 1 0 14 22A14 14 0 0 1 8-8Z', '#fff6c9', 3);
  },
  patchwork: (c) => {
    p(c, 'M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z', '#d24a3a');
    c.save();
    c.clip(new Path2D('M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z'));
    c.fillStyle = '#e3a72f';
    c.fillRect(0, -44, 44, 44);
    c.fillStyle = '#4a9a94';
    c.fillRect(-44, 0, 44, 44);
    c.restore();
    c.setLineDash([6, 5]);
    p(c, 'M0-18V34M-38 0H38', null, 1);
    c.setLineDash([]);
    p(c, 'M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z', null);
  },
  starch: (c) => {
    p(c, 'M-24-26V28Q0 42 24 28V-26Z', '#5f8fb5');
    p(c, 'M-24-12Q0 0 24-12V16Q0 28-24 16Z', '#fbf3dc');
    p(c, 'M-24-26A24 9 0 0 1 24-26A24 9 0 0 1-24-26Z', '#c9ccd0');
    p(c, 'M-10-2L8 14M8-2L-10 14', null);
  },
  sugar: (c) => {
    p(c, 'M-30-12L0-30L30-12V18L0 36L-30 18Z', '#fffaf0');
    p(c, 'M-30-12L0 4L30-12M0 4V36', null);
    for (const [x, y] of [[-17, 10], [-10, 20], [14, 8], [18, 18], [0, -14]] as const) o(c, x, y, 2, '#b7a893', 0);
  },
  patchkit: (c) => {
    p(c, 'M-32-28H32V32H-32Z', '#8a6bb0');
    p(c, 'M-2-28V32M-32 2H32', null);
    c.strokeStyle = '#fbf3dc';
    p(c, 'M0-16V20M-18 2H18', null);
    c.strokeStyle = INK;
    c.setLineDash([7, 6]);
    p(c, 'M-25-21H25V25H-25Z', null);
    c.setLineDash([]);
  },
};

export function drawIcon(c: CanvasRenderingContext2D, id: keyof typeof ICONS): void {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = 'round';
  const looks = (CHARMS[id as CharmId] as CharmDef | undefined)?.looks;
  if (!ICONS[id] && looks?.startsWith('pic:')) drawPicture(c, looks.slice(4), 0, 42, 84, 84);
  else (ICONS[id] ?? ICONS[looks as CharmId] ?? ICONS.spare)(c);
  c.restore();
}
