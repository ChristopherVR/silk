import { expect, test } from 'vitest';
import { Bucket } from '../src/net/bucket.ts';
import { Caller, type House } from '../src/net/caller.ts';
import { FROM_GUEST, FROM_HOST, Frame, pack, unpack } from '../src/net/frame.ts';
import { parseAsk, type LobbySay } from '../src/net/lobby.ts';
import { PROTOCOL, cleanProfile, parseClientMsg, type ServerMsg, type Snapshot } from '../src/net/protocol.ts';
import { Room, snapshot } from '../src/net/room.ts';
import { parseServerMsg } from '../src/net/trust.ts';
import { Guard } from '../src/server/guard.ts';
import { iceFrom } from '../src/server/ice.ts';
import { Switchboard, type End } from '../src/server/switchboard.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { isFlag } from '../src/sim/flags.ts';
import { ALLY_IDS } from '../src/sim/allies.ts';
import { SCENES } from '../src/sim/story.ts';
import type { BossKind, World } from '../src/sim/types.ts';
import { campaignOf, newCampaign, startScene } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { MET_AT, duel, input, party, run } from './helpers.ts';

const hero = cleanProfile({ name: 'A', hero: 'bobbin' });
const started = { ...newCampaign(), flags: ['seen:intro'] };
const say = (m: object) => parseServerMsg(JSON.stringify(m));
const roundTrip = (w: World) => {
  const m = JSON.parse(JSON.stringify({ t: 'snap', s: snapshot(w, w.events, true) })) as ServerMsg;
  expect(parseServerMsg(JSON.stringify(m))).toEqual(m);
};

// ---- what a guest will believe

test('every fight there is gets past the check on what a host says, unchanged', () => {
  for (const kind of Object.keys(MET_AT) as BossKind[]) {
    const { w } = duel(kind, ['bobbin', 'zip', 'patch', 'thimble']);
    for (let t = 0; t < 900; t += 6) {
      w.events = [];
      for (const p of w.players) p.hp = Math.max(p.hp, 40);
      run(w, 6, (p, k) => ({ mx: Math.sin(t / 40 + p.slot), my: Math.cos(t / 30), buttons: (t + k + p.slot * 5) % 24 < 2 ? 1 << ((t / 6) % 9) : 0 }));
      if (t % 18 === 0) roundTrip(w);
    }
  }
});

test('so does every place, every scene and every story', () => {
  for (const z of Object.values(ZONES)) {
    const { w } = party(['bobbin', 'zip'], z.lamps[0]!.id);
    run(w, 40, () => ({ mx: 1, buttons: 1 }));
    roundTrip(w);
    expect(say({ t: 'story', campaign: campaignOf(w) })).toEqual({ t: 'story', campaign: campaignOf(w) });
    expect(say({ t: 'bag', pid: 1, bag: [...w.bags.values()][0]!.bag })).toMatchObject({ t: 'bag' });
  }
  for (const id of Object.keys(SCENES)) {
    const { w } = party(['bobbin']);
    startScene(w, id);
    roundTrip(w);
  }
});

test('a dishonest host is not believed', () => {
  const { w } = party(['bobbin', 'zip']);
  run(w, 3);
  const good = () => JSON.parse(JSON.stringify(snapshot(w))) as Snapshot;
  const bad = (spoil: (s: any) => void) => {
    const s = good();
    spoil(s);
    return say({ t: 'snap', s });
  };
  expect(bad(() => {})).not.toBeNull();
  expect(bad((s) => (s.zone = 'nowhere'))).toBeNull();
  for (const zone of ['__proto__', 'toString', 'constructor']) expect(bad((s) => Object.assign(s, { zone, puzzles: [] }))).toBeNull();
  expect(bad((s) => (s.players[0].hero = 'constructor'))).toBeNull();
  expect(bad((s) => (s.players[0].x = null))).toBeNull();
  expect(bad((s) => (s.players[0].x = '0'))).toBeNull();
  expect(bad((s) => (s.players[0].weapon = 'nope'))).toBeNull();
  expect(bad((s) => delete s.players[0].mods.hp)).toBeNull();
  expect(bad((s) => (s.players = Array(5).fill(s.players[0])))).toBeNull();
  expect(bad((s) => (s.enemies = Array(9999).fill(s.enemies[0])))).toBeNull();
  expect(bad((s) => (s.enemies[0].kind = 'toString'))).toBeNull();
  expect(bad((s) => (s.arena = 'baron', s.zone = 'box', s.fight = 'active'))).toBeNull();
  expect(bad((s) => (s.puzzles = [[1], [2], [3], [4], [5], [6], [7]]))).toBeNull();
  expect(bad((s) => (s.hazards = [{ id: 1, kind: 'seam', x: -9e4, y: 0, x2: 9e4, y2: 0, r: 40, delay: 9, warn: 9, life: 9, damage: 1, struck: [] }]))).toBeNull();
  expect(bad((s) => (s.events = [{ e: 'loot', who: 1, what: 'weapon', id: 'hem', n: 1 }]))).toBeNull();
  expect(bad((s) => (s.events = [{ e: 'rescue', x: 0, y: 0, ally: 'valueOf' }]))).toBeNull();
  // Extra baggage is left behind.
  expect((bad((s) => (s.players[0].extra = 'x', s.more = 1)) as any).s).not.toHaveProperty('more');
  expect(say({ t: 'bag', pid: 1, bag: { weapons: { snips: 99 }, weapon: 'snips', charms: [], worn: [], items: {}, item: '', wax: 0 } })).toBeNull();
  expect(say({ t: 'nope' })).toBeNull();
  expect(parseServerMsg('{')).toBeNull();
  expect(parseServerMsg('null')).toBeNull();
});

