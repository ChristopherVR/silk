import '@fontsource/limelight';
import '@fontsource/ranchers';
import './style.css';
import './title.css';
import './cards.css';
import { cleanCode } from '../net/protocol.ts';
import { HEROES, HERO_IDS } from '../sim/data.ts';
import { puzzleFlag } from '../sim/puzzles.ts';
import { remaining, snagFlag } from '../sim/snags.ts';
import { CURIOS, LINES, NAMES, SCENES, WAKE_LINES, canSkip, cuesBetween, lineTicks, sceneAt, sceneRecovery, talkFor } from '../sim/story.ts';
import { Btn, DT, type GameEvent, type HeroId } from '../sim/types.ts';
import { addPlayer, createWorld, zoneOf } from '../sim/world.ts';
import { LAMPS, ZONES, openMask, stands } from '../sim/zone.ts';
import { autoAim } from './aim.ts';
import { LIVELY } from './art/found.ts';
import { drawProp, likeness, posePortrait } from './art/props.ts';
import { delivery } from './stage/plan.ts';
import { audioState, cue, fx, holdVoice, muffle, prepareVoices, setAir, setHeat, setTrack, startAudio, toggleMute } from './audio.ts';
import { openBook } from './book.ts';
import { Foley, playEvent } from './foley.ts';
import { Hud } from './hud.ts';
import { GuideBook } from './guide.ts';
import { progress, routeList } from './roadbook.ts';
import { NEUTRAL, endInputTick, isPad, joiners, padNav, read, setMenus, startInput, taps, type Device, type Nav, type Raw, type Tap } from './controls/input.ts';
import { deviceName, keyFor, write } from './controls/glyphs.ts';
import { codesFor } from './controls/bindings.ts';
import { openControls } from './controls/page.ts';
import { padAt, pads, rumble } from './controls/pads.ts';
import { Atlas, MiniMap, drawPlaceMap, whereIs } from './atlas.ts';
import { px, py, setFront, toFloor } from './iso.ts';
import { Lobby } from './lobby.ts';
import { LockOn, towards } from './lock.ts';
import { SOLO, VIA, buildTitle, heroPicks, openSettings, sheet, type TitleChoice } from './menus.ts';
import { loadPacks } from './packs.ts';
import { loadPaint } from './art/paint.ts';
import { Panels, type PanelKind } from './panels.ts';
import { Renderer, type Conversation } from './renderer.ts';
import { filmScore, Score } from './score.ts';
import { openFilms, type Screening } from './films.ts';
import { Visit, addTime, loadHero, loadStory, resetStory, saveHero, saveStory, slip } from './saves.ts';
import { Session, type Local, type Mode, type View } from './session.ts';
import { onSettings, settings } from './settings.ts';
import { Speech } from './speech.ts';
import { store } from './store.ts';
import { TouchPad } from './touch.ts';
import { anyScreen, button, closeScreen, el, navigate, onScreens, openScreen } from './ui.ts';

const stage = document.querySelector<HTMLElement>('#stage')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const hud = new Hud(document.querySelector<HTMLElement>('#hud')!);
const renderer = new Renderer();
const panels = new Panels(document.body);
const speech = new Speech();
const atlas = new Atlas();
const book = new GuideBook();
const mini = new MiniMap(atlas);
/** Who each device here has its eye on. */
const locks = new Map<Device, LockOn>();
const lockOf = (d: Device): LockOn => {
  let l = locks.get(d);
  if (!l) locks.set(d, (l = new LockOn()));
  return l;
};
let lobby: Lobby | null = null;
let session: Session | null = null;
let lastView: View | null = null;
let visit: Visit | null = null;
/** The one device a menu listens to, when it belongs to one player. */
let owner: Device | null = null;
let paused: (() => void) | null = null;
/** Devices whose menu press has not been let go yet, so it does not also swing a weapon. */
const sticky = new Set<Device>();
onScreens((open) => {
  setMenus(open);
  if (!open) for (const d of session?.usedDevices ?? []) sticky.add(d);
});

const settle = () => document.body.classList.toggle('calm', settings.calm);
onSettings(settle);
settle();

// ---- title

