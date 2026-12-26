import { describe, expect, test } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { stepPlayer } from '../src/sim/player.ts';
import { BODY, ledgeAt, under } from '../src/sim/stage.ts';
import { Btn, type Player, type World } from '../src/sim/types.ts';
import { envOf } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { duel, input, party, run } from './helpers.ts';

const z = ZONES.theatre!;
const boards = z.stage!;
const on = (lamp = 'theatre', flags: string[] = []) => {
  const { w, ps } = party(['bobbin', 'zip'], lamp, { flags });
  run(w, 5);
  return { w, me: ps[0]! };
};
const settle = (w: World) => run(w, 60);
const up = (p: Player) => -(p.y + BODY);

describe('weight', () => {
  test('you arrive on your feet and stay on them', () => {
    const { w, me } = on();
    settle(w);
    expect(up(me)).toBeCloseTo(0);
    expect(me.air).toBe(0);
  });

  test('hold the button to go higher', () => {
    const peak = (hold: number) => {
      const { w, me } = on();
      let best = 0;
      run(w, 70, (p, t) => (p === me ? { buttons: t < hold ? Btn.Jump : 0 } : {}));
      const again = on();
      for (let t = 0; t < 70; t++) {
        run(again.w, 1, (p) => (p === again.me ? { buttons: t < hold ? Btn.Jump : 0 } : {}));
        best = Math.max(best, up(again.me));
      }
      expect(up(me)).toBeCloseTo(0);
      return best;
    };
    const [tap, full] = [peak(3), peak(40)];
    expect(full).toBeGreaterThan(165);
    expect(full).toBeLessThan(230);
    expect(tap).toBeLessThan(full * 0.6);
  });

  test('up through a ledge, stand on it, and down again with Down and Jump', () => {
    const { w, me } = on();
    const l = boards.ledges[1]!;
    me.x = (l.x0 + l.x1) / 2;
    run(w, 70, (p, t) => (p === me ? { buttons: t < 30 ? Btn.Jump : 0 } : {}));
    expect(up(me)).toBeCloseTo(-l.y);
    run(w, 50, (p, t) => (p === me ? { my: 1, buttons: t === 1 ? Btn.Jump : 0 } : {}));
    expect(up(me)).toBeCloseTo(0);
    // The boards themselves are only boards.
    run(w, 50, (p, t) => (p === me ? { my: 1, buttons: t === 1 ? Btn.Jump : 0 } : {}));
    expect(up(me)).toBeCloseTo(0);
  });

  test('falling off costs a little and puts you back', () => {
    const { w, me } = on();
    me.x = 1240;
    const { hp } = me;
    run(w, 150, (p, t) => (p === me && t < 40 ? { mx: 1 } : {}));
    expect(me.hp).toBe(hp - PLAYER.fall.damage);
    expect(up(me)).toBeCloseTo(0);
    expect(me.x).toBeLessThan(1300);
  });

  test('a dash hangs in the air, and goes the way you face', () => {
    const { w, me } = on();
    run(w, 14, (p, t) => (p === me ? { mx: t < 2 ? -1 : 0, buttons: Btn.Jump } : {}));
    const [x, y] = [me.x, me.y];
    run(w, 12, (p) => (p === me ? { buttons: Btn.Dodge } : {}));
    expect(me.state).toBe('dodge');
    expect(me.x).toBeLessThan(x - 80);
    expect(Math.abs(me.y - y)).toBeLessThan(25);
  });

  test('a riding ledge takes you with it', () => {
    const { w, me } = on('interval', ['boss:panto']);
    w.enemies = [];
    const l = boards.ledges.find((q) => q.look === 'boat')!;
    const at = ledgeAt(l, w.tick);
    Object.assign(me, { x: (at.x0 + at.x1) / 2, y: at.y - BODY, sy: 0, air: 0 });
    for (let t = 0; t < 300; t++) {
      run(w, 1);
      expect(Math.abs(ledgeAt(l, w.tick).y - me.y - BODY)).toBeLessThan(1);
    }
  });
});

