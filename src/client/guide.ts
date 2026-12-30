import { PLAYER, levelCost } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { remaining, snagFlag, type Snag } from '../sim/snags.ts';
import { NAMES } from '../sim/story.ts';
import { blinkLeft, rideAt } from '../sim/terrain.ts';
import type { Player } from '../sim/types.ts';
import { isVoyage, placeAt, STOPS, stopOf } from '../sim/voyage.ts';
import { exitsOf, isFloored, type Zone } from '../sim/zone.ts';
import { apart, Paths, type Crossing, type Point, type Route } from './path.ts';
import type { View } from './session.ts';

export const COLOURS = ['red', 'blue', 'gold', 'green'];
export interface Guide {
  from: Point;
  steps: Point[];
  title: string;
  action: string;
  kind: 'road' | 'fight' | 'cut' | 'run' | 'cross' | 'lamp' | 'rescue' | 'talk' | 'recover';
  /** A nearby end to mark, not a new instruction at the edge of the camera. */
  end?: Point;
  /** Fixed end of the journey, even when only the next stretch is on the map. */
  target?: Point;
  petals?: boolean;
  timed?: boolean;
}
interface Goal { to: Point; title: string; action: string; rescue?: boolean; visit?: 'talk' | 'recover' }
export interface RouteChoice extends Goal {
  id: string;
  snag?: Snag;
  trip?: { note: string; icon: string };
  done?: boolean;
}
function nearest<T extends Point>(from: Point, points: T[], previous?: Point, margin = 0) {
  const best = points.reduce<T | undefined>((a, b) => !a || apart(from, b) < apart(from, a) ? b : a, undefined);
  if (!previous || !best) return best;
  const held = points.find(q => previous.x === q.x && previous.y === q.y);
  return held && apart(from, held) < apart(from, best) + margin ? held : best;
}
const names: Record<string, string> = { drawer: 'Red thread', laundry: 'Blue thread', pantry: 'Gold thread', attic: 'Green thread', floor: 'Silver thread' };

// A voyage has its own route and one-use lamps. The door at the start
// abandons the voyage, even at the last stop. Only offer the onward doors.
function onward(z: Zone, flags: string[]) {
  return z.exits.filter(e => e.needs?.some(f => f.startsWith('run:')) && e.needs.every(f => flags.includes(f)));
}

function voyageGoal(z: Zone, flags: string[], p: Point, previous?: Point): Goal | undefined {
  const title = `Voyage  ${stopOf(z.id) + 1} / ${STOPS}`;
  const won = (id: string) => flags.includes('run:' + id);
  const friend = nearest(p, z.captives.filter(c => won(c.guard) && !flags.includes('ally:' + c.id)), previous, 245);
  if (friend) return { title, action: `Free ${NAMES[friend.id]}`, to: friend, rescue: true };
  const target = z.arenas.find(a => BOSSES[a.id].mini && !won(a.id)) ?? z.arenas.find(a => !won(a.id));
  if (target) return { title, action: `Find ${BOSSES[target.id].name.replace(/^The /, 'the ')}`, to: target };
  const doors = onward(z, flags);
  const door = nearest(p, doors, previous, 360);
  if (door) return { title, action: doors.length > 1 ? 'Choose the next stop' : 'Sail home with the prize', to: door };
}

