import { ALLIES, ALLY_IDS, favours, type AllyId } from './allies.ts';
import { addHazard, damageEnemy, emit, enemyPower, hitPlayer, isBoss, isTargetable, random, resolveSwing, setEnemy, shoot, stepPending, stepProjectile } from './combat.ts';
import {
  CHARM_SLOTS, DIFFICULTY, ITEM_IDS, MAX_ITEM, MAX_STAT, MAX_WEAPON, PLAYER, SCALE, SHOP, TRIM_IDS, TRIM_MAX, WEAPONS, derive, levelCost, swingOf, waxCost, waxFee,
} from './data.ts';
import { onSummon, pinDamage, snareBoss, stepBoss, stepRite } from './enemies/boss.ts';
import { BOSSES } from './enemies/bosses.ts';
import { WEATHER } from './weather.ts';
import { MOBS, stepMob } from './enemies/mobs.ts';
import { dist, inArc, segmentDistance } from './math.ts';
import { createPlayer, idlePlayer, isInvulnerable, isStanding, setState, stepPlayer, type PlayerEnv } from './player.ts';
import { LINES, sceneTicks } from './story.ts';
import { PATIENCE } from './strays.ts';
import { STOP_DEPTH, isPassing, isVoyage, setSail, stopOf } from './voyage.ts';
import {
  Btn, DT, MAX_PLAYERS, type Act, type BossKind, type Campaign, type Enemy, type EnemyKind, type MobKind, type Player, type PlayerInput, type Profile, type World,
} from './types.ts';
import { LAMPS, START, confine, isOpen, lampAt, openMask, zoneById, type Curio, type Loot, type Zone } from './zone.ts';

export const LAMP_RANGE = 125;
export const REACH = 88;
const WIPE_TICKS = 260;

/** How tough the regulars are, zone by zone: [health, damage]. */
const DEPTH: Record<string, [number, number]> = {
  drawer: [1, 1], laundry: [1.35, 1.12], pantry: [1.35, 1.12], attic: [1.8, 1.3], jar: [1.7, 1.25], machine: [2.4, 1.5], floor: [2.4, 1.5],
};

const PRIZES: Partial<Record<BossKind, Loot>> = {
  baron: { weapon: 'thorn', wax: 1 }, mangle: { weapon: 'pinking', wax: 2 }, kettle: { charm: 'whistle', wax: 2 }, jack: { weapon: 'crank', wax: 3 },
  stitcher: { wax: 5 }, mothking: { weapon: 'silver', charm: 'gauze', wax: 5 },
  tusk: { charm: 'bosun', wax: 3 }, cayenne: { charm: 'chilli', wax: 3 }, octavo: { charm: 'pearl', wax: 3 }, flora: { charm: 'evergreen', wax: 3 }, lune: { charm: 'moonbeam', wax: 3 },
  slump: { wax: 1 }, humps: { wax: 1 }, pinch: { wax: 1 }, stag: { wax: 1 }, comet: { wax: 1 },
  cuckoo: { charm: 'chime', wax: 2 }, eight: { charm: 'chalk', wax: 2 }, oddsock: { wax: 3 }, wobble: { charm: 'cherry', wax: 2 }, underbed: { charm: 'nightlight', wax: 3 },
  fortune: { charm: 'tealeaf', wax: 2 }, goose: { weapon: 'quill', wax: 3 }, brolly: { weapon: 'brolly', wax: 2 },
  tape: { charm: 'inch', wax: 1 }, soak: { charm: 'sponge', wax: 2 }, cheese: { charm: 'rind', wax: 2 }, dapple: { charm: 'horseshoe', wax: 3 },
  bunny: { charm: 'tuft', wax: 4 }, enough: { charm: 'rosette', wax: 2 },
  biglint: { charm: 'beeswax' }, snapper: { charm: 'tooth', wax: 1 }, marshal: { charm: 'medal', wax: 1 }, crackjaw: { charm: 'padding', wax: 2 },
};
/** Story bosses, the thread each guards and the scene that follows. */
const SPOILS: Partial<Record<BossKind, { flag: string; scene: string }>> = {
  baron: { flag: 'thread:red', scene: 'red' }, mangle: { flag: 'thread:blue', scene: 'blue' }, kettle: { flag: 'thread:gold', scene: 'gold' },
  jack: { flag: 'thread:green', scene: 'green' }, mothking: { flag: 'thread:silver', scene: 'silver' }, stitcher: { flag: 'ended', scene: 'ending' },
};

export const zoneOf = (w: { zone: string }): Zone => zoneById(w.zone)!;
export const arenaOf = (w: { zone: string; arena: string }) => zoneOf(w).arenas.find((a) => a.id === w.arena) ?? null;
export const struggleNeeded = (standing: number) => (standing > 1 ? PLAYER.struggle.party : PLAYER.struggle.solo);

/** Same inputs on server and client, so prediction agrees. */
export const envOf = (w: Pick<World, 'zone' | 'arena' | 'open' | 'fight' | 'wind' | 'players'>): PlayerEnv => ({
  zone: zoneOf(w), open: w.open, sealed: w.fight === 'active' ? arenaOf(w) : null, wind: w.wind,
  struggle: struggleNeeded(w.players.filter(isStanding).length),
});

const has = (w: World, flag: string) => w.flags.includes(flag);
function setFlag(w: World, flag: string): void {
  if (has(w, flag)) return;
  w.flags.push(flag);
  const open = openMask(zoneOf(w), w.flags);
  if (open === w.open) return;
  w.open = open;
  stock(w);
}

