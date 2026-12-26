import { ALLIES } from '../sim/allies.ts';
import { ARTS, CHARMS, GRANDS, HEROES, ITEMS, PLAYER, RANKS, WEAPONS, rankOf, type ArtId, type CharmId, type ItemId, type WeaponId } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { CURIOS, LINES, NAMES } from '../sim/story.ts';
import type { BossKind, GameEvent, Player } from '../sim/types.ts';
import { captivesOf, spotNear, zoneOf } from '../sim/world.ts';
import { isleAt } from '../sim/zone.ts';
import { SLOT_COLORS } from './art/hero.ts';
import { keyFor, write } from './controls/glyphs.ts';
import { isPad, type Device } from './controls/input.ts';
import type { Local, Session, View } from './session.ts';
import { settings } from './settings.ts';
import { store } from './store.ts';
import { el } from './ui.ts';

function bar(color: string, cls = ''): { root: HTMLElement; set: (k: number) => void } {
  const ghost = el('i', 'ghost');
  const fill = el('i');
  const root = el('div', `bar ${cls}`, '', ghost, fill);
  root.style.setProperty('--f', color);
  return {
    root,
    set: (k) => {
      const v = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`;
      fill.style.transform = v;
      ghost.style.transform = v;
    },
  };
}
const put = (e: HTMLElement, text: string) => {
  if (e.textContent !== text) e.textContent = text;
};

interface Plate {
  root: HTMLElement;
  update: (p: Player) => void;
}

function plate(p: Player, mine: boolean): Plate {
  const hp = bar('#c8412f');
  const st = bar('#5f9e5a', 'thin');
  const meter = bar('#ff7fb0', 'thin');
  const [name, coins, oil, item, special] = [el('span'), el('span'), el('span'), el('span'), el('span', 'special')];
  const root = el('section', mine ? 'plate' : 'plate far', '', el('header', '', '', name, coins), hp.root);
  const verve = el('div', 'verve');
  if (mine) root.append(st.root, meter.root, el('div', 'kit', '', oil, item, special), verve);
  root.style.setProperty('--c', SLOT_COLORS[p.slot] ?? SLOT_COLORS[0]);
  return {
    root,
    update: (q) => {
      put(name, q.name + (q.state === 'down' ? ' (unravelling!)' : q.state === 'dead' ? ' (gone)' : q.state === 'pinned' ? ' (pinned!)' : ''));
      hp.set(q.hp / q.mods.hp);
      if (!mine) return;
      put(coins, `${q.buttons} buttons`);
      st.set(q.stamina / q.mods.stamina);
      meter.set(q.meter / 100);
      put(oil, `Oil ×${q.flasks}`);
      put(item, q.item && q.itemCount ? `${ITEMS[q.item].name} ×${q.itemCount}` : '');
      put(special, q.meter >= PLAYER.grand.meter ? `${GRANDS[q.hero].name}!` : q.meter >= q.mods.specialCost ? HEROES[q.hero].special : '');
      const rank = rankOf(q.verve);
      put(verve, rank ? RANKS[rank - 1]!.name : '');
      verve.dataset.rank = String(rank);
      verve.style.setProperty('--k', String(q.verve / 100));
    },
  };
}

/** Shown once each, when they first matter. */
const TIPS: { id: string; when: (v: View, p: Player) => boolean; says: (d: Device) => string }[] = [
  { id: 'move', when: () => true, says: (d) => `${keyFor(d, 'move')}: move.   ${keyFor(d, 'interact')}: talk, rest, open doors.` },
  { id: 'hit', when: (v, p) => v.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 420), says: (d) => d === 'touch' ? 'Your blows turn to the nearest enemy. Roll goes through anything, and holding it runs.' : `${keyFor(d, 'attack')}: attack.   ${keyFor(d, 'heavy')}: heavy.   ${keyFor(d, 'dodge')}: roll through anything, or hold it to run.` },
  { id: 'parry', when: (v) => v.projectiles.some((b) => b.pink) || v.enemies.some((e) => e.state === 'windup' && BOSSES[e.kind as BossKind]?.moves[e.move]?.tell?.pink), says: (d) => `Pink can be parried with ${keyFor(d, 'parry')}. It fills your special.` },
  { id: 'heal', when: (_v, p) => p.hp > 0 && p.hp < p.mods.hp * 0.55 && p.flasks > 0, says: (d) => `${keyFor(d, 'heal')}: drink oil to mend. Find a quiet moment first.` },
  { id: 'special', when: (_v, p) => p.meter >= p.mods.specialCost, says: (d) => d === 'touch' ? 'Your Special is ready.' : `Special ready. ${keyFor(d, 'special')} lets it go.` },
  { id: 'arts', when: (_v, p) => p.recent.length >= 4 && p.recent.every((m) => m === 'light'), says: (d) => `Finish a string with ${keyFor(d, 'heavy')}. How many attacks came first decides the finisher.` },
  { id: 'rush', when: (_v, p) => p.state === 'dodge' && p.recent.length > 2, says: (d) => `Out of a roll, ${keyFor(d, 'attack')} lunges and ${keyFor(d, 'heavy')} launches. Hold ${keyFor(d, 'dodge')} to sprint.` },
  { id: 'counter', when: (_v, p) => p.counter > 0, says: (d) => `Perfect timing! ${keyFor(d, 'attack')} now for a reply that hits like a train.` },
  { id: 'cast', when: (v, p) => v.zone !== 'box' && v.enemies.some((e) => { const q = Math.hypot(e.x - p.x, e.y - p.y); return e.hp > 0 && q > 260 && q < 520; }) && p.recent.length > 1, says: (d) => `Hold ${keyFor(d, 'thread')} and press ${keyFor(d, 'attack')} to throw your thread. Small things come to you; you go to big ones.` },
  { id: 'grand', when: (_v, p) => p.meter >= PLAYER.grand.meter, says: (d) => `Full meter! Hold ${keyFor(d, 'thread')} and press ${keyFor(d, 'special')} for the big one.` },
  { id: 'lock', when: (v, p) => p.recent.length > 0 && v.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 500), says: (d) => `${keyFor(d, 'lock')}: lock on to whoever you are fighting.${d === 'touch' ? ' Tap it again for the next one.' : `   ${isPad(d) ? 'Flick the right stick' : keyFor(d, 'next')}: change who.`}` },
  { id: 'map', when: (v, p) => v.zone !== 'box' && !zoneOf(v).stage && v.fight !== 'active' && p.moving && v.flags.includes('home'), says: (d) => `${keyFor(d, 'map')}: the map. It fills in as you walk.` },
  { id: 'stage', when: (v) => !!zoneOf(v).stage, says: (d) => `${keyFor(d, 'jump')}: jump, and hold it to go higher.   ${keyFor(d, 'dash')}: dash.   Hold down and jump to drop through a ledge.` },
  { id: 'thread', when: (v) => v.players.length > 1 && v.fight === 'active', says: (d) => `Both hold ${keyFor(d, 'thread')} to pull a thread tight. It trips whatever it crosses.` },
  { id: 'trims', when: (_v, p) => p.trims.length > 0, says: (d) => `Trimmings last until the voyage ends. ${keyFor(d, 'kit')}: see what you are wearing.` },
  { id: 'kit', when: (_v, p) => p.charms.length > 0, says: (d) => `${keyFor(d, 'kit')}: change weapons, charms and items, and see every move.` },
];
const moveName = (p: Player, id: string): string =>
  id === 'cast' ? 'Thread Throw' : id === 'wound' ? 'Wound Heavy' : id === 'special' ? HEROES[p.hero].special : id === 'grand' ? GRANDS[p.hero].name : ARTS[WEAPONS[p.weapon].type][id as ArtId]?.name ?? '';
const TIPS_KEY = 'silk:tips';

export class Hud {
  private readonly root: HTMLElement;
  private readonly party = el('div', 'party');
  private readonly corner = el('div', 'corner');
  private readonly call = el('div', 'call');
  private readonly prompt = el('div', 'prompt');
  private readonly banner = el('div', 'banner');
  private readonly place = el('div', 'place');
  private readonly toasts = el('div', 'toasts');
  private readonly words = el('div', 'words');
  private readonly bossName = el('span');
  private readonly bossTitle = el('small');
  private readonly bossHp = bar('#c8412f');
  private readonly bossPoise = bar('#f0d08a', 'thin');
  private readonly boss = el('div', 'boss', '', this.bossName, this.bossTitle, this.bossHp.root, this.bossPoise.root);
  private readonly play = el('div', 'play', '', this.party, this.corner, this.boss, this.call, this.prompt, this.toasts);
  private plates = new Map<number, Plate>();
  private notice = '';
  private noticeUntil = 0;
  private zone = '';
  private line = '';
  private readonly known = new Set((store.get(TIPS_KEY) ?? '').split(','));

  constructor(root: HTMLElement) {
    this.root = root;
    this.words.hidden = true;
    root.append(this.play, this.place, this.banner, this.words);
  }

  show(on: boolean): void {
    this.root.hidden = !on;
    if (on) return;
    this.party.replaceChildren();
    this.toasts.replaceChildren();
    this.plates.clear();
    this.zone = '';
    this.subtitle('', false);
    for (const e of [this.banner, this.place]) e.classList.remove('on', 'bad');
  }

  say(msg: string, ms = 3500): void {
    this.notice = msg;
    this.noticeUntil = performance.now() + ms;
  }

  private announce(text: string, bad = false): void {
    this.banner.textContent = text;
    this.banner.classList.remove('on', 'bad');
    void this.banner.offsetWidth;
    this.banner.classList.add('on');
    this.banner.classList.toggle('bad', bad);
  }

  private toast(text: string): void {
    const t = el('div', 'toast', text);
    this.toasts.append(t);
    while (this.toasts.children.length > 5) this.toasts.firstChild!.remove();
    setTimeout(() => t.remove(), 6000);
  }

  react(e: GameEvent, session: Session, view: View): void {
    switch (e.e) {
      case 'fight':
        this.place.classList.remove('on');
        this.announce('Needles up!');
        break;
      case 'victory':
        this.announce('Unstitched!');
        if (captivesOf(view).some((c) => c.guard === e.boss)) this.say('Somebody is sewn up in here. Cut them loose!', 9000);
        break;
      case 'rescue':
        this.announce(`${NAMES[e.ally]} is free!`);
        this.toast(ALLIES[e.ally].says);
        break;
      case 'wipe': this.announce('Unravelled', true); break;
      case 'voyage':
        if (e.how === 'home') this.announce('Home again!');
        else if (e.how === 'lost') this.say('The voyage is over, and the trimmings came undone. Everything else is still yours.', 7000);
        break;
      case 'lever': this.say('Something heavy slides open. A shortcut!'); break;
      case 'solved': this.say('Somewhere, a row of stitches comes undone.', 5000); break;
      case 'curio': if (e.first) this.toast(`For the scrapbook: ${CURIOS[e.id]?.name ?? ''}`); break;
      case 'reveal': if (!view.rites.length && view.fight !== 'active') this.say('The wall gives way!'); break;
      case 'art': {
        const l = session.locals.find((o) => o.pid === e.who);
        const p = l && view.players.find((o) => o.id === e.who);
        if (p) this.shout(p, moveName(p, e.id));
        break;
      }
      case 'slip': if (session.locals.some((o) => o.pid === e.who)) this.shout(view.players.find((o) => o.id === e.who)!, 'Slipstitch!'); break;
      case 'loot': {
        const l = session.locals.find((o) => o.pid === e.who);
        if (!l) break;
        const what = e.what === 'weapon' ? WEAPONS[e.id as WeaponId].name : e.what === 'charm' ? CHARMS[e.id as CharmId].name : e.what === 'item' ? ITEMS[e.id as ItemId].name : 'Lump of Wax';
        const who = session.locals.length > 1 ? `${view.players.find((p) => p.id === e.who)?.name ?? ''}: ` : '';
        this.toast(`${who}${what}${e.n > 1 ? ` ×${e.n}` : ''}`);
        break;
      }
      default: break;
    }
  }

  /** Name a move beside its owner's plate. */
  private shout(p: Player, name: string): void {
    const at = this.plates.get(p.id)?.root;
    if (!at || !name) return;
    at.querySelector('.shout')?.remove();
    const s = el('div', 'shout', name);
    at.append(s);
    setTimeout(() => s.remove(), 1300);
  }

  /** The words being spoken, in the speaker's name. */
  subtitle(id: string, scene: boolean): void {
    const show = settings.subtitles && id ? id : '';
    this.words.classList.toggle('scene', scene);
    if (show === this.line) return;
    this.line = show;
    const l = LINES[show];
    this.words.hidden = !l;
    if (l) this.words.replaceChildren(...(NAMES[l.who] ? [el('b', '', l.as ?? NAMES[l.who])] : []), el('span', '', l.text));
  }

  update(view: View, session: Session, busy: boolean): void {
    this.play.hidden = !!view.scene;
    if (view.scene) this.place.classList.remove('on');
    else if (this.whereabouts(view, session) !== this.zone && view.fight !== 'active') {
      this.zone = this.whereabouts(view, session);
      const { says } = zoneOf(view);
      this.place.replaceChildren(el('span', '', this.zone), ...(says ? [el('small', '', says)] : []));
      this.place.classList.remove('on');
      void this.place.offsetWidth;
      this.place.classList.add('on');
    }
    const mine = session.locals.map((l) => l.pid);
    for (const p of view.players) {
      let q = this.plates.get(p.id);
      if (!q) {
        q = plate(p, mine.includes(p.id));
        this.plates.set(p.id, q);
        this.party.append(q.root);
      }
      q.update(p);
    }
    for (const [id, q] of this.plates) {
      if (view.players.some((p) => p.id === id)) continue;
      q.root.remove();
      this.plates.delete(id);
    }

    const boss = view.fight === 'active' ? view.enemies.find((e) => e.kind === view.arena) : undefined;
    this.boss.hidden = !boss;
    if (boss) {
      const def = BOSSES[boss.kind as BossKind];
      this.bossHp.set(boss.hp / boss.maxHp);
      this.bossPoise.set(boss.state === 'stagger' ? 0 : boss.poise / boss.maxPoise);
      put(this.bossName, `${def.name}${view.loop ? ` +${view.loop}` : ''}`);
      put(this.bossTitle, def.title);
      this.boss.classList.toggle('mini', !!def.mini);
    }

    const lines = session.online ? [`Room ${session.room}`, `${Math.round(session.rtt)} ms`] : [];
    if (view.players.length < 4 && view.fight !== 'active' && !session.usedDevices.includes('touch')) lines.push('Join in: any controller, or Num Enter');
    put(this.corner, lines.join('\n'));

    const call = this.callout(view);
    this.call.hidden = !call;
    put(this.call, call);
    // A phone has no room for a tip under a speech; it can wait.
    if (performance.now() > this.noticeUntil && !(this.line && session.usedDevices.includes('touch'))) this.teach(view, session);
    const tip = busy ? '' : performance.now() < this.noticeUntil ? this.notice : this.hint(view, session);
    this.prompt.hidden = !tip;
    this.play.classList.toggle('on-stage', !!zoneOf(view).stage);
    write(this.prompt, tip);
  }

  /** The name of the place, or of the island you are on. On a bridge you are still where you were. */
  private whereabouts(view: View, session: Session): string {
    const z = zoneOf(view);
    const p = view.players.find((o) => session.locals.some((l) => l.pid === o.id));
    if (!z.isles || !p) return z.name;
    return isleAt(z, p.x, p.y)?.name ?? (z.isles.some((i) => i.name === this.zone) ? this.zone : z.name);
  }

  private teach(view: View, session: Session): void {
    if (view.scene) return;
    for (const l of session.locals) {
      const p = view.players.find((o) => o.id === l.pid);
      const tip = p && TIPS.find((t) => !this.known.has(t.id) && t.when(view, p));
      if (!tip) continue;
      this.known.add(tip.id);
      store.set(TIPS_KEY, [...this.known].join(','));
      return this.say(tip.says(l.device), 6000);
    }
  }

  /** What the fight wants from the whole party, right now. */
  private callout(view: View): string {
    const alone = view.players.filter((p) => p.state !== 'dead' && p.state !== 'down').length < 2;
    switch (view.rites[0]?.kind) {
      case 'soak': return alone ? 'Stand firm in the circle!' : 'Everyone in the circle: share the blow!';
      case 'pads': return alone ? 'Get on a button!' : 'One of you on each button!';
      case 'tether': return alone ? 'Run until the cord snaps!' : 'Pull apart until the cord snaps!';
      default: return view.fight === 'active' && Math.hypot(view.wind.x, view.wind.y) > 40 ? 'Lean into the wind!' : '';
    }
  }

  private hint(view: View, session: Session): string {
    if (view.wipe) return '';
    for (const l of session.locals) {
      const p = view.players.find((o) => o.id === l.pid);
      const text = p && this.hintFor(p, l, view);
      if (text) return session.locals.length > 1 ? `${p.name}:  ${text}` : text;
    }
    return '';
  }

  private hintFor(p: Player, l: Local, view: View): string {
    const key = keyFor(l.device, 'interact');
    if (p.state === 'dead') return '';
    if (p.state === 'down') return view.players.length > 1 ? 'Hang on, a friend can stitch you up' : '';
    if (p.state === 'pinned') return 'Pinned! Mash any button';
    const pal = view.players.find((o) => (o.state === 'down' || o.state === 'pinned') && o.id !== p.id && Math.hypot(o.x - p.x, o.y - p.y) < PLAYER.revive.range);
    if (pal) return `Hold ${key} to ${pal.state === 'down' ? 'stitch up' : 'pull free'} ${pal.name}`;
    if (p.state === 'thread' && !view.players.some((o) => o.id !== p.id && o.state === 'thread')) {
      return `${keyFor(l.device, 'attack')}: throw it   ${keyFor(l.device, 'heavy')}: whirl it${view.players.length > 1 ? '   Friend holds too: pull it tight' : ''}`;
    }
    const at = spotNear(view, p);
    switch (at?.what) {
      case 'captive': return at.ready ? `Press ${key} to cut them loose` : 'Somebody is sewn up in here. Beat whoever is keeping them';
      case 'chest': return at.ready ? `Press ${key} to open` : at.locked ?? 'Locked while its guards are standing';
      case 'curio': return `Press ${key} to look closer`;
      case 'lever': return `Press ${key} to pull the lever`;
      case 'npc': return `Press ${key} to talk to ${NAMES[at.id as 'specs']}`;
      case 'curio': return `Press ${key} to look closer`;
      case 'exit': return at.locked ?? `Press ${key} for ${at.label[0]!.toLowerCase()}${at.label.slice(1)}`;
      case 'lamp': return view.flags.includes(`lamp:${at.id}`) ? `Press ${key} to rest at the lamp` : `Press ${key} to light the lamp`;
      default: return zoneOf(view).switches.some((s) => s.kind === 'wick' && !view.flags.includes(s.sets) && Math.hypot(s.x - p.x, s.y - p.y) < 150) ? 'Hit the candle to light it' : '';
    }
  }
}
