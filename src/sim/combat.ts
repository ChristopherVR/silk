import { DIFFICULTY, PLAYER, SCALE, WEAPONS, movesetOf, swingOf } from './data.ts';
import { clamp, dist, inArc, normalize } from './math.ts';
import { isInvulnerable, isParrying, isStanding, setState } from './player.ts';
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
  'tusk', 'cayenne', 'octavo', 'flora', 'lune', 'slump', 'humps', 'pinch', 'stag', 'comet']);
export const isBoss = (e: { kind: string }) => BIG.has(e.kind);

export const isTargetable = (e: Enemy) =>
  e.state !== 'dead' && !(isBoss(e) && (e.state === 'sleep' || e.state === 'wake' || e.state === 'roar')) && e.z < 40 && e.z >= 0;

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
  p.mods.power * (1 + (p.hp < p.mods.hp * 0.35 ? p.mods.desperate : 0) + (p.hp >= p.mods.hp ? p.mods.proud : 0));

export function damageEnemy(w: World, e: Enemy, damage: number, poise: number, by: Player | null): void {
  const crit = e.state === 'stagger' && isBoss(e);
  const dealt = Math.max(1, Math.round(damage * (crit ? 1.5 : 1)));
  e.hp = Math.max(0, e.hp - dealt);
  if (by) {
    e.mem.threat[by.id] = (e.mem.threat[by.id] ?? 0) + dealt;
    by.meter = Math.min(100, by.meter + dealt * 0.09 * (WEAPONS[by.weapon].perk === 'charge' ? 2 : 1));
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
  let dealt = damage * might(p);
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

export function shoot(w: World, p: Player, kind: ShotKind, speed: number, damage: number, r: number, life: number, spread = 0): void {
  const a = Math.atan2(p.dy, p.dx) + spread;
  w.projectiles.push({
    id: w.nextId++, kind, x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    r, damage, pink: false, owner: p.id, life, bounce: 0, home: 0, hit: [],
  });
}

function resolveSpecial(w: World, p: Player): void {
  const { at, damage, poise } = PLAYER.special;
  if (p.t === at) emit(w, { e: 'special', x: p.x, y: p.y, who: p.id });
  if (p.hero === 'bobbin' && p.t === at) shoot(w, p, 'needle', 900, damage, 20, 90);
  if (p.hero === 'thimble' && p.t === at) {
    emit(w, { e: 'slam', x: p.x, y: p.y });
    for (const e of w.enemies) if (isTargetable(e) && dist(e.x, e.y, p.x, p.y) < 210 + e.radius) strikeEnemy(w, e, p, damage * 0.85, 60, true);
  }
  if (p.hero === 'patch' && p.t === at) addHazard(w, { kind: 'mend', x: p.x, y: p.y, r: 130, life: 330, damage: 0 });
  if (p.hero === 'zip' && p.t >= at && p.t < at + 11) {
    if (p.t === at) p.swing++;
    for (const e of w.enemies) {
      if (!isTargetable(e) || e.mem.swings[p.id] === p.swing || dist(e.x, e.y, p.x, p.y) > e.radius + 46) continue;
      e.mem.swings[p.id] = p.swing;
      strikeEnemy(w, e, p, damage * 1.1, poise, true);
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
  if (p.state !== 'attack' && p.state !== 'heavy') return;
  const s = swingOf(p);
  if (p.t < s.windup || p.t >= s.windup + s.active) return;
  const heavy = p.state === 'heavy';
  const last = !heavy && p.combo === movesetOf(p).light.length - 1;
  if (p.t === s.windup && heavy && p.mods.echo > 0) shoot(w, p, 'spark', 640, p.mods.echo, 18, 50);
  if (p.t === s.windup && WEAPONS[p.weapon].perk === 'spark' && last) shoot(w, p, 'spark', 700, 22, 16, 45);
  if (s.shot) {
    if (p.t === s.windup) {
      shoot(w, p, 'button', s.shot, s.damage, heavy ? 20 : 13, 55);
      emit(w, { e: 'shoot', x: p.x, y: p.y, who: p.id });
    }
    return;
  }
  const a = Math.atan2(p.dy, p.dx);
  if (p.t === s.windup) emit(w, { e: 'swing', x: p.x, y: p.y, a, range: s.range, half: s.half, big: heavy, who: p.id });
  for (const e of w.enemies) {
    if (!isTargetable(e) || e.mem.swings[p.id] === p.swing) continue;
    if (!inArc(p.x, p.y, a, s.range, s.half, e.x, e.y, e.radius)) continue;
    e.mem.swings[p.id] = p.swing;
    strikeEnemy(w, e, p, s.damage, s.poise, heavy);
    if (!isBoss(e)) {
      e.x += p.dx * 14;
      e.y += p.dy * 14;
    }
  }
}

// ---------------------------------------------------------------- enemies hurt players

function reward(w: World, p: Player, enemyId: number): void {
  p.meter = Math.min(100, p.meter + PLAYER.parry.meter * (WEAPONS[p.weapon].perk === 'charge' ? 2 : 1));
  p.staminaDelay = 0;
  p.stamina = Math.min(p.mods.stamina, p.stamina + PLAYER.parry.stamina);
  p.iframes = Math.max(p.iframes, 14);
  emit(w, { e: 'parry', x: p.x, y: p.y, who: p.id });
  if (p.mods.riposte > 0) for (const o of w.enemies) if (isTargetable(o) && dist(o.x, o.y, p.x, p.y) < 190 + o.radius) damageEnemy(w, o, p.mods.riposte, 10, p);
  const e = w.enemies.find((o) => o.id === enemyId);
  if (e) damagePoise(w, e, PLAYER.parry.poise);
}

function land(w: World, p: Player, hit: Hit): void {
  p.pending = null;
  const taken = Math.max(1, Math.round(hit.damage * (1 - p.mods.armor) * (p.starch > 0 ? 0.67 : 1)));
  p.hp = Math.max(0, p.hp - taken);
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
    if (p.state === 'dodge') emit(w, { e: 'evade', x: p.x, y: p.y, who: p.id });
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
    emit(w, { e: 'evade', x: p.x, y: p.y, who: p.id });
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

