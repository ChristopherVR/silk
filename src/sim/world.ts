import { ALLIES, ALLY_IDS, favours, type AllyId } from './allies.ts';
import { addHazard, damageEnemy, emit, enemyPower, isTargetable, random, face, menace, resolveSwing, setEnemy, shoot, stepProjectile } from './combat.ts';
import { isBoss } from './enemies/cast.ts';
import {
  CHARM_SLOTS, DIFFICULTY, ITEM_IDS, MAX_ITEM, MAX_STAT, MAX_WEAPON, PLAYER, SCALE, SHOP, TRIM_IDS, TRIM_MAX, WEAPONS, derive, levelCost, swingOf, waxCost, waxFee,
} from './data.ts';
import { pinDamage, snareBoss, stepBoss, stepRite } from './enemies/bosses/fight.ts';
import { onSummon } from './enemies/bosses/moves.ts';
import { BOSSES } from './enemies/bosses/index.ts';
import { MOBS } from './enemies/mobs/index.ts';
import { dist, inArc, segmentDistance } from './math.ts';
import { patchFlag, patchOf, sewn, withPatches } from './patches.ts';
import { feedPuzzles, freshPuzzles, hitPuzzles, puzzleFlag, stepPuzzles, type Puzzle } from './puzzles.ts';
import { MAX_PAST, isAway, remember } from './threats.ts';
import { createPlayer, idlePlayer, isStanding, setState, stepPlayer, type PlayerEnv } from './player.ts';
import { BODY, STAGE, standAt, within } from './stage.ts';
import { SNAG_HEAL, freshSnags, snagFlag, snagPrize, snip, stepSnags, type Guard, type Snag } from './snags.ts';
import { LINES, WAKE_LINES, canSkip, lineTicks, sceneTicks } from './story.ts';
import { TRAP_WARN, rideAt, trapDue } from './terrain.ts';
import { PLACES, STOP_DEPTH, isPassing, isVoyage, setSail, stopOf, type Place } from './voyage.ts';
import {
  Btn, DT, MAX_PLAYERS, type Act, type BossKind, type Campaign, type Enemy, type EnemyKind, type MobKind, type Player, type PlayerInput, type Profile, type World,
} from './types.ts';
import { LAMPS, START, ZONES, confine, curioAt, exitsOf, gustAt, isOpen, lampAt, openMask, stands, zoneById, type Curio, type Loot, type Zone } from './zone.ts';

export const LAMP_RANGE = 125;
export const REACH = 88;
const WIPE_TICKS = 260;

/** How many blows the practice dummy will put up with in one visit: a warning, then the last straw. */
export const PATIENCE = [20, 50] as const;
export const zoneOf = (w: { zone: string }): Zone => zoneById(w.zone)!;
export const arenaOf = (w: { zone: string; arena: string }) => zoneOf(w).arenas.find((a) => a.id === w.arena) ?? null;

/** Someone on the far side of a moving bridge can still follow a friend into
 * a sealed ring. This is strictly one-way, and never moves the other players. */
export function joinRing(w: Pick<World, 'zone' | 'fight' | 'arena'>, p: Player) {
  if (w.fight !== 'active' || p.inArena || !isStanding(p) || zoneOf(w).stage) return null;
  const ring = arenaOf(w);
  return ring && dist(p.x, p.y, ring.x, ring.y) >= ring.r - 50 ? ring : null;
}
export const struggleNeeded = (standing: number) => (standing > 1 ? PLAYER.struggle.party : PLAYER.struggle.solo);

/** Same inputs on server and client, so prediction agrees. */
export const envOf = (w: Pick<World, 'tick' | 'zone' | 'arena' | 'open' | 'fight' | 'wind' | 'players'>): PlayerEnv => ({
  tick: w.tick, zone: zoneOf(w), open: w.open, sealed: w.fight === 'active' ? arenaOf(w) : null, wind: w.wind,
  struggle: struggleNeeded(w.players.filter(isStanding).length),
});

const has = (w: World, flag: string) => w.flags.includes(flag);
function setFlag(w: World, flag: string): void {
  if (has(w, flag)) return;
  w.flags.push(flag);
  w.open = openMask(zoneOf(w), w.flags);
  // The way opens, and whoever was behind it is there to be met.
  if (zoneOf(w).arenas.some((a) => a.needs === flag)) stock(w);
}
const depthOf = (w: World) => zoneOf(w).depth ?? [1, 1];

