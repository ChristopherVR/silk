import { ALLIES, ALLY_IDS, favours } from '../src/sim/allies.ts';
import { describe, expect, test } from 'vitest';
import { cleanProfile } from '../src/net/protocol.ts';
import { hitPlayer, setEnemy } from '../src/sim/combat.ts';
import { DIFFICULTY, HERO_IDS, PLAYER, WEAPON_IDS, WEAPONS, derive, levelCost, newBag, waxFee } from '../src/sim/data.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { SCENES, sceneAt, sceneTicks, talkFor, LINES } from '../src/sim/story.ts';
import { Btn, type BossKind, type Player, type World } from '../src/sim/types.ts';
import { addPlayer, applyAct, arenaOf, campaignOf, createWorld, give, joinRing, newCampaign, spotNear, stepWorld, zoneOf } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { bossOf, bot, duel, input, party, run, startMove } from './helpers.ts';

test('a distant partner can opt into a sealed fight exactly once without resting', () => {
  const { w, ps: [a, b] } = party(['zip', 'patch'], 'court');
  const arena = zoneOf(w).arenas.find(o => o.id === 'baron')!;
  Object.assign(a!, { x: arena.x, y: arena.y + 360 });
  b!.hp = 45;
  b!.flasks = 0;
  expect(joinRing(w, b!)).toBeNull();
  run(w, 2);
  expect(joinRing(w, b!)).toBe(arena);
  expect(joinRing(w, a!)).toBeNull();
  const use = () => run(w, 1, p => p === b ? { buttons: Btn.Interact } : {});
  use();
  expect(b).toMatchObject({ inArena: true, hp: 45, flasks: 0 });
  expect(Math.hypot(b!.x - arena.x, b!.y - arena.y)).toBeLessThan(arena.r - 100);
  expect(joinRing(w, b!)).toBeNull();
  const safe = b!.iframes;
  run(w, 2);
  use();
  expect(b!.iframes).toBeLessThan(safe);
});

const seen = (w: World, ticks: number, name: string, brain?: Parameters<typeof run>[2]) => {
  for (let t = 0; t < ticks; t++) {
    w.events = [];
    run(w, 1, brain && ((p) => brain(p, t)));
    if (w.events.some((e) => e.e === name)) return true;
  }
  return false;
};
const tap = (b: number) => (_p: Player, t: number) => ({ buttons: t % 2 ? 0 : b });
const slay = (w: World) => {
  const e = bossOf(w, w.arena as BossKind);
  e.hp = 1;
  e.state = 'recover';
  e.t = 0;
  e.move = Object.keys(BOSSES[e.kind as BossKind].moves)[0]!;
  const p = w.players[0]!;
  Object.assign(p, { x: e.x, y: e.y + e.radius + 40, dx: 0, dy: -1, iframes: 600 });
  e.phase = 9;
  run(w, 40, () => ({ ax: 0, ay: -1, buttons: Btn.Attack }));
};

describe('determinism', () => {
  test('same seed and inputs give the same fight', () => {
    const play = () => {
      const { w } = duel('jack', ['bobbin', 'zip'], { level: 12 });
      run(w, 1500, bot(w, 0.8, 3));
      return JSON.stringify([w.players, w.enemies, w.rng]);
    };
    expect(play()).toBe(play());
  });
});