let hero: HeroId = HERO_IDS.find((h) => h === store.get('silk:hero')) ?? 'bobbin';
let title = { note: (_: string) => {} };
function showTitle(why = ''): void {
  // Still accept older invitations that put the code in the query string.
  const code = SOLO ? '' : cleanCode(new URLSearchParams(location.hash.slice(1)).get('room') ?? new URLSearchParams(location.search).get('room'));
  title = buildTitle(menu, loadStory(), { hero, name: store.get('silk:name') ?? '', code, solo: SOLO }, {
    films: () => openFilms(menu, loadStory().flags, screenFilm),
    play: (c) => start({ online: false }, c),
    host: (c, server) => start({ online: true, code: '', server }, c),
    join: (c, room) => start({ online: true, code: room }, c),
    together: (c) => {
      lobby = new Lobby(document.body, c.hero, (seats) => start({ online: false }, { ...c, hero: seats[0]!.hero }, seats), () => void (lobby = null));
    },
    restart: (c) => {
      resetStory(c.tier);
      atlas.forget();
      showTitle('Back to the first page.');
    },
  });
  title.note(why);
  if (menu.hidden || !anyScreen()) openScreen(menu, null, menu.querySelector<HTMLElement>('.btn.main')!);
}

/** A URL fragment stays in the browser and out of HTTP access logs. */
function shareRoom(code: string): void {
  const url = new URL(location.href);
  url.search = '';
  url.hash = 'room=' + code;
  history.replaceState(null, '', url);
}

function start(mode: Mode, c: TitleChoice, seats: { device: Device; hero: HeroId }[] = []): void {
  if (session) return;
  // A guest joining someone else's story should still meet their shopkeepers.
  heard.clear();
  startAudio();
  hero = c.hero;
  store.set('silk:name', c.name);
  store.set('silk:hero', hero);
  title.note(mode.online ? 'Threading the line…' : '');
  visit = mode.online && mode.code ? new Visit(loadStory()) : null;
  // Whoever pressed Play with a pad plays with the pad.
  const pad = pads().find((p) => p.down.some(Boolean));
  const device: Device = seats[0] ? seats[0].device : pad ? (`pad${pad.index}` as Device) : lastPointer === 'touch' ? 'touch' : 'keys';
  document.body.classList.toggle('touch', device === 'touch');
  if (device === 'touch') fillScreen();
  const me: Session = session = new Session(mode, seats.length ? seats.map((s, i) => ({ profile: loadHero(i, s.hero, i ? HEROES[s.hero].name : c.name), device: s.device })) : [{ profile: loadHero(0, hero, c.name), device }], { ...loadStory(), difficulty: c.tier }, {
    onReady: (room) => {
      closeScreen(menu);
      for (const d of session?.usedDevices ?? []) if (d !== 'touch') sticky.add(d);
      hud.show(true);
      if (device === 'touch' && innerHeight > innerWidth) hud.say('Turn your phone on its side for a wider view', 5000);
      if (!room) return;
      shareRoom(room);
      hud.say(`Room ${room}: share the code or this page's link`, 7000);
    },
    onClosed: (why) => me === session && leave(why),
    onNotice: (msg) => hud.say(msg),
    onCode: (room) => {
      if (me !== session) return;
      shareRoom(room);
      hud.say(`New room code: ${room}`, 7000);
    },
    onProgress: () => me === session && persist(),
  });
}

/** A phone's own bars take a third of a small screen. Not every browser allows this, and the game does not need it. */
function fillScreen(): void {
  const turn = screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> };
  void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => turn.lock?.('landscape')).catch(() => {});
}

function leave(why = ''): void {
  persist();
  panels.close();
  paused?.();
  talk?.stop();
  session?.close();
  session = null;
  lastView = null;
  skip.hidden = true;
  skipClick = undefined;
  owner = null;
  speech.cut('');
  holdVoice(false);
  shown.clear();
  sticky.clear();
  foley = new Foley();
  renderer.reset();
  book.follow();
  setFront(false);
  locks.clear();
  mini.root.hidden = true;
  pad.update(null, 0);
  hud.show(false);
  if (!SOLO) history.replaceState(null, '', location.pathname);
  showTitle(why);
}

/** Seconds since they were last added up. */
let played = 0;
function persist(): void {
  if (!session?.locals.length) return;
  for (const l of session.locals) {
    const p = lastView?.players.find((q) => q.id === l.pid);
    // Only whoever sat down here. Somebody else's hero is not the host's to rewrite.
    if (p && p.hero === l.hero) saveHero(l.seat, p, l.bag);
  }
  atlas.save();
  addTime(played);
  played = 0;
  saveStory(visit ? visit.hear(session.campaign) : session.campaign);
}

// ---- in-game menus

