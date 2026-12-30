import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { MOBS } from '../sim/enemies/mobs/index.ts';
import { WEAPONS, type WeaponId } from '../sim/items.ts';
import type { BossKind, GameEvent, MobKind } from '../sim/types.ts';
import { ears, fx, has, sting, type Fx } from './audio.ts';
import { sounds } from './score.ts';
import type { View } from './session.ts';

/** What each floor is made of, underfoot. Anything else is wood. */
const FLOORS: Partial<Record<string, Fx>> = {
  quilt: 'step_soft', drawer: 'step_soft', laundry: 'step_soft', pantry: 'step_tile', machine: 'step_tin', jar: 'step_glass', floor: 'step_sand',
  globe: 'step_snow', spice: 'step_sand', reef: 'step_sand', jungle: 'step_soft', moon: 'step_paper', musicbox: 'step_glass', sill: 'step_snow',
};
/** What you hear as well as the blow when you hit something that is not stuffed. */
const MADE_OF: Partial<Record<string, Fx>> = {
  soldier: 'clank', cog: 'clank', marshal: 'clank', kettle: 'clank', stitcher: 'clank', mangle: 'clank', baron: 'pins', peg: 'step_wood', snapper: 'step_wood', crackjaw: 'step_wood',
  cuckoo: 'step_wood', eight: 'step_wood', wobble: 'step_snow', soak: 'step_snow', fortune: 'step_wood', brolly: 'step_paper', tape: 'clank', dapple: 'step_wood', enough: 'step_wood',
  snip: 'clank', mouse: 'clank', car: 'clank', spark: 'clank', ant: 'step_wood', spider: 'step_wood', dancer: 'step_wood', snowman: 'step_snow', flake: 'step_glass', duck: 'pop', bee: 'pins',
  measure: 'clank', crust: 'step_wood', roly: 'step_wood', unpicker: 'clank', prima: 'step_glass', vane: 'clank', metronome: 'step_wood', cactus: 'pins', panto: 'step_soft', undertow: 'step_wood', rumble: 'clank',
  popper: 'pop', waddle: 'clank', stag: 'clank', scarab: 'step_wood', puffer: 'pins', sprout: 'step_tile', twinkle: 'step_paper', slump: 'step_snow', humps: 'step_glass', pinch: 'step_glass', octavo: 'step_glass', lune: 'step_paper',
};
/** Heavy things swing low. */
const SWISH: Partial<Record<string, number>> = { mallet: 0.78, needle: 1.15, snips: 1.3, hook: 0.95 };
const STRIDE = 96;

type Spot = { x: number; y: number };
const nameOr = (id: string, other: Fx): Fx => (has(id) ? id : other);
/** Somebody out of a pack sounds like whoever they take after. */
const like = (kind: string): string => BOSSES[kind as BossKind]?.looks ?? MOBS[kind as MobKind]?.looks ?? kind;
const isBig = (kind: string): kind is BossKind => kind in BOSSES;

/** Sounds for things the game announces. */
export function playEvent(e: GameEvent, view: View): void {
  const at = 'x' in e ? e : undefined;
  switch (e.e) {
    case 'swing': {
      const type = WEAPONS[view.players.find((p) => p.id === e.who)?.weapon as WeaponId]?.type;
      return fx(e.big ? 'swingbig' : 'swing', { at, rate: SWISH[type] ?? 1 });
    }
    case 'hit': {
      fx(e.big ? 'hitbig' : 'hit', { at });
      const body = MADE_OF[like(view.enemies.find((o) => o.id === e.id)?.kind ?? '')];
      if (body) fx(body, { at, gain: 0.7, rate: 0.9 });
      return;
    }
    case 'fight': {
      fx('bell');
      if (!BOSSES[e.boss].mini) sting('enter', 2);
      return;
    }
    case 'victory': return BOSSES[e.boss].mini ? sting('win', 5) : sting('thread', 6);
    case 'wipe': return sting('lose', 5);
    case 'rest': return sting('rest');
    case 'line': return e.id.includes('_phase') ? sting('phase') : undefined;
    case 'loot':
      if (e.what === 'weapon' || e.what === 'charm') sting('found');
      return fx('loot');
    case 'talk': return fx('page');
    case 'curio': return e.first ? sting('found', 2) : fx('page');
    // Up a pentatonic scale, so any order sounds as if it is getting somewhere.
    case 'chime': return fx('chime', { at, rate: [1, 1.122, 1.26, 1.498, 1.682, 2][Math.min(5, e.n)]! });
    case 'snag': return sting('found', e.swift ? 3 : 2);
    case 'rescue':
      fx('snap', { at });
      return sting('found', 3);
    case 'snare': case 'roar': return fx(e.e, { at, gain: 0.9 });
    // The fancier moves, on sounds they can share.
    case 'slip': return fx('evade', { at, rate: 1.3 });
    case 'cast': return fx(e.caught ? 'snare' : 'spool', { at });
    case 'launch': return fx('whoosh', { at, rate: 1.4 });
    case 'splat': return fx('bonk', { at, rate: 1.3, gain: 0.8 });
    case 'wound': return fx('ready', { at });
    case 'grand': return fx('special', { at, gain: 1.3, rate: 0.8 });
    // Everything else goes by its own name, and a new event with no sound yet is simply quiet.
    default: return has(e.e) ? fx(e.e, { at }) : undefined;
  }
}

