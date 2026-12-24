import { SLIDE, addHazard, damageEnemy, emit, explode, fire, hitPlayer, isBoss, isTargetable, random, setEnemy, shove, strikeArc, strikeCircle } from '../combat.ts';
import { angleDiff, clamp, dist, normalize } from '../math.ts';
import { isStanding } from '../player.ts';
import { DT, type Enemy, type MobKind, type Player, type World } from '../types.ts';
import { confine, type Zone } from '../zone.ts';

export interface MobDef {
  name: string;
  hp: number;
  poise: number;
  radius: number;
  speed: number;
  sight: number;
  damage: number;
  buttons: number;
  windup: number;
  active: number;
  recover: number;
  /** Distance at which it commits to an attack. */
  range: number;
}
const def = (name: string, hp: number, poise: number, radius: number, speed: number, sight: number, damage: number, buttons: number, windup: number, active: number, recover: number, range: number): MobDef =>
  ({ name, hp, poise, radius, speed, sight, damage, buttons, windup, active, recover, range });

export const MOBS: Record<MobKind, MobDef> = {
  lint: def('Lint Bunny', 42, 20, 26, 175, 430, 14, 12, 30, 20, 42, 170),
  moth: def('Clothes Moth', 34, 14, 24, 190, 520, 12, 14, 26, 10, 50, 300),
  peg: def('Peg Crab', 74, 44, 32, 105, 420, 20, 20, 34, 8, 54, 120),
  soldier: def('Tin Soldier', 52, 26, 26, 125, 640, 17, 18, 52, 8, 40, 480),
  sock: def('Sock Eel', 66, 30, 32, 260, 460, 22, 20, 40, 10, 92, 34),
  popper: def('Hot Kernel', 26, 12, 24, 235, 520, 30, 12, 44, 4, 1, 80),
  cog: def('Loose Cog', 80, 60, 32, 330, 560, 18, 20, 30, 170, 70, 560),
  // Out of the steamer trunk.
  waddle: def('Tin Penguin', 56, 26, 27, 130, 560, 17, 18, 38, 46, 58, 400),
  scarab: def('Nutmeg Beetle', 68, 34, 30, 95, 660, 19, 20, 46, 10, 74, 520),
  puffer: def('Pin Puffer', 48, 22, 28, 120, 560, 13, 18, 50, 12, 80, 210),
  sprout: def('Spitting Sprout', 44, 30, 26, 0, 640, 13, 16, 34, 40, 62, 600),
  twinkle: def('Fallen Star', 50, 20, 26, 150, 540, 16, 18, 26, 42, 52, 330),
  dummy: def('Practice Dummy', 400, 30, 30, 90, 0, 0, 0, 1, 1, 1, 0),
};

const GRAVITY = 1150;

/** Being thrown about: rising, falling, sliding, and bowling into friends and walls. True while off the ground. */
function stepThrown(w: World, e: Enemy, zone: Zone): boolean {
  const m = e.mem;
  const aloft = m.vz !== 0 || (e.state === 'stagger' && e.z > 0);
  if (aloft) {
    m.vz -= GRAVITY * DT;
    e.z += m.vz * DT;
    // Whatever it was doing, it is not doing it up there. It gets its bearings back on the ground.
    e.t = 0;
    if (e.z <= 0) {
      e.z = m.vz = 0;
      if (m.spike) {
        const hurt = m.spike;
        m.spike = 0;
        emit(w, { e: 'boom', x: e.x, y: e.y });
        for (const o of w.enemies) if (!isBoss(o) && isTargetable(o) && dist(o.x, o.y, e.x, e.y) < 120 + o.radius) damageEnemy(w, o, hurt, 20, null);
      }
    }
  }
  const speed = Math.hypot(m.sx, m.sy);
  if (speed < 40) {
    m.sx = m.sy = 0;
    return aloft;
  }
  const [x, y] = [e.x + m.sx * DT, e.y + m.sy * DT];
  [e.x, e.y] = confine(zone, x, y, e.radius, w.open, null);
  if (speed > 260 && Math.hypot(e.x - x, e.y - y) > 1.5) {
    // Splat.
    m.sx = m.sy = 0;
    e.stun += 20;
    emit(w, { e: 'splat', x: e.x, y: e.y });
    damageEnemy(w, e, 14, 0, null);
    return aloft;
  }
  if (speed > 220) {
    for (const o of w.enemies) {
      if (o === e || isBoss(o) || !isTargetable(o) || o.mem.sx || o.mem.sy || dist(o.x, o.y, e.x, e.y) > e.radius + o.radius + 6) continue;
      const [nx, ny] = normalize(o.x - e.x + m.sx * 0.01, o.y - e.y + m.sy * 0.01);
      damageEnemy(w, o, 14, 10, null);
      shove(o, nx, ny, speed * 0.7);
      m.sx *= 0.6;
      m.sy *= 0.6;
      emit(w, { e: 'splat', x: o.x, y: o.y });
    }
  }
  m.sx *= SLIDE;
  m.sy *= SLIDE;
  return aloft;
}

