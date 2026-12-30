import { chart, type Dressing } from '../chart.ts';
import { cut, fight, run, prop, lever, falseWall, trains, home } from './kit.ts';
import { Place, type Part } from './place.ts';

/** A town on a rug, with a railway. The rest of the attic is a long way off, and the train goes there. */
export class Attic extends Place {
  id = 'attic';
  name = 'The Attic';
  says = 'All change';
  theme: Part<'theme'> = 'attic';
  keeper: Part<'keeper'> = 'jack';
  depth: Part<'depth'> = [1.8, 1.3];

  map = chart({
    trunk: [-5400, 1000, 950], loft: [4500, -3000, 950], gallery: [3400, -5200, 760], jack: [900, -6300, 740], boards: [-4900, 3900, 330, 'crack:floor'], barracks: [-7600, -500, 420, 'crack:barracks'], ball: [7800, 4000, 370, 'puzzle:blocks'], stable: [6700, -3700, 370, 'crack:dapple'],
  }, [
    'west trunk 190 ~board', 'trunk cot 180 ~board', 'east books 190 ~board', 'books dolls 170 ~board', 'hill loft 190 ~board', 'loft gallery 180 ~board', 'gallery jack 130', 'corner loft 110 lever:attic ~board', 'hill gallery 110 lever:loft ~board',
    'southwest boards 75 crack:floor', 'trunk barracks 75 crack:barracks', 'books ball 75 puzzle:blocks', 'loft stable 75 crack:dapple',
  ], {
    // The high street, the station and the two rows of shops wrap around the town square.
    rooms: {
      town: [0, 1900, 7600, 1310, 'town'], high: [0, -130, 7600, 1540, 'town'], rail: [0, 3880, 7600, 1640, 'town'],
      square: [0, 1760, 2320, 2980, 'town'], westend: [-1950, 1780, 1500, 3090, 'town'], eastend: [2080, 1800, 1110, 3040, 'town'],
      park: [-3110, 1890, 1380, 3460, 'town'], station: [3200, 1900, 1200, 3400, 'town'],
      cot: [-5300, -1600, 2020, 1680, 'patchwork'], books: [5500, 2400, 2020, 2200, 'books'], dolls: [5600, -500, 2050, 1840, 'parlour'], hill: [0, -3100, 5600, 1700, 'hill'],
    },
    skins: { trunk: 'board', loft: 'board', gallery: 'parlour', barracks: 'board', ball: 'board', boards: 'board', stable: 'patchwork' },
    pts: { west: [-3700, 1000], east: [3700, 2400], corner: [3500, -700], southwest: [-3750, 3900], hatch: [2900, 4200] },
  });

