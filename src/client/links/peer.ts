import { Bucket } from '../../net/bucket.ts';
import { Frame, unpack, type Limits } from '../../net/frame.ts';
import type { IceServer, Note } from '../../net/lobby.ts';

type Bytes = Uint8Array<ArrayBuffer>;
export interface PeerEvents {
  /** There is a way through. Only the one who called hears this. */
  ready: () => void;
  text: (text: string) => void;
  /** Now going another way. Whatever was in the air on the old one may be lost. */
  moved: () => void;
  lost: (why: string) => void;
}
export interface PeerWays {
  /** Whether we are the one who called, and so make the offer. */
  caller: boolean;
  /** Both ends are happy to know each other's address. */
  direct: boolean;
  ice: IceServer[];
  /** Hand a note to the switchboard. */
  note: (n: Note) => unknown;
  /** Send a frame by way of the switchboard, or null if it does not carry them. */
  relay: ((frame: Bytes) => unknown) | null;
  /** What they may send us. */
  limits: Limits;
}

/** How long to look for a way through before settling for the relay. */
const PATIENCE = 7000;
/** A direct line that has been silent this long is not coming back. Somebody walked out of the Wi-Fi. */
const SILENCE = 2500;
/** Past this much waiting to go out, snapshots are skipped. */
const BEHIND = 128_000;

/**
 * One other browser. Talks to it directly if the two can find a way to, and by the relay if not or
 * if that way stops working. Whoever called decides which; the other answers the way it was spoken to.
 *
 * There are two channels. `main` loses nothing and keeps things in order. `quick` gives up on
 * anything a tenth of a second late, so one lost packet never holds up the news behind it.
 */
export class Peer {
  way: 'none' | 'direct' | 'relay' = 'none';
  private readonly o: PeerWays;
  private readonly on: PeerEvents;
  private pc: RTCPeerConnection | null = null;
  private main: RTCDataChannel | null = null;
  private quick: RTCDataChannel | null = null;
  private relay: PeerWays['relay'];
  private done = false;
  private heard = performance.now();
  private readonly timers: number[] = [];
  /** Things that must stay in order go through here one by one, since squeezing takes a different time for each. */
  private going: Promise<unknown> = Promise.resolve();
  private coming: Promise<unknown> = Promise.resolve();
  /** Candidates that came before we knew who from. */
  private early: RTCIceCandidateInit[] | null = [];
  private suggestions = 0;
  private readonly frames: Bucket;
  private readonly bytes: Bucket;

  constructor(o: PeerWays, on: PeerEvents) {
    this.o = o;
    this.on = on;
    this.relay = o.relay;
    this.frames = new Bucket(o.limits.frames, o.limits.frames * 2);
    this.bytes = new Bucket(o.limits.bytes, o.limits.bytes * 2);
  }

  open(): void {
    if (this.o.direct && typeof RTCPeerConnection === 'function') this.meet();
    if (!this.o.caller) return;
    if (!this.pc) return this.settle();
    this.timers.push(window.setTimeout(() => this.way === 'none' && this.settle(), PATIENCE), window.setInterval(() => {
      if (this.way === 'direct' && performance.now() - this.heard > SILENCE) this.settle();
    }, 500));
  }

  private meet(): void {
    const pc = this.pc = new RTCPeerConnection({ iceServers: this.o.ice });
    this.main = this.channel('main', 0, {});
    this.quick = this.channel('quick', 1, { ordered: false, maxPacketLifeTime: 100 });
    pc.onicecandidate = ({ candidate: c }) => c?.candidate && this.o.note({ k: 'ice', candidate: c.candidate, mid: c.sdpMid ?? '', line: c.sdpMLineIndex ?? 0 });
    pc.onconnectionstatechange = () => (pc.connectionState === 'failed' || pc.connectionState === 'closed') && this.broke();
    if (this.o.caller) void this.offer(pc).catch(() => this.broke());
  }
  private channel(name: string, id: number, o: RTCDataChannelInit): RTCDataChannel {
    const c = this.pc!.createDataChannel(name, { ...o, negotiated: true, id });
    c.binaryType = 'arraybuffer';
    c.onmessage = (e) => e.data instanceof ArrayBuffer ? this.take(new Uint8Array(e.data), 'direct') : this.end('They are not making any sense.');
    c.onclose = () => this.broke();
    c.onopen = () => {
      if (!this.o.caller || this.way !== 'none' || this.main?.readyState !== 'open' || this.quick?.readyState !== 'open') return;
      this.heard = performance.now();
      this.way = 'direct';
      this.on.ready();
    };
    return c;
  }
  private async offer(pc: RTCPeerConnection): Promise<void> {
    await pc.setLocalDescription();
    this.o.note({ k: 'offer', sdp: pc.localDescription!.sdp });
  }