/** The current story destination. Decisions between branches remain the player's. */
export function destination(z: Zone, flags: string[], p: Point, previous?: Point): Goal | undefined {
  if (isVoyage(z.id)) return voyageGoal(z, flags, p, previous);
  const done = (b: string) => flags.includes(`boss:${b}`);
  const open = exitsOf(z, flags).filter((e) => !e.needs || e.needs.every((f) => flags.includes(f)));
  const waiting = z.captives.filter(a => done(a.guard) && !flags.includes(`ally:${a.id}`) && (z.keeper === a.guard || apart(p, a) < 930));
  // Point to the friend Auntie mentioned. A player who steps right up to a
  // different prisoner can help them first without juggling two objectives.
  const captive = waiting.find(a => apart(p, a) < 105) ?? waiting.find(a => a.id === 'penny') ?? nearest(p, waiting, previous, 245);
  if (captive) return { to: captive, title: 'A friend in need', action: `Free ${NAMES[captive.id]}`, rescue: true };
  if (z.keeper && !done(z.keeper)) {
    const boss = z.arenas.find((a) => a.id === z.keeper);
    if (!boss) return;
    const title = names[z.id] ?? z.name;
    if (z.id === 'drawer' && !flags.includes('snag:fluff') && p.y > 3950 && p.x < -2640 && p.x > -3890) {
      return { to: z.snags![0]!.points[0]!, title, action: 'Follow the gold stitches' };
    }
    if (z.id === 'floor') {
      // Either side of the hollow has its own candle bridge.
      const connected = ['lever:joists', 'wick:deep', 'wick:webs'].some((f) => flags.includes(f));
      const side = z.switches.find((s) => s.sets === (p.x < -580 ? 'wick:webs' : 'wick:deep'));
      if (side && !flags.includes(side.sets) && (!connected || apart(p, side) < 1250)) {
        return { to: side, title, action: apart(p, side) < 480 ? 'Strike the candle to cross' : 'Find a bridge candle' };
      }
      const centre = z.switches.find((s) => s.sets === 'wick:hollow');
      const across = Math.abs(p.x - 200) > 1300 && side && flags.includes(side.sets) && p.y < 180;
      if (centre && !flags.includes(centre.sets)) {
        const action = across ? 'Cross the candle bridge' : apart(p, centre) < 480 ? 'Strike the last candle' : 'Find the last bridge candle';
        return { to: centre, title, action };
      }
      if (across || (p.y < -1010 && p.y > -2610 && Math.abs(p.x) < 700)) {
        return { to: boss, title, action: 'Cross the candle bridge' };
      }
    }
    return { to: boss, title, action: `Find ${BOSSES[z.keeper].name.replace(/^The /, 'the ')}` };
  }
  const four = COLOURS.every((c) => flags.includes(`thread:${c}`));
  if (z.keeper === 'stitcher' && done('stitcher')) return;
  if (z.id === 'quilt' || z.id === 'box') {
    if (done('stitcher')) return;
    if (z.id === 'box' && !four && flags.includes('thread:red') && !flags.includes('home') && !flags.includes('seen:specs')) {
      const specs = z.npcs.find(n => n.id === 'specs');
      if (specs) return { title: 'The Sewing Box', action: 'Talk to Auntie Specs', to: specs, visit: 'talk' };
    }
    const targets = z.id === 'box' ? [four ? 'machine' : 'quilt']
      : !done('baron') ? ['drawer'] : !flags.includes('home') || four ? ['box']
      : !done('mangle') && !done('kettle') ? ['laundry', 'pantry']
      : !done('mangle') ? ['laundry'] : !done('kettle') ? ['pantry'] : ['attic'];
    // Small movements near a fork shouldn't keep swapping the suggested door.
    const door = nearest(p, open.filter((e) => targets.includes(e.to)), previous, 430);
    if (!door) return;
    const title = targets.length === 2 ? 'Choose blue or gold' : four ? 'Four threads gathered' : names[door.to] ?? z.name;
    const action = door.to === 'quilt' ? 'Return to the Patchwork' : `Go to ${door.label.replace(/^The /, 'the ')}`;
    return { title, to: door, action };
  }
  if (z.keeper) {
    const door = nearest(p, open.filter((e) => e.to === z.exits[0]?.to));
    if (door) return { to: door, title: z.name, action: door.label };
  }
}

