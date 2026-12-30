import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, expect, test, vi } from 'vitest';
import { loadHero, loadStory, packsOn, saveHero, saveStory, switchPack } from '../src/client/saves.ts';
import { cleanCampaign, cleanProfile, parseClientMsg } from '../src/net/protocol.ts';
import { Btn, type BossKind } from '../src/sim/types.ts';
import { bringIn, loadMods } from '../src/server/mods.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { PACKS, readPack } from '../src/sim/packs.ts';
import { scrapbook } from '../src/sim/scrapbook.ts';
import { applyAct, newCampaign, zoneOf } from '../src/sim/world.ts';
import { LAMPS, ZONES, exitsOf } from '../src/sim/zone.ts';
import { bossOf, bot, duel, party, run } from './helpers.ts';

const dir = join(import.meta.dirname, '../mods');
/** Its pictures and sounds are files called after the real one. */
const hatbox = () => JSON.parse(readFileSync(join(dir, 'hatbox.json'), 'utf8'));
/** The Hatbox under other names, since the real one is installed. */
function mod(change: (m: any) => void = () => {}): any {
  const m = JSON.parse(JSON.stringify(hatbox()).replaceAll('hatbox', 'bandbox').replaceAll('milliner', 'hatter').replaceAll('hatpin', 'bodkin')
    .replaceAll('brim', 'rim').replaceAll('feather', 'plume').replaceAll('stands', 'pegs').replaceAll('tophat', 'topper').replaceAll('bowler', 'derby')
    .replaceAll('bandbox/derby.', 'hatbox/bowler.').replaceAll('"bandbox/', '"hatbox/'));
  bringIn(m, dir);
  change(m);
  return m;
}
const problems = (change: (m: any) => void) => readPack(mod(change)).problems.join('\n');

const said: string[] = [];
const house = loadMods(dir, (m) => said.push(m));
const ON = 'pack:hatbox';

test('everything in the mods folder loads', () => {
  expect(said).toEqual(['mods/hatbox.json: The Hatbox 1.4']);
  expect(BOSSES['milliner' as BossKind].expressions).toBe(true);
  expect(house.print).toMatch(/^[0-9a-f]{16}$/);
  expect(PACKS).toMatchObject([{ id: 'hatbox', from: 'house', kind: 'expansion', adds: { places: 1, bosses: 1, mobs: 1, charms: 2, weapons: 1, curios: 1, sounds: 5 } }]);
  expect(readPack(mod()).problems).toEqual([]);
});

test('a folder that is not there is no mods, not a crash', () => {
  expect(loadMods(join(dir, 'nowhere'), () => {})).toEqual({ print: '', packs: [] });
});

test('nothing in a pack is there for a party that has it switched off', () => {
  const off = party(['bobbin'], 'box', { flags: ['boss:baron', 'lamp:hatbox'] });
  expect(exitsOf(ZONES.box!, off.w.flags).some((e) => e.to === 'hatbox')).toBe(false);
  expect(scrapbook('Keepers', off.w.flags).some((e) => e.id === 'milliner')).toBe(false);
  const act = (w: typeof off.w, x: number, y: number, a: Parameters<typeof applyAct>[2]) => {
    Object.assign(w.players[0]!, { x, y, buttons: 5000 });
    applyAct(w, w.players[0]!, a);
  };
  act(off.w, 0, 100, { a: 'travel', id: 'hatbox' });
  expect(off.w.zone).toBe('box');
  // Resting in a pack that has since been switched off wakes you at home.
  expect(party(['bobbin'], 'hatbox').w.zone).toBe('box');

  const on = party(['bobbin'], 'box', { flags: ['boss:baron', 'lamp:hatbox', ON] });
  expect(exitsOf(ZONES.box!, on.w.flags).some((e) => e.to === 'hatbox')).toBe(true);
  act(on.w, 0, 100, { a: 'travel', id: 'hatbox' });
  expect(on.w.zone).toBe('hatbox');
});