function pause(): void {
  if (!session || paused || anyScreen()) return;
  const s = session;
  const extra = s.locals.slice(1).map((l) => button(`${lastView?.players.find((p) => p.id === l.pid)?.name ?? 'Player'} leaves`, '', () => {
    persist();
    s.dropLocal(l.pid);
    paused?.();
  }));
  owner = null;
  paused = sheet(document.body, s.online ? 'Menu' : 'Paused', [
    ...(lastView && !lastView.scene ? [progress(zoneOf(lastView), lastView, settings.guide ? book.current : undefined)] : []),
    ...(s.online ? [el('p', 'hint', `Room ${s.room}${VIA[s.via]}. The game goes on without you, so stand somewhere safe.`)] : []),
    ...(lastView && !lastView.scene && !zoneOf(lastView).stage && lastView.fight !== 'active' && s.locals.length ? [
      button('Map', '', () => { paused?.(); openMap(s.locals[0]!); }),
    ] : []),
    button('Scrapbook', '', () => openBook(document.body, s.campaign.flags)),
    button('Settings', '', () => openSettings(document.body)), button('Controls', '', () => openControls(document.body)),
    ...extra, button('Save and leave', '', () => leave()),
  ], 'Back to it', () => void (paused = null));
}

/** A keeper has fallen: let everyone here choose a trimming, one after another. */
function offerTrims(view: View): void {
  if (!session || view.fight === 'active' || view.scene || view.wipe || anyScreen()) return;
  for (const l of session.locals) {
    const p = view.players.find((o) => o.id === l.pid);
    const key = p?.offer.join() ?? '';
    if (!key) shown.delete(l.pid!);
    if (!p || !key || p.hp <= 0 || shown.get(l.pid!) === key) continue;
    // Let the applause finish first.
    if ((applause ||= performance.now() + 1600) > performance.now()) return;
    applause = 0;
    shown.set(l.pid!, key);
    return openPanel(l, 'trim');
  }
}
let applause = 0;
/** The last offer each player here was shown, so putting it off does not bring it straight back. */
const shown = new Map<number, string>();

function openPanel(l: Local, kind: PanelKind): void {
  if (!session || anyScreen()) return;
  owner = l.device;
  panels.open(session, l, kind);
}

let talk: { stop: () => void; visit?: Conversation; portrait?: HTMLCanvasElement } | null = null;
const heard = new Set<string>();
/** Say a friend's piece one line at a time, then open their stall if they have one. */
function converse(l: Local, npc: string, view: View): void {
  if (!session || anyScreen()) return;
  if (book.following === `npc:${npc}`) book.follow();
  const stall = npc === 'iron' ? 'smith' as const : npc === 'penny' ? 'shop' as const : null;
  const lines = talkFor(npc, view.flags, view.loop);
  if (!lines.length || (stall && heard.has(lines[0]!))) return stall ? openPanel(l, stall) : undefined;
  owner = l.device;
  let i = 0;
  const words = el('p');
  const advance = button('Go on', 'main', () => next());
  const heading = el('h2');
  const portrait = likeness(npc);
  const root = el('div', 'veil low', '', el('div', 'card talk dialogue', '',
    el('div', 'cameo', '', portrait), el('div', 'reply', '', heading, words), advance));
  words.setAttribute('aria-live', 'polite');
  document.body.append(root);
  // Fit the pair above the tallest reply so far. The text can wrap again
  // on rotation, after a font loads or when the controls change size.
  const visit: Conversation = { speaker: npc, listener: l.pid, height: 0 };
  const card = root.firstElementChild!;
  let lastWidth = 0, lastHeight = 0;
  const room = new ResizeObserver(() => {
    const h = card.getBoundingClientRect().top;
    visit.height = lastHeight === innerHeight && lastWidth === innerWidth ? Math.min(visit.height, h) : h;
    lastWidth = innerWidth;
    lastHeight = innerHeight;
  });
  room.observe(card);
  room.observe(root);
  const stop = () => {
    if (!talk) return;
    room.disconnect();
    talk = null;
    speech.cut('');
    closeScreen(root);
    root.remove();
  };
  const next = () => {
    const id = lines[i++];
    if (id) {
      heard.add(id);
      const line = LINES[id]!;
      heading.textContent = line.as ?? NAMES[line.who] ?? NAMES[npc] ?? '';
      words.textContent = line.text;
      advance.textContent = i < lines.length ? 'Go on' : stall === 'smith' ? 'Sharpen weapons' : stall === 'shop' ? 'Visit stall' : 'Leave';
      return speech.cut(id);
    }
    stop();
    if (stall) openPanel(l, stall);
  };
  talk = { stop, visit, portrait };
  next();
  openScreen(root, stop);
}

