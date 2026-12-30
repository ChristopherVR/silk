import { describe, expect, test } from 'vitest';
import { cleanProfile } from '../src/net/protocol.ts';
import { Room } from '../src/net/room.ts';
import { hitPlayer, setEnemy } from '../src/sim/combat.ts';
import { ARTS, ART_IDS, HERO_IDS, PLAYER, WEAPONS, WEAPON_IDS, rankOf, swingOf, type WeaponId } from '../src/sim/data.ts';
import { stepPlayer } from '../src/sim/player.ts';
import { Btn, type Enemy, type HeroId, type Player, type PlayerInput, type World } from '../src/sim/types.ts';
import { envOf, give, newCampaign } from '../src/sim/world.ts';
import { duel, input, party, run } from './helpers.ts';

/** Someone in the open drawer with regulars set out where the test wants them, too dazed to fight. */
function yard(hero: HeroId, at: [number, number][], weapon?: WeaponId): { w: World; p: Player; es: Enemy[] } {
  const { w, ps: [p] } = party([hero]);
  if (weapon) {
    give(w, p!, { weapon });
    w.bags.get(p!.id)!.bag.weapon = weapon;
    p!.weapon = weapon;
  }
  Object.assign(p!, { x: 0, y: 1150, dx: 1, dy: 0 });
  const es = w.enemies.filter((e) => e.kind === 'lint').slice(0, at.length);
  w.enemies = es;
  es.forEach((e, i) => {
    Object.assign(e, { x: at[i]![0], y: 1150 + at[i]![1], homeX: at[i]![0], homeY: 1150, hp: 4000, maxHp: 4000, poise: 9999, maxPoise: 9999, stun: 9999 });
    setEnemy(e, 'stagger');
  });
  return { w, p: p!, es };
}
/** Press these on these ticks, aiming right. */
const keys = (at: Record<number, number>, more: Partial<PlayerInput> = {}) => (_p: Player, t: number) => ({ ax: 1, buttons: at[t] ?? 0, ...more });
const until = (w: World, ticks: number, brain: Parameters<typeof run>[2], done: () => boolean) => {
  for (let t = 0; t < ticks; t++) {
    run(w, 1, (p) => brain!(p, t));
    if (done()) return true;
  }
  return false;
};
/** Tap a button whenever it would be buffered, one after another as each move starts. */
function perform(w: World, p: Player, presses: number[]): string[] {
  const arts: string[] = [];
  for (const b of presses) {
    const before = p.swing;
    expect(until(w, 90, (_p, t) => ({ ax: 1, buttons: t % 2 ? b : 0 }), () => p.swing !== before)).toBe(true);
    arts.push(p.art || p.state);
    run(w, 1, () => ({ ax: 1 }));
  }
  return arts;
}