/** Whoever is still sewn up here. */
export const captivesOf = (w: Pick<World, 'zone' | 'flags'>) => zoneOf(w).captives.filter((c) => !w.flags.includes(`ally:${c.id}`));
/** Whoever is about: some only once they have been freed. */
export const npcsOf = (w: Pick<World, 'zone' | 'flags'>) => zoneOf(w).npcs.filter((n) => !n.needs || w.flags.includes(n.needs));

/** Odd things nobody has looked at yet. */
export const curiosOf = (w: Pick<World, 'zone' | 'flags'>): Curio[] => (zoneOf(w).curios ?? []).filter((c) => (!c.needs || w.flags.includes(c.needs)) && !w.flags.includes(`found:${c.id}`));
/** A guarded chest minds the regulars about it. A boss in its own ring is minding its own business. */
export const isGuarded = (enemies: { kind: string; hp: number; x: number; y: number }[], c: { x: number; y: number; guard?: boolean }) =>
  !!c.guard && enemies.some((e) => e.hp > 0 && !isBoss(e) && dist(e.x, e.y, c.x, c.y) < 1100);

/** What stands within reach, most urgent first. The client uses it for prompts, the server to act. */
export type Spot =
  | { what: 'captive'; id: AllyId; ready: boolean } | { what: 'chest'; id: string; ready: boolean } | { what: 'lever'; id: string } | { what: 'npc'; id: string } | { what: 'curio'; id: string }
  | { what: 'exit'; to: string; lamp?: string; label: string; needed: boolean; locked?: string } | { what: 'lamp'; id: string };
export function spotNear(w: Pick<World, 'zone' | 'flags' | 'fight'> & { enemies: { kind: string; hp: number; x: number; y: number }[] }, p: { x: number; y: number }): Spot | null {
  if (w.fight === 'active') return null;
  const z = zoneOf(w);
  const near = (o: { x: number; y: number }, r = REACH) => dist(o.x, o.y, p.x, p.y) < r;
  const bound = captivesOf(w).find((c) => near(c, 105));
  if (bound) return { what: 'captive', id: bound.id, ready: w.flags.includes(`${isVoyage(w.zone) ? 'run' : 'boss'}:${bound.guard}`) };
  const chest = z.chests.find((c) => near(c) && !w.flags.includes(`chest:${c.id}`));
  if (chest) return { what: 'chest', id: chest.id, ready: !isGuarded(w.enemies, chest) };
  const curio = curiosOf(w).find((c) => near(c));
  if (curio) return { what: 'curio', id: curio.id };
  const lever = z.switches.find((s) => s.kind === 'lever' && near(s) && !w.flags.includes(s.sets));
  if (lever) return { what: 'lever', id: lever.sets };
  const npc = npcsOf(w).find((n) => near(n, 100));
  if (npc) return { what: 'npc', id: npc.id };
  const exit = z.exits.find((e) => near(e, 80));
  if (exit) {
    const barred = exit.needs && !exit.needs.every((f) => w.flags.includes(f));
    return { what: 'exit', to: exit.to, label: exit.label, needed: !!exit.needs, ...(exit.lamp ? { lamp: exit.lamp } : {}), ...(barred ? { locked: exit.locked ?? 'Shut.' } : {}) };
  }
  const lamp = z.lamps.find((l) => near(l, LAMP_RANGE));
  return lamp ? { what: 'lamp', id: lamp.id } : null;
}

// ---------------------------------------------------------------- building

function createEnemy(w: World, kind: EnemyKind, x: number, y: number, minion = false): Enemy {
  const boss = isBoss({ kind }) ? BOSSES[kind as BossKind] : null;
  const def = boss ?? MOBS[kind as MobKind];
  const stop = isVoyage(w.zone) ? STOP_DEPTH[stopOf(w.zone)]! : null;
  // The further the story has come, the stronger the party opening the trunk.
  const grown = stop ? Math.max(0, bossesBeaten(w.flags) - 1) : 0;
  const base = stop ? (boss ? stop.boss : stop.mobs) : null;
  const tough = (base ? base[0] : boss ? 1 : (DEPTH[w.zone]?.[0] ?? 1)) * (boss ? SCALE.heft : 1) * (1 + 0.16 * grown);
  const hurt = (boss ? boss.power : 1) * (base ? base[1] : boss ? 1 : (DEPTH[w.zone]?.[1] ?? 1)) * (1 + 0.07 * grown);
  const hp = Math.round(def.hp * tough * DIFFICULTY[w.difficulty].hp * (1 + SCALE.loopHp * w.loop) * (minion ? 0.7 : 1));
  return {
    id: w.nextId++, kind, x, y, z: 0, dx: 0, dy: 1,
    hp, maxHp: hp, poise: def.poise, maxPoise: def.poise, poiseDelay: 0,
    state: 'sleep', t: 0, stun: 0, move: '', phase: 1, target: 0, bound: 0, radius: def.radius,
    homeX: x, homeY: y, tx: 0, ty: 0, pause: 30, power: hurt * enemyPower(w),
    mem: { swings: {}, struck: [], cooldowns: {}, threat: {}, cuts: 0, held: 0, last: '', vz: 0, sx: 0, sy: 0, spike: 0, fed: 0, minion },
  };
}
onSummon((w, kind, x, y) => {
  const e = createEnemy(w, kind, x, y, true);
  e.state = 'stalk';
  w.enemies.push(e);
  emit(w, { e: 'poof', x, y });
});

function clearFloor(w: World): void {
  w.projectiles = [];
  w.rings = [];
  w.hazards = [];
  w.rites = [];
  w.wind = { x: 0, y: 0 };
}

