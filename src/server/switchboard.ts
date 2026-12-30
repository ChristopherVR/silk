import { randomBytes } from 'node:crypto';
import { Bucket } from '../net/bucket.ts';
import { Frame, FROM_GUEST, FROM_HOST } from '../net/frame.ts';
import type { IceServer, LobbyAsk, LobbySay } from '../net/lobby.ts';
import { MAX_PLAYERS } from '../sim/types.ts';

/** One end of a line: a socket, as far as the switchboard cares. */
export interface End {
  say: (m: LobbySay) => void;
  /** Pass on a frame of the game, as it came. */
  carry: (frame: Uint8Array) => void;
  /** How much is still waiting to go out. */
  readonly backlog: number;
  close: () => void;
}
interface Guest {
  end: End;
  bytes: Bucket;
  frames: Bucket;
  notes: Bucket;
}
interface Line {
  host: End;
  code: string;
  resume: string;
  direct: boolean;
  mods: string;
  guests: Map<number, Guest>;
  bytes: Bucket;
  frames: Bucket;
  notes: Bucket;
}

/** Three guests' worth of snapshots is an eighth of this. */
const HOST_BYTES = [900_000, 2_000_000] as const;
const GUEST_BYTES = [160_000, 400_000] as const;
/** Match the browsers' two-second burst allowance. A host sends to every other seat. */
const frames = (rate: number) => new Bucket(rate, rate * 2);
/** Each browser has a dozen or so addresses to suggest. */
const GUEST_NOTES = [4, 60] as const;
const HOST_NOTES = [16, 240] as const;
/** More than fit in a party, because somebody may still be hanging up while somebody else calls. */
const MOST_GUESTS = 8;
/** A host retries every thirty seconds at most. Allow several attempts after a disconnect. */
const RESUME_MS = 120_000;
/** Past this, whatever may be dropped is. Past the second, they are not listening at all. */
const [BEHIND, LOST] = [256_000, 2_000_000];

/**
 * Puts players through to somebody hosting from their own browser. It passes their notes to and fro
 * while they work out how to talk directly, and carries the game for those who cannot. It never
 * looks inside a frame, and knows nothing about the game.
 */
export class Switchboard {
  private readonly lines = new Map<string, Line>();
  private readonly dropped = new Map<string, { resume: string; until: number }>();
  /** Which end is on which line, so that hanging up is quick. */
  private readonly ends = new Map<End, { line: Line; id: number }>();
  private nextId = 1;
  private readonly most: number;
  private readonly relay: boolean;
  private readonly ice: () => IceServer[];
  private readonly code: () => string;

  /** `code` deals a room code that nothing else is using. */
  constructor(o: { most: number; relay: boolean; ice: () => IceServer[]; code: () => string }) {
    this.most = o.most;
    this.relay = o.relay;
    this.ice = o.ice;
    this.code = o.code;
  }

  has(code: string): boolean {
    return this.lines.has(code);
  }
  get size(): number {
    return this.lines.size;
  }

  /** Open a line. `free` says whether the code they had before may be theirs again. */
  open(host: End, ask: Extract<LobbyAsk, { t: 'host' }>, free: (code: string) => boolean): void {
    if (this.ends.has(host)) return;
    if (this.lines.size >= this.most) return this.refuse(host, 'The server is full.');
    const old = this.dropped.get(ask.want);
    const code = old && old.until > performance.now() && old.resume === ask.resume && free(ask.want) ? ask.want : this.code();
    this.dropped.delete(code);
    const line: Line = {
      host, code, resume: randomBytes(24).toString('base64url'), direct: ask.direct, mods: ask.mods, guests: new Map(),
      bytes: new Bucket(...HOST_BYTES), frames: frames(FROM_HOST.frames * (MAX_PLAYERS - 1)), notes: new Bucket(...HOST_NOTES),
    };
    this.lines.set(code, line);
    this.ends.set(host, { line, id: 0 });
    host.say({ t: 'line', room: code, resume: line.resume, ice: ask.direct ? this.ice() : [], direct: ask.direct, relay: this.relay });
  }