describe('arts', () => {
  test('what you press after an attack decides the finisher', () => {
    const go = (...b: number[]) => {
      const { w, p } = yard('bobbin', []);
      return perform(w, p, b).at(-1);
    };
    expect(go(Btn.Heavy)).toBe('heavy');
    expect(go(Btn.Attack, Btn.Heavy)).toBe('turn');
    expect(go(Btn.Attack, Btn.Attack, Btn.Heavy)).toBe('finale');
    expect(go(Btn.Attack, Btn.Attack, Btn.Attack, Btn.Heavy)).toBe('finale');
  });

  test('a short breath does not break a string, a long one does', () => {
    const after = (wait: number) => {
      const { w, p } = yard('bobbin', []);
      perform(w, p, [Btn.Attack]);
      until(w, 90, () => ({ ax: 1 }), () => p.state === 'free');
      run(w, wait, () => ({ ax: 1 }));
      return perform(w, p, [Btn.Heavy])[0];
    };
    expect(after(4)).toBe('turn');
    expect(after(30)).toBe('heavy');
  });

  test('attacks out of a roll are their own moves, and start a string', () => {
    for (const [b, art] of [[Btn.Attack, 'dash'], [Btn.Heavy, 'rise']] as const) {
      const { w, p } = yard('zip', []);
      run(w, 40, keys({ 0: Btn.Dodge, 18: b }));
      expect(p.recent).toEqual([]);
      const again = yard('zip', []);
      expect(until(again.w, 60, keys({ 0: Btn.Dodge, 18: b }), () => again.p.art === art)).toBe(true);
    }
    const { w, p } = yard('bobbin', []);
    until(w, 60, keys({ 0: Btn.Dodge, 18: Btn.Attack }), () => p.art === 'dash');
    expect(perform(w, p, [Btn.Heavy])).toEqual(['turn']);
  });

  test('holding roll sprints, faster than walking, and in a fight not for free', () => {
    const go = (buttons: number) => {
      const { w, p } = yard('bobbin', []);
      p.x = -400;
      run(w, 90, () => ({ mx: 1, buttons }));
      return p;
    };
    const tapped = yard('bobbin', []);
    tapped.p.x = -400;
    run(tapped.w, 90, (_p, t) => ({ mx: 1, buttons: t ? 0 : Btn.Dodge }));
    const held = go(Btn.Dodge);
    expect(held.state).toBe('sprint');
    expect(held.x).toBeGreaterThan(tapped.p.x + 80);
    // The roads are long, so running on one costs no more than the roll that starts it.
    expect(held.stamina).toBe(tapped.p.stamina);
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    Object.assign(e, { stun: 9999 });
    setEnemy(e, 'stagger');
    run(w, 60, () => ({ mx: 1, buttons: Btn.Dodge }));
    expect(p!.state).toBe('sprint');
    const breath = p!.stamina;
    run(w, 20, () => ({ mx: 1, buttons: Btn.Dodge }));
    expect(p!.stamina).toBeLessThan(breath - 3);
  });

  test('a held heavy hits harder, a tapped one is as quick as ever', () => {
    const go = (hold: number) => {
      const { w, p, es: [e] } = yard('bobbin', [[90, 0]]);
      let t = 0;
      while (e!.hp === 4000 && t < 120) run(w, 1, () => ({ ax: 1, buttons: t++ < hold ? Btn.Heavy : 0 }));
      return { dealt: 4000 - e!.hp, t, p };
    };
    const [tap, half, full] = [go(1), go(45), go(200)];
    expect(half.dealt).toBeGreaterThan(tap.dealt);
    expect(full.dealt).toBeGreaterThan(tap.dealt * 1.8);
    expect(full.t - tap.t).toBe(PLAYER.charge.ticks);
    expect(full.p.recent).toContain('wound');
  });

  test('you can roll out of winding up', () => {
    const { w, p } = yard('thimble', []);
    run(w, 45, () => ({ ax: 1, buttons: Btn.Heavy }));
    expect(p.charge).toBeGreaterThan(0);
    run(w, 3, () => ({ mx: -1, buttons: Btn.Heavy | Btn.Dodge }));
    expect(p.state).toBe('dodge');
    expect(p.charge).toBe(0);
  });

  test.each(WEAPON_IDS.flatMap((id) => ART_IDS.map((art) => [id, art] as const)))('%s can land its %s', (id, art) => {
    const { w, p, es: [e] } = yard('bobbin', [[80, 0]], id);
    const s = ARTS[WEAPONS[id].type][art];
    Object.assign(p, { state: art === 'dash' || art === 'reply' ? 'attack' : 'heavy', art, t: 0 });
    p.swing++;
    expect(swingOf(p)).toBe(s);
    run(w, s.windup + s.active + 20, () => ({ ax: 1 }));
    expect(e!.hp).toBeLessThan(4000);
    expect(p.recent.at(-1)).toBe(art);
  });

  test('a flurry hits once for each of its hits', () => {
    const { w, p, es: [e] } = yard('bobbin', [[80, 0]]);
    Object.assign(p, { state: 'heavy', art: 'finale', t: 0 });
    w.events = [];
    run(w, 50, () => ({ ax: 1 }));
    expect(w.events.filter((v) => v.e === 'hit' && v.id === e!.id)).toHaveLength(ARTS.needle.finale.hits!);
  });
});