/** Put a boss in every ring that wants one. Whoever is behind a crack in the wall waits until it is broken. */
function stock(w: World): void {
  const z = zoneOf(w);
  // Keepers of the house fall once a story. Those in the trunk are there on every voyage.
  const beaten = isVoyage(w.zone) ? 'run' : 'boss';
  for (const a of z.arenas) {
    if (has(w, `${beaten}:${a.id}`) || !isOpen(z, a, w.flags) || w.enemies.some((e) => e.kind === a.id)) continue;
    w.enemies.push(createEnemy(w, a.id, a.x, a.y - a.r * 0.25));
  }
}

function populate(w: World): void {
  const z = zoneOf(w);
  const crowd = 1 + SCALE.mobHp * Math.max(0, w.players.length - 1);
  // The dummy steps out of the hub between losing its temper and getting over it.
  const sulking = has(w, 'egg:dummy') && !has(w, 'boss:enough');
  w.enemies = z.mobs.filter((s) => s.kind !== 'dummy' || !sulking).map((s) => {
    const e = createEnemy(w, s.kind, s.x, s.y);
    e.hp = e.maxHp = Math.round(e.maxHp * crowd);
    return e;
  });
  stock(w);
  w.fight = 'none';
  w.arena = '';
  clearFloor(w);
}

export const newCampaign = (): Campaign => ({ flags: [], loop: 0, difficulty: 'snug', lamp: START });

export function createWorld(seed: number, c: Campaign = newCampaign()): World {
  // The story opens with its prologue, and always in the same place.
  const lamp = lampAt(c.flags.includes('seen:intro') ? c.lamp : START);
  const w: World = {
    tick: 0, rng: seed | 0, nextId: 1, zone: lamp.zone, players: [], bags: new Map(), enemies: [], projectiles: [], rings: [], hazards: [], rites: [], graves: [],
    wind: { x: 0, y: 0 }, fight: 'none', arena: '', flags: [...c.flags], open: 0, loop: c.loop, difficulty: c.difficulty, lamp: lamp.id,
    scene: null, next: null, wipe: 0, events: [],
  };
  // A story begun before anybody needed rescuing: whoever its bosses kept is free already.
  if (!has(w, 'seen:quilt')) for (const id of ALLY_IDS) if (has(w, `boss:${ALLIES[id].guard}`)) setFlag(w, `ally:${id}`);
  // Or before it began in the drawer: they have long since found the way out, and Auntie Specs.
  if (has(w, 'lamp:box') && !has(w, 'out')) w.flags.push('out', 'home');
  w.open = openMask(zoneOf(w), w.flags);
  setFlag(w, `lamp:${lamp.id}`);
  populate(w);
  if (!has(w, 'seen:intro')) startScene(w, 'intro');
  return w;
}

export const campaignOf = (w: World): Campaign => ({ flags: [...w.flags], loop: w.loop, difficulty: w.difficulty, lamp: w.lamp });

const SEATS = [[-60, 80], [60, 80], [-140, 40], [140, 40]] as const;
function sendTo(w: World, p: Player, lampId: string): void {
  const { lamps } = zoneOf(w);
  const l = lamps.find((o) => o.id === lampId) ?? lamps[0]!;
  const [dx, dy] = SEATS[p.slot]!;
  [p.x, p.y] = confine(zoneOf(w), l.x + dx, l.y + dy, PLAYER.radius, w.open, null);
  p.dx = 0;
  p.dy = 1;
  p.inArena = false;
}

const copyBag = (b: Profile['bag']): Profile['bag'] => ({ ...b, weapons: { ...b.weapons }, charms: [...b.charms], items: { ...b.items }, worn: [...b.worn] });

export function addPlayer(w: World, profile: Profile): Player | null {
  if (w.players.length >= MAX_PLAYERS) return null;
  let slot = 0;
  while (w.players.some((p) => p.slot === slot)) slot++;
  const p = createPlayer(w.nextId++, slot, profile, 0, 0);
  w.players.push(p);
  w.bags.set(p.id, { bag: copyBag(profile.bag), rev: 1 });
  // Arrive at the last lamp if the party is still in that zone, otherwise at the front door.
  sendTo(w, p, lampAt(w.lamp).zone === w.zone ? w.lamp : zoneOf(w).lamps[0]!.id);
  refresh(w, p);
  restore(p);
  return p;
}

export function removePlayer(w: World, id: number): void {
  w.players = w.players.filter((p) => p.id !== id);
  w.graves = w.graves.filter((g) => g.player !== id);
  w.bags.delete(id);
}

/** Rework a player's numbers after their gear or stats change. */
function refresh(w: World, p: Player): void {
  const held = w.bags.get(p.id)!;
  held.rev++;
  const before = p.mods.hp;
  p.mods = derive(p.hero, p.stats, held.bag, p.trims, favours(w.flags));
  p.mods.flasks = Math.max(1, p.mods.flasks + DIFFICULTY[w.difficulty].flasks);
  p.weapon = held.bag.weapon;
  p.charms = [...held.bag.worn];
  p.item = held.bag.item;
  p.itemCount = p.item ? (held.bag.items[p.item] ?? 0) : 0;
  p.hp = Math.min(p.mods.hp, p.hp + (isStanding(p) ? Math.max(0, p.mods.hp - before) : 0));
  p.stamina = Math.min(p.mods.stamina, p.stamina);
  p.flasks = Math.min(p.flasks, p.mods.flasks);
}

