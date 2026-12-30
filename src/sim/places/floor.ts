import { chart, type Dressing } from '../chart.ts';
import { prop, lever, falseWall, wick, fight, run, cut } from './kit.ts';
import { Place, type Part } from './place.ts';

/** One great black hollow. You bring the light. */
export class UnderTheFloorboards extends Place {
  id = 'floor';
  name = 'Under the Floorboards';
  says = 'Bring your own light';
  theme: Part<'theme'> = 'floor';
  keeper: Part<'keeper'> = 'mothking';
  depth: Part<'depth'> = [2.4, 1.5];
  dark: Part<'dark'> = 0.93;

  map = chart({
    drop: [0, 4600, 900], joists: [0, 2900, 1000], rubble: [-1500, 3800, 1000], sill: [1600, 3700, 1150], damp: [-3900, 2700, 1200], pipes: [-5000, 900, 1100], webs: [-3900, -700, 1200], wool: [4200, 2500, 1300], nibbled: [5200, 500, 1200], deep: [4100, -1200, 1100],
    hollow: [200, -300, 1300], den: [0, -3300, 700], mothking: [0, -5500, 730], hoard: [-6700, -2500, 330, 'puzzle:boards'], reach: [6700, 3900, 370, 'crack:tape'],
  }, [
    'rubble damp 190', 'sill wool 195', 'deep hollow 90 wick:deep ~string', 'webs hollow 90 wick:webs ~string', 'hollow den 90 wick:hollow ~string', 'den mothking 100', 'joists hollow 100 lever:joists ~beam', 'nibbled denrim 80 lever:den ~beam', 'webs hoard 70 puzzle:boards', 'wool reach 70 crack:tape',
  ], { skins: { damp: 'damp', pipes: 'damp', webs: 'web', wool: 'wool', nibbled: 'nest', deep: 'nest', hollow: 'dust', hoard: 'web', reach: 'wool' }, pts: { denrim: [400, -3300] } });

