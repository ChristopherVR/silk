import { SLIDE, damageEnemy, emit, isTargetable, setEnemy, shove } from '../../combat.ts';
import { isBoss } from '../cast.ts';
import { dist, normalize } from '../../math.ts';
import { isStanding } from '../../player.ts';
import { spillAt } from '../../terrain.ts';
import { DT, type Enemy, type MobKind, type Player, type ShotKind, type World } from '../../types.ts';
import { confine, driftAt, type Zone } from '../../zone.ts';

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

/** One regular's turn to think: who it is, who is nearest, and which way it has decided to go. */
export interface Turn {
  w: World;
  e: Enemy;
  zone: Zone;
  near: Player | null;
  nearD: number;
  /** Speed, in units a second. A habit sets these; `step` does the moving. */
  vx: number;
  vy: number;
}
/** Straight ahead, at this speed. */
export function lunge(o: Turn, speed: number): void {
  o.vx = o.e.dx * speed;
  o.vy = o.e.dy * speed;
}
/** Turn to whoever is nearest. */
export function aim({ e, near }: Turn): void {
  if (near) [e.dx, e.dy] = normalize(near.x - e.x, near.y - e.y);
}

/**
 * Every regular is a class in a file of its own. One with ways of its own extends this and says what
 * its `attack` is, and whatever else is odd about it. One that behaves like another extends that one,
 * and only says how it differs: a Clockwork Mouse is a Lint Bunny in a hurry.
 *
 * All of them sleep until somebody is in `sight`, stalk until they are in `range`, then wind up,
 * attack and recover. That part is `step`, and is the same for everybody.
 */
export abstract class Mob {
  abstract id: MobKind;
  abstract name: string;
  abstract hp: number;
  abstract poise: number;
  abstract radius: number;
  abstract speed: number;
  abstract sight: number;
  abstract damage: number;
  abstract buttons: number;
  abstract windup: number;
  abstract active: number;
  abstract recover: number;
  /** Distance at which it commits to an attack. */
  abstract range: number;
  /** Whose habits it has. The client draws its warnings by this. */
  abstract acts: MobKind;
  /** What it throws, if it throws. */
  throws?: ShotKind;
  /** Packs: whose drawing to borrow, or a picture of its own. */
  looks?: MobKind;
  art?: string;
  hue?: number;
  /** Honey and turning floors are nothing to it. */
  flies = false;
  /** Whether it can be left alone while nobody is near. */
  dozes = true;
  /** Never quite dies. */
  undying = false;
  /** What it goes back to after being knocked silly. */
  wakes: 'stalk' | 'sleep' = 'stalk';

  /** Somebody very like this, with these things different. Packs make theirs this way. */
  like(changes: Partial<Omit<Mob, 'like' | 'step' | 'blocks' | 'onHit'>>): Mob {
    return Object.assign(Object.create(Object.getPrototypeOf(this)) as Mob, this, changes);
  }

  // ---------------------------------------------------------------- what makes one unlike another

  /** What it does to you. Called every tick for `active` ticks. */
  protected abstract attack(o: Turn): void;
  /** While it winds up. */
  protected brace(_o: Turn): void {}
  /** While it gets its breath back. */
  protected rest(_o: Turn): void {}
  /** Wherever it goes when it is not attacking, if that is out of sight. */
  protected lurk(_e: Enemy): void {}
  protected face({ e }: Turn, nx: number, ny: number): void {
    e.dx = nx;
    e.dy = ny;
  }
  protected approach(o: Turn, _nx: number, _ny: number): void {
    this.go(o, o.e.dx, o.e.dy);
  }
  protected idle({ e, nearD }: Turn): void {
    this.lurk(e);
    if (nearD < this.sightOf(e)) setEnemy(e, 'stalk');
    else if (e.mem.walk) setEnemy(e, 'roam');
  }
  /** Does it stop a blow from this way? */
  blocks(_e: Enemy, _nx: number, _ny: number): boolean {
    return false;
  }
  onHit(_e: Enemy, _by: Player | null): void {}

  // ---------------------------------------------------------------- what they all share

  protected get blow() {
    return { damage: this.damage, knock: 280, parryable: true };
  }
  protected sightOf(e: Enemy): number {
    return e.mem.minion ? 2000 : e.mem.guard ? Math.max(650, this.sight) : this.sight;
  }
  protected go(o: Turn, x: number, y: number, k = 1): void {
    const v = this.speed * k * (o.e.bound > 0 ? 0.2 : 1);
    o.vx = x * v;
    o.vy = y * v;
  }

