import { SNAP_EVERY } from '../net/room.ts';
import type { EnemyView, ServerMsg, Snapshot } from '../net/protocol.ts';
import { face, resolveSwing, stepProjectile } from '../sim/combat.ts';
import { MOBS, isBoss } from '../sim/enemies/cast.ts';
import type { Mob } from '../sim/enemies/mobs/mob.ts';
import { angleDiff, clamp, lerp } from '../sim/math.ts';
import { idlePlayer, isStanding, setState, stepPlayer } from '../sim/player.ts';
import { MAX_PAST } from '../sim/threats.ts';
import { TICK_RATE, type Enemy, type GameEvent, type MobKind, type Player, type PlayerInput, type Projectile, type Threat, type World } from '../sim/types.ts';
import { envOf, footlights } from '../sim/world.ts';

/** One of our own players: a little ahead of the room, or half a second ahead of it, and corrected by snapshots. */
export interface Runner {
  pid: number;
  seq: number;
  unacked: PlayerInput[];
  now: Player | null;
  /** Position last tick, for sub-tick smoothing. */
  px: number;
  py: number;
  /** Leftover prediction error, bled off over a few frames. */
  ex: number;
  ey: number;
  /** What each input did for them besides moving them: hits landed fill the meter, and so on. */
  gains: Map<number, Gain>;
}
export const runner = (pid: number): Runner => ({ pid, seq: 0, unacked: [], now: null, px: 0, py: 0, ex: 0, ey: 0, gains: new Map() });

/** What to draw this frame. */
export type View = Omit<Snapshot, 'events' | 'threats'> & { events: GameEvent[]; /** The tick our own feet are on, which is a little ahead of everything else. Boats and trains go by it. */ now: number };

/** Added on, since they may have changed since. Everything else that changed is simply set. */
const SUMS = ['hp', 'meter', 'verve', 'stamina'] as const;
type Gain = { add: Partial<Record<(typeof SUMS)[number], number>>; set: Partial<Player> };
function gainOf(was: Player, p: Player): Gain | null {
  const gain: Gain = { add: {}, set: {} };
  let any = false;
  for (const k in p) {
    const key = k as keyof Player;
    if (was[key] === p[key]) continue;
    any = true;
    if ((SUMS as readonly string[]).includes(k)) gain.add[key as 'hp'] = (p[key] as number) - (was[key] as number);
    else Object.assign(gain.set, { [k]: p[key] });
  }
  return any ? gain : null;
}
function earn(p: Player, g: Gain | undefined): void {
  if (!g) return;
  Object.assign(p, g.set);
  p.hp = Math.min(p.mods.hp, p.hp + (g.add.hp ?? 0));
  p.meter = clamp(p.meter + (g.add.meter ?? 0), 0, 100);
  p.verve = clamp(p.verve + (g.add.verve ?? 0), 0, 100);
  p.stamina = clamp(p.stamina + (g.add.stamina ?? 0), 0, p.mods.stamina);
}

/** What an enemy remembers, as far as we need to know. It always has its hands full, because whether a grab holds is not for us to say. */
const blank = (): Enemy['mem'] => ({ swings: {}, struck: [], cooldowns: {}, threat: {}, cuts: 0, held: -1, last: '', vz: 0, sx: 0, sy: 0, spike: 0, fed: 0, minion: false });
/** Two calls for the same thing: ours, and the room's when it gets here. */
const nameOf = (e: GameEvent) => `${e.e} ${e.own} ${e.seq} ${e.e === 'hit' ? e.id : ''}`;
/** Snapshots to judge the line by. */
const HISTORY = 100;

/**
 * Turns snapshots into something to look at, with our own players ahead of them.
 *
 * In the room itself (couch play and hosting) there is next to nothing to do. From far away it is
 * everything: at a ping of half a second, a sword that waited for the room before making a noise
 * would be useless. So the same rules the room runs are run here first, against what is on the
 * screen: our swings, our shots, and whatever lands on us. The room comes to the same answer when
 * the inputs get there, because each says what it was looking at (see sim/threats.ts), and what it
 * then says about them is dropped as old news. Where it disagrees, the room is right.
 */
