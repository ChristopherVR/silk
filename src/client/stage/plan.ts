import { clamp, lerp } from '../../sim/math.ts';
import { LINES, SCENES, lineStart, lineTicks, sceneAt } from '../../sim/story.ts';
import type { BossKind, Player } from '../../sim/types.ts';
import { ZONES } from '../../sim/zone.ts';
import type { HeroAnim } from '../art/hero.ts';
import { MOUTHS } from '../mouths.gen.ts';

export type CastMember = Pick<Player, 'id' | 'slot' | 'hero' | 'weapon' | 'x' | 'y'>;
export type Gesture = 'rest' | 'point' | 'welcome' | 'protest' | 'chest' | 'wave' | 'hold' | 'offer' | 'listen' | 'run' | 'sew' | 'sigh' | 'read';
export interface Acting {
  face: number;
  mouth: number;
  gesture: Gesture;
  frame: number;
  /** Distinguish a closed lip between words from a silent reaction. */
  speaking?: boolean;
  /** How far Jack's spring extends out of its anchored box. */
  spring?: number;
}
export type Principal = 'penny' | 'specs' | 'iron';
export function principal(name: string): name is Principal {
  return name === 'penny' || name === 'specs' || name === 'iron';
}
export interface Delivery { who: string; id: string; acting: Acting }

/** A neighbour has two hand poses. Change hands on the phrase, and the
 * mouth on individual syllables. An idle greeting is a quiet smile. */
export function neighbourPose(a: Acting | undefined, greeting: boolean, calm: boolean) {
  const raised = a ? ['wave', 'welcome', 'point', 'protest'].includes(a.gesture) : greeting;
  const mouth = a?.mouth ?? 0;
  const beat = a && !calm ? Math.sin(a.frame * Math.PI / 12) : 0;
  const lean = .029 * beat;
  const stretch = calm ? 1 : 1 + .008 * beat + .009 * mouth;
  return { hand: Number(raised), mouth, lean, stretch };
}
export type Motif = 'lens' | 'loom' | 'letter' | 'strip' | 'whole' | 'lock' | 'spool' | 'open' | 'blanket' | 'prints' | 'shine' | 'crown' | 'sleep' | 'impact' | 'poof' | 'spark' | 'title' | 'end' | 'trail' | 'key' | 'bubble' | 'steam';
export type Role =
  | { kind: 'player'; player: CastMember; anim: HeroAnim; frame: number }
  | { kind: 'boss'; boss: BossKind; acting: Acting }
  | { kind: 'friend'; who: 'seamstress' | Principal; acting: Acting; captive: number }
  | { kind: 'prop'; name: string; frame: number }
  | { kind: 'motif'; name: Motif; frame: number; colour: string };
interface Move {
  lift?: number;
  size?: number;
  flip?: boolean;
  lean?: number;
  alpha?: number;
  stretch?: number;
  /** A painted light is diffuse. Only real flame and open doors cast a shadow. */
  glow?: number;
  shadow?: number;
  cast?: boolean;
}
export interface Actor extends Move { key: string; role: Role; x: number; y: number }
export interface Camera { x: number; y: number; width: number; height: number }
const PARTY_GAP = 114;
export const sat = (x: number) => clamp(x, 0, 1);
export const ease = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x));
export const beat = (t: number, start: number, length: number) => ease((t - start) / length);
/** Ballistic rise/fall. Keep the shadow under the take-off and landing points. */
export const hop = (t: number, start: number, length: number) => {
  const p = sat((t - start) / length);
  return 4 * p * (1 - p);
};
export const cycle = (t: number, hold: number, frames: number) => Math.floor(Math.max(0, t) / hold) % frames;
export const threadColours = ['#dc3631', '#3b91db', '#edaa1c', '#519946'];
export function articulation(id: string, ticks: number): number {
  const sound = MOUTHS[id];
  return Number(sound?.[Math.floor(ticks / 4)] ?? 0);
}

