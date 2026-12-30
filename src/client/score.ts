import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { type Card, type CardArt, SCENES, cardTicks, sceneAt } from '../sim/story.ts';
import type { BossKind } from '../sim/types.ts';
import { placeAt } from '../sim/voyage.ts';
import { ZONES } from '../sim/zone.ts';
import type { View } from './session.ts';

/** Songs with a hot layer: <id>.heat.opus, the same length, faded in over the top when things get lively. */
export const HOT = new Set([
  'drawer', 'laundry', 'pantry', 'attic', 'machine', 'jar', 'floor', 'quilt', 'globe', 'spice', 'reef', 'jungle', 'moon',
  'baron', 'mangle', 'kettle', 'jack', 'stitcher', 'mothking', 'tusk', 'cayenne', 'octavo', 'flora', 'lune', 'mini', 'scrap', 'roam', 'daft',
  'musicbox', 'sill', 'prima', 'vane', 'secret', 'theatre', 'panto', 'undertow', 'rumble',
]);
/** Mini-bosses share four records. Anyone not named here gets `mini`. */
const MINI: Partial<Record<string, string>> = {
  marshal: 'scrap', crackjaw: 'scrap', pinch: 'scrap', stag: 'scrap', comet: 'scrap',
  cuckoo: 'roam', fortune: 'roam', underbed: 'roam', brolly: 'roam', dapple: 'roam', soak: 'scrap', cheese: 'scrap', eight: 'scrap',
  wobble: 'daft', oddsock: 'daft', goose: 'daft', bunny: 'daft', enough: 'daft',
};
/**
 * What each picture of the storybook sounds like: the record, and the noise of wherever it is. '' is silence, and
 * `here` is wherever the players are. A shot can say otherwise with `music` or `air` of its own.
 */
export const PLATES: Record<CardArt, { music: string; air: string }> = {
  lane: { music: 'tailor', air: 'lane' },
  duet: { music: 'tailor', air: 'workroom' },
  // She goes, and the band goes with her. One small box is left playing.
  leaving: { music: 'letter', air: 'doorway' },
  letter: { music: 'letter', air: 'hearth' },
  // It waited completely: nothing but the clock.
  waiting: { music: '', air: 'house' },
  shroud: { music: 'dread', air: 'sewing' },
  machine: { music: 'dread', air: 'machine' },
  oath: { music: 'pomposo', air: 'drawer' },
  warning: { music: 'drawer', air: 'drawer' },
  velvet: { music: 'fencing', air: 'drawer' },
  lamp: { music: 'hope', air: 'drawer' },
  title: { music: 'upandat', air: 'title' },
  freed: { music: 'letter', air: 'here' },
  spool: { music: 'hope', air: 'here' },
  king: { music: 'letter', air: 'here' },
  door: { music: 'dread', air: 'behind' },
  // The needle stays up. For the first time since winter nothing in the house is going.
  needle: { music: '', air: 'still' },
  dawn: { music: 'ending', air: 'dawn' },
  cloth: { music: 'ending', air: 'morning' },
  chair: { music: 'ending', air: 'morning' },
  silver: { music: 'letter', air: 'machine' },
  quiet: { music: 'letter', air: 'still' },
  // Quiet enough to hear a key in the door.
  key: { music: '', air: 'still' },
  home: { music: 'ending', air: 'dawn' },
  curtain: { music: 'ending', air: 'morning' },
};
/** How big a room is: seconds of ring, and how much of it you hear. */
export const ROOMS: Record<string, [seconds: number, wet: number]> = {
  title: [0.8, 0.12], quilt: [1.2, 0.1], box: [0.5, 0.12], drawer: [0.6, 0.18], laundry: [0.9, 0.06], pantry: [0.8, 0.2], attic: [1.3, 0.2], machine: [1.9, 0.26], jar: [1.1, 0.34], floor: [2.4, 0.34], musicbox: [1.5, 0.28], sill: [1.0, 0.08], theatre: [1.6, 0.24],
  globe: [1.8, 0.32], spice: [0.7, 0.06], reef: [1.6, 0.3], jungle: [0.9, 0.16], moon: [2.8, 0.24],
  lane: [0.6, 0.05], workroom: [0.8, 0.12], doorway: [1, 0.12], hearth: [0.9, 0.16], house: [1.4, 0.25], sewing: [1.2, 0.14], behind: [2, 0.3], still: [1.6, 0.26], dawn: [0.7, 0.05], morning: [1.2, 0.16],
};

