import type { IncomingHttpHeaders } from 'node:http';
import { isIP, SocketAddress } from 'node:net';
import { Bucket } from '../net/bucket.ts';

/** One address: a household, a school, or somebody up to no good. */
interface Visitor {
  sockets: number;
  /** Opening rooms and lines. */
  opens: Bucket;
  /** Codes that led nowhere. Three million codes is only a lot if you cannot try them all. */
  misses: Bucket;
  knocks: Bucket;
}
const MOST_SOCKETS = 2000;
const MOST_EACH = 32;

/** Who may connect, how often, and how many at once. */
export class Guard {
  private readonly visitors = new Map<string, Visitor>();
  private readonly origins: string[];
  private readonly proxied: boolean;
  private sockets = 0;

  /** `origins` are other sites whose pages may play here. `proxied` believes the last address our own proxy wrote down. */
  constructor(o: { origins?: string[]; proxied?: boolean } = {}) {
    this.origins = o.origins ?? [];
    this.proxied = o.proxied ?? false;
  }

  /** The address to hold to account. Behind a proxy everyone would otherwise look like the proxy. */
  addressOf(req: { headers: IncomingHttpHeaders; socket: { remoteAddress?: string } }): string {
    const said = this.proxied ? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim() : '';
    const ip = isIP(said) ? said : req.socket.remoteAddress ?? '?';
    if (isIP(ip) !== 6) return ip;
    // Use the same spelling for equivalent addresses, including IPv4 mapped into IPv6.
    const address = new SocketAddress({ address: ip.split('%', 1)[0], family: 'ipv6' }).address;
    if (address.startsWith('::ffff:')) return address.slice(7);
    // One household has a whole /64 of IPv6 addresses, so go by the first half. Runs of noughts are left out when it is written down.
    const [head, tail] = address.split('::').map((s) => (s ? s.split(':') : []));
    const all = tail ? [...head!, ...Array<string>(Math.max(0, 8 - head!.length - tail.length)).fill('0'), ...tail] : head!;
    return all.slice(0, 4).join(':');
  }

  /** A page on another site can open a socket here with no questions asked by the browser, so ask. Things that are not browsers send no origin. */
  welcomes(req: { headers: IncomingHttpHeaders }): boolean {
    const { origin, host } = req.headers;
    if (origin === undefined) return true;
    try {
      const page = new URL(origin);
      if (page.origin !== origin || (page.protocol !== 'https:' && page.protocol !== 'http:')) return false;
      if (this.origins.includes(origin)) return true;
      // A proxy terminates HTTPS. Its public page must also be secure.
      return page.host === host && (!this.proxied || page.protocol === 'https:');
    } catch {
      return false;
    }
  }

  private of(address: string): Visitor {
    let v = this.visitors.get(address);
    if (!v) this.visitors.set(address, v = { sockets: 0, opens: new Bucket(0.1, 12), misses: new Bucket(0.2, 12), knocks: new Bucket(2, 60) });
    return v;
  }

  enter(address: string, now: number): boolean {
    const v = this.of(address);
    if (!v.knocks.take(now) || this.sockets >= MOST_SOCKETS || v.sockets >= MOST_EACH) return false;
    v.sockets++;
    this.sockets++;
    return true;
  }
  leave(address: string): void {
    this.of(address).sockets--;
    this.sockets--;
  }
  mayOpen(address: string, now: number): boolean {
    return this.of(address).opens.take(now);
  }
  /** Call when a code leads nowhere. */
  missed(address: string, now: number): void {
    this.of(address).misses.take(now);
  }
  /** They have been trying codes. Ask before looking one up, or a lucky guess would still get in. */
  guessing(address: string, now: number): boolean {
    return !this.of(address).misses.has(now);
  }

  /** Forget everyone with nothing open and nothing owed. */
  sweep(now: number): void {
    for (const [address, v] of this.visitors) if (!v.sockets && v.opens.full(now) && v.misses.full(now) && v.knocks.full(now)) this.visitors.delete(address);
  }
  get known(): number {
    return this.visitors.size;
  }
}