function restore(p: Player): void {
  setState(p, 'free');
  p.hp = p.mods.hp;
  p.stamina = p.mods.stamina;
  p.flasks = p.mods.flasks;
  p.pending = null;
  p.kx = p.ky = 0;
  p.starch = p.sugar = 0;
  p.linger = p.rush = p.counter = 0;
  p.verve = 0;
  p.recent = [];
  p.iframes = 30;
}

function enterZone(w: World, id: string, lampId = ''): void {
  const wasAway = isVoyage(w.zone);
  if (w.zone === 'box') setFlag(w, 'home');
  w.zone = id;
  w.flags = w.flags.filter((f) => !isPassing(f));
  if (wasAway && !isVoyage(id)) {
    // Trimmings are only tacked on. They do not survive the journey home.
    for (const p of w.players) {
      p.trims = [];
      p.offer = [];
      refresh(w, p);
    }
  }
  w.open = openMask(zoneOf(w), w.flags);
  populate(w);
  for (const p of w.players) {
    if (!isStanding(p)) restore(p);
    setState(p, 'free');
    p.pending = null;
    sendTo(w, p, lampId);
  }
  emit(w, { e: 'zone' });
  if (id === 'box') setFlag(w, 'lamp:box');
  if (id === 'quilt' && !has(w, 'seen:quilt')) {
    setFlag(w, 'seen:quilt');
    emit(w, { e: 'line', id: 'quilt1' });
  }
  if (id === 'machine' && !has(w, 'seen:door')) startScene(w, 'door');
}

/** Open the trunk. */
export function embark(w: World, stop = setSail(random(w))): void {
  enterZone(w, stop);
  for (const p of w.players) restore(p);
  emit(w, { e: 'voyage', how: 'out' });
}

/** After a boss falls on a voyage, everyone picks one of three trimmings of their own. */
function offerTrims(w: World): void {
  for (const p of w.players) {
    const pool = TRIM_IDS.filter((id) => p.trims.filter((t) => t === id).length < TRIM_MAX);
    p.offer = [];
    while (p.offer.length < 3 && pool.length) p.offer.push(...pool.splice(Math.floor(random(w) * pool.length), 1));
  }
}

/** The way home from the third stop. */
function finishVoyage(w: World): void {
  setFlag(w, 'trunk:done');
  for (const p of w.players) give(w, p, { wax: 4, buttons: 400 * DIFFICULTY[w.difficulty].buttons * (1 + 0.5 * w.loop) });
  emit(w, { e: 'voyage', how: 'home' });
}

export function startScene(w: World, id: string): void {
  w.scene = { id, t: 0, votes: [] };
}

/** The story starts over, tighter. Gear, levels, lamps and friends stay. */
function nextLoop(w: World): void {
  w.loop++;
  w.flags = w.flags.filter((f) => /^(seen:intro|seen:quilt|out|home|lamp:|ally:|ended|truth)/.test(f));
  w.lamp = 'box';
  for (const p of w.players) restore(p);
  enterZone(w, 'box', 'box');
}

// ---------------------------------------------------------------- belongings

export function give(w: World, p: Player, loot: Loot): void {
  const { bag } = w.bags.get(p.id)!;
  const got = (what: 'weapon' | 'charm' | 'item' | 'wax', id: string, n: number) => emit(w, { e: 'loot', who: p.id, what, id, n });
  let wax = loot.wax ?? 0;
  if (loot.weapon) {
    // Already have one? Melt it down.
    if (bag.weapons[loot.weapon] !== undefined) wax += 2;
    else {
      bag.weapons[loot.weapon] = 0;
      got('weapon', loot.weapon, 1);
    }
  }
  if (loot.charm) {
    if (bag.charms.includes(loot.charm)) wax += 2;
    else {
      bag.charms.push(loot.charm);
      if (bag.worn.length < CHARM_SLOTS) bag.worn.push(loot.charm);
      got('charm', loot.charm, 1);
    }
  }
  if (loot.item) {
    const n = loot.n ?? 1;
    bag.items[loot.item] = Math.min(MAX_ITEM, (bag.items[loot.item] ?? 0) + n);
    if (!bag.item) bag.item = loot.item;
    got('item', loot.item, n);
  }
  if (wax) {
    bag.wax += wax;
    got('wax', 'wax', wax);
  }
  p.buttons += Math.round((loot.buttons ?? 0) * p.mods.greed);
  refresh(w, p);
}

const BIG_BOSSES: BossKind[] = ['baron', 'mangle', 'kettle', 'jack', 'stitcher', 'mothking'];
export const bossesBeaten = (flags: string[]) => BIG_BOSSES.filter((b) => flags.includes(`boss:${b}`)).length;