  step(w: World, e: Enemy, zone: Zone): void {
    let near: Player | null = null;
    let nearD = Infinity;
    for (const p of w.players) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (isStanding(p) && d < nearD) {
        near = p;
        nearD = d;
      }
    }
    // A big place has a great many of these. The ones nobody is near can wait.
    if ((e.state === 'sleep' && this.dozes && nearD > this.sightOf(e) && !(e.mem.walk && nearD < 3000)) || (e.state === 'roam' && nearD > 3000)) {
      this.lurk(e);
      return;
    }
    e.t++;
    if (stepThrown(w, e, zone)) return;
    const o: Turn = { w, e, zone, near, nearD, vx: 0, vy: 0 };
    switch (e.state) {
      case 'sleep':
        this.idle(o);
        break;
      case 'roam':
        this.roam(o);
        break;
      case 'stalk':
        this.stalk(o);
        break;
      case 'windup':
        this.brace(o);
        if (e.t >= this.windup) setEnemy(e, 'active');
        break;
      case 'active':
        this.attack(o);
        if (e.t >= this.active) setEnemy(e, 'recover');
        break;
      case 'recover':
        this.rest(o);
        if (e.t >= this.recover) setEnemy(e, 'stalk');
        break;
      case 'stagger':
        if (e.t >= e.stun) setEnemy(e, this.wakes);
        break;
    }
    this.move(o);
  }

  /** Up and down between home and somewhere, until it sees somebody. */
  private roam(o: Turn): void {
    const { e } = o;
    if (o.nearD < this.sightOf(e)) {
      setEnemy(e, 'stalk');
      return;
    }
    const at = e.mem.walk!;
    const [x, y] = at.out ? [at.x, at.y] : [e.homeX, e.homeY];
    if (dist(e.x, e.y, x, y) < 24 || e.t > 1500) {
      at.out = !at.out;
      e.t = 0;
    }
    [e.dx, e.dy] = normalize(x - e.x, y - e.y);
    this.go(o, e.dx, e.dy, 0.4);
  }

  private stalk(o: Turn): void {
    const { e, near, nearD } = o;
    const home = dist(e.x, e.y, e.homeX, e.homeY);
    if (!near || nearD > this.sightOf(e) * 1.8 || (!e.mem.minion && home > 950)) {
      // Lost them. Home again.
      [e.dx, e.dy] = normalize(e.homeX - e.x, e.homeY - e.y);
      this.go(o, e.dx, e.dy);
      if (home < 14) setEnemy(e, 'sleep');
      return;
    }
    const [nx, ny] = normalize(near.x - e.x, near.y - e.y);
    this.face(o, nx, ny);
    this.lurk(e);
    // Two pursuers can look like one if they leap together. Give the leading one a beat to
    // commit, and have the other circle in from the flank. Only hold off for a short time.
    if (!e.mem.minion && o.zone.snags && this.acts === 'lint' && nearD < 340 && e.t < 52) {
      const leading = o.w.enemies.find((a) => a !== e && !isBoss(a) && a.hp > 0 && (
        (a.state === 'windup' && a.t < 16 && dist(a.tx, a.ty, near.x, near.y) < 110) ||
        (a.state === 'stalk' && a.id < e.id && dist(a.x, a.y, e.x, e.y) < 130 && dist(a.x, a.y, near.x, near.y) < nearD + 30)));
      if (leading) {
        const side = nx * (leading.y - e.y) > ny * (leading.x - e.x) ? -1 : 1;
        const inward = nearD < this.range ? -0.25 : 0.55;
        this.go(o, nx * inward - ny * side * 0.8, ny * inward + nx * side * 0.8);
        return;
      }
    }
    if (nearD < this.range && e.t > 12) {
      e.mem.struck = [];
      e.tx = near.x;
      e.ty = near.y;
      setEnemy(e, 'windup');
      return;
    }
    this.approach(o, nx, ny);
  }

  private move(o: Turn): void {
    const { w, e, zone } = o;
    if (e.state === 'stalk' && zone.snags && !e.mem.minion) skirt(o);
    for (const other of w.enemies) {
      if (other === e || isBoss(other) || other.z < 0 || e.z < 0) continue;
      const d = dist(other.x, other.y, e.x, e.y);
      if (d > 0.1 && d < e.radius + other.radius) {
        o.vx += ((e.x - other.x) / d) * 90;
        o.vy += ((e.y - other.y) / d) * 90;
      }
    }
    // They are used to the ice, but honey is honey.
    const slow = this.flies ? 1 : Math.min(1, spillAt(zone, e.x, e.y)?.pace ?? 1);
    const [cx, cy] = this.flies ? [0, 0] : driftAt(zone, e.x, e.y);
    // Those that fly do not fly through the walls of the box.
    [e.x, e.y] = confine(zone, e.x + (o.vx * slow + cx) * DT, e.y + (o.vy * slow + cy) * DT, e.radius, w.open, null);
  }
}

/** Steer at the nearer tangent to a spool in the way. A committed attack keeps its original line. */
function skirt(o: Turn): void {
  const { e, zone } = o;
  const speed = Math.hypot(o.vx, o.vy);
  if (!speed) return;
  const nx = o.vx / speed, ny = o.vy / speed;
  let nearest = 110;
  for (const p of zone.props) {
    const x = p.x - e.x, y = p.y - e.y;
    const r = e.radius + p.r + 7;
    if (Math.abs(x) > r + 110 || Math.abs(y) > r + 110) continue;
    const ahead = x * nx + y * ny;
    const cross = x * ny - y * nx;
    if (ahead <= 0 || Math.abs(cross) >= r) continue;
    const d = Math.hypot(x, y);
    if (d - r >= nearest) continue;
    nearest = d - r;
    const turn = Math.min(1, r / d) * (cross < 0 ? -1 : 1);
    const along = Math.sqrt(1 - turn * turn);
    o.vx = (x * along - y * turn) * speed / d;
    o.vy = (y * along + x * turn) * speed / d;
  }
}
