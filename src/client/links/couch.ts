import type { ClientMsg } from '../../net/protocol.ts';
import { Room, SNAP_EVERY, type Seated } from '../../net/room.ts';
import type { Campaign, Profile } from '../../sim/types.ts';
import type { Link, LinkEvents, Via } from './link.ts';

/** Couch play is the online game with the server living in this tab. */
export class Couch implements Link {
  readonly room: Room;
  protected readonly on: LinkEvents;
  private seat: Seated | null = null;
  private readonly profiles: Profile[];

  constructor(profiles: Profile[], campaign: Campaign, on: LinkEvents) {
    this.on = on;
    this.profiles = profiles;
    this.room = new Room('', (Math.random() * 2 ** 31) | 0, structuredClone(campaign), SNAP_EVERY);
  }

  get via(): Via {
    return 'couch';
  }

  /** Everyone at this screen sits down. They are told everything, every tick: it costs nothing to say. */
  open(): this {
    // Clone right away, as a socket would: the room keeps mutating its own objects.
    this.seat ??= this.room.join((m) => {
      const copy = structuredClone(m);
      queueMicrotask(() => this.seat && this.on.hear(copy));
    }, this.profiles, 1);
    return this;
  }

  send(m: ClientMsg): void {
    this.seat?.receive(m);
  }
  tick(): void {
    if (this.seat) this.room.tick();
  }
  close(): void {
    this.seat?.leave();
    this.seat = null;
  }
}