test('its door can be walked through and its boss beaten for its prize', () => {
  const { w, ps } = party(['bobbin'], 'box', { flags: ['boss:baron', ON] });
  const door = exitsOf(ZONES.box!, w.flags).find((e) => e.to === 'hatbox')!;
  Object.assign(ps[0]!, { x: door.x, y: door.y });
  run(w, 2);
  run(w, 1, () => ({ buttons: Btn.Interact }));
  run(w, 5);
  expect(zoneOf(w).name).toBe('The Hatbox');
  const a = ZONES.hatbox!.arenas[0]!;
  Object.assign(ps[0]!, { x: a.x, y: a.y + 300, state: 'free' });
  run(w, 5);
  expect(w.arena).toBe('milliner');
  bossOf(w, 'milliner' as BossKind).hp = 0;
  run(w, 10);
  expect(w.bags.get(ps[0]!.id)!.bag.weapons).toHaveProperty('hatpin');
});

test('its boss is a fair fight', () => {
  let wins = 0;
  for (let s = 0; s < 14; s++) {
    const { w } = duel('milliner' as BossKind, ['bobbin'], { level: 4, sharp: 1, flags: [ON] });
    w.rng = s * 7919 + 1;
    const brain = bot(w, 0.95, s + 1);
    for (let t = 0; t < 60 * 240 && w.fight === 'active' && !w.wipe; t++) run(w, 1, brain);
    if (w.flags.includes('boss:milliner')) wins++;
  }
  expect(wins).toBeGreaterThan(3);
});

test('a pack cannot say it is on when it is not here, and its things survive the wire', () => {
  expect(cleanCampaign({ flags: [ON, 'pack:moon'] }).flags).toEqual([ON]);
  expect(cleanProfile({ hero: 'zip', bag: { weapons: { hatpin: 2, moonpin: 1 }, charms: ['brim', 'moon'] } }).bag).toMatchObject({ weapons: { hatpin: 2 }, charms: ['brim'] });
  expect(parseClientMsg('{"t":"act","pid":1,"act":{"a":"wear","id":"brim"}}')).toMatchObject({ act: { id: 'brim' } });
});

