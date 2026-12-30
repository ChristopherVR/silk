import { ALLIES } from '../sim/allies.ts';
import { ARTS, CHARMS, GRANDS, HEROES, ITEMS, PLAYER, RANKS, WEAPONS, rankOf, type ArtId, type CharmId, type ItemId, type WeaponId } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { fullBook, patchOf, SHEARS } from '../sim/patches.ts';
import { SNAG_HEAL, snagFlag } from '../sim/snags.ts';
import { CURIOS, LINES, NAMES, WAKE_LINES } from '../sim/story.ts';
import type { BossKind, GameEvent, Player } from '../sim/types.ts';
import { isVoyage } from '../sim/voyage.ts';
import { captivesOf, joinRing, spotNear, zoneOf } from '../sim/world.ts';
import { isleAt } from '../sim/zone.ts';
import { SLOT_COLORS } from './art/hero.ts';
import { likeness, posePortrait } from './art/props.ts';
import { delivery } from './stage/plan.ts';
import { token } from './art/tokens.ts';
import { phrases } from './captions.ts';
import { COLOURS, type Guide } from './guide.ts';
import { keyFor, write } from './controls/glyphs.ts';
import { isPad, type Device } from './controls/input.ts';
import type { Local, Session, View } from './session.ts';
import { settings } from './settings.ts';
import { store } from './store.ts';
import { el, topScreen } from './ui.ts';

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
  const count = el('span', 'count', '', ...(mine ? [token('button'), coins] : []));
  const root = el('section', mine ? 'plate' : 'plate far', '', el('header', '', '', name, count), hp.root);
  const verve = el('div', 'verve');
  if (mine) root.append(st.root, meter.root, el('div', 'kit', '', el('span', 'count', '', token('oil'), oil), item, special), verve);
  root.style.setProperty('--c', SLOT_COLORS[p.slot] ?? SLOT_COLORS[0]);
  root.dataset.seat = String(p.slot + 1);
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
      if (verve.dataset.rank !== String(rank)) verve.dataset.rank = String(rank);
      if (rank) verve.style.setProperty('--k', String(q.verve / 100));
    },
  };
}

const SPECIAL_TIPS = {
  bobbin: 'Line up your foes and fire a needle through them.',
  thimble: 'Get in close to knock down a crowd.',
  zip: 'Dash through a line of foes.',
  patch: 'Lay a quilt. Stand on it to heal yourself and friends.',
};

