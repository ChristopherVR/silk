import { chart, type Dressing } from '../chart.ts';
import type { Floor } from '../zone.ts';
import { cut, fight, run, rect, prop, lever, beat } from './kit.ts';
import { Place, type Part } from './place.ts';

const belt = (x0: number, y0: number, x1: number, y1: number, vx: number, vy: number) => ({ x0, y0, x1, y1, vx, vy });

/** The works: decks, and belts between them, and things that come down on the belts. */
export class Machine extends Place {
  id = 'machine';
  name = 'The Machine';
  says = 'Keep fingers clear';
  theme: Part<'theme'> = 'machine';
  keeper: Part<'keeper'> = 'stitcher';
  depth: Part<'depth'> = [2.4, 1.5];

  map = chart({ wheel: [0, -900, 1300], stitcher: [0, -6100, 780], snips: [-7200, -2700, 360, 'puzzle:treadles'] }, [
    'plate stitcher 130', 'oilwall snips 75 puzzle:treadles',
  ], {
    rooms: {
      cloth: [0, 4900, 2400, 1400, 'steel'], bed: [0, 2100, 3180, 1900, 'hazard'], rack: [-4500, 1900, 2500, 2390, 'grate'], oil: [-4700, -1600, 2400, 2280, 'oily'], arm: [-2900, -4300, 1860, 1400, 'steel'],
      cams: [4300, 1800, 2500, 2600, 'grate'], shaft: [4500, -1900, 2140, 2600, 'hazard'], plate: [0, -4300, 1790, 1400, 'steel'],
    },
    pts: { oilwall: [-5800, -2000] }, skins: { wheel: 'steel', snips: 'grate' },
    more: ([
      [-240, 2950, 240, 4300], [-240, 250, 240, 1250], [-3350, 1660, -1500, 2140], [1100, -640, 3540, -1160], [1500, 1560, 3150, 2040], [4060, -700, 4540, 600], [800, -4540, 4740, -4060], [4260, -4540, 4740, -3100], [-4940, -550, -4460, 810], [-3140, -3700, -2660, -2600], [-3700, -2700, -2660, -2220],
    ] as const).map(([a, b, c, d]): Floor => ({ ...rect(Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)), skin: 'rubber' })).concat([{ ...rect(-140, -3700, 140, -2100), skin: 'rubber', needs: 'lever:machine' }, { ...rect(-2100, -4440, -790, -4160), skin: 'rubber', needs: 'lever:arm' }]),
  });

  floor: Part<'floor'> = this.map.floor;
  props: Part<'props'> = [
    ...prop('gear', 150, [0, -900]),
    ...prop('piston', 90, [-1450, 1400], [1450, 1400], [-1450, 2800], [1450, 2800]),
    ...prop('bobbin', 120, [-5300, 1100], [-3700, 1100], [-5300, 2700], [-3700, 2700]),
    ...prop('gear', 138, [-460, 2580], [560, 2570], [3690, 1140], [4930, 1470], [4780, -2550]),
    ...prop('spring', 86, [-430, 4380], [420, 4380], [3730, 2250], [3870, -1430], [5170, -1210]),
    ...prop('sewing', 157, [873, 4930], [-3860, -1300]),
  ];
  trails: Part<'trails'> = [[[-400, 5050], [0, 4500], [0, 2100], [1450, 1800], [4300, 1800], [4300, -1500], [4500, -4300], [0, -4300], [0, -6100]]];
  snags = [
    run('feeder', 'Through the presses', 64, [5.5, 8], [0, 4400], [40, 3980], [-60, 3560], [0, 3120], [30, 2720]),
    cut('drive', 'The drive belts', 72, [-110, 2320], [340, 1860], [960, 1900]),
    fight('flywheel', 'Loose teeth', 90, [4350, 1620], [['cog', 4450, 1820], ['snip', 4180, 1520]], [['spark', 4160, 1880], ['cog', 4550, 1480]]),
    run('tread', 'Against the grain', 70, [14, 8], [4220, -4340], [3760, -4230], [3260, -4320], [2770, -4220], [2300, -4380], [1810, -4260], [1300, -4300]),
  ];
  discs = [{ ...this.at('wheel'), r: 1150, spin: 0.08 }];
  belts = [
    belt(-240, 2950, 240, 4300, 0, -120), belt(-240, 250, 240, 1250, 0, -110), belt(-3350, 1660, -1600, 2140, -120, 0), belt(1100, -1160, 3500, -640, -90, 0), belt(1600, 1560, 3150, 2040, 120, 0),
    belt(4060, -700, 4540, 600, 0, 110), belt(900, -4540, 4260, -4060, 110, 0), belt(-4940, -550, -4460, 750, 0, -120),
  ];
  traps: Part<'traps'> = [
    ...beat('press', 225, 300, [0, 3950, 0], [0, 3450, 100], [-2200, 1900, 0], [-2800, 1900, 150], [2100, 1800, 0], [2700, 1800, 150], [4300, 250, 0], [4300, -300, 150], [4500, -3700, 60], [3700, -4300, 0], [2900, -4300, 100], [2100, -4300, 200]),
    ...beat('steam', 150, 330, [-5100, -1400, 0], [-4300, -2100, 110], [-4500, -900, 220], [-5400, -2200, 60]),
  ];
  arenas: Part<'arenas'> = [this.arena('stitcher', 'stitcher'), this.arena('unpicker', 'snips')];
  puzzles: Part<'puzzles'> = [
    { id: 'treadles', kind: 'step', look: 'treadle', gate: this.at('oilwall', 15), need: 240, r: 58, parts: [this.at('arm', -230, -250), this.at('arm', 180, -230), this.at('arm', 0, 120)] },
  ];
  curios: Part<'curios'> = [{ id: 'ember', ...this.at('cloth', 900, 400) }, { id: 'rows', ...this.at('shaft', 800, -900) }, { id: 'queue', ...this.at('rack', -950, 0) }];
  lamps = [
    { id: 'machine', ...this.at('cloth', -400, 150), name: 'The Loading Bay' },
    { id: 'camshaft', ...this.at('cams', -1000, 120), name: 'The Cam Room' },
    { id: 'shaft', ...this.at('shaft', 40, 70), name: 'The Main Shaft' },
    { id: 'needleplate', ...this.at('plate', 500, 200), name: 'The Needle Plate' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['bed', -700, 200, 'cog*2'], ['bed', 700, -100, 'snip*3'], ['bed', -200, -600, 'spark*2', [900, -600]], ['wheel', -600, 300, 'spark*3'], ['wheel', 600, -500, 'snip*2 cog'], ['wheel', 500, 700, 'spark*2'], ['cloth', 700, -300, 'snip'],
    ['rack', 0, 0, 'cog*3'], ['rack', 350, 1000, 'spark*3'], ['rack', -950, 100, 'snip*2'], ['oil', 200, 500, 'spark*3'], ['oil', 700, -300, 'popper*4'], ['oil', -700, 400, 'snip*2'], ['arm', 600, 300, 'snip*2'],
    ['cams', 900, 900, 'snip*2'], ['cams', 950, -850, 'spark', [950, 340]], ['shaft', 700, 950, 'spark*2'], ['shaft', -300, -900, 'cog snip*2'], ['plate', -500, -300, 'cog snip'],
  ]);
  switches: Part<'switches'> = [lever(this.at('plate', 200, 550), 'machine'), lever(this.at('arm', 750, -250), 'arm')];
  chests: Part<'chests'> = [
    { id: 'machine1', ...this.at('oil', -1000, 900), loot: { charm: 'spool', wax: 2 } }, { id: 'machine2', ...this.at('cams', 950, -950), loot: { item: 'patchkit', n: 2, wax: 2 } }, { id: 'machine3', ...this.at('rack', 0, -950), loot: { wax: 2, buttons: 300 } },
    { id: 'machine4', ...this.at('arm', -750, 400), loot: { item: 'sugar', n: 3, buttons: 200 } }, { id: 'machine5', ...this.at('bed', -1450, 0), loot: { item: 'starch', n: 2 } }, { id: 'machine6', ...this.at('shaft', 900, 900), loot: { wax: 2, buttons: 240 } },
  ];
  exits: Part<'exits'> = [{ ...this.at('cloth', -1050, -250), to: 'box', lamp: 'box', label: 'The Sewing Box' }];

  scatter: Dressing = {
    seed: 53, every: 480_000, kinds: [['gear', 62], ['spring', 48]],
    by: {
      steel: [['gear', 62], ['gauge', 62], ['oilcan', 62], ['bobbin', 62]],
      hazard: [['piston', 66], ['spring', 48]], grate: [['gear', 62], ['bobbin', 70]], oily: [['oildrum', 56], ['gear', 62]],
    },
  };
}