describe('fighting', () => {
  test('a roll goes through a swing that would have landed', () => {
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    startMove(e, 'swipe', p!, 140);
    const hp = p!.hp;
    run(w, 60, (_q, t) => ({ mx: 1, buttons: t === 30 ? Btn.Dodge : 0 }));
    expect(p!.hp).toBe(hp);
    const again = duel('baron', ['bobbin']);
    startMove(again.e, 'swipe', again.ps[0]!, 140);
    run(again.w, 60);
    expect(again.ps[0]!.hp).toBeLessThan(hp);
  });

  test('pink can be parried, anything else cannot', () => {
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    startMove(e, 'backhand', p!, 140);
    const poise = e.poise;
    const wind = Math.round(BOSSES.baron.moves.backhand!.windup);
    expect(seen(w, 90, 'parry', (_q, t) => ({ ax: 0, ay: -1, buttons: t >= wind - 5 && t < wind ? Btn.Parry : 0 }))).toBe(true);
    expect(e.poise < poise || e.state === 'stagger').toBe(true);
  });

  test.each(Object.keys(BOSSES) as BossKind[])('%s has a move set worth learning', (kind) => {
    const def = BOSSES[kind];
    expect(Object.keys(def.moves).length).toBeGreaterThanOrEqual(def.mini ? 4 : 6);
    for (const id of def.enter) expect(def.moves[id]).toBeDefined();
    for (const m of Object.values(def.moves)) if (m.chain) expect(def.moves[m.chain.to]).toBeDefined();
    expect(def.enter.length).toBe(def.phases.length);
    if (!def.mini) expect(def.phases.length).toBeGreaterThanOrEqual(1);
  });

  test.each((Object.keys(BOSSES) as BossKind[]).flatMap((k) => Object.keys(BOSSES[k].moves).map((m) => [k, m] as const)))('%s: %s runs its course', (kind, move) => {
    const { w, ps, e } = duel(kind, ['bobbin', 'patch'], { level: 25 });
    e.phase = BOSSES[kind].phases.length + 1;
    startMove(e, move, ps[0]!, 200);
    for (const p of ps) p.iframes = 900;
    run(w, 480);
    expect(Number.isFinite(e.x) && Number.isFinite(e.y)).toBe(true);
    expect(w.events.length).toBeGreaterThan(0);
  });

  test('phases change at their thresholds', () => {
    const { w, e } = duel('stitcher', ['bobbin'], { level: 25 });
    w.players[0]!.iframes = 9000;
    setEnemy(e, 'stalk', '');
    e.hp = Math.floor(e.maxHp * 0.6);
    expect(seen(w, 5, 'roar')).toBe(true);
    expect(e.phase).toBe(2);
  });
});

