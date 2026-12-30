import { expect, test } from 'vitest';
import { destination, GuideBook, routeChoices } from '../src/client/guide.ts';
import { apart, Paths } from '../src/client/path.ts';
import { FloorThread } from '../src/client/trail.ts';
import { normalize } from '../src/sim/math.ts';
import { snagFlag } from '../src/sim/snags.ts';
import { Btn } from '../src/sim/types.ts';
import { PLACE_IDS, setSail, STOPS } from '../src/sim/voyage.ts';
import { embark, spotNear, zoneOf } from '../src/sim/world.ts';
import { exitsOf, openMask, ZONES } from '../src/sim/zone.ts';
import { party, run } from './helpers.ts';

const drawer = ZONES.drawer!;
const quilt = ZONES.quilt!;

test.each(['road', 'rescue', 'recover', 'talk'] as const)('%s keeps the same needle holes while walking, side-stepping and extending the route', (kind) => {
  const thread = new FloorThread();
  const from = { x: 0, y: 0 }, target = { x: 3600, y: 0 };
  const points = Array.from({ length: 75 }, (_, i) => ({ x: 48 * (i + 1), y: 0 }));
  const guide = { title: 'Red thread', action: 'Find the Baron', from, target, kind, steps: points.slice(0, 48) };
  const marks = [...thread.read(guide, 'drawer/0')];
  from.y = 77;
  for (const j of [1, 6, 15, 29, 39, 46]) {
    from.x = 48 * j;
    guide.steps = points.slice(j, j + 48);
    const ahead = thread.read(guide, 'drawer/0');
    const fixed = marks.filter(m => m.x > from.x);
    expect(fixed.length).toBeGreaterThan(0);
    expect(ahead).toEqual(expect.arrayContaining(fixed));
    expect(ahead.at(-1)!.x).toBeGreaterThan(from.x + 710);
  }
  // A different floor or a real detour must replace the path.
  from.y = -91;
  expect(thread.read(guide, 'drawer/1')[0]!.y).toBeLessThan(0);
  from.y = 400;
  expect(thread.read(guide, 'drawer/1')[0]!.y).toBeGreaterThan(300);
  expect(thread.read({ ...guide, kind: 'fight' }, 'drawer/1')).toEqual([]);
  expect(thread.read({ ...guide, kind: 'cross', steps: [target] }, 'drawer/1')).toEqual([]);
});

test('moving a few feet across the Patchwork midpoint keeps the same door until we commit', () => {
  const flags = ['out', 'boss:baron', 'thread:red', 'home'];
  const a = quilt.exits.find(e => e.to === 'laundry')!;
  const b = quilt.exits.find(e => e.to === 'pantry')!;
  const middle = { x: a.x * 0.496 + b.x * 0.504, y: a.y * 0.496 + b.y * 0.504 };
  expect(destination(quilt, flags, middle)?.to).toBe(b);
  expect(destination(quilt, flags, middle, a)?.to).toBe(a);
  expect(destination(quilt, flags, b, a)?.to).toBe(b);
  expect(destination(quilt, [...flags, 'boss:mangle'], middle, a)?.to).toBe(b);
});

// Hold sprint, steering with eight keyboard directions about seven times a second.
// Test the course itself (including ice, discs, belts and solid scenery) after the
// guards are out of the way. A clean run should leave some room for a late turn.
const races = Object.values(ZONES).flatMap(z => (z.snags ?? [])
  .filter(s => s.kind === 'run').map(s => ({ z, s, race: s.name })));
test.each(races)('all four heroes can win $race from either end', ({ z, s }) => {
  for (const hero of ['bobbin', 'thimble', 'zip', 'patch'] as const) for (const start of [0, -1]) {
    const { w, ps } = party([hero], z.lamps[0]!.id);
    const p = ps[0]!;
    Object.assign(p, s.points.at(start), { iframes: 1800 });
    w.enemies = [];
    const guide = new GuideBook();
    guide.follow(z, snagFlag(s));
    const par = start === 0 ? s.par : s.reversePar ?? s.par;
    let mx = 0, my = 0;
    while (!w.flags.includes(snagFlag(s)) && w.tick < par) {
      const route = guide.read(z, { ...w, now: w.tick }, [p.id]);
      if (w.tick % 8 === 0) {
        const q = route?.steps.find(q => apart(q, p) > 76) ?? route?.steps.at(-1);
        const step = Math.PI / 4;
        const angle = q ? Math.round(Math.atan2(q.y - p.y, q.x - p.x) / step) * step : 0;
        mx = q ? Math.cos(angle) : 0;
        my = q ? Math.sin(angle) : 0;
      }
      run(w, 1, () => ({ mx, my, buttons: Btn.Dodge }));
    }
    const leg = hero + (start === 0 ? ' out' : ' back');
    expect(w.tick, leg).toBeLessThan(par - 30);
    expect(w.events.find(e => e.e === 'snag'), leg).toMatchObject({ swift: true });
  }
});

