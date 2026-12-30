import { expect, test } from 'vitest';
import { Btn, type BossKind, type Enemy, type World } from '../src/sim/types.ts';
import { MAX_PAST } from '../src/sim/threats.ts';
import { HALF_A_SECOND, bossOf, farDuel, type Far, type Line } from './far.ts';
import { MET_AT, bot } from './helpers.ts';

// Half a second is what most people playing together will have. All of this is at that, over a line that wobbles and drops things.

/** The boss holds still, awake, right beside the guest, once the guest has seen it do so. */
function beside(f: Far, kind: BossKind, gap = 90): Enemy {
  const e = bossOf(f.room.world, kind);
  const hold = () => {
    Object.assign(e, { state: 'stalk', move: '', t: 0, pause: 1e6, target: 0, hp: e.maxHp, poise: e.maxPoise, x: f.truth.x, y: f.truth.y - gap, z: 0 });
  };
  for (let i = 0; i < 120; i++) {
    hold();
    f.tick(() => ({}));
  }
  return e;
}
const happened = (f: Far, what: string, since: number) => f.events.filter((o) => o.e.e === what && o.at > since);

test('a blow is heard, felt and counted at once, and not again when the room agrees', () => {
  const f = farDuel('baron', 'bobbin', HALF_A_SECOND, { level: 3 });
  const e = beside(f, 'baron');
  const from = f.now;
  const full = e.hp;
  let shown = 0;
  for (let i = 0; i < 150; i++) {
    e.pause = 1e6;
    f.tick(() => ({ ay: -1, buttons: i < 4 ? Btn.Attack : 0 }));
    if (!shown && f.view!.enemies[0]!.hp < full) shown = f.now - from;
    // The bar never springs back up while the news is on its way.
    if (shown) expect(f.view!.enemies[0]!.hp).toBeLessThan(full);
  }
  const [swings, hits] = [happened(f, 'swing', from), happened(f, 'hit', from)];
  expect([swings.length, hits.length]).toEqual([1, 1]);
  // Only the wind-up of the swing itself, where a round trip would be over thirty.
  expect(hits[0]!.at - from).toBeLessThan(20);
  expect(shown).toBeLessThan(20);
  expect(e.hp).toBe(f.view!.enemies[0]!.hp);
});

test('a blow lands on a boss where it was seen, though it has long since gone', () => {
  const f = farDuel('baron', 'bobbin', HALF_A_SECOND, { level: 3 });
  const e = beside(f, 'baron');
  // It leaves now. The guest will not know for a third of a second.
  e.y -= 600;
  const full = e.hp;
  for (let i = 0; i < 90; i++) {
    e.pause = 1e6;
    f.tick(() => ({ ay: -1, buttons: i < 3 ? Btn.Attack : 0 }));
  }
  expect(e.hp).toBeLessThan(full);
});

/** The baron swings once. `answer` is what the guest does, given how long ago they saw it begin. */
function swungAt(answer: (since: number) => number, line = HALF_A_SECOND) {
  const f = farDuel('baron', 'bobbin', line, { level: 3 });
  const e = beside(f, 'baron');
  const from = f.now;
  const hp = f.truth.hp;
  Object.assign(e, { state: 'windup', move: 'swipe', t: 0, target: f.pid, dx: 0, dy: 1 });
  e.mem.struck = [];
  let saw = 0;
  let felt = 0;
  for (let i = 0; i < 160; i++) {
    if (e.state !== 'windup' && e.state !== 'active') Object.assign(e, { state: 'recover', t: 0 });
    f.tick((v) => {
      const b = v.enemies[0]!;
      if (!saw && b.state === 'active') saw = f.now;
      return saw ? { mx: 1, buttons: answer(f.now - saw) } : {};
    });
    if (!felt && f.me.hp < hp) felt = f.now;
  }
  return { f, from, hp, saw, felt };
}

test('rolling when you see it coming is soon enough, half a second away', () => {
  const { f, hp, from } = swungAt((since) => (since === 0 ? Btn.Dodge : 0));
  expect([f.truth.hp, f.me.hp]).toEqual([hp, hp]);
  expect([happened(f, 'ouch', from).length, happened(f, 'evade', from).length > 0]).toEqual([0, true]);
});

test('not rolling hurts when it is seen to, and by as much as the room says', () => {
  const { f, hp, saw, felt, from } = swungAt(() => 0);
  expect(f.truth.hp).toBeLessThan(hp);
  expect(f.me.hp).toBe(f.truth.hp);
  expect(happened(f, 'ouch', from)).toHaveLength(1);
  expect(felt - saw).toBeGreaterThanOrEqual(0);
  expect(felt - saw).toBeLessThan(12);
});

