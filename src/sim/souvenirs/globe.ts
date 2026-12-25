import { emit } from '../combat.ts';
import type { BossKind, MobKind, World } from '../types.ts';
import { Souvenir, type Place } from './souvenir.ts';

/** It blows for four seconds out of every sixteen. */
const SHAKE = 16 * 60;
const BLOW = 4 * 60;

/** A blizzard, whenever somebody picks the globe up. */
export class SnowGlobe extends Souvenir {
  id: Place = 'globe';
  name = 'The Snow Globe';
  letter = 'g';
  boss: BossKind = 'tusk';
  mini: BossKind = 'slump';
  mobs: MobKind[] = ['waddle', 'soldier', 'lint'];
  props: [string, string] = ['fir', 'icicles'];

  override weather(w: World): void {
    const t = w.tick % SHAKE;
    if (t >= BLOW) return;
    if (t === 0) emit(w, { e: 'whoosh', x: w.players[0]?.x ?? 0, y: w.players[0]?.y ?? 0 });
    const a = Math.floor(w.tick / SHAKE) * 2.4;
    const k = Math.min(1, t / 40, (BLOW - t) / 40) * 125;
    w.wind = { x: Math.cos(a) * k, y: Math.sin(a) * k };
  }
}