/** Show local activities only while they are in reach. A skipped encounter never redirects the journey. */
function activity(z: Zone, v: View, p: Player, map: Paths, last?: Guide, tracking?: RouteChoice): Guide | undefined {
  for (const [i, s] of (z.snags ?? []).entries()) {
    if (tracking && tracking.snag !== s) continue;
    const a = v.snags[i];
    if (!a || v.flags.includes(snagFlag(s))) continue;
    const left = remaining(s, a);
    const active = last?.title === s.name && last.kind === s.kind;
    const q = nearest(p, left, active ? last.end : undefined, 125);
    if (!q) continue;
    const d = apart(p, q);
    const title = s.name;
    if (s.kind === 'fight') {
      const foe = nearest(p, v.enemies.filter((e) => a.foes.includes(e.id) && e.hp > 0));
      const engaged = last?.kind === 'fight' && last.title === title;
      if (d > (engaged ? 890 : 690) && (!foe || apart(p, foe) > (engaged ? 720 : 435))) continue;
      if (!a.left && !foe) continue;
      const wave = Math.min(s.waves.length, a.wave + Number(!foe));
      const steps = foe && apart(foe, p) > 320 ? map.local(p, foe) : [];
      return { title, from: p, steps, kind: 'fight', action: `${foe ? 'Defeat the patrol' : 'Incoming!'}  ·  ${wave} / ${s.waves.length}` };
    }
    const continuing = a.mask && d < (s.kind === 'cut' ? 1400 : 970) && s.points.some((b) => apart(b, p) < 605);
    if (d > (a.mask ? 590 : 430) + (active ? 95 : 0) && !continuing) continue;
    // Don't abandon a checkpoint a couple of strides before it can be lit.
    if (!a.mask && last?.kind === 'lamp' && last.end && apart(p, last.end) < 410 &&
        z.lamps.some(l => l === last.end && !v.flags.includes(`lamp:${l.id}`))) continue;
    const steps = map.local(p, q);
    if (!steps.length) continue;
    const score = `${s.points.length - left.length} / ${s.points.length}`;
    if (s.kind === 'cut') {
      const bridge = z.floor.some((f) => f.needs === snagFlag(s));
      return { title, from: p, steps, end: q, kind: 'cut', action: `${bridge ? 'Cut the bows to cross' : 'Strike the red bows'}  ·  ${score}` };
    }
    const clock = !a.mask ? 'Chase the buttons' : a.left > 0 ? `Bonus  ${Math.ceil(a.left / 6) / 10}s` : 'Gather the rest';
    return { title, from: p, steps, end: q, kind: 'run', timed: !a.mask || a.left > 0, action: `${clock}  ·  ${score}` };
  }
}

/** Timetables are deterministic. Find the next boarding window once per wait,
 * then count down against the same tick that animates the vehicles. */
const expected = new WeakMap<Crossing, number>();
function boarding(z: Zone, crossing: Crossing, now: number) {
  const train = crossing.via === 'train';
  const { from } = crossing;
  const rides = z.rides?.filter(r => !r.hits && !!r.loop === train &&
    (train || r.stops.some(([x, y]) => x === from.x && y === from.y))) ?? [];
  const here = (t: number) => rides.find(r => apart(rideAt(r, t), from) < (train ? 168 : 65) &&
    apart(rideAt(r, t + (train ? 10 : 26)), from) < (train ? 168 : 100));
  const ready = here(now);
  if (ready) {
    expected.delete(crossing);
    return { ready, countdown: '' };
  }
  let due = expected.get(crossing);
  if (!due || due < now || due - now > 900) {
    due = undefined;
    for (let t = now + 6; t <= now + 900; t += 6) if (here(t)) {
      due = t;
      expected.set(crossing, t);
      break;
    }
  }
  return { countdown: due ? `  ·  ${Math.max(1, Math.ceil((due - now) / 60))}s` : '' };
}