test('the page and the server agree about every jump', () => {
  const { w, me } = on('interval', ['boss:panto']);
  w.enemies = [];
  const dice = { n: 1 };
  const roll = () => (dice.n = (dice.n * 48271) % 2147483647) / 2147483647;
  const ghost = structuredClone(me);
  for (let t = 0; t < 1500; t++) {
    const i = input({ seq: me.lastSeq + 1, mx: roll() < 0.8 ? 1 : -1, my: roll() < 0.2 ? 1 : 0, buttons: (roll() < 0.4 ? Btn.Jump : 0) | (roll() < 0.05 ? Btn.Dodge : 0) | (roll() < 0.1 ? Btn.Attack : 0) });
    stepPlayer(ghost, i, { ...envOf(w), tick: w.tick + 1 });
    run(w, 1, (p) => (p === me ? i : {}));
    expect([ghost.x, ghost.y, ghost.state, ghost.air]).toEqual([me.x, me.y, me.state, me.air]);
  }
});

test('every ledge, chest and lamp can be got to', () => {
  // As far as a full jump goes: up this much, and across this much with a dash in it.
  const [HIGH, FAR] = [172, 330];
  const got = new Set([0]);
  for (let round = 0; round < boards.ledges.length; round++) {
    for (const i of [...got]) boards.ledges.forEach((l, k) => {
      const from = boards.ledges[i]!;
      // The best moment, for things that come and go.
      const rise = from.y - (from.sway?.y ?? 0) - (l.y + (l.sway?.y ?? 0));
      const across = Math.max(l.x0 - from.x1, from.x0 - l.x1, 0);
      if (rise < HIGH && across < FAR) got.add(k);
    });
  }
  expect(boards.ledges.filter((_, i) => !got.has(i))).toEqual([]);
  for (const o of [...z.lamps, ...z.chests, ...z.exits]) expect(under(boards, o.x, o.y, 0)?.y, JSON.stringify(o)).toBeCloseTo(o.y);
});

describe('on with the show', () => {
  test('each act opens when the last one is over', () => {
    const shut = on();
    shut.me.x = 4900;
    run(shut.w, 60, () => ({ mx: 1 }));
    expect(shut.me.x).toBeLessThan(5000);
    expect(shut.w.enemies.map((e) => e.kind)).toEqual(['panto']);
    const open = on('theatre', ['boss:panto']);
    expect(open.w.enemies.map((e) => e.kind)).toEqual(['undertow']);
  });

  test('nobody leaves in the middle, and bosses keep to the stage', () => {
    for (const kind of ['panto', 'undertow', 'rumble'] as const) {
      const { w, ps: [me], e } = duel(kind, ['bobbin'], { level: 25 });
      const a = z.arenas.find((q) => q.id === kind)!;
      me!.mods.hp = me!.hp = 1e6;
      for (let t = 0; t < 1500; t++) {
        run(w, 1, () => ({ mx: t % 400 < 200 ? -1 : 1 }));
        expect(Math.abs(me!.x - a.x)).toBeLessThanOrEqual(a.r);
        expect(Math.abs(e.x - a.x)).toBeLessThanOrEqual(a.r);
        expect(e.y).toBeLessThanOrEqual(a.y);
      }
      expect(w.fight).toBe('active');
    }
  });

  test('a light swing reaches whoever is up in the flies', () => {
    const { w, ps: [me], e } = duel('rumble', ['thimble'], { level: 5 });
    run(w, 130);
    Object.assign(e, { x: me!.x, y: me!.y - 380, state: 'recover', t: -900, move: 'dive' });
    const { hp } = e;
    run(w, 40, (_p, t) => ({ ax: 0, ay: -1, buttons: t % 2 ? Btn.Attack : 0 }));
    expect(e.hp).toBeLessThan(hp);
  });
});
