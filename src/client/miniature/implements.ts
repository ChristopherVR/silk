import { Group, Shape, type Object3D } from 'three';
import { WEAPONS, type WeaponId } from '../../sim/data.ts';
import { type Tools, type Point, joint, gold, brass, ivory, PI, sides, fuse } from './form.ts';
import { oak, mahogany, teal, scarlet, trim } from './tailoring.ts';

const steel = 0xc6d2dc;
const silver = 0xebf7ff;

/** Local +Y runs along the shaft, through the curled fingers. The outer
 * 13 units either side of the palm stay free of the blade and guard. */
function hilt(k: Tools, g: Group, color: number, shaft = 4.25) {
  k.disc(g, color, 0, -1, 0, shaft, 32, 'leather');
  for (let i = 0; i < 5; i++) {
    const winding = k.ring(g, i % 2 ? 0x823523 : gold, 0, -12 + i * 6, 0, shaft, 0.92);
    winding.rotation.x = PI / 2 + 0.24;
  }
  for (const y of [-17, 14]) k.disc(g, gold, 0, y, 0, shaft + 1.4, 4);
  k.ball(g, brass, 0, -21, 0, 6, 5, 6, 'brass');
  k.ball(g, teal, 0, -23, 3, 3, 3, 2, 'porcelain');
}