test('the candle hint passes to the crossing as soon as either flame takes', () => {
  const z = ZONES.floor!;
  const centre = z.switches.find(s => s.sets === 'wick:hollow')!;
  for (const side of z.switches.filter(s => ['wick:deep', 'wick:webs'].includes(s.sets))) {
    expect(destination(z, [], side)).toMatchObject({ to: side, action: 'Strike the candle to cross' });
    expect(destination(z, [side.sets], side)).toMatchObject({ to: centre, action: 'Cross the candle bridge' });
    expect(destination(z, [side.sets], centre)?.action).toBe('Strike the last candle');
    expect(destination(z, [side.sets, centre.sets], centre)?.action).toBe('Cross the candle bridge');
  }
});

test('the last lamp is visible after landing, even when it sits beside the straight route', () => {
  const { w, ps: [p] } = party(['bobbin'], 'thimble');
  Object.assign(p!, { x: 300, y: -3480 });
  const guide = new GuideBook();
  const read = () => guide.read(drawer, { ...w, now: w.tick }, [p!.id]);
  expect(read()).toMatchObject({ kind: 'lamp', end: { id: 'court' } });
  w.flags.push('lamp:court');
  expect(read()).toMatchObject({ kind: 'road', title: 'Red thread' });
});

test('there is room for a walking player to turn off the north bridge towards the Sewing Box', () => {
  const { w, ps: [p] } = party(['patch'], 'qwash', { flags: ['boss:baron', 'boss:kettle', 'boss:mangle', 'boss:jack', 'thread:red', 'thread:blue', 'thread:gold', 'thread:green'] });
  const map = new Paths(quilt, w.open);
  const box = quilt.exits.find(e => e.to === 'box')!;
  Object.assign(p!, { x: -352, y: -365 });
  for (let t = 0; t < 120 && apart(p!, box) > 75; t++) {
    const next = map.from(p!, box).steps.find(s => apart(p!, s) > 70)!;
    const [mx, my] = normalize(next.x - p!.x, next.y - p!.y);
    run(w, 1, () => ({ mx, my }));
  }
  expect(spotNear(w, p!)).toMatchObject({ what: 'exit', to: 'box' });
});

test('a pinned race overrides a nearer detour and gives the thread back to the story when complete', () => {
  const { w, ps: [p] } = party(['bobbin']);
  const book = new GuideBook();
  const read = () => book.read(drawer, { ...w, now: w.tick }, [p!.id]);
  book.follow(drawer, 'snag:pearls');
  expect(read()).toMatchObject({ title: 'String of pearls', action: 'Find the golden buttons' });
  const pearls = drawer.snags!.find(s => s.id === 'pearls')!;
  Object.assign(p!, pearls.points[0]);
  expect(read()?.kind).toBe('run');
  w.flags.push('snag:pearls');
  expect(read()?.title).toBe('Red thread');
  expect(book.following).toBeUndefined();
  expect(routeChoices(drawer, { ...w, now: w.tick }, p!).find(o => o.id === 'snag:pearls')?.done).toBe(true);
  book.follow(drawer, 'snag:pearls');
  read();
  expect(book.following).toBeUndefined();
});

test('first visit to the Sewing Box leads to Auntie Specs and leaves the way out open', () => {
  const { w, ps } = party(['zip'], 'box', { flags: ['seen:quilt', 'boss:baron', 'out', 'thread:red'] });
  const box = ZONES.box!;
  const p = ps[0]!;
  const book = new GuideBook();
  const read = () => book.read(box, { ...w, now: w.tick }, [p.id]);
  expect(read()).toMatchObject({ kind: 'talk', end: { id: 'specs' } });
  Object.assign(p, { x: -170, y: -70 });
  run(w, 1, () => ({ buttons: Btn.Interact }));
  expect(w.events).toContainEqual({ e: 'talk', who: p.id, npc: 'specs' });
  expect(read()).toMatchObject({ kind: 'road', end: { to: 'quilt' } });
  expect(w.flags).not.toContain('home');
});