test('keeping quiet about what you have seen does not keep you safe', () => {
  const f = farDuel('baron', 'bobbin', { oneWay: 15 }, { level: 3 });
  const e = beside(f, 'baron');
  const hp = f.truth.hp;
  // The page goes on asking to be judged by a moment from long ago.
  const stuck = f.truth.seen;
  Object.defineProperty(f.sight, 'shownTick', { get: () => stuck, set: () => {} });
  Object.assign(e, { state: 'windup', move: 'swipe', t: 0, target: f.pid });
  e.mem.struck = [];
  for (let i = 0; i < 60 + MAX_PAST + 30; i++) f.tick(() => ({}));
  expect(f.truth.hp).toBeLessThan(hp);
  expect(f.truth.seen).toBeGreaterThanOrEqual(f.room.world.tick - MAX_PAST);
});

test('nobody has seen what has not happened yet', () => {
  const f = farDuel('baron', 'bobbin', { oneWay: 0 });
  Object.defineProperty(f.sight, 'shownTick', { get: () => 1e9, set: () => {} });
  for (let i = 0; i < 20; i++) f.tick(() => ({}));
  expect(f.truth.seen).toBeLessThanOrEqual(f.room.world.tick);
});

test('what matters is heard of even when a third of everything is lost', () => {
  const f = farDuel('baron', 'bobbin', { oneWay: 15, jitter: 6, loss: 0.35 });
  const from = f.now;
  for (let i = 0; i < 40; i++) {
    f.room.world.events.push({ e: 'line', id: 'go1' });
    f.tick(() => ({ mx: Math.sin(i / 9) }));
  }
  for (let i = 0; i < 120; i++) f.tick(() => ({}));
  expect(happened(f, 'line', from).filter((o) => o.e.e === 'line' && o.e.id === 'go1')).toHaveLength(40);
  // And they are where the room says they are.
  expect(Math.hypot(f.me.x - f.truth.x, f.me.y - f.truth.y)).toBeLessThan(1);
});

test('a second of nothing at all is caught up with, and not dragged along for ever after', () => {
  const f = farDuel('baron', 'bobbin', { oneWay: 15 });
  const wait = () => f.room.world.tick - f.truth.seen;
  for (let i = 0; i < 60; i++) f.tick(() => ({}));
  const before = wait();
  const post = Reflect.get(f, 'up') as { at: number }[];
  for (let i = 0; i < 60; i++) {
    f.tick(() => ({}));
    for (const m of post) m.at = Math.max(m.at, f.now + 2);
  }
  for (let i = 0; i < 240; i++) f.tick(() => ({}));
  expect(wait()).toBeLessThan(before + 4);
});

test('on a stage, a jump and the needle are there at once, and once only', () => {
  const f = farDuel('rumble', 'bobbin', HALF_A_SECOND, { level: 25 });
  const from = f.now;
  for (let i = 0; i < 40; i++) f.tick(() => ({ buttons: i < 12 ? Btn.Jump : 0 }));
  expect(happened(f, 'hop', from).map((o) => o.at - from <= 3)).toEqual([true]);
  const then = f.now;
  let flew = 0;
  for (let i = 0; i < 90; i++) {
    f.tick(() => ({ ay: -1, buttons: i < 3 ? Btn.Attack : 0 }));
    if (!flew && f.view!.projectiles.some((b) => b.owner === f.pid)) flew = f.now - then;
  }
  expect(flew).toBeGreaterThan(0);
  expect(flew).toBeLessThan(20);
  expect(happened(f, 'shoot', then).length).toBeLessThan(2);
  expect(happened(f, 'land', from)).toHaveLength(1);
});

const TRIED: BossKind[] = ['baron', 'cactus', 'prima', 'flora', 'panto', 'undertow', 'rumble'];
/** The same bot, watching the same screen a guest would. It does this well in the room itself. */
// These are synchronous simulations. Running them in one concurrent batch
// charges the first duel for every other duel blocking the same worker.
test.each(TRIED)('%s is as fair a fight from half a second away', (kind) => {
  const lines: Line[] = [HALF_A_SECOND, { oneWay: 22, jitter: 8, loss: 0.05 }];
  for (const line of lines) {
    let wins = 0;
    let slips = 0;
    let ticks = 0;
    for (let s = 0; s < 4; s++) {
      const [level, sharp] = MET_AT[kind];
      const f = farDuel(kind, 'bobbin', line, { level, sharp });
      f.room.world.rng = s * 7919 + 1;
      const seen = {} as World;
      const brain = bot(seen, 0.95, s + 1);
      for (let t = 0; t < 60 * 150 && f.room.world.fight === 'active' && !f.room.world.wipe; t++, ticks++) {
        f.tick((v, p) => {
          Object.assign(seen, v, { tick: Math.round(v.enemies[0]?.t ?? 0) });
          return brain(p);
        });
        const { ex, ey } = f.sight.runners[0]!;
        if (Math.hypot(ex, ey) > 25) slips++;
      }
      if (f.room.world.flags.includes(`boss:${kind}`)) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(2);
    // Being put right by the room is rare enough not to be noticed.
    expect(slips / ticks).toBeLessThan(0.03);
  }
});