export class Foresight {
  readonly runners: Runner[];
  private readonly away: boolean;
  private readonly send: (pid: number, i: PlayerInput, was: PlayerInput[]) => void;
  private readonly clock: () => number;
  private snaps: Snapshot[] = [];
  private news: { tick: number; events: GameEvent[] }[] = [];
  private playTick = 0;
  /** See View.now. Kept steady: snapshots do not arrive evenly. */
  private nowTick = 0;
  /** How late each of the last snapshots was, in ticks: when it came, less when it was from. */
  private lateness: number[] = [];

  // ---- only from far away
  private threats = new Map<number, Threat>();
  /** The enemies on screen, and the tick they are from. */
  private shown: EnemyView[] = [];
  private shownTick = 0;
  private readonly mems = new Map<number, Enemy['mem']>();
  /** Blows of ours the snapshot on screen does not know about. */
  private dealt: { id: number; n: number; pid: number; seq: number }[] = [];
  /** Regulars we have finished off, before the room says so. */
  private readonly felled = new Map<number, number>();
  private shots: Projectile[] = [];
  /** Enemy shots that have already hit us. */
  private readonly spent = new Set<number>();
  private felt: GameEvent[] = [];
  /** What we have already shown, and how many times. */
  private readonly told = new Map<string, { n: number; at: number }>();

  /** `clock` is in milliseconds. `runners` is shared with whoever made this, who adds and removes them. */
  constructor(runners: Runner[], o: { away: boolean; send: (pid: number, i: PlayerInput, was: PlayerInput[]) => void; clock?: () => number }) {
    this.runners = runners;
    this.away = o.away;
    this.send = o.send;
    this.clock = o.clock ?? (() => performance.now());
  }

  get latest(): Snapshot | undefined {
    return this.snaps.at(-1);
  }

  // ---- what the room says

  hear(m: Extract<ServerMsg, { t: 'snap' | 'news' }>): void {
    if (m.t === 'news') {
      this.news.push({ tick: m.tick, events: m.events });
      if (this.news.length > 200) this.news.shift();
      return;
    }
    const { s } = m;
    const last = this.latest;
    if (this.away) {
      this.lateness.push((this.clock() / 1000) * TICK_RATE - s.tick);
      if (this.lateness.length > HISTORY) this.lateness.shift();
      if (last && s.tick > last.tick && (s.zone !== last.zone || (last.fight === 'active' && s.fight !== 'active'))) this.forget();
      if (!last || s.zone === last.zone) for (const t of s.threats) if (!this.felled.has(t.hit.enemy)) this.threats.set(t.id, t);
    }
    if (last && s.tick <= last.tick) return this.late(s);
    this.snaps.push(s);
    if (this.snaps.length > 60) this.snaps.shift();
    this.reconcile(s);
  }
  /** Somewhere else, or the fight is over: nothing that was about to happen will. */
  private forget(): void {
    this.threats.clear();
    this.mems.clear();
    this.felled.clear();
    this.dealt = [];
    this.shots = [];
  }

  /** A picture that was overtaken on the way. It is still worth something if its moment has not been drawn yet. */
  private late(s: Snapshot): void {
    const i = this.snaps.findIndex((o) => o.tick >= s.tick);
    const after = this.snaps[i];
    if (!after || after.tick === s.tick) return;
    if (i > 0 && this.snaps.length < 60) this.snaps.splice(i, 0, s);
    // Too late to see, but not to hear about.
    else if (after.zone === s.zone && after.events.length < 100) after.events.unshift(...s.events);
  }