/** Sample one performance for both the speaker in the room and the portrait. */
export function delivery(id: string, progress: number): Delivery | undefined {
  const line = LINES[id];
  if (!line) return;
  const t = Math.round(lineTicks(id) * progress);
  const voice = line.who;
  const frame = cycle(t, 4, 24);
  const mouth = articulation(id, t);
  const phrase = Math.floor(t / 64);
  let gesture: Gesture = (['wave', 'offer', 'chest', 'point', 'welcome', 'rest'] as const)[phrase % 6]!;
  let face = 0;
  if (id === 'wake1') {
    face = progress < .28 ? 4 : progress > .7 ? 5 : 0;
    gesture = progress < .31 ? 'wave' : progress < .52 ? 'chest' : progress < .74 ? 'offer' : 'protest';
  } else if (id === 'wake2') {
    face = progress > .66 ? 4 : 5;
    gesture = progress > .72 ? 'protest' : progress > .43 ? 'point' : 'offer';
  } else if (id === 'wake_home' || id === 'wake3') {
    gesture = progress < .4 ? 'point' : progress < .79 ? 'chest' : 'wave';
    face = progress > .83 ? 5 : 0;
  } else if (voice === 'iron') {
    face = progress < .4 ? 5 : progress > .85 ? 3 : 0;
    gesture = progress < .28 ? 'chest' : progress < .49 ? 'point' : progress < .84 ? 'offer' : 'rest';
  } else if (voice === 'penny') {
    face = progress < .22 ? 4 : progress > .67 ? 5 : 1;
    gesture = progress < .21 ? 'wave' : progress < .52 ? 'offer' : progress < .77 ? 'chest' : 'welcome';
  } else if (voice === 'specs') {
    if (id === 'specs6' || id === 'specs10') {
      gesture = progress < .6 ? 'chest' : 'sigh';
      face = 5;
    } else {
      face = progress < .18 ? 4 : progress > .78 ? 1 : 0;
    }
  }
  if (t % 183 < 6 && t >= 183) face = 3;
  if (progress > .96) { face = 0; gesture = 'rest'; }
  return { who: voice, id, acting: { frame, gesture, face, mouth, speaking: progress < 1 } };
}

/** A shot is a read-only sample of the story clock. Positions are in projected
 * world units relative to an actual arena, lamp or workroom floor. Depth is the
 * floor Y before adding height. Scrubbing, pausing and joining are stateless. */
export class Shot {
  readonly actors: Actor[] = [];
  readonly at: ReturnType<typeof sceneAt>;
  readonly t: number;
  readonly p: number;
  readonly first: string;
  readonly voice: string;
  readonly mouth: number;
  readonly fade: number;
  readonly frame: number;
  readonly count: number;
  readonly id: string;
  readonly tick: number;
  readonly players: readonly CastMember[];
  readonly calm: boolean;
  zone = 'box';
  origin: { x: number; y: number } = { x: 0, y: 0 };
  camera: Camera = { x: 0, y: -110, width: 800, height: 450 };
  /** Blend back to the ordinary follow camera while the logo leaves. */
  follow = 0;
  dress = false;
  ambience = .54;
  light = 0xffedcd;
  power = .62;
  jolt = 0;

  constructor(id: string, tick: number, players: readonly CastMember[], calm: boolean) {
    this.id = id;
    this.tick = tick;
    this.players = players;
    this.calm = calm;
    this.at = sceneAt(id, tick);
    const { card, t, ticks, line, index, progress } = this.at;
    this.t = t;
    this.p = sat(t / ticks);
    this.first = card.lines[0] ?? '';
    this.voice = LINES[line]?.who ?? '';
    this.mouth = line ? articulation(line, Math.round(progress * lineTicks(line))) : 0;
    this.count = players.length;
    this.frame = cycle(tick, 4, 24);
    const next = SCENES[id]!.cards[index + 1];
    const close = next?.open === 'fade' || (!next && id !== 'intro' && id !== 'audience');
    this.fade = Math.max(card.open === 'fade' ? 1 - beat(t, 0, 20) : 0, close ? 1 - beat(ticks - t, 0, 16) : 0);
  }