function transport(z: Zone, v: View, p: Point, aim: Goal, route: Route, map: Paths): Guide | undefined {
  const { title } = aim;
  const crossing = route.crossing;
  const riding = z.rides?.find((r) => !r.hits && apart(p, rideAt(r, v.now)) < r.r - 8);
  if (riding && !riding.loop) {
    const boat = rideAt(riding, v.now);
    const bank = nearest(boat, riding.stops.map(([x, y]) => ({ x, y })))!;
    // Read the field from shore. A player at the trailing edge is too far out to find a land tile.
    const ashore = apart(boat, bank) < 40 ? map.from(bank, aim.to) : undefined;
    const off = ashore?.steps.length && (!ashore.crossing || apart(ashore.crossing.from, bank) > 80);
    return { title, kind: 'cross', action: off ? 'Step off onto the bank' : 'Stay on the raft', from: p,
      steps: off ? ashore.steps : apart(boat, p) > 60 ? [boat] : [] };
  }
  if (riding && (!crossing || apart(p, crossing.from) > 120)) {
    const off = (p.y < -2330 && p.x < 0) || (p.y > -820 && p.x > 0);
    return { title, kind: 'cross', action: off ? 'Step off onto the bank' : 'Ride the truck across', from: p, steps: off ? route.steps : [] };
  }
  if (!crossing || apart(crossing.from, p) > 700) return;
  const { via, from } = crossing;
  const guide: Guide = { title, from: p, steps: route.steps, kind: 'cross', action: '', end: route.steps.at(-1) };
  if (via === 'ribbon') guide.action = 'Run onto the ribbon post';
  if (via === 'boat') guide.action = 'Take the paper boat';
  if (via === 'spring') guide.action = 'Step onto the spring';
  if (via === 'train') {
    guide.action = 'Dodge the engine, board a truck';
    const platform = { x: from.x - Math.sign(from.x) * 148, y: from.y };
    if (apart(p, platform) < 300) {
      guide.steps = [platform];
      guide.end = platform;
      const { ready: truck, countdown } = boarding(z, crossing, v.now);
      guide.action = 'Wait for a truck' + countdown;
      if (truck) {
        guide.action = 'Step onto the truck!';
        guide.steps = [rideAt(truck, v.now)];
        guide.end = undefined;
      }
    }
  }
  if (via === 'ferry') {
    const { ready: boat, countdown } = boarding(z, crossing, v.now);
    guide.action = apart(p, from) > 370 ? 'Go to the dock' : boat ? 'Step onto the raft' : 'Wait for a raft' + countdown;
    if (boat) guide.steps = [...guide.steps, rideAt(boat, v.now)];
  }
  return guide;
}

/** Allow enough time for a normal walk all the way across. Never ask anyone to wait on a vanishing floor. */
function petals(z: Zone, v: View, p: Player, steps: Point[], going = false): boolean | undefined {
  if (!z.blinks?.some((b) => b.at.kind === 'circle' && apart(b.at, p) < 560)) return;
  let at: Point = p;
  let distance = 0;
  let crossing = false;
  for (const s of steps) {
    distance += apart(at, s);
    at = s;
    if (distance > 1400 || (!crossing && distance > (going ? 380 : 310))) break;
    if (isFloored(z, s.x, s.y, v.flags)) {
      if (crossing) break;
      continue;
    }
    crossing = true;
    if (!isFloored(z, p.x, p.y, v.flags)) return true;
    const arrival = v.now + distance * 60 / p.mods.speed;
    // Require more margin to start than to continue. A change of grid cell can
    // shorten the forecast by a few ticks while the player is already moving.
    const lead = going ? 2 : 12;
    if (!z.blinks.some((b) => b.at.kind === 'circle' && apart(b.at, s) < b.at.r - PLAYER.radius && blinkLeft(b, arrival - lead) > (going ? 12 : 33))) return false;
  }
  return crossing || undefined;
}

const SIDE_TRIPS = new Map([
  ['trunk', { note: 'Voyage  ·  Three stops', icon: 'trunk' }],
  ['theatre', { note: 'Side trip  ·  Three acts', icon: 'gate_theatre' }],
  ['sill', { note: 'Side trip  ·  High winds', icon: 'gate_sill' }],
  ['musicbox', { note: 'Side trip  ·  Dancing petals', icon: 'gate_musicbox' }],
]);

