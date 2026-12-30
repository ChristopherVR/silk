import { chart, type Dressing } from '../chart.ts';
import { cut, fight, run, prop, rect, lever, falseWall, home } from './kit.ts';
import { Place, type Part } from './place.ts';

/** The drawer, seen from inside: a tray for every sort of thing, and ribbon strung over the gaps. */
export class HaberdasheryDrawer extends Place {
  id = 'drawer';
  name = 'The Haberdashery Drawer';
  says = 'Penny Purse is in the Baron’s court';
  theme: Part<'theme'> = 'drawer';
  keeper: Part<'keeper'> = 'baron';

  map = chart({
    isle: [5800, 3700, 400], baron: [300, -5900, 720], nest: [-6200, -1500, 400, 'crack:nest'], tape: [6100, -1100, 360, 'puzzle:bells'],
  }, ['courtdoor baron 130', 'spoolwall nest 75 crack:nest', 'velvetwall tape 75 puzzle:bells'], {
    rooms: {
      pull: [-2990, 4730, 1120, 950, 'felt'], gate: [-3700, 4060, 1650, 1240, 'felt'],
      rest: [-1820, 3880, 1150, 960, 'tape'], pocket: [-1950, 2560, 850, 740, 'cork'],
      meadow: [120, 3360, 1750, 1540, 'felt'], pins: [2900, 4200, 2900, 1800, 'cork'],
      buttons: [-3900, 1700, 2360, 2770, 'buttons'], tray: [-1850, 1150, 1140, 1650, 'tape'],
      ribbon: [500, 900, 2900, 2080, 'ribbon'], beads: [3300, 1800, 1740, 2120, 'beads'],
      spools: [-3200, -1250, 3400, 2600, 'thread'], thimble: [300, -1200, 2370, 1600, 'felt'],
      velvet: [3300, -975, 2400, 2560, 'velvet'], court: [300, -3900, 1640, 1350, 'velvet'],
    },
    skins: { isle: 'beads', nest: 'thread' }, pts: { courtdoor: [300, -4500], spoolwall: [-4850, -1500], velvetwall: [4450, -1100] },
    // Notches cut in the dividers.
    more: [
      rect(-3080, 3700, -2230, 4060), rect(-4010, 2990, -3690, 3570), rect(-2090, 2850, -1810, 3500),
      { kind: 'lane', x: -1450, y: 3840, x2: -590, y2: 3320, r: 185, skin: 'tape' },
      rect(880, 3750, 1540, 4060), rect(120, 1810, 480, 2730), rect(3130, 2740, 3470, 3410), rect(1840, 1130, 2520, 1470),
      rect(-2820, 1020, -2300, 1380), rect(-1370, 620, -850, 980), rect(-4100, -60, -3700, 420), rect(1360, -1380, 2200, -1020), rect(3120, 210, 3480, 870),
      { ...rect(150, -500, 450, -40), needs: 'lever:drawer' },
      { kind: 'lane', x: 870, y: 1040, x2: 2710, y2: -710, r: 145, skin: 'tape', needs: 'snag:bow' },
    ],
  });