test('made-up flags do not get into a guest’s story, and real ones all do', () => {
  const real = [...Object.keys(BOSSES).flatMap((b) => [`boss:${b}`, `book:${b}`]), ...ALLY_IDS.map((a) => `ally:${a}`), ...Object.keys(SCENES).map((s) => `seen:${s}`), 'seen:quilt',
    ...Object.values(ZONES).flatMap((z) => [
      ...z.lamps.map((l) => `lamp:${l.id}`), ...z.chests.map((c) => `chest:${c.id}`), ...z.switches.map((s) => s.sets), ...(z.puzzles ?? []).map((p) => `puzzle:${p.id}`), ...(z.curios ?? []).map((c) => `curio:${c.id}`),
      ...z.floor.flatMap((f) => (f.needs ? [f.needs] : [])), ...z.exits.flatMap((e) => [...(e.needs ?? []), ...(e.secret ? [e.secret] : [])]), ...z.arenas.flatMap((a) => (a.needs ? [a.needs] : [])),
    ]),
    ...Object.values(BOSSES).flatMap((b) => [...(b.opens ? [b.opens.flag] : []), ...(b.spoils ? [b.spoils([]).flag, `seen:${b.spoils([]).scene}`] : [])]), 'truth', 'home', 'out', 'trunk:done', 'egg:dummy', 'egg:warned'];
  expect(real.filter((f) => !isFlag(f))).toEqual([]);
  expect(['boss:nobody', 'aa:bbb', 'lamp:toString', 'boss:constructor', 'x', ''].filter(isFlag)).toEqual([]);
  expect(say({ t: 'story', campaign: { ...started, flags: ['boss:baron', 'junk:junk', 'run:baron'] } })).toMatchObject({ campaign: { flags: ['boss:baron', 'run:baron'] } });
});

// ---- the door

function visit(house: Partial<House> = {}) {
  const room = new Room('HOUSE', 1, started);
  const got: ServerMsg[] = [];
  let hungUp = false;
  const caller = new Caller({ send: (m) => got.push(structuredClone(m)), hangUp: () => (hungUp = true) }, { mods: () => 'm', room: () => room, ...house });
  const hello = (o: object = {}) => caller.hear(JSON.stringify({ t: 'hello', v: PROTOCOL, mods: 'm', room: 'HOUSE', players: [hero], campaign: started, ...o }), 0);
  return { room, got, caller, hello, hungUp: () => hungUp };
}

test('nobody gets in with the wrong version, the wrong packs, or no room to sit', () => {
  for (const [o, why] of [[{ v: 1 }, /out of date/], [{ mods: 'x' }, /rooms added/], [{ players: [] }, /No players/]] as const) {
    const v = visit();
    v.hello(o);
    expect(v.got).toMatchObject([{ t: 'error', msg: expect.stringMatching(why) }]);
    expect([v.hungUp(), v.room.playerCount]).toEqual([true, 0]);
  }
  const v = visit();
  v.room.join(() => {}, [hero, hero, hero]);
  v.hello({ players: [hero, hero] });
  expect(v.got).toMatchObject([{ t: 'error', msg: 'That party is full.' }]);
});

