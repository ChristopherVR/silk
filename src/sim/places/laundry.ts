import { chart, type Dressing } from '../chart.ts';
import type { Ride } from '../terrain.ts';
import { cut, fight, run, prop, row, lever, falseWall, home } from './kit.ts';
import { Place, type Part } from './place.ts';

const ferries = (look: string, a: [number, number], b: [number, number]): Ride[] =>
  [[a, b], [b, a]].map(stops => ({ look, r: 175, speed: 425, wait: 98, arc: 222, stops }));

/** Wash day has got out of hand. Sheets float in the suds, and the soap is the ferry. */
export class WashingLine extends Place {
  id = 'laundry';
  name = 'The Washing Line';
  says = 'Suds, as far as the eye can see';
  theme: Part<'theme'> = 'laundry';
  keeper: Part<'keeper'> = 'mangle';
  depth: Part<'depth'> = [1.35, 1.12];

  map = chart({
    dock: [-3900, 4300, 895], pier: [-2900, 3900, 700], front: [400, 4000, 900], bulge: [1500, 3600, 815], fold: [100, 3100, 650], floral: [4400, 2900, 925], hem: [3900, 1800, 700],
    middle: [1000, 700, 1000], midwest: [-200, 300, 750], mideast: [1900, 0, 650], wool: [-3400, 900, 950], sleeve: [-4300, 200, 700], pegs: [-3900, -2900, 900], cuffs: [-2900, -3500, 700], lines: [-1100, -3500, 820],
    yard: [900, -3200, 650], mangle: [900, -5300, 740], pump: [4700, -1500, 800], sock: [6200, -3000, 370, 'puzzle:taps'], tub: [6600, 3700, 410, 'crack:tub'],
  }, [
    'midwest wool 110 ~duckboard', 'cuffs lines 140 ~duckboard', 'lines yard 140 ~duckboard', 'yard mangle 130', 'dock wool 100 lever:laundry ~duckboard', 'mideast yard 100 lever:line ~duckboard', 'floral tub 75 crack:tub', 'pump sock 75 puzzle:taps',
    'fold middle 110 snag:clothesline ~duckboard',
  ], { skins: { dock: 'stripes', pier: 'stripes', front: 'gingham', bulge: 'gingham', fold: 'gingham', floral: 'floral', hem: 'floral', middle: 'towel', midwest: 'towel', mideast: 'towel', wool: 'knit', sleeve: 'knit', pegs: 'stripes', cuffs: 'stripes', lines: 'dots', yard: 'dots', pump: 'gingham', sock: 'knit', tub: 'towel' } });

