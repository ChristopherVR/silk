import { MAX_PLAYERS, type Profile } from '../sim/types.ts';
import { Bucket } from './bucket.ts';
import { PROTOCOL, parseClientMsg, type ClientMsg, type ServerMsg } from './protocol.ts';
import type { Room, Seated } from './room.ts';

export type Hello = Extract<ClientMsg, { t: 'hello' }>;

/** Whoever runs the rooms: our server, or somebody hosting from their own browser. */
export interface House {
  /** The exact set of packs in play. See sim/packs.ts. */
  mods: () => string;
  /** The room they asked for, or why they cannot have it. */
  room: (m: Hello) => Room | string;
  /** Go through somebody's bags at the door, if anything has to be left there. */
  tidy?: (p: Profile) => Profile;
}
export interface CallerLine {
  send: (m: ServerMsg) => void;
  hangUp: () => void;
}

/** Four on one couch send 240 inputs a second. Nobody needs much more than that. */
const TALK = [320, 640] as const;
const BYTES = [220_000, 440_000] as const;
/** Menu choices, people sitting down and getting up. */
const ASKS = [20, 40] as const;

/**
 * One stranger's connection, wherever it comes from: a socket on the server, or a data channel or
 * a relay in somebody's browser. Nothing reaches a Room without passing through here.
 */
export class Caller {
  private seat: Seated | null = null;
  private done = false;
  private readonly talk = new Bucket(...TALK);
  private readonly bytes = new Bucket(...BYTES);
  private readonly asks = new Bucket(...ASKS);
  private readonly line: CallerLine;
  private readonly house: House;

  constructor(line: CallerLine, house: House) {
    this.line = line;
    this.house = house;
  }

  get seated(): boolean {
    return this.seat !== null;
  }

  /** Whatever they sent. `now` is in milliseconds, from any clock that keeps going forwards. */
  hear(text: string, now: number): void {
    if (this.done) return;
    if (!this.talk.take(now) || !this.bytes.take(now, text.length)) return this.refuse('Too much at once.');
    const m = parseClientMsg(text);
    if (!m) return;
    if (this.seat) {
      // Inputs and pings are the steady hum. Anything else in bulk is somebody leaning on the bell.
      if (m.t !== 'in' && m.t !== 'ping' && !this.asks.take(now)) return;
      return this.seat.receive(m.t === 'add' ? { ...m, profile: this.tidy(m.profile) } : m);
    }
    if (m.t !== 'hello') return;
    if (m.v !== PROTOCOL) return this.refuse('Your game is out of date. Refresh the page.');
    if (m.mods !== this.house.mods()) return this.refuse('This house has had some rooms added. Refresh the page.');
    if (!m.players.length) return this.refuse('No players.');
    const room = this.house.room(m);
    if (typeof room === 'string') return this.refuse(room);
    if (room.playerCount + m.players.length > MAX_PLAYERS) return this.refuse('That party is full.');
    this.seat = room.join(this.line.send, m.players.map(this.tidy));
  }
  private readonly tidy = (p: Profile): Profile => this.house.tidy?.(p) ?? p;

  /** They have lost some of what we sent: tell them again whatever is only told once. */
  remind(): void {
    this.seat?.remind();
  }

  refuse(msg: string): void {
    if (this.done) return;
    this.line.send({ t: this.seat ? 'bye' : 'error', msg });
    this.gone();
    this.line.hangUp();
  }

  /** The line has gone dead. */
  gone(): void {
    this.done = true;
    this.seat?.leave();
    this.seat = null;
  }
}
