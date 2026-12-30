import { beat, sat, threadColours, type Motif } from '../stage/plan.ts';
import { INK, line, star, type Ctx } from './ink.ts';
import { detail, picture, storySpool } from './paint.ts';
import { drawFx, drawShot } from './props.ts';

/** One note, one tear. Clip along the same irregular edge from either side. */
function letter(c: Ctx, part: 'letter' | 'strip' | 'whole', hidden: boolean): void {
  c.save();
  if (part === 'strip') c.translate(-29, -48);
  if (part !== 'whole') {
    const low = part === 'strip' ? 110 : -110;
    c.beginPath();
    c.moveTo(-124, low);
    for (let j = 0; j <= 33; j++) c.lineTo(-124 + 8 * j, 43 + Math.sin(j * 2.21) * 2.6);
    c.lineTo(140, low);
    c.closePath();
    c.clip();
  }
  detail(c, 'stationery', -116, -99, 232, 198);
  c.textAlign = 'center';
  c.fillStyle = '#462419';
  c.font = 'italic bold 17px Georgia, serif';
  for (const [i, words] of ['Dear old friend,', 'I’ve gone for new glasses.', 'I’ll be home by', hidden ? '' : 'spring. Do try to rest.'].entries()) c.fillText(words, 0, -24 + i * 28, 184);
  if (hidden) {
    // The last line is folded under. Only the Moth King reveals its face.
    c.fillStyle = '#deac6e40';
    c.fillRect(-111, 43, 222, 44);
    for (let i = 0; i < 10; i++) {
      const x = -78 + 17 * i;
      line(c, [[x, 65], [x + 5, 60], [x + 10, 65]], 1.3, '#a07749');
    }
  }
  c.restore();
}

/** Work from the corner ferrules to the keyhole. Each cord has its own
 * glints, plies and weight while loose. Reverse the pattern at the door. */
function lock(c: Ctx, frame: number): void {
  for (let i = 0; i < 4; i++) {
    const u = sat((frame - 8 * i) / 8);
    const x = i === 0 || i === 3 ? -93 : 93;
    const y = i < 2 ? 78 : -84;
    detail(c, 'ferrule', x - 19, y - 19, 38, 38);
    if (!u) continue;
    const dx = -x * u, dy = -y * u;
    const sag = 5 + (1 - u) * 33;
    c.save();
    c.translate(x, y);
    c.lineCap = 'round';
    for (const [w, ink, offset] of [[16, '#180b18ac', 3], [14, '#31111c', 0], [10, threadColours[i]!, 0], [2.5, '#ffeccc99', -3]] as const) {
      c.beginPath();
      c.moveTo(0, offset);
      c.quadraticCurveTo(dx / 2, dy / 2 + sag + offset, dx, dy + offset);
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.stroke();
    }
    for (let j = 1; j < u * 15; j++) {
      const p = j / (u * 15);
      c.save();
      c.translate(dx * p, dy * p + sag * 2 * p * (1 - p));
      c.rotate(Math.atan2(dy + 2 * sag * (1 - 2 * p), dx));
      line(c, [[-3, 4], [1, -4]], 2.5, '#330f156b');
      line(c, [[0, 4], [4, -4]], 1.6, '#fff5e5a3');
      c.restore();
    }
    if (u < 1) {
      c.save();
      c.translate(dx, dy);
      c.rotate(Math.atan2(dy, dx) + Math.PI / 4);
      detail(c, 'darn', -5, -35, 40, 40);
      c.restore();
      star(c, dx, dy, 9, '#fff4b2', 4);
    }
    c.restore();
  }
  if (frame > 0) {
    const k = beat(frame, 0, 6) + .16 * Math.sin(beat(frame, 27, 5) * Math.PI);
    c.save();
    c.rotate(.09 * Math.sin(frame * .57) * (1 - beat(frame, 27, 5)));
    detail(c, 'fastener', -38 * k, -48 * k, 76 * k, 92 * k);
    c.restore();
  }
}

function lens(c: Ctx): void {
  c.beginPath();
  c.arc(0, 0, 16, 0, 2 * Math.PI);
  c.fillStyle = '#c7e0f646';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = '#fcd162';
  c.lineWidth = 2.5;
  c.stroke();
  line(c, [[-9, -4], [-4, -9]], 2.7, '#ffeed5');
}

function footprint(c: Ctx, i: number): void {
  c.save();
  c.translate(i * 40 - 39, i % 2 ? -8 : 5);
  c.rotate(i % 2 ? -.047 : .34);
  detail(c, 'muddy', -22, -14, 44, 27);
  c.restore();
}

export function drawMotif(c: Ctx, name: Motif, frame: number, colour: string): void {
  switch (name) {
    case 'letter': case 'strip': case 'whole': return letter(c, name, frame === 1);
    case 'lock': return lock(c, frame);
    case 'lens': return lens(c);
    case 'spool': return storySpool(c, colour);
    case 'loom': detail(c, 'flywheel', -102, -102, 204, 204); break;
    case 'open': detail(c, 'daylight', -127, -324, 254, 327); break;
    case 'key': detail(c, 'heartkey', -64, -71, 128, 142); break;
    case 'bubble': return drawShot(c, 'bubble', false, frame);
    case 'steam': {
      const sway = Math.cos(frame * Math.PI / 6);
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(8 * side, 0);
        c.bezierCurveTo(21 * side - sway * 5, -12, -12 * side + sway * 7, -21, 12 * side + sway * 8, -37 + 4 * side);
        c.lineCap = 'round';
        c.lineWidth = 4.2;
        c.strokeStyle = '#fff2cfb4';
        c.stroke();
      }
      break;
    }
    case 'blanket': detail(c, 'cover', -144, -102, 288, 231); break;
    case 'prints':
      for (let i = 0; i < frame; i++) footprint(c, i);
      break;
    case 'crown':
      for (const [w, color] of [[6, '#58211c'], [3, '#f4cf79']] as const) {
        c.beginPath();
        c.ellipse(0, 0, 151, 69, 0, 0, Math.PI * 2);
        c.strokeStyle = color;
        c.lineWidth = w;
        c.stroke();
      }
      break;
    case 'sleep': case 'end': {
      const end = name === 'end';
      c.lineJoin = 'round';
      c.textAlign = 'center';
      c.font = end ? '92px Limelight, Georgia, serif' : '22px Ranchers, sans-serif';
      const words = end ? 'The End' : ['z', 'z z', 'z z Z'][frame]!;
      c.strokeStyle = INK;
      c.lineWidth = end ? 15 : 4;
      c.strokeText(words, 0, 0);
      c.fillStyle = '#fff1c3';
      c.fillText(words, 0, 0);
      break;
    }
    case 'spark':
      for (let j = 0; j < 7; j++) {
        const a = j * 6.283 / 7 + frame * .0748;
        star(c, 66 * Math.cos(a), 66 * Math.sin(a), 6 + 3 * Math.cos(a * 5 + frame / 6), '#fff7b6', 4, a);
      }
      break;
    case 'trail':
      for (let i = 0; i < frame; i++) {
        const x = i * 17 - 183, y = Math.sin(i / 4) * 11;
        line(c, [[x, y], [x + 9, y]], 5.2, '#732b12');
        line(c, [[x, y], [x + 9, y]], 3.6, '#ffdb75');
      }
      break;
    case 'poof': return drawFx(c, 'puff', frame);
    case 'shine': return drawFx(c, 'star', Math.min(frame, 4));
    case 'impact': return drawFx(c, 'pow', Math.min(frame, 4));
    case 'title': picture(c, 'wordmark', 0, 0, 436); break;
  }
}
