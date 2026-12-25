import { clamp, dist } from '../sim/math.ts';
import { TICK_RATE, type Campaign, type PlayerInput, type Profile, type World } from '../sim/types.ts';
import { addPlayer, applyAct, campaignOf, createWorld, removePlayer, stepWorld } from '../sim/world.ts';
import type { ClientMsg, ServerMsg, Snapshot } from './protocol.ts';

/** Snapshots per second = 60 / SNAP_EVERY online. Loopback sends every tick. */
export const SNAP_EVERY = 3;
/** Ticks the client renders remote things in the past. */
export const INTERP_TICKS = 7;
/** Most ticks of dodge forgiveness a slow connection can earn. */
const MAX_GRACE = 14;
const MAX_QUEUE = 24;

interface Seat {
  queue: PlayerInput[];
  /** Input allowance: refills one per tick, so sending faster never means moving faster. */
  credit: number;
  starved: number;
  /** Last bag revision its owner was told about. */
  bagRev: number;
}

interface Peer {
  send: (m: ServerMsg) => void;
  pids: number[];
  /** Last story state sent, as a cheap fingerprint. */
  story: string;
}

export function snapshot(w: World): Snapshot {
  const { tick, zone, players, graves, wind, fight, arena, puzzles, open, scene, wipe, events, rites } = w;
  return {
    tick, zone, players, wind, fight, arena, puzzles, open, scene, wipe, events, rites,
    graves: graves.filter((g) => g.zone === zone),
    enemies: w.enemies.filter((e) => players.some((p) => dist(p.x, p.y, e.x, e.y) < EARSHOT)).map(({ mem: _mem, ...e }) => ({ ...e, x: round(e.x), y: round(e.y), z: round(e.z) })),
    projectiles: w.projectiles.map((b) => ({ ...b, x: round(b.x), y: round(b.y), vx: round(b.vx), vy: round(b.vy), hit: [] })),
    rings: w.rings.map((r) => ({ ...r, struck: [] })),
    hazards: w.hazards.map((h) => ({ ...h, x: round(h.x), y: round(h.y), x2: round(h.x2), y2: round(h.y2), struck: [] })),
  };
}
/** Regulars further off than this from everybody are not worth mentioning. Wider than any screen. */
const EARSHOT = 2600;
const round = (v: number) => Math.round(v * 10) / 10;

/** One party's game. Knows nothing about sockets or browsers. */
export class Room {
  readonly code: string;
  readonly world: World;
  private readonly snapEvery: number;
  private readonly seats = new Map<number, Seat>();
  private readonly peers = new Set<Peer>();

  constructor(code: string, seed: number, campaign?: Campaign, snapEvery = SNAP_EVERY) {
    this.code = code;
    this.world = createWorld(seed, campaign);
    this.snapEvery = snapEvery;
  }

  get empty(): boolean {
    return this.peers.size === 0;
  }

  get playerCount(): number {
    return this.world.players.length;
  }

  /** Attach a connection. One connection can hold several couch players. */
  join(send: Peer['send'], profiles: Profile[]): { receive: (m: ClientMsg) => void; leave: () => void } {
    const peer: Peer = { send, pids: [], story: '' };
    for (const p of profiles) this.seat(peer, p);
    this.peers.add(peer);
    send({ t: 'welcome', room: this.code, pids: [...peer.pids] });
    return {
      receive: (m) => this.receive(peer, m),
      leave: () => {
        this.peers.delete(peer);
        for (const pid of [...peer.pids]) this.unseat(peer, pid);
      },
    };
  }

  private seat(peer: Peer, profile: Profile): number | null {
    const p = addPlayer(this.world, profile);
    if (!p) return null;
    peer.pids.push(p.id);
    this.seats.set(p.id, { queue: [], credit: 0, starved: 0, bagRev: 0 });
    return p.id;
  }

  private unseat(peer: Peer, pid: number): void {
    peer.pids = peer.pids.filter((id) => id !== pid);
    this.seats.delete(pid);
    removePlayer(this.world, pid);
  }

  private receive(peer: Peer, m: ClientMsg): void {
    switch (m.t) {
      case 'in': {
        const seat = peer.pids.includes(m.pid) ? this.seats.get(m.pid) : undefined;
        if (!seat) return;
        seat.queue.push(m.i);
        if (seat.queue.length > MAX_QUEUE) seat.queue.shift();
        break;
      }
      case 'add': {
        const pid = this.seat(peer, m.profile);
        peer.send(pid === null ? { t: 'error', msg: 'The party is full.' } : { t: 'added', pid });
        break;
      }
      case 'act': {
        const p = peer.pids.includes(m.pid) ? this.world.players.find((o) => o.id === m.pid) : undefined;
        if (p) applyAct(this.world, p, m.act);
        break;
      }
      case 'drop':
        if (peer.pids.includes(m.pid)) this.unseat(peer, m.pid);
        break;
      case 'ping': {
        peer.send({ t: 'pong', c: m.c });
        const lag = m.rtt < 5 ? 0 : (m.rtt / 1000) * TICK_RATE + INTERP_TICKS;
        for (const p of this.world.players) if (peer.pids.includes(p.id)) p.grace = Math.round(clamp(lag, 0, MAX_GRACE));
        break;
      }
      case 'hello':
        break;
    }
  }

  tick(): void {
    const inputs = new Map<number, PlayerInput[]>();
    for (const p of this.world.players) {
      const seat = this.seats.get(p.id)!;
      seat.credit = Math.min(seat.credit + 1, 10);
      const take: PlayerInput[] = [];
      // Drain at most two per tick so a burst after a hiccup catches up smoothly.
      while (take.length < 2 && seat.credit >= 1 && seat.queue.length > (take.length ? 2 : 0)) {
        take.push(seat.queue.shift()!);
        seat.credit--;
      }
      if (take.length) seat.starved = 0;
      else if (++seat.starved > 20) {
        // Connection stalled: stand still rather than freeze mid-swing forever.
        take.push({ seq: p.lastSeq, mx: 0, my: 0, ax: 0, ay: 0, buttons: 0 });
      }
      inputs.set(p.id, take);
    }
    stepWorld(this.world, inputs);
    if (this.world.tick % this.snapEvery !== 0) return;
    const msg: ServerMsg = { t: 'snap', s: snapshot(this.world) };
    for (const peer of this.peers) peer.send(msg);
    this.tellChanges();
    this.world.events = [];
  }

  /** Bags and story progress are bulky and rarely change, so they travel separately. */
  private tellChanges(): void {
    const w = this.world;
    const story = `${w.zone}/${w.flags.length}/${w.flags.at(-1)}/${w.loop}/${w.difficulty}/${w.lamp}`;
    for (const peer of this.peers) {
      if (peer.story !== story) {
        peer.story = story;
        peer.send({ t: 'story', campaign: campaignOf(w) });
      }
      for (const pid of peer.pids) {
        const held = w.bags.get(pid);
        const seat = this.seats.get(pid);
        if (!held || !seat || seat.bagRev === held.rev) continue;
        seat.bagRev = held.rev;
        peer.send({ t: 'bag', pid, bag: held.bag });
      }
    }
  }
}