/** Whoever is still sewn up here. */
export const captivesOf = (w: Pick<World, 'zone' | 'flags'>) => zoneOf(w).captives.filter((c) => !w.flags.includes(`ally:${c.id}`));
/** Whoever is about: some only once they have been freed. */
export const npcsOf = (w: Pick<World, 'zone' | 'flags'>) => zoneOf(w).npcs.filter((n) => !n.needs || w.flags.includes(n.needs));

/** Odd things that are here to be looked at. */
export const curiosOf = (w: Pick<World, 'zone' | 'flags'>): Curio[] =>
  (zoneOf(w).curios ?? []).filter((c) => (!c.needs || w.flags.includes(c.needs)) && !(c.takes && w.flags.includes(`curio:${c.id}`)));
/** A guarded chest minds the regulars about it. A boss in its own ring is minding its own business. */
export const isGuarded = (enemies: { kind: string; hp: number; x: number; y: number }[], c: { x: number; y: number; guard?: boolean }) =>
  !!c.guard && enemies.some((e) => e.hp > 0 && !isBoss(e) && dist(e.x, e.y, c.x, c.y) < 1100);

/** What stands within reach, most urgent first. The client uses it for prompts, the server to act. */
export type Spot =
  | { what: 'captive'; id: AllyId; ready: boolean } | { what: 'chest'; id: string; ready: boolean; locked?: string } | { what: 'lever'; id: string } | { what: 'npc'; id: string } | { what: 'curio'; id: string }
  | { what: 'exit'; to: string; lamp?: string; label: string; needed: boolean; locked?: string } | { what: 'lamp'; id: string };
export function spotNear(w: Pick<World, 'zone' | 'flags' | 'fight'> & { enemies: { kind: string; hp: number; x: number; y: number }[] }, p: { x: number; y: number }): Spot | null {
  if (w.fight === 'active') return null;
  const z = zoneOf(w);
  const near = (o: { x: number; y: number }, r = REACH) => dist(o.x, o.y, p.x, p.y) < r;
  const bound = captivesOf(w).find((c) => near(c, 105));
  if (bound) return { what: 'captive', id: bound.id, ready: w.flags.includes(`${isVoyage(w.zone) ? 'run' : 'boss'}:${bound.guard}`) };
  const chest = z.chests.find((c) => near(c) && !w.flags.includes(`chest:${c.id}`));
  if (chest) {
    if (chest.needs?.some((f) => !w.flags.includes(f))) return { what: 'chest', id: chest.id, ready: false, locked: chest.locked ?? 'Shut.' };
    return { what: 'chest', id: chest.id, ready: !isGuarded(w.enemies, chest) };
  }
  const lever = z.switches.find((s) => s.kind === 'lever' && near(s) && !w.flags.includes(s.sets));
  if (lever) return { what: 'lever', id: lever.sets };
  const npc = npcsOf(w).find((n) => near(n, 100));
  if (npc) return { what: 'npc', id: npc.id };
  const exit = exitsOf(z, w.flags).find((e) => near(e, 80));
  if (exit) {
    const barred = exit.needs && !exit.needs.every((f) => w.flags.includes(f));
    return { what: 'exit', to: exit.to, label: exit.label, needed: !!exit.needs, ...(exit.lamp ? { lamp: exit.lamp } : {}), ...(barred ? { locked: exit.locked ?? 'Shut.' } : {}) };
  }
  const curio = curiosOf(w).find((c) => near(curioAt(c, w.flags), 80));
  if (curio) return { what: 'curio', id: curio.id };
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
  const [thick, sharp] = base ?? (boss ? [1, 1] : depthOf(w));
  const tough = thick * (boss ? SCALE.heft : 1) * (1 + 0.16 * grown);
  const hurt = (boss ? boss.power : 1) * sharp * (1 + 0.07 * grown);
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
    if (has(w, `${beaten}:${a.id}`) || !isOpen(a, w.flags) || w.enemies.some((e) => e.kind === a.id)) continue;
    // On a stage a ring's y is the boards.
    w.enemies.push(createEnemy(w, a.id, a.x, a.y - (z.stage ? BOSSES[a.id].radius : a.r * 0.25)));
  }
}

