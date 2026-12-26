import type { ClientMsg, ServerMsg } from '../../net/protocol.ts';
import type { Link, LinkEvents, Via } from './link.ts';

export interface Weather {
  /** There and back, in milliseconds. */
  ping: number;
  /** The most that any one message takes on top, and the share of loose ones that never arrive. */
  jitter: number;
  loss: number;
}
const LOOSE = new Set<string>(['in', 'ping', 'snap', 'pong'] satisfies (ClientMsg | ServerMsg)['t'][]);

/** `?ping=500&jitter=60&loss=2` on the address of the dev build, for joining a room as if from the other side of the world. */
const asked = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const weather: Weather | null = Number(asked.get('ping')) > 0
  ? { ping: Number(asked.get('ping')), jitter: Number(asked.get('jitter') ?? 40), loss: Number(asked.get('loss') ?? 1) / 100 }
  : null;

/** A bad line, on top of a real one. For trying things out: nobody needs one of these otherwise. */
export class Slow implements Link {
  private readonly inner: Link;
  private readonly w: Weather;
  /** What must arrive also arrives in order, so nothing may overtake the last of it. */
  private readonly last = { up: 0, down: 0 };
  private done = false;

  constructor(make: (on: LinkEvents) => Link, on: LinkEvents, w: Weather) {
    this.w = w;
    this.inner = make({ ...on, hear: (m) => this.carry('down', m.t, () => on.hear(m)) });
  }
  private carry(way: 'up' | 'down', kind: string, go: () => void): void {
    const loose = LOOSE.has(kind);
    if (loose && Math.random() < this.w.loss) return;
    let at = performance.now() + this.w.ping / 2 + Math.random() * this.w.jitter;
    if (!loose) at = this.last[way] = Math.max(at, this.last[way]);
    setTimeout(() => !this.done && go(), at - performance.now());
  }
  get via(): Via {
    return this.inner.via;
  }
  send(m: ClientMsg): void {
    const copy = structuredClone(m);
    this.carry('up', m.t, () => this.inner.send(copy));
  }
  close(): void {
    this.done = true;
    this.inner.close();
  }
}
