import { fx } from './audio.ts';
import {
  CHARMS, CHARM_SLOTS, DIFFICULTY, ITEMS, ITEM_IDS, MAX_STAT, MAX_WEAPON, MOVESETS, PERKS, SHOP, STATS, STAT_SAYS, TIERS, TRIMS, TRIM_IDS, WEAPONS, levelCost, waxCost, waxFee,
  ARTS, GRANDS, HEROES, HOW, type CharmId, type ItemId, type Press, type TrimId, type WeaponId,
} from '../sim/data.ts';
import { ALLIES, ALLY_IDS, freed } from '../sim/allies.ts';
import { BOSSES } from '../sim/enemies/bosses.ts';
import { NAMES } from '../sim/story.ts';
import { STRAY_AT, STRAY_KINDS } from '../sim/strays.ts';
import type { Act, Player } from '../sim/types.ts';
import { PLACES, isVoyage, type Place } from '../sim/voyage.ts';
import { bossesBeaten } from '../sim/world.ts';
import { LAMPS, ZONES } from '../sim/zone.ts';
import { drawBoss } from './art/boss.ts';
import { drawIcon } from './art/icons.ts';
import { drawProp, drawShot } from './art/props.ts';
import { SLOT_COLORS } from './art/hero.ts';
import { pen } from './art/ink.ts';
import { drawWeapon } from './art/weapons.ts';
import { keyFor } from './input.ts';
import { drawMap, heldIn, homeOf } from './map.ts';
import type { Local, Session, View } from './session.ts';
import { button, closeScreen, el, openScreen } from './ui.ts';

export type PanelKind = 'lamp' | 'kit' | 'shop' | 'smith' | 'trim';
const TITLES: Record<PanelKind, string> = { lamp: 'By the Lamp', kit: 'Kit', shop: "Penny's Stall", smith: 'Under the Iron', trim: 'Choose a Trimming' };
const TRIM_ICON: Record<TrimId, Parameters<typeof drawIcon>[1]> = {
  lining: 'padding', bootlace: 'knot', whetstone: 'medal', leadhem: 'penny', oilskin: 'gauze', heelplates: 'spring', silkslip: 'hem', hipflask: 'oilcan',
  epaulettes: 'whistle', mirrorbutton: 'sequin', burrs: 'evergreen', matchbook: 'chilli', firework: 'moonbeam', napkin: 'patchkit', redthread: 'spool', boutonniere: 'ribbon',
  fobwatch: 'pearl', retort: 'tooth', kitestring: 'wing', mainspring: 'spring',
};

/** A little painted picture for a list row. */
function picture(draw: (c: CanvasRenderingContext2D) => void, x: number, y: number, k: number): HTMLCanvasElement {
  const art = el('canvas', 'pic');
  art.width = art.height = 96;
  const c = art.getContext('2d')!;
  c.translate(x, y);
  c.scale(k, k);
  draw(c);
  return art;
}
const weaponPic = (id: WeaponId, color: string) => picture((c) => {
  c.rotate(-0.78);
  drawWeapon(c, id, color, pen(3));
}, 24, 72, WEAPONS[id].type === 'hook' ? 0.5 : 0.62);
const charmPic = (id: Parameters<typeof drawIcon>[1]) => picture((c) => drawIcon(c, id), 48, 48, 1);
const itemPic = (id: ItemId) => id === 'pepper' ? picture((c) => drawShot(c, 'bomb', false, 0), 48, 48, 1.7) : picture((c) => drawIcon(c, id), 48, 48, 1);

export class Panels {
  private readonly root = el('div', 'veil');
  private session: Session | null = null;
  private who: Local | null = null;
  private kind: PanelKind = 'kit';
  private tab = '';
  private stamp = '';

  constructor(host: HTMLElement) {
    this.root.hidden = true;
    host.append(this.root);
  }

  /** Whose hands are busy. Their character stands still. */
  get owner(): number | null {
    return this.who?.pid ?? null;
  }

  open(session: Session, who: Local, kind: PanelKind): void {
    if (this.who) return;
    Object.assign(this, { session, who, kind, stamp: '', tab: kind === 'lamp' ? 'Mend' : kind === 'kit' ? 'Weapons' : kind === 'trim' ? 'Trimmings' : '' });
    this.root.replaceChildren(el('div', 'card panel'));
    openScreen(this.root, () => this.close());
  }

  close(): void {
    if (!this.who) return;
    this.who = null;
    closeScreen(this.root);
  }

