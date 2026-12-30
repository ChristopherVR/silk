import { dist } from '../sim/math.ts';
import { isAway } from '../sim/threats.ts';
import type { Campaign, GameEvent, Player, PlayerInput, Profile, World } from '../sim/types.ts';
import { addPlayer, applyAct, campaignOf, createWorld, removePlayer, stepWorld } from '../sim/world.ts';
import type { ClientMsg, ServerMsg, Snapshot } from './protocol.ts';

/** Snapshots per second = 60 / SNAP_EVERY online. Loopback sends every tick. */
export const SNAP_EVERY = 3;
/** Inputs waiting their turn. A line that hiccups for a second hands over a second's worth at once. */
const MAX_QUEUE = 90;
/** Inputs saved up while none came, so that whoever was cut off catches up with themselves and does not stay behind for good. */
const MAX_CREDIT = 60;
/** Ticks to wait for somebody before standing them still. Far away, a third of a second of nothing is only the weather. */
const [STARVED, STARVED_AWAY] = [20, 45];
/** Snapshots each threat is repeated in, in case the first ones are lost. */
const TOLD = 4;
/** What has to be heard of, even if a snapshot goes missing. The rest is sparks and noises. */
const NEWS: ReadonlySet<GameEvent['e']> = new Set<GameEvent['e']>(['line', 'loot', 'talk', 'curio', 'solved', 'snag', 'rescue', 'rest', 'fight', 'victory', 'voyage', 'zone', 'wipe', 'levelup', 'down', 'revived', 'chest', 'lit']);

interface Seat {
  queue: PlayerInput[];
  /** Input allowance: refills one per tick, so sending faster never means moving faster. */
  credit: number;
  starved: number;
  /** Last bag revision its owner was told about. */
  bagRev: number;
  /** The newest input heard. Over a line that loses things they are sent more than once. */
  heard: number;
}

/** Everyone who hears from the room equally often. */
interface Beat {
  every: number;
  /** Events since these peers were last told anything. */
  events: GameEvent[];
}

interface Peer {
  send: (m: ServerMsg) => void;
  pids: number[];
  beat: Beat;
  /** Last story state sent, as a cheap fingerprint. */
  story: string;
}

/** What a connection holds on to once it is in. */
export interface Seated {
  receive: (m: ClientMsg) => void;
  leave: () => void;
  /** Say again whatever is only said when it changes. */
  remind: () => void;
}

/** `brief` leaves off the decimals nobody can see, which are a third of what goes down the line. */
export function snapshot(w: World, events: GameEvent[] = w.events, brief = false): Snapshot {
  const { tick, zone, graves, wind, fight, arena, puzzles, open, scene, wipe, rites } = w;
  const players = brief ? w.players.map(trimmed) : w.players;
  return {
    tick, zone, players, wind, fight, arena, puzzles, snags: w.snags.map((s) => ({ ...s })), open, scene, wipe, events, rites,
    graves: graves.filter((g) => g.zone === zone),
    enemies: w.enemies.filter((e) => players.some((p) => dist(p.x, p.y, e.x, e.y) < EARSHOT)).map(({ mem: _mem, ...e }) => ({ ...e, x: round(e.x), y: round(e.y), z: round(e.z) })),
    projectiles: w.projectiles.map((b) => ({ ...b, x: round(b.x), y: round(b.y), vx: round(b.vx), vy: round(b.vy), hit: [] })),
    rings: w.rings.map((r) => ({ ...r, struck: [] })),
    threats: brief ? w.threats.filter((t) => t.to > tick - SNAP_EVERY * TOLD) : [],
    hazards: w.hazards.map((h) => ({ ...h, x: round(h.x), y: round(h.y), x2: round(h.x2), y2: round(h.y2), struck: [] })),
  };
}
/** Regulars further off than this from everybody are not worth mentioning. Wider than any screen. */
const EARSHOT = 2600;
const round = (v: number) => Math.round(v * 10) / 10;
/** Fine enough that prediction starts from the same spot, give or take a thousandth of a step. */
const fine = (v: number) => Math.round(v * 1000) / 1000;
function trimmed(p: Player): Player {
  const q = { ...p };
  for (const k in q) {
    const v = q[k as keyof Player];
    if (typeof v === 'number') (q as Record<string, unknown>)[k] = fine(v);
  }
  return q;
}