/** A closer look at something odd. */
function examine(l: Local, id: string): void {
  const curio = CURIOS[id];
  const at = Object.values(ZONES).flatMap((z) => z.curios ?? []).find((c) => c.id === id);
  // Some things are said out loud instead.
  if (!session || !curio || at?.line || anyScreen()) return;
  const look = at?.look ?? id;
  const art = el('canvas');
  art.width = art.height = 300;
  const c = art.getContext('2d')!;
  c.translate(142, 226);
  c.scale(1.2, 1.2);
  drawProp(c, look, LIVELY[look] ? 1 : 0);
  owner = l.device;
  const root = el('div', 'veil low', '', el('div', 'card talk curio', '', art, el('div', '', '', el('h2', '', curio.name), el('p', '', curio.text)), button('Leave it be', 'main', () => stop())));
  document.body.append(root);
  const stop = () => {
    if (!talk) return;
    talk = null;
    closeScreen(root);
    root.remove();
  };
  talk = { stop };
  openScreen(root, stop);
}

/** Someone new pressed a button: ask who they would like to be. */
function invite(device: Device): void {
  if (!session || anyScreen()) return;
  const s = session;
  const seat = [1, 2, 3].find((n) => !s.locals.some((l) => l.seat === n)) ?? 1;
  const slot = [0, 1, 2, 3].find((n) => !lastView?.players.some((p) => p.slot === n)) ?? 0;
  owner = device;
  const shut = sheet(document.body, `Player ${seat + 1}, who are you?`, [heroPicks(() => slot, null, (id) => {
    s.addLocal(loadHero(seat, id, HEROES[id].name), device, seat);
    shut();
    sticky.add(device);
  })], 'Never mind');
}

/** Ten presses on the title screen that some hands still remember. */
const KNOCK: Nav[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'back', 'ok'];
const KNOCK_KEYS: Record<string, Nav> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyB: 'back', KeyA: 'ok' };
let knocks = 0;
/** Returns whether this press belongs to the knock alone, and should do nothing else. */
function knock(nav: Nav | undefined): boolean {
  if (session) return false;
  if (nav !== KNOCK[knocks]) {
    // A third "up" is still two ups.
    if (!(nav === 'up' && knocks === 2)) knocks = Number(nav === 'up');
    return false;
  }
  if (++knocks === KNOCK.length) {
    knocks = 0;
    const again = store.get('silk:knock');
    if (!again) slip(0, hero, 30);
    store.set('silk:knock', '1');
    title.note(again ? 'Nobody in. They left you thirty buttons last time.' : `Thirty extra buttons for ${HEROES[hero].name}. Somebody remembered the knock.`);
    return true;
  }
  return knocks === KNOCK.length - 1;
}
addEventListener('keydown', (e) => {
  if (!e.repeat && knock(KNOCK_KEYS[e.code])) e.preventDefault();
}, true);

addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
  // The key that began the conversation carries it on.
  if (talk && owner && !e.repeat && !isPad(owner) && owner !== 'touch' && codesFor(owner, 'interact').includes(e.code)) document.querySelector<HTMLElement>('.talk .btn')?.click();
}, true);
function rummage(l: Local): void {
  if (lastView?.fight === 'active') hud.say('No time to rummage');
  else if (!lastView?.scene) openPanel(l, 'kit');
}

/** The map of wherever we are, and of anywhere else you have been. */
let reading: Device | null = null;
function openMap(l: Local): void {
  if (!session || !lastView || anyScreen() || lastView.scene) return;
  const view = lastView;
  if (view.fight === 'active') return hud.say('No time to read a map');
  if (zoneOf(view).stage) return hud.say('There is only one way to go up here');
  owner = reading = l.device;
  const mine = session.locals.map((o) => o.pid);
  const lit = new Set(LAMPS.filter((o) => view.flags.includes(`lamp:${o.id}`)).map((o) => o.zone));
  const places = [view.zone, ...Object.values(ZONES).filter((z) => z.id !== view.zone && !z.stage && lit.has(z.id) && stands(z, view.flags) && (atlas.walked.been(z.id) || z.id === 'quilt')).map((z) => z.id)];
  const chart = el('div', 'chart');
  const spread = el('div', 'map-spread', '', chart);
  const name = el('p', 'tag');
  name.setAttribute('role', 'status');
  const difficulty = session.campaign.difficulty;
  const show = (id: string) => {
    const here = id === view.zone;
    const z = here ? zoneOf(view) : ZONES[id]!;
    const guide = here && settings.guide ? book.current : undefined;
    chart.replaceChildren(drawPlaceMap(atlas, id, here ? view.open : openMask(z, view.flags), here ? view : null, view.flags, mine, guide));
    const me = here && view.players.find((p) => p.id === l.pid);
    const routes = me && settings.guide && routeList(z, view, me, mine, difficulty, book, (choice) => {
      book.follow(z, choice);
      book.read(z, view, mine);
      show(id);
      if (choice && !book.following) name.textContent = 'No path there from here yet.';
      spread.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    });
    spread.replaceChildren(chart, ...(routes ? [routes] : []));
    name.textContent = me ? [whereIs(z, me), guide?.action].filter(Boolean).join('   •   ') : z.name;
    [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.id === id)));
  };
  const tabs = el('div', 'tabs places', '', ...(places.length > 1 ? places.map((id) => {
    const b = button(id === view.zone ? 'Here' : ZONES[id]!.name.replace(/^The /, ''), 'tab', () => show(id));
    b.dataset.id = id;
    return b;
  }) : []));
  show(view.zone);
  sheet(document.body, 'Map', [tabs, spread, name], 'Fold it up', () => void (reading = null));
}

