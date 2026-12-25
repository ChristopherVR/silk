import { describe, expect, test } from 'vitest';
import { LIVELY, FOUND } from '../src/client/art/found.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { Echo, Whack, puzzleFlag, type Puzzle } from '../src/sim/puzzles.ts';
import { scrapbook } from '../src/sim/scrapbook.ts';
import { CURIOS, RIDDLES } from '../src/sim/story.ts';
import { Btn, type Player, type World } from '../src/sim/types.ts';
import { arenaOf } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { bossOf, duel, party, run, startMove } from './helpers.ts';

const puzzles = Object.values(ZONES).flatMap((z) => (z.puzzles ?? []).map((p) => ({ z, p, id: p.id })));
const enter = (id: string, flags: string[] = []) => {
  const z = ZONES[id]!;
  const { w, ps } = party(['bobbin'], z.lamps[0]!.id, { flags });
  // Regulars would only get in the way of the thinking.
  w.enemies = w.enemies.filter((e) => e.kind in BOSSES);
  return { w, me: ps[0]! };
};
const stand = (p: Player, x: number, y: number) => Object.assign(p, { x, y, state: 'free', t: 0, hp: 100, stamina: 100 });
/** Walk up under a part and hit it. */
function hit(w: World, me: Player, o: { x: number; y: number }): void {
  stand(me, o.x, o.y + 95);
  run(w, 1, () => ({ ay: -1, buttons: Btn.Attack }));
  run(w, 45, () => ({ ay: -1 }));
}
/** What someone who has worked it out would do. */
function solve(w: World, me: Player, p: Puzzle): void {
  switch (p.kind) {
    case 'order': return p.parts.forEach((o) => hit(w, me, o));
    case 'turn': return p.parts.forEach((o, i) => { for (let k = p.start![i]!; k % p.faces![i]!.length; k++) hit(w, me, o); });
    case 'step': return p.parts.forEach((o) => { stand(me, o.x, o.y); run(w, 60); });
    case 'flip': {
      // Fewest presses that turn everything on.
      const n = p.parts.length;
      const works = (m: number) => p.start!.every((v, i) => (v + [i - 1, i, i + 1].filter((k) => k >= 0 && k < n && (m >> k) & 1).length) % 2);
      const best = Array.from({ length: 1 << n }, (_, m) => m).filter(works).sort((a, b) => a.toString(2).split('1').length - b.toString(2).split('1').length)[0]!;
      return p.parts.forEach((o, i) => { if ((best >> i) & 1) hit(w, me, o); });
    }
    case 'echo': {
      const at = w.puzzles[ZONES[w.zone]!.puzzles!.indexOf(p)]!;
      hit(w, me, p.parts[0]!);
      for (let len = at[Echo.length]!; len <= p.start!.length; len++) {
        // Hear it out, then play it back.
        for (let t = 0; t < 900 && at[Echo.mode] !== 2; t++) run(w, 1);
        for (const n of p.start!.slice(0, len)) hit(w, me, p.parts[n]!);
      }
      return;
    }
    case 'path': return p.parts.forEach((o) => { stand(me, o.x, o.y); run(w, 3); });
    case 'whack': {
      const at = w.puzzles[ZONES[w.zone]!.puzzles!.indexOf(p)]!;
      stand(me, p.parts[0]!.x, p.parts[0]!.y + 95);
      for (let t = 0; t < 3000 && !w.flags.includes(puzzleFlag(p)); t++) {
        if (at[Whack.up]) hit(w, me, p.parts[at[Whack.up]! - 1]!);
        else run(w, 1);
      }
      return;
    }
    case 'lure': for (let i = 0; i < p.need!; i++) {
      const mob = party(['bobbin'], ZONES[w.zone]!.lamps[0]!.id).w.enemies.find((e) => e.kind === p.mob)!;
      w.enemies.push({ ...mob, id: 9000 + i, x: p.parts[0]!.x + 30, y: p.parts[0]!.y, hp: 0 });
      run(w, 3);
    }
  }
}