interface Was {
  state: string;
  move: string;
}
/** Sounds for things nobody announces: feet, wind-ups, hearts, pages turning. Works them out by watching. */
export class Foley {
  private foes = new Map<number, Was>();
  private walks = new Map<number, Spot & { gone: number }>();
  private meters = new Map<number, { ready: boolean; spent: boolean; sewing: number }>();
  private rings = new Set<number>();
  private zone = '';
  private heart = 0;

  watch(view: View, mine: number[], dt: number): void {
    const near = view.players.filter((p) => mine.includes(p.id));
    ears(near.length ? near : view.players);
    // Arriving somewhere is not an event for everything already there.
    const fresh = view.zone !== this.zone;
    this.zone = view.zone;
    this.bodies(view, fresh);
    if (!view.scene) this.people(view, mine, dt, fresh);
    const rings = new Set(view.rings.map((r) => r.id));
    for (const r of view.rings) if (!this.rings.has(r.id) && !fresh) fx('wave', { at: r });
    this.rings = rings;
  }

  private bodies(view: View, fresh: boolean): void {
    const seen = new Map<number, Was>();
    for (const e of view.enemies) {
      const was = this.foes.get(e.id);
      seen.set(e.id, { state: e.state, move: e.move });
      if (fresh || !was || (was.state === e.state && was.move === e.move)) continue;
      if (isBig(e.kind)) this.boss(e, e.kind);
      else if (e.state === 'windup') fx(nameOr(`mob_${like(e.kind)}`, 'mob_other'), { at: e });
      else if (was.state === 'sleep') fx(nameOr(`mob_${like(e.kind)}`, 'mob_other'), { at: e, gain: 0.6, rate: 1.25 });
    }
    this.foes = seen;
  }

  private boss(e: View['enemies'][number], kind: BossKind): void {
    const voice = nameOr(`boss_${like(kind)}`, 'boss_other');
    if (e.state === 'windup') {
      const move = BOSSES[kind].moves[e.move];
      if (!move) return;
      fx(nameOr(`tell_${move.pose}`, 'tell_sweep'), { at: e });
      // Pink always means parryable, so it always rings the same bell.
      if (move.tell?.pink) fx('pink', { at: e });
    } else if (e.state === 'wake') fx(voice, { at: e });
    else if (e.state === 'roar') fx(voice, { at: e, rate: 0.86 });
    else if (e.state === 'stagger') {
      fx(voice, { at: e, gain: 0.6, rate: 1.2 });
      fx('dizzy', { at: e });
    } else if (e.state === 'dead') fx(voice, { at: e, rate: 0.7 });
  }

  private people(view: View, mine: number[], dt: number, fresh: boolean): void {
    const floor = FLOORS[sounds(view.zone)] ?? 'step_wood';
    let weakest = 1;
    for (const p of view.players) {
      const own = mine.includes(p.id);
      const w = this.walks.get(p.id) ?? { x: p.x, y: p.y, gone: 0 };
      const step = Math.hypot(p.x - w.x, p.y - w.y);
      w.x = p.x;
      w.y = p.y;
      // A jump further than a stride is a doorway, not a walk.
      if (p.state !== 'free' || !p.moving) w.gone = STRIDE * 0.6;
      else if (step < STRIDE && (w.gone += step) >= STRIDE) {
        w.gone -= STRIDE;
        fx(floor, { at: p, gain: own ? 1 : 0.6 });
      }
      this.walks.set(p.id, w);

      const m = this.meters.get(p.id) ?? { ready: false, spent: false, sewing: 0 };
      const ready = p.meter >= p.mods.specialCost;
      const spent = p.stamina <= 1;
      if (own && !fresh) {
        if (ready && !m.ready) fx('ready');
        if (spent && !m.spent) fx('tired', { at: p });
      }
      // Thread pulled between friends, or a friend being stitched up.
      m.sewing = p.state === 'thread' || p.revive > 0 ? m.sewing + dt : 0;
      if (m.sewing > 0.24) {
        m.sewing -= 0.24;
        fx('stitch', { at: p });
      }
      this.meters.set(p.id, { ...m, ready, spent });
      if (own && p.hp > 0 && p.state !== 'down' && p.state !== 'dead') weakest = Math.min(weakest, p.hp / p.mods.hp);
    }
    // Nearly undone: a heart, quicker the closer it gets.
    if (weakest < 0.3) {
      if ((this.heart -= dt) <= 0) {
        this.heart = 0.55 + weakest * 1.6;
        fx('heart');
      }
    } else this.heart = 0;
  }
}
