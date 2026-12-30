import { describe, expect, test } from 'vitest';
import { SKINS } from '../src/client/art/looks/materials.ts';
import { SCENES } from '../src/client/art/scenery.ts';
import { STUFFS } from '../src/sim/packs.ts';
import { stepPlayer } from '../src/sim/player.ts';
import { TRAP_WARN, blinkLeft, rideAt } from '../src/sim/terrain.ts';
import { Btn, type Player, type World } from '../src/sim/types.ts';
import { LAMP_RANGE, envOf } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { input, party, run } from './helpers.ts';

const enter = (id: string, flags: string[] = []): { w: World; me: Player } => {
  const { w, ps } = party(['bobbin'], ZONES[id]!.lamps[0]!.id, { flags });
  w.enemies = [];
  return { w, me: ps[0]! };
};
const stand = (p: Player, x: number, y: number, o: Partial<Player> = {}) => Object.assign(p, { x, y, state: 'free', t: 0, hp: 100, stamina: 100, sx: 0, sy: 0, kx: 0, ky: 0, moving: false, iframes: 0, ...o });
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('four players arrive clear of one another and within reach of the upgrade menu at every lamp', () => {
  for (const z of Object.values(ZONES)) for (const l of z.lamps) {
    const { ps } = party(['bobbin', 'thimble', 'zip', 'patch'], l.id);
    for (const [i, p] of ps.entries()) {
      expect(gap(l, p), l.id).toBeLessThan(LAMP_RANGE + 60);
      for (const other of ps.slice(0, i)) expect(gap(p, other), l.id).toBeGreaterThan(60);
    }
  }
});

const boats = Object.values(ZONES).flatMap((z) => (z.rides ?? []).filter((r) => !r.hits && !r.loop).map((r, i) => ({ z, r, id: `${z.id} ${i}` })));
test('opposing rafts pass clear of one another and neither bank waits more than one crossing', () => {
  const rides = ZONES.laundry!.rides!;
  for (let i = 0; i < rides.length; i += 2) {
    const a = rides[i]!, b = rides[i + 1]!;
    let longest = 0, wait = 0, nearest = Infinity;
    const dock = rideAt(a, 0);
    for (let t = 0; t < 900; t++) {
      const left = rideAt(a, t), right = rideAt(b, t);
      nearest = Math.min(nearest, gap(left, right));
      wait = Math.min(gap(left, dock), gap(right, dock)) < 65 ? 0 : wait + 1;
      longest = Math.max(longest, wait);
    }
    expect(nearest).toBeGreaterThan(a.r + b.r);
    expect(longest).toBeLessThan(60 * 3.5);
  }
});

test.each(boats)('boat $id takes a passenger from one end to the other, hands off', ({ z, r }) => {
  const { w, me } = enter(z.id);
  const last = r.stops.at(-1)!;
  while (gap(rideAt(r, w.tick), { x: r.stops[0]![0], y: r.stops[0]![1] }) > 1) w.tick++;
  stand(me, ...r.stops[0]!);
  let nearest = Infinity;
  for (let t = 0; t < 60 * 60 && nearest > 30; t++) {
    run(w, 1);
    nearest = Math.min(nearest, gap(me, { x: last[0], y: last[1] }));
    expect(gap(me, rideAt(r, w.tick))).toBeLessThan(r.r);
  }
  expect(nearest).toBeLessThan(31);
  expect(me.hp).toBe(100);
});

describe('the train', () => {
  const engine = ZONES.attic!.rides!.find((r) => r.hits)!;
  test('hurts whoever is in front of it, and regulars far more', () => {
    const { w, ps: [me] } = party(['bobbin'], ZONES.attic!.lamps[0]!.id);
    const bug = w.enemies.find((e) => e.kind === 'soldier')!;
    w.enemies = [bug];
    run(w, 1);
    const at = rideAt(engine, w.tick + 20);
    stand(me!, at.x, at.y);
    Object.assign(bug, { x: at.x, y: at.y });
    const was = bug.hp;
    run(w, 24);
    expect(me!.hp).toBeLessThan(100);
    expect(me!.hp).toBeGreaterThan(20);
    expect(was - bug.hp).toBeGreaterThan(30);
  });
  test('its trucks can be ridden', () => {
    const truck = ZONES.attic!.rides!.find((r) => !r.hits)!;
    const { w, me } = enter('attic');
    const from = rideAt(truck, w.tick);
    stand(me, from.x, from.y);
    run(w, 240);
    expect(gap(me, from)).toBeGreaterThan(300);
    expect(gap(me, rideAt(truck, w.tick))).toBeLessThan(truck.r);
    expect(me.hp).toBe(100);
  });
});

describe('what is underfoot', () => {
  const speed = (kind: string) => {
    const z = Object.values(ZONES).find((q) => q.spills?.some((s) => s.kind === kind && s.at.kind === 'circle' && s.at.r > 200))!;
    const at = z.spills!.find((s) => s.kind === kind && s.at.kind === 'circle' && s.at.r > 200)!.at as { x: number; y: number };
    const { w, me } = enter(z.id);
    const props = z.props.splice(0);
    stand(me, at.x, at.y);
    run(w, 20, () => ({ mx: 1 }));
    const early = me.x - at.x;
    const before = me.x;
    run(w, 20);
    z.props.push(...props);
    return { early, slid: me.x - before };
  };
  test('ice is slow to answer and does not stop when you do', () => {
    expect(speed('ice').slid).toBeGreaterThan(30);
    expect(speed('suds').slid).toBeGreaterThan(20);
    expect(speed('ice').early).toBeLessThan(speed('jam').early * 1.4);
  });
  test('honey and jam hold you back, and let go at once', () => {
    for (const kind of ['honey', 'jam']) {
      expect(speed(kind).early).toBeLessThan(65);
      expect(speed(kind).slid).toBeLessThan(3);
    }
  });
});