describe.each(puzzles)('$id', ({ z, p }) => {
  const boss = z.arenas.find((a) => a.needs === puzzleFlag(p));

  const chest = z.chests.find((c) => !c.needs && z.floor.some((f) => f.needs === puzzleFlag(p) && (f.kind === 'rect' ? c.x > f.x0 && c.x < f.x1 && c.y > f.y0 && c.y < f.y1 : Math.hypot(c.x - f.x, c.y - f.y) < f.r)));

  test('one player can do it, and there is something behind it', () => {
    const { w, me } = enter(z.id);
    if (!boss) {
      expect(chest).toBeDefined();
      solve(w, me, p);
      expect(w.flags).toContain(puzzleFlag(p));
      return;
    }
    expect(boss && BOSSES[boss.id].mini).toBe(true);
    expect(bossOf(w, boss!.id)).toBeUndefined();
    const before = w.open;
    solve(w, me, p);
    expect(w.flags).toContain(puzzleFlag(p));
    expect(w.open).not.toBe(before);
    expect(bossOf(w, boss!.id)).toBeDefined();
    stand(me, boss!.x, boss!.y + boss!.r * 0.6);
    run(w, 5);
    expect(w.arena).toBe(boss!.id);
  });

  test('it stays done, and it has a riddle', () => {
    const { w } = enter(z.id, [puzzleFlag(p)]);
    if (boss) {
      expect(bossOf(w, boss.id)).toBeDefined();
      expect(bossOf(enter(z.id, [puzzleFlag(p), `boss:${boss.id}`]).w, boss.id)).toBeUndefined();
    }
    expect(RIDDLES[p.id]).toBeTruthy();
    expect(FOUND[p.look]).toBeDefined();
  });
});

test('ringing the bells out of order starts them again', () => {
  const { w, me } = enter('drawer');
  const bells = ZONES.drawer!.puzzles![0]!;
  hit(w, me, bells.parts[0]!);
  expect(w.puzzles[0]).toEqual([1, 0, 0, 0]);
  hit(w, me, bells.parts[2]!);
  expect(w.puzzles[0]).toEqual([0, 0, 0, 0]);
});

test('a wrong note has the comb play its tune again', () => {
  const { w, me } = enter('musicbox');
  const comb = ZONES.musicbox!.puzzles![0]!;
  const at = w.puzzles[0]!;
  hit(w, me, comb.parts[0]!);
  for (let t = 0; t < 900 && at[Echo.mode] !== 2; t++) run(w, 1);
  hit(w, me, comb.parts[comb.start![0]!]!);
  expect(at[Echo.at]).toBe(1);
  hit(w, me, comb.parts[(comb.start![1]! + 1) % 4]!);
  expect(at[Echo.mode]).toBe(1);
  expect(at[Echo.length]).toBe(3);
});

test('hitting an empty pot loses ground, but never below nothing', () => {
  const { w, me } = enter('sill');
  const pots = ZONES.sill!.puzzles![0]!;
  const at = w.puzzles[0]!;
  const missed = () => {
    Object.assign(at, { [Whack.up]: 0, [Whack.left]: 500 });
    hit(w, me, pots.parts[0]!);
    return at[Whack.score];
  };
  at[Whack.score] = 1;
  expect(missed()).toBe(0);
  expect(missed()).toBe(0);
});

test('the wrong board starts the crossing again', () => {
  const { w, me } = enter('floor');
  const { parts } = ZONES.floor!.puzzles!.find((p) => p.kind === 'path')!;
  const at = w.puzzles[0]!;
  for (const o of [parts[0]!, parts[1]!]) {
    stand(me, o.x, o.y);
    run(w, 3);
  }
  expect(at.filter(Boolean)).toHaveLength(2);
  stand(me, parts[4]!.x, parts[4]!.y);
  run(w, 3);
  expect(at.filter(Boolean)).toHaveLength(0);
});

describe('floors with ideas of their own', () => {
  const still = (id: string) => {
    const { w, me } = enter(id);
    return { w, me, z: ZONES[id]! };
  };
  test('a disc carries you round it, and not off it', () => {
    const { w, me, z } = still('musicbox');
    for (const d of z.discs!.filter((q) => q.r0)) {
      const mid = (d.r + d.r0!) / 2;
      stand(me, d.x + mid, d.y);
      run(w, 120);
      expect(Math.abs(Math.hypot(me.x - d.x, me.y - d.y) - mid)).toBeLessThan(20);
      expect(Math.atan2(me.y - d.y, me.x - d.x)).toBeCloseTo(d.spin * 2, 2);
    }
  });
  test('a belt can be walked against', () => {
    const { w, me, z } = still('machine');
    for (const b of z.belts!) {
      const [x, y] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      const along = () => (b.vx ? (me.x - x) * Math.sign(b.vx) : (me.y - y) * Math.sign(b.vy));
      stand(me, x, y);
      run(w, 30);
      expect(along()).toBeCloseTo((Math.abs(b.vx) + Math.abs(b.vy)) / 2, -1);
      stand(me, x, y);
      run(w, 40, () => ({ mx: -Math.sign(b.vx), my: -Math.sign(b.vy) }));
      expect(along()).toBeLessThan(-20);
    }
  });
  test.each(Object.values(ZONES).flatMap((z) => (z.springs ?? []).map((s, i) => ({ z, s, id: `${z.id} ${i}` }))))('spring $id throws you where it says, unhurt', ({ z, s }) => {
    const { w, me } = still(z.id);
    stand(me, s.x, s.y);
    me.hp = 50;
    run(w, 3);
    expect(me.state).toBe('fly');
    run(w, 60);
    expect(me.state).toBe('free');
    expect(Math.hypot(me.x - s.tx, me.y - s.ty)).toBeLessThan(70);
    // Not onto another spring, or you would be there all day.
    expect(z.springs!.every((o) => Math.hypot(o.x - s.tx, o.y - s.ty) > 90)).toBe(true);
  });
  test('the wind on the sill comes and goes', () => {
    const { w } = still('sill');
    const blown = new Set<boolean>();
    for (let t = 0; t < 900; t++) {
      run(w, 1);
      blown.add(Math.hypot(w.wind.x, w.wind.y) > 60);
    }
    expect(blown).toEqual(new Set([true, false]));
  });
});

