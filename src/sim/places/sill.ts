import { chart, type Dressing } from '../chart.ts';
import { lever, beat, fight, cut, run, prop, rect } from './kit.ts';
import { Place, type Part } from './place.ts';

/** Out of doors in January. Everything slides, and what does not slide is about to fall on you. */
export class Windowsill extends Place {
  id = 'sill';
  name = 'The Windowsill';
  says = 'Wrap up warm';
  theme: Part<'theme'> = 'sill';
  keeper: Part<'keeper'> = 'vane';
  depth: Part<'depth'> = [1.6, 1.2];

  map = chart({
    lake: [-2300, 1200, 1800], moss: [-5700, 1000, 950], crow: [-4000, -3300, 780], vane: [-4000, -5500, 700], pot: [-6900, -2200, 850], potting: [5300, 3700, 950], saucer: [7100, 2100, 370, 'puzzle:pots'], cloud: [7500, -2600, 480],
  }, [
    'bank lake 320 ~snow', 'lake moss 200 ~snow', 'lake slate 230 ~snow', 'slate tile 200 ~snow', 'tile lead 200 ~snow', 'lead top 260 ~snow', 'top foot 330 ~ice', 'foot crow 300 ~snow', 'crow pot 190 ~snow', 'crow vane 130', 'ledge potting 200 ~snow', 'lake crow 120 lever:sill ~snow', 'potting saucer 75 puzzle:pots',
  ], {
    rooms: { ledge: [-500, 4100, 1730, 1200, 'snow'], banked: [-3220, 4100, 2560, 1200, 'snow'], drift: [2160, 4060, 2550, 1030, 'snow'], slate: [1200, 1000, 2100, 1500, 'slate'], tile: [3500, -100, 1900, 1500, 'slate'], lead: [5800, -1100, 1900, 1500, 'slate'] },
    more: [rect(-2020, 3570, -1240, 4100), rect(230, 3790, 1000, 4260), { kind: 'lane', x: -510, y: 650, x2: 1210, y2: -2740, r: 145, skin: 'snow', needs: 'snag:lace' }],
    skins: { lake: 'snow', moss: 'snow', crow: 'slate', pot: 'snow', potting: 'snow', cloud: 'snow', saucer: 'snow' }, pts: { bank: [-2300, 3700], top: [5000, -2600], foot: [-2900, -2900] },
  });