test('four on a couch are not too much, and a flood is', () => {
  const v = visit();
  v.hello({ players: [hero, hero, hero, hero] });
  const { pids } = v.got[0] as Extract<ServerMsg, { t: 'welcome' }>;
  const send = (seq: number, now: number) => pids.forEach((pid) => v.caller.hear(JSON.stringify({ t: 'in', pid, i: input({ seq }), was: [input({ seq: seq - 1 }), input({ seq: seq - 2 })] }), now));
  for (let t = 1; t < 60 * 20; t++) send(t, t * 16.67);
  expect([v.hungUp(), v.room.playerCount]).toEqual([false, 4]);
  for (let t = 0; t < 400; t++) send(t, 20_000);
  expect([v.hungUp(), v.room.playerCount]).toEqual([true, 0]);
  // And nothing said afterwards sits anyone down again.
  v.caller.hear(JSON.stringify({ t: 'add', profile: hero }), 99_999);
  expect(v.room.playerCount).toBe(0);
});

test('a message that arrives after its sender has left seats no ghosts', () => {
  const room = new Room('HOUSE', 1, started);
  const seat = room.join(() => {}, [hero]);
  seat.leave();
  seat.receive({ t: 'add', profile: hero });
  expect(room.playerCount).toBe(0);
});

test('an allowance runs out and fills up again', () => {
  const b = new Bucket(10, 5);
  expect(Array.from({ length: 6 }, () => b.take(0))).toEqual([true, true, true, true, true, false]);
  expect([b.take(99), b.take(200), b.full(200), b.full(2000)]).toEqual([false, true, false, true]);
});

// ---- a line that loses things

test('inputs that are lost, late or doubled still come out once each and in order', () => {
  const room = new Room('HOUSE', 1, started, 1);
  const got: ServerMsg[] = [];
  const seat = room.join((m) => got.push(structuredClone(m)), [hero]);
  const { pid } = { pid: (got[0] as Extract<ServerMsg, { t: 'welcome' }>).pids[0]! };
  const packet = (n: number) => parseClientMsg(JSON.stringify({ t: 'in', pid, i: input({ seq: n, mx: 1 }), was: [n - 3, n - 2, n - 1].filter((k) => k > 0).map((seq) => input({ seq, mx: 1 })) }))!;
  const seen: number[] = [];
  // 2 and 3 are lost, 5 overtakes 4, 6 comes twice.
  for (const n of [1, 0, 0, 5, 4, 6, 6]) {
    if (n) seat.receive(packet(n));
    room.tick();
    seen.push(room.world.players[0]!.lastSeq);
  }
  for (let i = 0; i < 6; i++) room.tick();
  expect(seen).toEqual([...seen].sort((a, b) => a - b));
  expect(room.world.players[0]!.lastSeq).toBe(6);
});

test('each peer hears every event once, however often it is told', () => {
  const room = new Room('HOUSE', 1, started);
  const heard: Record<string, number[]> = { near: [], far: [] };
  const ear = (who: string) => (m: ServerMsg) => m.t === 'snap' && heard[who]!.push(...m.s.events.flatMap((e) => (e.e === 'chime' ? [e.n] : [])));
  room.join(ear('near'), [hero], 1);
  room.join(ear('far'), [hero]);
  for (let n = 0; n < 30; n++) {
    room.world.events.push({ e: 'chime', x: 0, y: 0, n });
    room.tick();
  }
  expect(heard.near).toEqual(Array.from({ length: 30 }, (_, i) => i));
  expect(heard.far).toEqual(heard.near);
});

// ---- frames

test('frames come out as they went in, and small ones cannot unfold into huge ones', async () => {
  for (const text of ['{}', JSON.stringify({ a: 'needle and thread '.repeat(500) })]) expect(await unpack(await pack(text, true), FROM_HOST)).toBe(text);
  const long = await pack('x'.repeat(5000), true);
  expect([long[0]! & Frame.Zip, long[0]! & Frame.Loose, long.length < 200]).toEqual([Frame.Zip, Frame.Loose, true]);
  const bomb = await pack('0'.repeat(10_000_000));
  expect(bomb.length).toBeLessThan(FROM_GUEST.frame);
  expect(await unpack(bomb, FROM_GUEST)).toBeNull();
  expect(await unpack(new Uint8Array([Frame.Zip, 1, 2, 3, 4]), FROM_HOST)).toBeNull();
  expect(await unpack(new Uint8Array(0), FROM_HOST)).toBeNull();
});

// ---- the switchboard