describe('cooperation', () => {
  test('a taut thread trips a charge', () => {
    const { w, ps: [a, b], e } = duel('baron', ['bobbin', 'thimble']);
    const { x, y } = arenaOf(w)!;
    Object.assign(a!, { x: x - 150, y: y + 380 });
    Object.assign(b!, { x: x + 150, y: y + 380 });
    run(w, 5, () => ({ buttons: Btn.Thread }));
    Object.assign(e, { x, y: y - 20, dx: 0, dy: 1, phase: 1 });
    setEnemy(e, 'active', 'roll');
    for (let t = 0; t < 60 && e.state !== 'stagger'; t++) run(w, 1, () => ({ buttons: Btn.Thread }));
    expect(e.state).toBe('stagger');
  });

  const soak = (together: boolean) => {
    const { w, ps: [a, b], e } = duel('kettle', ['bobbin', 'thimble'], { level: 9 });
    e.pause = 9999;
    setEnemy(e, 'stalk', '');
    w.rites = [{ id: 1, kind: 'soak', pts: [{ x: a!.x, y: a!.y }], r: 135, who: [a!.id], t: 0, life: 20, damage: 90 }];
    if (!together) b!.x += 400;
    run(w, 22);
    return a!.mods.hp - a!.hp;
  };
  test('sharing a boil hurts far less than taking it alone', () => {
    expect(soak(true)).toBeLessThan(soak(false) * 0.6);
  });

  test('all pads at once cancels the blow and shakes the boss', () => {
    const { w, ps: [a, b], e } = duel('jack', ['bobbin', 'zip'], { level: 9 });
    setEnemy(e, 'stalk', '');
    e.pause = 9999;
    w.rites = [{ id: 1, kind: 'pads', pts: [{ x: a!.x, y: a!.y }, { x: b!.x + 200, y: b!.y }], r: 72, who: [], t: 0, life: 60, damage: 60 }];
    run(w, 10);
    expect(w.rites).toHaveLength(1);
    b!.x += 200;
    run(w, 1);
    expect(w.rites).toHaveLength(0);
    expect(a!.hp).toBe(a!.mods.hp);
    expect(e.poise).toBeLessThan(e.maxPoise * 0.6);
  });

  test('solo, a tether ties you to the floor and can still be snapped', () => {
    const { w, ps: [a], e } = duel('stitcher', ['zip'], { level: 9 });
    setEnemy(e, 'stalk', '');
    e.pause = 9999;
    w.rites = [{ id: 1, kind: 'tether', pts: [{ x: a!.x - 380, y: a!.y }], r: 430, who: [a!.id], t: 0, life: 200, damage: 60 }];
    expect(seen(w, 60, 'snap', () => ({ mx: 1 }))).toBe(true);
    expect(a!.hp).toBe(a!.mods.hp);
  });

  test('a pinned player can wriggle free, quicker with help', () => {
    const free = (help: boolean) => {
      const { w, ps: [a, b], e } = duel('baron', ['bobbin', 'patch']);
      setEnemy(e, 'stalk', '');
      e.pause = 9999;
      a!.iframes = 0;
      hitPlayer(w, a!, { damage: 1, x: 0, y: 0, knock: 0, parryable: false, enemy: 0, pin: true });
      for (let t = 0; t < 30 && a!.state !== 'pinned'; t++) run(w, 1);
      expect(a!.state).toBe('pinned');
      Object.assign(b!, { x: a!.x + 40, y: a!.y });
      let t = 0;
      while (a!.state === 'pinned' && t < 1200) run(w, 1, (p) => (p === a ? { buttons: t++ % 10 < 5 ? Btn.Dodge : 0 } : { buttons: help ? Btn.Interact : 0 }));
      return t;
    };
    expect(free(true)).toBeLessThan(free(false));
  });

  test('friends can stitch a fallen player back up', () => {
    const { w, ps: [a, b], e } = duel('baron', ['bobbin', 'patch']);
    setEnemy(e, 'stalk', '');
    e.pause = 9999;
    Object.assign(a!, { state: 'down', hp: 0, t: 0, bleed: PLAYER.bleed ?? 900 });
    Object.assign(b!, { x: a!.x + 40, y: a!.y });
    expect(seen(w, 400, 'revived', () => ({ buttons: Btn.Interact }))).toBe(true);
  });
});

