import { captivesIn, type AllyId, type Captive } from './allies.ts';
import { clamp, dist } from './math.ts';
import type { CharmId, ItemId, WeaponId } from './items.ts';
import type { BossKind, MobKind, StrayKind } from './types.ts';
import { chart } from './voyage.ts';

export type Shape =
  | { kind: 'rect'; x0: number; y0: number; x1: number; y1: number }
  | { kind: 'circle'; x: number; y: number; r: number };

/** Floor that may only exist once a flag is set: shortcuts and secrets. */
export type Floor = Shape & { needs?: string };

export interface Arena {
  id: BossKind;
  x: number;
  y: number;
  r: number;
}
export interface Loot {
  weapon?: WeaponId;
  charm?: CharmId;
  item?: ItemId;
  n?: number;
  wax?: number;
  buttons?: number;
}
export type Theme = 'box' | 'drawer' | 'laundry' | 'pantry' | 'attic' | 'machine' | 'jar' | 'floor' | 'quilt'
  | 'globe' | 'spice' | 'reef' | 'jungle' | 'moon';

export interface Zone {
  id: string;
  name: string;
  theme: Theme;
  /** Walkable space is the union of these. Neighbours must overlap by more than a body width. */
  floor: Floor[];
  /** Round obstacles. `of`: somebody's home, sewn shut until they are free to live in it. */
  props: { kind: string; x: number; y: number; r: number; of?: AllyId }[];
  arenas: Arena[];
  /** The first lamp is where you arrive. */
  lamps: { id: string; x: number; y: number }[];
  /** Parts of a big place that have names of their own. */
  isles?: Isle[];
  mobs: { kind: MobKind; x: number; y: number }[];
  /** Pulled with Interact (lever) or broken open with any attack (crack). */
  switches: { kind: 'lever' | 'crack'; x: number; y: number; sets: string }[];
  /** `guard`: will not open while anything nearby is alive. */
  chests: { id: string; x: number; y: number; guard?: boolean; loot: Loot }[];
  exits: { x: number; y: number; to: string; lamp?: string; needs?: string[]; label: string; locked?: string; art?: string }[];
  /** `needs`: only there once this flag is set. */
  npcs: { id: string; x: number; y: number; needs?: string }[];
  captives: Captive[];
  /** Odd little things worth a second look. Each is looked at once, and says something. */
  curios?: Curio[];
}
export interface Curio {
  id: string;
  x: number;
  y: number;
  /** What to draw, and what is said. */
  art: string;
  line: string;
  loot: Loot;
  /** Only there once this flag is set. */
  needs?: string;
}
export type Patch = 'middle' | 'baize' | 'wash' | 'crumbs' | 'moonlit' | 'cove' | 'rock' | 'step';
export interface Isle {
  id: Patch;
  name: string;
  /** The lamp there. */
  lamp: string;
  x: number;
  y: number;
  r: number;
}

const rect = (x0: number, y0: number, x1: number, y1: number, needs?: string): Floor => ({ kind: 'rect', x0, y0, x1, y1, ...(needs ? { needs } : {}) });
const disc = (x: number, y: number, r: number): Floor => ({ kind: 'circle', x, y, r });
const mob = (kind: MobKind, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y }));
const prop = (kind: string, r: number, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y, r }));
const home = (x: number, y: number, lamp: string) => ({ x, y, to: 'quilt', lamp, label: 'Back to the Patchwork' });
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
export const isleAt = (z: Zone, x: number, y: number): Isle | undefined => z.isles?.find((i) => dist(i.x, i.y, x, y) < i.r + 40);

/** A stray's ring beside an island, and any stepping stone between the two. */
const ring = (id: StrayKind, x: number, y: number, r: number, ...way: Floor[]) => ({ arena: { id, x, y, r }, floor: [disc(x, y, r), ...way] });
const RINGS = [
  ring('cuckoo', 450, -760, 370, rect(225, -620, 365, -330)),
  ring('eight', -890, 755, 345),
  ring('brolly', -110, 1760, 350),
  ring('oddsock', -890, -640, 370, rect(-960, -1120, -820, -900)),
  ring('wobble', 1990, -420, 350),
  ring('underbed', -60, -2100, 360),
  ring('fortune', 640, 1560, 370),
  ring('goose', 2420, 140, 320),
];
/** A room behind a crack: nothing but a ring, and something in it. */
const hidden = (needs: string, x: number, y: number, r: number, way: [number, number, number, number]): Floor[] => [rect(...way, needs), { ...disc(x, y, r), needs }];