describe('throwing regulars about', () => {
  const airborne = () => {
    const o = yard('bobbin', [[80, 0]]);
    Object.assign(o.p, { state: 'heavy', art: 'rise', t: 0 });
    expect(until(o.w, 40, () => ({ ax: 1 }), () => o.es[0]!.z > 30)).toBe(true);
    return { ...o, e: o.es[0]! };
  };

  test('up they go, they can be hit up there, and they come down', () => {
    const { w, p, e } = airborne();
    const hp = e.hp;
    perform(w, p, [Btn.Attack]);
    expect(until(w, 30, () => ({ ax: 1 }), () => e.hp < hp)).toBe(true);
    expect(e.z).toBeGreaterThan(0);
    expect(until(w, 120, () => ({}), () => e.z === 0)).toBe(true);
  });

  test('a heavy drives them into the floor, and whoever is beside them feels it', () => {
    const { w, p, e } = airborne();
    const o = { ...structuredClone(e), id: 999, x: e.x + 60, y: e.y + 90, z: 0 };
    o.mem.vz = 0;
    w.enemies.push(o);
    // Point blank, already swinging: the timing is the player's problem.
    e.mem.vz = 200;
    Object.assign(p, { state: 'heavy', art: '', t: 22, charge: 99 });
    p.swing++;
    const hp = o.hp;
    expect(until(w, 60, () => ({ ax: 1 }), () => o.hp < hp)).toBe(true);
    expect(e.z).toBe(0);
  });

  test('a shoved one bowls over the next', () => {
    const { w, p, es: [a, b] } = yard('thimble', [[80, 0], [220, 0]]);
    Object.assign(p, { state: 'heavy', art: 'finale', t: 0 });
    run(w, 60, () => ({ ax: 1 }));
    expect(a!.x).toBeGreaterThan(120);
    expect(b!.hp).toBeLessThan(4000);
    expect(b!.x).toBeGreaterThan(230);
  });

  test('bosses keep their feet on the floor', () => {
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    setEnemy(e, 'stagger');
    e.stun = 900;
    Object.assign(p!, { x: e.x - e.radius - 40, y: e.y, dx: 1, dy: 0, state: 'heavy', art: 'rise', t: 0 });
    run(w, 40, () => ({ ax: 1 }));
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(e.z).toBe(0);
  });

  test('everyone thrown about comes to rest somewhere they can stand', () => {
    const { w, p, es } = yard('thimble', [[70, 0], [90, 50], [90, -50]]);
    for (let i = 0; i < 12; i++) {
      Object.assign(p, { state: 'heavy', art: i % 2 ? 'finale' : 'rise', t: 0, x: es[0]!.x - 70, y: es[0]!.y });
      p.swing++;
      run(w, 70, () => ({ ax: 1 }));
    }
    run(w, 200);
    for (const e of es) {
      expect(Number.isFinite(e.x + e.y)).toBe(true);
      expect(e.z).toBe(0);
      expect(e.x).toBeLessThanOrEqual(1400);
    }
  });
});