test('merchants can be marked on the Patchwork only after their rescues', () => {
  const { w, ps } = party(['zip'], 'qmiddle', { flags: ['home', 'out', 'seen:quilt', 'boss:baron'] });
  const p = ps[0]!;
  const choices = () => routeChoices(quilt, { ...w, now: w.tick }, p).filter(c => c.visit).map(c => c.id);
  expect(choices()).toEqual([]);
  w.flags.push('ally:penny', 'ally:iron');
  expect(choices()).toEqual(['npc:penny', 'npc:iron']);
  const book = new GuideBook();
  for (const npc of ['penny', 'iron']) {
    book.follow(quilt, 'npc:' + npc);
    expect(book.read(quilt, { ...w, now: w.tick }, [p.id])).toMatchObject({ kind: 'talk', end: { id: npc } });
  }
});

test('a guest can recover their own dropped buttons and the story resumes', () => {
  const { w, ps } = party(['bobbin', 'patch'], 'drawer');
  const p = ps[0]!, q = ps[1]!;
  const mine = [p.id, q.id];
  const view = () => ({ ...w, now: w.tick });
  w.graves.push({ id: w.nextId++, player: q.id, zone: w.zone, amount: 63, x: -3130, y: 4580 });
  expect(routeChoices(drawer, view(), p).some(c => c.visit === 'recover')).toBe(false);
  const choice = routeChoices(drawer, view(), p, mine).find(c => c.visit === 'recover')!;
  const book = new GuideBook();
  book.follow(drawer, choice.id);
  expect(book.read(drawer, view(), mine)).toMatchObject({ kind: 'recover', action: 'Recover 63 buttons' });
  Object.assign(p, { x: -3130, y: 4580 });
  run(w, 1);
  expect(w.graves).toHaveLength(1);
  Object.assign(q, { x: -3130, y: 4580 });
  run(w, 1);
  expect(q.buttons).toBe(63);
  expect(w.events).toContainEqual({ e: 'pickup', x: -3130, y: 4580, who: q.id, n: 63 });
  expect(book.read(drawer, view(), mine)?.title).toBe('Red thread');
  expect(book.following).toBeUndefined();
});

test('the branch chosen at the map lasts until the group enters a new place', () => {
  const flags = ['home', 'boss:baron', 'out', 'thread:red', 'seen:quilt'];
  const { w, ps: [p] } = party(['zip'], 'qwash', { flags });
  const book = new GuideBook();
  const view = { ...w, now: w.tick };
  const ids = [p!.id];
  expect(routeChoices(quilt, view, p!).map(o => o.id).sort()).toEqual(['laundry', 'pantry', 'trip:theatre']);
  expect(book.read(quilt, view, ids)?.action).toContain('Washing Line');
  book.follow(quilt, 'pantry');
  expect(book.read(quilt, view, ids)?.action).toContain('Pantry');
  book.follow();
  expect(book.read(quilt, view, ids)?.action).toContain('Washing Line');
  book.follow(quilt, 'pantry');
  const next = party(['zip'], 'pantry', { flags }).w;
  book.read(ZONES.pantry!, { ...next, now: 0 }, [next.players[0]!.id]);
  expect(book.following).toBeUndefined();
});

test.each([
  ['box', 'trunk', 'baron'], ['qmiddle', 'theatre', 'baron'],
  ['laundry', 'sill', 'mangle'], ['attic', 'musicbox', 'jack'],
] as const)('map at %s only offers the open side trip to %s', (lamp, to, boss) => {
  const { w, ps } = party(['zip'], lamp);
  const p = ps[0]!, z = zoneOf(w);
  const list = () => routeChoices(z, { ...w, now: w.tick }, p).filter(c => c.trip);
  expect(list()).toEqual([]);
  w.flags.push('boss:' + boss);
  w.open = openMask(z, w.flags);
  expect(list().map(c => c.id)).toEqual(['trip:' + to]);
  const book = new GuideBook();
  book.follow(z, list()[0]!.id);
  expect(book.read(z, { ...w, now: w.tick }, [p.id])?.steps.length).toBeGreaterThan(0);
  expect(book.following).toBe('trip:' + to);
});

