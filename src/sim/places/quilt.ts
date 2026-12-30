import type { AllyId } from '../allies.ts';
import type { StrayKind } from '../types.ts';
import type { Floor, Isle } from '../zone.ts';
import { rect, disc, prop, mob } from './kit.ts';
import { Place, type Part } from './place.ts';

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
export class Patchwork extends Place {
  id = 'quilt';
  name = 'The Patchwork';
  theme: Part<'theme'> = 'quilt';

  isles: Part<'isles'> = ISLES;
  floor: Part<'floor'> = [
    disc(0, 0, 520), disc(-1400, 300, 420), rect(-1070, 230, -330, 370),
    rect(-1250, -1700, -330, -1050), { ...rect(-470, -1130, -330, -260), needs: 'boss:baron' },
    // A round patch at the bend. Both directions need room for a player's
    // feet between the straight hem and the curved edge of the Middle Patch.
    { ...disc(-376, -358, 115), needs: 'boss:baron' },
    disc(1350, -250, 430), { ...rect(330, -320, 1000, -180), needs: 'boss:baron' },
    disc(500, -1650, 460), { ...rect(-430, -1500, 180, -1360), needs: 'boss:mangle' }, { ...rect(1180, -1720, 1320, -580), needs: 'boss:kettle' }, { ...rect(880, -1720, 1320, -1580), needs: 'boss:kettle' },
    disc(1200, 1050, 470), { ...rect(230, 370, 370, 1120), needs: 'boss:baron' }, { ...rect(230, 980, 830, 1120), needs: 'boss:baron' },
    rect(-1000, 1150, -280, 1650), rect(-420, 330, -280, 1260),
    disc(2080, 430, 270),
    ...STRAYS_AT.flatMap((o) => o.floor),
  ];
  props: Part<'props'> = [
    ...LODGINGS.map((l) => l.prop),
    ...prop('spool', 58, [-1640, 440], [170, -1720]), ...prop('button', 60, [-1180, 440], [1180, -480]), ...prop('blocks', 60, [330, -1420]),
    ...prop('soap', 56, [-1140, -1110]), ...prop('cup', 58, [1210, 30]), ...prop('wellies', 54, [-900, 1240]), ...prop('cushion', 62, [2210, 580]),
  ];
  arenas: Part<'arenas'> = STRAYS_AT.map((o) => o.arena);
  lamps = [
    { id: 'qmiddle', x: 0, y: 60 }, { id: 'qbaize', x: -1390, y: 330 }, { id: 'qwash', x: -760, y: -1300 }, { id: 'qcrumbs', x: 1310, y: -190 },
    { id: 'qmoonlit', x: 470, y: -1600 }, { id: 'qcove', x: 1200, y: 1060 }, { id: 'qrock', x: 2040, y: 520 }, { id: 'qstep', x: -560, y: 1470 },
  ].map((l) => ({ ...l, name: ISLES.find((i) => i.lamp === l.id)!.name }));
  mobs: Part<'mobs'> = [
    // Let the party arrive, talk and get its bearings. Danger starts on the hems out to the strays.
    ...mob('lint', [-1500, 1030], [-1660, 1180], [-2060, 1180]), ...mob('moth', [-1600, -1270], [330, -2360]),
    ...mob('peg', [-100, -1430]), ...mob('cog', [1550, -1110], [1980, -1330]),
    ...mob('soldier', [2930, 480], [3100, 260]), ...mob('popper', [2470, -330], [2500, -670]),
  ];
  chests: Part<'chests'> = [
    { id: 'quilt1', x: -1680, y: 190, loot: { item: 'sugar', n: 2, buttons: 60 } },
    { id: 'quilt2', x: -420, y: -1600, loot: { wax: 2, item: 'patchkit', n: 1 } },
    { id: 'quilt3', x: 1250, y: -1655, loot: { wax: 2, buttons: 200 } },
    { id: 'quilt4', x: 2090, y: 260, guard: true, loot: { wax: 4, buttons: 300 } },
    { id: 'quilt5', x: -930, y: 1570, loot: { item: 'starch', n: 2, buttons: 40 } },
  ];
  exits: Part<'exits'> = [
    { x: 60, y: -400, to: 'box', lamp: 'box', label: 'The Sewing Box' },
    { x: -1530, y: 60, to: 'drawer', label: 'The Haberdashery Drawer' },
    { x: -1150, y: -1420, to: 'laundry', needs: ['boss:baron'], label: 'The Washing Line', locked: 'Tied shut. The Baron keeps the scissors.' },
    { x: 1210, y: -360, to: 'pantry', needs: ['boss:baron'], label: 'The Pantry', locked: 'Tied shut. The Baron keeps the scissors.' },
    { x: 440, y: -1980, to: 'attic', needs: ['boss:mangle', 'boss:kettle'], label: 'The Attic', locked: 'The hatch wants two colours: blue and gold.' },
    // Boats go from one island to another: a way out of the Patchwork that comes straight back in.
    { x: 1625, y: 1080, to: 'quilt', lamp: 'qrock', art: 'boat', label: 'The paper boat, to Thimble Rock' },
    { x: 1910, y: 560, to: 'quilt', lamp: 'qcove', art: 'boat', label: 'The paper boat, to Keepsake Cove' },
    { x: -385, y: 1555, to: 'theatre', lamp: 'theatre', art: 'theatre', label: 'The Penny Theatre' },
    // Nothing sets this flag yet. It is where the story leaves the house.
    { x: -600, y: 1220, to: 'outside', art: 'frontdoor', needs: ['outside'], label: 'Outside', locked: 'The front door, sewn right round. Through the letterbox: rain, long grass, and something enormous, humming.' },
  ];
  npcs = [...LODGINGS.map((l) => l.npc), { id: 'pair', x: -1000, y: -1130, needs: 'curio:sock' }];
  curios: Part<'curios'> = [
    { id: 'telescope', x: 860, y: -1690, line: 'telescope', loot: { wax: 1, buttons: 80 } },
    { id: 'mat', x: -440, y: 1230, line: 'mat', loot: { item: 'sugar', n: 2 } },
  ];
}