  floor: Part<'floor'> = this.map.floor;
  trails: Part<'trails'> = [[[-3050, 4760], [-3650, 4160], [-3350, 3880], [-1450, 3880], [-590, 3320], [200, 3310], [300, 2810], [300, 1300], [3300, 1300], [3300, -1200], [300, -1200], [300, -1840]], [[300, -3350], [300, -5900]]];
  // Frame the first steps like a proscenium. Leave the centre of the felt clear for a roll.
  props: Part<'props'> = [
    ...prop('spool', 106, [-3420, 4920], [-2710, 4310]), ...prop('stack', 78, [-3240, 5080]), ...prop('thimble', 82, [-2600, 4500]),
    ...prop('reel', 92, [-3940, 4490], [-3310, 3620]), ...prop('pin', 38, [-3780, 4570], [-3120, 3610]),
    ...prop('cushion', 102, [-4270, 3790], [-2660, 4960]), ...prop('button', 76, [-4300, 4030], [-2930, 5080]),
    ...prop('measure', 105, [-2170, 3520]), ...prop('linen', 105, [-1480, 4180]), ...prop('cushion', 104, [-480, 2850], [740, 3850]),
    ...prop('pin', 46, [-300, 2810], [650, 2820], [775, 2960]), ...prop('reel', 134, [710, 990], [1240, 1620]),
    ...prop('bead', 115, [2840, 960], [3730, 1720], [2980, 2250]), ...prop('cushion', 128, [2710, -1760], [4000, -600]),
  ];
  snags = [
    fight('fluff', 'Dust bunnies', 26, [-3650, 4160], [['lint', -3730, 4080]], [['lint', -3900, 4220], ['lint', -3450, 3920]]),
    cut('bow', 'The tailor’s bow', 36, [-215, 3570], [415, 3090]),
    run('pearls', 'String of pearls', 38, 7, [1340, 1280], [1710, 1290], [2100, 1300], [2490, 1320], [2830, 1490], [3140, 1300]),
    fight('pickets', 'The pin patrol', 48, [3280, -1060], [['snip', 3090, -1150], ['lint', 3520, -930]], [['moth', 3460, -1320], ['snip', 3130, -880]]),
  ];
  zips = [{ x: 300, y: -1840, tx: 300, ty: -3350 }, { x: -1750, y: -350, tx: -720, ty: 330 }, { x: 4170, y: 3950, tx: 5520, ty: 3760 }];
  arenas: Part<'arenas'> = [this.arena('baron', 'baron'), this.arena('biglint', 'nest'), this.arena('measure', 'tape')];
  // One in each far corner of the place. You will hear about it before you find them all.
  puzzles: Part<'puzzles'> = [
    { id: 'bells', kind: 'order', look: 'bell', gate: this.at('velvetwall', 25), parts: [this.at('pins', 900, 650), this.at('buttons', -900, 700), this.at('velvet', 800, 900), this.at('spools', 1100, -900)] },
  ];
  curios: Part<'curios'> = [
    { id: 'beads', ...this.at('beads', 650, 700) },
    { id: 'desk', ...this.at('tray', -300, -600) },
    { id: 'sock', look: 'rightsock', ...this.at('spools', 1300, 950), line: 'sock_found', loot: { charm: 'pair', wax: 2 }, needs: 'boss:oddsock', takes: true },
  ];
  lamps = [
    { id: 'drawer', ...this.at('pull', 0, -50), name: 'The Drawer Pull' },
    { id: 'baste', ...this.at('rest', -40, -40), name: 'The Measuring Tape' },
    { id: 'thimble', ...this.at('thimble', 700, 300), name: 'The Upturned Thimble' },
    { id: 'court', ...this.at('court', -450, 200), name: "The Baron's Court" },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['meadow', 330, 200, 'lint', [-300, -230]], ['meadow', 640, -120, 'snip'], ['pocket', 0, 0, 'lint*2'], ['buttons', 0, 300, 'lint*2 snip'], ['buttons', -500, -700, 'moth*2'], ['buttons', 500, -900, 'snip'],
    ['pins', -400, 0, 'snip*2'], ['pins', 500, -400, 'moth*3'], ['pins', -300, 600, 'lint', [600, 600]], ['tray', 100, 200, 'lint*3'], ['ribbon', -700, 300, 'moth*2'], ['ribbon', 700, -500, 'snip*2 lint'], ['ribbon', -200, -700, 'lint*2'],
    ['beads', 200, 500, 'moth*2'], ['beads', 100, -180, 'lint*2', [180, -760]], ['isle', 0, 50, 'lint*2'], ['spools', -800, -500, 'snip*2 moth'], ['spools', 500, 300, 'lint*4'], ['spools', 0, -900, 'moth*2', [900, -900]],
    ['velvet', 340, -895, 'snip*2'], ['velvet', -600, 470, 'moth*2'], ['thimble', -800, 0, 'snip*2 moth'], ['thimble', -120, -240, 'lint*2'], ['court', 500, -300, 'snip lint*2'],
  ]);
  switches: Part<'switches'> = [lever(this.at('thimble', -300, 500), 'drawer'), falseWall(this.at('spoolwall', 10), 'nest')];
  chests: Part<'chests'> = [
    { id: 'drawer1', ...this.at('isle', 180, 60), loot: { charm: 'spare', item: 'pepper', n: 2 } }, { id: 'drawer2', ...this.at('buttons', -950, -1150), loot: { wax: 1, buttons: 80 } },
    { id: 'drawer3', ...this.at('ribbon', 1200, 850), loot: { item: 'sugar', n: 2, buttons: 60 } }, { id: 'drawer4', ...this.at('spools', -1400, 1000), loot: { wax: 1, buttons: 60 } },
    { id: 'drawer5', ...this.at('pocket', -180, -190), loot: { item: 'starch', n: 1, buttons: 50 } }, { id: 'drawer6', ...this.at('velvet', 900, -1000), loot: { item: 'patchkit', n: 1 } },
  ];
  exits: Part<'exits'> = [
    { ...home(this.at('gate', -670, 275), 'qbaize'), label: 'Out to the Patchwork', needs: ['out'], locked: 'Stuffed solid with lint, by order of the Baron.' },
  ];

  scatter: Dressing = {
  seed: 11, every: 360_000, kinds: [['spool', 58], ['cushion', 62]],
  by: { felt: [['spool', 58], ['cushion', 62]], buttons: [['button', 62], ['stack', 56]], tape: [['stack', 52], ['measure', 72], ['thimble', 62]], ribbon: [['reel', 62]], cork: [['pin', 34], ['pin', 34], ['cushion', 62]], beads: [['bead', 52]], thread: [['spool', 62], ['reel', 62], ['linen', 76]], velvet: [['cushion', 62], ['pin', 34]] },
};
}