  since(index: number): number { return this.t - lineStart(this.at.card, index); }

  locate(zone: string, point: 'arena' | 'lamp' | 'room' = 'arena'): void {
    this.zone = zone;
    const z = ZONES[zone]!;
    this.origin = point === 'arena' ? z.arenas.find(a => a.id === z.keeper)! : point === 'lamp' ? z.lamps[0]! : { x: 0, y: 0 };
  }

  look(x: number, y: number, width: number, height = width * 9 / 16): void {
    this.camera = { x, y, width, height };
  }

  track(a: readonly [number, number, number], b: readonly [number, number, number], p = ease(this.p)): void {
    const f = this.calm ? 0 : p;
    this.look(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
  }

  add(key: string, role: Role, x: number, y: number, move: Move): void {
    if ((move.alpha ?? 1) <= 0 || (move.size ?? 1) <= 0) return;
    this.actors.push({ key, role, x, y, ...move });
  }

  prop(key: string, name: string, x: number, y: number, move: Move = {}, frame = 0): void {
    this.add(key, { kind: 'prop', name, frame }, x, y, move);
  }

  motif(key: string, name: Motif, x: number, y: number, move: Move = {}, frame = 0, colour = ''): void {
    this.add(key, { kind: 'motif', name, frame, colour }, x, y, move);
  }

  act(who: string, gesture: Gesture, face: number, frame = this.frame): Acting {
    const speaking = this.voice === who;
    return { gesture, frame, face, speaking, mouth: speaking ? this.mouth : 0 };
  }

  friend(who: 'seamstress' | 'penny' | 'specs', x: number, y: number, gesture: Gesture, face: number, move: Move = {}, captive = 0): void {
    this.add(who, { kind: 'friend', who, acting: this.act(who, gesture, face), captive }, x, y,
      { shadow: who === 'seamstress' ? 63 : 43, ...move });
  }

  boss(boss: BossKind, x: number, y: number, gesture: Gesture, face: number, move: Move & { spring?: number } = {}, frame = this.frame): void {
    const { spring, ...pose } = move;
    const acting = this.act(boss, gesture, face, frame);
    if (boss === 'jack' && spring) acting.spring = Math.round(spring / 3) * 3;
    this.add(boss, { kind: 'boss', boss, acting }, x, y, { shadow: boss === 'stitcher' ? 115 : 87, ...pose });
  }

  hero(player: CastMember, x: number, y: number, anim: HeroAnim, frame: number, move: Move = {}): void {
    this.add('hero' + player.id, { kind: 'player', player, anim, frame }, x, y, { shadow: 30, ...move });
  }

  /** Reserve a little more than a head's width between adjacent players.
   * The camera and the nearest props need the same measure. */
  get spread(): number { return PARTY_GAP * Math.max(0, this.count - 1); }

  /** Always give every seat a place, including couches with repeated heroes. */
  party(x: number, y: number, side = 1, celebrate = false): void {
    this.players.forEach((player, i) => {
      const t = this.tick + i * 13;
      const jump = celebrate ? hop(t % 93, 15, 32) : 0;
      this.hero(player, x - side * i * PARTY_GAP, y + (i % 2) * 36 - i * 5, jump ? 'cheer' : 'listen',
        jump ? Math.floor((t % 93 - 15) * 6 / 32) : cycle(t, 7, 12), { flip: side < 0, lift: jump * 49 });
    });
  }

  burst(x: number, y: number, elapsed: number, size = 1, what: 'poof' | 'impact' | 'shine' = 'impact'): void {
    if (elapsed < 0 || elapsed >= 24 || this.calm) return;
    const frame = Math.floor(elapsed / 4);
    // Draw in front of the hand or prop being struck, even above head height.
    const depth = Math.max(112, y);
    this.motif(what + x, what, x, depth, { lift: depth - y, size: size * (.67 + .5 * beat(elapsed, 0, 12)), alpha: 1 - beat(elapsed, 8, 16) },
      what === 'shine' ? Math.min(frame, 4) : frame);
  }
}