addEventListener('gamepadconnected', (e) => {
  const p = padAt(e.gamepad.index);
  if (!p) return;
  if (session) hud.say(p.known ? `${deviceName(`pad${p.index}`)} connected` : 'New controller. Set it up under Controls.');
  else if (!p.known && !lobby) title.note('That controller is a new one on me. Set it up under Controls.');
});
addEventListener('gamepaddisconnected', (e) => {
  const device: Device = `pad${e.gamepad.index}`;
  lobby?.lost(device);
  if (!session?.usedDevices.includes(device)) return;
  // Batteries are no way to lose a fight.
  hud.say('A controller has gone. Plug it back in to carry on.', 7000);
  if (!session.online) pause();
});

addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  persist();
  // Someone answered their phone.
  if (session && !session.online) pause();
});
// Whoever is at the keys may put a thumb on the glass instead, or the other way about.
let lastPointer = matchMedia('(pointer: coarse)').matches ? 'touch' : '';
const byHand = () => document.body.classList.toggle('touch', lastPointer === 'touch');
byHand();
addEventListener('pointerdown', (e) => {
  lastPointer = e.pointerType;
  if (lastPointer === 'touch') session?.swapDevice('keys', 'touch');
  byHand();
  startAudio();
}, true);
addEventListener('keydown', () => {
  lastPointer = '';
  session?.swapDevice('touch', 'keys');
  byHand();
}, true);
// Phones only count a finished tap, and may stop the sound again whenever a call comes in.
addEventListener('click', startAudio);
addEventListener('keydown', startAudio, { once: true });

// ---- main loop

let last = performance.now();
let debt = 0;
let sinceSave = 0;
let narrating = false;

function handlePads(now: number): void {
  for (const { nav, device } of padNav(now)) {
    if (lobby) {
      lobby.nav(device, nav);
      continue;
    }
    if (knock(nav)) continue;
    if (anyScreen() && (!owner || owner === device || nav === 'pause')) navigate(nav);
  }
}

/** The presses that are this browser's business: menus, the map, and who you are looking at. */
function handleTaps(s: Session): void {
  const busy = anyScreen();
  const heard: [Local, Set<Tap>][] = s.locals.map((l) => [l, taps(l.device, lockOf(l.device).id !== null)]);
  if (busy || !lastView) return;
  for (const [l, got] of heard) {
    if (!got.size) continue;
    if (got.has('pause')) return pause();
    if (got.has('kit')) return rummage(l);
    if (got.has('map')) return openMap(l);
    if (got.has('mute')) hud.say(toggleMute() ? 'Sound off' : 'Sound on');
    const me = l.now;
    if (!me || lastView.scene) continue;
    const eye = lockOf(l.device);
    const before = eye.id;
    const foes = lastView.enemies;
    if (got.has('lock')) l.device === 'touch' ? eye.cycle(me, foes) : eye.toggle(me, foes);
    if (got.has('next')) eye.swap(me, foes, 1);
    if (got.has('prev')) eye.swap(me, foes, -1);
    if (eye.id !== before) fx(eye.id === null ? 'back' : 'move');
  }
}
/** On one screen, nobody can walk off the edge of it. Takes away only the part of a step that would. */
function leash(l: Local, s: Session, i: Raw): Raw {
  if (s.locals.length < 2 || !l.now || !(i.mx || i.my) || !renderer.stretched) return i;
  const at = renderer.toScreen(l.now.x, l.now.y);
  let [sx, sy] = [px(i.mx, i.my), py(i.mx, i.my)];
  const [mx, my] = [innerWidth * 0.07, innerHeight * 0.12];
  if ((at.x < mx && sx < 0) || (at.x > innerWidth - mx && sx > 0)) sx = 0;
  if ((at.y < my && sy < 0) || (at.y > innerHeight - my && sy > 0)) sy = 0;
  const [fx, fy] = toFloor(sx, sy);
  return { ...i, mx: fx, my: fy };
}

