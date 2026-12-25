import { expect, test } from 'vitest';
import { cleanProfile } from '../src/net/protocol.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { Btn, type BossKind } from '../src/sim/types.ts';
import { addPlayer, campaignOf, createWorld, newCampaign, zoneOf } from '../src/sim/world.ts';
import { LINES, SCENES, cardTicks, cuesBetween, sceneAt, sceneTicks, talkFor } from '../src/sim/story.ts';
import { freed } from '../src/sim/allies.ts';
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
    // Whoever they were keeping is still sewn up until somebody sees to it.
    for (const c of zoneOf(w).captives.filter((o) => o.guard === kind)) {
      expect(w.flags).not.toContain(`ally:${c.id}`);
      put(c.x + 40, c.y + 40);
      run(w, 2);
      tap(Btn.Interact);
      expect(w.flags).toContain(`ally:${c.id}`);
    }
  };

  expect(campaignOf(w).flags, 'leaving early means seeing it again').not.toContain('seen:intro');
  watch();
  expect(w.zone, 'straight into a level').toBe('drawer');
  expect(go('quilt'), 'no way out yet').toBe(false);
  beat('biglint');
  expect(go('quilt')).toBe(true);
  expect(go('box')).toBe(true);
  expect(talkFor('specs', w.flags, 0)[0]).toBe('specs1');
  expect(go('machine'), 'the machine starts shut').toBe(false);
  expect(go('quilt')).toBe(true);
  expect(talkFor('specs', [...w.flags, 'boss:baron'], 0)[0]).toBe('specs3');
  for (const shut of ['laundry', 'pantry', 'attic', 'outside']) expect(go(shut), `${shut} starts shut`).toBe(false);
  expect(go('drawer')).toBe(true);
  beat('baron');
  go('quilt');
  for (const [zone, mini, boss] of [['laundry', 'snapper', 'mangle'], ['pantry', 'marshal', 'kettle']] as const) {
    expect(go('attic'), 'the attic wants both colours').toBe(false);
    expect(go(zone)).toBe(true);
    beat(mini);
    beat(boss);
    go('quilt');
  }
  go('box');
  expect(go('machine'), 'the Machine wants all four').toBe(false);
  go('quilt');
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
  go('quilt');
  expect(w.flags).toContain('ally:colette');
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
  // Friends stay friends.
  expect(freed(campaignOf(w).flags)).toHaveLength(8);
});

test('finding the silver thread first gives the other ending', () => {
  const { w, seen } = play(true);
  expect(seen).toEqual(['intro', 'red', 'blue', 'gold', 'green', 'silver', 'door', 'truth']);
  expect(w.flags).toContain('truth');
});

test('every zone has a way in and every boss a zone', () => {
  const reached = new Set(['box']);
  for (let i = 0; i < 5; i++) for (const id of [...reached]) ZONES[id]!.exits.forEach((e) => !['trunk', 'outside'].includes(e.to) && reached.add(e.to));
  expect([...reached].sort()).toEqual(Object.keys(ZONES).sort());
});

test('every shot is made of real lines, and every sound cue lands inside it', () => {
  const said = new Set<string>();
  for (const [id, s] of Object.entries(SCENES)) {
    for (const c of s.cards) {
      c.lines.forEach((l) => (expect(LINES[l], l).toBeDefined(), said.add(l)));
      for (const [name, at] of c.cues ?? []) {
        if (typeof at === 'string') expect(c.lines, `${id}: ${name}`).toContain(at);
        else expect(Math.abs(at), `${id}: ${name}`).toBeLessThan(cardTicks(c));
      }
    }
    // Played a tick at a time, each cue is heard exactly once.
    const heard: string[] = [];
    for (let t = 0; t <= sceneTicks(id); t++) heard.push(...cuesBetween(id, t - 1, t));
    expect(heard.sort()).toEqual(s.cards.flatMap((c) => (c.cues ?? []).map(([name]) => name)).sort());
    // And each line is spoken in full.
    let line = '';
    const spoken: string[] = [];
    for (let t = 0; t < sceneTicks(id); t++) {
      const now = sceneAt(id, t).line;
      if (now && now !== line) spoken.push(now);
      line = now;
    }
    expect(spoken).toEqual(s.cards.flatMap((c) => c.lines));
  }
  expect(said).toContain('intro1');
});

test('nobody is given more directions than sentences', () => {
  for (const [id, l] of Object.entries(LINES)) {
    const sentences = l.text.split(/(?<=[.!?…”])\s+/).length;
    expect((l.how ?? '').split(',').length, id).toBeLessThanOrEqual(sentences);
  }
});