function phone() {
  const said: LobbySay[] = [];
  const frames: Uint8Array[] = [];
  const end = { said, frames, backlog: 0, closed: false, say: (m: LobbySay) => void said.push(m), carry: (f: Uint8Array) => void frames.push(f), close: () => void (end.closed = true) };
  return end satisfies End & object;
}
function exchange(relay = true) {
  let n = 0;
  const board = new Switchboard({ most: 2, relay, ice: () => [{ urls: 'stun:x' }], code: () => ['BCDFG', 'HJKLM', 'NPQRS'][n++]! });
  const host = phone();
  board.open(host, { t: 'host', v: PROTOCOL, mods: 'm', want: '', direct: true }, () => true);
  const call = (mods = 'm') => {
    const g = phone();
    board.call(g, { t: 'call', v: PROTOCOL, mods, room: 'BCDFG' });
    return g;
  };
  return { board, host, call };
}

test('the switchboard puts a guest through, and carries notes and frames both ways', () => {
  const { board, host, call } = exchange();
  const [a, b] = [call(), call()];
  expect(host.said).toMatchObject([{ t: 'line', room: 'BCDFG' }, { t: 'ring', from: 1 }, { t: 'ring', from: 2 }]);
  board.hear(b, { t: 'note', to: 1, note: { k: 'offer', sdp: 's' } }, 0);
  expect(host.said.at(-1)).toEqual({ t: 'note', from: 2, note: { k: 'offer', sdp: 's' } });
  board.hear(host, { t: 'note', to: 2, note: { k: 'answer', sdp: 't' } }, 0);
  expect([a.said.length, b.said.at(-1)]).toEqual([1, { t: 'note', from: 0, note: { k: 'answer', sdp: 't' } }]);
  board.carry(a, new Uint8Array([0, 7]), 0);
  expect([...host.frames[0]!]).toEqual([0, 0, 0, 1, 0, 7]);
  board.carry(host, new Uint8Array([0, 0, 0, 2, 0, 9]), 0);
  expect([a.frames.length, [...b.frames[0]!]]).toEqual([0, [0, 9]]);
  // Nobody can speak to a guest but their host, and only the host can hang up on somebody else.
  board.hear(a, { t: 'hang', to: 2 }, 0);
  expect(b.closed).toBe(false);
  board.hear(host, { t: 'hang', to: 2 }, 0);
  expect(b.closed).toBe(true);
  board.drop(host);
  expect(a.said.at(-1)).toEqual({ t: 'gone', from: 0 });
  expect(board.size).toBe(0);
});

test('a shared room code lets friends join but only the original host can reclaim it', () => {
  const { board, host, call } = exchange();
  const line = host.said[0]!;
  if (line.t !== 'line' || !line.resume) throw new Error('Missing host token');
  const guest = call();
  expect(guest.said[0]).not.toHaveProperty('resume');
  board.drop(host);
  const reconnect = (resume?: string) => {
    const next = phone();
    const ask = parseAsk(JSON.stringify({ t: 'host', v: PROTOCOL, mods: 'm', want: line.room, resume, direct: true }));
    if (ask?.t !== 'host') throw new Error('Invalid request');
    board.open(next, ask, code => !board.has(code));
    return next;
  };
  const other = reconnect();
  expect(other.said[0]).toMatchObject({ room: 'HJKLM' });
  board.drop(other);
  const owner = reconnect(line.resume);
  expect(owner.said[0]).toMatchObject({ room: line.room });
  expect(owner.said[0]).not.toMatchObject({ resume: line.resume });
  board.drop(owner);
  expect(reconnect(line.resume).said[0]).toMatchObject({ room: 'NPQRS' });
});

test('the switchboard drops snapshots for the slow, hangs up on floods, and refuses strangers', () => {
  const { board, host, call } = exchange();
  const g = call();
  g.backlog = 300_000;
  board.carry(host, new Uint8Array([0, 0, 0, 1, Frame.Loose, 1]), 0);
  expect(g.frames).toHaveLength(0);
  board.carry(host, new Uint8Array([0, 0, 0, 1, 0, 1]), 0);
  expect(g.frames).toHaveLength(1);
  for (let i = 0; i < 40; i++) board.carry(g, new Uint8Array(15_000), 0);
  expect(g.closed).toBe(true);
  const odd = call('other packs');
  expect([odd.closed, odd.said[0]]).toEqual([true, expect.objectContaining({ t: 'error' })]);
  const nobody = phone();
  board.carry(nobody, new Uint8Array(4), 0);
  expect(nobody.closed).toBe(true);
  expect(Array.from({ length: 9 }, () => call()).at(-1)!.said[0]).toMatchObject({ t: 'error' });
});