describe('the house', () => {
  test('a new game opens on the prologue, skippable by agreement', () => {
    const w = createWorld(1);
    const a = addPlayer(w, cleanProfile({}))!;
    const b = addPlayer(w, cleanProfile({ hero: 'zip' }))!;
    expect(w.scene?.id).toBe('intro');
    run(w, 80, (p, t) => (p === a && t > 40 && t % 2 ? { buttons: Btn.Interact } : {}));
    expect(w.scene).not.toBeNull();
    run(w, 40, (p, t) => (p === b && t % 2 ? { buttons: Btn.Interact } : {}));
    expect(w.scene).toBeNull();
    expect(a.lastSeq).toBeGreaterThan(100);
  });

  test('resting refills everyone and brings the regulars back', () => {
    const { w, ps: [p] } = party(['bobbin']);
    w.enemies.find((e) => e.kind === 'lint')!.hp = 0;
    run(w, 3);
    const n = w.enemies.length;
    p!.hp = 5;
    p!.flasks = 0;
    const l = ZONES.drawer!.lamps[0]!;
    Object.assign(p!, { x: l.x + 60, y: l.y });
    run(w, 2, tap(Btn.Interact));
    expect(p!.hp).toBe(p!.mods.hp);
    expect(p!.flasks).toBe(p!.mods.flasks);
    expect(w.enemies.length).toBe(n + 1);
  });

  test('a wipe drops your buttons where you fell, once', () => {
    const { w, ps: [p] } = party(['bobbin']);
    p!.buttons = 500;
    const at = { x: ZONES.drawer!.lamps[1]!.x + 200, y: ZONES.drawer!.lamps[1]!.y };
    Object.assign(p!, { ...at, state: 'dead', hp: 0 });
    run(w, 300);
    expect(p!.buttons).toBe(0);
    expect(w.graves).toHaveLength(1);
    expect(p!.state).toBe('free');
    w.enemies = [];
    Object.assign(p!, at);
    run(w, 2);
    expect(p!.buttons).toBe(500);
  });

  test('levers open shortcuts and cracks open secrets, for good', () => {
    const { w, ps: [p] } = party(['bobbin'], 'pantry');
    w.enemies = [];
    const lever = ZONES.pantry!.switches.find((s) => s.kind === 'lever')!;
    const open = w.open;
    Object.assign(p!, { x: lever.x, y: lever.y + 30 });
    run(w, 2, tap(Btn.Interact));
    expect(w.open).toBeGreaterThan(open);
    const crack = ZONES.pantry!.switches.find((s) => s.kind === 'crack')!;
    Object.assign(p!, { x: crack.x - 80, y: crack.y, dx: 1, dy: 0 });
    run(w, 40, () => ({ ax: 1, buttons: Btn.Attack }));
    expect(w.flags).toContain('crack:jar');
    expect(campaignOf(w).flags).toContain('lever:pantry');
  });

  test('locked ways stay locked until earned', () => {
    const { w, ps: [p] } = party(['bobbin'], 'qwash');
    const door = ZONES.quilt!.exits.find((e) => e.to === 'laundry')!;
    Object.assign(p!, { x: door.x + 40, y: door.y });
    expect(spotNear(w, p!)).toMatchObject({ what: 'exit', to: 'laundry' });
    run(w, 2, tap(Btn.Interact));
    expect(w.zone).toBe('quilt');
    w.flags.push('boss:baron');
    run(w, 4, tap(Btn.Interact));
    expect(w.zone).toBe('laundry');
  });

  test.each(Object.keys(BOSSES) as BossKind[])('beating %s pays everyone and is remembered', (kind) => {
    const { w, ps } = duel(kind, ['bobbin', 'zip'], { level: 10 });
    slay(w);
    expect(w.flags).toContain(`boss:${kind}`);
    expect(w.fight).toBe('none');
    for (const p of ps) expect(p.buttons).toBeGreaterThan(50);
    // The six who hold up the story each end in a scene. Nobody else does.
    if (['baron', 'mangle', 'kettle', 'jack', 'stitcher', 'mothking'].includes(kind)) {
      run(w, 340);
      expect(w.scene).not.toBeNull();
    }
  });

  test('the ending loops into a tighter house, keeping what you own', () => {
    const { w, ps: [p] } = duel('stitcher', ['bobbin'], { level: 10, flags: ['boss:baron', 'thread:red', 'lamp:drawer'] });
    slay(w);
    run(w, 340);
    expect(w.scene?.id).toBe('ending');
    run(w, sceneTicks('ending') + 2);
    expect(w.loop).toBe(1);
    expect(w.zone).toBe('box');
    expect(w.flags).not.toContain('boss:baron');
    expect(w.flags).toContain('lamp:drawer');
    expect(p!.stats.vigor).toBeGreaterThan(0);
  });

  test('the silver thread earns the other ending', () => {
    const { w } = duel('stitcher', ['bobbin'], { level: 10, flags: ['thread:silver'] });
    slay(w);
    run(w, 340);
    expect(w.scene?.id).toBe('truth');
  });
});