describe('thread throwing', () => {
  const cast = { 0: Btn.Thread, 1: Btn.Thread | Btn.Attack };
  test('regulars come to you', () => {
    const { w, p, es: [e] } = yard('bobbin', [[380, 0]]);
    run(w, 60, keys(cast));
    expect(e!.x - p.x).toBeLessThan(130);
    expect(p.x).toBeCloseTo(0, 0);
  });

  test('you go to anything bigger, and arrive ready to strike', () => {
    const { w, ps: [p], e } = duel('baron', ['bobbin']);
    setEnemy(e, 'stagger');
    e.stun = 900;
    Object.assign(p!, { x: e.x - 420, y: e.y });
    expect(until(w, 60, keys(cast), () => p!.state === 'free' && p!.rush > 0)).toBe(true);
    expect(e.x - p!.x).toBeLessThan(e.radius + 60);
    expect(perform(w, p!, [Btn.Attack])).toEqual(['dash']);
  });

  test('a friend is as good as a boss to hold on to', () => {
    const { w, ps: [a, b] } = party(['bobbin', 'patch']);
    w.enemies = [];
    Object.assign(a!, { x: -200, y: 1150 });
    Object.assign(b!, { x: 200, y: 1150, state: 'down', hp: 0, bleed: 900 });
    run(w, 60, (p, t) => (p === a ? keys(cast)(p, t) : {}));
    expect(b!.x - a!.x).toBeLessThan(PLAYER.revive.range);
  });

  test('throwing at nothing just costs you the time', () => {
    const { w, p } = yard('bobbin', []);
    run(w, 60, keys(cast));
    expect([p.x, p.state]).toEqual([0, 'free']);
  });
});

describe('answers', () => {
  const blow = { damage: 20, x: 200, y: 1150, knock: 0, parryable: true, enemy: 0 };
  const rolled = (late: number, more = {}) => {
    const o = yard('bobbin', []);
    run(o.w, late, keys({ 0: Btn.Dodge }, { mx: 1 }));
    hitPlayer(o.w, o.p, { ...blow, ...more });
    return o;
  };
  test('only a last-moment roll is a slipstitch', () => {
    expect(rolled(4).p.counter).toBeGreaterThan(0);
    expect(rolled(13).p.counter).toBe(0);
    expect(rolled(4, { dull: true }).p.counter).toBe(0);
    expect(rolled(13).p.hp).toBe(rolled(4).p.hp);
  });

  test('a slipstitch or a parry opens a reply, once', () => {
    const { w, p } = rolled(4);
    expect(perform(w, p, [Btn.Attack])).toEqual(['reply']);
    const parry = yard('bobbin', []);
    run(parry.w, 4, keys({ 0: Btn.Parry }));
    hitPlayer(parry.w, parry.p, blow);
    expect(perform(parry.w, parry.p, [Btn.Attack, Btn.Attack])).toEqual(['reply', 'attack']);
  });

  test('a heavy answer comes ready wound', () => {
    const { w, p } = rolled(4);
    perform(w, p, [Btn.Heavy]);
    expect(p.charge).toBe(PLAYER.charge.ticks);
  });
});

describe('verve', () => {
  test('variety earns it, repetition barely does, and a knock costs it', () => {
    const go = (arts: string[]) => {
      const { w, p, es: [e] } = yard('bobbin', [[80, 0]]);
      for (const art of arts) {
        Object.assign(p, { state: 'heavy', art, t: 0, landed: false, iframes: 60, x: e!.x - 80, y: e!.y });
        p.swing++;
        run(w, 45, () => ({ ax: 1 }));
        Object.assign(e!, { z: 0 });
        e!.mem.vz = 0;
      }
      return { w, p };
    };
    const { w, p } = go(['turn', 'rise', 'finale', 'lasso']);
    expect(p.verve).toBeGreaterThan(go(['turn', 'turn', 'turn', 'turn']).p.verve * 1.8);
    expect(rankOf(p.verve)).toBeGreaterThan(0);
    const before = p.verve;
    p.iframes = 0;
    p.state = 'free';
    hitPlayer(w, p, { damage: 5, x: 0, y: 0, knock: 0, parryable: false, enemy: 0 });
    expect(p.verve).toBeLessThan(before * 0.6);
    run(w, 900);
    expect(p.verve).toBe(0);
  });
});