  floor: Part<'floor'> = this.map.floor;
  props: Part<'props'> = [
    ...prop('fir', 131, [-1070, 4450], [-630, 3740], [-3420, 4040], [-940, 1600], [-3320, 820], [-3130, 2470]),
    ...prop('frostpot', 94, [-1130, 3610], [-1880, 2260], [-1180, 410], [-3890, -2900]),
    ...prop('snowball', 81, [-920, 4350], [-870, 3670], [-2280, 100], [600, 1400]),
    ...prop('chimney', 120, [2850, -380], [3540, 460], [5990, -1550], [930, 540]),
  ];
  snags = [
    fight('sash', 'Snow patrol', 46, [-1360, 3900], [['robin', -1540, 3940], ['flake', -1290, 3780]], [['snowman', -1670, 3850], ['robin', -1350, 4010]]),
    run('skate', 'Figure skating', 64, 7, [-2320, 2500], [-2090, 2170], [-1780, 1890], [-1510, 1600], [-1290, 1290], [-1010, 1080]),
    cut('lace', 'The snow bridge', 70, [-880, 800], [-490, 980]),
    run('toboggan', 'The long slide', 94, 11, [1130, -2630], [550, -2760], [0, -2810], [-640, -2790], [-1260, -2810], [-1810, -2860], [-2430, -2880]),
  ];
  trails: Part<'trails'> = [
    [[-900, 4100], [-2300, 3500], [-2300, 2700]],
    [[-600, 1050], [1200, 1000], [3500, -100], [5800, -1100], [5000, -2600]],
    [[-3000, -2900], [-4000, -3300], [-4000, -5500]],
  ];
  spills: Part<'spills'> = [
    { kind: 'ice', at: { kind: 'circle', x: -2300, y: 1200, r: 1480 } }, { kind: 'ice', at: { kind: 'lane', x: 4700, y: -2610, x2: -2500, y2: -2885, r: 290 } }, { kind: 'ice', at: { kind: 'circle', x: 5400, y: 3700, r: 380 } },
    { kind: 'drift', at: { kind: 'lane', x: -3800, y: 4350, x2: -1900, y2: 4500, r: 170 } }, { kind: 'drift', at: { kind: 'lane', x: 900, y: 3850, x2: 2500, y2: 3950, r: 190 } }, { kind: 'drift', at: { kind: 'circle', x: -5900, y: 900, r: 480 } }, { kind: 'drift', at: { kind: 'circle', x: -7000, y: -2100, r: 420 } },
  ];
  traps: Part<'traps'> = beat('icicle', 120, 390, [2350, 450, 0], [2650, 300, 90], [2950, 150, 180], [4500, -520, 40], [4800, -680, 130], [5500, -2000, 0], [5300, -2250, 120], [2600, -2680, 0], [1100, -2740, 130], [-500, -2800, 260], [-3950, -4300, 60]);
  springs = [{ x: 6500, y: -1600, tx: 7400, ty: -2400 }, { x: 7600, y: -2850, tx: 6300, ty: -1050 }, { x: -6700, y: -2750, tx: -4500, ty: -3150 }];
  gusts: Part<'gusts'> = { every: 780, lasts: 300, x: -118, y: 34 };
  arenas: Part<'arenas'> = [this.arena('vane', 'vane'), this.arena('cactus', 'saucer')];
  puzzles: Part<'puzzles'> = [
    { id: 'pots', kind: 'whack', look: 'pot', gate: this.rim('potting', 'saucer'), need: 5, parts: [this.at('potting', -190, 660), this.at('potting', -80, 540), this.at('potting', 80, 540), this.at('potting', 190, 660)] },
  ];
  curios: Part<'curios'> = [
    { id: 'parsnips', ...this.at('potting', -550, -350), loot: { buttons: 15 } },
    { id: 'berry', ...this.at('moss', -500, 450), then: this.at('cloud', -150, 200) },
    { id: 'sparrow', ...this.at('tile', 700, -500) },
    { id: 'kerb', ...this.at('pot', -450, 300) },
  ];
  lamps = [
    { id: 'sill', ...this.at('ledge', 100, 200), name: 'The Sash' },
    { id: 'gutter', ...this.at('lead', 600, 450), name: 'The Top Step' },
    { id: 'crow', ...this.at('crow', 350, -300), name: "The Crow's Step" },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['ledge', 1500, 100, 'robin*3'], ['ledge', 2900, -200, 'snowman*2'], ['ledge', -2300, 0, 'robin*2 flake'], ['ledge', -3300, 100, 'snowman*2'], ['lake', 0, 0, 'flake*4'], ['lake', -700, 900, 'robin*3'], ['lake', 800, -700, 'snowman*2 flake'], ['lake', -900, -800, 'robin*2', [600, -1100]],
    ['moss', 0, 400, 'snowman*2 robin'], ['moss', -300, -400, 'flake*3'], ['slate', 200, 300, 'robin*3'], ['tile', -300, 300, 'snowman*2'], ['tile', 400, 200, 'flake*2'], ['lead', -300, 300, 'robin*2 snowman'], ['potting', 400, -300, 'flake*3'], ['potting', -200, 100, 'robin*2'],
    ['cloud', -100, 100, 'robin*2'], ['crow', -350, 250, 'snowman*2'], ['pot', 100, 300, 'robin*4'], ['pot', 200, -500, 'flake*2 snowman'],
  ]);
  switches: Part<'switches'> = [lever(this.at('crow', 420, 250), 'sill')];
  chests: Part<'chests'> = [
    { id: 'sill1', ...this.at('ledge', -3800, 400), loot: { item: 'patchkit', n: 1, wax: 1 } }, { id: 'sill2', ...this.at('cloud', 250, 130), loot: { charm: 'kitetail', wax: 2, buttons: 180 } }, { id: 'sill3', ...this.at('pot', -650, -200), loot: { wax: 2, buttons: 160 } },
    { id: 'sill4', ...this.at('moss', -650, -350), loot: { wax: 1, buttons: 160 } }, { id: 'sill5', ...this.at('potting', 700, 250), loot: { item: 'sugar', n: 3 } }, { id: 'sill6', ...this.at('slate', 850, 600), loot: { item: 'pepper', n: 3, buttons: 100 } },
  ];
  exits: Part<'exits'> = [{ ...this.at('ledge', 600, -350), to: 'laundry', label: 'Back inside to the washing line' }];

  scatter: Dressing = { seed: 97, every: 480_000, kinds: [['fir', 60], ['snowball', 62]], by: { slate: [['chimney', 72], ['snowball', 56]], snow: [['fir', 60], ['snowball', 62], ['frostpot', 60]] } };
}
