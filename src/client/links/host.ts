import { Caller, type House } from '../../net/caller.ts';
import { FROM_GUEST, pack } from '../../net/frame.ts';
import type { LobbyAsk, LobbySay } from '../../net/lobby.ts';
import { PROTOCOL, type ClientMsg, type ServerMsg } from '../../net/protocol.ts';
import { PACKS } from '../../sim/packs.ts';
import { DT, type Campaign, type Profile } from '../../sim/types.ts';
import { Couch } from './couch.ts';
import { switchboard } from './dial.ts';
import type { LinkEvents, Via } from './link.ts';
import Metronome from './metronome.worker.ts?worker';
import { Peer } from './peer.ts';

/** Somebody on the line, whether or not they have sat down yet. */
interface Guest {
  peer: Peer;
  caller: Caller;
}
/** Enough for a full party and a few people being told that it is one. */
const MOST = 8;
/** To say hello once they are through, and to go without saying anything at all. A phone in a pocket still speaks up once a minute. */
const [HELLO, SILENT] = [20_000, 75_000];
/** Never more than this at once, or a laptop that has been asleep would play out the whole night. */
const CATCH_UP = 15;

/** Mods added in this browser stay on the couch: guests do not have them. */
const mine = () => PACKS.filter((p) => p.from === 'yours');
function withoutMine(p: Profile): Profile {
  const gear = new Set(mine().flatMap((q) => q.gear));
  if (!gear.size) return p;
  const { bag } = p;
  const weapons = Object.fromEntries(Object.entries(bag.weapons).filter(([id]) => !gear.has(id)));
  const left = Object.keys(weapons)[0] as Profile['bag']['weapon'] | undefined;
  return { ...p, bag: { ...bag, weapons, weapon: gear.has(bag.weapon) && left ? left : bag.weapon, charms: bag.charms.filter((id) => !gear.has(id)), worn: bag.worn.filter((id) => !gear.has(id)) } };
}
const housePacks = (c: Campaign): Campaign => ({ ...c, flags: c.flags.filter((f) => !mine().some((p) => f === `pack:${p.id}`)) });

/**
 * Hosting from this browser. The room is in this tab, exactly as it is for couch play, and friends
 * elsewhere sit down at it too. The server only puts them through.
 */
export class Host extends Couch {
  private ws: WebSocket | null = null;
  /** By our own count. The switchboard's numbers start again whenever it does, and people we know may still be here. */
  private readonly guests = new Set<Guest>();
  /** Who the switchboard means by each number, for as long as this call to it lasts. */
  private readonly lines = new Map<number, Guest>();
  private readonly mods: string;
  private readonly direct: boolean;
  private readonly house: House;
  private readonly clock = new Metronome();
  private last = performance.now();
  private retry = 0;
  private wait = 1000;
  private done = false;
  /** One squeezing does for everybody. */
  private readonly packed = new WeakMap<ServerMsg, ReturnType<typeof pack>>();

  constructor(profiles: Profile[], campaign: Campaign, mods: string, direct: boolean, on: LinkEvents) {
    super(profiles.map(withoutMine), housePacks(campaign), on);
    this.mods = mods;
    this.direct = direct;
    this.house = {
      mods: () => mods,
      tidy: withoutMine,
      room: (m) => (m.room === this.room.code ? this.room : `No room called ${m.room}.`),
    };
    this.clock.onmessage = () => this.pump();
    this.dial();
  }

  /** Somebody else sitting down here gets no more than the first did. */
  override send(m: ClientMsg): void {
    super.send(m.t === 'add' ? { ...m, profile: withoutMine(m.profile) } : m);
  }

  override get via(): Via {
    return 'host';
  }

  // ---- the switchboard

