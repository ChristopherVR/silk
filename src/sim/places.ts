import { chart, dress, type Camp } from './chart.ts';
import type { AllyId } from './allies.ts';
import { dist } from './math.ts';
import type { Ride, Trap } from './terrain.ts';
import type { MobKind, StrayKind } from './types.ts';
import type { Floor, Isle, ZonePlan } from './zone.ts';

/**
 * The maps. No two are the same kind of place: each has a shape, a floor, a cast and a trick (boats,
 * ribbons, burners, trains, presses, the dark, turning rings, ice) that none of the others has.
 *
 * Each is big enough to get lost in: a worn trail runs from the first lamp to the boss, and
 * everything worth having is off it. The rule for a mini-boss is that nobody meets one by accident.
 * test/zones.test.ts holds them all to that. `pnpm sheet map:drawer` draws one from above.
 */
const rect = (x0: number, y0: number, x1: number, y1: number): Floor => ({ kind: 'rect', x0, y0, x1, y1 });
const prop = (kind: string, r: number, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y, r }));
/** The way back out to the island a place stands on. */
const home = (p: { x: number; y: number }, lamp: string) => ({ ...p, to: 'quilt', lamp, label: 'Back to the Patchwork' });
const disc = (x: number, y: number, r: number): Floor => ({ kind: 'circle', x, y, r });
const mob = (kind: MobKind, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y }));
/** A row of puzzle parts, left to right. */
const row = (p: { x: number; y: number }, ...xs: number[]) => xs.map((x) => ({ x: p.x + x, y: p.y }));
const lever = (p: { x: number; y: number }, id: string) => ({ kind: 'lever' as const, ...p, sets: `lever:${id}` });
/** A wall that is not one, for those who hit walls. */
const falseWall = (p: { x: number; y: number }, id: string) => ({ kind: 'crack' as const, ...p, sets: `crack:${id}`, faint: true as const });

/** Things that go off by the clock: how far across, how often, and where, each with its own head start. */
const beat = (kind: Trap['kind'], r: number, every: number, ...at: [x: number, y: number, from: number][]): Trap[] => at.map(([x, y, from]) => ({ kind, x, y, r, every, from }));
const wick = (p: { x: number; y: number }, id: string) => ({ kind: 'wick' as const, ...p, sets: `wick:${id}` });
/** So many trains sharing one line, each an engine you do not want to meet and some trucks that you do. */
function trains(stops: [number, number][], n: number, trucks: number): Ride[] {
  const speed = 300;
  const lap = stops.reduce((s, a, i) => s + Math.round((dist(a[0], a[1], ...stops[(i + 1) % stops.length]!) / speed) * 60), 0);
  return Array.from({ length: n }, (_, i) => {
    const from = Math.round((i * lap) / n);
    const car = (k: number) => ({ stops, speed, wait: 0, loop: true as const, from: from - k * 44 });
    return [{ look: 'engine', r: 92, hits: 16, ...car(0) }, ...Array.from({ length: trucks }, (_, k) => ({ look: 'truck', r: 112, ...car(k + 1) }))];
  }).flat();
}

export const THREADS = ['thread:red', 'thread:blue', 'thread:gold', 'thread:green'];

const box: ZonePlan = {
  id: 'box', name: 'The Sewing Box', says: 'Mind the pins', theme: 'box',
  floor: [rect(-660, -420, 660, 460), rect(-110, -640, 110, -330), { ...rect(600, 20, 1700, 160), needs: 'egg:dummy' }, { ...disc(1950, 90, 370), needs: 'egg:dummy' }],
  props: [...prop('spool', 58, [-420, 360], [440, 350]), ...prop('button', 60, [-250, -330]), ...prop('cushion', 62, [260, -320])],
  arenas: [{ id: 'enough', x: 1950, y: 90, r: 370, needs: 'egg:dummy' }], lamps: [{ id: 'box', x: 0, y: 60, name: 'The Sewing Box' }], mobs: mob('dummy', [150, 340]), switches: [],
  chests: [{
    id: 'rag', x: -560, y: 400, loot: { charm: 'patchwork', wax: 5, buttons: 1000 }, locked: 'Held shut with five odd patches, from five odd places',
    needs: ['boss:measure', 'boss:oddsock', 'boss:crust', 'boss:roly', 'boss:unpicker'],
  }],
  curios: [{ id: 'cube', x: 540, y: -370 }],
  exits: [
    { x: -600, y: 60, to: 'quilt', lamp: 'qmiddle', label: 'The Patchwork, out past the lid' },
    // Not a zone: the trunk lays out a new voyage each time it is opened.
    { x: -80, y: 385, to: 'trunk', art: 'trunk', needs: ['boss:baron'], label: 'The Steamer Trunk', locked: 'A steamer trunk, strapped shut. The Baron keeps the scissors.' },
    { x: 0, y: -590, to: 'machine', needs: THREADS, label: 'The Machine', locked: 'Four threads open this door: red, blue, gold and green.' },
  ],
  npcs: [{ id: 'specs', x: -170, y: -70 }],
};

/** Somebody's house, and them outside it once they are free. */
const lodging = (of: AllyId, x: number, y: number, dx: number, dy: number) => ({
  prop: { kind: `home_${of}`, x, y, r: 66, of }, npc: { id: of, x: x + dx, y: y + dy, needs: `ally:${of}` },
});
const LODGINGS = [
  lodging('penny', -400, -90, 125, 30), lodging('iron', 390, 70, -60, 130),
  lodging('tuppence', -1240, 60, -50, 120),
  lodging('lather', -960, -1600, 50, 125), lodging('dolly', -580, -1590, -20, 125),
  lodging('crumb', 1470, -520, -30, 125), lodging('cosy', 1640, -150, -125, 40),
  lodging('colette', 680, -1930, -40, 125), lodging('wick', 780, -1440, -125, 30),
  lodging('flurry', 960, 790, 75, 110), lodging('salt', 1270, 720, 10, 130), lodging('cork', 1540, 920, -40, 125), lodging('bulb', 1540, 1240, -120, -30), lodging('nod', 1270, 1390, 125, -20),
];
/** The islands of the Patchwork, and what stands between here and there. */
const ISLES: Isle[] = [
  { id: 'middle', name: 'The Middle Patch', lamp: 'qmiddle', x: 0, y: 0, r: 520 },
  { id: 'baize', name: 'Baize Hill', lamp: 'qbaize', x: -1400, y: 300, r: 420 },
  { id: 'wash', name: 'Washday Green', lamp: 'qwash', x: -790, y: -1375, r: 470 },
  { id: 'crumbs', name: 'Crumb Corner', lamp: 'qcrumbs', x: 1350, y: -250, r: 430 },
  { id: 'moonlit', name: 'The Moonlit Patch', lamp: 'qmoonlit', x: 500, y: -1650, r: 460 },
  { id: 'cove', name: 'Keepsake Cove', lamp: 'qcove', x: 1200, y: 1050, r: 470 },
  { id: 'rock', name: 'Thimble Rock', lamp: 'qrock', x: 2080, y: 430, r: 270 },
  { id: 'step', name: 'The Doorstep', lamp: 'qstep', x: -640, y: 1400, r: 380 },
];
/**
 * Somebody who would rather not be found: a ring a long way out past an island, with a scrap of
 * hem to follow and nothing else on the way. `hem` is corner to corner, starting on the island.
 */