  /** Rewind to the room's word, then replay the inputs it has not seen yet. */
  private reconcile(s: Snapshot): void {
    const env = envOf(s);
    for (const r of this.runners) {
      const truth = s.players.find((p) => p.id === r.pid);
      if (!truth) continue;
      const p = structuredClone(truth);
      r.unacked = r.unacked.filter((i) => i.seq > p.lastSeq);
      for (const seq of r.gains.keys()) if (seq <= p.lastSeq) r.gains.delete(seq);
      // Each one is worked through a tick later than the last.
      if (!s.scene) r.unacked.forEach((i, k) => {
        stepPlayer(p, i, { ...env, tick: s.tick + k + 1 });
        if (!i.seen) return;
        earn(p, r.gains.get(i.seq));
        this.suffer(this.stage(p, []), p, i.seen);
      });
      if (r.now && Math.hypot(r.now.x - p.x, r.now.y - p.y) < 140) {
        // Small slips are smoothed; big ones are teleports (respawn) and should cut.
        const [ex, ey] = [r.now.x - p.x, r.now.y - p.y];
        r.ex += ex;
        r.ey += ey;
        r.px -= ex;
        r.py -= ey;
      } else {
        r.ex = r.ey = 0;
        r.px = p.x;
        r.py = p.y;
      }
      r.now = p;
    }
    if (!this.away) return;
    const oldest = Math.min(...this.runners.map((r) => s.players.find((p) => p.id === r.pid)?.seen ?? 0), s.tick) - 6;
    for (const [id, t] of this.threats) if (t.to < oldest || t.to < s.tick - MAX_PAST - 30) this.threats.delete(id);
    for (const [k, o] of this.told) if (o.at < s.tick - 600) this.told.delete(k);
    for (const [id, at] of this.felled) if (at < s.tick - 600) this.felled.delete(id);
    if (this.spent.size > 200) this.spent.clear();
    if (this.mems.size > 200) this.mems.clear();
  }

  // ---- what we do about it

  /** One fixed 60 Hz step for each of ours. */
  step(sample: (pid: number) => Omit<PlayerInput, 'seq'> | null): void {
    const { latest } = this;
    this.playTick++;
    if (!latest) return;
    const env = envOf(latest);
    let ahead = 0;
    for (const r of this.runners) {
      const pressed = r.now && sample(r.pid);
      if (!r.now || !pressed) continue;
      const i: PlayerInput = { seq: ++r.seq, ...pressed, ...(this.away && this.shownTick ? { seen: this.shownTick } : {}) };
      this.send(r.pid, i, r.unacked.slice(-3));
      r.unacked.push(i);
      // Four seconds. Nobody is coming back from that without starting over.
      if (r.unacked.length > 240) r.unacked.shift();
      r.px = r.now.x;
      r.py = r.now.y;
      if (latest.scene) {
        idlePlayer(r.now, i);
        if (i.seen) r.now.seen = Math.max(r.now.seen, i.seen);
      } else {
        const { air } = r.now;
        stepPlayer(r.now, i, { ...env, tick: latest.tick + r.unacked.length });
        if (i.seen) this.act(r, r.now, i, latest, env.zone.stage ? air : null);
      }
      ahead = r.unacked.length;
      r.ex *= 0.85;
      r.ey *= 0.85;
    }
    if (this.shots.length) this.fly(latest);
    const off = latest.tick + ahead - ++this.nowTick;
    this.nowTick += Math.abs(off) > 20 ? off : off * 0.1;
  }

  /** A world with only what the rules for one player look at. */
  private stage(p: Player, enemies: Enemy[], projectiles: Projectile[] = [], others: Player[] = []): World {
    return {
      tick: this.shownTick, rng: 1, nextId: 1, players: [p, ...others], enemies, projectiles, hazards: [], events: [], threats: [...this.threats.values()], by: null,
      zone: this.latest!.zone, loop: 0, difficulty: 'snug',
    } as unknown as World;
  }
  private foes(): Enemy[] {
    return this.shown.map((e) => {
      let mem = this.mems.get(e.id);
      if (!mem) this.mems.set(e.id, (mem = blank()));
      return { ...e, mem };
    });
  }
  /** Whatever they have now seen the whole of, lands. */
  private suffer(w: World, p: Player, seen: number): Threat[] {
    const from = p.seen || seen - 1;
    p.seen = Math.max(from, seen);
    const met = face(w, p, from, p.seen);
    if (!isStanding(p)) {
      // Whether that was the end of them is the room's to say. Nobody should die of a guess.
      setState(p, 'hurt');
      p.hp = 1;
      p.bleed = 0;
      w.events = w.events.filter((e) => e.e !== 'down');
    }
    return met;
  }