  floor: Part<'floor'> = this.map.floor;
  props = [
    ...prop('bigpeg', 66, [-3600, 3690], [-3310, 4460], [-2550, 3620], [-2550, 4190]),
    ...prop('linen', 115, [810, 3590], [720, 4540], [-70, 4440], [-560, 790], [-2970, 1410]),
    ...prop('basket', 126, [-3470, 440], [-4650, 400], [-3450, -2860], [-1250, -3030]),
  ];
  snags = [
    fight('clamps', 'The first peg', 42, [-3050, 4040], [['peg', -3020, 3880]], [['lint', -3190, 4180], ['peg', -2830, 3990]]),
    cut('clothesline', 'Clothesline', 56, [90, 3800], [560, 3480], [-110, 3110]),
    run('washday', 'Laundry dash', 44, 8.5, [-730, 400], [-1190, 490], [-1650, 575], [-2110, 660], [-2570, 745], [-3000, 830]),
    fight('duckpond', 'Duck pond', 58, [-1100, -3500], [['duck', -1340, -3340], ['peg', -990, -3640]], [['moth', -860, -3320], ['duck', -1360, -3730]]),
  ];
  trails: Part<'trails'> = [
    [[-3900, 4300], [-2300, 3900]],
    [[-400, 4000], [400, 3900], [100, 3100], [60, 2560]],
    [[-150, 900], [-200, 300], [-3400, 900], [-4300, 200], [-4300, -400]],
    [[-4150, -2150], [-3900, -2900], [-2900, -3500], [-1100, -3500], [900, -3200], [900, -5300]],
  ];
  rides: Part<'rides'> = [
    ...ferries('soap', [-2130, 3900], [-570, 4000]), ...ferries('soap', [60, 2380], [-160, 1120]), ...ferries('soap', [-4300, -570], [-4150, -1970]),
    ...ferries('basin', [2410, 3600], [3420, 3050]), ...ferries('basin', [3130, 1750], [1960, 1130]), ...ferries('basin', [2610, -50], [3970, -1060]),
  ];
  spills: Part<'spills'> = [
    { kind: 'suds', at: { kind: 'circle', x: 1500, y: 3600, r: 520 } }, { kind: 'suds', at: { kind: 'circle', x: 1100, y: 800, r: 560 } }, { kind: 'suds', at: { kind: 'circle', x: -3900, y: -3000, r: 460 } }, { kind: 'suds', at: { kind: 'circle', x: 4500, y: 2800, r: 500 } },
    { kind: 'suds', at: { kind: 'circle', x: 4700, y: -1350, r: 440 } },
  ];
  arenas: Part<'arenas'> = [this.arena('mangle', 'mangle'), this.arena('snapper', 'tub'), this.arena('soak', 'sock')];
  puzzles: Part<'puzzles'> = [
    { id: 'taps', kind: 'flip', look: 'tap', gate: this.rim('pump', 'sock'), start: [0, 1, 1, 1, 0], parts: row(this.at('pump', 0, -420), -260, -130, 0, 130, 260) },
  ];
  curios: Part<'curios'> = [{ id: 'pipe', ...this.at('pump', -420, 400), loot: { buttons: 100 } }, { id: 'goose', ...this.at('pegs', -550, 350) }];
  lamps = [
    { id: 'laundry', ...this.at('dock', -100, 100), name: 'The First Peg' },
    { id: 'sheets', ...this.at('midwest', -300, 200), name: 'Between the Sheets' },
    { id: 'cuff', ...this.at('cuffs', 407, -119), name: 'The Buttonhole' },
    { id: 'yard', ...this.at('yard', 200, 60), name: 'The Drying Yard' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['front', 100, 300, 'duck*2'], ['front', 150, -120, 'peg', [-120, -490]], ['bulge', 100, 0, 'duck peg'], ['fold', 0, 100, 'sock'], ['floral', 200, 200, 'sock*3'], ['floral', -300, -400, 'duck*2'], ['hem', 0, 100, 'peg*2 lint'],
    ['middle', 200, 0, 'duck*2 peg'], ['middle', -300, 500, 'sock*2'], ['mideast', 0, 0, 'peg*3'], ['midwest', 200, -300, 'peg', [-300, -400]], ['wool', 100, 0, 'sock*3'], ['wool', -300, 550, 'lint*3'], ['sleeve', 0, 0, 'lint*2 peg'],
    ['pump', 200, 200, 'duck*2 sock'], ['pegs', -250, -200, 'peg*2'], ['pegs', 300, 500, 'duck*2'], ['cuffs', 0, 100, 'sock*2'], ['yard', -300, 150, 'peg sock'],
  ]);
  switches: Part<'switches'> = [lever(this.at('wool', -250, -600), 'laundry'), lever(this.at('yard', -350, -300), 'line'), falseWall(this.rim('floral', 'tub'), 'tub')];
  chests: Part<'chests'> = [
    { id: 'laundry1', ...this.at('pump', 500, 300), loot: { weapon: 'icicle', item: 'sugar', n: 1 } }, { id: 'laundry2', ...this.at('bulge', 550, 350), loot: { charm: 'hem', wax: 1 } },
    { id: 'laundry3', ...this.at('hem', 350, -350), loot: { wax: 2, buttons: 120 } }, { id: 'laundry4', ...this.at('pegs', -650, -250), loot: { item: 'starch', n: 2, buttons: 80 } },
    { id: 'laundry5', ...this.at('mideast', 350, -350), loot: { item: 'pepper', n: 3 } }, { id: 'laundry6', ...this.at('lines', 200, -650), loot: { wax: 1, buttons: 120 } },
  ];
  exits: Part<'exits'> = [
    home(this.at('dock', -700, -100), 'qwash'),
    { ...this.at('dock', -600, 450), to: 'sill', needs: ['boss:mangle'], label: 'The Windowsill', locked: 'The window sticks. Madame Mangle painted it shut.' },
  ];

  scatter: Dressing = { seed: 23, kinds: [['soap', 56], ['pail', 56], ['basket', 64], ['pail', 64], ['linen', 60], ['linen', 60], ['bigpeg', 40], ['bigpeg', 40]], every: 285_000 };
}