function populate(w: World): void {
  const z = zoneOf(w);
  w.snags = freshSnags(z);
  const crowd = 1 + SCALE.mobHp * Math.max(0, w.players.length - 1);
  // The dummy steps out of the hub between losing its temper and getting over it.
  const sulking = has(w, 'egg:dummy') && !has(w, 'boss:enough');
  w.enemies = z.mobs.filter((s) => s.kind !== 'dummy' || !sulking).map((s) => {
    const e = createEnemy(w, s.kind, s.x, s.y);
    e.hp = e.maxHp = Math.round(e.maxHp * crowd);
    if (s.walk) e.mem.walk = { ...s.walk, out: true };
    return e;
  });
  stock(w);
  w.fight = 'none';
  w.arena = '';
  clearFloor(w);
}

function solve(w: World, p: Puzzle): void {
  if (has(w, puzzleFlag(p))) return;
  setFlag(w, puzzleFlag(p));
  emit(w, { e: 'solved', ...p.gate });
}

export const newCampaign = (): Campaign => ({ flags: [], loop: 0, difficulty: 'snug', lamp: START });

export function createWorld(seed: number, c: Campaign = newCampaign()): World {
  // The story opens with its prologue, and always in the same place.
  const last = lampAt(c.flags.includes('seen:intro') ? c.lamp : START);
  // They may have rested somewhere that is no longer part of the house.
  const lamp = stands(ZONES[last.zone], c.flags) ? last : lampAt('box');
  const w: World = {
    tick: 0, rng: seed | 0, nextId: 1, zone: lamp.zone, players: [], bags: new Map(), enemies: [], projectiles: [], rings: [], hazards: [], rites: [], graves: [],
    wind: { x: 0, y: 0 }, fight: 'none', arena: '', flags: [...c.flags], puzzles: [], snags: [], open: 0, loop: c.loop, difficulty: c.difficulty, lamp: lamp.id,
    scene: null, next: null, replies: [], wipe: 0, events: [], threats: [], nextThreat: 1, by: null,
  };
  // Older stories had no captives. A modern player can finish the court and
  // save before rescuing either friend or reaching the Patchwork.
  if (!has(w, 'seen:quilt') && !has(w, 'seen:audience')) {
    for (const id of ALLY_IDS) if (has(w, `boss:${ALLIES[id].guard}`)) setFlag(w, `ally:${id}`);
  }
  // Or before it began in the drawer: they have long since found the way out, and Auntie Specs.
  if (has(w, 'lamp:box') && !has(w, 'out')) w.flags.push('out', 'home');
  // What has been found used to be kept under another name.
  w.flags = withPatches(w.flags.map((f) => f.replace(/^found:/, 'curio:')));
  w.open = openMask(zoneOf(w), w.flags);
  w.puzzles = freshPuzzles(zoneOf(w));
  setFlag(w, `lamp:${lamp.id}`);
  populate(w);
  if (!has(w, 'seen:intro')) startScene(w, 'intro');
  return w;
}

export const campaignOf = (w: World): Campaign => ({ flags: [...w.flags], loop: w.loop, difficulty: w.difficulty, lamp: w.lamp });

