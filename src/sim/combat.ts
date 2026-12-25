import { DIFFICULTY, PLAYER, SCALE, WEAPONS, movesetOf, swingOf, verveBonus, wound } from './data.ts';
import { angleDiff, clamp, dist, inArc, normalize } from './math.ts';
import { STRAY_KINDS } from './strays.ts';
import { isInvulnerable, isParrying, isStanding, setState, zipLeg } from './player.ts';
import type { Enemy, GameEvent, Hazard, Hit, Player, Projectile, ShotKind, World } from './types.ts';

export const emit = (w: World, e: GameEvent) => void w.events.push(e);

/** mulberry32. All randomness goes through here so a world replays from its seed. */
export function random(w: { rng: number }): number {
  w.rng = (w.rng + 0x6d2b79f5) | 0;
  let t = w.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const setEnemy = (e: Enemy, state: Enemy['state'], move = e.move) => {
  e.state = state;
  e.move = move;
  e.t = 0;
};

const BIG = new Set<string>(['baron', 'mangle', 'kettle', 'jack', 'stitcher', 'mothking', 'biglint', 'snapper', 'marshal', 'crackjaw',
  'tusk', 'cayenne', 'octavo', 'flora', 'lune', 'slump', 'humps', 'pinch', 'stag', 'comet', ...STRAY_KINDS]);
export const isBoss = (e: { kind: string }) => BIG.has(e.kind);

export const isTargetable = (e: Enemy) =>
  e.state !== 'dead' && !(isBoss(e) && (e.state === 'sleep' || e.state === 'wake' || e.state === 'roar')) && (e.z < 40 || e.state === 'stagger') && e.z >= 0;

/** How much harder than baseline this world hits. */
export const enemyPower = (w: World) => DIFFICULTY[w.difficulty].damage * (1 + SCALE.loopDamage * w.loop);

// ---------------------------------------------------------------- floor effects

export function addHazard(w: World, h: Partial<Hazard> & Pick<Hazard, 'kind' | 'x' | 'y' | 'r'>): Hazard {
  const made: Hazard = { id: w.nextId++, x2: h.x, y2: h.y, delay: 0, warn: h.delay ?? 0, life: 10, damage: 0, struck: [], ...h };
  w.hazards.push(made);
  return made;
}

// ---------------------------------------------------------------- players hurt enemies

/** Everything that raises or lowers a player's blow. */
const might = (p: Player) =>
  p.mods.power * verveBonus(p, PLAYER.verve.damage) * (1 + (p.hp < p.mods.hp * 0.35 ? p.mods.desperate : 0) + (p.hp >= p.mods.hp ? p.mods.proud : 0));

export function damageEnemy(w: World, e: Enemy, damage: number, poise: number, by: Player | null): void {
  const crit = e.state === 'stagger' && isBoss(e);
  const dealt = Math.max(1, Math.round(damage * (crit ? 1.5 : 1)));
  // The practice dummy takes whatever you give it.
  e.hp = Math.max(e.kind === 'dummy' ? 1 : 0, e.hp - dealt);
  if (e.kind === 'dummy') {
    if (by) e.mem.fed++;
    if (e.state === 'sleep') e.t = 0;
  }
  if (by) {
    e.mem.threat[by.id] = (e.mem.threat[by.id] ?? 0) + dealt;
    by.meter = Math.min(100, by.meter + dealt * 0.09 * (WEAPONS[by.weapon].perk === 'charge' ? 2 : 1) * verveBonus(by, PLAYER.verve.meter));
  }
  emit(w, { e: 'hit', x: e.x, y: e.y, n: dealt, big: crit || dealt >= 35, id: e.id });
  if (e.hp > 0) damagePoise(w, e, poise * (by?.mods.poise ?? 1));
}

export function damagePoise(w: World, e: Enemy, poise: number): void {
  if (e.state === 'stagger' || e.state === 'roar' || e.state === 'wake' || e.state === 'dead') return;
  e.poise -= poise;
  e.poiseDelay = 150;
  if (e.poise > 0) return;
  e.poise = e.maxPoise;
  e.stun = isBoss(e) ? 190 : 40;
  e.z = 0;
  setEnemy(e, 'stagger');
  emit(w, { e: 'break', x: e.x, y: e.y });
}

/** A clothes-peg's jaws stop anything from the front unless it is off balance. */
function blocks(e: Enemy, fromX: number, fromY: number): boolean {
  if (e.kind !== 'peg' || e.state === 'stagger' || e.state === 'recover' || e.state === 'active') return false;
  const [nx, ny] = normalize(fromX - e.x, fromY - e.y);
  return nx * e.dx + ny * e.dy > 0.35;
}

/** One weapon hit, with block, charms and weapon perks applied. */
export function strikeEnemy(w: World, e: Enemy, p: Player, damage: number, poise: number, heavy: boolean): void {
  if (blocks(e, p.x, p.y)) {
    emit(w, { e: 'clank', x: e.x, y: e.y });
    damageEnemy(w, e, damage * 0.12, heavy ? poise : poise * 0.6, p);
    return;
  }
  let dealt = damage * might(p) * (e.z > 0 && !isBoss(e) ? 1.15 * p.mods.juggle : 1);
  const perk = WEAPONS[p.weapon].perk;
  if (perk === 'bleed' && ++e.mem.cuts >= 6) {
    e.mem.cuts = 0;
    dealt += 34 * p.mods.power;
    emit(w, { e: 'snap', x: e.x, y: e.y });
  }
  if (perk === 'ember' && heavy) addHazard(w, { kind: 'ember', x: e.x, y: e.y, r: 70, life: 150, damage: 7 * p.mods.power });
  if (p.mods.leech > 0) p.hp = Math.min(p.mods.hp, p.hp + p.mods.leech);
  damageEnemy(w, e, dealt, poise, p);
  // Hitting a grabber loosens its grip on whoever it holds.
  const held = w.players.find((o) => o.id === e.mem.held && o.state === 'pinned');
  if (held) held.struggle += 2;
}

export function shoot(w: World, p: Player, kind: ShotKind, speed: number, damage: number, r: number, life: number, spread = 0, move = ''): void {
  const a = Math.atan2(p.dy, p.dx) + spread;
  w.projectiles.push({
    id: w.nextId++, kind, x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    r, damage, pink: false, owner: p.id, life, bounce: 0, home: 0, hit: [], ...(move ? { move } : {}),
  });
}

// ---------------------------------------------------------------- style

function gainVerve(p: Player, n: number): void {
  p.verve = Math.min(100, p.verve + n * p.mods.verve);
  p.verveRest = PLAYER.verve.rest;
}

/** A move landed. New ones please the crowd; the same one again does not. */
function flair(w: World, p: Player, move: string): void {
  const { fresh, stale, same } = PLAYER.verve;
  // Plain swings are the walking bass: they keep time, they do not bring the house down.
  const k = move === 'light' || move === 'heavy' ? 0.45 : 1;
  gainVerve(p, k * (p.recent.at(-1) === move ? same : p.recent.includes(move) ? stale : fresh));
  p.recent = [...p.recent, move].slice(-4);
  if (move !== 'light' && move !== 'heavy') emit(w, { e: 'art', x: p.x, y: p.y, who: p.id, id: move });
}

/** What the current attack is called, for verve and the screen. */
const moveOf = (p: Player): string => p.art || (p.state === 'heavy' ? (p.charge >= PLAYER.charge.ticks ? 'wound' : 'heavy') : 'light');

// ---------------------------------------------------------------- throwing regulars about

/** Pop a regular into the air. Bosses are far too dignified. */
export function launch(w: World, e: Enemy, speed: number): void {
  if (isBoss(e) || e.hp <= 0) return;
  if (e.state !== 'stagger') setEnemy(e, 'stagger');
  e.stun = 34;
  e.t = 0;
  e.z = Math.max(1, e.z);
  e.mem.vz = speed;
  emit(w, { e: 'launch', x: e.x, y: e.y });
}

export function shove(e: Enemy, x: number, y: number, speed: number): void {
  if (isBoss(e) || e.hp <= 0) return;
  if (e.state !== 'stagger') setEnemy(e, 'stagger');
  e.stun = Math.max(e.stun, 34);
  e.t = 0;
  e.mem.sx = x * speed;
  e.mem.sy = y * speed;
}
/** A slide loses this much each tick, so it covers speed / 4.3 in all. */
export const SLIDE = 0.93;
/** Slide a regular to a point beside `p`. */
const reel = (e: Enemy, p: Player) => {
  const [nx, ny] = normalize(p.x - e.x, p.y - e.y);
  shove(e, nx, ny, Math.max(0, dist(e.x, e.y, p.x, p.y) - e.radius - 46) * 4.3);
};

/** Everything one hit of a swing does to one enemy. */
function connect(w: World, e: Enemy, p: Player, last: boolean): void {
  const s = swingOf(p);
  const heavy = p.state === 'heavy';
  const guarded = blocks(e, p.x, p.y);
  const aloft = e.z > 20 && !isBoss(e);
  if (!p.landed) flair(w, p, moveOf(p));
  p.landed = true;
  strikeEnemy(w, e, p, s.damage * wound(p, PLAYER.charge.damage) * (p.art === 'reply' ? p.mods.reply : 1), s.poise * wound(p, PLAYER.charge.poise), heavy);
  if (s.bind && !guarded) e.bound = Math.max(e.bound, isBoss(e) ? s.bind / 2 : s.bind);
  if (isBoss(e) || guarded || e.hp <= 0) return;
  if (s.launch) return launch(w, e, s.launch);
  if (aloft && heavy && last) {
    // Up, then down: a heavy on something airborne drives it into the floor.
    e.mem.vz = -1100;
    e.mem.spike = 26 * p.mods.power;
    e.mem.sx = e.mem.sy = 0;
    return;
  }
  // Keep the ball in the air.
  if (aloft) e.mem.vz = Math.max(e.mem.vz, 250);
  if (s.shove && s.shove < 0) reel(e, p);
  else if (s.shove && last) shove(e, ...normalize(e.x - p.x + p.dx * 40, e.y - p.y + p.dy * 40), s.shove);
  else {
    e.x += (p.dx * 14) / (s.hits ?? 1);
    e.y += (p.dy * 14) / (s.hits ?? 1);
  }
}

/** Thread thrown: reel in a regular, or be reeled in to a boss or a friend. */
function resolveCast(w: World, p: Player): void {
  const { range, half } = PLAYER.cast;
  const a = Math.atan2(p.dy, p.dx);
  const off = (o: { x: number; y: number }) => Math.abs(angleDiff(a, Math.atan2(o.y - p.y, o.x - p.x))) * 400 + dist(o.x, o.y, p.x, p.y);
  const [foe] = w.enemies.filter((e) => isTargetable(e) && inArc(p.x, p.y, a, range, half, e.x, e.y, e.radius)).sort((x, y) => off(x) - off(y));
  const [pal] = w.players.filter((o) => o !== p && o.state !== 'dead' && dist(o.x, o.y, p.x, p.y) > 110 && inArc(p.x, p.y, a, range, half * 0.6, o.x, o.y, PLAYER.radius)).sort((x, y) => off(x) - off(y));
  const at = foe && pal ? (off(foe) <= off(pal) ? foe : pal) : (foe ?? pal);
  emit(w, { e: 'cast', x: p.x, y: p.y, x2: at?.x ?? p.x + p.dx * range * 0.8, y2: at?.y ?? p.y + p.dy * range * 0.8, who: p.id, caught: !!at });
  if (!at) return;
  if (at === foe) {
    flair(w, p, 'cast');
    if (!isBoss(foe)) {
      // Being yanked by the claw is one thing a peg crab's guard cannot help with.
      reel(foe, p);
      damageEnemy(w, foe, 6 * p.mods.power, 6, p);
      return;
    }
  }
  const [nx, ny] = normalize(at.x - p.x, at.y - p.y);
  const go = Math.max(0, dist(at.x, at.y, p.x, p.y) - (at === foe ? foe.radius + 46 : 62));
  p.hook = { x: p.x + nx * go, y: p.y + ny * go };
}

function resolveSpecial(w: World, p: Player): void {
  const { at, damage, poise } = PLAYER.special;
  const { beat } = PLAYER.grand;
  const grand = p.art === 'grand';
  if (p.t === at) emit(w, { e: grand ? 'grand' : 'special', x: p.x, y: p.y, who: p.id });
  if (p.t === at) flair(w, p, grand ? 'grand' : 'special');
  if (p.hero === 'bobbin' && p.t === at) {
    if (!grand) shoot(w, p, 'needle', 900, damage, 20, 90);
    // Fanned wide enough that a big target up close catches most of them.
    else for (let i = -4; i <= 4; i++) shoot(w, p, 'needle', 940, damage * 0.36, 20, 95, i * 0.13);
  }
  if (p.hero === 'thimble') {
    const n = (p.t - at) / beat;
    if (n === 0 || (grand && (n === 1 || n === 2))) {
      emit(w, { e: 'slam', x: p.x, y: p.y });
      const reach = 210 + n * 80;
      for (const e of w.enemies) {
        if (!isTargetable(e) || dist(e.x, e.y, p.x, p.y) >= reach + e.radius) continue;
        strikeEnemy(w, e, p, damage * (grand ? 0.8 : 0.85), grand ? 40 : 60, true);
        if (grand) launch(w, e, 420);
      }
    }
  }
  if (p.hero === 'patch' && p.t === at) {
    addHazard(w, { kind: 'mend', x: p.x, y: p.y, r: grand ? 230 : 130, life: grand ? 540 : 330, damage: 0 });
    if (grand) {
      for (const e of w.enemies) {
        if (!isTargetable(e) || dist(e.x, e.y, p.x, p.y) >= 230 + e.radius) continue;
        strikeEnemy(w, e, p, damage, 40, true);
        shove(e, ...normalize(e.x - p.x + 0.01, e.y - p.y), 900);
      }
      // One over, since an untended stitch slips a little before it is counted.
      for (const o of w.players) if (o.state === 'down' && dist(o.x, o.y, p.x, p.y) < 230) o.revive = PLAYER.revive.ticks + 1;
    }
  }
  if (p.hero === 'zip') {
    const leg = zipLeg(p);
    if (!leg.on) return;
    if (leg.into === 0) p.swing++;
    for (const e of w.enemies) {
      if (!isTargetable(e) || e.mem.swings[p.id] === p.swing || dist(e.x, e.y, p.x, p.y) > e.radius + 46) continue;
      e.mem.swings[p.id] = p.swing;
      strikeEnemy(w, e, p, damage * (grand ? 0.85 : 1.1), poise, true);
    }
  }
}

/** Resolve whatever a player is in the middle of. Called right after each stepPlayer. */
export function resolveSwing(w: World, p: Player): void {
  if (p.state === 'dodge' && p.t === 0) {
    emit(w, { e: 'dodge', x: p.x, y: p.y, who: p.id });
    if (p.mods.trail > 0) addHazard(w, { kind: 'ember', x: p.x, y: p.y, r: 62, life: 120, damage: p.mods.trail });
  }
  if (p.state === 'heal' && p.t === PLAYER.heal.at) emit(w, { e: 'heal', x: p.x, y: p.y, who: p.id });
  if (p.state === 'special') resolveSpecial(w, p);
  if (p.state === 'cast' && p.t === PLAYER.cast.at) resolveCast(w, p);
  if (p.state !== 'attack' && p.state !== 'heavy') return;
  const s = swingOf(p);
  const heavy = p.state === 'heavy';
  if (heavy && !p.art && p.t === s.windup - 2 && p.charge >= PLAYER.charge.ticks) emit(w, { e: 'wound', x: p.x, y: p.y, who: p.id });
  const into = p.t - s.windup;
  if (into < 0 || into >= s.active) return;
  const hits = s.hits ?? 1;
  const beat = Math.floor((into * hits) / s.active);
  const fresh = into === 0 || beat !== Math.floor(((into - 1) * hits) / s.active);
  const string = !heavy && !p.art && p.combo === movesetOf(p).light.length - 1;
  if (into === 0 && heavy && !p.art && p.mods.echo > 0) shoot(w, p, 'spark', 640, p.mods.echo, 18, 50);
  if (into === 0 && WEAPONS[p.weapon].perk === 'spark' && (string || p.art === 'finale')) shoot(w, p, 'spark', 700, 22, 16, 45);
  if (s.shot) {
    if (!fresh) return;
    const fan = s.fan ?? 1;
    const damage = s.damage * wound(p, PLAYER.charge.damage) * (p.art === 'reply' ? p.mods.reply : 1);
    for (let i = 0; i < fan; i++) shoot(w, p, 'button', s.shot, damage, s.damage > 30 ? 20 : 13, 55, fan > 1 ? (i / (fan - 1) - 0.5) * (s.spread ?? 0) : 0, moveOf(p));
    emit(w, { e: 'shoot', x: p.x, y: p.y, who: p.id });
    return;
  }
  const a = Math.atan2(p.dy, p.dx);
  if (fresh) {
    // Each hit of a flurry may strike the same enemy again.
    if (beat > 0) p.swing++;
    emit(w, { e: 'swing', x: p.x, y: p.y, a, range: s.range, half: s.half, big: heavy && hits === 1, who: p.id });
  }
  for (const e of w.enemies) {
    if (!isTargetable(e) || e.mem.swings[p.id] === p.swing) continue;
    if (!inArc(p.x, p.y, a, s.range, s.half, e.x, e.y, e.radius)) continue;
    e.mem.swings[p.id] = p.swing;
    connect(w, e, p, beat === hits - 1);
  }
}

// ---------------------------------------------------------------- enemies hurt players

function reward(w: World, p: Player, enemyId: number): void {
  p.meter = Math.min(100, p.meter + PLAYER.parry.meter * (WEAPONS[p.weapon].perk === 'charge' ? 2 : 1));
  p.staminaDelay = 0;
  p.stamina = Math.min(p.mods.stamina, p.stamina + PLAYER.parry.stamina);
  p.iframes = Math.max(p.iframes, 14);
  p.counter = PLAYER.window.counter;
  gainVerve(p, PLAYER.verve.answer);
  emit(w, { e: 'parry', x: p.x, y: p.y, who: p.id });
  if (p.mods.riposte > 0) for (const o of w.enemies) if (isTargetable(o) && dist(o.x, o.y, p.x, p.y) < 190 + o.radius) damageEnemy(w, o, p.mods.riposte, 10, p);
  const e = w.enemies.find((o) => o.id === enemyId);
  if (e) damagePoise(w, e, PLAYER.parry.poise);
}

/** Rolled out of the way, and at the very last moment? */
function evade(w: World, p: Player, hit: Hit): void {
  emit(w, { e: 'evade', x: p.x, y: p.y, who: p.id });
  const { ticks, stamina, meter } = PLAYER.slip;
  if (hit.dull || p.t > ticks + p.mods.slip || p.counter > 0) return;
  p.counter = PLAYER.window.counter;
  p.staminaDelay = 0;
  p.stamina = Math.min(p.mods.stamina, p.stamina + stamina);
  p.meter = Math.min(100, p.meter + meter);
  gainVerve(p, PLAYER.verve.answer);
  emit(w, { e: 'slip', x: p.x, y: p.y, who: p.id });
}

function land(w: World, p: Player, hit: Hit): void {
  p.pending = null;
  const taken = Math.max(1, Math.round(hit.damage * (1 - p.mods.armor) * (p.starch > 0 ? 0.67 : 1)));
  p.hp = Math.max(0, p.hp - taken);
  p.verve *= PLAYER.verve.keep;
  const [nx, ny] = normalize(p.x - hit.x, p.y - hit.y);
  p.kx = nx * hit.knock;
  p.ky = ny * hit.knock;
  emit(w, { e: 'ouch', x: p.x, y: p.y, n: taken, who: p.id });
  if (p.mods.thorns > 0) for (const o of w.enemies) if (isTargetable(o) && dist(o.x, o.y, p.x, p.y) < 170 + o.radius) damageEnemy(w, o, p.mods.thorns, 8, p);
  if (p.hp > 0) {
    if (hit.pin) return pinPlayer(w, p, hit.enemy);
    setState(p, 'hurt');
    p.iframes = PLAYER.hurt.iframes;
    return;
  }
  // With nobody left standing there is no one to stitch you up, so skip the crawl.
  setState(p, w.players.some((o) => o !== p && isStanding(o)) ? 'down' : 'dead');
  p.bleed = PLAYER.bleed;
  p.revive = 0;
  emit(w, { e: 'down', x: p.x, y: p.y, who: p.id });
}

export function pinPlayer(w: World, p: Player, by: number): void {
  setState(p, 'pinned');
  p.struggle = 0;
  p.kx = p.ky = 0;
  const e = w.enemies.find((o) => o.id === by);
  if (e) e.mem.held = p.id;
  emit(w, { e: 'pinned', x: p.x, y: p.y, who: p.id });
}

/** Returns true if the blow connected in any way (so projectiles know to vanish). */
export function hitPlayer(w: World, p: Player, hit: Hit): boolean {
  if (hit.parryable && isParrying(p)) {
    reward(w, p, hit.enemy);
    return true;
  }
  if (isInvulnerable(p)) {
    if (p.state === 'dodge') evade(w, p, hit);
    return false;
  }
  if (p.pending) return true;
  if (p.grace > 0) p.pending = { ...hit, t: p.grace };
  else land(w, p, hit);
  return true;
}

/** Laggy players get `grace` ticks for a dodge or parry already in flight to count. */
export function stepPending(w: World, p: Player): void {
  const h = p.pending;
  if (!h) return;
  if (h.parryable && isParrying(p)) {
    p.pending = null;
    reward(w, p, h.enemy);
  } else if (isInvulnerable(p)) {
    p.pending = null;
    if (p.state === 'dodge') evade(w, p, h);
  } else if (--h.t <= 0) {
    land(w, p, h);
  }
}

export interface Strike {
  damage: number;
  knock: number;
  parryable?: boolean;
  pin?: boolean;
}

/** Hit every player in a pie slice, at most once per `e.mem.struck` reset. Returns who was caught. */
export function strikeArc(w: World, e: Enemy, range: number, half: number, s: Strike): Player[] {
  const a = Math.atan2(e.dy, e.dx);
  const caught: Player[] = [];
  for (const p of w.players) {
    if (e.mem.struck.includes(p.id) || !isStanding(p)) continue;
    if (!inArc(e.x, e.y, a, range, half, p.x, p.y, PLAYER.radius)) continue;
    const parried = !!s.parryable && isParrying(p);
    if (!hitPlayer(w, p, { damage: s.damage * e.power, knock: s.knock, x: e.x, y: e.y, parryable: !!s.parryable, enemy: e.id, ...(s.pin ? { pin: true } : {}) })) continue;
    e.mem.struck.push(p.id);
    if (!parried) caught.push(p);
  }
  return caught;
}

export const strikeCircle = (w: World, e: Enemy, r: number, s: Strike) => strikeArc(w, e, r, Math.PI, s);

export interface Shot {
  damage?: number;
  pink?: boolean;
  r?: number;
  life?: number;
  bounce?: number;
  home?: number;
  from?: { x: number; y: number };
}
export function fire(w: World, e: Enemy, kind: ShotKind, angle: number, speed: number, o: Shot = {}): void {
  const at = o.from ?? { x: e.x + Math.cos(angle) * e.radius, y: e.y + Math.sin(angle) * e.radius };
  w.projectiles.push({
    id: w.nextId++, kind, x: at.x, y: at.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r: o.r ?? 11, damage: (o.damage ?? 16) * e.power, pink: !!o.pink, owner: 0, life: o.life ?? 260, bounce: o.bounce ?? 0, home: o.home ?? 0, hit: [],
  });
}

export function explode(w: World, x: number, y: number, r: number, damage: number, by: Player | null): void {
  emit(w, { e: 'boom', x, y });
  for (const e of w.enemies) if (isTargetable(e) && dist(e.x, e.y, x, y) < r + e.radius) damageEnemy(w, e, damage, 40, by);
}

export function stepProjectile(w: World, b: Projectile): boolean {
  if (b.home > 0) {
    const near = w.players.filter(isStanding).sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y))[0];
    if (near) {
      const speed = Math.hypot(b.vx, b.vy);
      const a = Math.atan2(b.vy, b.vx);
      const want = Math.atan2(near.y - b.y, near.x - b.x);
      const turn = a + clamp(Math.atan2(Math.sin(want - a), Math.cos(want - a)), -b.home, b.home);
      b.vx = Math.cos(turn) * speed;
      b.vy = Math.sin(turn) * speed;
    }
  }
  b.x += b.vx / 60;
  b.y += b.vy / 60;
  const by = w.players.find((p) => p.id === b.owner) ?? null;
  if (--b.life <= 0) {
    if (b.kind === 'bomb') explode(w, b.x, b.y, 150, b.damage, by);
    return false;
  }
  if (b.owner) {
    for (const e of w.enemies) {
      if (b.hit.includes(e.id) || !isTargetable(e) || dist(b.x, b.y, e.x, e.y) > b.r + e.radius) continue;
      if (b.kind === 'bomb') {
        explode(w, b.x, b.y, 150, b.damage, by);
        return false;
      }
      b.hit.push(e.id);
      if (by && b.move && !(b.move === by.recent.at(-1) && b.move !== 'light')) flair(w, by, b.move);
      if (by) strikeEnemy(w, e, by, b.damage, b.kind === 'needle' ? PLAYER.special.poise : b.damage * 0.5, b.damage > 30);
      if (b.kind === 'button') return false;
    }
    return true;
  }
  for (const p of w.players) {
    if (!isStanding(p) || dist(b.x, b.y, p.x, p.y) > b.r + PLAYER.radius) continue;
    if (hitPlayer(w, p, { damage: b.damage, knock: 190, x: b.x - b.vx, y: b.y - b.vy, parryable: b.pink, enemy: 0 })) return false;
  }
  // Bubbles can be popped.
  if (b.kind === 'bubble') {
    for (const p of w.players) {
      if (p.state !== 'attack' && p.state !== 'heavy') continue;
      const s = swingOf(p);
      if (p.t >= s.windup && p.t < s.windup + s.active && inArc(p.x, p.y, Math.atan2(p.dy, p.dx), s.range || 60, 1, b.x, b.y, b.r)) {
        emit(w, { e: 'pop', x: b.x, y: b.y });
        return false;
      }
    }
  }
  return true;
}