  floor: Part<'floor'> = this.map.floor;
  props: Part<'props'> = [
    ...prop('post', 150, [-700, 3300], [900, 2700], [2500, 3600], [4970, 1500], [4310, -480], [-3080, 3340], [-4040, 2050], [-4880, -70], [-200, -900], [700, 200]),
    ...prop('matchbox', 121, [-460, 4010], [120, 5140], [1180, 3130], [4980, -1260]),
    ...prop('nail', 40, [-320, 4020], [-275, 4090], [20, 5080], [1090, 3250], [1120, 3350]),
    ...prop('mushroom', 106, [-3900, 3430], [-4600, 1160], [-3380, -1250], [420, -980]),
    ...prop('wool', 142, [3740, 1930], [4240, 3070], [3520, 2320], [4330, 470]),
  ];
  trails: Part<'trails'> = [[[0, 4600], [1600, 3700], [4200, 2500], [5200, 500], [4100, -1200]], [[4100, -1200], [200, -300], [0, -3300], [0, -5500]], [[0, 4580], [-1500, 3800], [-3900, 2700], [-5000, 900], [-3900, -700]]];
  snags = [
    fight('embers', 'Candle thieves', 76, [660, 4190], [['moth', 860, 4310], ['spider', 820, 3990]], [['lint', 460, 3950], ['moth', 870, 4100]]),
    run('fireflies', 'Fireflies', 85, 8, [2360, 3360], [2760, 3160], [3190, 2970], [3530, 2770], [3910, 2560], [4240, 2490]),
    cut('cobweb', 'The spider’s larder', 82, [4690, -125], [5040, -400]),
    fight('dark', 'A rustle in the dark', 96, [-4230, 1590], [['spider', -4100, 1460], ['moth', -4450, 1510]], [['spider', -4370, 1370], ['lint', -4280, 1770]]),
  ];
  arenas: Part<'arenas'> = [this.arena('mothking', 'mothking'), this.arena('tape', 'reach')];
  lamps = [
    { id: 'floor', ...this.at('drop', 0, 100), name: 'Where You Fell' },
    { id: 'deep', ...this.at('hollow', 700, -500), name: 'The Middle of Nowhere' },
    { id: 'den', ...this.at('den', -250, 60), name: 'The Last Candle' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['rubble', -200, 100, 'spider*2'], ['sill', 300, -300, 'moth*2'], ['joists', -360, 10, 'moth'], ['joists', 0, -300, 'spider*2 lint'], ['damp', 200, 300, 'lint*4'], ['damp', -400, -300, 'spider*2'], ['pipes', 0, 0, 'moth*3'], ['pipes', 200, 600, 'spider*2 lint'], ['webs', 500, 400, 'spider*4'],
    ['webs', 200, 700, 'spider', [700, -100]], ['wool', -155, -480, 'lint*3'], ['wool', 880, -600, 'lint*2'], ['wool', 500, 500, 'moth*2'], ['nibbled', 100, 200, 'spider*3'], ['nibbled', 500, -400, 'moth*3'], ['deep', 100, 250, 'spider*2'], ['deep', 760, -660, 'lint*2'], ['deep', 200, -600, 'moth*2'],
    ['hollow', -500, 300, 'spider*3'], ['hollow', -500, -850, 'moth*3', [600, -900]], ['den', 350, -280, 'moth spider'],
  ]);
  switches: Part<'switches'> = [
    wick(this.rim('deep', 'hollow', 160), 'deep'), wick(this.rim('webs', 'hollow', 160), 'webs'), wick(this.rim('hollow', 'den', 160), 'hollow'), wick(this.at('joists', -350, 100), 'one'), wick(this.at('wool', -300, 700), 'two'), wick(this.at('damp', 100, -700), 'three'), wick(this.at('nibbled', -500, 100), 'four'), wick(this.at('pipes', -500, -300), 'five'),
    lever(this.at('hollow', -300, 900), 'joists'), lever(this.at('den', -350, 400), 'den'), falseWall(this.rim('wool', 'reach'), 'tape'),
  ];
  curios: Part<'curios'> = [{ id: 'bench', ...this.at('drop', -500, 300) }, { id: 'hairpin', ...this.at('nibbled', 700, 450) }];
  puzzles: Part<'puzzles'> = [{
    id: 'boards', kind: 'path', look: 'arrow', gate: this.rim('webs', 'hoard'), r: 34,
    // A knight's walk round eight boards, and then the middle.
    parts: [[-150, -135], [150, 0], [-150, 135], [0, -135], [150, 135], [-150, 0], [150, -135], [0, 135], [0, 0]].map(([x, y]) => this.at('webs', -200 + x!, -200 + y!)),
  }];
  chests: Part<'chests'> = [
    { id: 'floor1', ...this.at('pipes', -700, 300), loot: { charm: 'sequin', wax: 3 } }, { id: 'floor2', ...this.at('hoard', -80), loot: { charm: 'moonlight', wax: 3, buttons: 600 } },
    { id: 'floor3', ...this.at('wool', 800, -500), loot: { wax: 2, buttons: 260 } }, { id: 'floor4', ...this.at('deep', 650, -500), loot: { item: 'patchkit', n: 2, buttons: 260 } }, { id: 'floor5', ...this.at('damp', -700, 500), loot: { item: 'sugar', n: 3 } },
  ];
  exits: Part<'exits'> = [{ ...this.at('drop', 500, 300), to: 'attic', label: 'Back up to the attic' }];

  scatter: Dressing = { seed: 71, every: 520_000, kinds: [['matchbox', 70], ['nail', 34]], by: { damp: [['mushroom', 50], ['mushroom', 50], ['nail', 34]], web: [['cocoon', 54]], wool: [['wool', 66]], nest: [['crumb', 60], ['matchbox', 70]], dust: [['nail', 34], ['crumb', 60]] }, big: 5 };
}
