import { chart, type Dressing } from '../chart.ts';
import { prop, lever, falseWall, trains, home } from './kit.ts';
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
    rooms: { town: [0, 1900, 7600, 5600, 'town'], cot: [-5300, -1600, 2200, 1700, 'patchwork'], books: [5500, 2400, 2200, 2400, 'books'], dolls: [5600, -500, 2200, 1900, 'parlour'], hill: [0, -3100, 5600, 1700, 'hill'] },
    skins: { trunk: 'board', loft: 'board', gallery: 'parlour', barracks: 'board', ball: 'board', boards: 'board', stable: 'patchwork' },
    pts: { west: [-3700, 1000], east: [3700, 2400], corner: [3500, -700], southwest: [-3750, 3900], hatch: [2900, 4200] },
  });

  floor: Part<'floor'> = this.map.floor;
  // The town: rows of houses, with the streets between them (see `town` in art/ground.ts).
  props: Part<'props'> = [
    ...prop('house', 150, [-1000, 3500], [-400, 3500], [1000, 3500], [1850, 3500], [-1000, 300], [-400, 300], [1000, 300], [400, -300], [-3400, 2600], [3350, 1500], [3350, 600]),
    ...prop('house', 125, [-1900, 2700], [-1900, 1700], [1900, 2800], [1900, 1900], [-700, -300], [2300, -300]), ...prop('tower', 175, [0, 1900]), ...prop('blocks', 130, [-2500, -300], [2400, -3500]), ...prop('tree', 62, [-700, 2500], [700, 2500], [-700, 1300], [700, 1300], [-3400, 3300], [2300, 1200]),
  ];
  trails: Part<'trails'> = [[[2900, 4200], [2300, 2300], [-1300, 2300], [-1500, -650]], [[-1500, -2500], [0, -3100], [4500, -3000], [3400, -5200], [900, -6300]]];
  rides: Part<'rides'> = trains([[-2900, 3700], [-2900, 1200], [-1800, 300], [-1800, -2700], [-1000, -3400], [1000, -3400], [1800, -2700], [1800, 300], [2900, 1200], [2900, 3300], [2100, 4100], [-2100, 4100]], 4, 2);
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
    ['hill', -1000, 100, 'soldier*3'], ['hill', 1500, 300, 'car*2 lint'], ['loft', 0, 100, 'soldier*2 car'], ['loft', 300, -500, 'moth*3'], ['gallery', 350, -250, 'soldier*2'],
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

  scatter: Dressing = { seed: 41, every: 430_000, kinds: [['blocks', 60], ['drum', 62]], by: { town: [['tree', 58], ['tree', 58], ['house', 118]], patchwork: [['cushion', 66]], books: [['book', 74]], parlour: [['drum', 62], ['cup', 60]], hill: [['tree', 60], ['blocks', 60]], board: [['trunkcase', 74], ['book', 70]] } };
}
