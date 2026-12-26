import { INTERP_TICKS, Room } from '../net/room.ts';
import { PROTOCOL, type ClientMsg, type ServerMsg, type Snapshot } from '../net/protocol.ts';
import { angleDiff, clamp, lerp } from '../sim/math.ts';
import type { Bag } from '../sim/data.ts';
import { idlePlayer, stepPlayer } from '../sim/player.ts';
import type { Act, Campaign, GameEvent, Player, PlayerInput, Profile, World } from '../sim/types.ts';
import { envOf } from '../sim/world.ts';
import type { Device } from './controls/input.ts';
import { housePrint } from './packs.ts';

/** One player sitting at this machine. Runs ahead of the server; corrected by snapshots. */
export interface Local {
  pid: number;
  /** Couch seat, which decides whose save this is. */
  seat: number;
  device: Device;
  seq: number;
  unacked: PlayerInput[];
  now: Player | null;
  /** Position last tick, for sub-tick smoothing. */
  px: number;
  py: number;
  /** Leftover prediction error, bled off over a few frames. */
  ex: number;
  ey: number;
  /** What this player owns, as last told by the server. */
  bag: Bag | null;
}

interface Link {
  send: (m: ClientMsg) => void;
  close: () => void;
  /** Loopback only: advance the in-page server. */
  tick?: () => void;
}

export interface SessionEvents {
  onReady: (room: string) => void;
  onClosed: (why: string) => void;
  onNotice: (msg: string) => void;
  /** Something worth saving changed. */
  onProgress: () => void;
}

/** What to draw this frame. */
export type View = Omit<Snapshot, 'events'> & { events: GameEvent[]; flags: string[]; loop: number; /** The tick our own feet are on, which is a little ahead of everything else. Boats and trains go by it. */ now: number };

export class Session {
  readonly online: boolean;
  room = '';
  rtt = 0;
  readonly locals: Local[] = [];
  /** Loopback only: the live world, for debugging and screenshots. */
  debugWorld: World | null = null;
  campaign: Campaign;
  private link: Link;
  private snaps: Snapshot[] = [];
  private playTick = 0;
  /** See View.now. Kept steady: snapshots do not arrive evenly. */
  private nowTick = 0;
  private readonly delay: number;
  private readonly devices: { device: Device; seat: number }[];
  private readonly on: SessionEvents;
  private pinger = 0;

  constructor(mode: { online: false } | { online: true; code: string }, players: { profile: Profile; device: Device }[], campaign: Campaign, on: SessionEvents) {
    this.campaign = campaign;
    this.online = mode.online;
    this.delay = mode.online ? INTERP_TICKS : 1;
    this.on = on;
    this.devices = players.map((p, seat) => ({ device: p.device, seat }));
    const profiles = players.map((p) => p.profile);
    this.link = mode.online ? this.dial(mode.code, profiles) : this.loopback(profiles);
  }

  /** Couch play is the online game with the server living in this tab. */
  private loopback(profiles: Profile[]): Link {
    const room = new Room('', (Math.random() * 2 ** 31) | 0, structuredClone(this.campaign), 1);
    this.debugWorld = room.world;
    // Clone right away, as a socket would: the room keeps mutating its own objects.
    const seat = room.join((m) => {
      const copy = structuredClone(m);
      queueMicrotask(() => this.receive(copy));
    }, profiles);
    return { send: (m) => seat.receive(m), close: () => seat.leave(), tick: () => room.tick() };
  }