test.each(PLACE_IDS)('voyage from %s follows the keepers, the captive and the chosen onward door', first => {
  const { w, ps } = party(['bobbin'], 'box', { flags: ['boss:baron'] });
  const p = ps[0]!, book = new GuideBook();
  let next = setSail(0.43, first);
  for (let stop = 1; stop <= STOPS; stop++) {
    embark(w, next);
    const z = zoneOf(w);
    const read = () => book.read(z, { ...w, now: w.tick }, [p.id]);
    const doors = () => routeChoices(z, { ...w, now: w.tick }, p).filter(c => c.trip);
    const [keeper, mini] = z.arenas;
    const [friend] = z.captives;
    // A scrapbook entry from a previous voyage cannot open this door.
    w.flags.push('book:' + keeper!.id);
    expect(doors()).toEqual([]);
    expect(destination(z, w.flags, p)?.to).toBe(mini);
    expect(read()?.steps.length).toBeGreaterThan(0);
    expect(book.following).toBeUndefined();
    w.flags.push('run:' + mini!.id);
    expect(destination(z, w.flags, p)?.to).toBe(keeper);
    const lamp = z.lamps[1]!;
    p.x = lamp.x - 75;
    p.y = lamp.y;
    p.flasks--;
    expect(read()).toMatchObject({ kind: 'lamp', end: lamp, action: 'One rest here to refill' });
    w.flags.push('lamp:' + lamp.id);
    expect(read()?.kind).toBe('road');
    p.x = keeper!.x;
    p.y = keeper!.y;
    w.flags.push('run:' + keeper!.id);
    expect(read()).toMatchObject({ kind: 'rescue', end: friend });
    w.flags.push('ally:' + friend!.id);
    expect(read()?.end).not.toBe(z.exits[0]);
    if (stop < STOPS) {
      expect(doors()).toHaveLength(2);
      for (const choice of doors()) {
        book.follow(z, choice.id);
        expect(read()?.end).toBe(choice.to);
        next = choice.id.slice('sail:'.length);
      }
    } else {
      expect(doors()).toEqual([]);
      expect(read()?.end).toBe(z.exits[1]);
    }
  }
});

test('an optional race cannot replace a checkpoint while walking up to light it', () => {
  const { w, ps } = party(['thimble'], 'laundry', { flags: ['snag:clothesline'] });
  const p = ps[0]!;
  const book = new GuideBook();
  const at = (x: number, y: number) => {
    Object.assign(p, { x, y });
    return book.read(ZONES.laundry!, { ...w, now: w.tick }, [p.id]);
  };
  expect(at(-60, 794)?.kind).toBe('lamp');
  expect(at(-350, 600)?.kind).toBe('lamp');
  expect(at(-448, 530)?.kind).toBe('lamp');
  w.flags.push('lamp:sheets');
  expect(at(-448, 530)?.kind).toBe('run');
});

test('local instructions detour around props and reject gaps without losing the main route', () => {
  const map = new Paths(drawer, 0);
  const start = drawer.lamps[0]!, boss = drawer.arenas[0]!;
  const route = map.from(start, boss);
  const spool = drawer.props.find(o => o.kind === 'spool' && o.x === -3420)!;
  const detour = map.local({ x: spool.x - 220, y: spool.y }, { x: spool.x + 220, y: spool.y });
  expect(detour.length).toBeGreaterThan(2);
  expect(detour.every(q => apart(q, spool) > spool.r + 25)).toBe(true);
  expect(map.local({ x: 300, y: -1840 }, { x: 300, y: -3350 })).toEqual([]);
  expect(map.from(start, boss)).toEqual(route);
});

test('the first stitches lead up from the first lamp, then give way to a warning and a goal', () => {
  const { w, ps } = party(['bobbin']);
  const p = ps[0]!;
  const book = new GuideBook();
  const read = () => book.read(drawer, { ...w, now: w.tick }, [p.id]);
  const g = read()!;
  const q = g.steps[3]!;
  expect(q.x).toBeLessThan(p.x - 100);
  expect(q.y).toBeLessThan(p.y - 100);
  expect(Math.abs((q.x - p.x) - (q.y - p.y))).toBeLessThan(50);
  run(w, 80, () => ({ mx: -Math.SQRT1_2, my: -Math.SQRT1_2 }));
  expect(read()).toMatchObject({ kind: 'fight', action: expect.stringContaining('Incoming') });
  run(w, w.snags[0]!.left);
  expect(read()).toMatchObject({ kind: 'fight', action: expect.stringContaining('1 / 2') });
  expect(book.read(drawer, { ...w, now: w.tick }, [])).toBeUndefined();
  w.wipe = 1;
  expect(read()).toBeUndefined();
});

