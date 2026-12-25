import '@fontsource/limelight';
import '@fontsource/ranchers';
import './style.css';
import { HEROES, HERO_IDS, PLAYER } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses.ts';
import { CURIOS, LINES, NAMES, SCENES, sceneAt, talkFor } from '../sim/story.ts';
import { Btn, DT, type BossKind, type HeroId } from '../sim/types.ts';
import { SQUASH } from './art/ground.ts';
import { LIVELY } from './art/found.ts';
import { drawProp } from './art/props.ts';
import { audioState, playEvent, setTrack, startAudio, toggleMute } from './audio.ts';
import { openBook } from './book.ts';
import { Hud } from './hud.ts';
import { NEUTRAL, endInputTick, joiners, padNav, pads, read, setMenus, startInput, type Device, type Nav } from './input.ts';
import { HANDHELD, SOLO, buildTitle, heroPicks, openControls, openSettings, sheet, type TitleChoice } from './menus.ts';
import { loadPacks } from './packs.ts';
import { Panels } from './panels.ts';
import { Renderer } from './renderer.ts';
import { loadHero, loadStory, mergeStory, resetStory, saveHero, saveStory, slip } from './saves.ts';
import { Session, type Local, type View } from './session.ts';
import { onSettings, settings } from './settings.ts';
import { Speech } from './speech.ts';
import { puzzleFlag } from '../sim/puzzles.ts';
import { spotNear, zoneOf } from '../sim/world.ts';
import { mountTouch, tapTouch, updateTouch } from './touch.ts';
import { ZONES } from '../sim/zone.ts';
import { anyScreen, button, closeScreen, el, navigate, onScreens, openScreen } from './ui.ts';
import { store } from './store.ts';

const stage = document.querySelector<HTMLElement>('#stage')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const hud = new Hud(document.querySelector<HTMLElement>('#hud')!);
const renderer = new Renderer();
const panels = new Panels(document.body);
const speech = new Speech();
let session: Session | null = null;
let lastView: View | null = null;
let guest = false;
/** Whether the last thing to touch the page was a finger. */
let thumbs = HANDHELD;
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
  const code = new URLSearchParams(location.search).get('room')?.slice(0, 4).toUpperCase() ?? '';
  title = buildTitle(menu, loadStory(), { hero, name: store.get('silk:name') ?? '', code }, {
    play: (c) => start({ online: false }, c),
    host: (c) => start({ online: true, code: '' }, c),
    join: (c, room) => start({ online: true, code: room }, c),
    restart: (c) => {
      resetStory(c.tier);
      showTitle('Back to the first page.');
    },
  });
  title.note(why);
  if (menu.hidden || !anyScreen()) openScreen(menu, null, menu.querySelector<HTMLElement>('.btn.main')!);
}

function start(mode: { online: false } | { online: true; code: string }, c: TitleChoice): void {
  if (session) return;
  startAudio();
  hero = c.hero;
  store.set('silk:name', c.name);
  store.set('silk:hero', hero);
  title.note(mode.online ? 'Threading the line…' : '');
  guest = mode.online && mode.code !== '';
  // Whoever pressed Play with a pad plays with the pad.
  const pad = pads().find((p) => p.buttons.some((b) => b.pressed));
  const device: Device = pad ? (`pad${pad.index}` as Device) : thumbs ? 'touch' : 'keys';
  const me: Session = session = new Session(mode, [{ profile: loadHero(0, hero, c.name), device }], { ...loadStory(), difficulty: c.tier }, {
    onReady: (room) => {
      closeScreen(menu);
      if (device !== 'touch') sticky.add(device);
      hud.show(true);
      if (!room) return;
      history.replaceState(null, '', `?room=${room}`);
      hud.say(`Room ${room}: share the code or this page's link`, 7000);
    },
    onClosed: (why) => me === session && leave(why),
    onNotice: (msg) => hud.say(msg),
    onProgress: () => me === session && persist(),
  });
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
  renderer.reset();
  hud.show(false);
  history.replaceState(null, '', location.pathname);
  showTitle(why);
}

