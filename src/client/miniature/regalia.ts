import { Shape, type Group } from 'three';
import { type Tools, gold, brass, ivory, PI, joint, fuse, sides } from './form.ts';
import { mahogany, oak, scarlet } from './tailoring.ts';
import { mount } from './combat.ts';
import type { Hand } from './features.ts';

export type KeeperName = 'mangle' | 'kettle' | 'jack' | 'mothking';

/** Long axes point along +Y, in the same coordinates as hero equipment.
 * The silhouette and contact edge come from the original attack cels. */
export function regalia(k: Tools, hand: Hand, who: KeeperName, pink: boolean) {
  const g = joint(hand.grip);
  const colour = (tint: number) => (pink ? 0xff639d : tint);
  const style = pink ? 'glow' : 'brass';
  const metal = pink ? 'glow' : 'steel';
  const shaft = (tone: number, y: number, end: number) => {
    k.disc(g, colour(tone), 0, (y + end) / 2, 0, 7, end - y, style);
    k.disc(g, who === 'mangle' ? mahogany : 0x5c243d, 0, 0, 0, 9.5, 51, 'leather');
    for (let i = -3; i <= 3; i++) k.ring(g, brass, 0, 7 * i, 0, 9.27, 1.2, 'brass').rotation.x = PI / 2 - 0.14;
    for (const sign of sides) k.disc(g, gold, 0, sign * 27, 0, 12, 6);
    k.ball(g, colour(gold), 0, y, 0, 10, 8, 10, style);
  };
  switch (who) {
    case 'mangle':
      paddle(k, g, pink);
      shaft(oak, -35, 69);
      break;
    case 'kettle': {
      shaft(0xaac2dc, -43, 109);
      const bowl = joint(g, 0, 138, 0);
      bowl.rotation.x = 1.07;
      k.lathe(
        bowl,
        colour(0xb3bfcc),
        0,
        0,
        0,
        [
          [0, -23],
          [17, -21],
          [27, -14],
          [32, 0],
          [31, 7],
          [28, 7],
          [25, 1],
          [23, -9],
          [0, -19],
        ],
        metal,
        32,
      );
      k.ring(bowl, colour(gold), 0, 6, 0, 30, 2.56, style).rotation.x = PI / 2;
      k.disc(bowl, pink ? 0xffe9f3 : 0xdc4a22, 0, 3, 0, 28, 4, 'porcelain');
      k.cord(
        bowl,
        pink ? 0xffffff : 0xffbe4a,
        [
          [-18, 5, -5],
          [-9, 5, 8],
          [6, 5, 4],
          [15, 5, -7],
        ],
        2.34,
        'glow',
      );
      for (const d of sides) k.ball(bowl, ivory, 12 * d, 5, -14, 4, 4, 3, 'cotton');
      break;
    }
    case 'jack': {
      shaft(oak, -42, 36);
      for (const d of sides) {
        const slat = joint(g, d * 6, 26, 0);
        slat.rotation.z = -d * 0.085;
        k.box(slat, colour(d === 1 ? 0xffc369 : 0xe29841), 0, 69, 0, 15, 144, 18, 5, pink ? 'glow' : 'wood');
        k.box(slat, colour(0x7f2042), 0, 123, 0, 16, 19, 19, 3, pink ? 'glow' : 'velvet');
        for (const y of [11, 100, 109]) k.box(slat, gold, 0, y, 0, 16, 4, 19, 2, 'brass');
        k.star(slat, gold, 0, 123, 10, 6.8);
        k.pin(slat, 0xffe6a1, [-4, 24, 9], [-4, 93, 9], 0.87, 'glow');
      }
      break;
    }
    case 'mothking': {
      shaft(gold, -60, 124);
      k.ball(g, scarlet, 0, -60, 1, 9, 9, 9, 'porcelain');
      k.lathe(
        g,
        colour(gold),
        0,
        102,
        0,
        [
          [7, 0],
          [14, 16],
          [29, 52],
          [31, 55],
          [27, 59],
          [6, 50],
        ],
        style,
        32,
      );
      k.disc(g, 0x542149, 0, 157, 0, 22, 3, 'velvet');
      k.ring(g, colour(gold), 0, 154, 0, 30, 3.3, style).rotation.x = PI / 2;
      for (const sign of sides) {
        k.ball(g, 0x5a1a58, sign * 11, 135, 16, 7, 11, 4, 'porcelain');
        k.ring(g, brass, sign * 11, 135, 18, 7, 1.85).scale.y = 1.45;
        k.ball(g, ivory, sign * 11 - 2, 139, 19, 2, 3, 2, 'glow');
      }
      k.star(g, colour(gold), 0, 156, 32, 10);
      break;
    }
  }
  if (pink) {
    k.star(g, 0xff87c3, 0, 148, 29, 22, 'glow');
    k.star(g, 0xfff5da, 0, 148, 33, 15, 'glow');
  }
  return mount(fuse(g), hand);
}

function paddle(k: Tools, g: Group, pink: boolean) {
  const shape = new Shape();
  shape.moveTo(0, 55);
  shape.bezierCurveTo(32, 55, 32, 76, 32, 114);
  shape.bezierCurveTo(32, 149, 28, 164, 0, 164);
  shape.bezierCurveTo(-28, 164, -32, 149, -32, 114);
  shape.bezierCurveTo(-32, 76, -32, 55, 0, 55);
  k.cutout(g, pink ? 0xff639d : 0xe5a457, shape, 0, 0, -7, 14, 3.3, pink ? 'glow' : 'wood');
  for (const [x, y] of [
    [-12, 93],
    [12, 93],
    [-12, 118],
    [12, 118],
    [0, 142],
  ] as const) {
    k.ring(g, pink ? 0xffc7dc : gold, x, y, 10, 7, 2, 'brass');
    k.disc(g, pink ? 0x9e1d5e : 0x4d1926, x, y, 10, 6, 1.3, 'ink').rotation.x = PI / 2;
  }
  for (const d of sides) k.pin(g, 0xffde9b, [d * 28, 77, 10], [d * 28, 141, 10], 1.61, 'silk');
}