const stray = (id: StrayKind, r: number, ...hem: [number, number][]) => {
  const [x, y] = hem.at(-1)!;
  const way = hem.slice(1).map(([bx, by], i): Floor => ({ kind: 'lane', x: hem[i]![0], y: hem[i]![1], x2: bx, y2: by, r: 62 }));
  return { arena: { id, x, y, r }, floor: [disc(x, y, r), ...way] };
};
const STRAYS_AT = [
  stray('cuckoo', 370, [1550, -560], [1550, -1330], [2250, -1330], [2250, -2050], [2650, -2500]),
  stray('eight', 345, [-1500, 640], [-1500, 1180], [-2150, 1180], [-2150, 1750], [-2700, 1900]),
  stray('brolly', 350, [-640, 1580], [-640, 2350], [-1300, 2350], [-1900, 2700]),
  stray('oddsock', 370, [-1190, -1270], [-1950, -1270], [-1950, -700], [-2700, -700]),
  stray('wobble', 350, [1720, -330], [2500, -330], [2500, -900], [3250, -1050]),
  stray('underbed', 360, [330, -2050], [330, -2650], [-500, -2650], [-500, -3200], [-1000, -3350]),
  stray('fortune', 370, [1180, 1460], [1180, 2050], [750, 2050], [750, 2650], [300, 2850]),
  stray('goose', 320, [2300, 480], [3100, 480], [3100, -50], [3750, -100]),
];
/** The world between the levels: a quilt she never finished. Every patch is an island. */
const quilt: ZonePlan = {
  id: 'quilt', name: 'The Patchwork', theme: 'quilt', isles: ISLES,
  floor: [
    disc(0, 0, 520), disc(-1400, 300, 420), rect(-1070, 230, -330, 370),
    rect(-1250, -1700, -330, -1050), { ...rect(-470, -1130, -330, -260), needs: 'boss:baron' },
    disc(1350, -250, 430), { ...rect(330, -320, 1000, -180), needs: 'boss:baron' },
    disc(500, -1650, 460), { ...rect(-430, -1500, 180, -1360), needs: 'boss:mangle' }, { ...rect(1180, -1720, 1320, -580), needs: 'boss:kettle' }, { ...rect(880, -1720, 1320, -1580), needs: 'boss:kettle' },
    disc(1200, 1050, 470), { ...rect(230, 370, 370, 1120), needs: 'boss:baron' }, { ...rect(230, 980, 830, 1120), needs: 'boss:baron' },
    rect(-1000, 1150, -280, 1650), rect(-420, 330, -280, 1260),
    disc(2080, 430, 270),
    ...STRAYS_AT.flatMap((o) => o.floor),
  ],
  props: [
    ...LODGINGS.map((l) => l.prop),
    ...prop('spool', 58, [-1640, 440], [170, -1720]), ...prop('button', 60, [-1180, 440], [1180, -480]), ...prop('blocks', 60, [330, -1420]),
    ...prop('soap', 56, [-1140, -1110]), ...prop('cup', 58, [1210, 30]), ...prop('wellies', 54, [-900, 1240]), ...prop('cushion', 62, [2210, 580]),
  ],
  arenas: STRAYS_AT.map((o) => o.arena),
  lamps: [
    { id: 'qmiddle', x: 0, y: 60 }, { id: 'qbaize', x: -1390, y: 330 }, { id: 'qwash', x: -760, y: -1300 }, { id: 'qcrumbs', x: 1310, y: -190 },
    { id: 'qmoonlit', x: 470, y: -1600 }, { id: 'qcove', x: 1200, y: 1060 }, { id: 'qrock', x: 2040, y: 520 }, { id: 'qstep', x: -560, y: 1470 },
  ].map((l) => ({ ...l, name: ISLES.find((i) => i.lamp === l.id)!.name })),
  mobs: [
    ...mob('lint', [-1560, 340], [-1330, 560], [-1420, 620]), ...mob('moth', [-1180, -1300], [600, -1330]), ...mob('peg', [-100, -1430]), ...mob('cog', [1250, -1300], [1250, -950]),
    ...mob('soldier', [2010, 270], [2150, 270]), ...mob('popper', [2210, 380], [1930, 370]),
  ],
  switches: [],
  chests: [
    { id: 'quilt1', x: -1680, y: 190, loot: { item: 'sugar', n: 2, buttons: 60 } },
    { id: 'quilt2', x: -420, y: -1600, loot: { wax: 2, item: 'patchkit', n: 1 } },
    { id: 'quilt3', x: 1250, y: -1655, loot: { wax: 2, buttons: 200 } },
    { id: 'quilt4', x: 2090, y: 260, guard: true, loot: { wax: 4, buttons: 300 } },
    { id: 'quilt5', x: -930, y: 1570, loot: { item: 'starch', n: 2, buttons: 40 } },
  ],
  exits: [
    { x: 60, y: -400, to: 'box', lamp: 'box', label: 'The Sewing Box' },
    { x: -1530, y: 60, to: 'drawer', label: 'The Haberdashery Drawer' },
    { x: -1150, y: -1420, to: 'laundry', needs: ['boss:baron'], label: 'The Washing Line', locked: 'Tied shut. The Baron keeps the scissors.' },
    { x: 1210, y: -360, to: 'pantry', needs: ['boss:baron'], label: 'The Pantry', locked: 'Tied shut. The Baron keeps the scissors.' },
    { x: 440, y: -1980, to: 'attic', needs: ['boss:mangle', 'boss:kettle'], label: 'The Attic', locked: 'The hatch wants two colours: blue and gold.' },
    // Boats go from one island to another: a way out of the Patchwork that comes straight back in.
    { x: 1625, y: 1080, to: 'quilt', lamp: 'qrock', art: 'boat', label: 'The paper boat, to Thimble Rock' },
    { x: 1910, y: 560, to: 'quilt', lamp: 'qcove', art: 'boat', label: 'The paper boat, to Keepsake Cove' },
    // Nothing sets this flag yet. It is where the story leaves the house.
    { x: -600, y: 1220, to: 'outside', art: 'frontdoor', needs: ['outside'], label: 'Outside', locked: 'The front door, sewn right round. Through the letterbox: rain, long grass, and something enormous, humming.' },
  ],
  npcs: [...LODGINGS.map((l) => l.npc), { id: 'pair', x: -1000, y: -1130, needs: 'curio:sock' }],
  curios: [
    { id: 'telescope', x: 860, y: -1690, line: 'telescope', loot: { wax: 1, buttons: 80 } },
    { id: 'mat', x: -440, y: 1230, line: 'mat', loot: { item: 'sugar', n: 2 } },
  ],
};