describe('the big one', () => {
  test.each(HERO_IDS)('%s spends the lot, and a boss notices', (hero) => {
    const { w, ps: [p], e } = duel('baron', [hero]);
    setEnemy(e, 'stagger');
    e.stun = 900;
    Object.assign(p!, { x: e.x - 150, y: e.y, meter: 100 });
    // Zip has to turn round between dashes; the rest just point at it.
    run(w, 90, (_q, t) => ({ ax: Math.sign(e.x - p!.x), buttons: [Btn.Thread, Btn.Thread | Btn.Special][t] ?? 0 }));
    expect(e.maxHp - e.hp).toBeGreaterThan(hero === 'patch' ? 60 : 130);
    expect(p!.meter).toBeLessThan(60);
    expect(p!.state).toBe('free');
  });

  test('without a full meter it is the ordinary special', () => {
    const { w, p } = yard('bobbin', []);
    p.meter = 60;
    run(w, 3, keys({ 0: Btn.Thread, 1: Btn.Thread | Btn.Special }));
    expect([p.state, p.art, p.meter]).toEqual(['special', '', 10]);
  });

  test('a house quilt stitches up the fallen', () => {
    const { w, ps: [a, b] } = party(['patch', 'zip']);
    w.enemies = [];
    a!.meter = 100;
    Object.assign(b!, { x: a!.x + 120, y: a!.y, state: 'down', hp: 0, bleed: 900 });
    run(w, 40, (p, t) => (p === a ? keys({ 0: Btn.Thread, 1: Btn.Thread | Btn.Special })(p, t) : {}));
    expect(b!.state).toBe('free');
  });
});

test('the practice dummy never dies, and plumps itself back up', () => {
  const { w, ps: [p] } = party(['bobbin'], 'box');
  const e = w.enemies.find((o) => o.kind === 'dummy')!;
  p!.mods.power = 50;
  Object.assign(p!, { x: e.x - 70, y: e.y });
  run(w, 90, (_p, t) => ({ ax: 1, buttons: t % 2 ? Btn.Attack : 0 }));
  expect(e.hp).toBe(1);
  run(w, 300);
  expect(e.hp).toBe(e.maxHp);
  expect(Math.hypot(e.x - e.homeX, e.y - e.homeY)).toBeLessThan(10);
});

test('prediction agrees with the server through every new move', () => {
  // A cleared tray keeps enemy hits out of this comparison of unopposed moves.
  const room = new Room('TEST', 1, { ...newCampaign(), flags: ['seen:intro', 'snag:fluff'] }, 1);
  let pid = 0;
  const link = room.join((m) => m.t === 'welcome' && (pid = m.pids[0]!), [cleanProfile({ hero: 'zip' })]);
  room.world.enemies = [];
  room.world.players[0]!.meter = 100;
  room.tick();
  const mine = structuredClone(room.world.players[0]!);
  const env = envOf(room.world);
  const all = [Btn.Attack, Btn.Heavy, Btn.Dodge, Btn.Thread | Btn.Attack, Btn.Thread | Btn.Heavy, Btn.Thread | Btn.Special, Btn.Parry];
  const states = new Set<string>();
  for (let seq = 1; seq <= 5040; seq++) {
    // A breather, so tiredness does not hide any of them.
    if (seq % 90 === 0) mine.stamina = room.world.players[0]!.stamina = 100;
    // Hold each button in turn, then an attack and a heavy on the way out of it.
    const buttons = seq % 90 < 40 ? all[Math.floor(seq / 90) % all.length]! : seq % 90 < 44 ? 0 : seq % 90 < 50 ? (seq % 1260 < 630 ? Btn.Attack : Btn.Heavy) : seq % 90 > 52 && seq % 1260 < 630 ? Btn.Heavy : 0;
    const i = input({ seq, mx: Math.sin(seq / 40), my: Math.cos(seq / 55), buttons });
    stepPlayer(mine, i, env);
    link.receive({ t: 'in', pid, i });
    room.tick();
    const real = room.world.players[0]!;
    states.add(real.art || real.state);
    expect([mine.x, mine.y, mine.state, mine.art, mine.stamina, mine.charge], `tick ${seq}`).toEqual([real.x, real.y, real.state, real.art, real.stamina, real.charge]);
  }
  for (const s of ['sprint', 'dash', 'rise', 'turn', 'cast', 'lasso', 'heavy']) expect([...states]).toContain(s);
});