/** Menu choices. Everything is checked again here because the request came from a client. */
export function applyAct(w: World, p: Player, act: Act): boolean {
  const held = w.bags.get(p.id);
  if (!held || w.fight === 'active' || w.scene || !isStanding(p)) return false;
  const { bag } = held;
  const lit = zoneOf(w).lamps.find((l) => dist(l.x, l.y, p.x, p.y) < LAMP_RANGE + 60);
  const beside = (npc: string) => npcsOf(w).some((n) => n.id === npc && dist(n.x, n.y, p.x, p.y) < 160);
  switch (act.a) {
    case 'level': {
      const cost = levelCost(p.stats);
      if (!lit || p.buttons < cost || p.stats[act.id] >= MAX_STAT) return false;
      p.buttons -= cost;
      p.stats[act.id]++;
      refresh(w, p);
      p.hp = p.mods.hp;
      emit(w, { e: 'levelup', x: p.x, y: p.y, who: p.id });
      return true;
    }
    case 'wield':
      if (bag.weapons[act.id] === undefined) return false;
      bag.weapon = act.id;
      break;
    case 'wear':
      if (!bag.charms.includes(act.id)) return false;
      if (bag.worn.includes(act.id)) bag.worn = bag.worn.filter((c) => c !== act.id);
      else if (bag.worn.length < CHARM_SLOTS) bag.worn.push(act.id);
      else return false;
      break;
    case 'item':
      if (!bag.items[act.id]) return false;
      bag.item = act.id;
      break;
    case 'sharpen': {
      const level = bag.weapons[act.id];
      if (!beside('iron') || level === undefined || level >= MAX_WEAPON || bag.wax < waxCost(level) || p.buttons < waxFee(level)) return false;
      bag.wax -= waxCost(level);
      p.buttons -= waxFee(level);
      bag.weapons[act.id] = level + 1;
      emit(w, { e: 'levelup', x: p.x, y: p.y, who: p.id });
      break;
    }
    case 'buy': {
      const s = SHOP.find((o) => o.id === act.id);
      if (!s || !beside('penny') || p.buttons < s.price || bossesBeaten(w.flags) < s.after) return false;
      if (s.kind === 'weapon' && bag.weapons[s.id as keyof typeof WEAPONS] !== undefined) return false;
      if (s.kind === 'charm' && (bag.charms as string[]).includes(s.id)) return false;
      if (s.kind === 'item' && (bag.items[s.id as (typeof ITEM_IDS)[number]] ?? 0) >= MAX_ITEM) return false;
      p.buttons -= s.price;
      give(w, p, s.kind === 'wax' ? { wax: 1 } : { [s.kind]: s.id });
      return true;
    }
    case 'travel': {
      const lamp = LAMPS.find((l) => l.id === act.id);
      if (!lamp || !lit || !has(w, `lamp:${lamp.id}`) || lamp.id === lit.id) return false;
      w.lamp = lamp.id;
      enterZone(w, lamp.zone, lamp.id);
      return true;
    }
    case 'trim':
      if (!p.offer.includes(act.id)) return false;
      p.trims.push(act.id);
      p.offer = [];
      emit(w, { e: 'levelup', x: p.x, y: p.y, who: p.id });
      break;
    case 'tier':
      // The room's first player is the host.
      if (w.players[0] !== p || !lit) return false;
      w.difficulty = act.id;
      for (const o of w.players) refresh(w, o);
      populate(w);
      return true;
  }
  refresh(w, p);
  return true;
}

// ---------------------------------------------------------------- the tick

function rest(w: World, p: Player, lamp: string): void {
  if (isVoyage(w.zone)) {
    // Each lamp on a voyage has one good rest in it. Nothing comes back, and nor do you.
    if (!has(w, `lamp:${lamp}`)) {
      setFlag(w, `lamp:${lamp}`);
      for (const o of w.players) restore(o);
    }
    emit(w, { e: 'rest', who: p.id });
    return;
  }
  w.lamp = lamp;
  setFlag(w, `lamp:${lamp}`);
  for (const o of w.players) {
    const fallen = !isStanding(o);
    restore(o);
    if (fallen) sendTo(w, o, lamp);
  }
  populate(w);
  emit(w, { e: 'rest', who: p.id });
}

/** Cut somebody loose. They thank you, go home to the Patchwork, and are some use to everybody from then on. */
function rescue(w: World, id: AllyId): void {
  const c = zoneOf(w).captives.find((o) => o.id === id)!;
  setFlag(w, `ally:${id}`);
  for (const p of w.players) refresh(w, p);
  emit(w, { e: 'rescue', x: c.x, y: c.y, ally: id });
  emit(w, { e: 'line', id: `${id}_free` });
}

function interact(w: World, p: Player): void {
  if (w.players.some((o) => o !== p && (o.state === 'down' || o.state === 'pinned') && dist(o.x, o.y, p.x, p.y) < PLAYER.revive.range)) return;
  const at = spotNear(w, p);
  if (!at) return;
  switch (at.what) {
    case 'captive':
      if (at.ready) rescue(w, at.id);
      break;
    case 'chest': {
      if (!at.ready) return;
      const c = zoneOf(w).chests.find((o) => o.id === at.id)!;
      setFlag(w, `chest:${at.id}`);
      emit(w, { e: 'chest', x: c.x, y: c.y });
      for (const o of w.players) give(w, o, c.loot);
      break;
    }
    case 'lever':
      setFlag(w, at.id);
      emit(w, { e: 'lever', x: p.x, y: p.y });
      break;
    case 'curio': {
      const c = zoneOf(w).curios!.find((o) => o.id === at.id)!;
      setFlag(w, `found:${at.id}`);
      emit(w, { e: 'curio', x: c.x, y: c.y, id: at.id });
      emit(w, { e: 'line', id: c.line });
      for (const o of w.players) give(w, o, c.loot);
      break;
    }
    case 'npc':
      emit(w, { e: 'talk', who: p.id, npc: at.id });
      break;
    case 'exit':
      if (at.locked) break;
      if (at.to === 'trunk') {
        embark(w);
        break;
      }
      // Only the third keeper's door leads home with the voyage finished.
      if (isVoyage(w.zone) && !isVoyage(at.to) && at.needed) finishVoyage(w);
      enterZone(w, at.to, at.lamp);
      break;
    case 'lamp':
      rest(w, p, at.id);
      break;
  }
}