/** What else is worth a swing: parts of puzzles, wicks and loose walls. */
function oddments(v: View): { x: number; y: number }[] {
  const z = zoneOf(v);
  return [...(z.snags ?? []).flatMap((s, i) => s.kind === 'cut' && !v.flags.includes(snagFlag(s)) && v.snags[i] ? remaining(s, v.snags[i]!) : []),
    ...(z.puzzles ?? []).filter((q) => !v.flags.includes(puzzleFlag(q)) && !['step', 'path', 'lure'].includes(q.kind)).flatMap((q) => q.parts),
    ...z.switches.filter((o) => o.kind !== 'lever' && !v.flags.includes(o.sets))];
}

function tick(s: Session): void {
  if (!anyScreen() && s.locals.length && s.locals.length === s.usedDevices.length && s.locals.length < 4 && !lastView?.scene) {
    const d = joiners(s.usedDevices)[0];
    if (d) invite(d);
  }
  s.step((l) => {
    if (panels.owner === l.pid || (talk && owner === l.device) || (paused && !s.online)) return NEUTRAL;
    if (reading === l.device) return NEUTRAL;
    const i = read(l.device, l.now ? renderer.toScreen(l.now.x, l.now.y) : { x: 0, y: 0 });
    if (lastView?.scene && skipClick === l.pid) i.buttons |= Btn.Dodge;
    if (l.now && lastView) {
      const foe = lockOf(l.device).target(l.now, lastView.enemies);
      if (foe) Object.assign(i, towards(l.now, foe));
      // Keyboard-only players have no aim stick. A mouse direction or a lock always wins.
      else if (i.buttons && !isPad(l.device) && !i.ax && !i.ay && (l.device === 'touch' || !zoneOf(lastView).stage)) {
        Object.assign(i, autoAim(l.now, lastView.enemies, i, oddments(lastView)));
      }
    }
    if (!sticky.has(l.device)) return leash(l, s, i);
    if (!i.buttons) sticky.delete(l.device);
    return { ...i, buttons: 0 };
  });
  skipClick = undefined;
  endInputTick();
}

const score = new Score();
let foley = new Foley();
/** Set the sound desk for this moment. */
function mix(view: View, mine: number[], dt: number): void {
  const desk = score.read(view, dt);
  setTrack(desk.track, desk.speed, desk.position);
  setHeat(desk.heat);
  setAir(desk.air);
  muffle(anyScreen() && !talk);
  foley.watch(view, mine, dt);
}

/** What a blow feels like, in the hands of whoever gave or took it. */
function shake(e: GameEvent, s: Session): void {
  if (!settings.rumble) return;
  const all = (low: number, high: number, ms: number) => s.locals.forEach((l) => isPad(l.device) && rumble(Number(l.device.slice(3)), low, high, ms));
  if (e.e === 'slam' || e.e === 'victory') return all(0.7, 0.3, 260);
  if (e.e === 'roar') return all(0.5, 0.5, 420);
  if (!('who' in e)) return;
  const l = s.locals.find((o) => o.pid === e.who);
  if (!l || !isPad(l.device)) return;
  const index = Number(l.device.slice(3));
  if (e.e === 'ouch') rumble(index, Math.min(1, 0.35 + e.n / 60), 0.3, 200);
  else if (e.e === 'parry' || e.e === 'slip') rumble(index, 0.1, 0.8, 120);
  else if (e.e === 'art') rumble(index, 0.3, 0.3, 90);
  else if (e.e === 'down') rumble(index, 1, 0.6, 500);
}