describe('belongings', () => {
  test('every hero can use every weapon', () => {
    for (const hero of HERO_IDS) {
      for (const weapon of WEAPON_IDS) {
        const { w, ps: [p], e } = duel('baron', [hero]);
        give(w, p!, { weapon });
        w.bags.get(p!.id)!.bag.weapon = weapon;
        p!.weapon = weapon;
        Object.assign(p!, { x: e.x, y: e.y + 150, iframes: 900 });
        setEnemy(e, 'stagger');
        e.stun = 900;
        run(w, 90, () => ({ ax: 0, ay: -1, buttons: Btn.Attack }));
        expect(e.hp, `${hero} with ${weapon}`).toBeLessThan(e.maxHp);
      }
    }
  });

  test('menu requests are checked by the server', () => {
    const { w, ps: [p] } = party(['bobbin'], 'box');
    const l = ZONES.box!.lamps[0]!;
    Object.assign(p!, { x: l.x, y: l.y + 60 });
    expect(applyAct(w, p!, { a: 'level', id: 'vigor' })).toBe(false);
    p!.buttons = 1000;
    const cost = levelCost(p!.stats);
    expect(applyAct(w, p!, { a: 'level', id: 'vigor' })).toBe(true);
    expect(p!.buttons).toBe(1000 - cost);
    expect(applyAct(w, p!, { a: 'wield', id: 'silver' })).toBe(false);
    expect(applyAct(w, p!, { a: 'travel', id: 'floor' })).toBe(false);
    expect(applyAct(w, p!, { a: 'buy', id: 'ribbon' })).toBe(false);
    // Nobody keeps a stall until somebody has cut her loose.
    const [penny, iron] = ['penny', 'iron'].map((id) => ZONES.quilt!.npcs.find((n) => n.id === id)!);
    w.zone = 'quilt';
    Object.assign(p!, { x: penny!.x + 50, y: penny!.y });
    expect(applyAct(w, p!, { a: 'buy', id: 'ribbon' })).toBe(false);
    w.flags.push('ally:penny', 'ally:iron');
    Object.assign(p!, { x: penny!.x + 50, y: penny!.y });
    expect(applyAct(w, p!, { a: 'buy', id: 'popgun' })).toBe(false);
    expect(applyAct(w, p!, { a: 'buy', id: 'ribbon' })).toBe(true);
    expect(applyAct(w, p!, { a: 'buy', id: 'ribbon' })).toBe(false);
    Object.assign(p!, { x: iron!.x - 50, y: iron!.y });
    expect(applyAct(w, p!, { a: 'sharpen', id: 'darning' })).toBe(false);
    give(w, p!, { wax: 1 });
    const power = p!.mods.power;
    const had = p!.buttons;
    expect(applyAct(w, p!, { a: 'sharpen', id: 'darning' })).toBe(true);
    expect(p!.buttons).toBe(had - waxFee(0));
    expect(p!.mods.power).toBeGreaterThan(power);
  });

  test('three charms, no more', () => {
    const { w, ps: [p] } = party(['bobbin'], 'box');
    for (const charm of ['spare', 'beeswax', 'hem', 'wing'] as const) give(w, p!, { charm });
    expect(p!.charms).toHaveLength(3);
    expect(applyAct(w, p!, { a: 'wear', id: 'wing' })).toBe(false);
    expect(applyAct(w, p!, { a: 'wear', id: 'spare' })).toBe(true);
    expect(applyAct(w, p!, { a: 'wear', id: 'wing' })).toBe(true);
    expect(derive('bobbin', p!.stats, w.bags.get(p!.id)!.bag).iframes).toBe(20);
  });

  test('consumables run out', () => {
    const { w, ps: [p] } = party(['bobbin'], 'box');
    expect(p!.itemCount).toBe(newBag('bobbin').items.pepper);
    run(w, 60, (_p, t) => ({ buttons: t === 0 ? Btn.Item : 0 }));
    expect(p!.itemCount).toBe(1);
  });

  test('melted duplicates become wax', () => {
    const { w, ps: [p] } = party(['bobbin'], 'box');
    give(w, p!, { weapon: 'darning' });
    expect(w.bags.get(p!.id)!.bag.wax).toBe(2);
  });
});

