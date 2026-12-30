/**
 * Play both orders of the main story on Snug, from fresh bags through the credits.
 * Use the same 60 Hz inputs, prices, checkpoints, death rules and map pins as the game.
 * No renderer, saved profile, invulnerability, granted gear or positioning shortcuts.
 */
import { strict as assert } from 'node:assert';
import { GuideBook, type Guide } from '../src/client/guide.ts';
import { apart } from '../src/client/path.ts';
import { cleanProfile } from '../src/net/protocol.ts';
import { STATS, newBag } from '../src/sim/data.ts';
import { normalize } from '../src/sim/math.ts';
import { Btn, type HeroId, type Player, type PlayerInput, type World } from '../src/sim/types.ts';
import { addPlayer, applyAct, createWorld, joinRing, spotNear, zoneOf } from '../src/sim/world.ts';
import { bot, run } from '../test/helpers.ts';

const parties: HeroId[][] = [
  ['bobbin'], ['thimble'], ['zip'], ['patch'], ['zip', 'patch'], ['bobbin', 'thimble', 'zip', 'patch'],
];

function walk(w: World, p: Player, leader: Player, g: Guide): Partial<PlayerInput> {
  const z = zoneOf(w);
  const next = g.steps.find(q => apart(q, leader) > 70) ?? g.steps.at(-1);
  const target = apart(leader, p) > 130 ? leader : next;
  let [mx, my] = target && apart(p, target) > 6 ? normalize(target.x - p.x, target.y - p.y) : [0, 0];
  let ax = 0, ay = 0, buttons = 0;
  const tap = w.tick % 3 === 0;
  if (p === leader) {
    const at = spotNear(w, p);
    if (at?.what === 'lamp' && g.kind === 'lamp' && g.end === z.lamps.find(l => l.id === at.id)) buttons = Btn.Interact;
    if (at?.what === 'exit' && !at.locked && !w.next && g.kind === 'road' && g.end && apart(p, g.end) < 80) buttons = Btn.Interact;
    if (at?.what === 'captive' && at.ready && g.kind === 'rescue') buttons = Btn.Interact;
    if (at?.what === 'npc' && g.kind === 'talk') buttons = Btn.Interact;
  }
  // Give a bow or candle its own swing, otherwise face the closest opponent.
  const switchAt = g.kind === 'cut' ? g.end : z.switches.find(s => s.kind === 'wick' && !w.flags.includes(s.sets) && s === g.end);
  const foe = w.enemies.filter(e => e.kind !== z.keeper && e.kind !== 'dummy' && e.hp > 0 && e.z >= 0)
    .sort((a, b) => apart(a, p) - apart(b, p))[0];
  if (switchAt && apart(p, switchAt) < 95) {
    [ax, ay] = normalize(switchAt.x - p.x, switchAt.y - p.y);
    mx = my = 0;
    buttons = tap ? Btn.Attack : 0;
  } else if (!buttons && foe && apart(p, foe) < (g.kind === 'fight' ? 540 : 184)) {
    const d = apart(p, foe);
    [ax, ay] = normalize(foe.x - p.x, foe.y - p.y);
    [mx, my] = d > 96 ? [ax, ay] : [0, 0];
    if (tap && d < 130 && p.stamina > 18) buttons = Btn.Attack;
    if (tap && d < 120 && p.meter >= p.mods.specialCost) buttons = Btn.Special;
  }
  if (!buttons && p.hp < p.mods.hp * 0.45 && p.flasks && tap) buttons = Btn.Heal;
  if (p.state === 'pinned' && w.tick % 2) buttons = Btn.Dodge;
  if (buttons === Btn.Interact && (p.prevButtons & Btn.Interact)) buttons = 0;
  return { mx, my, ax, ay, buttons };
}

function play(heroes: HeroId[], first: 'laundry' | 'pantry') {
  const w = createWorld(7);
  const party = heroes.map((hero, i) => addPlayer(w, cleanProfile({ name: 'Seat ' + i, hero, bag: newBag(hero) }))!);
  const ids = party.map(p => p.id);
  const guide = new GuideBook();
  const fight = bot(w, 0.93, 1);
  const wins: string[] = [];
  let picked = false, last = 0, wipes = 0, falls = 0, snags = 0;
  while (!w.loop && w.tick < 216000 && w.tick - last < 23000 && wipes < 17) {
    w.events.length = 0;
    const z = zoneOf(w);
    const lead = party.find(p => p.hp > 0) ?? party[0]!;
    if (z.id === 'quilt' && w.flags.includes('home') && !picked) {
      guide.follow(z, first);
      picked = true;
    }
    const g = guide.read(z, { ...w, now: w.tick }, ids);
    run(w, 1, p => {
      if (w.scene) return { buttons: w.scene.t > 45 && w.tick % 3 === 0 ? Btn.Interact : 0 };
      if (w.fight === 'active') {
        if (joinRing(w, p)) return { buttons: w.tick % 3 === 0 ? Btn.Interact : 0 };
        return fight(p);
      }
      return g ? walk(w, p, lead, g) : {};
    });
    if (party.some(p => p.state === 'fall' && !p.t)) falls++;
    for (const e of w.events) {
      if (e.e === 'snag') snags++;
      if (e.e === 'wipe') wipes++;
      if (e.e === 'victory') wins.push(e.boss);
      if (['rest', 'zone', 'fight', 'victory', 'rescue'].includes(e.e)) last = w.tick;
      if (e.e === 'rest' || (e.e === 'zone' && w.zone === 'box')) for (const p of party) {
        // Divide the available buttons between all three stats, in order.
        const spend = () => applyAct(w, p, { a: 'level', id: STATS[(p.stats.vigor + p.stats.grit + p.stats.edge) % 3]! });
        while (spend()) { /* stop when the next level is out of reach */ }
      }
    }
  }
  const seats = heroes.join(' + ');
  const position = party.map(p => p.hero + ' ' + Math.round(p.x) + ',' + Math.round(p.y)).join(' / ');
  assert.equal(w.loop, 1, `${first} • ${w.zone} • ${position} • ${guide.current?.action ?? w.arena} • ${wipes} wipes`);
  const middle = first === 'laundry' ? ['mangle', 'kettle'] : ['kettle', 'mangle'];
  assert.deepEqual(wins, ['baron', ...middle, 'jack', 'stitcher']);
  assert.equal(w.zone, 'box');
  console.log(first.padEnd(8), seats.padEnd(33), Math.round(w.tick / 60), 'seconds,', snags, 'snags,', wipes, 'wipes,', falls, 'falls');
}

for (const first of ['laundry', 'pantry'] as const) for (const heroes of parties) play(heroes, first);
