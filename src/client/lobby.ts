import { HEROES, HERO_IDS, STATS } from '../sim/data.ts';
import { MAX_PLAYERS, type HeroId } from '../sim/types.ts';
import { SLOT_COLORS, drawHero } from './art/hero.ts';
import { fx } from './audio.ts';
import { deviceName, glyph, keyFor, spell, styleOf } from './controls/glyphs.ts';
import type { Device, Nav } from './controls/input.ts';
import { codesFor, type ActionId } from './controls/bindings.ts';
import { loadHero } from './saves.ts';
import { button, closeScreen, el, openScreen } from './ui.ts';

export interface Seat {
  device: Device;
  hero: HeroId;
  ready: boolean;
}

/** Which way a key goes for each of two people sharing a keyboard. */
const KEYS: [Nav, ActionId[]][] = [['left', ['left']], ['right', ['right']], ['up', ['up']], ['down', ['down']], ['ok', ['attack', 'interact', 'jump']], ['back', ['heal']]];
function keyNav(code: string): { device: Device; nav: Nav } | null {
  if (code === 'Enter') return { device: 'keys', nav: 'ok' };
  if (code === 'NumpadEnter') return { device: 'keys2', nav: 'ok' };
  for (const device of ['keys', 'keys2'] as const) for (const [nav, ids] of KEYS) if (ids.some((id) => codesFor(device, id).includes(code))) return { device, nav };
  return null;
}

/**
 * Round one screen: up to four people, each on something of their own, each picking who to be.
 * Press anything to sit down, left and right to choose, yes when you are happy, and yes again to go.
 */
export class Lobby {
  readonly seats: Seat[] = [];
  private readonly root = el('div', 'veil');
  private readonly row = el('div', 'seats');
  private readonly says = el('p', 'hint');
  private readonly go: HTMLButtonElement;
  private readonly onKey: (e: KeyboardEvent) => void;
  private readonly start: (seats: Seat[]) => void;
  private readonly after: () => void;

  constructor(host: HTMLElement, first: HeroId, start: (seats: Seat[]) => void, after: () => void) {
    this.start = start;
    this.after = after;
    this.go = button('Everybody ready', 'main', () => this.begin());
    this.root.append(el('div', 'card lobby', '', el('h2', '', 'Play together'), this.says, this.row, el('div', 'row', '', button('Never mind', '', () => this.close()), this.go)));
    host.append(this.root);
    openScreen(this.root, () => this.close(), this.go);
    this.onKey = (e) => {
      if (e.repeat || e.code === 'Escape') return;
      const k = keyNav(e.code);
      if (!k) return;
      // The menu's own arrows and Enter are somebody's here.
      e.preventDefault();
      e.stopImmediatePropagation();
      this.nav(k.device, k.nav);
    };
    addEventListener('keydown', this.onKey, true);
    this.first = first;
    this.draw();
  }
  private readonly first: HeroId;

  /** A press from anybody's hands. The first one from each sits them down. */
  nav(device: Device, nav: Nav): void {
    const seat = this.seats.find((s) => s.device === device);
    if (!seat) {
      if (nav === 'back' && !this.seats.length) return this.close();
      if (nav !== 'ok' && nav !== 'pause') return;
      if (this.seats.length >= MAX_PLAYERS) return;
      const free = [this.first, ...HERO_IDS].find((h) => !this.seats.some((s) => s.hero === h)) ?? this.first;
      this.seats.push({ device, hero: free, ready: false });
      fx('ok');
      return this.draw();
    }
    if ((nav === 'left' || nav === 'right') && !seat.ready) {
      const at = HERO_IDS.indexOf(seat.hero);
      seat.hero = HERO_IDS[(at + (nav === 'left' ? -1 : 1) + HERO_IDS.length) % HERO_IDS.length]!;
      fx('move');
    } else if (nav === 'ok' || nav === 'pause') {
      if (seat.ready && this.seats.every((s) => s.ready)) return this.begin();
      seat.ready = true;
      fx('ok');
    } else if (nav === 'back') {
      if (seat.ready) seat.ready = false;
      else this.seats.splice(this.seats.indexOf(seat), 1);
      fx('back');
    } else return;
    this.draw();
  }
  /** Something was unplugged. */
  lost(device: Device): void {
    const at = this.seats.findIndex((s) => s.device === device);
    if (at >= 0) this.seats.splice(at, 1);
    this.draw();
  }

  private begin(): void {
    if (!this.seats.length) return;
    const seats = this.seats.map((s) => ({ ...s }));
    this.close();
    this.start(seats);
  }
  close(): void {
    removeEventListener('keydown', this.onKey, true);
    closeScreen(this.root);
    this.root.remove();
    this.after();
  }

  private card(i: number): HTMLElement {
    const seat = this.seats[i];
    const box = el('div', `seat${seat ? (seat.ready ? ' ready' : '') : ' empty'}`);
    box.style.setProperty('--c', SLOT_COLORS[i] ?? SLOT_COLORS[0]!);
    if (!seat) {
      const pads = glyph('xbox', 'b0');
      box.append(el('b', '', `Player ${i + 1}`), el('small', '', '', ...(i ? [document.createTextNode('Press '), pads, document.createTextNode(' on a controller, or '), glyph('key', 'NumpadEnter')] : [document.createTextNode('Press '), glyph('key', 'Enter'), document.createTextNode(' or '), pads])));
      return box;
    }
    const { hero, device } = seat;
    const art = el('canvas');
    art.width = art.height = 260;
    const c = art.getContext('2d')!;
    c.translate(118, 238);
    c.scale(1.3, 1.3);
    drawHero(c, hero, i, seat.ready ? 'special' : 'idle', seat.ready ? 3 : 1, false, HEROES[hero].start);
    const { stats } = loadHero(i, hero, '');
    const level = 1 + STATS.reduce((s, k) => s + stats[k], 0);
    const turn = (way: Nav, text: string) => {
      const b = button(text, 'turn', () => this.nav(device, way));
      b.setAttribute('aria-label', way === 'left' ? 'The hero before' : 'The next hero');
      b.tabIndex = -1;
      return b;
    };
    const yes = seat.ready ? 'Ready' : '';
    box.append(
      el('b', '', HEROES[hero].name),
      el('div', 'pick', '', turn('left', '◀'), art, turn('right', '▶')),
      el('small', 'level', level > 1 ? `Level ${level}` : 'New'),
      el('small', 'blurb', HEROES[hero].blurb),
      el('div', 'who', deviceName(device)),
      seat.ready ? el('div', 'stamp', yes) : button('', 'ok', () => this.nav(device, 'ok'), ...spell(styleOf(device) === 'key' ? `Ready ${keyFor(device, 'interact')}` : `Ready ${keyFor(device, 'jump')}`)));
    return box;
  }

  private draw(): void {
    this.row.replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => this.card(i)));
    const n = this.seats.length;
    const all = n > 0 && this.seats.every((s) => s.ready);
    this.go.disabled = !all;
    this.go.textContent = all ? (n > 1 ? `Start with ${n}` : 'Start alone') : n ? 'Waiting for everybody' : 'Nobody here yet';
    this.says.textContent = 'Up to four on this computer: any mix of controllers, and two on one keyboard. Everybody keeps their own heroes.';
  }
}