  /** Everything this input does, as far as can be told from here. `air`: on a stage, how long their feet had been off it. */
  private act(r: Runner, p: Player, i: PlayerInput, latest: Snapshot, air: number | null): void {
    const foes = this.foes();
    const w = this.stage(p, foes, [], latest.players.filter((o) => o.id !== p.id));
    w.by = { own: p.id, seq: i.seq };
    const seen = p.seen;
    // So that what they are looking at is what is on the screen, and shots are marked as ours.
    p.seen = Math.max(seen, i.seen!);
    const was = { ...p };
    resolveSwing(w, p);
    if (air !== null) footlights(w, p, air);
    const gain = gainOf(was, p);
    if (gain) r.gains.set(i.seq, gain);
    this.shots.push(...w.projectiles);
    this.count(foes, p.id, i.seq, latest);
    p.seen = seen;
    for (const t of this.suffer(w, p, i.seen!)) if (t.shot) this.spent.add(t.shot);
    this.show(w.events, latest);
  }
  /** Move our own shots along, through what is on the screen. */
  private fly(latest: Snapshot): void {
    this.shots = this.shots.filter((b) => {
      const r = this.runners.find((o) => o.pid === b.owner);
      if (!r?.now) return false;
      const foes = this.foes();
      const w = this.stage(r.now, foes);
      const was = { ...r.now };
      const on = stepProjectile(w, b);
      const gain = gainOf(was, r.now);
      // It counts towards the next thing they press.
      if (gain) r.gains.set(r.seq, { add: { ...r.gains.get(r.seq)?.add, ...gain.add }, set: { ...r.gains.get(r.seq)?.set, ...gain.set } });
      this.count(foes, b.owner, r.seq, latest);
      this.show(w.events, latest);
      return on;
    });
  }
  /** Note down what our blows took off, until the pictures catch up. */
  private count(foes: Enemy[], pid: number, seq: number, latest: Snapshot): void {
    foes.forEach((e, k) => {
      const n = this.shown[k]!.hp - e.hp;
      if (n <= 0) return;
      this.dealt.push({ id: e.id, n, pid, seq });
      this.shown[k] = { ...this.shown[k]!, hp: e.hp };
      if (e.hp > 0 || isBoss(e) || (MOBS[e.kind as MobKind] as Mob).undying) return;
      // Gone, as far as we are concerned, and so is anything it was about to do.
      this.felled.set(e.id, latest.tick);
      this.felt.push({ e: 'poof', x: e.x, y: e.y });
      for (const [id, t] of this.threats) if (t.hit.enemy === e.id) this.threats.delete(id);
    });
  }
  private show(events: GameEvent[], latest: Snapshot): void {
    for (const e of events) {
      // How it reels, and what falls over, is best seen when it is seen to do it.
      if (e.e === 'break' || e.e === 'launch') continue;
      const name = nameOf(e);
      const o = this.told.get(name);
      if (o) o.n++;
      else this.told.set(name, { n: 1, at: latest.tick });
      this.felt.push(e);
    }
  }
  /** Something the room says happened, that we may have been first with. */
  private isNews = (e: GameEvent): boolean => {
    if (e.e === 'poof' && e.id && this.felled.has(e.id)) return false;
    if (!e.own || !this.runners.some((r) => r.pid === e.own)) return true;
    const o = this.told.get(nameOf(e));
    if (!o?.n) return true;
    o.n--;
    return false;
  };

  // ---- what to draw

  /** The tick to be drawing. As late as the line is unsteady, and no later. */
  private goal(latest: Snapshot): number {
    if (!this.away) return latest.tick - 1;
    const sorted = [...this.lateness].sort((a, b) => a - b);
    const best = sorted[0]!;
    // One snapshot to come from and one to go to, and however late the late ones usually are.
    const wait = clamp(sorted[Math.floor(sorted.length * 0.95)]! - best, 0, 24) + SNAP_EVERY + 1;
    return (this.clock() / 1000) * TICK_RATE - best - wait;
  }