/** Where a new story begins: the back of a drawer with only one way out. */
export const START = 'drawer';
export const THREADS = ['thread:red', 'thread:blue', 'thread:gold', 'thread:green'];

const list: Omit<Zone, 'captives'>[] = [
  {
    id: 'box', name: 'The Sewing Box', theme: 'box',
    floor: [rect(-660, -420, 660, 460), rect(-110, -640, 110, -330), ...hidden('egg:dummy', 1210, 90, 370, [600, 20, 900, 160])],
    props: [...prop('spool', 58, [-420, 360], [440, 350]), ...prop('button', 60, [-250, -330]), ...prop('cushion', 62, [260, -320])],
    arenas: [{ id: 'enough', x: 1210, y: 90, r: 370 }], lamps: [{ id: 'box', x: 0, y: 60 }], mobs: mob('dummy', [150, 340]), switches: [],
    chests: [],
    exits: [
      { x: -600, y: 60, to: 'quilt', lamp: 'qmiddle', label: 'The Patchwork, out past the lid' },
      // Not a zone: the trunk lays out a new voyage each time it is opened.
      { x: -80, y: 385, to: 'trunk', art: 'trunk', needs: ['boss:baron'], label: 'The Steamer Trunk', locked: 'A steamer trunk, strapped shut. The Baron keeps the scissors.' },
      { x: 0, y: -590, to: 'machine', needs: THREADS, label: 'The Machine', locked: 'Four threads open this door: red, blue, gold and green.' },
    ],
    npcs: [{ id: 'specs', x: -170, y: -70 }],
  },
  {
    // The world between the levels: a quilt she never finished. Every patch is an island.
    id: 'quilt', name: 'The Patchwork', theme: 'quilt', isles: ISLES,
    floor: [
      disc(0, 0, 520), disc(-1400, 300, 420), rect(-1070, 230, -330, 370),
      rect(-1250, -1700, -330, -1050), rect(-470, -1130, -330, -260, 'boss:baron'),
      disc(1350, -250, 430), rect(330, -320, 1000, -180, 'boss:baron'),
      disc(500, -1650, 460), rect(-430, -1500, 180, -1360, 'boss:mangle'), rect(1180, -1720, 1320, -580, 'boss:kettle'), rect(880, -1720, 1320, -1580, 'boss:kettle'),
      disc(1200, 1050, 470), rect(230, 370, 370, 1120, 'boss:baron'), rect(230, 980, 830, 1120, 'boss:baron'),
      rect(-1000, 1150, -280, 1650), rect(-420, 330, -280, 1260),
      disc(2080, 430, 270),
      ...RINGS.flatMap((o) => o.floor),
    ],
    props: [
      ...LODGINGS.map((l) => l.prop),
      ...prop('spool', 58, [-1600, 480], [170, -1720]), ...prop('button', 60, [-1180, 440], [1180, -480]), ...prop('blocks', 60, [330, -1420]),
      ...prop('soap', 56, [-1140, -1160]), ...prop('cup', 58, [1210, 30]), ...prop('wellies', 54, [-900, 1240]), ...prop('cushion', 62, [2210, 540]),
    ],
    arenas: RINGS.map((o) => o.arena),
    lamps: [
      { id: 'qmiddle', x: 0, y: 60 }, { id: 'qbaize', x: -1390, y: 330 }, { id: 'qwash', x: -760, y: -1300 }, { id: 'qcrumbs', x: 1310, y: -190 },
      { id: 'qmoonlit', x: 470, y: -1600 }, { id: 'qcove', x: 1200, y: 1060 }, { id: 'qrock', x: 2040, y: 520 }, { id: 'qstep', x: -560, y: 1470 },
    ],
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
    npcs: [...LODGINGS.map((l) => l.npc), { id: 'pair', x: -890, y: -720, needs: 'found:sock' }],
    curios: [
      { id: 'telescope', x: 860, y: -1690, art: 'telescope', line: 'telescope', loot: { wax: 1, buttons: 80 } },
      { id: 'mat', x: -440, y: 1230, art: 'mat', line: 'mat', loot: { item: 'sugar', n: 2 } },
    ],
  },
  {
    id: 'drawer', name: 'The Haberdashery Drawer', theme: 'drawer',
    floor: [
      rect(-640, 760, 640, 1560), rect(-130, 240, 130, 900, 'lever:drawer'),
      rect(-880, 1080, -550, 1220), disc(-1180, 1150, 400), rect(-1250, 240, -1110, 860), rect(-1340, 40, -960, 380),
      rect(-1050, 120, -110, 260), rect(-210, 0, 210, 340), rect(-130, -60, 130, 130), disc(0, -640, 720),
      rect(550, 1080, 870, 1220), rect(780, 880, 1400, 1440),
      ...hidden('crack:tape', 1880, 1160, 370, [1330, 1090, 1580, 1230]),
    ],
    props: [...prop('spool', 58, [-430, 930], [470, 1400], [1290, 990]), ...prop('button', 62, [420, 980], [-480, 1420], [900, 1350])],
    arenas: [{ id: 'baron', x: 0, y: -640, r: 720 }, { id: 'biglint', x: -1180, y: 1150, r: 400 }, { id: 'tape', x: 1880, y: 1160, r: 370 }],
    lamps: [{ id: 'drawer', x: 0, y: 1330 }],
    mobs: [...mob('lint', [-240, 960], [260, 860], [-1170, 520], [-700, 190], [-420, 190]), ...mob('soldier', [1290, 1180], [-1150, 170]), ...mob('peg', [1010, 1050], [60, 160])],
    switches: [{ kind: 'lever', x: 150, y: 250, sets: 'lever:drawer' }, { kind: 'crack', x: 1370, y: 1160, sets: 'crack:tape' }],
    chests: [
      { id: 'drawer1', x: 1090, y: 960, loot: { charm: 'spare', item: 'pepper', n: 2 } },
      { id: 'drawer2', x: -1270, y: 110, loot: { wax: 1, buttons: 80 } },
    ],
    exits: [{ x: -560, y: 1330, to: 'quilt', lamp: 'qbaize', label: 'Out to the Patchwork', needs: ['out'], locked: 'Stuffed solid with lint. Something in here keeps stuffing it.' }], npcs: [],
    curios: [{ id: 'sock', x: 580, y: 820, art: 'rightsock', line: 'sock_found', loot: { charm: 'pair', wax: 2 }, needs: 'boss:oddsock' }],
  },
  {
    id: 'laundry', name: 'The Washing Line', theme: 'laundry',
    floor: [
      rect(-560, -320, 420, 420), rect(330, -70, 950, 80), rect(860, -380, 1580, 380), rect(1140, -950, 1290, -290),
      disc(1210, -1270, 410), rect(150, -1340, 900, -1190), rect(-440, -1500, 240, -1020),
      rect(-190, -1110, -40, -230, 'lever:laundry'), rect(-190, -1870, -40, -1410), disc(-115, -2500, 740),
      rect(1130, 290, 1290, 690), rect(1000, 600, 1420, 900),
      ...hidden('crack:soak', 1900, 750, 370, [1350, 680, 1600, 820]),
    ],
    props: [...prop('soap', 56, [-420, 310], [1470, -280]), ...prop('basket', 64, [300, 320], [960, 280]), ...prop('soap', 56, [-350, -1410])],
    arenas: [{ id: 'mangle', x: -115, y: -2500, r: 740 }, { id: 'snapper', x: 1210, y: -1270, r: 410 }, { id: 'soak', x: 1900, y: 750, r: 370 }],
    lamps: [{ id: 'laundry', x: -260, y: 60 }],
    mobs: [...mob('peg', [640, 0], [1060, -200], [1380, 200], [420, -1260]), ...mob('sock', [1210, 40], [1210, -640], [-60, -1240]), ...mob('moth', [1420, -160], [620, -1260], [-260, -1130]), ...mob('lint', [1200, 700])],
    switches: [{ kind: 'lever', x: -330, y: -1130, sets: 'lever:laundry' }, { kind: 'crack', x: 1390, y: 750, sets: 'crack:soak' }],
    chests: [
      { id: 'laundry1', x: 1210, y: 800, loot: { weapon: 'icicle', item: 'sugar', n: 1 } },
      { id: 'laundry2', x: 1480, y: 280, loot: { charm: 'hem', wax: 1 } },
      { id: 'laundry3', x: 130, y: -1430, loot: { wax: 2, buttons: 120 } },
    ],
    exits: [home(-490, 60, 'qwash')], npcs: [],
  },
  {
    id: 'pantry', name: 'The Pantry', theme: 'pantry',
    floor: [
      rect(-440, -320, 440, 380), rect(350, -70, 850, 80), rect(760, -760, 1320, 320), rect(960, -900, 1100, -670),
      disc(1030, -1180, 390), rect(210, -1250, 740, -1110), rect(-380, -1440, 300, -940),
      rect(-90, -1030, 70, -230, 'lever:pantry'), rect(-90, -1810, 70, -1350), disc(-10, -2420, 730),
      rect(1230, 20, 1700, 180, 'crack:jar'),
      rect(-930, -70, -350, 80), rect(-1240, -260, -840, 280),
      ...hidden('crack:cheese', -1040, 800, 370, [-1110, 210, -970, 500]),
    ],
    props: [...prop('tin', 58, [-330, 280], [1220, -640]), ...prop('bottle', 48, [330, -220], [860, 230]), ...prop('cup', 58, [-280, -1340], [-1140, -170])],
    arenas: [{ id: 'kettle', x: -10, y: -2420, r: 730 }, { id: 'marshal', x: 1030, y: -1180, r: 390 }, { id: 'cheese', x: -1040, y: 800, r: 370 }],
    lamps: [{ id: 'pantry', x: 0, y: 120 }],
    mobs: [...mob('popper', [600, 0], [980, -380], [1130, -380], [470, -1180], [-640, 0]), ...mob('sock', [1040, 60]), ...mob('soldier', [1220, -120], [-200, -1040]), ...mob('lint', [900, -160], [-1000, 160], [-1080, 60]), ...mob('moth', [60, -1180])],
    switches: [{ kind: 'lever', x: 210, y: -1020, sets: 'lever:pantry' }, { kind: 'crack', x: 1290, y: 100, sets: 'crack:jar' }, { kind: 'crack', x: -1040, y: 250, sets: 'crack:cheese' }],
    chests: [
      { id: 'pantry1', x: -1160, y: 0, loot: { weapon: 'poker', item: 'starch', n: 1 } },
      { id: 'pantry2', x: 1240, y: -720, loot: { charm: 'oilcan', wax: 1 } },
      { id: 'pantry3', x: -300, y: -1010, loot: { wax: 2, buttons: 120 } },
    ],
    exits: [home(375, 250, 'qcrumbs'), { x: 1620, y: 100, to: 'jar', label: 'A jar with the lid ajar' }], npcs: [],
  },
  {
    id: 'attic', name: 'The Attic', theme: 'attic',
    floor: [
      rect(-470, -360, 470, 380), rect(-950, -70, -380, 80), rect(-1620, -520, -860, 520),
      rect(-1310, 430, -1160, 950), rect(-1580, 860, -900, 1320), rect(-1310, -1030, -1160, -430),
      disc(-1235, -1360, 420), rect(-910, -1430, -130, -1280), rect(-230, -1660, 440, -1060),
      rect(30, -1150, 180, -270, 'lever:attic'), rect(30, -2030, 180, -1570), disc(105, -2670, 740),
      rect(-990, 1020, -520, 1170, 'crack:floor'),
      ...hidden('crack:dapple', -2170, 60, 370, [-1870, -10, -1550, 130]),
    ],
    props: [...prop('blocks', 60, [-1500, -400], [360, -260]), ...prop('drum', 62, [-990, 400], [-120, -1560]), ...prop('blocks', 60, [-1470, 1210])],
    arenas: [{ id: 'jack', x: 105, y: -2670, r: 740 }, { id: 'crackjaw', x: -1235, y: -1360, r: 420 }, { id: 'dapple', x: -2170, y: 60, r: 370 }],
    lamps: [{ id: 'attic', x: 0, y: 100 }],
    mobs: [...mob('soldier', [-1480, -120], [-1480, 0], [-1480, 120], [-600, -1350], [340, -1160]), ...mob('cog', [-1200, 250], [-1235, -720], [100, -1300]), ...mob('moth', [-1100, -300], [-1240, 1080]), ...mob('popper', [-1380, 980], [-1240, 700]), ...mob('peg', [-660, 0])],
    switches: [{ kind: 'lever', x: 350, y: -1560, sets: 'lever:attic' }, { kind: 'crack', x: -910, y: 1095, sets: 'crack:floor' }, { kind: 'crack', x: -1590, y: 60, sets: 'crack:dapple' }],
    chests: [
      { id: 'attic1', x: -1500, y: 960, loot: { charm: 'wing', item: 'patchkit', n: 1 } },
      { id: 'attic2', x: -1550, y: 430, loot: { charm: 'knot', wax: 1 } },
      { id: 'attic3', x: 370, y: -1370, loot: { wax: 3, buttons: 220 } },
    ],
    exits: [home(410, 60, 'qmoonlit'), { x: -580, y: 1095, to: 'floor', label: 'Down through the loose board' }], npcs: [],
    curios: [{ id: 'sampler', x: 390, y: 320, art: 'sampler', line: 'sampler', loot: { wax: 1, buttons: 90 } }],
  },
  {
    id: 'machine', name: 'The Machine', theme: 'machine',
    floor: [
      rect(-420, -270, 420, 400), rect(-90, -1130, 90, -180), disc(0, -1370, 340), rect(250, -1450, 910, -1290), disc(1160, -1370, 350),
      rect(330, 0, 1230, 140, 'lever:machine'), rect(1080, -1110, 1230, 110, 'lever:machine'),
      rect(1080, -2070, 1230, -1630), rect(900, -2380, 1420, -1980), rect(1080, -2690, 1230, -2290), disc(1155, -3360, 780),
      rect(-810, -1450, -250, -1290), rect(-1180, -1640, -720, -1120),
    ],
    props: [...prop('gear', 62, [-300, 290], [0, -1370], [1160, -1370]), ...prop('spring', 48, [320, -170], [-1090, -1540], [980, -2070])],
    arenas: [{ id: 'stitcher', x: 1155, y: -3360, r: 780 }],
    lamps: [{ id: 'machine', x: 0, y: 130 }, { id: 'needleplate', x: 1160, y: -2180 }],
    mobs: [...mob('cog', [0, -500], [0, -820], [600, -1370], [1155, -1800], [-500, -1370]), ...mob('soldier', [-200, -1500], [1330, -1260], [1340, -1470], [-1080, -1220]), ...mob('sock', [150, -1200], [1000, -1230]), ...mob('popper', [980, -1500], [-950, -1380], [-850, -1250]), ...mob('moth', [-1000, -1520], [160, -1520])],
    switches: [{ kind: 'lever', x: 1300, y: -1180, sets: 'lever:machine' }],
    chests: [
      { id: 'machine1', x: -1080, y: -1370, loot: { charm: 'spool', wax: 2 } },
      { id: 'machine2', x: 1370, y: -2060, loot: { item: 'patchkit', n: 2, wax: 2 } },
    ],
    exits: [{ x: -350, y: 90, to: 'box', lamp: 'box', label: 'The Sewing Box' }], npcs: [],
  },
  {
    id: 'jar', name: 'The Button Jar', theme: 'jar',
    floor: [disc(0, 0, 500), rect(-260, 400, 260, 740), ...hidden('crack:bunny', -960, 0, 370, [-660, -70, -420, 70])],
    props: prop('button', 60, [-250, -60], [250, 90], [30, -270]),
    arenas: [{ id: 'bunny', x: -960, y: 0, r: 370 }], lamps: [{ id: 'jar', x: 70, y: 590 }],
    mobs: [...mob('lint', [-300, 100], [330, -40], [-130, 20]), ...mob('popper', [-330, -160], [330, -140]), ...mob('soldier', [-130, -390], [150, -400]), ...mob('cog', [60, -90])],
    switches: [{ kind: 'crack', x: -455, y: 0, sets: 'crack:bunny' }],
    chests: [{ id: 'jar1', x: 0, y: -410, guard: true, loot: { charm: 'penny', weapon: 'popgun', wax: 2, buttons: 400 } }],
    exits: [{ x: -190, y: 630, to: 'pantry', label: 'Back to the pantry' }], npcs: [],
  },
  {
    id: 'floor', name: 'Under the Floorboards', theme: 'floor',
    floor: [rect(-320, -220, 320, 320), rect(-75, -950, 75, -130), rect(-520, -1270, 520, -860), rect(-75, -1690, 75, -1180), disc(0, -2320, 730)],
    props: prop('candle', 40, [-420, -960], [420, -960], [240, 220]),
    arenas: [{ id: 'mothking', x: 0, y: -2320, r: 730 }],
    lamps: [{ id: 'floor', x: 0, y: 70 }],
    mobs: [...mob('moth', [0, -480], [-200, -1060], [200, -1060], [0, -1420]), ...mob('sock', [0, -700], [-350, -1060], [350, -1060])],
    switches: [],
    chests: [{ id: 'floor1', x: -440, y: -1190, loot: { charm: 'sequin', wax: 3 } }],
    exits: [{ x: -260, y: 90, to: 'attic', label: 'Back up to the attic' }], npcs: [],
  },
];