describe('difficulty', () => {
  test('tiers and loops change health and damage', () => {
    const hp = (o: Parameters<typeof duel>[2]) => duel('baron', ['bobbin'], o).e.maxHp;
    expect(hp({ difficulty: 'knotted' }) / hp({})).toBeCloseTo(DIFFICULTY.knotted.hp, 1);
    expect(hp({ loop: 1 })).toBeGreaterThan(hp({}));
    expect(duel('baron', ['bobbin', 'zip']).e.maxHp).toBeGreaterThan(hp({}) * 1.8);
  });

  test('only the host changes it, at a lamp', () => {
    const { w, ps: [a, b] } = party(['bobbin', 'zip'], 'box');
    expect(applyAct(w, b!, { a: 'tier', id: 'loose' })).toBe(false);
    expect(applyAct(w, a!, { a: 'tier', id: 'loose' })).toBe(true);
    expect(w.difficulty).toBe('loose');
  });
});

describe('story', () => {
  test('every line spoken exists, and scenes play to their end', () => {
    for (const [id, s] of Object.entries(SCENES)) {
      for (const c of s.cards) for (const l of c.lines) expect(LINES[l], l).toBeDefined();
      expect(sceneAt(id, 0).index).toBe(0);
      expect(sceneAt(id, sceneTicks(id) - 1).index).toBe(s.cards.length - 1);
    }
    for (const npc of ['specs', ...ALLY_IDS]) for (const l of talkFor(npc, [], 0)) expect(LINES[l]).toBeDefined();
    for (const k of Object.keys(BOSSES)) expect(LINES[`${k}_intro`]).toBeDefined();
    for (const [k, d] of Object.entries(BOSSES)) d.phases.forEach((_, i) => expect(LINES[`${k}_phase${i + 2}`]).toBeDefined());
  });
  test('what people say moves with the story', () => {
    expect(talkFor('specs', ['boss:baron'], 0)).not.toEqual(talkFor('specs', [], 0));
  });
});

test('weapons of one family share a moveset', () => {
  expect(WEAPONS.thorn.type).toBe(WEAPONS.darning.type);
});
test('stepping a scene never moves anyone', () => {
  const w = createWorld(1);
  const p = addPlayer(w, cleanProfile({}))!;
  const at = [p.x, p.y];
  stepWorld(w, new Map([[p.id, [input({ seq: 1, mx: 1 })]]]));
  expect([p.x, p.y]).toEqual(at);
});

describe('the open road', () => {
  const far = (buttons: number) => {
    const { w, ps: [p] } = party(['bobbin']);
    w.enemies = [];
    // Both runners have a straight stretch down the ribbon, clear of the first ambush.
    Object.assign(p!, { x: 300, y: 3080 });
    const [y, full] = [p!.y, p!.stamina];
    run(w, 240, () => ({ my: -1, buttons }));
    return { went: y - p!.y, tired: full - p!.stamina };
  };
  test('holding roll runs, and costs nothing with nobody after you', () => {
    const [walk, sprint] = [far(0), far(Btn.Dodge)];
    expect(sprint.went).toBeGreaterThan(walk.went * 1.35);
    expect(sprint.tired).toBeLessThan(5);
  });
  test('in a fight it takes your breath', () => {
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    setEnemy(e, 'stalk', '');
    e.pause = 9999;
    run(w, 40, () => ({ mx: 1, buttons: Btn.Dodge }));
    const after = p!.stamina;
    run(w, 60, (_p, t) => ({ mx: t % 40 < 20 ? 1 : -1, buttons: Btn.Dodge }));
    expect(p!.stamina).toBeLessThan(after - 8);
  });
  test('a regular on its rounds goes there and back, until it sees you', () => {
    const { w, ps: [p] } = party(['bobbin']);
    // One with nothing in the way, so that there is only the walking to look at.
    const e = w.enemies.filter((o) => o.mem.walk).sort((a, b) => Math.hypot(a.homeX - a.mem.walk!.x, a.homeY - a.mem.walk!.y) - Math.hypot(b.homeX - b.mem.walk!.x, b.homeY - b.mem.walk!.y))[0]!;
    w.enemies = [e];
    const to = { ...e.mem.walk! };
    // Close enough to matter, too far to be seen.
    const beside = () => Object.assign(p!, { x: e.homeX, y: e.homeY + 1300, iframes: 99 });
    let nearest = Infinity;
    let home = Infinity;
    for (let t = 0; t < 60 * 70; t++) {
      beside();
      run(w, 1);
      nearest = Math.min(nearest, Math.hypot(e.x - to.x, e.y - to.y));
      if (nearest < 40) home = Math.min(home, Math.hypot(e.x - e.homeX, e.y - e.homeY));
    }
    expect(nearest).toBeLessThan(40);
    expect(home).toBeLessThan(40);
    Object.assign(p!, { x: e.x + 80, y: e.y });
    run(w, 3);
    expect(e.state).not.toBe('roam');
  });
});