function hear(view: View, s: Session): void {
  for (const e of view.events) {
    renderer.react(e, view);
    hud.react(e, s, view);
    playEvent(e, view);
    shake(e, s);
    if (e.e === 'fight') {
      speech.cut(e.boss === 'baron' && reel.id === 'audience' ? 'go1' : `go${1 + (view.tick % 3)}`);
    } else if (e.e === 'victory') speech.cut('win1');
    else if (e.e === 'line') {
      // A change of phase is news; it does not wait for the last speech to finish.
      if (e.id.includes('_phase')) speech.cut(e.id);
      else speech.say(e.id);
    }
    else if (e.e === 'wipe') speech.cut('lose1');
    const l = 'who' in e ? s.locals.find((o) => o.pid === e.who) : undefined;
    if (l && e.e === 'talk') converse(l, e.npc, view);
    if (l && e.e === 'curio') examine(l, e.id);
    if (l && e.e === 'rest') openPanel(l, 'lamp');
  }
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const elapsed = (now - last) / 1000;
  const dt = Math.min(0.1, elapsed);
  const lost = (elapsed - dt) / DT;
  last = now;
  handlePads(now);
  const s = session;
  if (s) handleTaps(s);
  if (screening) return runFilm(screening, dt + sceneRecovery(screening, lost) * DT);
  if (!s) {
    setTrack('title');
    setHeat(0);
    setAir('title');
    muffle(false);
    // The painted title fills the screen. Leave the GPU idle until there is a game to draw.
    return;
  }
  // Alone in this tab, paused means paused. Online, the others are still playing.
  const frozen = !!paused && !s.online;
  holdVoice(frozen);
  if (!frozen) {
    if (lost >= 1 && lastView?.scene) s.catchUp(lost);
    debt += dt;
    while (debt >= DT) {
      debt -= DT;
      tick(s);
    }
  }
  // Sampling the world also advances its interpolation clock. Hold the
  // exact frame on a solo pause without firing its sounds or events again.
  const view = frozen && lastView ? { ...lastView, events: [] } : s.view(debt / DT);
  if (!view) return;
  // Where the front row sits has to be settled before anything is drawn, steered or aimed.
  setFront(!view.scene && !!zoneOf(view).stage);
  if (lastView && lastView.zone !== view.zone) locks.forEach((o) => o.drop());
  lastView = view;
  if (!frozen) played += dt;
  // Before anything new is said, or it would be cut off with the scene.
  const previousLine = speech.current;
  if (!view.scene && narrating) speech.cut('');
  narrating = !!view.scene;
  hear(view, s);
  if (session !== s) return;
  if (!view.scene && reel.id) reel = { id: '', t: -1, index: -1 };
  const film = view.scene && soundFilm(view.scene);
  if (!film && !frozen && speech.current === previousLine) speech.update(elapsed);
  mix(view, s.locals.map((l) => l.pid), frozen ? 0 : dt);
  offerTrims(view);
  panels.update(view);
  const mine = s.locals.map((l) => l.pid);
  const eyes = new Map(s.locals.flatMap((l) => (lockOf(l.device).id === null ? [] : [[l.pid, lockOf(l.device).id!] as const])));
  atlas.walk(view, mine, zoneOf(view));
  const guide = settings.guide ? book.read(zoneOf(view), view, mine) : undefined;
  const visit = talk?.visit;
  const chatting = !!visit && mine.length === 1 && view.fight !== 'active';
  const speaking = film ? undefined : delivery(speech.current, speech.progress);
  if (talk?.portrait && visit) posePortrait(talk.portrait, visit.speaker, speaking);
  renderer.draw(view, mine, s.online, frozen ? 0 : dt, eyes, chatting ? undefined : guide, visit, speaking);
  // A phone has no corner to spare in a boss fight.
  mini.update(view, mine, zoneOf(view), settings.minimap && !chatting && !(view.fight === 'active' && s.usedDevices.includes('touch')), [...eyes.values()], now, guide);
  hud.subtitle(talk ? '' : speech.current, !!film, film?.progress ?? speech.progress);
  hud.update(view, s, anyScreen(), guide, chatting);
  const thumb = s.locals.find((l) => l.device === 'touch');
  const near = thumb?.now && view.enemies.some((e) => e.hp > 0 && e.state !== 'sleep' && Math.hypot(e.x - thumb.now!.x, e.y - thumb.now!.y) < 900);
  pad.update(thumb && !anyScreen() ? view : null, thumb?.pid ?? 0, !!thumb && lockOf('touch').id !== null, !!near);
  showSkip(s, view);
  if ((sinceSave += dt) > 5) {
    sinceSave = 0;
    persist();
  }
}
/** How far the sounds of the running scene have been played. */
let reel = { id: '', t: -1, index: -1 };
function soundFilm({ id, t }: { id: string; t: number }) {
  const frame = sceneAt(id, t);
  const { line, card, index } = frame;
  if (line !== speech.current) {
    // Someone joining a room mid-line should hear the words being acted.
    const offset = line ? frame.progress * lineTicks(line) * DT : 0;
    speech.cut(line, offset > .16 ? offset : 0);
  }
  if (id !== reel.id || t < reel.t) reel = { id, t: -1, index: -1 };
  if (reel.index !== index) {
    const next = SCENES[id]!.cards[index + 1];
    prepareVoices([...card.lines, ...(next?.lines ?? [])]);
    if (id === 'intro' && (!index || !next)) prepareVoices(WAKE_LINES);
    reel.index = index;
  }
  // After a stall, avoid playing a second's worth of missed sounds at once.
  if (t - reel.t < 60) cuesBetween(id, reel.t, t).forEach(cue);
  reel.t = t;
  return frame;
}

