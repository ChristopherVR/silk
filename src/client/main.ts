import '@fontsource/limelight';
import '@fontsource/ranchers';
import './style.css';
import { cleanCode } from '../net/protocol.ts';
import { HEROES, HERO_IDS } from '../sim/data.ts';
import { puzzleFlag } from '../sim/puzzles.ts';
import { CURIOS, LINES, NAMES, cuesBetween, sceneAt, talkFor } from '../sim/story.ts';
import { Btn, DT, type GameEvent, type HeroId } from '../sim/types.ts';
import { zoneOf } from '../sim/world.ts';
import { LAMPS, ZONES, openMask, stands } from '../sim/zone.ts';
import { autoAim } from './aim.ts';
import { LIVELY } from './art/found.ts';
import { drawProp } from './art/props.ts';
import { audioState, cue, fx, muffle, setAir, setHeat, setTrack, startAudio, toggleMute } from './audio.ts';
import { openBook } from './book.ts';
import { Foley, playEvent } from './foley.ts';
import { Hud } from './hud.ts';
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
import { Panels, type PanelKind } from './panels.ts';
import { Renderer } from './renderer.ts';
import { Score } from './score.ts';
import { Visit, addTime, loadHero, loadStory, resetStory, saveHero, saveStory, slip } from './saves.ts';
import { Session, type Local, type Mode, type View } from './session.ts';
import { onSettings, settings } from './settings.ts';
import { Speech } from './speech.ts';
import { store } from './store.ts';
import { TouchPad, thumbs } from './touch.ts';
import { anyScreen, button, closeScreen, el, navigate, onScreens, openScreen } from './ui.ts';

const stage = document.querySelector<HTMLElement>('#stage')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const hud = new Hud(document.querySelector<HTMLElement>('#hud')!);
const renderer = new Renderer();
const panels = new Panels(document.body);
const speech = new Speech();
const atlas = new Atlas();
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
  const code = cleanCode(new URLSearchParams(location.search).get('room'));
  title = buildTitle(menu, loadStory(), { hero, name: store.get('silk:name') ?? '', code, solo: SOLO }, {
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

function start(mode: Mode, c: TitleChoice, seats: { device: Device; hero: HeroId }[] = []): void {
  if (session) return;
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
      history.replaceState(null, '', `?room=${room}`);
      hud.say(`Room ${room}: share the code or this page's link`, 7000);
    },
    onClosed: (why) => me === session && leave(why),
    onNotice: (msg) => hud.say(msg),
    onCode: (room) => {
      if (me !== session) return;
      history.replaceState(null, '', `?room=${room}`);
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
  owner = null;
  speech.cut('');
  shown.clear();
  sticky.clear();
  foley = new Foley();
  renderer.reset();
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
    ...(s.online ? [el('p', 'hint', `Room ${s.room}${VIA[s.via]}. The game goes on without you, so stand somewhere safe.`)] : []),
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

let talk: { stop: () => void } | null = null;
const heard = new Set<string>();
/** Say a friend's piece one line at a time, then open their stall if they have one. */
function converse(l: Local, npc: string, view: View): void {
  if (!session || anyScreen()) return;
  const stall = npc === 'iron' ? 'smith' as const : npc === 'penny' ? 'shop' as const : null;
  const lines = talkFor(npc, view.flags, view.loop);
  if (!lines.length || (stall && heard.has(lines[0]!))) return stall ? openPanel(l, stall) : undefined;
  owner = l.device;
  let i = 0;
  const words = el('p');
  const root = el('div', 'veil low', '', el('div', 'card talk', '', el('h2', '', NAMES[npc as 'specs']), words, button('Go on', 'main', () => next())));
  document.body.append(root);
  const stop = () => {
    if (!talk) return;
    talk = null;
    speech.cut('');
    closeScreen(root);
    root.remove();
  };
  const next = () => {
    const id = lines[i++];
    if (id) {
      heard.add(id);
      words.textContent = LINES[id]!.text;
      return speech.cut(id);
    }
    stop();
    if (stall) openPanel(l, stall);
  };
  talk = { stop };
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
  const sheetOf = el('div', 'chart');
  const name = el('p', 'tag');
  const show = (id: string) => {
    const here = id === view.zone;
    const z = here ? zoneOf(view) : ZONES[id]!;
    sheetOf.replaceChildren(drawPlaceMap(atlas, id, here ? view.open : openMask(z, view.flags), here ? view : null, view.flags, mine));
    const me = here && view.players.find((p) => p.id === l.pid);
    name.textContent = me ? `You are here: ${whereIs(z, me)}` : z.name;
    [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.id === id)));
  };
  const tabs = el('div', 'tabs', '', ...(places.length > 1 ? places.map((id) => {
    const b = button(id === view.zone ? 'Here' : ZONES[id]!.name.replace(/^The /, ''), 'tab', () => show(id));
    b.dataset.id = id;
    return b;
  }) : []));
  sheet(document.body, 'Map', [tabs, sheetOf, name], 'Fold it up', () => void (reading = null));
  show(view.zone);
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
  return [...(z.puzzles ?? []).filter((q) => !v.flags.includes(puzzleFlag(q)) && !['step', 'path', 'lure'].includes(q.kind)).flatMap((q) => q.parts),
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
    if (l.now && lastView) {
      const foe = lockOf(l.device).target(l.now, lastView.enemies);
      if (foe) Object.assign(i, towards(l.now, foe));
      else if (l.device === 'touch') Object.assign(i, autoAim(l.now, lastView.enemies, i, oddments(lastView)));
    }
    if (!sticky.has(l.device)) return leash(l, s, i);
    if (!i.buttons) sticky.delete(l.device);
    return { ...i, buttons: 0 };
  });
  endInputTick();
}