test('unlocking a bridge shortens the route. Neither route walks across the final ribbon', () => {
  const route = (flags: string[]) => {
    const start = drawer.lamps[1]!;
    const { steps, crossing } = new Paths(drawer, openMask(drawer, flags)).from(start, drawer.arenas[0]!, Infinity);
    expect(crossing?.via).toBe('ribbon');
    expect(steps.at(-1)).toMatchObject({ x: 300, y: -1840 });
    return steps.reduce((d, q, i) => d + apart(steps[i - 1] ?? start, q), 0);
  };
  expect(route(['snag:bow'])).toBeLessThan(route([]) - 1000);
});

test('a cleared court leads first to the prisoners, then home with no long walk back', () => {
  const court = drawer.arenas.find((a) => a.id === drawer.keeper)!;
  const flags = ['boss:baron', 'thread:red', 'out'];
  const door = drawer.exits.find((e) => e.after === 'baron')!;
  expect(exitsOf(drawer, [])).not.toContain(door);
  expect(exitsOf(drawer, flags)).toContain(door);
  const penny = drawer.captives.find(c => c.id === 'penny')!;
  const iron = drawer.captives.find(c => c.id === 'iron')!;
  for (const dx of [0, -70, 70]) {
    expect(destination(drawer, flags, { x: court.x + dx, y: court.y }, iron)?.to).toBe(penny);
  }
  expect(destination(drawer, flags, iron, penny)?.to).toBe(iron);
  expect(destination(drawer, [...flags, 'ally:penny'], court)?.to).toBe(iron);
  for (const a of drawer.captives.filter((c) => c.guard === 'baron')) {
    expect(destination(drawer, flags, a)).toMatchObject({ rescue: true, to: a });
    flags.push(`ally:${a.id}`);
  }
  expect(destination(drawer, flags, court)?.to).toBe(door);
});

test('the Patchwork offers either blue or gold, then the outstanding thread and the final door', () => {
  const flags = ['out', 'boss:baron', 'thread:red'];
  const door = (to: string) => quilt.exits.find((e) => e.to === to)!;
  const next = (at: string) => destination(quilt, flags, door(at))?.to;
  expect(next('laundry')).toBe(door('box'));
  flags.push('home');
  expect(next('laundry')).toBe(door('laundry'));
  expect(next('pantry')).toBe(door('pantry'));
  flags.push('boss:mangle', 'thread:blue');
  expect(next('laundry')).toBe(door('pantry'));
  flags.push('boss:kettle', 'thread:gold');
  expect(next('laundry')).toBe(door('attic'));
  flags.push('boss:jack', 'thread:green');
  expect(next('attic')).toBe(door('box'));
  expect(destination(ZONES.box!, flags, { x: 0, y: 0 })?.to).toMatchObject({ to: 'machine' });
});

// Isolate navigation from combat. No teleporting, direct changes to position, opening doors
// out of order or assuming the moving platforms are there. A missing crossing means a timeout.
for (const z of Object.values(ZONES).filter((z) => z.keeper)) {
  test(`a walker following the thread through ${z.name} reaches the keeper`, () => {
    const { w, ps } = party(['bobbin'], z.lamps[0]!.id, { flags: z.snags!.map(snagFlag) });
    const p = ps[0]!;
    const guide = new GuideBook();
    w.enemies = w.enemies.filter((e) => e.kind === z.keeper);
    let falls = 0;
    for (let t = 0; t < 9000 && w.fight !== 'active'; t++) {
      w.events.length = 0;
      p.iframes = 3;
      if (p.state === 'fall' && p.t === 0) falls++;
      const g = guide.read(z, { ...w, now: w.tick }, [p.id]);
      const next = g?.steps.find((s) => apart(p, s) > 70) ?? g?.steps.at(-1);
      const [mx, my] = next && apart(p, next) > 6 ? normalize(next.x - p.x, next.y - p.y) : [0, 0];
      const at = spotNear(w, p);
      const candle = z.switches.find((s) => s.kind === 'wick' && !w.flags.includes(s.sets) && g?.end === s && apart(p, s) < 95);
      run(w, 1, () => {
        if (candle) {
          const [ax, ay] = normalize(candle.x - p.x, candle.y - p.y);
          return { ax, ay, buttons: t % 3 ? 0 : Btn.Attack };
        }
        const use = (g?.kind === 'lamp' && at?.what === 'lamp') || (g?.kind === 'cross' && at?.what === 'exit');
        return { mx, my, buttons: use ? Btn.Interact : 0 };
      });
    }
    expect(w.arena, `at ${Math.round(p.x)}, ${Math.round(p.y)}: ${guide.current?.action}`).toBe(z.keeper);
    expect(falls).toBe(0);
  });
}