test.each<[string, (m: any) => void, RegExp]>([
  ['not a pack', (m) => { for (const k of Object.keys(m)) delete m[k]; }, /silk: should be 1/],
  ['an id already in use', (m) => { m.id = 'hatbox'; }, /already here/],
  ['a charm the game has', (m) => { m.charms.hem = m.charms.rim; }, /"hem" is already taken/],
  ['a clever id', (m) => { m.charms['<b>'] = m.charms.rim; }, /ids are 2 to 14/],
  ['a reserved table key', (m) => { m.charms.constructor = m.charms.rim; }, /constructor/],
  ['an unsafe curio id', (m) => { m.zones.bandbox.curios[0].id = '__proto__'; }, /curios\[0\].id/],
  ['an object in a move list', (m) => { m.bosses.hatter.enter = [{ toString: 7 }]; }, /hatter.enter/],
  ['an object in a move chain', (m) => { m.bosses.hatter.moves.press.chain.to = { toString: 7 }; }, /chain.to/],
  ['an object in a puzzle', (m) => { m.zones.bandbox.puzzles[0].start[0] = { toString: 7 }; }, /puzzles\[0\].start/],
  ['an object in a floor', (m) => { m.zones.bandbox.floor.push({ rect: [{ toString: 7 }, 0, 100, 100] }); }, /within 12000/],
  ['a charm that breaks the sums', (m) => { m.charms.rim.mod.armor = 1; }, /charms.rim.mod.armor: should be a number from -0.5 to 0.4/],
  ['a misspelt setting', (m) => { m.bosses.hatter.moves.press.rnage = 3; }, /has no such setting/],
  ['a move that is not in the kit', (m) => { m.bosses.hatter.moves.press.kit = 'constructor'; }, /moves.press.kit: should be one of sweep/],
  ['a boss that only stands there', (m) => { m.bosses.hatter.moves = { press: m.bosses.hatter.moves.press }; m.bosses.hatter.phases = []; m.bosses.hatter.enter = []; }, /one that reaches 600|no move called/],
  ['a chain to nowhere', (m) => { m.bosses.hatter.moves.press.chain.to = 'nap'; }, /no move called "nap"/],
  ['a million bullets', (m) => { m.bosses.hatter.moves.pins.count = 1e6; }, /pins.count/],
  ['a mob in a wall', (m) => { m.zones.bandbox.mobs[0].at = [6000, 6000]; }, /not on any floor/],
  ['no way in', (m) => { delete m.doors; }, /nothing leads to the new places/],
  ['a door to nowhere', (m) => { m.doors[0].to = 'moon'; }, /no place called "moon"/],
  ['an unsolvable puzzle', (m) => { m.zones.bandbox.puzzles[0].parts = [[2560, -1180], [2700, -1205]]; m.zones.bandbox.puzzles[0].start = [1, 0]; }, /cannot be solved/],
  ['a door nothing opens', (m) => { m.zones.bandbox.floor[17].needs = 'puzzle:moon'; }, /nothing here sets/],
  ['a place the size of a county', (m) => { m.zones.bandbox.floor.push({ rect: [0, -50, 50_000, 50] }); }, /within 12000/],
  ['a path nobody fits down', (m) => { m.zones.bandbox.floor[8].lane[4] = 20; }, /at least 60 either side/],
  ['more doors than can be counted', (m) => { for (let i = 0; i < 31; i++) m.zones.bandbox.floor.push({ disc: [0, 0, 200], needs: 'puzzle:stands' }); }, /at most 30 that need/],
  ['rounds that go through a wall', (m) => { m.zones.bandbox.mobs[0].walk = [9000, 0]; }, /not on any floor/],
  ['a trail of nonsense', (m) => { m.zones.bandbox.trails = [[[0, 0], 'x']]; }, /trails\[0\]\[1\]: should be/],
  ['scenery the size of a house', (m) => { m.zones.bandbox.props[0].radius = 900; }, /props\[0\].radius/],
  ['a picture that is really a web address', (m) => { m.pictures.cloche = 'https://example.com/a.png'; }, /pictures.cloche: should be a PNG/],
  ['a picture with a script in it', (m) => { m.pictures.cloche = 'data:image/svg+xml;base64,PHN2Zz4='; }, /pictures.cloche: should be a PNG/],
  ['a picture that breaks out of its quotes', (m) => { m.pictures.cloche = 'data:image/png;base64,AAAA"onload='; }, /pictures.cloche: should be a PNG/],
  ['an enormous picture', (m) => { m.pictures.cloche = `data:image/png;base64,${'A'.repeat(500_000)}`; }, /pictures.cloche: is too big/],
  ['an enormous song', (m) => { m.sounds.parade = `data:audio/mpeg;base64,${'A'.repeat(1_500_000)}`; }, /sounds.parade: is too big/],
  ['a picture it did not bring', (m) => { m.bosses.hatter.picture = 'moon'; }, /bosses.hatter.picture/],
  ['expressions without a picture', (m) => { delete m.bosses.hatter.picture; }, /expressions: needs a picture/],
  ['a word instead of a switch for expressions', (m) => { m.bosses.hatter.expressions = 'grin'; }, /expressions: should be true or false/],
  ['a song it did not bring', (m) => { m.zones.bandbox.song = 'nocturne'; }, /zones.bandbox.song/],
  ['a regular with a habit nobody has', (m) => { m.mobs.derby.acts = 'dragon'; }, /mobs.derby.acts: should be one of lint/],
  ['a regular that cannot be beaten', (m) => { m.mobs.derby.hp = 1e9; }, /mobs.derby.hp/],
  ['a floor that spins too fast to stand on', (m) => { m.zones.bandbox.discs = [{ at: [0, 0], radius: 300, spin: 9 }]; }, /discs\[?.*spin/],
  ['a belt nobody can walk against', (m) => { m.zones.bandbox.belts = [{ rect: [0, 0, 100, 100], push: [900, 0] }]; }, /push: should be/],
  ['a boat with nowhere to go', (m) => { m.zones.bandbox.rides = [{ looks: 'soap', radius: 90, stops: [[0, 0]], speed: 100 }]; }, /stops: needs at least two/],
  ['a boat that never waits', (m) => { m.zones.bandbox.rides = [{ looks: 'soap', radius: 90, stops: [[0, 0], [900, 0]], speed: 100, wait: 0 }]; }, /rides\[0\].wait/],
  ['a boat faster than anybody', (m) => { m.zones.bandbox.rides = [{ looks: 'soap', radius: 90, stops: [[0, 0], [900, 0]], speed: 9000 }]; }, /rides\[0\].speed/],
  ['a train that ends people', (m) => { m.zones.bandbox.rides = [{ looks: 'engine', hits: 9999, radius: 90, stops: [[0, 0], [900, 0]], speed: 100 }]; }, /rides\[0\].hits/],
  ['a spill of nothing known', (m) => { m.zones.bandbox.spills = [{ kind: 'acid', disc: [0, 0, 200] }]; }, /spills\[0\].kind/],
  ['a floor that is hardly ever there', (m) => { m.zones.bandbox.blinks = [{ at: [0, 0], radius: 90, every: 600, on: 5 }]; }, /blinks\[0\].on/],
  ['a trap with no time to get out', (m) => { m.zones.bandbox.traps = [{ kind: 'press', at: [0, 2300], radius: 100, every: 60 }]; }, /traps\[0\].every/],
  ['a trap between two ticks', (m) => { m.zones.bandbox.traps = [{ kind: 'press', at: [0, 2300], radius: 100, every: 240.5 }]; }, /whole number/],
  ['a ribbon to thin air', (m) => { m.zones.bandbox.zips = [{ at: [0, 2300], to: [0, 7000] }]; }, /zips: .*not on any floor/],
  ['the pitch dark', (m) => { m.zones.bandbox.dark = 1; }, /dark/],
  ['a floor made of lava', (m) => { m.zones.bandbox.floor[0].skin = 'lava'; }, /skin: should be one of/],
  ['a ring with no room on it', (m) => { m.zones.bandbox.floor.push({ ring: [0, 0, 500, 480] }); }, /at least 120 from its inner/],
  ['a spring into the void', (m) => { m.zones.bandbox.springs = [{ at: [0, 2300], to: [9000, 0] }]; }, /not on any floor/],
  ['a gale', (m) => { m.zones.bandbox.gusts = { right: 900, every: 600, lasts: 200 }; }, /gusts.right/],
  ['a tune with a note that is not there', (m) => { Object.assign(m.zones.bandbox.puzzles[0], { kind: 'echo', start: [0, 1, 7] }); }, /the tune/],
])('turns down %s', (_name, change, why) => {
  expect(problems(change)).toMatch(why);
});

test.each([null, 7, 'x', [], { silk: 1, zones: [], bosses: 3, charms: { a: null } }, { silk: 1, id: 'x1', zones: { aa: { floor: [{ rect: 'no' }], lamps: 3 } } }])('nonsense gets reasons, not a crash', (raw) => {
  expect(readPack(raw).problems.length).toBeGreaterThan(0);
});

test('a pack can use everything a place can do', () => {
  expect(problems((m) => {
    const z = m.zones.bandbox;
    z.theme = 'musicbox';
    z.discs = [{ at: [0, 2300], radius: 300, spin: 0.4 }];
    z.belts = [{ rect: [300, -1055, 700, -905], push: [-90, 0] }];
    z.springs = [{ at: [120, 4300], to: [0, 2300] }];
    z.switches.push({ kind: 'crack', id: 'soft', at: [600, 2300], faint: true });
    z.gusts = { right: 80, down: 0, every: 700, lasts: 200 };
    z.dark = 0.8;
    z.floor.push({ ring: [0, 8000, 1500, 1000], skin: 'satin' }, { disc: [0, 8000, 300] });
    z.discs.push({ at: [0, 8000], radius: 1500, inner: 1000, spin: 0.05 });
    z.rides = [{ looks: 'soap', radius: 90, stops: [[0, 8000], [0, 9100]], speed: 160 }, { looks: 'engine', hits: 20, radius: 80, stops: [[0, 9250], [900, 8900]], speed: 200, loop: true }];
    z.spills = [{ kind: 'honey', disc: [0, 2300, 200] }, { kind: 'ice', lane: [300, 2300, 600, 2300, 100] }];
    z.blinks = [{ at: [600, 8000], radius: 120, every: 300, on: 200, from: 20 }];
    z.traps = [{ kind: 'press', at: [0, 2300], radius: 120, every: 240 }];
    z.switches.push({ kind: 'wick', id: 'dim', at: [0, 2500] });
    m.mobs.derby.throws = 'snow';
    Object.assign(z.puzzles[0], { kind: 'echo', start: [0, 2, 1, 2] });
  })).toBe('');
  expect(problems((m) => { Object.assign(m.zones.bandbox.puzzles[0], { kind: 'path' }); delete m.zones.bandbox.puzzles[0].start; })).toBe('');
  expect(problems((m) => { Object.assign(m.zones.bandbox.puzzles[0], { kind: 'whack', need: 4 }); delete m.zones.bandbox.puzzles[0].start; })).toBe('');
});

test('a pack brings its own pictures, songs, voices and regulars', () => {
  const { pack } = readPack(mod());
  expect(pack.bosses.hatter).toMatchObject({ art: 'bandbox/cloche', song: 'bandbox/parade' });
  expect(pack.charms.plume!.looks).toBe('pic:bandbox/plume');
  expect(pack.mobs.derby).toMatchObject({ acts: 'cog', art: 'bandbox/derby', hp: 40 });
  expect(pack.voices).toEqual({ hatter_intro: 'greet', hatter_phase2: 'huff', hatter_win: 'gloat', hatter_end: 'gift' });
  expect(pack.zones[0]!.song).toBe('bandbox/parade');
});

test('a borrowed habit is really followed', () => {
  const { w, ps } = party(['bobbin'], 'hatbox', { flags: ['boss:baron', ON] });
  const e = w.enemies.find((o) => o.kind === ('bowler' as string))!;
  Object.assign(ps[0]!, { x: e.x + 130, y: e.y });
  const seen = new Set<string>();
  for (let t = 0; t < 400; t++) {
    run(w, 1);
    ps[0]!.hp = 100;
    seen.add(e.state);
  }
  expect([...seen]).toEqual(expect.arrayContaining(['windup', 'active', 'recover']));
});

test('files beside a pack stay inside its folder', () => {
  for (const file of ['../package.json', 'C:/windows/win.ini', '/etc/passwd', 'hatbox/../../package.json', 'hatbox/none.png', 'hatbox.json']) {
    const raw = { pictures: { a: file } };
    expect(bringIn(raw, dir), file).toHaveLength(1);
    expect(raw.pictures.a).toBe(file);
  }
});

test('turning a pack down leaves no trace', () => {
  const before = [Object.keys(BOSSES).length, Object.keys(ZONES).length, LAMPS.length];
  readPack(mod());
  expect([Object.keys(BOSSES).length, Object.keys(ZONES).length, LAMPS.length]).toEqual(before);
});

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
});

test('switching a pack on is not part of the story', () => {
  switchPack('hatbox', true);
  expect(packsOn()).toEqual(['hatbox']);
  expect(loadStory().flags).toEqual([ON]);
  saveStory({ ...newCampaign(), flags: ['boss:baron', ON] });
  switchPack('hatbox', false);
  expect(loadStory().flags).toEqual(['boss:baron']);
});

test('gear from a pack that is missing today is still there tomorrow', () => {
  const { ps } = party(['zip']);
  const { bag } = loadHero(0, 'zip', 'Zed');
  saveHero(0, ps[0]!, bag);
  const [saved] = [...store.keys()];
  const raw = JSON.parse(store.get(saved!)!);
  raw.bag.weapons.moonpin = 3;
  raw.bag.charms.push('moon');
  store.set(saved!, JSON.stringify(raw));
  const back = loadHero(0, 'zip', 'Zed');
  expect(back.bag.charms).not.toContain('moon');
  saveHero(0, ps[0]!, back.bag);
  expect(JSON.parse(store.get(saved!)!).bag).toMatchObject({ weapons: { moonpin: 3 }, charms: expect.arrayContaining(['moon']) });
});
