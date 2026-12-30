import { chart, type Camp, type Dressing } from '../chart.ts';
import { prop, row, lever, fight, cut, run } from './kit.ts';
import { Place, type Part } from './place.ts';

/** Clock hands: 0 is up, 90 is right. */
const on = (deg: number, r: number): [number, number] => [Math.round(Math.sin((deg * Math.PI) / 180) * r), Math.round(-Math.cos((deg * Math.PI) / 180) * r)];
const arc = (from: number, to: number, r: number, n: number) => Array.from({ length: n + 1 }, (_, i) => on(from + ((to - from) * i) / n, r));
const blink = (x: number, y: number, r: number, from: number) => ({ at: { kind: 'circle' as const, x, y, r }, every: 320, on: 220, from });

/** Wheels within wheels. She is in the middle, and nobody gets to the middle in a straight line. */
export class MusicBox extends Place {
  id = 'musicbox';
  name = 'The Music Box';
  says = 'Round and round and in';
  theme: Part<'theme'> = 'musicbox';
  keeper: Part<'keeper'> = 'prima';
  depth: Part<'depth'> = [2, 1.35];

  map = chart({
    lid: [0, 5900, 700], comb: [-6100, 1800, 850], metronome: [-7900, 3500, 370, 'puzzle:comb'], satin: [-5800, -2500, 800], ring: [-8300, -900, 460], bell: [0, -6300, 850], velvet: [5900, -2300, 850], jewel: [8500, -500, 460], crank: [6100, 1800, 850],
    stage: [0, 1270, 420], prima: [0, 0, 700],
  }, [
    'lid s 210', 'comb sw 180', 'satin nw 180', 'bell n 180', 'velvet ne 180', 'crank se 180', 'stage prima 130', 'comb metronome 75 puzzle:comb', 's ins 120 lever:musicbox', 'w inw 120 lever:stage',
  ], {
    more: [{ kind: 'ring', x: 0, y: 0, r: 4700, r0: 3500, skin: 'satin' }, { kind: 'ring', x: 0, y: 0, r: 2750, r0: 1850, skin: 'enamel' }],
    skins: { lid: 'velvet', comb: 'brass', satin: 'satin', bell: 'brass', velvet: 'velvet', jewel: 'velvet', ring: 'velvet', crank: 'brass', stage: 'velvet', metronome: 'brass' },
    pts: { s: on(180, 4500), ins: on(180, 2600), w: on(270, 3650), inw: on(270, 2600), sw: on(253, 4500), nw: on(293, 4500), n: on(0, 4500), ne: on(69, 4500), se: on(107, 4500), out: [0, 0], mid: [0, 0] },
  });