  /** Redraw only when something it shows has changed, and keep the cursor where it was. */
  update(view: View): void {
    const l = this.who;
    const p = view.players.find((o) => o.id === l?.pid);
    if (!l) return;
    if (!p || !l.bag || view.fight === 'active' || view.scene || (this.kind === 'trim' && !p.offer.length)) return this.close();
    const stamp = JSON.stringify([this.tab, p.offer, p.trims, p.buttons, p.stats, l.bag, view.flags.length, this.session!.campaign.difficulty, view.zone, view.players[0]?.id]);
    if (stamp === this.stamp) return;
    this.stamp = stamp;
    const focus = [...this.root.querySelectorAll('button')].findIndex((b) => b === document.activeElement);
    const card = this.root.firstElementChild as HTMLElement;
    card.style.setProperty('--c', SLOT_COLORS[p.slot] ?? SLOT_COLORS[0]);
    card.replaceChildren(...this.content(p, l, view));
    const all = [...this.root.querySelectorAll('button')];
    all[Math.max(0, Math.min(focus, all.length - 1))]?.focus({ preventScroll: true });
  }

  private act(a: Act): void {
    if (a.a === 'buy' || a.a === 'sharpen') fx('buy');
    if (this.who) this.session?.act(this.who.pid, a);
  }

  private row(pic: Node | null, name: string, says: string, side: string, run: (() => void) | null, on = false): HTMLElement {
    const text = el('span', 'text', '', el('b', '', name), el('small', '', says));
    const b = button('', `item${on ? ' on' : ''}`, run ?? (() => {}), ...(pic ? [pic] : []), text, el('span', 'side', side));
    b.setAttribute('aria-disabled', String(!run));
    return b;
  }

  /** The Patchwork, with you on it if that is where you are. */
  private map(view: View, p: Player): HTMLElement {
    const art = drawMap(view.flags, view.zone === 'quilt' ? p : undefined);
    const b = button('', 'map', () => b.classList.toggle('big'), art);
    b.setAttribute('aria-label', 'Map of the Patchwork. Press to make it bigger or smaller.');
    return b;
  }