function useItem(w: World, p: Player): void {
  const held = w.bags.get(p.id)!;
  const id = p.item;
  if (!id) return;
  held.bag.items[id] = Math.max(0, (held.bag.items[id] ?? 0) - 1);
  held.rev++;
  emit(w, { e: 'use', x: p.x, y: p.y, who: p.id });
  if (id === 'pepper') shoot(w, p, 'bomb', 520, 58 * p.mods.power, 16, 34);
  if (id === 'starch') p.starch = 25 * 60;
  if (id === 'sugar') p.sugar = 20 * 60;
  if (id === 'patchkit') addHazard(w, { kind: 'mend', x: p.x, y: p.y, r: 150, life: 480 });
}

/** Secrets give way to a good smack. */
function crackWalls(w: World, p: Player): void {
  if (p.state !== 'attack' && p.state !== 'heavy') return;
  const s = swingOf(p);
  if (p.t !== s.windup) return;
  for (const c of zoneOf(w).switches) {
    if (c.kind !== 'crack' || has(w, c.sets)) continue;
    if (!inArc(p.x, p.y, Math.atan2(p.dy, p.dx), (s.range || 160) + 20, 0.9, c.x, c.y, 40)) continue;
    setFlag(w, c.sets);
    emit(w, { e: 'reveal', x: c.x, y: c.y });
  }
}

/** The practice dummy puts up with a great deal, but not with everything. */
function tryPatience(w: World): void {
  const d = w.enemies.find((e) => e.kind === 'dummy');
  if (!d || has(w, 'egg:dummy')) return;
  if (d.mem.fed >= PATIENCE[0] && !has(w, 'egg:warned')) {
    setFlag(w, 'egg:warned');
    emit(w, { e: 'line', id: 'enough_warns' });
  }
  if (d.mem.fed < PATIENCE[1]) return;
  w.enemies = w.enemies.filter((e) => e !== d);
  emit(w, { e: 'poof', x: d.x, y: d.y });
  emit(w, { e: 'reveal', x: 640, y: 90 });
  emit(w, { e: 'line', id: 'enough_storms' });
  setFlag(w, 'egg:dummy');
}

/** Co-op signature: two players holding Thread pull a taut line that trips whatever it crosses. */
export function* tautThreads(players: Player[]): Generator<[Player, Player]> {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i]!;
      const b = players[j]!;
      if (a.state !== 'thread' || b.state !== 'thread') continue;
      if (dist(a.x, a.y, b.x, b.y) <= PLAYER.thread.range * (a.mods.thread > 1 || b.mods.thread > 1 ? 1.25 : 1)) yield [a, b];
    }
  }
}

function stepThreads(w: World): void {
  for (const e of w.enemies) if (e.bound > 0) e.bound--;
  for (const [a, b] of tautThreads(w.players)) {
    const bite = Math.max(a.mods.thread, b.mods.thread);
    for (const e of w.enemies) {
      if (!isTargetable(e) || segmentDistance(e.x, e.y, a.x, a.y, b.x, b.y) > e.radius + 6) continue;
      if (isBoss(e)) {
        snareBoss(w, e, BOSSES[e.kind as BossKind], PLAYER.thread.poise * bite);
      } else {
        e.bound = 8;
        if (w.tick % 12 === 0) damageEnemy(w, e, PLAYER.thread.damage * bite, 8, a);
      }
    }
  }
}

function stepHelp(w: World): void {
  for (const p of w.players) {
    if (p.state !== 'down' && p.state !== 'pinned') continue;
    const medics = w.players.filter((o) => o.state === 'free' && o.prevButtons & Btn.Interact && dist(o.x, o.y, p.x, p.y) < PLAYER.revive.range);
    if (p.state === 'pinned') {
      p.struggle += medics.length * PLAYER.struggle.help;
      if (p.t % 30 === 29) {
        p.hp = Math.max(1, p.hp - pinDamage(w));
        emit(w, { e: 'ouch', x: p.x, y: p.y, n: pinDamage(w), who: p.id });
      }
      if (p.struggle >= struggleNeeded(w.players.filter(isStanding).length)) {
        setState(p, 'free');
        p.iframes = 40;
        emit(w, { e: 'freed', x: p.x, y: p.y, who: p.id });
      }
      continue;
    }
    p.revive = medics.length ? p.revive + medics.reduce((s, o) => s + o.mods.revive, 0) : Math.max(0, p.revive - 0.5);
    if (!medics.length) p.bleed--;
    if (p.revive >= PLAYER.revive.ticks) {
      setState(p, 'free');
      p.hp = Math.round(p.mods.hp * PLAYER.revive.hp);
      p.iframes = 80;
      p.revive = 0;
      emit(w, { e: 'revived', x: p.x, y: p.y, who: p.id });
    } else if (p.bleed <= 0) {
      setState(p, 'dead');
    }
  }
}