test('dawdling lets the treadles come back up', () => {
  const { w, me } = enter('machine');
  const [a, b, c] = ZONES.machine!.puzzles![0]!.parts;
  stand(me, a!.x, a!.y);
  run(w, 5);
  stand(me, a!.x, a!.y - 200);
  run(w, 250);
  for (const o of [b!, c!]) {
    stand(me, o.x, o.y);
    run(w, 5);
  }
  expect(w.flags).not.toContain('puzzle:treadles');
});

test('a secret pays everybody, and the scrapbook remembers it into the next telling', () => {
  const { w, ps } = party(['bobbin', 'zip'], 'drawer', { flags: ['puzzle:bells'] });
  const a = ZONES.drawer!.arenas.find((q) => q.id === 'measure')!;
  ps.forEach((p, i) => stand(p, a.x + i * 60, a.y + 200));
  run(w, 5);
  bossOf(w, 'measure').hp = 0;
  run(w, 10);
  for (const p of ps) expect(w.bags.get(p.id)!.bag.charms).toContain('tape');
  expect(w.flags).toEqual(expect.arrayContaining(['boss:measure', 'book:measure']));
  expect(scrapbook('Secrets', ['book:measure']).find((e) => e.id === 'bells')).toMatchObject({ found: true, name: 'Miss Measure' });
});

describe('curios', () => {
  const curios = Object.values(ZONES).flatMap((z) => (z.curios ?? []).map((c) => ({ z, c, id: c.id })));
  test.each(curios)('$id can be found, once', ({ z, c }) => {
    const { w, me } = enter(z.id);
    if (c.needs) w.flags.push(c.needs);
    stand(me, c.x, c.y + 40);
    run(w, 1, () => ({ buttons: Btn.Interact }));
    expect(w.flags).toContain(`curio:${c.id}`);
    expect(CURIOS[c.id]!.text.length).toBeGreaterThan(20);
    expect(FOUND[c.look ?? c.id]).toBeDefined();
    // Some things come home with you.
    if (c.takes) return;
    const purse = me.buttons;
    run(w, 1);
    stand(me, (c.then ?? c).x, (c.then ?? c).y + 40);
    w.events = [];
    run(w, 1, () => ({ buttons: Btn.Interact }));
    expect(w.events).toContainEqual(expect.objectContaining({ e: 'curio', who: me.id, id: c.id, first: false }));
    expect(me.buttons).toBe(purse);
  });
  test('every one that is written about is somewhere', () => {
    expect(curios.map((q) => q.id).sort()).toEqual(Object.keys(CURIOS).sort());
    for (const id of Object.keys(LIVELY)) if (id !== 'candle') expect(FOUND[id]).toBeDefined();
  });
});

test('a tether can always be snapped alone, even from the middle of a small room', () => {
  const { w, ps, e } = duel('unpicker', ['bobbin']);
  const a = arenaOf(w)!;
  Object.assign(ps[0]!, { x: a.x, y: a.y, iframes: 0 });
  startMove(e, 'frayed', ps[0]!, 200);
  for (let t = 0; t < 120 && !w.rites.length; t++) run(w, 1);
  expect(w.rites[0]!.r).toBeLessThan(a.r - ps[0]!.x + a.x - 40);
});

test('the odd chest wants all five', () => {
  const { w, me } = enter('box');
  const chest = ZONES.box!.chests.find((c) => c.id === 'rag')!;
  stand(me, chest.x, chest.y + 40);
  run(w, 1, () => ({ buttons: Btn.Interact }));
  expect(w.flags).not.toContain('chest:rag');
  w.flags.push(...chest.needs!);
  run(w, 1);
  run(w, 1, () => ({ buttons: Btn.Interact }));
  expect(w.bags.get(me.id)!.bag.charms).toContain('patchwork');
});