  private dial(): void {
    const ws = this.ws = new WebSocket(switchboard());
    ws.binaryType = 'arraybuffer';
    let why = 'Could not reach the server.';
    ws.onopen = () => this.ask({ t: 'host', v: PROTOCOL, mods: this.mods, want: this.room.code, resume: this.ways?.resume, direct: this.direct });
    ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
      if (typeof data !== 'string') {
        if (data.byteLength > 4) this.lines.get(new DataView(data).getUint32(0))?.peer.take(new Uint8Array(data.slice(4)), 'relay');
        return;
      }
      const m = JSON.parse(data) as LobbySay;
      if (m.t === 'error') why = m.msg;
      this.told(m);
    };
    ws.onclose = () => {
      this.ws = null;
      if (this.done) return;
      // Never got as far as a room.
      if (!this.room.code) {
        this.close();
        return this.on.lost(why);
      }
      this.lines.clear();
      for (const g of [...this.guests]) g.peer.relayGone();
      // Those who are here directly play on. Keep trying, so that others can still come.
      this.retry = window.setTimeout(() => this.dial(), this.wait);
      this.wait = Math.min(30_000, this.wait * 2);
    };
  }
  private ask(m: LobbyAsk): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private told(m: LobbySay): void {
    switch (m.t) {
      case 'line': {
        const first = !this.room.code;
        this.wait = 1000;
        this.ways = m;
        if (m.room !== this.room.code) {
          this.room.code = m.room;
          if (!first) this.on.code(m.room);
        }
        if (first) this.open();
        break;
      }
      case 'ring': this.answer(m.from); break;
      case 'note': this.lines.get(m.from)?.peer.note(m.note); break;
      case 'gone': this.lines.get(m.from)?.peer.relayGone(); break;
      default: break;
    }
  }
  private ways: Extract<LobbySay, { t: 'line' }> | null = null;

  // ---- guests

  private answer(id: number): void {
    const { ways } = this;
    if (!ways || this.guests.size >= MOST) return this.ask({ t: 'hang', to: id });
    const peer = new Peer({
      caller: false, direct: ways.direct, ice: ways.ice, limits: FROM_GUEST,
      note: (note) => this.lines.get(id) === guest && this.ask({ t: 'note', to: id, note }),
      relay: ways.relay ? (frame) => this.lines.get(id) === guest && this.relay(id, frame) : null,
    }, {
      ready: () => {},
      moved: () => caller.remind(),
      text: (text) => caller.hear(text, performance.now()),
      lost: () => this.hangUp(guest),
    });
    const caller = new Caller({
      send: (m) => {
        const loose = m.t === 'snap' || m.t === 'pong';
        let frame = this.packed.get(m);
        // Written down now, because the room goes on changing what is in it.
        if (!frame) this.packed.set(m, frame = pack(JSON.stringify(m), loose));
        peer.send(frame, loose);
      },
      // The reason has to get there before the line goes.
      hangUp: () => void setTimeout(() => this.hangUp(guest), 500),
    }, this.house);
    const guest: Guest = { peer, caller };
    this.guests.add(guest);
    this.lines.set(id, guest);
    peer.open();
    setTimeout(() => !caller.seated && this.hangUp(guest), HELLO);
  }
  private relay(id: number, frame: Uint8Array): void {
    if (this.ws?.readyState !== WebSocket.OPEN || (this.ws.bufferedAmount > 256_000 && frame[0]! & 2)) return;
    const out = new Uint8Array(frame.length + 4);
    new DataView(out.buffer).setUint32(0, id);
    out.set(frame, 4);
    this.ws.send(out);
  }
  private hangUp(g: Guest): void {
    if (!this.guests.delete(g)) return;
    g.caller.gone();
    g.peer.close();
    for (const [id, o] of this.lines) {
      if (o !== g) continue;
      this.lines.delete(id);
      this.ask({ t: 'hang', to: id });
    }
  }

  // ---- time

  override tick(): void {
    this.last = performance.now();
    super.tick();
  }
  /** The page only draws, and so only steps, while somebody is looking at it. Friends elsewhere still are. */
  private pump(): void {
    const now = performance.now();
    for (const g of this.guests) if (g.peer.quietFor > SILENT) this.hangUp(g);
    if (!document.hidden && now - this.last < 200) return;
    const due = Math.floor((now - this.last) / 1000 / DT);
    if (due > CATCH_UP) this.last = now;
    else this.last += due * DT * 1000;
    for (let i = 0; i < Math.min(due, CATCH_UP); i++) super.tick();
  }

  override close(): void {
    if (this.done) return;
    this.done = true;
    clearTimeout(this.retry);
    this.clock.terminate();
    for (const { caller } of this.guests) if (caller.seated) caller.refuse('The host has gone home. What you found is yours to keep.');
    const { ws } = this;
    // Give that a moment to arrive.
    setTimeout(() => {
      for (const { peer } of this.guests) peer.close();
      this.guests.clear();
      ws?.close();
    }, 600);
    super.close();
  }
}