  private content(p: Player, l: Local, view: View): Node[] {
    const bag = l.bag!;
    const color = SLOT_COLORS[p.slot] ?? SLOT_COLORS[0];
    const out: Node[] = [el('h2', '', TITLES[this.kind]), el('p', 'purse', `${p.name}:  ${p.buttons} buttons,  ${bag.wax} wax`)];
    const list = el('div', 'list');
    const tabs = (names: string[]) => out.push(el('div', 'tabs', '', ...names.map((n) => {
      const b = button(n, 'tab', () => void (this.tab = n));
      b.setAttribute('aria-pressed', String(n === this.tab));
      return b;
    })));

    if (this.kind === 'lamp') tabs(['Mend', 'Weapons', 'Charms', 'Travel', 'Knots']);
    if (this.kind === 'kit') tabs(['Weapons', 'Moves', 'Charms', 'Items', 'Friends', 'Strays', ...(isVoyage(view.zone) ? ['Trimmings'] : [])]);
    switch (this.kind === 'shop' || this.kind === 'smith' ? this.kind : this.tab) {
      case 'Mend': {
        const cost = levelCost(p.stats);
        out.push(el('p', 'hint', `Rested and oiled. The next stitch costs ${cost} buttons.`));
        for (const s of STATS) {
          const full = p.stats[s] >= MAX_STAT;
          list.append(this.row(null, `${s[0]!.toUpperCase()}${s.slice(1)}  ${p.stats[s]}`, STAT_SAYS[s], full ? 'Full' : `${cost}`, !full && p.buttons >= cost ? () => this.act({ a: 'level', id: s }) : null));
        }
        break;
      }
      case 'Weapons':
        for (const [id, level] of Object.entries(bag.weapons) as [WeaponId, number][]) {
          const w = WEAPONS[id];
          const perk = PERKS[w.perk];
          list.append(this.row(weaponPic(id, color), `${w.name}${level ? ` +${level}` : ''}`, `${MOVESETS[w.type].says} ${perk}`, id === bag.weapon ? 'Held' : 'Hold', () => this.act({ a: 'wield', id }), id === bag.weapon));
        }
        break;
      case 'Moves': {
        const key = (b: Press) => keyFor(l.device, b).split(' or ')[0]!;
        const type = WEAPONS[p.weapon].type;
        const line = (name: string, says: string, ...how: string[]) => {
          // Buttons only so that a gamepad can scroll through them.
          const b = button('', 'item move', () => {}, el('span', 'text', '', el('b', '', name), el('small', '', says)), el('span', 'how', '', ...how.map((h) => el('kbd', '', h))));
          b.setAttribute('aria-disabled', 'true');
          list.append(b);
        };
        out.push(el('p', 'hint', `What the ${WEAPONS[p.weapon].name} can do. Try it on the dummy in the Sewing Box.`));
        for (const { id, how, note } of HOW) line(ARTS[type][id].name, `${ARTS[type][id].says}${note ? ` ${note}` : ''}`, ...how.map(key));
        line('Wound Heavy', 'Hold it to wind up for double damage. Roll to change your mind.', `Hold ${key('heavy')}`);
        line('Thread Throw', 'Reels in a regular. Pulls you to a boss or a friend.', key('thread'), key('attack'));
        line('Spike', 'Hit something in the air with a heavy to drive it into the floor.', key('dodge'), key('heavy'), key('heavy'));
        line(HEROES[p.hero].special, 'Your special.', key('special'));
        line(GRANDS[p.hero].name, `${GRANDS[p.hero].says} Needs a full meter.`, key('thread'), key('special'));
        break;
      }
      case 'Charms':
        out.push(el('p', 'hint', `Wearing ${bag.worn.length} of ${CHARM_SLOTS}.`));
        for (const id of bag.charms) {
          const on = bag.worn.includes(id);
          list.append(this.row(charmPic(id), CHARMS[id].name, CHARMS[id].says, on ? 'Worn' : 'Wear', on || bag.worn.length < CHARM_SLOTS ? () => this.act({ a: 'wear', id }) : null, on));
        }
        if (!bag.charms.length) list.append(el('p', 'hint', 'None yet. Bosses, chests and Penny have them.'));
        break;
      case 'Trimmings': {
        const sewn = (id: TrimId) => p.trims.filter((t) => t === id).length;
        if (p.offer.length) out.push(el('p', 'hint', 'Take one of these. It lasts until the voyage ends, and stacks if you find it again.'));
        for (const id of p.offer) list.append(this.row(charmPic(TRIM_ICON[id]), `${TRIMS[id].name}${sewn(id) ? `  ×${sewn(id) + 1}` : ''}`, TRIMS[id].says, 'Take', () => this.act({ a: 'trim', id })));
        if (this.kind === 'trim') break;
        for (const id of TRIM_IDS) if (sewn(id)) list.append(this.row(charmPic(TRIM_ICON[id]), `${TRIMS[id].name}  ×${sewn(id)}`, TRIMS[id].says, 'Sewn on', null, true));
        if (!p.offer.length && !p.trims.length) list.append(el('p', 'hint', 'None yet. Beat a keeper and choose one.'));
        break;
      }
      case 'Items':
        for (const id of ITEM_IDS) {
          const n = bag.items[id] ?? 0;
          list.append(this.row(itemPic(id), `${ITEMS[id].name}  ×${n}`, ITEMS[id].says, id === bag.item ? 'Ready' : 'Carry', n ? () => this.act({ a: 'item', id }) : null, id === bag.item));
        }
        break;
      case 'Travel': {
        if (isVoyage(view.zone)) out.push(el('p', 'hint', 'Going anywhere from here ends the voyage. Your trimmings will come undone.'));
        else list.append(this.map(view, p));
        const lit = LAMPS.filter((o) => view.flags.includes(`lamp:${o.id}`));
        for (const o of lit) {
          const here = o.zone === view.zone && Math.hypot(o.x - p.x, o.y - p.y) < 220;
          const name = o.id === 'needleplate' ? 'The Needle Plate' : ZONES[o.zone]!.isles?.find((i) => i.lamp === o.id)?.name ?? ZONES[o.zone]!.name;
          list.append(this.row(picture((c) => drawProp(c, 'lamp', 0), 40, 88, 0.5), name, here ? 'You are here.' : o.zone === 'quilt' ? 'On the Patchwork. Everyone goes together.' : 'Everyone goes together.', here ? '' : 'Go', here ? null : () => {
            this.act({ a: 'travel', id: o.id });
            this.close();
          }, here));
        }
        if (lit.length < 2) list.append(el('p', 'hint', 'Rest at other lamps to travel between them.'));
        break;
      }
      case 'Friends': {
        const loose = freed(view.flags);
        out.push(el('p', 'hint', loose.length === ALLY_IDS.length ? 'Everybody is home.' : `${loose.length} of ${ALLY_IDS.length} cut loose. Each of them does something for the whole party.`));
        list.append(this.map(view, p));
        // Whoever is free first, then the ones still to find.
        for (const id of [...loose, ...ALLY_IDS.filter((a) => !loose.includes(a))]) {
          const free = loose.includes(id);
          const b = this.row(picture((c) => drawProp(c, free ? id : 'cocoon', free ? 5 : 0), 46, 90, 0.53),
            free ? NAMES[id] : 'Somebody', free ? `${ALLIES[id].says} At home: ${homeOf(id)}.` : `Sewn up in ${heldIn(id) || `${PLACES[ALLIES[id].from as Place].name}, by way of the trunk`}.`, '', null);
          b.classList.add(free ? 'found' : 'lost');
          list.append(b);
        }
        break;
      }
      case 'Strays': {
        const beaten = STRAY_KINDS.filter((k) => view.flags.includes(`boss:${k}`));
        const known = STRAY_KINDS.filter((k) => STRAY_AT[k].where);
        const odd = beaten.filter((k) => !STRAY_AT[k].where).length;
        out.push(el('p', 'hint', `Things that wandered off when she left. Nobody has to fight them. ${beaten.length - odd} of ${known.length} beaten${odd ? `, and ${odd} that nobody told you about` : ''}.`));
        for (const k of [...beaten, ...known.filter((o) => !beaten.includes(o))]) {
          const won = beaten.includes(k);
          const b = this.row(won ? picture((c) => drawBoss(c, k, 'stalk', 0, 1, false), 46, 88, 0.3) : picture((c) => drawIcon(c, 'knot'), 48, 48, 1),
            won ? NAMES[k] : 'Something', won ? BOSSES[k].title : STRAY_AT[k].where!, won ? 'Beaten' : '', null);
          b.classList.add(won ? 'found' : 'lost');
          list.append(b);
        }
        break;
      }
      case 'Knots': {
        const host = view.players[0]?.id === p.id;
        out.push(el('p', 'hint', host ? 'How tight the house is sewn. Change it whenever you like.' : 'Only the first player can change this.'));
        for (const id of TIERS) {
          const on = this.session!.campaign.difficulty === id;
          list.append(this.row(null, DIFFICULTY[id].name, DIFFICULTY[id].says, on ? 'Now' : 'Choose', host ? () => this.act({ a: 'tier', id }) : null, on));
        }
        break;
      }
      case 'shop': {
        const beaten = bossesBeaten(view.flags);
        for (const s of SHOP) {
          if (s.after > beaten) continue;
          const [pic, name, says] = s.kind === 'weapon' ? [weaponPic(s.id as WeaponId, color), WEAPONS[s.id as WeaponId].name, MOVESETS[WEAPONS[s.id as WeaponId].type].says]
            : s.kind === 'charm' ? [charmPic(s.id as CharmId), CHARMS[s.id as CharmId].name, CHARMS[s.id as CharmId].says]
              : s.kind === 'item' ? [itemPic(s.id as ItemId), ITEMS[s.id as ItemId].name, ITEMS[s.id as ItemId].says]
                : [picture((c) => drawProp(c, 'candle', 0), 48, 92, 0.52), 'Lump of Wax', 'Old Flatiron needs it to sharpen things.'];
          const owned = (s.kind === 'weapon' && bag.weapons[s.id as WeaponId] !== undefined) || (s.kind === 'charm' && bag.charms.includes(s.id as CharmId));
          const count = s.kind === 'item' ? `  ×${bag.items[s.id as ItemId] ?? 0}` : '';
          list.append(this.row(pic, name + count, says, owned ? 'Yours' : `${s.price}`, !owned && p.buttons >= s.price ? () => this.act({ a: 'buy', id: s.id }) : null, owned));
        }
        if (SHOP.some((s) => s.after > beaten)) out.push(el('p', 'hint', 'She will have more in after you beat another big boss.'));
        break;
      }
      case 'smith':
        for (const [id, level] of Object.entries(bag.weapons) as [WeaponId, number][]) {
          const full = level >= MAX_WEAPON;
          const can = !full && bag.wax >= waxCost(level) && p.buttons >= waxFee(level);
          list.append(this.row(weaponPic(id, color), `${WEAPONS[id].name}${level ? ` +${level}` : ''}`, full ? 'As sharp as it gets.' : `+10% damage for ${waxCost(level)} wax and ${waxFee(level)} buttons.`, full ? 'Best' : 'Sharpen', can ? () => this.act({ a: 'sharpen', id }) : null));
        }
        break;
    }
    out.push(list, button(this.kind === 'trim' ? 'Decide later' : 'Done', 'main', () => this.close()));
    return out;
  }
}