function persist(): void {
  if (!session) return;
  for (const l of session.locals) {
    const p = lastView?.players.find((q) => q.id === l.pid);
    if (p) saveHero(l.seat, p, l.bag);
  }
  saveStory(guest ? mergeStory(loadStory(), session.campaign) : session.campaign);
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
    ...(s.online ? [el('p', 'hint', `Room ${s.room}. The game goes on without you, so stand somewhere safe.`)] : []),
    button('Scrapbook', '', () => openBook(document.body, s.campaign.flags)),
    button('Settings', '', () => openSettings(document.body)), button('Controls', '', () => openControls(document.body)),
    ...extra, button('Save and leave', '', () => leave()),
  ], 'Back to it', () => void (paused = null));
}

function openPanel(l: Local, kind: 'lamp' | 'kit' | 'shop' | 'smith'): void {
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
  if (!session || !curio || anyScreen()) return;
  const look = Object.values(ZONES).flatMap((z) => z.curios ?? []).find((c) => c.id === id)?.look ?? id;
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
  if (e.code === 'KeyM') {
    const off = toggleMute();
    if (session) hud.say(off ? 'Sound off' : 'Sound on');
  }
  if (e.code === 'KeyE' && talk && !e.repeat) document.querySelector<HTMLElement>('.talk .btn')?.click();
  if (!session || anyScreen() || e.repeat) return;
  if (e.code === 'Escape') {
    // The menu code also listens for Escape, and would shut this again.
    e.stopImmediatePropagation();
    pause();
  }
  const kit = e.code === 'Tab' ? 'keys' : e.code === 'Numpad9' ? 'keys2' : null;
  const l = kit && session.locals.find((o) => o.device === kit);
  if (l) {
    e.preventDefault();
    e.stopImmediatePropagation();
    rummage(l);
  }
}, true);
function rummage(l: Local): void {
  if (lastView?.fight === 'active') hud.say('No time to rummage');
  else if (!lastView?.scene) openPanel(l, 'kit');
}

addEventListener('pointerdown', (e) => {
  thumbs = e.pointerType === 'touch';
  if (thumbs) session?.swapDevice('keys', 'touch');
}, true);
addEventListener('keydown', () => {
  thumbs = false;
  session?.swapDevice('touch', 'keys');
}, true);
mountTouch(document.body, {
  kit: () => {
    const l = session?.locals.find((o) => o.device === 'touch');
    if (l && !anyScreen()) rummage(l);
  },
  pause,
});

/**
 * A thumb cannot point, so swings go for whoever is nearest, then for a part of a puzzle or a loose
 * wall in reach. With nothing about, they go the way you are walking.
 */
function aimFor(l: Local): { ax: number; ay: number } {
  const [v, p] = [lastView, l.now];
  if (!v || !p) return { ax: 0, ay: 0 };
  const z = zoneOf(v);
  const near = (all: { x: number; y: number }[], reach: number) => {
    let best: { x: number; y: number } | null = null;
    for (const o of all) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d >= reach) continue;
      reach = d;
      best = o;
    }
    return best;
  };
  const at = near(v.enemies.filter((e) => e.hp > 0 && e.z >= 0), v.fight === 'active' ? 900 : 380)
    ?? near([...(z.puzzles ?? []).filter((q) => !v.flags.includes(puzzleFlag(q)) && !['step', 'path', 'lure'].includes(q.kind)).flatMap((q) => q.parts), ...z.switches.filter((s) => s.kind !== 'lever' && !v.flags.includes(s.sets))], 170);
  if (!at) return { ax: 0, ay: 0 };
  const d = Math.hypot(at.x - p.x, at.y - p.y) || 1;
  return { ax: (at.x - p.x) / d, ay: (at.y - p.y) / d };
}
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => void (document.hidden && persist()));
addEventListener('pointerdown', startAudio, { once: true });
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
    if (knock(nav)) continue;
    if (anyScreen()) {
      if (!owner || owner === device || nav === 'pause') navigate(nav);
    } else if (session?.usedDevices.includes(device)) {
      const l = session.locals.find((o) => o.device === device);
      if (nav === 'pause') pause();
      else if (nav === 'kit' && l && lastView?.fight !== 'active' && !lastView?.scene) openPanel(l, 'kit');
    }
  }
}