// Two either side of the light, the outer pair half a step farther back.
// Keep everybody within reach of the lamp's upgrade menu.
const SEATS = [[-60, 80], [80, -60], [-173, 57], [57, -173]] as const;
const STOOLS = [-60, 60, -140, 140] as const;
function sendTo(w: World, p: Player, lampId: string): void {
  const z = zoneOf(w);
  const { lamps, stage } = z;
  const l = lamps.find((o) => o.id === lampId) ?? lamps[0]!;
  const [dx, dy] = SEATS[p.slot]!;
  [p.x, p.y] = stage ? standAt(stage, l.x + STOOLS[p.slot]!, l.y)
    : confine(z, l.x + dx, l.y + dy, PLAYER.radius, w.open, null);
  [p.dx, p.dy] = stage || dx > dy ? [1, 0] : [0, 1];
  p.tx = 1;
  p.sx = p.sy = p.air = p.leap = 0;
  [p.safeX, p.safeY] = [p.x, p.y];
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
  w.puzzles = freshPuzzles(zoneOf(w));
  populate(w);
  w.threats = [];
  for (const p of w.players) {
    if (!isStanding(p)) restore(p);
    setState(p, 'free');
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

/** What a finished story leaves in the house: friends, lamps, the scrapbook. */
export const LASTING = /^(seen:intro|seen:quilt|seen:audience|seen:ending|out$|home$|lamp:|ally:|ended|truth|curio:|book:|patch:|pack:)/;

/** The story starts over, tighter. Gear, levels, lamps, friends and the scrapbook stay. */
function nextLoop(w: World): void {
  w.loop++;
  w.flags = w.flags.filter((f) => LASTING.test(f));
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

export const bossesBeaten = (flags: string[]) => Object.keys(BOSSES).filter((b) => BOSSES[b as BossKind].spoils && flags.includes(`boss:${b}`)).length;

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
      if (!s || !stands(s, w.flags) || !beside('penny') || p.buttons < s.price || bossesBeaten(w.flags) < s.after) return false;
      if (s.kind === 'weapon' && bag.weapons[s.id as keyof typeof WEAPONS] !== undefined) return false;
      if (s.kind === 'charm' && (bag.charms as string[]).includes(s.id)) return false;
      if (s.kind === 'item' && (bag.items[s.id as (typeof ITEM_IDS)[number]] ?? 0) >= MAX_ITEM) return false;
      p.buttons -= s.price;
      give(w, p, s.kind === 'wax' ? { wax: 1 } : { [s.kind]: s.id });
      return true;
    }
    case 'travel': {
      const lamp = LAMPS.find((l) => l.id === act.id);
      if (!lamp || !lit || !has(w, `lamp:${lamp.id}`) || !stands(ZONES[lamp.zone], w.flags) || lamp.id === lit.id) return false;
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
  if (w.next) w.replies.push(`${id}_free`);
  else emit(w, { e: 'line', id: `${id}_free` });
}

function interact(w: World, p: Player): void {
  if (w.players.some((o) => o !== p && (o.state === 'down' || o.state === 'pinned') && dist(o.x, o.y, p.x, p.y) < PLAYER.revive.range)) return;
  const ring = joinRing(w, p);
  if (ring) {
    const d = dist(p.x, p.y, ring.x, ring.y);
    const k = Math.max(0, ring.r - 128) / Math.max(1, d);
    emit(w, { e: 'poof', x: p.x, y: p.y });
    p.x = p.safeX = ring.x + (p.x - ring.x) * k;
    p.y = p.safeY = ring.y + (p.y - ring.y) * k;
    p.kx = p.ky = p.sx = p.sy = 0;
    p.inArena = true;
    p.iframes = Math.max(p.iframes, 60);
    emit(w, { e: 'whoosh', x: p.x, y: p.y });
    return;
  }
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
    case 'npc':
      if (at.id === 'specs') setFlag(w, 'seen:specs');
      emit(w, { e: 'talk', who: p.id, npc: at.id });
      break;
    case 'curio': {
      const first = !has(w, `curio:${at.id}`);
      const c = zoneOf(w).curios!.find((o) => o.id === at.id)!;
      const { x, y } = curioAt(c, w.flags);
      if (first) {
        setFlag(w, `curio:${at.id}`);
        if (c.loot) for (const o of w.players) give(w, o, c.loot);
      }
      emit(w, { e: 'curio', x, y, who: p.id, id: at.id, first });
      if (c.line) emit(w, { e: 'line', id: c.line });
      break;
    }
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

/** On a stage: what jumping sounds like, and the needle a light attack flicks, so that whatever is up in the flies can be reached. */
export function footlights(w: World, p: Player, air: number): void {
  if (air < STAGE.coyote && p.air > air + 1 && p.sy < 0) emit(w, { e: 'hop', x: p.x, y: p.y + BODY, who: p.id });
  if (air > 10 && !p.air && p.state !== 'fall') emit(w, { e: 'land', x: p.x, y: p.y + BODY, who: p.id });
  if (p.state !== 'attack' || p.art) return;
  const s = swingOf(p);
  if (s.shot || p.t !== s.windup) return;
  const { damage, speed, life } = STAGE.needle;
  shoot(w, p, 'spark', speed, s.damage * damage, 13, life, 0, 'light');
}

/** Secrets give way to a good smack, and puzzle parts ring. */
function smack(w: World, p: Player): void {
  if (p.state !== 'attack' && p.state !== 'heavy') return;
  const s = swingOf(p);
  if (p.t !== s.windup) return;
  snip(w, zoneOf(w), (q) => inArc(p.x, p.y, Math.atan2(p.dy, p.dx), s.range || 160, Math.max(0.9, s.half), q.x, q.y, 46));
  if (w.fight !== 'active') hitPuzzles(w, zoneOf(w), { x: p.x, y: p.y, a: Math.atan2(p.dy, p.dx), range: (s.range || 160) + 20 }).forEach((q) => solve(w, q));
  for (const c of zoneOf(w).switches) {
    if (c.kind === 'lever' || has(w, c.sets)) continue;
    if (!inArc(p.x, p.y, Math.atan2(p.dy, p.dx), (s.range || 160) + 20, 0.9, c.x, c.y, 40)) continue;
    setFlag(w, c.sets);
    emit(w, { e: c.kind === 'wick' ? 'lit' : 'reveal', x: c.x, y: c.y });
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

export const threadRange = (a: Player, b: Player) => PLAYER.thread.range * (a.mods.thread > 1 || b.mods.thread > 1 ? 1.25 : 1);

/** Co-op signature: two players holding Thread pull a taut line that trips whatever it crosses. */
export function* tautThreads(players: Player[]): Generator<[Player, Player]> {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i]!;
      const b = players[j]!;
      if (a.state !== 'thread' || b.state !== 'thread') continue;
      if (dist(a.x, a.y, b.x, b.y) <= threadRange(a, b)) yield [a, b];
    }
  }
}

function stepThreads(w: World): void {
  for (const e of w.enemies) if (e.bound > 0) e.bound--;
  for (const [a, b] of tautThreads(w.players)) {
    const bite = Math.max(a.mods.thread, b.mods.thread);
    snip(w, zoneOf(w), (q) => segmentDistance(q.x, q.y, a.x, a.y, b.x, b.y) < 38);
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
    if (h.trap && h.life % 40 === 8) for (const e of w.enemies) if (!isBoss(e) && isTargetable(e) && inside(e, e.radius * 0.5)) damageEnemy(w, e, 45, 60, null);
    const lingering = h.kind === 'fire' || h.kind === 'puddle';
    if (h.life % 34 === 0) h.struck = [];
    const { x, y, x2, y2 } = h;
    menace(w, { k: 'line', x, y, x2, y2, r: h.r + PLAYER.radius * 0.4 }, { damage: h.damage, knock: lingering ? 60 : 320, x, y, parryable: false, enemy: 0, dull: lingering, ...(x !== x2 || y !== y2 ? { seam: true } : {}) }, h.struck);
    return h.life > 0;
  });
}

/** Machinery, burners and falling ice. Whatever is too far off to be seen does not bother. */
function stepTraps(w: World, z: Zone): void {
  const [, hurt] = depthOf(w);
  const near = (x: number, y: number, r: number) => w.players.some((p) => dist(p.x, p.y, x, y) < r);
  for (const t of z.traps ?? []) {
    if (!trapDue(t, w.tick) || !near(t.x, t.y, 1700)) continue;
    const [kind, life, damage] = ({ press: ['blast', 9, 30], burner: ['fire', 110, 14], steam: ['steam', 80, 12], icicle: ['blast', 9, 22] } as const)[t.kind];
    addHazard(w, { kind, x: t.x, y: t.y, r: t.r, delay: TRAP_WARN, life, damage: damage * hurt * enemyPower(w), trap: t.kind });
  }
  for (const r of z.rides ?? []) {
    if (!r.hits) continue;
    const at = rideAt(r, w.tick);
    if (!near(at.x, at.y, 900)) continue;
    const loud = w.tick % 90 === 0;
    if (loud) emit(w, { e: 'honk', x: at.x, y: at.y });
    menace(w, { k: 'line', x: at.x, y: at.y, x2: at.x, y2: at.y, r: r.r }, { damage: r.hits * hurt * enemyPower(w), knock: 620, x: at.x, y: at.y, parryable: false, enemy: 0 }, null);
    for (const e of w.enemies) if (!isBoss(e) && isTargetable(e) && w.tick % 20 === 0 && dist(e.x, e.y, at.x, at.y) < r.r + e.radius) damageEnemy(w, e, 45, 60, null);
  }
}

function arrive(w: World, o: Guard): Enemy {
  const e = createEnemy(w, o.kind, o.x, o.y);
  e.mem.guard = true;
  e.hp = e.maxHp = Math.round(e.maxHp * (1 + SCALE.mobHp * Math.max(0, w.players.length - 1)));
  setEnemy(e, 'stalk');
  w.enemies.push(e);
  return e;
}

function undo(w: World, s: Snag, index: number, swift: boolean): void {
  setFlag(w, snagFlag(s));
  if (patchOf(w.zone) && sewn(zoneOf(w), w.flags)) setFlag(w, patchFlag(w.zone));
  const buttons = snagPrize(s, w.difficulty, w.loop, swift);
  for (const p of w.players) {
    p.buttons += buttons;
    if (isStanding(p)) p.hp = Math.min(p.mods.hp, p.hp + Math.round(p.mods.hp * SNAG_HEAL));
  }
  // A string can be picked up from either end, even by two players at once.
  const { x, y } = s.points.find((q) => w.players.some((p) => dist(p.x, p.y, q.x, q.y) < 130)) ?? s.points.at(-1)!;
  emit(w, { e: 'snag', x, y, index, buttons, swift });
}

function stepFight(w: World): void {
  if (w.fight === 'active' || w.wipe) return;
  for (const a of zoneOf(w).arenas) {
    const boss = w.enemies.find((e) => e.kind === a.id && e.hp > 0);
    if (!boss || !w.players.some((p) => isStanding(p) && within(zoneOf(w), a, p, zoneOf(w).stage ? 90 : 50))) continue;
    // Freeze the court before waking the Baron. His first attack needs the full tell
    // after the film, even if the last vote to skip came in during a roll.
    if (a.id === 'baron' && !has(w, 'seen:audience') && !has(w, 'ally:penny')) return startScene(w, 'audience');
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
    // Nobody is hit by something they have already seen the last of.
    w.threats = isBoss(e) ? [] : w.threats.filter((t) => t.hit.enemy !== e.id);
    emit(w, { e: 'poof', x: e.x, y: e.y, id: e.id });
    const rate = DIFFICULTY[w.difficulty].buttons * (1 + 0.5 * w.loop);
    for (const p of w.players) {
      if (!p.mods.feast || !isStanding(p) || dist(p.x, p.y, e.x, e.y) > 420) continue;
      p.hp = Math.min(p.mods.hp, p.hp + Math.round(p.mods.heal * p.mods.feast));
      p.stamina = Math.min(p.mods.stamina, p.stamina + p.mods.stamina * p.mods.feast * 2);
    }
    if (!isBoss(e)) {
      if (e.mem.minion) continue;
      feedPuzzles(w, zoneOf(w), e.kind, e.x, e.y).forEach((q) => solve(w, q));
      // Full bounty for everyone, rolled separately: co-op should never mean competing for loot.
      for (const p of w.players) {
        p.buttons += Math.round(MOBS[e.kind as MobKind].buttons * (isVoyage(w.zone) ? STOP_DEPTH[stopOf(w.zone)]!.mobs[0] : depthOf(w)[0] * SCALE.bounty) * rate * p.mods.greed);
        const roll = random(w) / p.mods.luck;
        if (roll < 0.018) give(w, p, { wax: 1 });
        else if (roll < 0.075) give(w, p, { item: ITEM_IDS[Math.floor(random(w) * ITEM_IDS.length)]! });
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
    // The scrapbook remembers across tellings of the story; the house does not.
    setFlag(w, `book:${kind}`);
    if (isVoyage(w.zone)) setFlag(w, `run:${kind}`);
    for (const p of w.players) {
      if (!isStanding(p) || p.state === 'pinned') {
        setState(p, 'free');
        p.hp = Math.max(p.hp, Math.round(p.mods.hp * PLAYER.revive.hp));
        p.iframes = 80;
      }
      give(w, p, { ...BOSSES[kind].prize, buttons: BOSSES[kind].buttons * rate });
    }
    if (isVoyage(w.zone)) offerTrims(w);
    emit(w, { e: 'victory', boss: kind });
    const { opens, spoils } = BOSSES[kind];
    if (!spoils && LINES[`${kind}_end`]) emit(w, { e: 'line', id: `${kind}_end` });
    if (opens && !has(w, opens.flag)) {
      setFlag(w, opens.flag);
      if (opens.line) emit(w, { e: 'line', id: opens.line });
    }
    if (spoils) {
      const { flag, scene } = spoils(w.flags);
      setFlag(w, flag);
      // Let the announcer finish. The keeper answers inside the scene.
      w.next = { id: scene, in: lineTicks('win1') + 8 };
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
  // Never somewhere that will have sailed away by the time they get back to it.
  const { stage } = zoneOf(w);
  for (const g of w.graves) [g.x, g.y] = stage ? standAt(stage, g.x, g.y + BODY - 4) : confine(zoneOf(w), g.x, g.y, 45, w.open, null);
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
      if (input.seen) p.seen = Math.max(p.seen, input.seen);
      if (idlePlayer(p, input) & (Btn.Dodge | Btn.Interact) && canSkip(s.t) && !s.votes.includes(p.id)) s.votes.push(p.id);
    }
  }
  if (!w.players.length || (s.t < sceneTicks(s.id) && !w.players.every((p) => s.votes.includes(p.id)))) return;
  w.scene = null;
  // Only now: anyone who leaves in the middle gets it from the top next time.
  setFlag(w, `seen:${s.id}`);
  for (const id of w.replies.splice(0)) emit(w, { e: 'line', id });
  if (s.id === 'intro') for (const id of WAKE_LINES) emit(w, { e: 'line', id });
  if (s.id === 'audience') stepFight(w);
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
      const { air } = p;
      stepPlayer(p, input, env);
      if (input.seen) {
        // Somebody far away: their blows land on what they were looking at, and so do the ones that land on them.
        const from = p.seen || input.seen - 1;
        p.seen = Math.max(from, input.seen);
        w.by = { own: p.id, seq: input.seq };
        resolveSwing(w, p);
        if (env.zone.stage) footlights(w, p, air);
        face(w, p, from, p.seen);
        w.by = null;
      } else {
        resolveSwing(w, p);
        if (env.zone.stage) footlights(w, p, air);
      }
      smack(w, p);
      if (p.t === 0 && p.state === 'fly') emit(w, { e: 'boing', x: p.x, y: p.y });
      if (p.t === 0 && (p.state === 'zip' || p.state === 'fall')) emit(w, { e: 'whoosh', x: p.x, y: p.y });
      if (p.state === 'item' && p.t === PLAYER.item.at) useItem(w, p);
      if ((p.state === 'free' || p.state === 'sprint') && input.buttons & ~before & Btn.Interact) interact(w, p);
      // Someone opened a door: everyone has moved, so this tick's leftovers no longer apply.
      if (w.zone !== zone || w.scene) return;
    }
    // Not saying what you have seen does not make you safe from it.
    if (isAway(p) && p.seen < w.tick - MAX_PAST) {
      face(w, p, p.seen, w.tick - MAX_PAST);
      p.seen = w.tick - MAX_PAST;
    }
  }

  const z = zoneOf(w);
  // The weather stays outside a fight: a boss brings its own.
  w.wind = w.fight === 'active' ? { x: 0, y: 0 } : gustAt(z, w.tick);
  if (w.fight !== 'active' && !w.wipe) {
    stepSnags(w, z, (o) => arrive(w, o), (s, i, swift) => undo(w, s, i, swift));
    stepTraps(w, z);
    PLACES[z.theme as Place]?.weather(w);
  }
  stepThreads(w);
  const arena = arenaOf(w);
  for (const e of [...w.enemies]) {
    if (e.hp <= 0) e.t++;
    else if (!isBoss(e)) {
      if (w.fight !== 'active' || e.mem.minion) MOBS[e.kind as MobKind].step(w, e, z);
    }
    else if (arena && e.kind === w.arena) stepBoss(w, e, BOSSES[e.kind as BossKind], arena);
  }
  w.rites = w.rites.filter((r) => stepRite(w, r));
  w.projectiles = w.projectiles.filter((b) => {
    if (!stepProjectile(w, b)) return false;
    if (z.stage) return !arena || (Math.abs(b.x - arena.x) < arena.r + 300 && b.y < arena.y + 260 && b.y > z.stage.top - 400);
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
    menace(w, { k: 'ring', x: r.x, y: r.y, r: r.r }, { damage: r.damage, knock: 300, x: r.x, y: r.y, parryable: false, enemy: 0 }, r.struck, { grows: r.speed * DT });
    return r.r < r.max;
  });
  stepHazards(w);

  w.graves = w.graves.filter((g) => {
    const p = w.players.find((o) => o.id === g.player);
    if (!p || g.zone !== w.zone || !isStanding(p) || dist(p.x, p.y, g.x, g.y) > 45) return true;
    p.buttons += g.amount;
    emit(w, { e: 'pickup', x: g.x, y: g.y, who: p.id, n: g.amount });
    return false;
  });

  stepHelp(w);
  if (w.fight !== 'active') stepPuzzles(w, z).forEach((q) => solve(w, q));
  tryPatience(w);
  reap(w);
  stepFight(w);
  stepWipe(w);
  remember(w);
}