/** One party's game. Knows nothing about sockets or browsers. */
export class Room {
  code: string;
  readonly world: World;
  private readonly snapEvery: number;
  private readonly seats = new Map<number, Seat>();
  private readonly peers = new Set<Peer>();
  private readonly beats: Beat[] = [];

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

  /** Attach a connection. One connection can hold several couch players. `every` is how many ticks go by between snapshots. */
  join(send: Peer['send'], profiles: Profile[], every = this.snapEvery): Seated {
    let beat = this.beats.find((b) => b.every === every);
    if (!beat) this.beats.push(beat = { every, events: [] });
    const peer: Peer = { send, pids: [], beat, story: '' };
    for (const p of profiles) this.seat(peer, p);
    this.peers.add(peer);
    send({ t: 'welcome', room: this.code, pids: [...peer.pids] });
    return {
      // A message can still be on its way in when its sender has gone, and must not seat a ghost.
      receive: (m) => void (this.peers.has(peer) && this.receive(peer, m)),
      leave: () => {
        this.peers.delete(peer);
        for (const pid of [...peer.pids]) this.unseat(peer, pid);
        if (![...this.peers].some((p) => p.beat === peer.beat)) this.beats.splice(this.beats.indexOf(peer.beat), 1);
      },
      remind: () => {
        peer.story = '';
        for (const pid of peer.pids) this.seats.get(pid)!.bagRev = 0;
      },
    };
  }

  /** Send everyone home. */
  close(why: string): void {
    for (const peer of this.peers) peer.send({ t: 'bye', msg: why });
    this.peers.clear();
  }

  private seat(peer: Peer, profile: Profile): number | null {
    const p = addPlayer(this.world, profile);
    if (!p) return null;
    peer.pids.push(p.id);
    this.seats.set(p.id, { queue: [], credit: 0, starved: 0, bagRev: 0, heard: 0 });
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
        for (const i of m.was ? [...m.was, m.i] : [m.i]) {
          if (i.seq <= seat.heard) continue;
          seat.heard = i.seq;
          seat.queue.push(i);
          if (seat.queue.length > MAX_QUEUE) seat.queue.shift();
        }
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
      seat.credit = Math.min(seat.credit + 1, MAX_CREDIT);
      const take: PlayerInput[] = [];
      // Drain at most two per tick so a burst after a hiccup catches up smoothly.
      while (take.length < 2 && seat.credit >= 1 && seat.queue.length > (take.length ? 2 : 0)) {
        const i = seat.queue.shift()!;
        // Nobody has seen what has not happened yet.
        take.push(i.seen ? { ...i, seen: Math.min(i.seen, this.world.tick) } : i);
        seat.credit--;
      }
      if (take.length) seat.starved = 0;
      else if (++seat.starved > (isAway(p) ? STARVED_AWAY : STARVED)) {
        // Connection stalled: stand still rather than freeze mid-swing forever.
        take.push({ seq: p.lastSeq, mx: 0, my: 0, ax: 0, ay: 0, buttons: 0 });
      }
      inputs.set(p.id, take);
    }
    stepWorld(this.world, inputs);
    const { events, tick } = this.world;
    this.world.events = [];
    for (const beat of this.beats) {
      if (events.length) beat.events.push(...events);
      if (tick % beat.every !== 0) continue;
      const far = beat.every > 1;
      const news = far ? beat.events.filter((e) => NEWS.has(e.e)) : [];
      const tell = (m: ServerMsg) => this.peers.forEach((peer) => peer.beat === beat && peer.send(m));
      if (news.length) tell({ t: 'news', tick, events: news });
      tell({ t: 'snap', s: snapshot(this.world, far ? beat.events.filter((e) => !NEWS.has(e.e)) : beat.events, far) });
      beat.events = [];
      this.tellChanges(beat);
    }
  }

  /** Bags and story progress are bulky and rarely change, so they travel separately. */
  private tellChanges(beat: Beat): void {
    const w = this.world;
    const story = `${w.zone}/${w.flags.length}/${w.flags.at(-1)}/${w.loop}/${w.difficulty}/${w.lamp}`;
    for (const peer of this.peers) {
      if (peer.beat !== beat) continue;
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