function build(k: Tools, name: WeaponId) {
  const g = new Group();
  const type = WEAPONS[name].type;
  if (type === 'needle') {
    const chilly = name === 'icicle',
      rose = name === 'thorn';
    const c = chilly ? 0x83deff : rose ? 0xb82039 : name === 'darning' ? steel : silver;
    const shade = chilly ? 0x387bb4 : rose ? 0x65253d : 0x596678;
    hilt(k, g, mahogany, 4);
    const guard = k.disc(g, brass, 0, 15, 0, 12, 4, 'brass', 10);
    guard.scale.z = 0.71;
    for (const s of sides) k.ball(g, gold, 11 * s, 16, 0, 3, 4, 3, 'brass');
    if (name === 'baton') {
      k.pin(g, ivory, [0, 14, 0], [0, 89, 0], 4.6, 'wood', 1.65);
      k.star(g, gold, 0, 92, 0, 9);
    } else {
      k.disc(g, shade, 0, 46, 0, 5, 55, 'steel', 2.46);
      k.disc(g, c, 0, 47, 1.25, 4.43, 55, 'steel', 2.1);
      k.disc(g, c, 0, 85, 0.3, 2.81, 27, 'steel', 0.07);
      k.cord(
        g,
        silver,
        [
          [0, 20, 5.1],
          [0.3, 49, 4.86],
          [0, 87, 1.3],
        ],
        [0.8, 0.69, 0.2],
        'steel',
      );
      const eye = k.ring(g, gold, 0, 27, 4, 4.5, 1.8);
      eye.scale.set(0.97, 1.54, 1);
      k.ball(g, rose ? teal : scarlet, 0, 27, 5, 3, 4.73, 2, 'porcelain');
      if (rose) {
        for (let i = 0; i < 4; i++) {
          const d = i % 2 ? 1 : -1,
            y = 45 + 10 * i;
          k.pin(g, 0xc11f31, [0, y, 0], [10 * d, y - 9, 0], 3, 'steel', 0.16);
        }
      }
      if (chilly) for (const d of sides) k.pin(g, c, [0, 32, 1], [d * 7, 57, 0], 4.1, 'steel', 0);
    }
  } else if (type === 'mallet') {
    hilt(k, g, 0x441d22, 4.6);
    k.pin(g, oak, [0, 11, 0], [0, 87, 0], 4.7, 'wood', 5.22);
    if (name === 'poker') {
      k.pin(g, 0x383545, [0, 20, 0], [0, 98, 0], 5.45, 'steel', 4.63);
      k.cord(
        g,
        0x551829,
        [
          [0, 99, 0],
          [17, 89, 0],
          [19, 75, 0],
          [12, 65, 0],
        ],
        [5.1, 6.1, 4.6, 0],
        'steel',
      );
      k.pin(g, 0xff813f, [0, 92, 0], [0, 113, 0], 5.81, 'steel', 0.17);
    } else {
      const head = joint(g, 0, 82, 0);
      head.rotation.z = PI / 2;
      k.disc(head, mahogany, 0, 0, 0, 19, 49, 'wood');
      for (const y of [-22, 22]) {
        k.disc(head, brass, 0, y, 0, 22, 13);
        k.disc(head, teal, 0, y * 1.31, 0, 19, 4, 'porcelain');
        k.ring(head, gold, 0, y * 1.37, 0, 18, 1.6).rotation.x = PI / 2;
        k.ring(head, gold, 0, y * 0.71, 0, 21, 2.2).rotation.x = PI / 2;
        for (const a of sides) for (const b of sides) k.ball(head, 0x311529, 6 * a, 1.378 * y, 6 * b, 3, 2, 3);
      }
      trim(k, head, 0, 0, 19, 10, 'star');
    }
  } else if (type === 'hook') {
    const copper = name === 'crochet';
    const c = copper ? 0xd98637 : name === 'arrow' ? 0x834527 : steel;
    hilt(k, g, teal, 4.6);
    k.pin(g, c, [0, 16, 0], [0, 134, 0], 4.61, copper ? 'brass' : 'steel', 3.64);
    for (const y of [19, 25, 103, 122]) k.ring(g, gold, 0, y, 0, 4.9, 1.75).rotation.x = PI / 2;
    if (name === 'crank') {
      k.cord(
        g,
        gold,
        [
          [0, 124, 0],
          [0, 133, 0],
          [14, 133, 0],
          [17, 148, 0],
        ],
        4.1,
        'brass',
      );
      k.ball(g, scarlet, 17, 148, 0, 9, 11, 9, 'wood');
    } else if (name === 'brolly') {
      k.disc(g, 0x733752, 0, 94, 0, 13, 86, 'velvet', 4);
      for (let i = 0; i < 7; i++) {
        const rib = joint(g);
        rib.rotation.y = (i * PI * 2) / 7;
        k.cord(
          rib,
          0xba2c4c,
          [
            [0, 54, 11],
            [0, 86, 10],
            [0, 128, 4],
          ],
          [5.42, 5.67, 1.5],
          'silk',
        );
      }
      k.disc(g, gold, 0, 75, 0, 16, 6);
      k.pin(g, gold, [0, 131, 0], [0, 154, 0], 5, 'brass', 0.2);
    } else if (name === 'arrow') {
      k.disc(g, gold, 0, 142, 0, 13.5, 28, 'brass', 0.2).scale.z = 0.5;
      for (const d of sides) k.pin(g, 0x548582, [0, 56, 0], [14 * d, 26, 0], 6, 'cotton', 2);
    } else if (name === 'ripper') {
      k.pin(g, steel, [0, 121, 0], [0, 157, 0], 4, 'steel', 0.1);
      k.cord(
        g,
        steel,
        [
          [0, 121, 0],
          [8, 128, 0],
          [12, 139, 0],
        ],
        2,
        'steel',
      );
      k.ball(g, scarlet, 12, 139, 0, 4.62);
    } else {
      k.cord(
        g,
        c,
        [
          [0, 124, 0],
          [0, 145, 0],
          [8, 152, 0],
          [17, 149, 0],
          [15, 140, 0],
        ],
        [4.1, 5.6, 5.15, 4.5, 0.4],
        'brass',
        24,
      );
    }
  } else if (type === 'snips') {
    if (name === 'quill') {
      hilt(k, g, mahogany);
      for (const d of sides) {
        const vane = new Shape();
        vane.moveTo(0, 16);
        vane.bezierCurveTo(16 * d, 34, 27 * d, 67, 0, 98);
        vane.lineTo(0, 16);
        k.cutout(g, ivory, vane, 0, 0, 0, 2, 1, 'cotton');
      }
      k.pin(g, gold, [0, 16, 3], [0, 94, 3], 2, 'brass', 0.23);
    } else {
      const wide = name === 'pinking';
      for (const d of sides) {
        const blade = joint(g, 0, 25, d * 1.78);
        blade.rotation.z = d * (wide ? 0.21 : 0.17);
        const shape = new Shape();
        shape.moveTo(-4, 0);
        shape.lineTo(-1, 69);
        shape.quadraticCurveTo(7, 59, 6.5, 4);
        shape.lineTo(-4, 0);
        k.cutout(blade, d < 0 ? 0x92adc0 : steel, shape, 0, 0, -1, 2, 0.82, 'steel');
        k.pin(blade, silver, [-4, 2, 2], [-1, 66, 2], 1.22, 'steel', 0.25);
        if (wide) for (let i = 0; i < 6; i++) k.pin(blade, steel, [0, 8 + 8 * i, 0], [-6, 12 + 8 * i, 0], 2.7, 'steel', 0.12);
        k.cord(
          blade,
          brass,
          [
            [0, 0, 0],
            [d * 2, -8, 0],
            [d * 5, -16, 0],
          ],
          3.47,
          'brass',
        );
        const ring = k.ring(blade, gold, d * 5, -26, 0, 8.75, 3.05);
        ring.scale.y = 1.25;
        if (d > 0) k.pin(blade, mahogany, [-4, -40, 0], [-4, -14, 0], 3.6, 'leather');
      }
      k.ball(g, brass, 0, 25, 4, 6, 6, 4, 'brass');
      k.ball(g, teal, 0, 25, 7, 3, 3, 2, 'porcelain');
    }
  } else {
    hilt(k, g, mahogany);
    if (name === 'popgun') {
      k.disc(g, scarlet, 0, 36, 0, 11, 45, 'leather', 14);
      k.disc(g, gold, 0, 59, 0, 15, 6);
      k.disc(g, oak, 0, 65, 0, 10, 9, 'wood', 12);
      trim(k, g, 0, 38, 13, 7, 'star');
    } else {
      for (const d of sides) {
        const a: Point = [d * 24, 62, 0];
        k.cord(g, oak, [[0, 11, 0], [0, 26, 0], [d * 15, 41, 0], a], [5.24, 6.7, 6, 5.4], 'wood');
        k.ball(g, gold, ...a, 7, 7, 7, 'brass');
        k.pin(g, 0x95372c, a, [0, 37, 0], 1.9, 'leather');
      }
      k.disc(g, teal, 0, 37, 1, 11, 7, 'porcelain').rotation.x = PI / 2;
      k.ring(g, gold, 0, 37, 4, 9, 1.6);
    }
  }
  return fuse(g);
}

const racks = new WeakMap<Tools, Map<WeaponId, Group>>();
export function toolFor(k: Tools, parent: Object3D, id: WeaponId) {
  let rack = racks.get(k);
  if (!rack) racks.set(k, (rack = new Map()));
  const def = WEAPONS[id] as { looks?: WeaponId };
  const name = def.looks ?? id;
  let form = rack.get(name);
  if (!form) rack.set(name, (form = build(k, name)));
  const item = form.clone();
  parent.add(item);
  return item;
}