function stepHazards(w: World): void {
  w.hazards = w.hazards.filter((h) => {
    if (h.delay > 0) {
      if (--h.delay === 0 && (h.kind === 'blast' || h.kind === 'seam')) emit(w, { e: 'boom', x: (h.x + h.x2) / 2, y: (h.y + h.y2) / 2 });
      return true;
    }
    h.life--;
    const inside = (o: { x: number; y: number }, r: number) => segmentDistance(o.x, o.y, h.x, h.y, h.x2, h.y2) < h.r + r;
    if (h.kind === 'mend') {
      if (h.life % 9 === 0) for (const p of w.players) if (isStanding(p) && inside(p, 0)) p.hp = Math.min(p.mods.hp, p.hp + 1);
      return h.life > 0;
    }
    if (h.kind === 'ember') {
      if (h.life % 20 === 0) for (const e of w.enemies) if (isTargetable(e) && inside(e, e.radius)) damageEnemy(w, e, h.damage, 2, null);
      return h.life > 0;
    }
    const lingering = h.kind === 'fire' || h.kind === 'puddle';
    if (h.life % 34 === 0) h.struck = [];
    for (const p of w.players) {
      if (!isStanding(p) || h.struck.includes(p.id) || !inside(p, PLAYER.radius * 0.4)) continue;
      const from = h.x === h.x2 && h.y === h.y2 ? { x: h.x, y: h.y } : { x: p.x, y: p.y };
      if (hitPlayer(w, p, { damage: h.damage, knock: lingering ? 60 : 320, ...from, parryable: false, enemy: 0, dull: lingering })) h.struck.push(p.id);
    }
    return h.life > 0;
  });
}

function stepFight(w: World): void {
  if (w.fight === 'active' || w.wipe) return;
  for (const a of zoneOf(w).arenas) {
    const boss = w.enemies.find((e) => e.kind === a.id && e.hp > 0);
    if (!boss || !w.players.some((p) => isStanding(p) && dist(p.x, p.y, a.x, a.y) < a.r - 50)) continue;
    const extra = w.players.length - 1;
    w.fight = 'active';
    w.arena = a.id;
    boss.maxHp = Math.round(boss.maxHp * (1 + SCALE.bossHp * extra));
    boss.hp = boss.maxHp;
    boss.poise = boss.maxPoise = Math.round(BOSSES[a.id].poise * (1 + SCALE.poise * extra));
    setEnemy(boss, 'wake');
    // Whoever followed you in goes home: a boss fight is between you and the boss.
    for (const m of w.enemies) {
      if (isBoss(m) || m.hp <= 0) continue;
      m.mem.vz = m.mem.sx = m.mem.sy = 0;
      if (m.state !== 'sleep') emit(w, { e: 'poof', x: m.x, y: m.y });
      Object.assign(m, { x: m.homeX, y: m.homeY, z: 0, target: 0 });
      setEnemy(m, 'sleep');
    }
    w.projectiles = [];
    emit(w, { e: 'fight', boss: a.id });
    emit(w, { e: 'line', id: `${a.id}_intro` });
    return;
  }
}

function reap(w: World): void {
  for (const e of w.enemies) {
    if (e.hp > 0 || e.state === 'dead') continue;
    setEnemy(e, 'dead');
    emit(w, { e: 'poof', x: e.x, y: e.y });
    const rate = DIFFICULTY[w.difficulty].buttons * (1 + 0.5 * w.loop);
    for (const p of w.players) {
      if (!p.mods.feast || !isStanding(p) || dist(p.x, p.y, e.x, e.y) > 420) continue;
      p.hp = Math.min(p.mods.hp, p.hp + Math.round(p.mods.heal * p.mods.feast));
      p.stamina = Math.min(p.mods.stamina, p.stamina + p.mods.stamina * p.mods.feast * 2);
    }
    if (!isBoss(e)) {
      if (e.mem.minion) continue;
      // Full bounty for everyone, rolled separately: co-op should never mean competing for loot.
      for (const p of w.players) {
        p.buttons += Math.round(MOBS[e.kind as MobKind].buttons * (isVoyage(w.zone) ? STOP_DEPTH[stopOf(w.zone)]!.mobs[0] : (DEPTH[w.zone]?.[0] ?? 1)) * rate * p.mods.greed);
        const roll = random(w) / p.mods.luck;
        if (roll < 0.035) give(w, p, { wax: 1 });
        else if (roll < 0.13) give(w, p, { item: ITEM_IDS[Math.floor(random(w) * ITEM_IDS.length)]! });
      }
      continue;
    }
    e.z = 0;
    const kind = e.kind as BossKind;
    w.fight = 'none';
    w.arena = '';
    w.projectiles = w.projectiles.filter((b) => b.owner);
    w.rings = [];
    w.rites = [];
    w.wind = { x: 0, y: 0 };
    w.hazards = w.hazards.filter((h) => h.kind === 'mend');
    for (const m of w.enemies) if (m.mem.minion) m.hp = 0;
    setFlag(w, `boss:${kind}`);
    if (isVoyage(w.zone)) setFlag(w, `run:${kind}`);
    for (const p of w.players) {
      if (!isStanding(p) || p.state === 'pinned') {
        setState(p, 'free');
        p.hp = Math.max(p.hp, Math.round(p.mods.hp * PLAYER.revive.hp));
        p.iframes = 80;
      }
      give(w, p, { ...PRIZES[kind], buttons: BOSSES[kind].buttons * rate });
    }
    if (isVoyage(w.zone)) offerTrims(w);
    emit(w, { e: 'victory', boss: kind });
    if (LINES[`${kind}_end`]) emit(w, { e: 'line', id: `${kind}_end` });
    if (kind === 'biglint' && !has(w, 'out')) {
      setFlag(w, 'out');
      emit(w, { e: 'line', id: 'wake3' });
    }
    const spoils = SPOILS[kind];
    if (spoils) {
      setFlag(w, spoils.flag);
      w.next = { id: kind === 'stitcher' && has(w, 'thread:silver') ? 'truth' : spoils.scene, in: 330 };
    }
  }
  w.enemies = w.enemies.filter((e) => e.state !== 'dead' || isBoss(e) || e.t < 1);
}