export const ZONES: Record<string, Zone> = Object.fromEntries(list.map((z) => [z.id, { ...z, captives: captivesIn(z.arenas) }]));

const charted = new Map<string, Zone>();
/** Any zone by id: the house, or a stop on a voyage, which is laid out the first time it is asked for. */
export function zoneById(id: string): Zone | undefined {
  const known = ZONES[id] ?? charted.get(id);
  if (known) return known;
  const made = chart(id);
  if (!made) return undefined;
  // A server hosts many voyages; remember the recent ones.
  if (charted.size > 60) charted.delete(charted.keys().next().value!);
  charted.set(id, made);
  return made;
}
export const LAMPS = list.flatMap((z) => z.lamps.map((l) => ({ ...l, zone: z.id })));
export const lampAt = (id: string) => LAMPS.find((l) => l.id === id) ?? LAMPS[0]!;

/** Whether an arena is somewhere you can go yet: some are behind a crack in the wall. */
export const isOpen = (z: Zone, a: Arena, flags: readonly string[]) => z.floor.every((f) => f.kind === 'rect' || f.x !== a.x || f.y !== a.y || !f.needs || flags.includes(f.needs));

/** Whether there is any floor here yet. */
export const isFloored = (z: Zone, x: number, y: number, flags: readonly string[]) => z.floor.some((f) => (!f.needs || flags.includes(f.needs))
  && (f.kind === 'rect' ? x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1 : dist(x, y, f.x, f.y) <= f.r));