/** What a place sounds like. One from a pack is like whichever of ours it takes after. */
export const sounds = (zone: string): string => (ZONES[zone]?.pack ? ZONES[zone].theme : placeAt(zone));
const song = (zone: string): string => ZONES[zone]?.song ?? sounds(zone);

/** What one shot of a scene sounds like, for people standing in `zone`. */
export function shot(card: Card, zone: string): { track: string; air: string } {
  const { music, air } = PLATES[card.art];
  const place = card.air ?? air;
  return { track: card.music ?? music, air: place === 'here' ? sounds(zone) : place };
}

/** What the sound desk should be doing right now. */
export interface Desk {
  track: string;
  /** Position in a through-composed passage. Other records loop freely. */
  position?: number;
  speed: number;
  /** 0..1: how much of the hot layer is up. */
  heat: number;
  air: string;
}

/** Dialogue and band follow the same cut list. Stepping into the second
 * shot of a cue must not repeat the musical introduction. */
const timed = new Set(['tailor', 'pomposo', 'upandat', 'fencing']);
export function filmScore({ id, t }: { id: string; t: number }, zone: string): Desk {
  const frame = sceneAt(id, t);
  const desk: Desk = { ...shot(frame.card, zone), speed: 1, heat: 0 };
  if (timed.has(desk.track)) {
    let ticks = frame.t;
    for (let i = frame.index - 1; i >= 0; i--) {
      const earlier = SCENES[id]!.cards[i]!;
      if (shot(earlier, zone).track !== desk.track) break;
      ticks += cardTicks(earlier);
    }
    desk.position = ticks / 60;
  }
  return desk;
}

/** Follows the game and decides which record suits the moment. Knows nothing about playing one. */
export class Score {
  private heat = 0;
  /** Seconds since anything was awake. */
  private calm = 99;

  read(view: View, dt: number): Desk {
    if (view.scene) {
      this.heat = 0;
      this.calm = 99;
      return filmScore(view.scene, view.zone);
    }
    if (view.wipe) return { track: '', speed: 1, heat: 0, air: sounds(view.zone) };
    if (view.fight === 'active') return this.boss(view);
    const standing = view.players.filter((p) => p.state !== 'down' && p.state !== 'dead');
    const awake = view.enemies.filter((e) => !(e.kind in BOSSES) && e.hp > 0 && e.state !== 'sleep' && e.state !== 'dead'
      && standing.some((p) => Math.hypot(p.x - e.x, p.y - e.y) < 1000)).length;
    this.calm = awake ? 0 : this.calm + dt;
    // Up at once, but not down until the danger has been gone for a bar or two.
    if (awake) this.heat = Math.max(this.heat, awake > 2 ? 1 : awake > 1 ? 0.85 : 0.65);
    else if (this.calm > 3.5) this.heat = 0;
    return { track: song(view.zone), speed: 1, heat: this.heat, air: sounds(view.zone) };
  }

  private boss(view: View): Desk {
    this.calm = 99;
    this.heat = 0;
    const kind = view.arena as BossKind;
    const def = BOSSES[kind];
    const boss = view.enemies.find((e) => e.kind === kind);
    const left = boss ? boss.hp / boss.maxHp : 1;
    const turns = def.phases.length;
    // Each phase stands more of the band up. A boss without phases gets there at half health.
    const heat = turns ? ((boss?.phase ?? 1) - 1) / turns : left < 0.5 ? 1 : 0;
    return {
      track: def.song ?? (def.secret ? 'secret' : def.mini ? (MINI[kind] ?? 'mini') : kind), air: sounds(view.zone), heat: left < 0.15 ? 1 : heat,
      speed: 1 + ((boss?.phase ?? 1) - 1) * 0.045,
    };
  }
}