/** The map can pin a side trip, or one of the two open paths after returning home.
 * Keep a race's first marker as its starting line until somebody collects one. */
export function routeChoices(z: Zone, v: View, p: Player, mine = [p.id]): RouteChoice[] {
  const choices: RouteChoice[] = [];
  // In a shared camera game a guest can pin their own loss for the whole party.
  for (const g of v.graves) {
    if (g.zone !== z.id || !mine.includes(g.player)) continue;
    const who = v.players.find(q => q.id === g.player);
    const title = mine.length > 1 && who ? `${who.name}’s buttons` : 'Lost buttons';
    choices.push({ id: `grave:${g.id}`, title, action: `Recover ${g.amount} button${g.amount === 1 ? '' : 's'}`, to: g, visit: 'recover' });
  }
  if (z.id === 'quilt' && v.flags.includes('home') && v.flags.includes('boss:baron') &&
      !v.flags.includes('boss:mangle') && !v.flags.includes('boss:kettle')) {
    for (const e of exitsOf(z, v.flags)) if (e.to === 'laundry' || e.to === 'pantry') {
      choices.push({ id: e.to, title: names[e.to]!, action: `Go to ${e.label.replace(/^The /, 'the ')}`, to: e });
    }
  }
  // Keep the hidden passages a discovery. Only signpost named, open doors.
  if (isVoyage(z.id)) {
    const doors = onward(z, v.flags);
    if (doors.length > 1) for (const e of doors) choices.push({
      id: 'sail:' + e.to, title: e.label, action: `Sail to ${e.label.replace(/^The /, 'the ')}`, to: e,
      trip: { note: `Next stop  ·  ${stopOf(e.to) + 1} / ${STOPS}`, icon: 'gate_' + placeAt(e.to) },
    });
  } else {
    for (const e of exitsOf(z, v.flags)) {
      if (e.secret || e.needs?.some(f => !v.flags.includes(f))) continue;
      const trip = SIDE_TRIPS.get(e.to);
      if (trip && (e.to !== 'theatre' || v.flags.includes('boss:baron'))) choices.push({
        id: 'trip:' + e.to, title: e.label, action: `Enter ${e.label.replace(/^The /, 'the ')}`, to: e, trip,
      });
    }
  }
  for (const n of z.npcs) {
    if (n.needs && !v.flags.includes(n.needs)) continue;
    if (n.id !== 'iron' && n.id !== 'penny' && n.id !== 'specs') continue;
    const action = n.id === 'iron' ? 'Sharpen a weapon' : n.id === 'penny' ? 'Shop for supplies' : 'Ask about the threads';
    choices.push({ id: `npc:${n.id}`, title: NAMES[n.id]!, action, to: n, visit: 'talk' });
  }
  for (const [i, snag] of (z.snags ?? []).entries()) {
    const id = snagFlag(snag), state = v.snags[i];
    const left = state ? remaining(snag, state) : snag.points;
    const start = snag.kind === 'run' && !state?.mask;
    const to = (!start && nearest(p, left)) || snag.points[0]!;
    const action = snag.kind === 'run' ? 'Find the golden buttons' : snag.kind === 'cut' ? 'Find the red bows' : 'Find the patrol';
    choices.push({ id, to, title: snag.name, action, snag, done: v.flags.includes(id) });
  }
  return choices;
}

export class GuideBook {
  private map?: Paths;
  private zone?: Zone;
  private floor = -1;
  private preferred?: Point;
  private pin?: { zone: string; id: string };
  current?: Guide;

  get following(): string | undefined { return this.pin?.id; }

  /** This is a local preference. A guest can take a different route from their host. */
  follow(z?: Zone, id?: string): void {
    this.pin = z && id ? { zone: z.id, id } : undefined;
    this.current = undefined;
    this.preferred = undefined;
  }

