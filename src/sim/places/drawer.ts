import { chart, type Dressing } from '../chart.ts';
import { rect, lever, falseWall, home } from './kit.ts';
import { Place, type Part } from './place.ts';

/** The drawer, seen from inside: a tray for every sort of thing, and ribbon strung over the gaps. */
export class HaberdasheryDrawer extends Place {
  id = 'drawer';
  name = 'The Haberdashery Drawer';
  says = 'A place for everything';
  theme: Part<'theme'> = 'drawer';
  keeper: Part<'keeper'> = 'baron';

  map = chart({
    isle: [5800, 3700, 400], baron: [300, -5900, 720], nest: [-6200, -1500, 400, 'crack:nest'], tape: [6100, -1100, 360, 'puzzle:bells'],
  }, ['courtdoor baron 130', 'spoolwall nest 75 crack:nest', 'velvetwall tape 75 puzzle:bells'], {
    rooms: {
      gate: [-3750, 4300, 2300, 1800, 'felt'], meadow: [-600, 3700, 3600, 3000, 'felt'], buttons: [-3900, 1700, 2400, 2900, 'buttons'], tray: [-1850, 1150, 1300, 1800, 'tape'], ribbon: [500, 900, 3000, 2200, 'ribbon'],
      pins: [2900, 4200, 2900, 2000, 'cork'], beads: [3300, 1800, 2100, 2400, 'beads'], spools: [-3200, -1250, 3400, 2600, 'thread'], thimble: [300, -1200, 3000, 1600, 'felt'], velvet: [3300, -975, 2400, 2650, 'velvet'],
      court: [300, -3900, 1800, 1400, 'velvet'],
    },
    skins: { isle: 'beads', nest: 'thread' }, pts: { courtdoor: [300, -4500], spoolwall: [-4850, -1500], velvetwall: [4450, -1100] },
    // Notches cut in the dividers.
    more: [
      rect(-2750, 4080, -2250, 4520), rect(-4000, 3050, -3600, 3500), rect(1100, 4050, 1550, 4500), rect(100, 1900, 500, 2300), rect(3100, 2900, 3500, 3300), rect(1900, 1120, 2350, 1480),
      rect(-2800, 1020, -2400, 1380), rect(-1300, 620, -900, 980), rect(-4100, -50, -3700, 350), rect(1700, -1380, 2200, -1020), rect(3100, 250, 3500, 700), { ...rect(150, -500, 450, -100), needs: 'lever:drawer' },
    ],
  });

  floor: Part<'floor'> = this.map.floor;
  trails: Part<'trails'> = [[[-3750, 4300], [-600, 4300], [300, 3500], [300, 1300], [3300, 1300], [3300, -1200], [300, -1200], [300, -1750]], [[300, -3500], [300, -5900]]];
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
    { id: 'drawer', ...this.at('gate', 0, 200), name: 'The Drawer Pull' },
    { id: 'thimble', ...this.at('thimble', 700, 300), name: 'The Upturned Thimble' },
    { id: 'court', ...this.at('court', -450, 200), name: "The Baron's Court" },
  ];
  mobs: Part<'mobs'> = this.camps([
    ['meadow', -900, 300, 'lint*2'], ['meadow', 900, -500, 'lint*3'], ['meadow', -700, -900, 'lint', [900, -900]], ['meadow', 1000, 900, 'snip'], ['buttons', 0, 300, 'lint*2 snip'], ['buttons', -500, -700, 'moth*2'], ['buttons', 500, -900, 'snip'],
    ['pins', -400, 0, 'snip*2'], ['pins', 500, -400, 'moth*3'], ['pins', -300, 600, 'lint', [600, 600]], ['tray', 100, 200, 'lint*3'], ['ribbon', -700, 300, 'moth*2'], ['ribbon', 700, -500, 'snip*2 lint'], ['ribbon', -200, -700, 'lint*2'],
    ['beads', 200, 500, 'moth*3'], ['beads', -300, -200, 'snip lint*2'], ['isle', 0, 50, 'lint*2'], ['spools', -800, -500, 'snip*2 moth'], ['spools', 500, 300, 'lint*4'], ['spools', 0, -900, 'moth*2', [900, -900]],
    ['velvet', 200, -700, 'snip*3'], ['velvet', -500, 300, 'moth*3'], ['thimble', -800, 0, 'snip*2 moth'], ['thimble', 0, -300, 'lint*2'], ['court', 500, -300, 'snip lint*2'],
  ]);
  switches: Part<'switches'> = [lever(this.at('thimble', -300, 500), 'drawer'), falseWall(this.at('spoolwall', 10), 'nest')];
  chests: Part<'chests'> = [
    { id: 'drawer1', ...this.at('isle', 180, 60), loot: { charm: 'spare', item: 'pepper', n: 2 } }, { id: 'drawer2', ...this.at('buttons', -950, -1150), loot: { wax: 1, buttons: 80 } },
    { id: 'drawer3', ...this.at('ribbon', 1200, 850), loot: { item: 'sugar', n: 2, buttons: 60 } }, { id: 'drawer4', ...this.at('spools', -1400, 1000), loot: { wax: 1, buttons: 60 } },
    { id: 'drawer5', ...this.at('meadow', -1500, -1200), loot: { item: 'starch', n: 1, buttons: 50 } }, { id: 'drawer6', ...this.at('velvet', 900, -1000), loot: { item: 'patchkit', n: 1 } },
  ];
  exits: Part<'exits'> = [
    { ...home(this.at('gate', -850, 100), 'qbaize'), label: 'Out to the Patchwork', needs: ['out'], locked: 'Stuffed solid with lint, by order of the Baron.' },
  ];

  scatter: Dressing = {
  seed: 11, every: 360_000, kinds: [['spool', 58], ['cushion', 62]],
  by: { felt: [['spool', 58], ['cushion', 62]], buttons: [['button', 62], ['stack', 56]], tape: [['stack', 52]], ribbon: [['reel', 62]], cork: [['pin', 34], ['pin', 34], ['cushion', 62]], beads: [['bead', 52]], thread: [['spool', 62], ['reel', 62]], velvet: [['cushion', 62], ['pin', 34]] },
};
}