let screening: Screening | null = null;
let cast: View | null = null;
function screenFilm(film: Screening | null): void {
  screening = film;
  cast = null;
  if (film) {
    startAudio();
    setFront(false);
    // A replay borrows the selected hero and gear, never the live campaign.
    const room = createWorld(1);
    addPlayer(room, loadHero(0, hero, ''));
    cast = { ...room, now: 0, scene: null };
    // Load sets unique to a replay before advancing a line of dialogue.
    // A cold opening of Auntie's room can otherwise cost several syllables.
    prepareVoices(SCENES[film.id]!.cards[0]!.lines);
    renderer.draw({ ...cast, scene: { id: film.id, t: 0, votes: [] } }, [cast.players[0]!.id], false, 0);
  }
  speech.cut('');
  holdVoice(false);
  reel = { id: '', t: -1, index: -1 };
  hud.show(!!film);
  if (!film) renderer.hide();
}

function runFilm(film: Screening, dt: number): void {
  if (!film.paused && reel.index >= 0) film.t += dt * 60;
  if (film.t >= film.length) return film.close();
  holdVoice(film.paused);
  muffle(film.paused);
  const { progress } = soundFilm(film);
  const { track, air, position } = filmScore(film, film.zone);
  setTrack(track, 1, position);
  setHeat(0);
  setAir(air);
  if (cast) {
    const scene = { id: film.id, t: film.t, votes: [] };
    renderer.draw({ ...cast, now: film.t, scene }, [cast.players[0]!.id], false, film.paused ? 0 : dt);
  }
  hud.subtitle(speech.current, true, progress);
}

const skip = el('button', 'skip');
skip.hidden = true;
document.querySelector('#hud')!.append(skip);
let skipClick: number | undefined;
function showSkip(s: Session, view: View): void {
  const scene = view.scene;
  skip.hidden = !scene || !canSkip(scene.t) || anyScreen();
  if (!scene || skip.hidden) return;
  // A click is a single vote. On a shared screen it belongs to the person
  // with the mouse or touchscreen. Show who is still being asked after that.
  const waiting = s.locals.filter(l => !scene.votes.includes(l.pid));
  const pointer = s.locals.length === 1 ? waiting[0] : waiting.find(l => l.device === 'touch' || l.device === 'keys');
  const next = pointer ?? waiting[0];
  const count = view.players.length > 1 ? `  (${scene.votes.length}/${view.players.length})` : '';
  const seat = next && s.locals.length > 1 ? `P${(next.now?.slot ?? next.seat) + 1} · ` : '';
  const hint = !next ? 'Waiting for friends' : next.device === 'touch' ? 'Skip' : `${keyFor(next.device, 'dodge')} Skip`;
  write(skip, seat + hint + count);
  skip.disabled = !pointer;
  skip.onclick = pointer ? () => { skipClick = pointer.pid; } : null;
}
const unfold = () => {
  const l = session?.locals.find((o) => o.device === 'touch');
  if (l) openMap(l);
};
const pad = new TouchPad(document.body, {
  pause,
  kit: () => {
    const l = session?.locals.find((o) => o.device === 'touch');
    if (l && !anyScreen()) rummage(l);
  },
  map: unfold,
});
document.querySelector('#hud')!.append(mini.root);
mini.root.hidden = true;
mini.root.onclick = unfold;

// Prepare a still at the last lamp without opening a session or advancing the story.
function prepareRoom(): void {
  const room = createWorld(1, loadStory());
  const p = addPlayer(room, loadHero(0, hero, ''))!;
  setFront(!!zoneOf(room).stage);
  renderer.prepare({ ...room, now: 0, scene: null }, p.id);
  setFront(false);
}

startInput(stage);
// Packs first: a save may mention things that only they know about.
const meter = menu.querySelector('progress')!;
const logo = menu.querySelector('img')!;
await Promise.all([loadPacks(), loadPaint((p) => { meter.value = p * 0.9; }), renderer.init(stage), logo.decode().catch(() => {})]);
prepareRoom();
await renderer.prepareSets(p => { meter.value = .9 + p * .095; });
meter.value = 1;
showTitle();
requestAnimationFrame(frame);

// Handle for scripts/shots.ts and the console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { silk: { eyes: () => [...locks.values()].flatMap((l) => l.id ?? []), view: () => lastView, session: () => session, renderer, audio: audioState } });