function stepWipe(w: World): void {
  if (!w.players.length || w.players.some(isStanding)) {
    w.wipe = 0;
    return;
  }
  if (w.wipe++ === 0) {
    emit(w, { e: 'wipe' });
    if (w.arena && !BOSSES[w.arena as BossKind].mini) emit(w, { e: 'line', id: `${w.arena}_win` });
  }
  if (w.wipe < WIPE_TICKS) return;
  w.wipe = 0;
  if (isVoyage(w.zone)) {
    // Losing the voyage is the price here, so buttons come home with you.
    for (const p of w.players) restore(p);
    emit(w, { e: 'voyage', how: 'lost' });
    return enterZone(w, 'box', 'box');
  }
  // Souls tax: drop everything where you fell. Fail to fetch it and the old pile is gone.
  w.graves = w.players.filter((p) => p.buttons > 0).map((p) => ({ id: w.nextId++, player: p.id, zone: w.zone, x: p.x, y: p.y, amount: p.buttons }));
  for (const p of w.players) {
    p.buttons = 0;
    restore(p);
  }
  enterZone(w, lampAt(w.lamp).zone, w.lamp);
}

function stepScene(w: World, inputs: Map<number, PlayerInput[]>): void {
  const s = w.scene!;
  s.t++;
  for (const p of w.players) {
    for (const input of inputs.get(p.id) ?? []) {
      if (idlePlayer(p, input) & (Btn.Dodge | Btn.Interact) && s.t > 30 && !s.votes.includes(p.id)) s.votes.push(p.id);
    }
  }
  if (!w.players.length || (s.t < sceneTicks(s.id) && !w.players.every((p) => s.votes.includes(p.id)))) return;
  w.scene = null;
  // Only now: anyone who leaves in the middle gets it from the top next time.
  setFlag(w, `seen:${s.id}`);
  if (s.id === 'intro') for (const id of ['wake1', 'wake2']) emit(w, { e: 'line', id });
  if (s.id === 'truth') setFlag(w, 'truth');
  if (s.id === 'ending' || s.id === 'truth') nextLoop(w);
}

/**
 * Advance the world one tick. A player may have 0..n inputs queued: the server feeds however
 * many arrived, and each one moves that player exactly one step, matching their prediction.
 */
export function stepWorld(w: World, inputs: Map<number, PlayerInput[]>): void {
  w.tick++;
  if (w.scene) return stepScene(w, inputs);
  if (w.next && --w.next.in <= 0) {
    const { id } = w.next;
    w.next = null;
    return startScene(w, id);
  }

  const env = envOf(w);
  const zone = w.zone;
  for (const p of w.players) {
    for (const input of inputs.get(p.id) ?? []) {
      const before = p.prevButtons;
      stepPlayer(p, input, env);
      resolveSwing(w, p);
      crackWalls(w, p);
      if (p.state === 'item' && p.t === PLAYER.item.at) useItem(w, p);
      if ((p.state === 'free' || p.state === 'sprint') && input.buttons & ~before & Btn.Interact) interact(w, p);
      // Someone opened a door: everyone has moved, so this tick's leftovers no longer apply.
      if (w.zone !== zone || w.scene) return;
    }
    stepPending(w, p);
  }

  w.wind = { x: 0, y: 0 };
  const z = zoneOf(w);
  if (w.fight !== 'active' && !w.wipe) WEATHER[z.theme]?.(w);
  stepThreads(w);
  const arena = arenaOf(w);
  for (const e of [...w.enemies]) {
    if (e.hp <= 0) e.t++;
    else if (!isBoss(e)) {
      if (w.fight !== 'active' || e.mem.minion) stepMob(w, e, z);
    }
    else if (arena && e.kind === w.arena) stepBoss(w, e, BOSSES[e.kind as BossKind], arena);
  }
  w.rites = w.rites.filter((r) => stepRite(w, r));
  w.projectiles = w.projectiles.filter((b) => {
    if (!stepProjectile(w, b)) return false;
    if (!arena || b.owner || dist(b.x, b.y, arena.x, arena.y) < arena.r - b.r) return true;
    if (b.bounce <= 0) return dist(b.x, b.y, arena.x, arena.y) < arena.r + 260;
    // Bounce off the rim.
    const nx = (b.x - arena.x) / arena.r;
    const ny = (b.y - arena.y) / arena.r;
    const dot = b.vx * nx + b.vy * ny;
    if (dot > 0) {
      b.bounce--;
      b.vx -= 2 * dot * nx;
      b.vy -= 2 * dot * ny;
    }
    return true;
  });

  w.rings = w.rings.filter((r) => {
    if (r.delay > 0) {
      r.delay--;
      return true;
    }
    r.r += r.speed * DT;
    for (const p of w.players) {
      if (r.struck.includes(p.id) || isInvulnerable(p)) continue;
      if (Math.abs(dist(p.x, p.y, r.x, r.y) - r.r) > 20) continue;
      if (hitPlayer(w, p, { damage: r.damage, knock: 300, x: r.x, y: r.y, parryable: false, enemy: 0 })) r.struck.push(p.id);
    }
    return r.r < r.max;
  });
  stepHazards(w);

  w.graves = w.graves.filter((g) => {
    const p = w.players.find((o) => o.id === g.player);
    if (!p || g.zone !== w.zone || !isStanding(p) || dist(p.x, p.y, g.x, g.y) > 45) return true;
    p.buttons += g.amount;
    emit(w, { e: 'pickup', x: g.x, y: g.y });
    return false;
  });

  stepHelp(w);
  tryPatience(w);
  reap(w);
  stepFight(w);
  stepWipe(w);
}
