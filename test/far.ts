import type { ClientMsg, ServerMsg } from '../src/net/protocol.ts';
import { parseClientMsg } from '../src/net/protocol.ts';
import { Room, type Seated } from '../src/net/room.ts';
import { parseServerMsg } from '../src/net/trust.ts';
import { Foresight, runner, type View } from '../src/client/foresight.ts';
import type { BossKind, Campaign, GameEvent, HeroId, Player, PlayerInput, Profile } from '../src/sim/types.ts';
import { embark, newCampaign } from '../src/sim/world.ts';
import { BODY } from '../src/sim/stage.ts';
import { isVoyage } from '../src/sim/voyage.ts';
import { bossOf, party, zoneWith } from './helpers.ts';

/** A line between two houses: every message is this many ticks on its way, give or take, and some never get there. */
export interface Line { oneWay: number; jitter?: number; loss?: number }
export const HALF_A_SECOND: Line = { oneWay: 15, jitter: 3, loss: 0.02 };

/**
 * A guest playing in somebody else's room over a bad line, with the real room and the real client
 * and nothing but the line made up. One call to `tick` is a sixtieth of a second for everybody.
 */
export class Far {
  readonly room: Room;
  readonly sight: Foresight;
  readonly pid: number;
  view: View | null = null;
  /** Everything the guest has been shown, and when. */
  readonly events: { at: number; e: GameEvent }[] = [];
  now = 0;
  private readonly seat: Seated;
  private readonly line: Required<Line>;
  private down: { at: number; text: string }[] = [];
  private up: { at: number; text: string }[] = [];
  private dice = 12345;

  constructor(line: Line, campaign: Campaign, profile: Profile) {
    this.line = { jitter: 0, loss: 0, ...line };
    this.room = new Room('TESTS', 7, campaign);
    this.seat = this.room.join((m) => this.post(this.down, m, m.t === 'snap'), [profile]);
    this.pid = this.room.world.players[0]!.id;
    this.sight = new Foresight([runner(this.pid)], { away: true, clock: () => (this.now * 1000) / 60, send: (pid, i, was) => this.post(this.up, { t: 'in', pid, i, was }, true) });
  }
  private roll(): number {
    this.dice = (Math.imul(this.dice, 1103515245) + 12345) & 0x7fffffff;
    return this.dice / 0x7fffffff;
  }
  private post(way: { at: number; text: string }[], m: ServerMsg | ClientMsg, loose: boolean): void {
    if (loose && this.roll() < this.line.loss) return;
    way.push({ at: this.now + this.line.oneWay + Math.floor(this.roll() * (this.line.jitter + 1)), text: JSON.stringify(m) });
  }
  private arrive(way: { at: number; text: string }[]): string[] {
    const here = way.filter((m) => m.at <= this.now);
    here.forEach((m) => way.splice(way.indexOf(m), 1));
    return here.sort((a, b) => a.at - b.at).map((m) => m.text);
  }

  tick(brain: (v: View, p: Player) => Partial<PlayerInput>): void {
    this.now++;
    for (const t of this.arrive(this.up)) this.seat.receive(parseClientMsg(t)!);
    this.room.tick();
    for (const t of this.arrive(this.down)) {
      const m = parseServerMsg(t);
      if (!m) throw new Error(`A guest would not believe this: ${t.slice(0, 300)}`);
      if (m.t === 'snap' || m.t === 'news') this.sight.hear(m);
    }
    const { view } = this;
    this.sight.step(() => ({ mx: 0, my: 0, ax: 0, ay: 0, buttons: 0, ...(view ? brain(view, view.players.find((p) => p.id === this.pid)!) : {}) }));
    this.view = this.sight.view(0);
    for (const e of this.view?.events ?? []) this.events.push({ at: this.now, e });
  }
  get me(): Player {
    return this.sight.runners[0]!.now!;
  }
  get truth(): Player {
    return this.room.world.players.find((p) => p.id === this.pid)!;
  }
}

/** A guest in a boss's arena, with the fight about to start. */
export function farDuel(kind: BossKind, hero: HeroId, line: Line, o: { level?: number; sharp?: number; flags?: string[] } = {}): Far {
  const z = zoneWith(kind);
  const a = z.arenas.find((q) => q.id === kind)!;
  const trip = isVoyage(z.id);
  const { p, bag } = (() => {
    const { w, ps } = party([hero], 'box', o);
    return { p: ps[0]!, bag: w.bags.get(ps[0]!.id)!.bag };
  })();
  const flags = ['seen:intro', 'seen:door', 'seen:quilt', 'seen:audience', ...(o.flags ?? []), ...(trip ? ['boss:baron'] : []), ...(a.needs ? [a.needs] : [])];
  const far = new Far(line, { ...newCampaign(), lamp: trip ? 'box' : z.lamps[0]!.id, flags }, { name: 'Far', hero, stats: p.stats, buttons: 0, bag });
  const { world } = far.room;
  if (trip) embark(world, z.id);
  world.enemies = world.enemies.filter((e) => e.kind === kind);
  // On a stage everybody has to come out of the wings on their own feet.
  Object.assign(far.truth, z.stage ? { x: a.x - a.r + 130, y: a.y - BODY } : { x: a.x - 45, y: a.y + a.r * 0.6 });
  for (let i = 0; i < 90; i++) far.tick(() => ({}));
  return far;
}
export { bossOf };
