import { expect, test } from 'vitest';
import { cleanCampaign, cleanProfile, parseClientMsg, type ServerMsg, type Snapshot } from '../src/net/protocol.ts';
import { Room } from '../src/net/room.ts';
import { stepPlayer } from '../src/sim/player.ts';
import { Btn } from '../src/sim/types.ts';
import { envOf, newCampaign } from '../src/sim/world.ts';
import { input, party } from './helpers.ts';

const hero = cleanProfile({ name: 'A', hero: 'bobbin' });
const started = { ...newCampaign(), flags: ['seen:intro'] };
const open = (every?: number) => new Room('TEST', 1, started, every);

function connect(room: Room) {
  const got: ServerMsg[] = [];
  const link = room.join((m) => got.push(structuredClone(m)), [hero]);
  const pid = (got[0] as Extract<ServerMsg, { t: 'welcome' }>).pids[0]!;
  const last = () => (got.findLast((m) => m.t === 'snap') as { s: Snapshot }).s;
  return { ...link, pid, last, got };
}

test('hostile messages are defused', () => {
  expect(parseClientMsg('{')).toBeNull();
  expect(parseClientMsg('null')).toBeNull();
  expect(parseClientMsg('{"t":"in","pid":1,"i":{"mx":1e99,"my":"x","buttons":-5}}')).toMatchObject({ i: { mx: 1, my: 0, buttons: 0 } });
  expect(cleanProfile({ name: '<img src=x>', hero: '__proto__', stats: { edge: 9999 }, buttons: NaN })).toMatchObject({
    name: 'img srcx', hero: 'bobbin', stats: { edge: 25 }, buttons: 0,
  });
  expect(parseClientMsg('{"t":"act","pid":1,"act":{"a":"level","id":"__proto__"}}')).toBeNull();
  expect(parseClientMsg('{"t":"act","pid":1,"act":{"a":"constructor","id":"vigor"}}')).toBeNull();
  expect(parseClientMsg('{"t":"act","pid":1,"act":{"a":"buy","id":"ribbon"}}')).toMatchObject({ act: { a: 'buy', id: 'ribbon' } });
});

test('hostile saves are defused', () => {
  const bag = { weapons: { silver: 99, nope: 1, __proto__: 3 }, charms: ['hem', 'hem', 'x'], items: { pepper: 1e9 }, wax: -4, weapon: 'nope', worn: ['hem', 'wing', 'knot', 'spool'], item: 'bomb' };
  expect(cleanProfile({ hero: 'zip', bag }).bag).toEqual({ weapons: { snips: 0, silver: 5 }, charms: ['hem'], items: { pepper: 9 }, wax: 0, weapon: 'snips', worn: ['hem'], item: '' });
  expect(cleanCampaign({ flags: ['boss:baron', 'boss:baron', '<b>', 7, 'x'.repeat(500)], loop: Infinity, difficulty: 'toString', lamp: 'moon' }))
    .toEqual({ flags: ['boss:baron'], loop: 0, difficulty: 'snug', lamp: 'drawer' });
});

test('client prediction lands exactly where the server does', () => {
  const room = open(1);
  const c = connect(room);
  room.tick();
  const mine = structuredClone(c.last().players[0]!);
  const env = envOf(room.world);
  for (let seq = 1; seq <= 200; seq++) {
    const i = input({ seq, mx: Math.sin(seq / 9), my: 1, buttons: seq % 40 === 0 ? Btn.Dodge : seq % 17 === 0 ? Btn.Attack : 0 });
    stepPlayer(mine, i, env);
    c.receive({ t: 'in', pid: c.pid, i });
    room.tick();
  }
  const real = c.last().players[0]!;
  expect([mine.x, mine.y, mine.state, mine.stamina]).toEqual([real.x, real.y, real.state, real.stamina]);
});

test('flooding inputs does not make you faster', () => {
  const travel = (perTick: number) => {
    const room = open(1);
    const c = connect(room);
    let seq = 0;
    for (let t = 0; t < 60; t++) {
      for (let k = 0; k < perTick; k++) c.receive({ t: 'in', pid: c.pid, i: input({ seq: ++seq, mx: 1 }) });
      room.tick();
    }
    return c.last().players[0]!.x;
  };
  expect(travel(4) - travel(1)).toBeLessThan(5);
});

test('you cannot drive, or shop for, someone else', () => {
  const room = open(1);
  const a = connect(room);
  const b = connect(room);
  a.receive({ t: 'in', pid: b.pid, i: input({ seq: 5, mx: 1 }) });
  room.world.players[1]!.buttons = 1000;
  a.receive({ t: 'act', pid: b.pid, act: { a: 'level', id: 'edge' } });
  room.tick();
  expect(b.last().players.find((p) => p.id === b.pid)).toMatchObject({ lastSeq: 0, buttons: 1000 });
});

test('bags go to their owner only, and only when they change', () => {
  const room = open(1);
  const a = connect(room);
  const b = connect(room);
  for (let i = 0; i < 5; i++) room.tick();
  const bags = (c: typeof a) => c.got.filter((m) => m.t === 'bag');
  expect(bags(a)).toHaveLength(1);
  expect(bags(a)[0]).toMatchObject({ pid: a.pid });
  expect(bags(b)[0]).toMatchObject({ pid: b.pid });
  expect(a.got.filter((m) => m.t === 'story')).toHaveLength(1);
  expect(JSON.stringify(a.last()).length).toBeLessThan(8000);
});

test('leaving frees the seat', () => {
  const room = open();
  const a = connect(room);
  a.leave();
  expect(room.empty).toBe(true);
  expect(room.playerCount).toBe(0);
});

test('you only hear about what is near you', () => {
  const room = open(1);
  const { pid, last } = connect(room);
  room.world.zone = 'box';
  const w = room.world;
  const me = w.players.find((p) => p.id === pid)!;
  // Measure from inside the box, before the first tick confines anyone to its floor.
  Object.assign(me, { x: 0, y: 0 });
  const bug = (id: number, x: number) => ({ ...structuredClone(party(['bobbin']).w.enemies[0]!), id, x, y: me.y });
  w.enemies = [bug(9001, me.x + 1500), bug(9002, me.x + 9000)];
  room.tick();
  expect(last().enemies.map((e) => e.id)).toEqual([9001]);
});