  floor: Part<'floor'> = this.map.floor;
  // The town: rows of houses, with the streets between them (see `town` in art/ground.ts).
  props: Part<'props'> = [
    ...prop('booth', 109, [3560, 4360], [-3320, 939]),
    ...prop('cases', 84, [3220, 3940], [2970, 4570], [-2380, 1150], [-800, -2970]),
    ...prop('parcels', 69, [3690, 4540], [3040, 3860], [2600, 4320], [-3540, 950]),
    ...prop('rocker', 111, [2760, 4420]),
    ...prop('house', 150, [-1000, 3500], [-400, 3500], [1000, 3500], [1850, 3500], [-1000, 300], [-400, 300], [1000, 300], [400, -300], [-3400, 2600], [3350, 1500], [3350, 600]),
    ...prop('house', 125, [-1900, 2700], [-1900, 1700], [1900, 2800], [1900, 1900], [-700, -300], [2300, -300]), ...prop('tower', 175, [0, 1900]), ...prop('blocks', 130, [-2500, -300], [2400, -3500]), ...prop('tree', 62, [-700, 2500], [700, 2500], [-700, 1300], [700, 1300], [-3400, 3300], [2300, 1200]),
    ...prop('house', 145, [2240, 3210], [2180, 3550], [-650, 1590], [620, 1630], [-855, 940], [-1220, 300]),
    ...prop('tree', 88, [3260, 3370], [3400, 3160], [1880, 2530], [-2060, 1240], [-930, 30], [2530, -2720]),
  ];
  trails: Part<'trails'> = [[[3200, 4400], [2650, 3600], [2300, 2300], [-1300, 2300], [-1530, 400], [-1600, -630], [-1800, -750]], [[-1800, -2490], [0, -3100], [4500, -3000], [3400, -5200], [900, -6300]]];
  snags = [
    cut('signal', 'Signal wires', 56, [2540, 3570], [2490, 2900], [2140, 2370]),
    fight('parade', 'Changing the guard', 70, [150, 2340], [['soldier', -190, 2190], ['car', 380, 2370]], [['soldier', 260, 2530], ['soldier', -210, 2490], ['lint', 150, 2160]]),
    run('tickets', 'Last train', 56, 8, [-1310, 1760], [-1410, 1340], [-1500, 920], [-1550, 470], [-1570, 50], [-1600, -400]),
    fight('loft', 'Toy convoy', 75, [1540, -3030], [['car', 1360, -2940], ['car', 1660, -3280]], [['soldier', 1780, -3080], ['moth', 1360, -2760]]),
  ];
  rides: Part<'rides'> = trains([[-2900, 3700], [-2900, 1200], [-1800, 300], [-1800, -2700], [-1000, -3400], [1000, -3400], [1800, -2700], [1800, 300], [2900, 1200], [2900, 3300], [2100, 4100], [-2100, 4100]], 8, 2);
  arenas: Part<'arenas'> = [this.arena('jack', 'jack'), this.arena('crackjaw', 'barracks'), this.arena('roly', 'ball'), this.arena('dapple', 'stable')];
  puzzles: Part<'puzzles'> = [{
    id: 'blocks', kind: 'turn', look: 'letter', gate: this.rim('books', 'ball'), faces: ['SBTM', 'IOUA', 'LNRT', 'KEPD'], start: [1, 1, 2, 3],
    parts: [this.at('cot', -500, -500), this.at('town', -3400, 2400), this.at('dolls', 600, -500), this.at('books', -500, -800)],
  }];
  curios: Part<'curios'> = [
    { id: 'gap', ...this.at('trunk', -300, 650) },
    { id: 'carton', ...this.at('town', 3300, -2300), then: this.at('dolls', 700, 500) },
    { id: 'clump', ...this.at('hill', -2300, 400) },
    { id: 'sampler', ...this.at('cot', 700, -550), line: 'sampler', loot: { wax: 1, buttons: 90 } },
  ];
  lamps = [
    { id: 'attic', ...this.at('hatch', 300, 200), name: 'The Hatch' },
    { id: 'trunk', ...this.at('hill', 0, 250), name: 'Rug End Halt' },
    { id: 'gallery', ...this.at('gallery', -400, 60), name: 'The Gallery' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['town', 900, 1000, 'car*2'], ['town', 1300, -100, 'soldier*3'], ['town', -700, 1000, 'soldier*3'], ['town', -1400, 0, 'car', [600, 400]], ['town', 0, -1200, 'car*2'], ['town', -2300, 1500, 'lint*3'], ['town', -3300, 0, 'soldier*2'], ['town', 2900, -2150, 'soldier*2 car'],
    ['trunk', -200, 0, 'soldier*3'], ['trunk', 450, 450, 'lint*3'], ['cot', 100, 0, 'lint*4'], ['cot', 600, 400, 'moth*2'], ['books', 0, 200, 'soldier*3'], ['books', 500, -700, 'moth*3'], ['dolls', -400, 100, 'car*2'], ['dolls', 400, 0, 'soldier*2'],
    ['hill', -1000, 100, 'soldier*3'], ['loft', 0, 100, 'soldier*2 car'], ['loft', 300, -500, 'moth*3'], ['gallery', 350, -250, 'soldier*2'],
  ]);
  switches: Part<'switches'> = [
    lever(this.at('loft', -100, 650), 'attic'),
    lever(this.at('gallery', 100, 450), 'loft'),
    { kind: 'crack', ...this.at('southwest', -30), sets: 'crack:floor' },
    falseWall(this.rim('trunk', 'barracks'), 'barracks'),
    falseWall(this.rim('loft', 'stable'), 'dapple'),
  ];
  chests: Part<'chests'> = [
    { id: 'attic1', ...this.at('dolls', -850, 650), loot: { charm: 'wing', item: 'patchkit', n: 1 } }, { id: 'attic2', ...this.at('loft', 650, -300), loot: { charm: 'knot', wax: 1 } }, { id: 'attic3', ...this.at('cot', -850, 600), loot: { wax: 3, buttons: 220 } },
    { id: 'attic4', ...this.at('town', -3500, -2550), loot: { item: 'sugar', n: 2, buttons: 120 } }, { id: 'attic5', ...this.at('books', 850, 950), loot: { wax: 1, buttons: 160 } }, { id: 'attic6', ...this.at('hill', 2550, -600), loot: { item: 'pepper', n: 3 } },
  ];
  exits: Part<'exits'> = [
    home(this.at('hatch', 650, -250), 'qmoonlit'),
    { ...this.at('hatch', -500, 320), to: 'musicbox', needs: ['boss:jack'], label: 'The Music Box', locked: 'The lid is latched. Jack swallowed the key.' },
    { ...this.at('boards', -60), to: 'floor', secret: 'crack:floor', label: 'Down through the loose board' },
  ];

  scatter: Dressing = {
    seed: 41, every: 430_000, kinds: [['blocks', 60], ['drum', 62]],
    by: {
      town: [['tree', 58], ['tree', 58], ['house', 118]],
      patchwork: [['cushion', 66], ['rocker', 66], ['blocks', 66], ['parcels', 66]],
      books: [['book', 74], ['drum', 74], ['book', 74]], parlour: [['drum', 62], ['cup', 60]],
      hill: [['tree', 60], ['blocks', 60]], board: [['trunkcase', 74], ['book', 70]],
    },
  };
}
