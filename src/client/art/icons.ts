import type { CharmId, ItemId } from '../../sim/data.ts';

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
  bosun: (c) => {
    o(c, 0, 0, 34, '#2f4769');
    o(c, 0, 0, 25, '#d9b252', 4);
    p(c, 'M0-16V16M-9-9H9M-15 4Q-12 17 0 17T15 4', null);
  },
  chilli: (c) => {
    p(c, 'M-22-20C2-34 26-16 22 8C20 28 4 38-14 36C0 26 4 14-4 4C-12-4-24-6-22-20Z', '#d8321f');
    p(c, 'M-22-18Q-14-26-6-24M-18-24Q-22-36-32-36', null, 7);
  },
  pearl: (c) => {
    p(c, 'M-36 6Q-30-30 0-30T36 6Q18 30 0 30T-36 6Z', '#b7a1cf');
    p(c, 'M-22-18L-8 4M0-28V2M22-18L8 4', null, 3);
    o(c, 0, 12, 15, '#3a3550');
    p(c, 'M-6 8Q-4 2 2 2', null, 3);
  },
  evergreen: (c) => {
    p(c, 'M0 38C-26 34-28 4 0-8C28 4 26 34 0 38Z', '#8a5a2c');
    p(c, 'M0-8C-4-30-24-34-34-30C-32-14-16-6 0-8ZM0-8C4-34 22-40 36-34C34-16 18-6 0-8Z', '#6fa650');
  },
  moonbeam: (c) => {
    p(c, 'M10-36A37 37 0 1 0 34 18A30 30 0 1 1 10-36Z', '#f6e3a1');
    p(c, 'M22-22l4 9l9 4l-9 4l-4 9l-4-9l-9-4l9-4z', '#fffdf0', 3);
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
  ICONS[id](c);
  c.restore();
}