function tick(s: Session): void {
  if (!anyScreen() && s.locals.length && s.locals.length === s.usedDevices.length && s.locals.length < 4 && !lastView?.scene) {
    const d = joiners(s.usedDevices)[0];
    if (d) invite(d);
  }
  s.step((l) => {
    if (panels.owner === l.pid || (talk && owner === l.device) || (paused && !s.online)) return NEUTRAL;
    const i = l.device === 'touch' ? { ...read(l.device, { x: 0, y: 0 }, SQUASH), ...aimFor(l) } : read(l.device, l.now ? renderer.toScreen(l.now.x, l.now.y) : { x: 0, y: 0 }, SQUASH);
    if (!sticky.has(l.device)) return i;
    if (!i.buttons) sticky.delete(l.device);
    return { ...i, buttons: 0 };
  });
  endInputTick();
}

/** Which record suits this moment, and how fast to spin it. */
function score(view: View): void {
  if (view.scene) return setTrack(SCENES[view.scene.id]!.music);
  if (view.wipe) return setTrack('');
  const z = zoneOf(view);
  if (view.fight !== 'active') return setTrack(z.song ?? z.theme);
  const boss = view.enemies.find((e) => e.kind === view.arena);
  const def = BOSSES[view.arena as BossKind];
  setTrack(def.song ?? (def.secret ? 'secret' : def.mini ? 'mini' : view.arena), 1 + ((boss?.phase ?? 1) - 1) * 0.045);
}

function hear(view: View, s: Session): void {
  for (const e of view.events) {
    renderer.react(e, view);
    hud.react(e, s, view);
    playEvent(e);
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
  if (!s) {
    setTrack('title');
    renderer.drawTitle(dt);
    updateTouch(undefined, { show: false, near: false, pals: false, fighting: false });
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
  lastView = view;
  hear(view, s);
  if (session !== s) return;
  if (!view.scene && narrating) speech.cut('');
  narrating = !!view.scene;
  if (view.scene) {
    const { line } = sceneAt(view.scene.id, view.scene.t);
    if (line !== speech.current) speech.cut(line);
  } else if (!frozen) speech.update(dt);
  score(view);
  panels.update(view);
  renderer.draw(view, s.locals.map((l) => l.pid), s.online, frozen ? 0 : dt);
  hud.subtitle(talk ? '' : speech.current, !!view.scene);
  hud.update(view, s, anyScreen());
  const thumb = s.locals.find((l) => l.device === 'touch');
  const me = thumb && view.players.find((p) => p.id === thumb.pid);
  document.body.classList.toggle('touch', !!thumb);
  updateTouch(me, {
    show: !!thumb && !view.scene && !anyScreen(), near: !!me && (!!spotNear(view, me) || view.players.some((o) => o !== me && (o.state === 'down' || o.state === 'pinned') && Math.hypot(o.x - me.x, o.y - me.y) < PLAYER.revive.range)),
    pals: view.players.length > 1, fighting: view.fight === 'active',
  });
  skip.hidden = !view.scene || anyScreen();
  if (view.scene) skip.textContent = `${thumb ? 'Skip' : `${s.locals[0]?.device === 'keys' ? 'Space' : 'A'}: skip`}${view.players.length > 1 ? `  (${view.scene.votes.length}/${view.players.length})` : ''}`;
  if ((sinceSave += dt) > 5) {
    sinceSave = 0;
    persist();
  }
}
const skip = el('button', 'skip');
skip.type = 'button';
skip.tabIndex = -1;
skip.onclick = () => tapTouch(Btn.Dodge);
document.querySelector('#hud')!.append(skip);

startInput(stage);
// A page of its own may not be allowed to build code as it runs, which Pixi otherwise does.
if (SOLO) await import('pixi.js/unsafe-eval');
// Packs first: a save may mention things that only they know about.
await Promise.all([loadPacks(), renderer.init(stage)]);
showTitle();
requestAnimationFrame(frame);

// Handle for scripts/shots.ts and the console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { silk: { view: () => lastView, session: () => session, renderer, audio: audioState } });
