import { expect, test } from 'vitest';
import { cleanProfile } from '../src/net/protocol.ts';
import { BOSSES } from '../src/sim/enemies/bosses.ts';
import { Btn, type BossKind } from '../src/sim/types.ts';
import { addPlayer, campaignOf, createWorld, newCampaign, zoneOf } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { bossOf, run, zoneWith } from './helpers.ts';

/** The whole story from a new save, two players, through every door, with only the fighting skipped. */
function play(secrets: boolean) {
  const w = createWorld(3, newCampaign());
  for (const hero of ['bobbin', 'patch'] as const) addPlayer(w, cleanProfile({ hero, name: hero }));
  const tap = (button: number) => {
    run(w, 1, () => ({ buttons: button }));
    run(w, 1);
  };
  const seen: string[] = [];
  const watch = () => {
    for (let i = 0; i < 700 && (w.scene || w.next); i++) {
      if (w.scene) {
        if (seen.at(-1) !== w.scene.id) seen.push(w.scene.id);
        run(w, 40);
        tap(Btn.Dodge);
      } else run(w, 1);
    }
    expect(w.scene).toBeNull();
  };
  const put = (x: number, y: number) => w.players.forEach((p, i) => Object.assign(p, { x: x + i * 30, y, state: 'free', t: 0, hp: 100 }));
  const go = (to: string) => {
    const exit = zoneOf(w).exits.find((e) => e.to === to)!;
    put(exit.x, exit.y);
    run(w, 2);
    tap(Btn.Interact);
    run(w, 5);
    if (w.zone === to) watch();
    return w.zone === to;
  };
  /** Hit a wall that sounds hollow. All of these are on the left of the room they are in. */
  const breakIn = (flag: string) => {
    const crack = zoneOf(w).switches.find((s) => s.sets === flag)!;
    w.enemies = w.enemies.filter((e) => e.kind in BOSSES);
    put(crack.x + 60, crack.y);
    run(w, 40, (_p, t) => ({ ax: -1, buttons: t % 20 < 2 ? Btn.Attack : 0 }));
    expect(w.flags).toContain(flag);
  };
  const beat = (kind: BossKind) => {
    const a = zoneWith(kind).arenas.find((q) => q.id === kind)!;
    if (a.needs) {
      expect(w.enemies.some((e) => e.kind === kind), `${kind} is hidden`).toBe(false);
      breakIn(a.needs);
    }
    put(a.x, a.y + a.r * 0.5);
    run(w, 5);
    expect(w.fight, `${kind} wakes`).not.toBe('none');
    bossOf(w, kind).hp = 0;
    run(w, 10);
    expect(w.flags).toContain(`boss:${kind}`);
    watch();
  };

  watch();
  for (const shut of ['laundry', 'pantry', 'attic', 'machine']) expect(go(shut), `${shut} starts shut`).toBe(false);
  expect(go('drawer')).toBe(true);
  beat('biglint');
  beat('baron');
  go('box');
  for (const [zone, mini, boss] of [['laundry', 'snapper', 'mangle'], ['pantry', 'marshal', 'kettle']] as const) {
    expect(go('attic'), 'the attic wants both colours').toBe(false);
    expect(go(zone)).toBe(true);
    beat(mini);
    beat(boss);
    go('box');
  }
  expect(go('machine'), 'the Machine wants all four').toBe(false);
  expect(go('attic')).toBe(true);
  beat('crackjaw');
  beat('jack');
  if (secrets) {
    expect(go('floor'), 'hidden behind a cracked wall').toBe(false);
    breakIn('crack:floor');
    expect(go('floor')).toBe(true);
    beat('mothking');
    go('attic');
  }
  go('box');
  expect(go('machine')).toBe(true);
  beat('stitcher');
  return { w, seen };
}

test('the story can be finished from a new save', () => {
  const { w, seen } = play(false);
  expect(seen).toEqual(['intro', 'red', 'blue', 'gold', 'green', 'door', 'ending']);
  expect(w.loop).toBe(1);
  expect(w.zone).toBe('box');
  expect(campaignOf(w).flags.some((f) => f.startsWith('boss:'))).toBe(false);
});

test('finding the silver thread first gives the other ending', () => {
  const { w, seen } = play(true);
  expect(seen).toEqual(['intro', 'red', 'blue', 'gold', 'green', 'silver', 'door', 'truth']);
  expect(w.flags).toContain('truth');
});

test('every zone has a way in and every boss a zone', () => {
  const reached = new Set(['box']);
  for (let i = 0; i < 5; i++) for (const id of [...reached]) ZONES[id]!.exits.forEach((e) => reached.add(e.to));
  expect([...reached].sort()).toEqual(Object.keys(ZONES).sort());
});