export const openMask = (z: Zone, flags: string[]) =>
  z.floor.reduce((m, f, i) => (!f.needs || flags.includes(f.needs) ? m | (1 << i) : m), 0);

function nearestInside(s: Shape, x: number, y: number, r: number): [number, number] {
  if (s.kind === 'rect') return [clamp(x, s.x0 + r, s.x1 - r), clamp(y, s.y0 + r, s.y1 - r)];
  const d = dist(x, y, s.x, s.y);
  const max = s.r - r;
  return d <= max ? [x, y] : [s.x + ((x - s.x) / d) * max, s.y + ((y - s.y) / d) * max];
}

/** Closest legal spot for a body of radius r. `sealed` confines it to one arena. */
export function confine(zone: Zone, x: number, y: number, r: number, open: number, sealed: Arena | null): [number, number] {
  if (sealed) return nearestInside({ kind: 'circle', x: sealed.x, y: sealed.y, r: sealed.r }, x, y, r);
  for (const p of zone.props) {
    const d = dist(x, y, p.x, p.y);
    const min = p.r + r;
    if (d < min) {
      const k = d > 0.01 ? min / d : 0;
      x = k ? p.x + (x - p.x) * k : p.x + min;
      y = k ? p.y + (y - p.y) * k : p.y;
    }
  }
  let best: [number, number] = [x, y];
  let bestD = Infinity;
  for (let i = 0; i < zone.floor.length; i++) {
    if (!(open & (1 << i))) continue;
    const q = nearestInside(zone.floor[i]!, x, y, r);
    const d = dist(x, y, q[0], q[1]);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}
