import { chart, type Dressing } from '../chart.ts';
import { cut, fight, run, prop, lever, falseWall, beat, home } from './kit.ts';
import { Place, type Part } from './place.ts';

/** Three long shelves, each a different sort of sticky, and then the hob. */
export class Pantry extends Place {
  id = 'pantry';
  name = 'The Pantry';
  says = 'Mind the hob';
  theme: Part<'theme'> = 'pantry';
  keeper: Part<'keeper'> = 'kettle';
  depth: Part<'depth'> = [1.35, 1.12];

  map = chart({
    honey: [-5500, 2700, 900], cellar: [6000, 2500, 850], lidded: [5300, 4500, 320, 'crack:jar'], trap: [-7100, 500, 390, 'crack:trap'], grill: [5600, -1700, 900], pie: [6400, -3900, 380, 'puzzle:pan'], cheese: [7700, 1300, 370, 'crack:cheese'], kettle: [0, -4700, 730],
  }, [
    'a1 a2 190 ~ruler', 'b1 b2 190 ~ruler', 'c1 c2 190 ~ruler', 'shelf honey 170 ~bread', 'shelf cellar 170 ~bread', 'hob grill 210 ~hob', 'hob kettle 130 ~hob', 'a3 a4 120 lever:pantry ~ruler', 'c3 c4 120 lever:shelf ~ruler',
    'jars lidded 75 crack:jar', 'spicewall trap 75 crack:trap', 'grill pie 75 puzzle:pan', 'cellar cheese 75 crack:cheese',
  ], {
    rooms: {
      paper: [-400, 4500, 1720, 1160, 'paper'], bag: [-2880, 4500, 2040, 1080, 'paper'], lip: [2140, 4500, 1920, 1120, 'paper'],
      shelf: [600, 2600, 7400, 1220, 'lace'], spice: [-800, 700, 7400, 1160, 'bread'], hob: [400, -1900, 6400, 2600, 'hob'],
    },
    more: [
      { kind: 'lane', x: -2070, y: 4630, x2: -950, y2: 4500, r: 215, skin: 'ruler' },
      { kind: 'lane', x: 250, y: 4450, x2: 1350, y2: 4440, r: 180, skin: 'ruler' },
      { kind: 'lane', x: 80, y: 2700, x2: -500, y2: 700, r: 145, skin: 'ruler', needs: 'snag:apron' },
    ],
    skins: { honey: 'comb', cellar: 'lace', grill: 'grill', pie: 'grill', trap: 'bread', cheese: 'lace' },
    pts: { a1: [2600, 4300], a2: [2600, 2800], b1: [-2600, 2400], b2: [-2600, 900], c1: [2400, 500], c2: [2400, -900], a3: [-2300, 4300], a4: [-2300, 2800], c3: [-1900, 500], c4: [-1900, -900], jars: [3080, 4500], spicewall: [-4480, 600] },
  });