/** Shown once each, when they first matter. */
const TIPS: { id: string; when: (v: View, p: Player) => boolean; says: (d: Device, hero: Player['hero']) => string }[] = [
  { id: 'move', when: () => true, says: (d) => `${keyFor(d, 'move')}\u00a0Move\u2003${keyFor(d, 'interact')}\u00a0Talk, rest or open doors` },
  { id: 'recover', when: (v, p) => !v.wipe && !zoneOf(v).stage && v.graves.some(g => g.player === p.id && g.zone === v.zone),
    says: d => settings.guide ? `Open ${keyFor(d, 'map')} and choose Lost buttons to recover them.` : 'Pick up your lost buttons before the next defeat.' },
  { id: 'hit', when: (v, p) => v.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 420),
    says: d => d === 'touch' ? 'Your blows turn to the nearest enemy. Roll through attacks or hold to run.'
      : `Attack with ${keyFor(d, 'attack', true)}. Heavy with ${keyFor(d, 'heavy', true)}. ${keyFor(d, 'dodge')} rolls through attacks. Hold to run.` },
  { id: 'parry', when: (v) => v.projectiles.some((b) => b.pink) || v.enemies.some((e) => e.state === 'windup' && BOSSES[e.kind as BossKind]?.moves[e.move]?.tell?.pink), says: (d) => `Pink can be parried with ${keyFor(d, 'parry')}. It fills your special.` },
  { id: 'heal', when: (_v, p) => p.hp > 0 && p.hp < p.mods.hp * 0.55 && p.flasks > 0, says: (d) => `${keyFor(d, 'heal')}: drink oil to mend. Find a quiet moment first.` },
  { id: 'spin', when: (v, p) => v.enemies.some(e => ['duck', 'cog', 'dancer'].includes(e.kind) && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 570),
    says: d => `Roll through a spin with ${keyFor(d, 'dodge')}. Strike when the red ring fades.` },
  { id: 'special', when: (_v, p) => p.meter >= p.mods.specialCost,
    says: (d, hero) => `${keyFor(d, 'special')}  ${HEROES[hero].special} ready! ${SPECIAL_TIPS[hero]}` },
  { id: 'arts', when: (_v, p) => p.recent.length >= 4 && p.recent.every((m) => m === 'light'), says: (d) => `Finish a string of light attacks with ${keyFor(d, 'heavy', true)}.` },
  { id: 'rush', when: (_v, p) => p.state === 'dodge' && p.recent.length > 2, says: (d) => `Out of a roll, ${keyFor(d, 'attack')} lunges and ${keyFor(d, 'heavy')} launches. Hold ${keyFor(d, 'dodge')} to sprint.` },
  { id: 'counter', when: (_v, p) => p.counter > 0, says: (d) => `Perfect timing! ${keyFor(d, 'attack')} now for a reply that hits like a train.` },
  { id: 'cast', when: (v, p) => v.zone !== 'box' && v.enemies.some((e) => { const q = Math.hypot(e.x - p.x, e.y - p.y); return e.hp > 0 && q > 260 && q < 520; }) && p.recent.length > 1, says: (d) => `Hold ${keyFor(d, 'thread')} and press ${keyFor(d, 'attack')} to throw your thread. Small things come to you; you go to big ones.` },
  { id: 'grand', when: (_v, p) => p.meter >= PLAYER.grand.meter, says: (d) => `Full meter! Hold ${keyFor(d, 'thread')} and press ${keyFor(d, 'special')} for the big one.` },
  { id: 'lock', when: (v, p) => p.recent.length > 0 && v.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 500),
    says: d => `Lock on with ${keyFor(d, 'lock', true)}. ${d === 'touch' ? 'Tap it again for the next target.' : isPad(d) ? 'Flick the right stick to change targets.' : `Change targets with ${keyFor(d, 'next', true)}.`}` },
  { id: 'windowsill', when: v => settings.guide && v.zone === 'laundry' && v.flags.includes('boss:mangle') && !v.flags.includes('boss:vane'),
    says: d => `The window is open. Pick the Windowsill on the map ${keyFor(d, 'map')} for a side trip.` },
  { id: 'musicbox', when: v => settings.guide && v.zone === 'attic' && v.flags.includes('boss:jack') && !v.flags.includes('boss:prima'),
    says: d => `Jack left the Music Box open. Pick it on the map ${keyFor(d, 'map')} for a side trip.` },
  { id: 'map', when: (v, p) => v.zone !== 'box' && !zoneOf(v).stage && v.fight !== 'active' && p.moving && (v.flags.includes('lamp:baste') || v.flags.includes('home')),
    says: d => `Open ${keyFor(d, 'map')} to see the map${settings.guide ? ' and choose a route' : ''}.` },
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
  private readonly title = el('span', 'destination');
  private readonly action = el('span', 'instruction');
  private readonly threads = COLOURS.map((c) => el('i', c));
  private readonly quest = el('div', 'quest', '', el('div', 'pins', '', ...this.threads.slice(0, 2), this.title, ...this.threads.slice(2)), this.action);
  private readonly toasts = el('div', 'toasts');
  private readonly words = el('div', 'words');
  private readonly bossName = el('span');
  private readonly bossTitle = el('small');
  private readonly bossHp = bar('#c8412f');
  private readonly bossPoise = bar('#f0d08a', 'thin');
  private readonly boss = el('div', 'boss', '', this.bossName, this.bossTitle, this.bossHp.root, this.bossPoise.root);
  private readonly tally = el('div', 'tally', '', this.party, this.toasts);
  private readonly play = el('div', 'play', '', this.tally, this.corner, this.boss, this.call, this.prompt, this.quest);
  private plates = new Map<number, Plate>();
  private notice: string | (() => string) = '';
  private noticeUntil = 0;
  private zone = '';
  private line = '';
  private portrait?: HTMLCanvasElement;
  private waking = false;
  private phraseLimit = 0;
  private phrases: ReturnType<typeof phrases> = [];
  private spoken = '';
  private readonly known = new Set((store.get(TIPS_KEY) ?? '').split(','));

  constructor(root: HTMLElement) {
    this.root = root;
    this.words.hidden = true;
    this.banner.setAttribute('role', 'status');
    root.append(this.play, this.place, this.banner, this.words);
  }

  show(on: boolean): void {
    this.root.hidden = !on;
    // Only update() has a world to show. Keep the empty quest and boss
    // bars out of the gap between a room's welcome and its first picture.
    this.play.hidden = true;
    if (on) return;
    this.party.replaceChildren();
    this.toasts.replaceChildren();
    this.plates.clear();
    this.notice = '';
    this.noticeUntil = 0;
    this.zone = '';
    this.subtitle('', false);
    for (const e of [this.banner, this.place]) e.classList.remove('on', 'bad');
  }

  say(msg: string | (() => string), ms = 3500): void {
    this.notice = msg;
    this.noticeUntil = performance.now() + ms;
  }

  private announce(text: string, style?: 'bad'): void {
    this.banner.textContent = text;
    this.banner.classList.remove('on', 'bad');
    void this.banner.offsetWidth;
    if (style) this.banner.classList.add(style);
    this.banner.classList.add('on');
  }

  private toast(text: string | HTMLElement): void {
    const t = typeof text === 'string' ? el('div', 'toast', text) : text;
    this.toasts.append(t);
    while (this.toasts.children.length > 5) this.toasts.firstChild!.remove();
    setTimeout(() => t.remove(), 6000);
  }

  react(e: GameEvent, session: Session, view: View): void {
    switch (e.e) {
      case 'fight':
        this.place.classList.remove('on');
        // Keep the arena clear for the first tell. The announcer's own
        // subtitle follows the selected take, including on a restart.
        this.banner.classList.remove('on');
        break;
      case 'victory':
        this.announce(LINES.win1!.text);
        if (!settings.guide && captivesOf(view).some((c) => c.guard === e.boss)) this.say('Somebody is sewn up in here. Cut them loose!', 9000);
        break;
      case 'rescue':
        this.announce(`${NAMES[e.ally]} is free!`);
        this.toast(ALLIES[e.ally].says);
        break;
      case 'wipe': this.announce('Unravelled', 'bad'); break;
      case 'pickup': {
        if (!session.locals.some(l => l.pid === e.who)) break;
        const who = session.locals.length > 1 ? view.players.find(p => p.id === e.who)?.name : '';
        this.toast(el('div', 'toast recovered', '', token('button'), el('span', '', `${who ? who + ' recovered' : 'Recovered'} ${e.n} button${e.n === 1 ? '' : 's'}`)));
        break;
      }
      case 'voyage':
        if (e.how === 'home') this.announce('Home again!');
        else if (e.how === 'lost') this.say('The voyage is over, and the trimmings came undone. Everything else is still yours.', 7000);
        break;
      case 'lever': this.say('Something heavy slides open. A shortcut!'); break;
      case 'snag': {
        const z = zoneOf(view);
        const snags = z.snags ?? [];
        const s = snags[e.index];
        if (!s) break;
        const bridge = z.floor.some((f) => f.needs === snagFlag(s));
        const count = snags.filter(a => a === s || view.flags.includes(snagFlag(a))).length;
        const patch = count === snags.length ? patchOf(z.id) : undefined;
        const status = patch ? 'Patch in scrapbook' : `${count} / ${snags.length} snags`;
        const name = el('div', 'sewn', patch?.name ?? s.name);
        const reward = el('div', 'prize', '', token('button'), el('span', '', `+${e.buttons}`), token('heart'), el('span', '', `+${SNAG_HEAL * 100}%`));
        const aside = el('small', '', e.swift ? `Speed bonus · ${status}` : bridge ? `Bridge open · ${status}` : status);
        this.toast(el('div', 'toast undone', '', token(patch ? `patch_${patch.id}` : s.kind), el('div', '', '', name, reward, aside)));
        if (patch && fullBook(view.flags)) this.say(`All eight patches! The ${SHEARS.name} are in your scrapbook.`);
        break;
      }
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
  subtitle(id: string, scene: boolean, progress = 0): void {
    this.waking = !scene && WAKE_LINES.includes(id);
    // The short announcer call is itself the caption. A replay without a
    // banner (such as a late join) still needs ordinary subtitles.
    const call = !scene && this.banner.classList.contains('on') && this.banner.textContent === LINES[id]?.text;
    const show = settings.subtitles && id && !call ? id : '';
    this.words.classList.toggle('scene', scene);
    const speaker = LINES[show]?.who;
    const friend = !scene && speaker && (speaker === 'specs' || speaker in ALLIES);
    this.words.classList.toggle('friend', !!friend);
    // Auntie keeps talking while you read the map or spend your first buttons.
    // Leave her space until the card closes, so a purchase never moves under the pointer.
    const screen = topScreen();
    const dock = friend || (!show && this.words.parentElement === screen);
    const host = screen && dock && screen.classList.contains('veil') ? screen : this.root;
    if (this.words.parentElement !== host) host.append(this.words);
    const small = show && document.body.classList.contains('touch') && innerWidth < 960;
    const limit = !small ? Infinity : scene ? (innerWidth < 700 ? 62 : 86) : (innerWidth < 700 ? 43 : 66);
    if (show !== this.line || limit !== this.phraseLimit || !!friend !== !!this.portrait) {
      this.portrait = undefined;
      this.line = show;
      this.phraseLimit = limit;
      const l = LINES[show];
      this.words.hidden = !l;
      this.spoken = '';
      this.phrases = l ? phrases(l.text, limit) : [];
      if (l) {
        this.words.replaceChildren(...(NAMES[l.who] ? [el('b', '', l.as ?? NAMES[l.who])] : []), el('span'));
        if (friend && speaker) {
          this.portrait = likeness(speaker, show);
          this.words.prepend(this.portrait);
        }
      }
    }
    if (this.portrait && speaker && this.portrait.offsetWidth) posePortrait(this.portrait, speaker, delivery(show, progress));
    if (!this.phrases.length) return;
    const now = this.phrases.findLast(p => p.at <= progress);
    if (now && now.text !== this.spoken) {
      this.spoken = now.text;
      this.words.lastElementChild!.textContent = now.text;
    }
  }

  update(view: View, session: Session, busy: boolean, guide?: Guide, chatting = false): void {
    this.play.hidden = !!view.scene || chatting;
    this.quest.hidden = !guide || busy;
    if (guide && !busy) {
      put(this.title, guide.title);
      put(this.action, guide.action);
      this.quest.classList.toggle('aboard', isVoyage(view.zone));
      if (this.quest.dataset.kind !== guide.kind) this.quest.dataset.kind = guide.kind;
      this.threads.forEach((s, i) => s.classList.toggle('won', view.flags.includes(`thread:${COLOURS[i]}`)));
    }
    if (view.scene || chatting) {
      this.place.classList.remove('on');
      this.banner.classList.remove('on');
    }
    else if (this.whereabouts(view, session) !== this.zone && view.fight !== 'active') {
      this.zone = this.whereabouts(view, session);
      const { says } = zoneOf(view);
      this.place.replaceChildren(el('span', '', this.zone), ...(says && !guide ? [el('small', '', says)] : []));
      this.place.classList.remove('on');
      if (this.zone !== guide?.title) {
        void this.place.offsetWidth;
        this.place.classList.add('on');
      }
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
    put(this.corner, lines.join('\n'));

    const call = this.callout(view);
    this.call.hidden = !call;
    put(this.call, call);
    // A phone has no room for a tip under a speech; it can wait.
    const runner = guide?.timed && view.players.find(p => p === guide.from);
    const device = runner && session.locals.find(l => l.pid === runner.id)?.device;
    const hint = this.hint(view, session) || (device ? `Hold ${keyFor(device, 'dodge')} to sprint for 50% more buttons` : '');
    const now = performance.now();
    const opening = view.zone === 'drawer' && !view.flags.includes('snag:fluff') && session.locals.some((l) => {
      const p = view.players.find((q) => q.id === l.pid);
      const at = p && spotNear(view, p);
      return at?.what === 'lamp' && at.id === 'drawer';
    });
    const allowNotice = !hint || opening;
    const teaching = !busy && allowNotice && !(this.line && session.usedDevices.includes('touch'));
    if (teaching && (now > this.noticeUntil || (guide?.kind === 'fight' && !this.known.has('hit')))) this.teach(view, session);
    // Don't suggest turning back to rest while Auntie is explaining the way out.
    const instruction = opening && this.waking ? '' : hint;
    const tip = busy ? '' : allowNotice && now < this.noticeUntil ? this.notice : instruction;
    this.prompt.hidden = !tip;
    this.play.classList.toggle('on-stage', !!zoneOf(view).stage);
    write(this.prompt, typeof tip === 'string' ? tip : tip());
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
      if (!p) continue;
      const tip = TIPS.find((t) => !this.known.has(t.id) && t.when(view, p));
      if (!tip) continue;
      this.known.add(tip.id);
      store.set(TIPS_KEY, [...this.known].join(','));
      // The same player can set down the keyboard and touch the screen
      // while this prompt is still visible.
      return this.say(() => tip.says(l.device, p.hero), 6000);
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
    let waiting = '';
    for (const l of session.locals) {
      const p = view.players.find((o) => o.id === l.pid);
      const text = p && this.hintFor(p, l, view);
      if (!text) continue;
      const hint = session.locals.length > 1 ? `${p.name}:  ${text}` : text;
      // The person still standing needs the button to revive or join the fight.
      if (p.state !== 'down') return hint;
      waiting = hint;
    }
    return waiting;
  }

  private hintFor(p: Player, l: Local, view: View): string {
    const key = keyFor(l.device, 'interact');
    if (p.state === 'dead') return '';
    if (p.state === 'down') return view.players.length > 1 ? 'Hang on, a friend can stitch you up' : '';
    if (p.state === 'pinned') return 'Pinned! Mash any button';
    const pal = view.players.find((o) => (o.state === 'down' || o.state === 'pinned') && o.id !== p.id && Math.hypot(o.x - p.x, o.y - p.y) < PLAYER.revive.range);
    if (pal) return `Hold ${key} to ${pal.state === 'down' ? 'stitch up' : 'pull free'} ${pal.name}`;
    if (joinRing(view, p)) return `Press ${key} to join the boss fight`;
    if (p.state === 'thread' && !view.players.some((o) => o.id !== p.id && o.state === 'thread')) {
      return `${keyFor(l.device, 'attack')}: throw it   ${keyFor(l.device, 'heavy')}: whirl it${view.players.length > 1 ? '   Friend holds too: pull it tight' : ''}`;
    }
    const at = spotNear(view, p);
    switch (at?.what) {
      case 'captive': return at.ready ? `Press ${key} to free ${NAMES[at.id]}` : `Defeat their guard to free ${NAMES[at.id]}`;
      case 'chest': return at.ready ? `Press ${key} to open` : at.locked ?? 'Locked while its guards are standing';
      case 'curio': return `Press ${key} to look closer`;
      case 'lever': return `Press ${key} to pull the lever`;
      case 'npc': return `Press ${key} to talk to ${NAMES[at.id as 'specs']}`;
      case 'exit': return at.locked ?? `Press ${key} for ${at.label[0]!.toLowerCase()}${at.label.slice(1)}`;
      case 'lamp': return view.flags.includes(`lamp:${at.id}`) ? `Press ${key} to rest at the lamp` : `Press ${key} to light the lamp`;
      default: {
        const z = zoneOf(view);
        if (z.switches.some((s) => s.kind === 'wick' && !view.flags.includes(s.sets) && Math.hypot(s.x - p.x, s.y - p.y) < 150)) return `Light the candle with ${keyFor(l.device, 'attack')}`;
        if (z.snags?.some((s, i) => s.kind === 'cut' && !view.flags.includes(`snag:${s.id}`) && s.points.some((q, j) =>
          !((view.snags[i]?.mask ?? 0) & (1 << j)) && Math.hypot(q.x - p.x, q.y - p.y) < 225))) return `Strike the bow with ${keyFor(l.device, 'attack')}`;
        return '';
      }
    }
  }
}