const score = new Score();
let foley = new Foley();
/** Set the sound desk for this moment. */
function mix(view: View, mine: number[], dt: number): void {
  const desk = score.read(view, dt);
  setTrack(desk.track, desk.speed);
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
      speech.cut(`go${1 + (view.tick % 3)}`);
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
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handlePads(now);
  const s = session;
  if (s) handleTaps(s);
  if (!s) {
    setTrack('title');
    setHeat(0);
    setAir('title');
    muffle(false);
    renderer.drawTitle(dt);
    return;
  }
  // Alone in this tab, paused means paused. Online, the others are still playing.
  const frozen = !!paused && !s.online;
  if (!frozen) {
    debt += dt;
    while (debt >= DT) {
      debt -= DT;
      tick(s);
    }
  }
  const view = s.view(debt / DT);
  if (!view) return renderer.drawTitle(dt);
  // Where the front row sits has to be settled before anything is drawn, steered or aimed.
  setFront(!!zoneOf(view).stage);
  if (lastView && lastView.zone !== view.zone) locks.forEach((o) => o.drop());
  lastView = view;
  if (!frozen) played += dt;
  // Before anything new is said, or it would be cut off with the scene.
  if (!view.scene && narrating) speech.cut('');
  narrating = !!view.scene;
  hear(view, s);
  if (session !== s) return;
  if (view.scene) {
    const { line } = sceneAt(view.scene.id, view.scene.t);
    if (line !== speech.current) speech.cut(line);
    if (view.scene.id !== reel.id || view.scene.t < reel.t) reel = { id: view.scene.id, t: -1 };
    // After a stall, a second's worth of missed sounds all at once would only be noise.
    if (view.scene.t - reel.t < 60) cuesBetween(reel.id, reel.t, view.scene.t).forEach(cue);
    reel.t = view.scene.t;
  } else if (!frozen) speech.update(dt);
  mix(view, s.locals.map((l) => l.pid), frozen ? 0 : dt);
  offerTrims(view);
  panels.update(view);
  const mine = s.locals.map((l) => l.pid);
  const eyes = new Map(s.locals.flatMap((l) => (lockOf(l.device).id === null ? [] : [[l.pid, lockOf(l.device).id!] as const])));
  atlas.walk(view, mine, zoneOf(view));
  renderer.draw(view, mine, s.online, frozen ? 0 : dt, eyes);
  // A phone has no corner to spare in a boss fight.
  mini.update(view, mine, zoneOf(view), settings.minimap && !(view.fight === 'active' && s.usedDevices.includes('touch')), [...eyes.values()], now);
  hud.subtitle(talk ? '' : speech.current, !!view.scene);
  hud.update(view, s, anyScreen());
  const thumb = s.locals.find((l) => l.device === 'touch');
  const near = thumb?.now && view.enemies.some((e) => e.hp > 0 && e.state !== 'sleep' && Math.hypot(e.x - thumb.now!.x, e.y - thumb.now!.y) < 900);
  pad.update(thumb && !anyScreen() ? view : null, thumb?.pid ?? 0, !!thumb && lockOf('touch').id !== null, !!near);
  skip.hidden = !view.scene || anyScreen();
  if (view.scene) write(skip, `${thumb ? 'Skip' : `${keyFor(s.locals[0]?.device ?? 'keys', 'dodge')} skip`}${view.players.length > 1 ? `  (${view.scene.votes.length}/${view.players.length})` : ''}`);
  if ((sinceSave += dt) > 5) {
    sinceSave = 0;
    persist();
  }
}
/** How far the sounds of the running scene have been played. */
let reel = { id: '', t: -1 };
const skip = el('div', 'skip');
document.querySelector('#hud')!.append(skip);
skip.onclick = () => void (thumbs.tapped |= Btn.Dodge);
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

startInput(stage);
// A page of its own may not be allowed to build code as it runs, which Pixi otherwise does.
if (SOLO) await import('pixi.js/unsafe-eval');
// Packs first: a save may mention things that only they know about.
await Promise.all([loadPacks(), renderer.init(stage)]);
showTitle();
requestAnimationFrame(frame);

// Handle for scripts/shots.ts and the console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { silk: { eyes: () => [...locks.values()].flatMap((l) => l.id ?? []), view: () => lastView, session: () => session, renderer, audio: audioState } });