  floor: Part<'floor'> = this.map.floor;
  props: Part<'props'> = [
    ...prop('drum', 150, this.trail('crank')[0]!, this.trail('bell')[0]!), ...prop('gear', 150, this.trail('satin')[0]!),
    ...prop('chime', 112, [-385, 5600], [365, 5660], on(158, 4490), on(120, 3660), on(35, 3720), on(-65, 3730)),
    ...prop('jewelbox', 100, [-410, 6090], on(148, 3710), on(128, 4520), on(104, 3690), on(100, 2630)),
    ...prop('key', 86, on(174, 3710), on(135, 3610), on(-51, 4440), on(31, 2010), on(69, 2640)),
  ];
  snags = [
    fight('overture', 'The overture', 65, [0, 5180], [['mouse', 100, 5150], ['mouse', -110, 5020]], [['dancer', 45, 4890]]),
    run('arpeggio', 'The high notes', 78, [6, 12.5], ...arc(158, 126, 4100, 6)),
    run('bass', 'The low notes', 78, [12.5, 6], ...arc(193, 223, 4050, 6)),
    cut('harp', 'The harp strings', 69, on(215, 2140), on(219, 2580)),
    cut('ribbon', 'The music roll', 75, on(67, 3930), on(64, 4390)),
    fight('encore', 'Encore!', 85, on(62, 2300), [['dancer', ...on(65, 2140)], ['mouse', ...on(59, 2340)]], [['cog', ...on(64, 2480)], ['dancer', ...on(56, 2060)]]),
  ];
  trails: Part<'trails'> = [[[0, 5900], ...arc(180, 0, 4100, 14)], [...arc(0, 180, 2300, 10), [0, 1900]], [[0, 1500], [0, 0]]];
  discs = [
    { x: 0, y: 0, r: 4450, r0: 3750, spin: -0.032 }, { x: 0, y: 0, r: 2620, r0: 1980, spin: 0.055 }, { ...this.at('prima'), r: 620, spin: 0.11 },
    { ...this.at('crank'), r: 700, spin: -0.18 }, { ...this.at('bell'), r: 700, spin: 0.16 }, { ...this.at('satin'), r: 650, spin: 0.17 },
  ];
  blinks = [
    // Leave room for feet at both lips. Two surfaces that only touch still leave a body-width gap.
    blink(0, -3340, 245, 0), blink(0, -3120, 216, -45), blink(0, -2900, 245, -90), blink(0, 1780, 205, 0),
    ...[225, 315].flatMap((a, k) => [3340, 3120, 2900].map((r, i) => blink(...on(a, r), i === 1 ? 216 : 245, 160 + k * 80 + i * (k % 2 ? 45 : -45)))),
  ];
  springs = [
    { ...this.at('velvet', 600, 350), tx: 8300, ty: -350 }, { ...this.at('jewel', 100, 280), tx: 6050, ty: -1750 },
    { ...this.at('satin', -580, 380), tx: -8150, ty: -1050 }, { ...this.at('ring', -50, 330), tx: -6050, ty: -1900 },
  ];
  arenas: Part<'arenas'> = [this.arena('prima', 'prima'), this.arena('metronome', 'metronome')];
  puzzles: Part<'puzzles'> = [
    { id: 'comb', kind: 'echo', look: 'tine', gate: this.rim('comb', 'metronome'), start: [0, 3, 2, 1, 2], parts: row(this.at('comb', 0, -450), -210, -70, 70, 210) },
  ];
  curios: Part<'curios'> = [{ id: 'dance', ...this.at('lid', 420, 230) }, { id: 'cartridge', ...this.at('ring', 150, -230), loot: { buttons: 250 } }];
  lamps = [
    { id: 'musicbox', ...this.at('lid', 0, 150), name: 'Under the Lid' },
    { id: 'velvet', x: 4580, y: -200, name: 'The Turn of the Tune' },
    { id: 'stage', ...this.at('stage', -220, 60), name: 'The Wings' },
  ];
  mobs: Part<'mobs'> = this.camps([
    ...[165, 138, 112, 80, 52, 20, -20, -50, -85, -115, -150].map((a, i): Camp => ['mid', ...on(a, i % 2 ? 3900 : 4250), ['mouse*3', 'dancer*2', 'mouse*2 cog', 'dancer*3'][i % 4]!]),
    ...[40, 85, 130, 230, 280, 325].map((a, i): Camp => ['mid', ...on(a, 2300), ['dancer*2', 'mouse*3'][i % 2]!]),
    ['comb', 200, 350, 'mouse*3'], ['satin', 350, 250, 'dancer*2'], ['velvet', -350, -300, 'dancer cog'], ['velvet', 200, 100, 'mouse*2'], ['jewel', -100, -150, 'mouse*2'], ['ring', 100, 0, 'cog*2'],
  ]);
  switches: Part<'switches'> = [lever(this.at('ins', 330, -40), 'musicbox'), lever({ x: -1950, y: 500 }, 'stage')];
  chests: Part<'chests'> = [
    { id: 'musicbox1', ...this.at('jewel', 230, -130), loot: { item: 'starch', n: 2, wax: 2 } }, { id: 'musicbox2', ...this.at('ring', -250, -150), loot: { charm: 'winder', wax: 2, buttons: 260 } }, { id: 'musicbox3', x: -2680, y: -250, loot: { wax: 3, buttons: 200 } },
    { id: 'musicbox4', ...this.at('comb', -600, 350), loot: { item: 'pepper', n: 3, buttons: 200 } }, { id: 'musicbox5', ...this.at('bell', 0, -770), loot: { wax: 2, buttons: 240 } }, { id: 'musicbox6', ...this.at('crank', 770, 0), loot: { item: 'patchkit', n: 1, buttons: 240 } },
  ];
  exits: Part<'exits'> = [{ ...this.at('lid', -470, 40), to: 'attic', label: 'Back to the attic' }];

  scatter: Dressing = { seed: 83, every: 420_000, kinds: [['spring', 48], ['chime', 56], ['key', 60]], by: { velvet: [['jewelbox', 60]], brass: [['chime', 56]] } };
}
