import { emit, explode, fire, hitPlayer, isBoss, random, setEnemy, strikeArc, strikeCircle } from '../combat.ts';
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
};

/**
 * Seven habits:
 *  lint pounces, moths keep their distance and dive-dust, peg crabs block the front,
 *  soldiers hold a line and shoot, sock eels travel under the floor, kernels blow up
 *  (on each other too), cogs ricochet until they run down.
 */
export function stepMob(w: World, e: Enemy, zone: Zone): void {
  const m = MOBS[e.kind as MobKind];
  e.t++;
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
      if (e.t >= e.stun) setEnemy(e, 'stalk');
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