/** The drawer, seen from inside: a tray for every sort of thing, and ribbon strung over the gaps. */
function drawer(): ZonePlan {
  const m = chart({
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
  return dress({
    id: 'drawer', name: 'The Haberdashery Drawer', says: 'A place for everything', theme: 'drawer', keeper: 'baron', floor: m.floor, props: [],
    trails: [[[-3750, 4300], [-600, 4300], [300, 3500], [300, 1300], [3300, 1300], [3300, -1200], [300, -1200], [300, -1750]], [[300, -3500], [300, -5900]]],
    zips: [{ x: 300, y: -1840, tx: 300, ty: -3350 }, { x: -1750, y: -350, tx: -720, ty: 330 }, { x: 4170, y: 3950, tx: 5520, ty: 3760 }],
    arenas: [m.arena('baron', 'baron'), m.arena('biglint', 'nest'), m.arena('measure', 'tape')],
    // One in each far corner of the place. You will hear about it before you find them all.
    puzzles: [{ id: 'bells', kind: 'order', look: 'bell', gate: m.at('velvetwall', 25), parts: [m.at('pins', 900, 650), m.at('buttons', -900, 700), m.at('velvet', 800, 900), m.at('spools', 1100, -900)] }],
    curios: [{ id: 'beads', ...m.at('beads', 650, 700) }, { id: 'desk', ...m.at('tray', -300, -600) }, { id: 'sock', look: 'rightsock', ...m.at('spools', 1300, 950), line: 'sock_found', loot: { charm: 'pair', wax: 2 }, needs: 'boss:oddsock', takes: true }],
    lamps: [{ id: 'drawer', ...m.at('gate', 0, 200), name: 'The Drawer Pull' }, { id: 'thimble', ...m.at('thimble', 700, 300), name: 'The Upturned Thimble' }, { id: 'court', ...m.at('court', -450, 200), name: "The Baron's Court" }],
    mobs: m.camps([
      ['meadow', -900, 300, 'lint*2'], ['meadow', 900, -500, 'lint*3'], ['meadow', -700, -900, 'lint', [900, -900]], ['meadow', 1000, 900, 'snip'], ['buttons', 0, 300, 'lint*2 snip'], ['buttons', -500, -700, 'moth*2'], ['buttons', 500, -900, 'snip'],
      ['pins', -400, 0, 'snip*2'], ['pins', 500, -400, 'moth*3'], ['pins', -300, 600, 'lint', [600, 600]], ['tray', 100, 200, 'lint*3'], ['ribbon', -700, 300, 'moth*2'], ['ribbon', 700, -500, 'snip*2 lint'], ['ribbon', -200, -700, 'lint*2'],
      ['beads', 200, 500, 'moth*3'], ['beads', -300, -200, 'snip lint*2'], ['isle', 0, 50, 'lint*2'], ['spools', -800, -500, 'snip*2 moth'], ['spools', 500, 300, 'lint*4'], ['spools', 0, -900, 'moth*2', [900, -900]],
      ['velvet', 200, -700, 'snip*3'], ['velvet', -500, 300, 'moth*3'], ['thimble', -800, 0, 'snip*2 moth'], ['thimble', 0, -300, 'lint*2'], ['court', 500, -300, 'snip lint*2'],
    ]),
    switches: [lever(m.at('thimble', -300, 500), 'drawer'), falseWall(m.at('spoolwall', 10), 'nest')],
    chests: [
      { id: 'drawer1', ...m.at('isle', 180, 60), loot: { charm: 'spare', item: 'pepper', n: 2 } }, { id: 'drawer2', ...m.at('buttons', -950, -1150), loot: { wax: 1, buttons: 80 } },
      { id: 'drawer3', ...m.at('ribbon', 1200, 850), loot: { item: 'sugar', n: 2, buttons: 60 } }, { id: 'drawer4', ...m.at('spools', -1400, 1000), loot: { wax: 1, buttons: 60 } },
      { id: 'drawer5', ...m.at('meadow', -1500, -1200), loot: { item: 'starch', n: 1, buttons: 50 } }, { id: 'drawer6', ...m.at('velvet', 900, -1000), loot: { item: 'patchkit', n: 1 } },
    ],
    exits: [{ ...home(m.at('gate', -850, 100), 'qbaize'), label: 'Out to the Patchwork', needs: ['out'], locked: 'Stuffed solid with lint, by order of the Baron.' }], npcs: [],
  }, {
    seed: 11, every: 360_000, kinds: [['spool', 58], ['cushion', 62]],
    by: { felt: [['spool', 58], ['cushion', 62]], buttons: [['button', 62], ['stack', 56]], tape: [['stack', 52]], ribbon: [['reel', 62]], cork: [['pin', 34], ['pin', 34], ['cushion', 62]], beads: [['bead', 52]], thread: [['spool', 62], ['reel', 62]], velvet: [['cushion', 62], ['pin', 34]] },
  });
}

/** Wash day has got out of hand. Sheets float in the suds, and the soap is the ferry. */
function laundry(): ZonePlan {
  const m = chart({
    dock: [-3900, 4300, 950], pier: [-2900, 3900, 700], front: [400, 4000, 900], bulge: [1500, 3600, 850], fold: [100, 3100, 650], floral: [4400, 2900, 950], hem: [3900, 1800, 700],
    middle: [1000, 700, 1000], midwest: [-200, 300, 750], mideast: [1900, 0, 650], wool: [-3400, 900, 950], sleeve: [-4300, 200, 700], pegs: [-3900, -2900, 900], cuffs: [-2900, -3500, 700], lines: [-1100, -3500, 820],
    yard: [900, -3200, 650], mangle: [900, -5300, 740], pump: [4700, -1500, 800], sock: [6200, -3000, 370, 'puzzle:taps'], tub: [6600, 3700, 410, 'crack:tub'],
  }, [
    'midwest wool 110 ~duckboard', 'cuffs lines 140 ~duckboard', 'lines yard 140 ~duckboard', 'yard mangle 130', 'dock wool 100 lever:laundry ~duckboard', 'mideast yard 100 lever:line ~duckboard', 'floral tub 75 crack:tub', 'pump sock 75 puzzle:taps',
  ], { skins: { dock: 'stripes', pier: 'stripes', front: 'gingham', bulge: 'gingham', fold: 'gingham', floral: 'floral', hem: 'floral', middle: 'towel', midwest: 'towel', mideast: 'towel', wool: 'knit', sleeve: 'knit', pegs: 'stripes', cuffs: 'stripes', lines: 'dots', yard: 'dots', pump: 'gingham', sock: 'knit', tub: 'towel' } });
  const ferry = (look: string, ...stops: [number, number][]): Ride => ({ look, r: 165, speed: 235, wait: 170, stops });
  return dress({
    id: 'laundry', name: 'The Washing Line', says: 'Suds, as far as the eye can see', theme: 'laundry', depth: [1.35, 1.12], keeper: 'mangle', floor: m.floor, props: [],
    trails: [[[-3900, 4300], [-2300, 3900]], [[-400, 4000], [400, 3900], [100, 3100], [60, 2560]], [[-150, 900], [-200, 300], [-3400, 900], [-4300, 200], [-4300, -400]], [[-4150, -2150], [-3900, -2900], [-2900, -3500], [-1100, -3500], [900, -3200], [900, -5300]]],
    rides: [
      ferry('soap', [-2130, 3900], [-570, 4000]), ferry('soap', [60, 2380], [-160, 1120]), ferry('soap', [-4300, -570], [-4150, -1970]),
      ferry('basin', [2410, 3600], [3420, 3050]), ferry('basin', [3130, 1750], [1960, 1130]), ferry('basin', [2610, -50], [3970, -1060]),
    ],
    spills: [
      { kind: 'suds', at: { kind: 'circle', x: 1500, y: 3600, r: 520 } }, { kind: 'suds', at: { kind: 'circle', x: 1100, y: 800, r: 560 } }, { kind: 'suds', at: { kind: 'circle', x: -3900, y: -3000, r: 460 } }, { kind: 'suds', at: { kind: 'circle', x: 4500, y: 2800, r: 500 } },
      { kind: 'suds', at: { kind: 'circle', x: 4700, y: -1350, r: 440 } },
    ],
    arenas: [m.arena('mangle', 'mangle'), m.arena('snapper', 'tub'), m.arena('soak', 'sock')],
    puzzles: [{ id: 'taps', kind: 'flip', look: 'tap', gate: m.rim('pump', 'sock'), start: [0, 1, 1, 1, 0], parts: row(m.at('pump', 0, -420), -260, -130, 0, 130, 260) }],
    curios: [{ id: 'pipe', ...m.at('pump', -420, 400), loot: { buttons: 100 } }, { id: 'goose', ...m.at('pegs', -550, 350) }],
    lamps: [{ id: 'laundry', ...m.at('dock', -100, 100), name: 'The First Peg' }, { id: 'sheets', ...m.at('midwest', -300, 200), name: 'Between the Sheets' }, { id: 'yard', ...m.at('yard', 200, 60), name: 'The Drying Yard' }],
    mobs: m.camps([
      ['pier', 0, 150, 'peg*2'], ['front', 100, 300, 'duck*2'], ['front', -300, -300, 'peg*2'], ['bulge', 100, 0, 'duck peg'], ['fold', 0, 100, 'sock*2'], ['floral', 200, 200, 'sock*3'], ['floral', -300, -400, 'duck*2'], ['hem', 0, 100, 'peg*2 lint'],
      ['middle', 200, 0, 'duck*2 peg'], ['middle', -300, 500, 'sock*2'], ['mideast', 0, 0, 'peg*3'], ['midwest', 200, -300, 'peg', [-300, -400]], ['wool', 100, 0, 'sock*3'], ['wool', -300, 550, 'lint*3'], ['sleeve', 0, 0, 'lint*2 peg'],
      ['pump', 200, 200, 'duck*2 sock'], ['pegs', 0, 0, 'peg*3'], ['pegs', 300, 500, 'duck*2'], ['cuffs', 0, 100, 'sock*2'], ['lines', 0, 0, 'duck*3'], ['lines', -300, -400, 'peg*2', [350, -450]], ['yard', -300, 150, 'peg sock'],
    ]),
    switches: [lever(m.at('wool', -250, -600), 'laundry'), lever(m.at('yard', -350, -300), 'line'), falseWall(m.rim('floral', 'tub'), 'tub')],
    chests: [
      { id: 'laundry1', ...m.at('pump', 500, 300), loot: { weapon: 'icicle', item: 'sugar', n: 1 } }, { id: 'laundry2', ...m.at('bulge', 550, 350), loot: { charm: 'hem', wax: 1 } },
      { id: 'laundry3', ...m.at('hem', 350, -350), loot: { wax: 2, buttons: 120 } }, { id: 'laundry4', ...m.at('pegs', -650, -250), loot: { item: 'starch', n: 2, buttons: 80 } },
      { id: 'laundry5', ...m.at('mideast', 350, -350), loot: { item: 'pepper', n: 3 } }, { id: 'laundry6', ...m.at('lines', 200, -650), loot: { wax: 1, buttons: 120 } },
    ],
    exits: [home(m.at('dock', -700, -100), 'qwash'), { ...m.at('dock', -600, 450), to: 'sill', needs: ['boss:mangle'], label: 'The Windowsill', locked: 'The window sticks. Madame Mangle painted it shut.' }], npcs: [],
  }, { seed: 23, kinds: [['soap', 56], ['basket', 64], ['linen', 60], ['bigpeg', 40]], every: 420_000 });
}

/** Three long shelves, each a different sort of sticky, and then the hob. */
function pantry(): ZonePlan {
  const m = chart({
    honey: [-5500, 2700, 900], cellar: [6000, 2500, 850], lidded: [5300, 4500, 320, 'crack:jar'], trap: [-7100, 500, 390, 'crack:trap'], grill: [5600, -1700, 900], pie: [6400, -3900, 380, 'puzzle:pan'], cheese: [7700, 1300, 370, 'crack:cheese'], kettle: [0, -4700, 730],
  }, [
    'a1 a2 190 ~ruler', 'b1 b2 190 ~ruler', 'c1 c2 190 ~ruler', 'shelf honey 170 ~bread', 'shelf cellar 170 ~bread', 'hob grill 210 ~hob', 'hob kettle 130 ~hob', 'a3 a4 120 lever:pantry ~ruler', 'c3 c4 120 lever:shelf ~ruler',
    'jars lidded 75 crack:jar', 'spicewall trap 75 crack:trap', 'grill pie 75 puzzle:pan', 'cellar cheese 75 crack:cheese',
  ], {
    rooms: { paper: [-400, 4500, 7000, 1250, 'paper'], shelf: [600, 2600, 7400, 1250, 'lace'], spice: [-800, 700, 7400, 1250, 'bread'], hob: [400, -1900, 6400, 2600, 'hob'] },
    skins: { honey: 'comb', cellar: 'lace', grill: 'grill', pie: 'grill', trap: 'bread', cheese: 'lace' },
    pts: { a1: [2600, 4300], a2: [2600, 2800], b1: [-2600, 2400], b2: [-2600, 900], c1: [2400, 500], c2: [2400, -900], a3: [-2300, 4300], a4: [-2300, 2800], c3: [-1900, 500], c4: [-1900, -900], jars: [3080, 4500], spicewall: [-4480, 600] },
  });
  return dress({
    id: 'pantry', name: 'The Pantry', says: 'Mind the hob', theme: 'pantry', depth: [1.35, 1.12], keeper: 'kettle', floor: m.floor, props: [],
    trails: [[[-3200, 4600], [2600, 4400], [2600, 2600], [-2600, 2600], [-2600, 700], [2400, 700], [2400, -1300], [200, -1900], [0, -4700]]],
    spills: [
      { kind: 'honey', at: { kind: 'circle', x: -5700, y: 2850, r: 560 } }, { kind: 'honey', at: { kind: 'circle', x: -600, y: 2850, r: 300 } }, { kind: 'honey', at: { kind: 'lane', x: -3000, y: 2100, x2: -1800, y2: 2200, r: 90 } },
      { kind: 'jam', at: { kind: 'circle', x: 900, y: 2350, r: 260 } }, { kind: 'jam', at: { kind: 'lane', x: -200, y: 450, x2: 1100, y2: 520, r: 130 } }, { kind: 'jam', at: { kind: 'circle', x: 6200, y: 2350, r: 420 } },
    ],
    traps: [
      ...beat('burner', 230, 480, [-1500, -2500, 0], [-300, -2500, 120], [900, -2500, 240], [2100, -2500, 360], [-1500, -1400, 240], [-300, -1400, 360], [900, -1400, 0], [2100, -1700, 120]),
      ...beat('burner', 190, 420, [5250, -2000, 0], [5900, -2000, 140], [5600, -1350, 280]), ...beat('steam', 130, 360, [-900, 900, 0], [300, 900, 120], [1500, 900, 240]),
    ],
    arenas: [m.arena('kettle', 'kettle'), m.arena('marshal', 'trap'), m.arena('crust', 'pie'), m.arena('cheese', 'cheese')],
    puzzles: [{ id: 'pan', kind: 'lure', look: 'pan', gate: m.rim('grill', 'pie'), mob: 'popper', need: 3, r: 135, parts: [m.at('grill', 350, 450)] }],
    curios: [{ id: 'sponge', ...m.at('cellar', 450, 450) }, { id: 'stick', ...m.at('honey', -650, -350), loot: { item: 'sugar', n: 2 } }, { id: 'toaster', ...m.at('hob', -2850, 950) }, { id: 'beans', ...m.at('paper', 900, 420) }],
    lamps: [{ id: 'pantry', ...m.at('paper', -2800, 100), name: 'The Bottom Shelf' }, { id: 'shelf', ...m.at('spice', -2800, 250), name: 'The Middle Shelf' }, { id: 'stovetop', ...m.at('hob', -1400, -1000), name: 'The Cold Ring' }],
    mobs: m.camps([
      ['paper', -1300, 100, 'ant*4'], ['paper', 200, -200, 'ant*3'], ['paper', 1500, 200, 'ant*4 popper'], ['paper', -400, 350, 'ant', [800, -350]], ['shelf', 2900, 100, 'bee*3'], ['shelf', 1200, 200, 'ant*4'], ['shelf', -900, -200, 'bee*2 ant*2'],
      ['shelf', -2700, 200, 'peg*2'], ['honey', 100, 200, 'bee*4'], ['honey', 400, -400, 'ant*4'], ['cellar', 0, 0, 'peg*3'], ['cellar', -300, 450, 'bee*2'], ['spice', -900, -200, 'popper*3'], ['spice', 500, 200, 'ant*3 bee'], ['spice', 2300, -200, 'peg*2 popper'],
      ['spice', -3200, -300, 'ant*3'], ['hob', 2400, 700, 'popper*2'], ['hob', 600, 100, 'popper*3'], ['hob', -900, -100, 'peg*2'], ['hob', -2500, 0, 'popper*3', [-2500, -800]], ['grill', -350, -200, 'popper*3'], ['grill', 100, -500, 'popper*2'],
    ]),
    switches: [lever(m.at('shelf', -3400, -200), 'pantry'), lever(m.at('hob', -2700, 700), 'shelf'), { kind: 'crack', ...m.at('jars', 0), sets: 'crack:jar' }, falseWall(m.at('spicewall', 10), 'trap'), falseWall(m.rim('cellar', 'cheese'), 'cheese')],
    chests: [
      { id: 'pantry1', ...m.at('grill', 600, -300), loot: { weapon: 'poker', item: 'starch', n: 1 } }, { id: 'pantry2', ...m.at('cellar', -480, -420), loot: { charm: 'oilcan', wax: 1 } },
      { id: 'pantry3', ...m.at('honey', -450, 550), loot: { wax: 2, buttons: 120 } }, { id: 'pantry4', ...m.at('paper', 3000, -420), loot: { item: 'patchkit', n: 1, buttons: 80 } },
      { id: 'pantry5', ...m.at('spice', 3300, 350), loot: { item: 'pepper', n: 3 } }, { id: 'pantry6', ...m.at('hob', 2800, -1000), loot: { wax: 1, buttons: 120 } },
    ],
    exits: [home(m.at('paper', -3200, -250), 'qcrumbs'), { ...m.at('lidded', 60), to: 'jar', secret: 'crack:jar', label: 'A jar with the lid ajar' }], npcs: [],
  }, { seed: 37, every: 400_000, kinds: [['tin', 58], ['bottle', 48]], by: { paper: [['tin', 58], ['bottle', 48]], lace: [['jamjar', 58], ['cup', 58]], bread: [['bottle', 44], ['cheese', 66], ['tin', 58]], comb: [['jamjar', 60]], hob: [['saucepan', 72]], grill: [['saucepan', 68]] } });
}

/** A town on a rug, with a railway. The rest of the attic is a long way off, and the train goes there. */
function attic(): ZonePlan {
  const m = chart({
    trunk: [-5400, 1000, 950], loft: [4500, -3000, 950], gallery: [3400, -5200, 760], jack: [900, -6300, 740], boards: [-4900, 3900, 330, 'crack:floor'], barracks: [-7600, -500, 420, 'crack:barracks'], ball: [7800, 4000, 370, 'puzzle:blocks'], stable: [6700, -3700, 370, 'crack:dapple'],
  }, [
    'west trunk 190 ~board', 'trunk cot 180 ~board', 'east books 190 ~board', 'books dolls 170 ~board', 'hill loft 190 ~board', 'loft gallery 180 ~board', 'gallery jack 130', 'corner loft 110 lever:attic ~board', 'hill gallery 110 lever:loft ~board',
    'southwest boards 75 crack:floor', 'trunk barracks 75 crack:barracks', 'books ball 75 puzzle:blocks', 'loft stable 75 crack:dapple',
  ], {
    rooms: { town: [0, 1900, 7600, 5600, 'town'], cot: [-5300, -1600, 2200, 1700, 'patchwork'], books: [5500, 2400, 2200, 2400, 'books'], dolls: [5600, -500, 2200, 1900, 'parlour'], hill: [0, -3100, 5600, 1700, 'hill'] },
    skins: { trunk: 'board', loft: 'board', gallery: 'parlour', barracks: 'board', ball: 'board', boards: 'board', stable: 'patchwork' },
    pts: { west: [-3700, 1000], east: [3700, 2400], corner: [3500, -700], southwest: [-3750, 3900], hatch: [2900, 4200] },
  });
  return dress({
    id: 'attic', name: 'The Attic', says: 'All change', theme: 'attic', depth: [1.8, 1.3], keeper: 'jack', floor: m.floor,
    // The town: rows of houses, with the streets between them (see `town` in art/ground.ts).
    props: [
      ...prop('house', 150, [-1000, 3500], [-400, 3500], [1000, 3500], [1850, 3500], [-1000, 300], [-400, 300], [1000, 300], [400, -300], [-3400, 2600], [3350, 1500], [3350, 600]),
      ...prop('house', 125, [-1900, 2700], [-1900, 1700], [1900, 2800], [1900, 1900], [-700, -300], [2300, -300]), ...prop('tower', 175, [0, 1900]), ...prop('blocks', 130, [-2500, -300], [2400, -3500]), ...prop('tree', 62, [-700, 2500], [700, 2500], [-700, 1300], [700, 1300], [-3400, 3300], [2300, 1200]),
    ],
    trails: [[[2900, 4200], [2300, 2300], [-1300, 2300], [-1500, -650]], [[-1500, -2500], [0, -3100], [4500, -3000], [3400, -5200], [900, -6300]]],
    rides: trains([[-2900, 3700], [-2900, 1200], [-1800, 300], [-1800, -2700], [-1000, -3400], [1000, -3400], [1800, -2700], [1800, 300], [2900, 1200], [2900, 3300], [2100, 4100], [-2100, 4100]], 4, 2),
    arenas: [m.arena('jack', 'jack'), m.arena('crackjaw', 'barracks'), m.arena('roly', 'ball'), m.arena('dapple', 'stable')],
    puzzles: [{
      id: 'blocks', kind: 'turn', look: 'letter', gate: m.rim('books', 'ball'), faces: ['SBTM', 'IOUA', 'LNRT', 'KEPD'], start: [1, 1, 2, 3],
      parts: [m.at('cot', -500, -500), m.at('town', -3400, 2400), m.at('dolls', 600, -500), m.at('books', -500, -800)],
    }],
    curios: [{ id: 'gap', ...m.at('trunk', -300, 650) }, { id: 'carton', ...m.at('town', 3300, -2300), then: m.at('dolls', 700, 500) }, { id: 'clump', ...m.at('hill', -2300, 400) }, { id: 'sampler', ...m.at('cot', 700, -550), line: 'sampler', loot: { wax: 1, buttons: 90 } }],
    lamps: [{ id: 'attic', ...m.at('hatch', 300, 200), name: 'The Hatch' }, { id: 'trunk', ...m.at('hill', 0, 250), name: 'Rug End Halt' }, { id: 'gallery', ...m.at('gallery', -400, 60), name: 'The Gallery' }],
    mobs: m.camps([
      ['town', 900, 1000, 'car*2'], ['town', 1300, -100, 'soldier*3'], ['town', -700, 1000, 'soldier*3'], ['town', -1400, 0, 'car', [600, 400]], ['town', 0, -1200, 'car*2'], ['town', -2300, 1500, 'lint*3'], ['town', -3300, 0, 'soldier*2'], ['town', 2900, -2150, 'soldier*2 car'],
      ['trunk', -200, 0, 'soldier*3'], ['trunk', 450, 450, 'lint*3'], ['cot', 100, 0, 'lint*4'], ['cot', 600, 400, 'moth*2'], ['books', 0, 200, 'soldier*3'], ['books', 500, -700, 'moth*3'], ['dolls', -400, 100, 'car*2'], ['dolls', 400, 0, 'soldier*2'],
      ['hill', -1000, 100, 'soldier*3'], ['hill', 1500, 300, 'car*2 lint'], ['loft', 0, 100, 'soldier*2 car'], ['loft', 300, -500, 'moth*3'], ['gallery', 350, -250, 'soldier*2'],
    ]),
    switches: [lever(m.at('loft', -100, 650), 'attic'), lever(m.at('gallery', 100, 450), 'loft'), { kind: 'crack', ...m.at('southwest', -30), sets: 'crack:floor' }, falseWall(m.rim('trunk', 'barracks'), 'barracks'), falseWall(m.rim('loft', 'stable'), 'dapple')],
    chests: [
      { id: 'attic1', ...m.at('dolls', -850, 650), loot: { charm: 'wing', item: 'patchkit', n: 1 } }, { id: 'attic2', ...m.at('loft', 650, -300), loot: { charm: 'knot', wax: 1 } }, { id: 'attic3', ...m.at('cot', -850, 600), loot: { wax: 3, buttons: 220 } },
      { id: 'attic4', ...m.at('town', -3500, -2550), loot: { item: 'sugar', n: 2, buttons: 120 } }, { id: 'attic5', ...m.at('books', 850, 950), loot: { wax: 1, buttons: 160 } }, { id: 'attic6', ...m.at('hill', 2550, -600), loot: { item: 'pepper', n: 3 } },
    ],
    exits: [home(m.at('hatch', 650, -250), 'qmoonlit'), { ...m.at('hatch', -500, 320), to: 'musicbox', needs: ['boss:jack'], label: 'The Music Box', locked: 'The lid is latched. Jack swallowed the key.' }, { ...m.at('boards', -60), to: 'floor', secret: 'crack:floor', label: 'Down through the loose board' }], npcs: [],
  }, { seed: 41, every: 430_000, kinds: [['blocks', 60], ['drum', 62]], by: { town: [['tree', 58], ['tree', 58], ['house', 118]], patchwork: [['cushion', 66]], books: [['book', 74]], parlour: [['drum', 62], ['cup', 60]], hill: [['tree', 60], ['blocks', 60]], board: [['trunkcase', 74], ['book', 70]] } });
}

/** The works: decks, and belts between them, and things that come down on the belts. */
function machine(): ZonePlan {
  const m = chart({ wheel: [0, -900, 1300], stitcher: [0, -6100, 780], snips: [-7200, -2700, 360, 'puzzle:treadles'] }, [
    'plate stitcher 130', 'oilwall snips 75 puzzle:treadles',
  ], {
    rooms: {
      cloth: [0, 4900, 2600, 1400, 'steel'], bed: [0, 2100, 3400, 1900, 'hazard'], rack: [-4500, 1900, 2500, 2500, 'grate'], oil: [-4700, -1600, 2600, 2300, 'oily'], arm: [-2900, -4300, 2000, 1400, 'steel'],
      cams: [4300, 1800, 2500, 2600, 'grate'], shaft: [4500, -1900, 2300, 2600, 'hazard'], plate: [0, -4300, 2000, 1400, 'steel'],
    },
    pts: { oilwall: [-5950, -2000] }, skins: { wheel: 'steel', snips: 'grate' },
    more: ([
      [-240, 2950, 240, 4300], [-240, 250, 240, 1250], [-3350, 1660, -1600, 2140], [1100, -640, 3500, -1160], [1600, 1560, 3150, 2040], [4060, -700, 4540, 600], [900, -4540, 4740, -4060], [4260, -4540, 4740, -3100], [-4940, -550, -4460, 750], [-3140, -3700, -2660, -2600], [-3700, -2700, -2660, -2220],
    ] as const).map(([a, b, c, d]): Floor => ({ ...rect(Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)), skin: 'rubber' })).concat([{ ...rect(-140, -3700, 140, -2100), skin: 'rubber', needs: 'lever:machine' }, { ...rect(-2000, -4440, -900, -4160), skin: 'rubber', needs: 'lever:arm' }]),
  });
  const belt = (x0: number, y0: number, x1: number, y1: number, vx: number, vy: number) => ({ x0, y0, x1, y1, vx, vy });
  return dress({
    id: 'machine', name: 'The Machine', says: 'Keep fingers clear', theme: 'machine', depth: [2.4, 1.5], keeper: 'stitcher', floor: m.floor, props: [...prop('gear', 150, [0, -900]), ...prop('piston', 90, [-1450, 1400], [1450, 1400], [-1450, 2800], [1450, 2800]), ...prop('bobbin', 120, [-5300, 1100], [-3700, 1100], [-5300, 2700], [-3700, 2700])],
    trails: [[[0, 4900], [0, 2100], [4300, 1800], [4300, -1500], [4500, -4300], [0, -4300], [0, -6100]]],
    discs: [{ ...m.at('wheel'), r: 1150, spin: 0.08 }],
    belts: [
      belt(-240, 2950, 240, 4300, 0, -120), belt(-240, 250, 240, 1250, 0, -110), belt(-3350, 1660, -1600, 2140, -120, 0), belt(1100, -1160, 3500, -640, -90, 0), belt(1600, 1560, 3150, 2040, 120, 0),
      belt(4060, -700, 4540, 600, 0, 110), belt(900, -4540, 4260, -4060, 110, 0), belt(-4940, -550, -4460, 750, 0, -120),
    ],
    traps: [
      ...beat('press', 225, 300, [0, 3950, 0], [0, 3450, 100], [-2200, 1900, 0], [-2800, 1900, 150], [2100, 1800, 0], [2700, 1800, 150], [4300, 250, 0], [4300, -300, 150], [4500, -3700, 60], [3700, -4300, 0], [2900, -4300, 100], [2100, -4300, 200]),
      ...beat('steam', 150, 330, [-5100, -1400, 0], [-4300, -2100, 110], [-4500, -900, 220], [-5400, -2200, 60]),
    ],
    arenas: [m.arena('stitcher', 'stitcher'), m.arena('unpicker', 'snips')],
    puzzles: [{ id: 'treadles', kind: 'step', look: 'treadle', gate: m.at('oilwall', 15), need: 240, r: 58, parts: [m.at('arm', -230, -250), m.at('arm', 180, -230), m.at('arm', 0, 120)] }],
    curios: [{ id: 'ember', ...m.at('cloth', 900, 400) }, { id: 'rows', ...m.at('shaft', 800, -900) }, { id: 'queue', ...m.at('rack', -950, 0) }],
    lamps: [{ id: 'machine', ...m.at('cloth', -400, 150), name: 'The Loading Bay' }, { id: 'shaft', ...m.at('shaft', 500, 100), name: 'The Main Shaft' }, { id: 'needleplate', ...m.at('plate', 500, 200), name: 'The Needle Plate' }],
    mobs: m.camps([
      ['bed', -700, 200, 'cog*2'], ['bed', 700, -100, 'snip*3'], ['bed', -200, -600, 'spark*2', [900, -600]], ['wheel', -600, 300, 'spark*3'], ['wheel', 600, -500, 'snip*2 cog'], ['wheel', 500, 700, 'spark*2'], ['cloth', 700, -300, 'snip'],
      ['rack', 0, 0, 'cog*3'], ['rack', 350, 1000, 'spark*3'], ['rack', -950, 100, 'snip*2'], ['oil', 200, 500, 'spark*3'], ['oil', 700, -300, 'popper*4'], ['oil', -700, 400, 'snip*2'], ['arm', 600, 300, 'snip*2'],
      ['cams', 0, 0, 'cog*3'], ['cams', 700, 800, 'snip*3'], ['cams', -700, 900, 'spark', [700, 900]], ['shaft', -500, 700, 'spark*3'], ['shaft', 0, -700, 'cog snip*2'], ['plate', -500, -300, 'cog snip'],
    ]),
    switches: [lever(m.at('plate', 200, 550), 'machine'), lever(m.at('arm', 750, -250), 'arm')],
    chests: [
      { id: 'machine1', ...m.at('oil', -1000, 900), loot: { charm: 'spool', wax: 2 } }, { id: 'machine2', ...m.at('cams', 950, -950), loot: { item: 'patchkit', n: 2, wax: 2 } }, { id: 'machine3', ...m.at('rack', 0, -950), loot: { wax: 2, buttons: 300 } },
      { id: 'machine4', ...m.at('arm', -750, 400), loot: { item: 'sugar', n: 3, buttons: 200 } }, { id: 'machine5', ...m.at('bed', -1450, 0), loot: { item: 'starch', n: 2 } }, { id: 'machine6', ...m.at('shaft', 900, 900), loot: { wax: 2, buttons: 240 } },
    ],
    exits: [{ ...m.at('cloth', -1050, -250), to: 'box', lamp: 'box', label: 'The Sewing Box' }], npcs: [],
  }, { seed: 53, every: 480_000, kinds: [['gear', 62], ['spring', 48]], by: { steel: [['gear', 62]], hazard: [['piston', 66], ['spring', 48]], grate: [['gear', 62], ['bobbin', 70]], oily: [['oildrum', 56], ['gear', 62]] } });
}

const jar: ZonePlan = dress({
  id: 'jar', says: 'Everybody\'s lost buttons', name: 'The Button Jar', theme: 'jar', depth: [1.7, 1.25],
  floor: [disc(0, 0, 1150), rect(-280, 1000, 280, 1760), { ...rect(-1650, -370, -1000, -230), needs: 'crack:bunny' }, { ...disc(-1900, -300, 370), needs: 'crack:bunny' }], props: [],
  arenas: [{ id: 'bunny', x: -1900, y: -300, r: 370, needs: 'crack:bunny' }], lamps: [{ id: 'jar', x: 70, y: 1600, name: 'Inside the Jar' }],
  mobs: chart({ jar: [0, 0, 1150] }, []).camps([['jar', -550, 300, 'lint*4'], ['jar', 550, 250, 'popper*3'], ['jar', 0, -200, 'snip*2'], ['jar', -500, -500, 'soldier*3'], ['jar', 500, -500, 'peg*2 moth']]),
  switches: [falseWall({ x: -1095, y: -300 }, 'bunny')], curios: [{ id: 'pea', x: 200, y: 1690 }, { id: 'orb', x: 860, y: 420 }],
  chests: [{ id: 'jar1', x: 0, y: -900, guard: true, loot: { charm: 'penny', weapon: 'popgun', wax: 2, buttons: 400 } }],
  exits: [{ x: -200, y: 1580, to: 'pantry', label: 'Back to the pantry' }], npcs: [],
}, { seed: 67, kinds: [['button', 60]], every: 260_000 });

/** One great black hollow. You bring the light. */
function underfloor(): ZonePlan {
  const m = chart({
    drop: [0, 4600, 900], joists: [0, 2900, 1000], rubble: [-1500, 3800, 1000], sill: [1600, 3700, 1150], damp: [-3900, 2700, 1200], pipes: [-5000, 900, 1100], webs: [-3900, -700, 1200], wool: [4200, 2500, 1300], nibbled: [5200, 500, 1200], deep: [4100, -1200, 1100],
    hollow: [200, -300, 1300], den: [0, -3300, 700], mothking: [0, -5500, 730], hoard: [-6700, -2500, 330, 'puzzle:boards'], reach: [6700, 3900, 370, 'crack:tape'],
  }, [
    'rubble damp 260', 'sill wool 260', 'deep hollow 90 wick:deep ~string', 'webs hollow 90 wick:webs ~string', 'hollow den 90 wick:hollow ~string', 'den mothking 100', 'joists hollow 100 lever:joists ~beam', 'nibbled denrim 80 lever:den ~beam', 'webs hoard 70 puzzle:boards', 'wool reach 70 crack:tape',
  ], { skins: { damp: 'damp', pipes: 'damp', webs: 'web', wool: 'wool', nibbled: 'nest', deep: 'nest', hollow: 'dust', hoard: 'web', reach: 'wool' }, pts: { denrim: [400, -3300] } });
  const w = m.at('webs', -200, -200);
  return dress({
    id: 'floor', name: 'Under the Floorboards', says: 'Bring your own light', theme: 'floor', depth: [2.4, 1.5], keeper: 'mothking', floor: m.floor, dark: 0.93,
    props: prop('post', 150, [-700, 3300], [900, 2700], [2900, 3100], [4700, 1500], [4600, -400], [-2900, 3000], [-4400, 1900], [-4500, 0], [-200, -900], [700, 200]),
    trails: [[[0, 4600], [1600, 3700], [4200, 2500], [5200, 500], [4100, -1200]], [[4100, -1200], [200, -300], [0, -3300], [0, -5500]]],
    arenas: [m.arena('mothking', 'mothking'), m.arena('tape', 'reach')],
    lamps: [{ id: 'floor', ...m.at('drop', 0, 100), name: 'Where You Fell' }, { id: 'deep', ...m.at('hollow', 700, -500), name: 'The Middle of Nowhere' }, { id: 'den', ...m.at('den', -250, 60), name: 'The Last Candle' }],
    mobs: m.camps([
      ['rubble', -200, 100, 'spider*2'], ['sill', 300, -300, 'moth*3'], ['joists', 0, -300, 'spider*2 lint'], ['damp', 200, 300, 'lint*4'], ['damp', -400, -300, 'spider*2'], ['pipes', 0, 0, 'moth*3'], ['pipes', 200, 600, 'spider*2 lint'], ['webs', 500, 400, 'spider*4'],
      ['webs', 200, 700, 'spider', [700, -100]], ['wool', 0, -300, 'lint*5'], ['wool', 500, 500, 'moth*2'], ['nibbled', 100, 200, 'spider*3'], ['nibbled', 500, -400, 'moth*3'], ['deep', 300, 200, 'spider*2 lint*2'], ['deep', 200, -600, 'moth*2'],
      ['hollow', -500, 300, 'spider*3'], ['hollow', -500, -850, 'moth*3', [600, -900]], ['den', 350, -280, 'moth spider'],
    ]),
    switches: [
      wick(m.rim('deep', 'hollow', 160), 'deep'), wick(m.rim('webs', 'hollow', 160), 'webs'), wick(m.rim('hollow', 'den', 160), 'hollow'), wick(m.at('joists', -350, 100), 'one'), wick(m.at('wool', -300, 700), 'two'), wick(m.at('damp', 100, -700), 'three'), wick(m.at('nibbled', -500, 100), 'four'), wick(m.at('pipes', -500, -300), 'five'),
      lever(m.at('hollow', -300, 900), 'joists'), lever(m.at('den', -350, 400), 'den'), falseWall(m.rim('wool', 'reach'), 'tape'),
    ],
    curios: [{ id: 'bench', ...m.at('drop', -500, 300) }, { id: 'hairpin', ...m.at('nibbled', 700, 450) }],
    puzzles: [{
      id: 'boards', kind: 'path', look: 'arrow', gate: m.rim('webs', 'hoard'), r: 34,
      // A knight's walk round eight boards, and then the middle.
      parts: [[-150, -135], [150, 0], [-150, 135], [0, -135], [150, 135], [-150, 0], [150, -135], [0, 135], [0, 0]].map(([x, y]) => ({ x: w.x + x!, y: w.y + y! })),
    }],
    chests: [
      { id: 'floor1', ...m.at('pipes', -700, 300), loot: { charm: 'sequin', wax: 3 } }, { id: 'floor2', ...m.at('hoard', -80), loot: { charm: 'moonlight', wax: 3, buttons: 600 } },
      { id: 'floor3', ...m.at('wool', 800, -500), loot: { wax: 2, buttons: 260 } }, { id: 'floor4', ...m.at('deep', 650, -500), loot: { item: 'patchkit', n: 2, buttons: 260 } }, { id: 'floor5', ...m.at('damp', -700, 500), loot: { item: 'sugar', n: 3 } },
    ],
    exits: [{ ...m.at('drop', 500, 300), to: 'attic', label: 'Back up to the attic' }], npcs: [],
  }, { seed: 71, every: 520_000, kinds: [['matchbox', 70], ['nail', 34]], by: { damp: [['mushroom', 50], ['mushroom', 50], ['nail', 34]], web: [['cocoon', 54]], wool: [['wool', 66]], nest: [['crumb', 60], ['matchbox', 70]], dust: [['nail', 34], ['crumb', 60]] }, big: 5 });
}

/** Wheels within wheels. She is in the middle, and nobody gets to the middle in a straight line. */
function musicbox(): ZonePlan {
  /** Clock hands: 0 is up, 90 is right. */
  const on = (deg: number, r: number): [number, number] => [Math.round(Math.sin((deg * Math.PI) / 180) * r), Math.round(-Math.cos((deg * Math.PI) / 180) * r)];
  const arc = (from: number, to: number, r: number, n: number) => Array.from({ length: n + 1 }, (_, i) => on(from + ((to - from) * i) / n, r));
  const m = chart({
    lid: [0, 5900, 700], comb: [-6100, 1800, 850], metronome: [-7900, 3500, 370, 'puzzle:comb'], satin: [-5800, -2500, 800], ring: [-8300, -900, 460], bell: [0, -6300, 850], velvet: [5900, -2300, 850], jewel: [8500, -500, 460], crank: [6100, 1800, 850],
    stage: [0, 1270, 420], prima: [0, 0, 700],
  }, [
    'lid s 210', 'comb sw 180', 'satin nw 180', 'bell n 180', 'velvet ne 180', 'crank se 180', 'stage prima 130', 'comb metronome 75 puzzle:comb', 's ins 120 lever:musicbox', 'w inw 120 lever:stage',
  ], {
    more: [{ kind: 'ring', x: 0, y: 0, r: 4700, r0: 3500, skin: 'satin' }, { kind: 'ring', x: 0, y: 0, r: 2750, r0: 1850, skin: 'enamel' }],
    skins: { lid: 'velvet', comb: 'brass', satin: 'satin', bell: 'brass', velvet: 'velvet', jewel: 'velvet', ring: 'velvet', crank: 'brass', stage: 'velvet', metronome: 'brass' },
    pts: { s: on(180, 4500), ins: on(180, 2600), w: on(270, 3650), inw: on(270, 2600), sw: on(253, 4500), nw: on(293, 4500), n: on(0, 4500), ne: on(69, 4500), se: on(107, 4500), out: [0, 0], mid: [0, 0] },
  });
  const blink = (x: number, y: number, r: number, from: number) => ({ at: { kind: 'circle' as const, x, y, r }, every: 320, on: 220, from });
  return dress({
    id: 'musicbox', name: 'The Music Box', says: 'Round and round and in', theme: 'musicbox', depth: [2, 1.35], keeper: 'prima', floor: m.floor,
    props: [...prop('drum', 150, m.trail('crank')[0]!, m.trail('bell')[0]!), ...prop('gear', 150, m.trail('satin')[0]!)],
    trails: [[[0, 5900], ...arc(180, 0, 4100, 14)], [...arc(0, 180, 2300, 10), [0, 1900]], [[0, 1500], [0, 0]]],
    discs: [
      { x: 0, y: 0, r: 4450, r0: 3750, spin: -0.032 }, { x: 0, y: 0, r: 2620, r0: 1980, spin: 0.055 }, { ...m.at('prima'), r: 620, spin: 0.11 },
      { ...m.at('crank'), r: 700, spin: -0.18 }, { ...m.at('bell'), r: 700, spin: 0.16 }, { ...m.at('satin'), r: 650, spin: 0.17 },
    ],
    blinks: [
      blink(0, -3340, 200, 0), blink(0, -3120, 200, -45), blink(0, -2900, 200, -90), blink(0, 1780, 190, 0),
      ...[45, 135, 225, 315].flatMap((a, k) => [3340, 3120, 2900].map((r, i) => blink(...on(a, r), 190, k * 80 + i * (k % 2 ? 45 : -45)))).filter((_, i) => i >= 6),
    ],
    springs: [
      { ...m.at('velvet', 600, 350), tx: 8300, ty: -350 }, { ...m.at('jewel', 100, 280), tx: 6050, ty: -1750 },
      { ...m.at('satin', -580, 380), tx: -8150, ty: -1050 }, { ...m.at('ring', -50, 330), tx: -6050, ty: -1900 },
    ],
    arenas: [m.arena('prima', 'prima'), m.arena('metronome', 'metronome')],
    puzzles: [{ id: 'comb', kind: 'echo', look: 'tine', gate: m.rim('comb', 'metronome'), start: [0, 3, 2, 1, 2], parts: row(m.at('comb', 0, -450), -210, -70, 70, 210) }],
    curios: [{ id: 'dance', ...m.at('lid', 420, 230) }, { id: 'cartridge', ...m.at('ring', 150, -230), loot: { buttons: 250 } }],
    lamps: [{ id: 'musicbox', ...m.at('lid', 0, 150), name: 'Under the Lid' }, { id: 'velvet', x: 4580, y: -200, name: 'The Turn of the Tune' }, { id: 'stage', ...m.at('stage', -220, 60), name: 'The Wings' }],
    mobs: m.camps([
      ...[165, 138, 112, 80, 52, 20, -20, -50, -85, -115, -150].map((a, i): Camp => ['mid', ...on(a, i % 2 ? 3900 : 4250), ['mouse*3', 'dancer*2', 'mouse*2 cog', 'dancer*3'][i % 4]!]),
      ...[40, 85, 130, 230, 280, 325].map((a, i): Camp => ['mid', ...on(a, 2300), ['dancer*2', 'mouse*3'][i % 2]!]),
      ['comb', 200, 350, 'mouse*3'], ['satin', 350, 250, 'dancer*2'], ['velvet', -350, -300, 'dancer cog'], ['velvet', 200, 100, 'mouse*2'], ['jewel', -100, -150, 'mouse*2'], ['ring', 100, 0, 'cog*2'],
    ]),
    switches: [lever(m.at('ins', 330, -40), 'musicbox'), lever({ x: -1950, y: 500 }, 'stage')],
    chests: [
      { id: 'musicbox1', ...m.at('jewel', 230, -130), loot: { item: 'starch', n: 2, wax: 2 } }, { id: 'musicbox2', ...m.at('ring', -250, -150), loot: { charm: 'winder', wax: 2, buttons: 260 } }, { id: 'musicbox3', x: -2680, y: -250, loot: { wax: 3, buttons: 200 } },
      { id: 'musicbox4', ...m.at('comb', -600, 350), loot: { item: 'pepper', n: 3, buttons: 200 } }, { id: 'musicbox5', ...m.at('bell', 0, -770), loot: { wax: 2, buttons: 240 } }, { id: 'musicbox6', ...m.at('crank', 770, 0), loot: { item: 'patchkit', n: 1, buttons: 240 } },
    ],
    exits: [{ ...m.at('lid', -470, 40), to: 'attic', label: 'Back to the attic' }], npcs: [],
  }, { seed: 83, every: 420_000, kinds: [['spring', 48], ['chime', 56], ['key', 60]], by: { velvet: [['jewelbox', 60]], brass: [['chime', 56]] } });
}

/** Out of doors in January. Everything slides, and what does not slide is about to fall on you. */
function sill(): ZonePlan {
  const m = chart({
    lake: [-2300, 1200, 1800], moss: [-5700, 1000, 950], crow: [-4000, -3300, 780], vane: [-4000, -5500, 700], pot: [-6900, -2200, 850], potting: [5300, 3700, 950], saucer: [7100, 2100, 370, 'puzzle:pots'], cloud: [7500, -2600, 480],
  }, [
    'bank lake 320 ~snow', 'lake moss 200 ~snow', 'lake slate 230 ~snow', 'slate tile 200 ~snow', 'tile lead 200 ~snow', 'lead top 260 ~snow', 'top foot 330 ~ice', 'foot crow 300 ~snow', 'crow pot 190 ~snow', 'crow vane 130', 'ledge potting 200 ~snow', 'lake crow 120 lever:sill ~snow', 'potting saucer 75 puzzle:pots',
  ], {
    rooms: { ledge: [-500, 4100, 8000, 1200, 'snow'], slate: [1200, 1000, 2100, 1500, 'slate'], tile: [3500, -100, 1900, 1500, 'slate'], lead: [5800, -1100, 1900, 1500, 'slate'] },
    skins: { lake: 'snow', moss: 'snow', crow: 'slate', pot: 'snow', potting: 'snow', cloud: 'snow', saucer: 'snow' }, pts: { bank: [-2300, 3700], top: [5000, -2600], foot: [-2900, -2900] },
  });
  return dress({
    id: 'sill', name: 'The Windowsill', says: 'Wrap up warm', theme: 'sill', depth: [1.6, 1.2], keeper: 'vane', floor: m.floor, props: [],
    trails: [[[-900, 4100], [-2300, 3500], [-2300, 2700]], [[-600, 1050], [1200, 1000], [3500, -100], [5800, -1100], [5000, -2600]], [[-3000, -2900], [-4000, -3300], [-4000, -5500]]],
    spills: [
      { kind: 'ice', at: { kind: 'circle', x: -2300, y: 1200, r: 1480 } }, { kind: 'ice', at: { kind: 'lane', x: 4700, y: -2610, x2: -2500, y2: -2885, r: 290 } }, { kind: 'ice', at: { kind: 'circle', x: 5400, y: 3700, r: 380 } },
      { kind: 'drift', at: { kind: 'lane', x: -3800, y: 4350, x2: -1900, y2: 4500, r: 170 } }, { kind: 'drift', at: { kind: 'lane', x: 900, y: 3850, x2: 2500, y2: 3950, r: 190 } }, { kind: 'drift', at: { kind: 'circle', x: -5900, y: 900, r: 480 } }, { kind: 'drift', at: { kind: 'circle', x: -7000, y: -2100, r: 420 } },
    ],
    traps: beat('icicle', 120, 390, [2350, 450, 0], [2650, 300, 90], [2950, 150, 180], [4500, -520, 40], [4800, -680, 130], [5500, -2000, 0], [5300, -2250, 120], [2600, -2680, 0], [1100, -2740, 130], [-500, -2800, 260], [-3950, -4300, 60]),
    springs: [{ x: 6500, y: -1600, tx: 7400, ty: -2400 }, { x: 7600, y: -2850, tx: 6300, ty: -1050 }, { x: -6700, y: -2750, tx: -4500, ty: -3150 }],
    gusts: { every: 780, lasts: 300, x: -118, y: 34 },
    arenas: [m.arena('vane', 'vane'), m.arena('cactus', 'saucer')],
    puzzles: [{ id: 'pots', kind: 'whack', look: 'pot', gate: m.rim('potting', 'saucer'), need: 5, parts: [m.at('potting', -190, 660), m.at('potting', -80, 540), m.at('potting', 80, 540), m.at('potting', 190, 660)] }],
    curios: [{ id: 'parsnips', ...m.at('potting', -550, -350), loot: { buttons: 15 } }, { id: 'berry', ...m.at('moss', -500, 450), then: m.at('cloud', -150, 200) }, { id: 'sparrow', ...m.at('tile', 700, -500) }, { id: 'kerb', ...m.at('pot', -450, 300) }],
    lamps: [{ id: 'sill', ...m.at('ledge', 100, 200), name: 'The Sash' }, { id: 'gutter', ...m.at('lead', 600, 450), name: 'The Top Step' }, { id: 'crow', ...m.at('crow', 350, -300), name: "The Crow's Step" }],
    mobs: m.camps([
      ['ledge', 1500, 100, 'robin*3'], ['ledge', 2900, -200, 'snowman*2'], ['ledge', -2300, 0, 'robin*2 flake'], ['ledge', -3300, 100, 'snowman*2'], ['lake', 0, 0, 'flake*4'], ['lake', -700, 900, 'robin*3'], ['lake', 800, -700, 'snowman*2 flake'], ['lake', -900, -800, 'robin*2', [600, -1100]],
      ['moss', 0, 400, 'snowman*2 robin'], ['moss', -300, -400, 'flake*3'], ['slate', 200, 300, 'robin*3'], ['tile', -300, 300, 'snowman*2'], ['tile', 400, 200, 'flake*2'], ['lead', -300, 300, 'robin*2 snowman'], ['potting', 400, -300, 'flake*3'], ['potting', -200, 100, 'robin*2'],
      ['cloud', -100, 100, 'robin*2'], ['crow', -350, 250, 'snowman*2'], ['pot', 100, 300, 'robin*4'], ['pot', 200, -500, 'flake*2 snowman'],
    ]),
    switches: [lever(m.at('crow', 420, 250), 'sill')],
    chests: [
      { id: 'sill1', ...m.at('ledge', -3800, 400), loot: { item: 'patchkit', n: 1, wax: 1 } }, { id: 'sill2', ...m.at('cloud', 250, 130), loot: { charm: 'kitetail', wax: 2, buttons: 180 } }, { id: 'sill3', ...m.at('pot', -650, -200), loot: { wax: 2, buttons: 160 } },
      { id: 'sill4', ...m.at('moss', -650, -350), loot: { wax: 1, buttons: 160 } }, { id: 'sill5', ...m.at('potting', 700, 250), loot: { item: 'sugar', n: 3 } }, { id: 'sill6', ...m.at('slate', 850, 600), loot: { item: 'pepper', n: 3, buttons: 100 } },
    ],
    exits: [{ ...m.at('ledge', 600, -350), to: 'laundry', label: 'Back inside to the washing line' }], npcs: [],
  }, { seed: 97, every: 480_000, kinds: [['fir', 60], ['snowball', 62]], by: { slate: [['chimney', 72], ['snowball', 56]], snow: [['fir', 60], ['snowball', 62], ['frostpot', 60]] } });
}

export const PLACES: ZonePlan[] = [box, quilt, drawer(), laundry(), pantry(), attic(), machine(), jar, underfloor(), musicbox(), sill()];