test('a floor that goes away drops you, hurts a little, and puts you back where you were safe', () => {
  const b = ZONES.musicbox!.blinks![0]!;
  const { w, me } = enter('musicbox');
  const at = b.at as { x: number; y: number };
  // Off a real floor, onto the petal, and there we stay.
  stand(me, 0, -3650);
  run(w, 2);
  while (blinkLeft(b, w.tick) < 30 || blinkLeft(b, w.tick) > 32) run(w, 1);
  const safe = { x: me.safeX, y: me.safeY };
  stand(me, at.x, at.y, { hp: 4 });
  const seen = new Set<string>();
  for (let t = 0; t < 90; t++) {
    run(w, 1);
    seen.add(me.state);
  }
  expect(seen).toContain('fall');
  expect(me.state).toBe('free');
  expect(me.hp).toBe(1);
  expect(gap(me, safe)).toBeLessThan(120);
});

test('a ribbon goes both ways, and nowhere if you only stand there', () => {
  for (const z of Object.values(ZONES)) {
    for (const l of z.zips ?? []) {
      for (const [ax, ay, bx, by] of [[l.x, l.y, l.tx, l.ty], [l.tx, l.ty, l.x, l.y]] as const) {
        const { w, me } = enter(z.id);
        stand(me, ax, ay);
        run(w, 30);
        expect(me.state).not.toBe('zip');
        const d = Math.hypot(bx - ax, by - ay);
        run(w, 60 * 4, (p) => (p.state === 'free' && gap(p, { x: ax, y: ay }) < 60 ? { mx: (bx - ax) / d, my: (by - ay) / d } : {}));
        expect(gap(me, { x: bx, y: by })).toBeLessThan(200);
        expect(me.state).toBe('free');
        expect(me.hp).toBe(100);
      }
    }
  }
});

test.each(Object.values(ZONES).flatMap((z) => (z.traps ?? []).slice(0, 2).map((t) => ({ z, t, id: `${z.id} ${t.kind}` }))))('trap $id gives fair warning, then goes off', ({ z, t }) => {
  const { w, me } = enter(z.id);
  stand(me, t.x, t.y);
  let warned = 0;
  let last = 100;
  for (let k = 0; k < t.every + TRAP_WARN + 140 && last === 100; k++) {
    stand(me, t.x, t.y, { hp: me.hp });
    run(w, 1);
    if (w.hazards.some((h) => h.trap === t.kind && h.delay > 0 && h.x === t.x && h.y === t.y)) warned++;
    last = me.hp;
  }
  expect(warned).toBeGreaterThan(40);
  expect(last).toBeLessThan(100);
  expect(last).toBeGreaterThan(20);
});

test('a candle is lit by hitting it, and its light is somewhere to walk', () => {
  const z = ZONES.floor!;
  for (const s of z.switches.filter((q) => q.kind === 'wick')) {
    const { w, me } = enter('floor');
    const before = w.open;
    stand(me, s.x, s.y + 80);
    run(w, 40, (_p, t) => ({ ay: -1, buttons: t ? 0 : Btn.Attack }));
    expect(w.flags).toContain(s.sets);
    if (z.floor.some((f) => f.needs === s.sets)) expect(w.open).not.toBe(before);
  }
});

test('the client works out every moving floor exactly as the server does', () => {
  const spots: [string, number, number, number, number][] = [
    ['laundry', ...ZONES.laundry!.rides![0]!.stops[0]!, 0, 0], ['attic', ...ZONES.attic!.rides!.find((r) => !r.hits)!.stops[0]!, 0, 0], ['musicbox', 0, -3650, 0, 1], ['sill', -2300, 1300, 1, 0.4],
    ['machine', 0, 4150, 0, -1], ['drawer', 300, -1700, 0, -1],
  ];
  for (const [id, x, y, mx, my] of spots) {
    const { w, me } = enter(id);
    stand(me, x, y);
    run(w, 1);
    const mine = structuredClone(me);
    for (let k = 0; k < 400; k++) {
      const i = input({ seq: me.lastSeq + 1, mx: k % 90 < 60 ? mx : -mx, my: k % 90 < 60 ? my : -my, buttons: k % 70 === 0 ? Btn.Dodge : 0 });
      const env = { ...envOf(w), tick: w.tick + 1 };
      run(w, 1, () => i);
      // The server alone decides what hurts.
      if (me.hp !== mine.hp) Object.assign(mine, structuredClone(me));
      else stepPlayer(mine, i, env);
      expect([k, mine.x, mine.y, mine.state]).toEqual([k, me.x, me.y, me.state]);
    }
  }
});

test('every floor and every bit of scenery has a drawing', () => {
  expect(STUFFS.filter((s) => !SKINS[s])).toEqual([]);
  expect(Object.keys(SKINS).filter((s) => !STUFFS.includes(s))).toEqual([]);
  for (const z of Object.values(ZONES)) for (const f of z.floor) if (f.skin) expect(Object.keys(SKINS)).toContain(f.skin);
  expect(Object.keys(SCENES).length).toBeGreaterThan(35);
});