describe('allies', () => {
  test('whoever keeps a friend is really there to be beaten, and every friend has words', () => {
    const kept = ALLY_IDS.map((id) => ALLIES[id].guard);
    for (const k of kept) expect(BOSSES[k], k).toBeDefined();
    for (const id of ALLY_IDS) for (const l of [`${id}_free`, ...talkFor(id, [`ally:${id}`], 0)]) expect(LINES[l], l).toBeDefined();
  });
  test('being cut loose helps everybody, and once only', () => {
    const { w, ps } = party(['bobbin', 'zip'], ZONES.pantry!.lamps[0]!.id, { flags: ['seen:quilt', 'boss:kettle'] });
    const c = zoneOf(w).captives.find((o) => o.id === 'cosy')!;
    const before = ps.map((p) => p.mods.hp);
    const tap = () => {
      Object.assign(ps[0]!, { x: c.x + 40, y: c.y, state: 'free' });
      run(w, 1, () => ({ buttons: Btn.Interact }));
      run(w, 1);
    };
    const held = { ...w, flags: ['seen:quilt'] };
    expect(spotNear(held, c), 'not while the Chef is standing').toEqual({ what: 'captive', id: 'cosy', ready: false });
    expect(w.flags).not.toContain('ally:cosy');
    tap();
    tap();
    expect(w.flags.filter((f) => f === 'ally:cosy')).toHaveLength(1);
    expect(ps.map((p) => p.mods.hp)).toEqual(before.map((hp) => hp + 15));
  });
  test('the paper boat goes to the Rock and back', () => {
    const { w, ps: [p] } = party(['bobbin'], 'qcove', { flags: ['seen:quilt', 'boss:baron'] });
    for (const lamp of ['qrock', 'qcove']) {
      const boat = zoneOf(w).exits.find((e) => e.lamp === lamp)!;
      Object.assign(p!, { x: boat.x, y: boat.y });
      run(w, 2, tap(Btn.Interact));
      const l = zoneOf(w).lamps.find((o) => o.id === lamp)!;
      expect(w.zone).toBe('quilt');
      expect(Math.hypot(p!.x - l.x, p!.y - l.y)).toBeLessThan(200);
      run(w, 2);
    }
  });
  test('a save from before anybody needed saving keeps its shopkeepers', () => {
    const w = createWorld(1, { ...newCampaign(), flags: ['seen:intro', 'boss:baron', 'boss:biglint', 'lamp:box'] });
    expect(w.flags).toEqual(expect.arrayContaining(['ally:penny', 'ally:iron']));
    expect(w.flags).not.toContain('ally:cosy');
  });
  test('favours only ever help', () => {
    const all = derive('bobbin', party(['bobbin'], 'box').ps[0]!.stats, newBag('bobbin'), [], favours(ALLY_IDS.map((id) => `ally:${id}`)));
    const none = derive('bobbin', party(['bobbin'], 'box').ps[0]!.stats, newBag('bobbin'), []);
    for (const k of Object.keys(none) as (keyof typeof none)[]) if (k !== 'dodgeCost') expect(all[k], k).toBeGreaterThanOrEqual(none[k] as number);
    expect(all.dodgeCost).toBeLessThan(none.dodgeCost);
  });
});