  private dial(code: string, players: Profile[]): Link {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    let why = 'Could not reach the server.';
    ws.onopen = () => {
      why = 'The connection was lost.';
      ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL, mods: housePrint(), room: code, players, campaign: this.campaign } satisfies ClientMsg));
      const ping = () => this.send({ t: 'ping', c: Math.round(performance.now()), rtt: this.rtt });
      ping();
      this.pinger = window.setInterval(ping, 1000);
    };
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data)) as ServerMsg;
      if (m.t === 'error' && !this.room) why = m.msg;
      this.receive(m);
    };
    ws.onclose = () => {
      clearInterval(this.pinger);
      this.on.onClosed(why);
    };
    return {
      send: (m) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m)),
      close: () => {
        ws.onclose = null;
        clearInterval(this.pinger);
        ws.close();
      },
    };
  }

  private send(m: ClientMsg): void {
    this.link.send(m);
  }

  close(): void {
    this.link.close();
  }

  act(pid: number, act: Act): void {
    this.send({ t: 'act', pid, act });
  }

  dropLocal(pid: number): void {
    const i = this.locals.findIndex((l) => l.pid === pid);
    if (i < 0) return;
    this.locals.splice(i, 1);
    this.devices.splice(i, 1);
    this.send({ t: 'drop', pid });
  }

  addLocal(profile: Profile, device: Device, seat: number): void {
    this.devices.push({ device, seat });
    this.send({ t: 'add', profile });
  }

  /** Somebody put down the phone and picked up a pad, or the other way about. */
  swapDevice(from: Device, to: Device): void {
    for (const o of [...this.devices, ...this.locals]) if (o.device === from) o.device = to;
  }

  get usedDevices(): Device[] {
    return this.devices.map((d) => d.device);
  }

  private seat(pid: number): void {
    const { device, seat } = this.devices[this.locals.length] ?? { device: 'keys', seat: 0 };
    this.locals.push({ pid, seat, device, seq: 0, unacked: [], now: null, px: 0, py: 0, ex: 0, ey: 0, bag: null });
  }

  private receive(m: ServerMsg): void {
    switch (m.t) {
      case 'welcome':
        this.room = m.room;
        m.pids.forEach((pid) => this.seat(pid));
        this.on.onReady(m.room);
        break;
      case 'added':
        this.seat(m.pid);
        break;
      case 'pong': {
        const sample = performance.now() - m.c;
        this.rtt = this.rtt ? lerp(this.rtt, sample, 0.25) : sample;
        break;
      }
      case 'error':
        if (this.devices.length > this.locals.length) this.devices.pop();
        this.on.onNotice(m.msg);
        break;
      case 'bag': {
        const l = this.locals.find((o) => o.pid === m.pid);
        if (l) l.bag = m.bag;
        this.on.onProgress();
        break;
      }
      case 'story':
        this.campaign = m.campaign;
        this.on.onProgress();
        break;
      case 'snap':
        this.snaps.push(m.s);
        if (this.snaps.length > 40) this.snaps.shift();
        this.reconcile(m.s);
        break;
    }
  }

  /** Rewind to the server's word, then replay the inputs it has not seen yet. */
  private reconcile(s: Snapshot): void {
    const env = envOf(s);
    for (const l of this.locals) {
      const truth = s.players.find((p) => p.id === l.pid);
      if (!truth) continue;
      const p = structuredClone(truth);
      l.unacked = l.unacked.filter((i) => i.seq > p.lastSeq);
      // Each one is worked through a tick later than the last.
      if (!s.scene) l.unacked.forEach((i, k) => stepPlayer(p, i, { ...env, tick: s.tick + k + 1 }));
      if (l.now) {
        const ex = l.now.x - p.x;
        const ey = l.now.y - p.y;
        // Small slips are smoothed; big ones are teleports (respawn) and should cut.
        if (Math.hypot(ex, ey) < 140) {
          l.ex += ex;
          l.ey += ey;
          l.px -= ex;
          l.py -= ey;
        } else {
          l.ex = l.ey = 0;
          l.px = p.x;
          l.py = p.y;
        }
      } else {
        l.px = p.x;
        l.py = p.y;
      }
      l.now = p;
    }
  }

  /** One fixed 60 Hz step. */
  step(sample: (l: Local) => Omit<PlayerInput, 'seq'>): void {
    const latest = this.snaps.at(-1);
    if (latest) {
      const env = envOf(latest);
      let ahead = 0;
      for (const l of this.locals) {
        if (!l.now) continue;
        const i: PlayerInput = { seq: ++l.seq, ...sample(l) };
        this.send({ t: 'in', pid: l.pid, i });
        l.unacked.push(i);
        if (l.unacked.length > 120) l.unacked.shift();
        l.px = l.now.x;
        l.py = l.now.y;
        if (latest.scene) idlePlayer(l.now, i);
        else stepPlayer(l.now, i, { ...env, tick: latest.tick + l.unacked.length });
        ahead = l.unacked.length;
        l.ex *= 0.85;
        l.ey *= 0.85;
      }
      const off = latest.tick + ahead - ++this.nowTick;
      this.nowTick += Math.abs(off) > 20 ? off : off * 0.1;
    }
    this.link.tick?.();
    this.playTick++;
  }

  /** Build the frame: locals from prediction, everything else slightly in the past. */
  view(alpha: number): View | null {
    const latest = this.snaps.at(-1);
    if (!latest) return null;
    const goal = latest.tick - this.delay;
    const off = goal - this.playTick;
    this.playTick += Math.abs(off) > 30 ? off : off * 0.06;
    const at = Math.min(this.playTick + alpha, latest.tick);

    // Events fire when the playhead passes the snapshot that carried them.
    const events: GameEvent[] = [];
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

    return {
      ...a,
      players: mix(a.players, b.players, (o, n) => ({ t: o.state === n.state ? o.t + ahead : o.t })).map((p) => {
        const l = this.locals.find((q) => q.pid === p.id);
        if (!l?.now) return p;
        return { ...l.now, x: lerp(l.px, l.now.x, alpha) + l.ex, y: lerp(l.py, l.now.y, alpha) + l.ey };
      }),
      enemies: mix(a.enemies, b.enemies, (o, n) => {
        const ang = Math.atan2(o.dy, o.dx);
        const turn = ang + angleDiff(ang, Math.atan2(n.dy, n.dx)) * k;
        return { t: o.state === n.state ? o.t + ahead : o.t, z: lerp(o.z, n.z, k), dx: Math.cos(turn), dy: Math.sin(turn) };
      }),
      projectiles: mix(a.projectiles, b.projectiles),
      rings: mix(a.rings, b.rings, (o, n) => ({ r: lerp(o.r, n.r, k) })),
      // Warnings count down between snapshots too, or they would tick over in steps online.
      hazards: a.hazards.map((h) => (h.delay > 0 ? { ...h, delay: Math.max(0.01, h.delay - ahead) } : { ...h, life: h.life - ahead })),
      rites: a.rites.map((r) => ({ ...r, t: r.t + ahead })),
      scene: a.scene && { ...a.scene, t: a.scene.t + ahead },
      flags: this.campaign.flags,
      loop: this.campaign.loop,
      now: this.nowTick - 1 + alpha,
      events,
    };
  }

  private take(s: Snapshot): GameEvent[] {
    const e = s.events;
    s.events = [];
    return e;
  }
}