  call(guest: End, ask: Extract<LobbyAsk, { t: 'call' }>): void {
    const line = this.lines.get(ask.room);
    if (!line || this.ends.has(guest)) return;
    if (ask.mods !== line.mods) return this.refuse(guest, 'This house has had some rooms added. Refresh the page.');
    if (line.guests.size >= MOST_GUESTS) return this.refuse(guest, 'That line is busy. Try again in a moment.');
    const id = this.nextId++;
    line.guests.set(id, { end: guest, bytes: new Bucket(...GUEST_BYTES), frames: frames(FROM_GUEST.frames), notes: new Bucket(...GUEST_NOTES) });
    this.ends.set(guest, { line, id });
    line.host.say({ t: 'ring', from: id });
    guest.say({ t: 'line', room: line.code, ice: line.direct ? this.ice() : [], direct: line.direct, relay: this.relay });
  }

  /** Something from an end that is already on a line. */
  hear(end: End, ask: LobbyAsk, now: number): void {
    const on = this.ends.get(end);
    if (!on) return;
    const { line, id } = on;
    if (ask.t === 'note') {
      const guest = id ? line.guests.get(id) : line.guests.get(ask.to);
      if (!guest || !(id ? guest.notes : line.notes).take(now)) return;
      (id ? line.host : guest.end).say({ t: 'note', from: id, note: ask.note });
    } else if (ask.t === 'hang' && !id) {
      const guest = line.guests.get(ask.to);
      if (guest) this.drop(guest.end, true);
    }
  }

  /** A frame of the game. From a host it starts with who it is for; to a host, with who it is from. */
  carry(end: End, frame: Uint8Array, now: number): void {
    const on = this.ends.get(end);
    if (!on || !this.relay) return end.close();
    const { line, id } = on;
    const source = id ? line.guests.get(id)! : line;
    const most = id ? FROM_GUEST.frame : FROM_HOST.frame + 4;
    if (frame.length > most || !source.frames.take(now) || !source.bytes.take(now, frame.length)) return this.refuse(end, 'Too much at once.');
    if (id) {
      if (frame.length < 2 || this.swamped(line.host, frame[0]!)) return;
      const out = new Uint8Array(frame.length + 4);
      new DataView(out.buffer).setUint32(0, id);
      out.set(frame, 4);
      return line.host.carry(out);
    }
    if (frame.length < 6) return;
    const guest = line.guests.get(new DataView(frame.buffer, frame.byteOffset).getUint32(0));
    if (guest && !this.swamped(guest.end, frame[4]!)) guest.end.carry(frame.subarray(4));
  }
  private swamped(to: End, kind: number): boolean {
    if (to.backlog > LOST) {
      to.close();
      return true;
    }
    return to.backlog > BEHIND && (kind & Frame.Loose) !== 0;
  }

  private refuse(end: End, msg: string): void {
    end.say({ t: 'error', msg });
    end.close();
  }

  /** An end has gone, or is being shown out. */
  drop(end: End, shut = false): void {
    const on = this.ends.get(end);
    if (!on) return;
    this.ends.delete(end);
    const { line, id } = on;
    if (id) {
      line.guests.delete(id);
      line.host.say({ t: 'gone', from: id });
    } else {
      this.lines.delete(line.code);
      this.dropped.set(line.code, { resume: line.resume, until: performance.now() + RESUME_MS });
      if (this.dropped.size > this.most) this.dropped.delete(this.dropped.keys().next().value!);
      // They may be talking to the host directly, and not need this line at all. Their pages know.
      for (const g of line.guests.values()) {
        this.ends.delete(g.end);
        g.end.say({ t: 'gone', from: 0 });
      }
    }
    if (shut) end.close();
  }
}