  /** Build the frame: our own from prediction, everything else slightly in the past. */
  view(alpha: number): View | null {
    const { latest } = this;
    if (!latest) return null;
    const off = this.goal(latest) - this.playTick;
    this.playTick += Math.abs(off) > 45 ? off : off * 0.06;
    const at = Math.min(this.playTick + alpha, latest.tick);

    // Events fire when the playhead passes the snapshot that carried them.
    const events: GameEvent[] = [];
    while (this.news[0] && this.news[0].tick <= at) events.push(...this.news.shift()!.events);
    while (this.snaps.length > 1 && this.snaps[1]!.tick <= at) events.push(...this.take(this.snaps.shift()!));
    if (this.snaps[0]!.tick <= at) events.push(...this.take(this.snaps[0]!));

    const a = this.snaps[0]!;
    // Never blend across a doorway.
    const b = this.snaps[1]?.zone === a.zone ? this.snaps[1] : a;
    const k = b === a ? 0 : clamp((at - a.tick) / (b.tick - a.tick), 0, 1);
    const ahead = Math.max(0, at - a.tick);
    const mix = <T extends { id: number; x: number; y: number }>(from: T[], to: T[], extra?: (o: T, n: T) => Partial<T>): T[] => {
      const next = new Map(to.map((o) => [o.id, o]));
      return from.map((o) => {
        const n = next.get(o.id);
        if (!n || Math.hypot(n.x - o.x, n.y - o.y) > 200) return o;
        return { ...o, x: lerp(o.x, n.x, k), y: lerp(o.y, n.y, k), ...extra?.(o, n) };
      });
    };
    let enemies = mix(a.enemies, b.enemies, (o, n) => {
      const ang = Math.atan2(o.dy, o.dx);
      const turn = ang + angleDiff(ang, Math.atan2(n.dy, n.dx)) * k;
      return { t: o.state === n.state ? o.t + ahead : o.t, z: lerp(o.z, n.z, k), dx: Math.cos(turn), dy: Math.sin(turn) };
    });
    let projectiles = mix(a.projectiles, b.projectiles);
    if (this.away) {
      enemies = this.battered(a, enemies);
      this.shown = enemies;
      this.shownTick = Math.max(this.shownTick, Math.floor(at));
      const ours = (b: Projectile) => !!b.seq && this.runners.some((r) => r.pid === b.owner);
      projectiles = [...projectiles.filter((b) => !ours(b) && !this.spent.has(b.id)), ...this.shots.map((b, i) => ({ ...b, id: -1 - i, x: b.x + (b.vx / 60) * alpha, y: b.y + (b.vy / 60) * alpha }))];
    }

    return {
      ...a,
      players: mix(a.players, b.players, (o, n) => ({ t: o.state === n.state ? o.t + ahead : o.t })).map((p) => {
        const r = this.runners.find((q) => q.pid === p.id);
        if (!r?.now) return p;
        return { ...r.now, x: lerp(r.px, r.now.x, alpha) + r.ex, y: lerp(r.py, r.now.y, alpha) + r.ey };
      }),
      enemies, projectiles,
      rings: mix(a.rings, b.rings, (o, n) => ({ r: lerp(o.r, n.r, k) })),
      // Warnings count down between snapshots too, or they would tick over in steps online.
      hazards: a.hazards.map((h) => (h.delay > 0 ? { ...h, delay: Math.max(0.01, h.delay - ahead) } : { ...h, life: h.life - ahead })),
      // It may be waiting for somebody further away than we are.
      rites: a.rites.map((r) => ({ ...r, t: Math.min(r.life, r.t + ahead) })),
      scene: a.scene && { ...a.scene, t: a.scene.t + ahead },
      now: this.nowTick - 1 + alpha,
      events: this.away ? [...events.filter(this.isNews), ...this.felt.splice(0)] : events,
    };
  }

  /** The enemies in this snapshot, less what we have done to them since. */
  private battered(a: Snapshot, enemies: EnemyView[]): EnemyView[] {
    if (!this.dealt.length && !this.felled.size) return enemies;
    const acked = new Map(a.players.map((p) => [p.id, p.lastSeq]));
    this.dealt = this.dealt.filter((d) => d.seq > (acked.get(d.pid) ?? 0));
    return enemies.flatMap((e) => {
      const n = this.dealt.reduce((s, d) => (d.id === e.id ? s + d.n : s), 0);
      // If the room knows all about it and it is still up, we were wrong.
      if (!n && e.hp > 0) this.felled.delete(e.id);
      if (this.felled.has(e.id) && !isBoss(e)) return [];
      return n && e.hp > 0 ? { ...e, hp: Math.max(1, e.hp - n) } : e;
    });
  }

  private take(s: Snapshot): GameEvent[] {
    const e = s.events;
    s.events = [];
    return e;
  }
}