  read(z: Zone, v: View, mine: number[]): Guide | undefined {
    if (this.pin && (this.pin.zone !== z.id || v.flags.includes(this.pin.id))) this.follow();
    const p = v.players.find((q) => mine.includes(q.id) && q.hp > 0);
    const guide = p && !v.scene && !v.wipe && v.fight !== 'active' && !z.stage && !z.pack
      ? this.choose(z, v, p, mine) : undefined;
    // Every destination uses the same clock. A nearby lamp, enemy or prize
    // across a gap must not override the warning to wait for a petal.
    const go = guide && p ? petals(z, v, p, guide.steps, this.current?.petals) : undefined;
    this.current = guide && go !== undefined ? {
      from: guide.from, steps: go ? guide.steps : [], title: guide.title, kind: 'cross',
      action: go ? 'Cross the petals now!' : 'Wait for the next petal', petals: go,
    } : guide;
    return this.current;
  }

  private choose(z: Zone, v: View, p: Player, mine: number[]): Guide | undefined {
    if (p.state === 'fly' || p.state === 'zip' || p.state === 'fall') return;
    const selected = this.pin && routeChoices(z, v, p, mine).find(o => o.id === this.pin!.id);
    if (this.pin && !selected) this.follow();
    const aim = selected ?? destination(z, v.flags, p, this.zone === z ? this.preferred : undefined);
    if (!aim) return;
    this.preferred = aim.to;
    if (!this.map || z !== this.zone || v.open !== this.floor) {
      this.map = new Paths(z, v.open);
      this.zone = z;
      this.floor = v.open;
    }
    if (!aim.rescue && !aim.visit) {
      const event = activity(z, v, p, this.map, this.current, selected);
      if (event) return event;
    }
    const route = this.map.from(p, aim.to);
    // Some bridges only exist after a switch is thrown. Don't point into the gap.
    if (selected && !route.steps.length && !z.rides?.some(r => apart(p, rideAt(r, v.now)) < r.r)) {
      this.follow();
      return this.choose(z, v, p, mine);
    }
    const move = transport(z, v, p, aim, route, this.map);
    if (move) return move;
    const { steps } = route;
    // The last checkpoint is often at the side of the path, clear of the
    // landing. Offer it on approach without turning back a player who ran past.
    const finalLamp = !selected && z.keeper && !v.flags.includes(`boss:${z.keeper}`) ? z.lamps.at(-1) : undefined;
    const sailing = isVoyage(z.id);
    const skipRest = sailing && (selected || v.players.every(q => q.hp >= q.mods.hp && q.flasks >= q.mods.flasks));
    const lamp = nearest(p, z.lamps.filter((l) => {
      if (v.flags.includes(`lamp:${l.id}`)) return false;
      if (skipRest) return false;
      const d = apart(l, p);
      const radius = l === finalLamp ? 725 : 530;
      if (this.current?.kind === 'lamp' && this.current.end === l) return d < radius + 100;
      if (d >= radius) return false;
      if (d < 150) return true;
      return steps.slice(0, 14).some(q => apart(l, q) < Math.min(radius - 95, d - 32));
    }));
    if (lamp && !aim.rescue && !aim.visit) {
      const afford = p.buttons >= levelCost(p.stats);
      const approach = this.map.local(p, lamp);
      const action = sailing ? 'One rest here to refill' : afford ? 'Light the lamp and level up' : 'Light the lamp to save';
      if (approach.length) return { title: lamp.name ?? z.name, action, from: p, steps: approach, end: lamp, kind: 'lamp' };
    }
    const end = steps.length && apart(steps.at(-1)!, aim.to) < 8 ? aim.to : undefined;
    return { title: aim.title, action: aim.action, from: p, steps, end, target: aim.to, kind: aim.rescue ? 'rescue' : aim.visit ?? 'road' };
  }
}