  /** A note from their browser to ours. */
  note(n: Note): void {
    const { pc } = this;
    if (!pc || this.done) return;
    if (n.k === 'ice') {
      if (++this.suggestions > 60) return;
      const c = { candidate: n.candidate, sdpMid: n.mid, sdpMLineIndex: n.line };
      if (this.early) this.early.push(c);
      else pc.addIceCandidate(c).catch(() => {});
      return;
    }
    if ((n.k === 'offer') === this.o.caller || pc.remoteDescription || pc.signalingState === 'closed') return;
    void (async () => {
      await pc.setRemoteDescription({ type: n.k, sdp: n.sdp });
      const early = this.early ?? [];
      this.early = null;
      for (const c of early) pc.addIceCandidate(c).catch(() => {});
      if (n.k === 'answer') return;
      await pc.setLocalDescription();
      this.o.note({ k: 'answer', sdp: pc.localDescription!.sdp });
    })().catch(() => this.broke());
  }

  /** The direct way is shut. */
  private broke(): void {
    if (this.done || !this.pc) return;
    this.shutDirect();
    if (this.o.caller) this.settle();
    else if (!this.relay) this.end('They have gone.');
  }
  private shutDirect(): void {
    for (const c of [this.main, this.quick]) if (c) c.onopen = c.onclose = c.onmessage = null;
    if (this.pc) this.pc.onicecandidate = this.pc.onconnectionstatechange = null;
    // This closes its channels too.
    this.pc?.close();
    this.pc = this.main = this.quick = null;
  }

  /** Use the relay from here on, if there is one. */
  private settle(): void {
    if (this.done || this.way === 'relay') return;
    const first = this.way === 'none';
    this.shutDirect();
    if (!this.relay) return this.end(first ? 'Could not get through to the host. One of your networks does not allow it.' : 'The connection was lost.');
    this.way = 'relay';
    if (first) this.on.ready();
    else this.on.moved();
  }
  /** The switchboard has gone, or they have hung up on it. A direct line does not need it. */
  relayGone(): void {
    this.relay = null;
    if (this.way !== 'direct' || !this.pc) this.end('The connection was lost.');
  }

  send(frame: Promise<Bytes>, loose: boolean): void {
    if (this.done) return;
    const go = async () => this.put(await frame, loose);
    if (loose) void go();
    else this.going = this.going.then(go);
  }
  private put(frame: Bytes, loose: boolean): void {
    if (this.done) return;
    if (this.way === 'relay') return void this.relay?.(frame);
    const c = loose ? this.quick : this.main;
    if (this.way !== 'direct' || c?.readyState !== 'open' || (loose && c.bufferedAmount > BEHIND)) return;
    try {
      c.send(frame);
    } catch { /* It shut while we were talking. onclose says so. */ }
  }

  /** A frame has come in. */
  take(frame: Bytes, by: 'direct' | 'relay'): void {
    if (this.done) return;
    const now = this.heard = performance.now();
    if (!this.frames.take(now) || !this.bytes.take(now, frame.length)) return this.end('Too much at once.');
    if (!this.o.caller && by !== this.way) {
      const first = this.way === 'none';
      this.way = by;
      if (!first) this.on.moved();
    }
    const read = async () => {
      const text = await unpack(frame, this.o.limits);
      if (this.done) return;
      if (text === null) this.end('They are not making any sense.');
      else this.on.text(text);
    };
    if ((frame[0] ?? 0) & Frame.Loose) void read();
    else this.coming = this.coming.then(read);
  }
  get quietFor(): number {
    return performance.now() - this.heard;
  }

  private end(why: string): void {
    if (this.done) return;
    this.close();
    this.on.lost(why);
  }
  close(): void {
    if (this.done) return;
    this.done = true;
    for (const t of this.timers) clearInterval(t);
    this.relay = null;
    const { pc, main } = this;
    // Let the last thing said get out of the door first.
    if (main?.readyState === 'open' && main.bufferedAmount) {
      for (const c of [main, this.quick!]) c.onopen = c.onclose = c.onmessage = null;
      pc!.onicecandidate = pc!.onconnectionstatechange = null;
      setTimeout(() => pc!.close(), 300);
      this.pc = this.main = this.quick = null;
    } else this.shutDirect();
  }
}