/**
 * Twelve habits:
 *  lint pounces, moths keep their distance and dive-dust, peg crabs block the front,
 *  soldiers hold a line and shoot, sock eels travel under the floor, kernels blow up
 *  (on each other too), cogs ricochet until they run down. The dummy just takes it.
 *  Penguins toboggan a long way and cannot steer, beetles lob nutmegs over your head, puffers
 *  swell up and go off in every direction, sprouts are rooted and spit in threes, stars leap on
 *  you and ripple.
 */
export function stepMob(w: World, e: Enemy, zone: Zone): void {
  const m = MOBS[e.kind as MobKind];
  e.t++;
  if (stepThrown(w, e, zone)) return;
  let near: Player | null = null;
  let nearD = Infinity;
  for (const p of w.players) {
    const d = dist(p.x, p.y, e.x, e.y);
    if (isStanding(p) && d < nearD) {
      near = p;
      nearD = d;
    }
  }
  const sight = e.mem.minion ? 2000 : m.sight;
  const strike = { damage: m.damage, knock: 280, parryable: true };
  let vx = 0;
  let vy = 0;
  const go = (x: number, y: number, k = 1) => {
    const v = m.speed * k * (e.bound > 0 ? 0.2 : 1);
    vx = x * v;
    vy = y * v;
  };

  switch (e.state) {
    case 'sleep':
      if (e.kind === 'dummy') {
        // Shuffles back to its spot and plumps itself up once you leave it be.
        if (e.t > 90) e.hp = e.maxHp;
        if (e.t > 90 && dist(e.x, e.y, e.homeX, e.homeY) > 6) go(...normalize(e.homeX - e.x, e.homeY - e.y));
        break;
      }
      if (e.kind === 'sock') e.z = -1;
      if (nearD < sight) setEnemy(e, 'stalk');
      break;
    case 'stalk': {
      const lost = !near || nearD > sight * 1.8 || (!e.mem.minion && dist(e.x, e.y, e.homeX, e.homeY) > 950);
      if (lost) {
        const d = dist(e.x, e.y, e.homeX, e.homeY);
        [e.dx, e.dy] = normalize(e.homeX - e.x, e.homeY - e.y);
        go(e.dx, e.dy);
        if (d < 14) setEnemy(e, 'sleep');
        break;
      }
      const p = near!;
      const [nx, ny] = normalize(p.x - e.x, p.y - e.y);
      if (e.kind === 'peg') {
        // Turns slowly: that is the way round it.
        const a = Math.atan2(e.dy, e.dx);
        const b = a + clamp(angleDiff(a, Math.atan2(ny, nx)), -0.03, 0.03);
        e.dx = Math.cos(b);
        e.dy = Math.sin(b);
      } else {
        e.dx = nx;
        e.dy = ny;
      }
      if (e.kind === 'sock') e.z = -1;
      if (nearD < m.range && e.t > 12) {
        e.mem.struck = [];
        e.tx = p.x;
        e.ty = p.y;
        setEnemy(e, 'windup');
        break;
      }
      if (e.kind === 'moth') {
        // Flit in loops rather than straight at you.
        const s = Math.sin(e.t * 0.07 + e.id);
        go(nx - ny * s * 1.4, ny + nx * s * 1.4);
      } else go(e.dx, e.dy);
      break;
    }
    case 'windup':
      if (e.kind === 'soldier' && near && e.t < m.windup - 14) [e.dx, e.dy] = normalize(near.x - e.x, near.y - e.y);
      if (e.kind === 'moth') go(-e.dx, -e.dy, 0.6);
      if (e.kind === 'popper' && near) go(e.dx, e.dy, 0.4);
      if ((e.kind === 'waddle' || e.kind === 'sprout') && near && e.t < m.windup - 12) [e.dx, e.dy] = normalize(near.x - e.x, near.y - e.y);
      if (e.t >= m.windup) setEnemy(e, 'active');
      break;
    case 'active':
      switch (e.kind) {
        case 'lint':
          vx = e.dx * 520;
          vy = e.dy * 520;
          strikeCircle(w, e, e.radius, strike);
          break;
        case 'moth':
          if (e.t === 1) for (const k of [-0.22, 0, 0.22]) fire(w, e, 'dust', Math.atan2(e.dy, e.dx) + k, 260, { damage: m.damage, r: 14, life: 110, pink: k === 0 });
          break;
        case 'peg':
          vx = e.dx * 420;
          vy = e.dy * 420;
          strikeArc(w, e, 92, 0.9, strike);
          break;
        case 'soldier':
          if (e.t === 1) {
            fire(w, e, 'shot', Math.atan2(e.dy, e.dx), 560, { damage: m.damage, r: 10, life: 100, pink: true });
            emit(w, { e: 'pop', x: e.x, y: e.y });
          }
          vx = -e.dx * 90;
          vy = -e.dy * 90;
          break;
        case 'sock':
          if (e.t === 1) {
            e.x = e.tx;
            e.y = e.ty;
            e.z = 0;
            emit(w, { e: 'pop', x: e.x, y: e.y });
          }
          strikeCircle(w, e, 62, { ...strike, parryable: false });
          break;
        case 'popper': {
          emit(w, { e: 'boom', x: e.x, y: e.y });
          for (const p of w.players) {
            if (isStanding(p) && dist(p.x, p.y, e.x, e.y) < 125) hitPlayer(w, p, { damage: m.damage * e.power, knock: 520, x: e.x, y: e.y, parryable: false, enemy: 0 });
          }
          e.z = 50;
          explode(w, e.x, e.y, 105, 40, null);
          e.hp = 0;
          break;
        }
        case 'cog': {
          vx = e.dx * m.speed * 1.35;
          vy = e.dy * m.speed * 1.35;
          if (e.t % 40 === 1) e.mem.struck = [];
          strikeCircle(w, e, e.radius + 4, { ...strike, parryable: false });
          const [x, y] = confine(zone, e.x + vx * DT * 2, e.y + vy * DT * 2, e.radius, w.open, null);
          const [px, py] = [e.x + vx * DT * 2 - x, e.y + vy * DT * 2 - y];
          if (Math.hypot(px, py) > 0.5) {
            // Bounce off whichever way the wall pushed back, with a little wobble so it never gets stuck in a groove.
            const [nx, ny] = normalize(-px, -py);
            const dot = e.dx * nx + e.dy * ny;
            const a = Math.atan2(e.dy - 2 * dot * ny, e.dx - 2 * dot * nx) + (random(w) - 0.5) * 0.5;
            e.dx = Math.cos(a);
            e.dy = Math.sin(a);
            emit(w, { e: 'clank', x: e.x, y: e.y });
          }
          break;
        }
        case 'waddle': {
          // Belly down and away. It slows as it goes.
          const v = 640 * (1 - (e.t / m.active) * 0.6);
          vx = e.dx * v;
          vy = e.dy * v;
          strikeCircle(w, e, e.radius + 4, strike);
          break;
        }
        case 'scarab':
          if (e.t !== 1 || !near) break;
          // Aims at where you are standing now, and one where you are heading.
          for (const k of [0, 1]) addHazard(w, { kind: 'blast', x: near.x + e.dx * k * 95, y: near.y + e.dy * k * 95, r: 68, delay: 52 + k * 16, warn: 52 + k * 16, life: 9, damage: m.damage * e.power });
          emit(w, { e: 'pop', x: e.x, y: e.y });
          break;
        case 'puffer':
          if (e.t !== 1) break;
          for (let i = 0; i < 8; i++) fire(w, e, 'pin', (i / 8) * Math.PI * 2 + e.id, 270, { damage: m.damage, life: 85, pink: i % 4 === 0 });
          emit(w, { e: 'pins', x: e.x, y: e.y });
          break;
        case 'sprout':
          if (e.t % 13 !== 1) break;
          if (near) [e.dx, e.dy] = normalize(near.x - e.x, near.y - e.y);
          fire(w, e, 'seed', Math.atan2(e.dy, e.dx), 400, { damage: m.damage, r: 11, life: 110, pink: e.t > 26 });
          emit(w, { e: 'pop', x: e.x, y: e.y });
          break;
        case 'twinkle': {
          const k = e.t / m.active;
          vx = (e.tx - e.x) / (Math.max(1, m.active - e.t) * DT);
          vy = (e.ty - e.y) / (Math.max(1, m.active - e.t) * DT);
          e.z = 4 * 90 * k * (1 - k);
          if (e.t < m.active) break;
          e.z = 0;
          vx = vy = 0;
          strikeCircle(w, e, 58, strike);
          w.rings.push({ id: w.nextId++, x: e.x, y: e.y, r: 40, speed: 270, max: 190, damage: 9 * e.power, delay: 0, struck: [] });
          emit(w, { e: 'slam', x: e.x, y: e.y });
          break;
        }
        default:
          break;
      }
      if (e.t >= m.active) setEnemy(e, 'recover');
      break;
    case 'recover':
      if (e.kind === 'soldier' && near && nearD < 300) go(-e.dx, -e.dy);
      if (e.kind === 'moth') go(-e.dx, -e.dy, 0.7);
      if (e.t >= m.recover) setEnemy(e, 'stalk');
      break;
    case 'stagger':
      if (e.t >= e.stun) setEnemy(e, e.kind === 'dummy' ? 'sleep' : 'stalk');
      break;
  }

  for (const o of w.enemies) {
    if (o === e || isBoss(o) || o.z < 0 || e.z < 0) continue;
    const d = dist(o.x, o.y, e.x, e.y);
    if (d > 0.1 && d < e.radius + o.radius) {
      vx += ((e.x - o.x) / d) * 90;
      vy += ((e.y - o.y) / d) * 90;
    }
  }
  const nx = e.x + vx * DT;
  const ny = e.y + vy * DT;
  // Moths fly, but not through walls of the box.
  [e.x, e.y] = confine(zone, nx, ny, e.radius, w.open, null);
}