  floor: Part<'floor'> = this.map.floor;
  props = [
    ...prop('tin', 110, [-2340, 4190], [-2130, 4890], [-1060, 4890], [10, 4100], [1510, 4880], [2140, 4160]),
    ...prop('jamjar', 126, [3040, 2980], [2810, 3000], [1500, 2190], [1250, 2200], [290, 3020], [-1550, 2230], [-1810, 2210]),
    ...prop('cheese', 113, [-2100, 280], [-1400, 1050], [500, 260], [840, 1040], [1930, 315]),
    ...prop('saucepan', 151, [-2500, -1480], [-640, -2860], [1600, -2660], [3160, -1590]),
  ];
  trails: Part<'trails'> = [[[-3200, 4600], [-2070, 4630], [-950, 4500], [2600, 4400], [2600, 2600], [-2600, 2600], [-2600, 700], [2400, 700], [2400, -1300], [200, -1900], [0, -4700]]];
  snags = [
    fight('crumbs', 'Crumb patrol', 50, [-2470, 4580], [['ant', -2570, 4400], ['ant', -2390, 4700]], [['ant', -2230, 4550], ['popper', -2550, 4800]]),
    run('ruler', 'By the inch', 46, 9, [-970, 4500], [-600, 4290], [-210, 4330], [180, 4450], [610, 4450], [1040, 4440], [1480, 4430]),
    cut('apron', 'Apron strings', 56, [990, 2820], [600, 2440], [170, 2620]),
    fight('sizzle', 'Hot plate', 68, [700, -1840], [['popper', 920, -1970], ['popper', 520, -1750]], [['peg', 590, -2010], ['bee', 1000, -1750]]),
  ];
  spills: Part<'spills'> = [
    { kind: 'honey', at: { kind: 'circle', x: -5700, y: 2850, r: 560 } }, { kind: 'honey', at: { kind: 'circle', x: -600, y: 2850, r: 300 } }, { kind: 'honey', at: { kind: 'lane', x: -3000, y: 2100, x2: -1800, y2: 2200, r: 90 } },
    { kind: 'jam', at: { kind: 'circle', x: 900, y: 2350, r: 260 } }, { kind: 'jam', at: { kind: 'lane', x: -200, y: 450, x2: 1100, y2: 520, r: 130 } }, { kind: 'jam', at: { kind: 'circle', x: 6200, y: 2350, r: 420 } },
  ];
  traps: Part<'traps'> = [
    ...beat('burner', 230, 480, [-1500, -2500, 0], [-300, -2500, 120], [900, -2500, 240], [2100, -2500, 360], [-1500, -1400, 240], [-300, -1400, 360], [900, -1400, 0], [2100, -1700, 120]),
    ...beat('burner', 190, 420, [5250, -2000, 0], [5900, -2000, 140], [5600, -1350, 280]), ...beat('steam', 130, 360, [-900, 900, 0], [300, 900, 120], [1500, 900, 240]),
  ];
  arenas: Part<'arenas'> = [this.arena('kettle', 'kettle'), this.arena('marshal', 'trap'), this.arena('crust', 'pie'), this.arena('cheese', 'cheese')];
  puzzles: Part<'puzzles'> = [{ id: 'pan', kind: 'lure', look: 'pan', gate: this.rim('grill', 'pie'), mob: 'popper', need: 3, r: 135, parts: [this.at('grill', 350, 450)] }];
  curios: Part<'curios'> = [
    { id: 'sponge', ...this.at('cellar', 450, 450) },
    { id: 'stick', ...this.at('honey', -650, -350), loot: { item: 'sugar', n: 2 } },
    { id: 'toaster', ...this.at('hob', -2850, 950) },
    { id: 'beans', ...this.at('paper', 610, 390) },
  ];
  lamps = [
    { id: 'pantry', ...this.at('paper', -2800, 100), name: 'The Bottom Shelf' },
    { id: 'shelf', ...this.at('spice', -2800, 250), name: 'The Middle Shelf' },
    { id: 'saucer', ...this.at('spice', 410, 375), name: 'The Butter Dish' },
    { id: 'stovetop', ...this.at('hob', -210, -1050), name: 'The Cold Ring' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['paper', 200, -200, 'ant*2'], ['lip', -390, 180, 'ant*3 popper'], ['paper', -400, 350, 'ant', [730, -150]], ['shelf', 2900, 100, 'bee*3'], ['shelf', 1200, 200, 'ant*4'], ['shelf', -900, -200, 'bee*2 ant*2'],
    ['shelf', -2700, 200, 'peg*2'], ['honey', 100, 200, 'bee*4'], ['honey', 400, -400, 'ant*4'], ['cellar', 0, 0, 'peg*3'], ['cellar', -300, 450, 'bee*2'], ['spice', -900, -200, 'popper*3'], ['spice', 1610, -324, 'ant*2 bee'], ['spice', 2300, -200, 'peg*2 popper'],
    ['spice', -3200, -300, 'ant*3'], ['hob', 2400, 700, 'popper*2'], ['hob', -900, -100, 'peg*2'], ['hob', -2500, 0, 'popper*3', [-2500, -800]], ['grill', -350, -200, 'popper*3'], ['grill', 100, -500, 'popper*2'],
  ]);
  switches: Part<'switches'> = [
    lever(this.at('shelf', -3400, -200), 'pantry'),
    lever(this.at('hob', -2700, 700), 'shelf'),
    { kind: 'crack', ...this.at('jars', 0), sets: 'crack:jar' },
    falseWall(this.at('spicewall', 10), 'trap'),
    falseWall(this.rim('cellar', 'cheese'), 'cheese'),
  ];
  chests: Part<'chests'> = [
    { id: 'pantry1', ...this.at('grill', 600, -300), loot: { weapon: 'poker', item: 'starch', n: 1 } }, { id: 'pantry2', ...this.at('cellar', -480, -420), loot: { charm: 'oilcan', wax: 1 } },
    { id: 'pantry3', ...this.at('honey', -450, 550), loot: { wax: 2, buttons: 120 } }, { id: 'pantry4', ...this.at('paper', 3000, -420), loot: { item: 'patchkit', n: 1, buttons: 80 } },
    { id: 'pantry5', ...this.at('spice', 3300, 350), loot: { item: 'pepper', n: 3 } }, { id: 'pantry6', ...this.at('hob', 2800, -1000), loot: { wax: 1, buttons: 120 } },
  ];
  exits: Part<'exits'> = [home(this.at('paper', -3200, -250), 'qcrumbs'), { ...this.at('lidded', 60), to: 'jar', secret: 'crack:jar', label: 'A jar with the lid ajar' }];

  scatter: Dressing = { seed: 37, every: 400_000, kinds: [['tin', 58], ['bottle', 48]], by: { paper: [['tin', 58], ['biscuits', 58], ['bottle', 48], ['teapot', 48]], lace: [['jamjar', 58], ['cup', 58], ['teapot', 58], ['biscuits', 58]], bread: [['bottle', 44], ['cheese', 66], ['tin', 58]], comb: [['jamjar', 60]], hob: [['saucepan', 72]], grill: [['saucepan', 68]] } };
}