test('the relay counts small frames as well as bytes from either end', () => {
  const { board, host, call } = exchange();
  const guest = call();
  for (let i = 0; i < 240; i++) board.carry(guest, new Uint8Array([0, 1]), 0);
  expect(guest.closed).toBe(false);
  expect(host.frames).toHaveLength(240);
  for (let i = 0; i < 1000; i++) board.carry(guest, new Uint8Array([0, 1]), 0);
  expect(guest.closed).toBe(true);
  expect(host.closed).toBe(false);
  for (let i = 0; i < 1000; i++) board.carry(host, new Uint8Array([0, 0, 0, 1, 0, 1]), 0);
  expect(host.closed).toBe(true);
});

test('WebSocket origins must be web origins trusted by this server', () => {
  const host = 'silk.example';
  const direct = new Guard();
  const secure = new Guard({ proxied: true, origins: ['https://friends.example'] });
  const page = (origin?: string) => ({ headers: { host, origin } });
  expect(direct.welcomes(page('http://silk.example'))).toBe(true);
  expect(direct.welcomes(page())).toBe(true);
  expect(secure.welcomes(page('https://silk.example'))).toBe(true);
  expect(secure.welcomes(page('https://friends.example'))).toBe(true);
  for (const origin of ['', 'null', 'http://silk.example', 'https://silk.example:8080', 'ftp://silk.example',
    'https://name@silk.example', 'https://silk.example/path', 'https://silk.example.other']) {
    expect(secure.welcomes(page(origin)), origin).toBe(false);
  }
});

test('forwarded addresses only count from a configured proxy, and equivalent addresses share limits', () => {
  const direct = new Guard();
  const proxy = new Guard({ proxied: true });
  const req = (ip: string) => ({ headers: { 'x-forwarded-for': ip }, socket: { remoteAddress: '127.0.0.1' } });
  expect(direct.addressOf(req('192.0.2.1'))).toBe('127.0.0.1');
  expect(proxy.addressOf(req('invalid'))).toBe('127.0.0.1');
  expect(proxy.addressOf(req('192.0.2.2, 192.0.2.1'))).toBe('192.0.2.1');
  expect(proxy.addressOf(req('::ffff:c000:201'))).toBe('192.0.2.1');
  expect(proxy.addressOf(req('2001:0DB8:0000::9'))).toBe(proxy.addressOf(req('2001:db8::7')));
});

test('a household is counted once, and guessing codes gets nobody in', () => {
  const g = new Guard();
  const from = (remoteAddress: string) => g.addressOf({ headers: {}, socket: { remoteAddress } });
  expect(from('2600:3c00::1:2:3:4')).toBe(from('2600:3c00::5:2:3:4'));
  expect(from('2600:3c00:0:1::4')).not.toBe(from('2600:3c00::4'));
  expect([from('::ffff:10.0.0.1'), from('10.0.0.1'), from('::1')]).toEqual(['10.0.0.1', '10.0.0.1', '0:0:0:0']);
  for (let i = 0; i < 12; i++) {
    expect(g.guessing('a', 0)).toBe(false);
    g.missed('a', 0);
  }
  expect([g.guessing('a', 0), g.guessing('b', 0), g.guessing('a', 10_000)]).toEqual([true, false, false]);
});

test('bags are gone through at the door, whoever sits down and whenever', () => {
  const v = visit({ tidy: (p) => ({ ...p, name: 'Tidy' }) });
  v.hello();
  v.caller.hear(JSON.stringify({ t: 'add', profile: hero }), 0);
  expect(v.room.world.players.map((p) => p.name)).toEqual(['Tidy', 'Tidy']);
});

test('hostile notes are defused', () => {
  for (const raw of ['{', 'null', '7', '{"t":"note","to":-1,"note":{"k":"offer","sdp":"x"}}', '{"t":"note","to":1,"note":{"k":"offer"}}', JSON.stringify({ t: 'note', to: 1, note: { k: 'offer', sdp: 'x'.repeat(9000) } }), '{"t":"hang","to":"1"}']) expect(parseAsk(raw)).toBeNull();
  expect(parseAsk('{"t":"call","v":1,"mods":7,"room":"bc-dfgh<"}')).toEqual({ t: 'call', v: 1, mods: '', room: 'BCDFG' });
});

test('TURN passwords are made up on the spot and wear out', () => {
  const env = { SILK_STUN: 'off', SILK_TURN: 'turn:a:3478, turns:a:5349', SILK_TURN_SECRET: 'shh' };
  const [one, two] = iceFrom(env, () => 1_000_000)();
  expect(one!.username).toMatch(/^44200:/);
  expect([one!.urls, two!.urls, one!.credential!.length]).toEqual(['turn:a:3478', 'turns:a:5349', 28]);
  expect(JSON.stringify([one, two])).not.toContain('shh');
  expect(iceFrom({ SILK_STUN: 'off', SILK_TURN: 'turn:a' })()).toEqual([]);
});
