import { CODE_LENGTH, cleanCode } from '../net/protocol.ts';
import { DIFFICULTY, HEROES, HERO_IDS, TIERS } from '../sim/data.ts';
import type { Campaign, HeroId } from '../sim/types.ts';
import { bossesBeaten } from '../sim/world.ts';
import { drawHero } from './art/hero.ts';
import { PACKS } from '../sim/packs.ts';
import { openBook } from './book.ts';
import { openExtras } from './extras.ts';
import { CONTROLS } from './input.ts';
import { loadStory } from './saves.ts';
import { change, settings, type Settings } from './settings.ts';
import type { Via } from './links/link.ts';
import { button, closeScreen, el, openScreen } from './ui.ts';

/** Open a card over whatever is there. */
export function sheet(host: HTMLElement, title: string, body: Node[], done = 'Done', after?: () => void): () => void {
  const root = el('div', 'veil');
  const shut = () => {
    closeScreen(root);
    root.remove();
    after?.();
  };
  const ok = button(done, 'main', shut);
  root.append(el('div', 'card', '', el('h2', '', title), ...body, ok));
  host.append(root);
  openScreen(root, shut);
  return shut;
}

export function heroPicks(slotOf: (i: number) => number, chosen: HeroId | null, pick: (id: HeroId) => void): HTMLElement {
  const all = HERO_IDS.map((id, i) => {
    const art = el('canvas');
    art.width = art.height = 260;
    const c = art.getContext('2d')!;
    c.translate(104, 240);
    c.scale(1.32, 1.32);
    drawHero(c, id, slotOf(i), 'idle', 1, false, HEROES[id].start);
    const b = button('', 'hero', () => {
      all.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      pick(id);
    }, art, el('b', '', HEROES[id].name), el('small', '', HEROES[id].blurb));
    b.setAttribute('aria-pressed', String(id === chosen));
    return b;
  });
  return el('div', 'heroes', '', ...all);
}

export function openSettings(host: HTMLElement): void {
  const slide = (name: string, key: 'music' | 'voice' | 'effects' | 'shake') => {
    const i = el('input');
    Object.assign(i, { type: 'range', min: '0', max: '1', step: '0.1', value: String(settings[key]) });
    i.oninput = () => change({ [key]: Number(i.value) });
    return el('label', 'opt', '', el('span', '', name), i);
  };
  const flip = (name: string, says: string, key: 'subtitles' | 'calm' | 'grain' | 'hidden') => {
    const b = button('', 'opt', () => {
      change({ [key]: !settings[key] } as Partial<Settings>);
      show();
    }, el('span', '', name, el('small', '', says)), el('em'));
    const show = () => {
      b.setAttribute('aria-pressed', String(settings[key]));
      b.lastElementChild!.textContent = settings[key] ? 'On' : 'Off';
    };
    show();
    return b;
  };
  sheet(host, 'Settings', [
    slide('Music', 'music'), slide('Voices', 'voice'), slide('Effects', 'effects'), slide('Screen shake', 'shake'),
    flip('Subtitles', 'Show every spoken line', 'subtitles'),
    flip('Reduced motion', 'No flashes, slower grain, still pictures', 'calm'),
    flip('Film grain', 'Scratches, dust and flicker', 'grain'),
    ...(SOLO ? [] : [flip('Hide my address', 'Online, play by way of the server, so the others cannot see your IP address. A little slower', 'hidden')]),
  ]);
}

export function openControls(host: HTMLElement): void {
  const row = (tag: 'th' | 'td', cells: string[]) => el('tr', '', '', ...cells.map((c) => el(tag, '', c)));
  const touch = document.body.classList.contains('touch');
  const table = touch
    ? el('table', 'keys', '', ...Object.values(CONTROLS).map((c) => row('td', [c.does, c.touch])))
    : el('table', 'keys', '', row('th', ['', 'Keyboard and mouse', 'Second keyboard', 'Gamepad']),
      ...Object.values(CONTROLS).map((c) => row('td', [c.does, c.keys, c.keys2, c.pad])));
  sheet(host, 'Controls', [table, el('p', 'hint', touch ? 'Put your left thumb down anywhere on the left side to walk. Tap Thread to hold it, then tap Attack, Heavy or Special. Your blows find the nearest enemy.' : 'A second player joins with numpad Enter or a gamepad’s A button. Up to four can share a screen.')]);
}

/** The build published as a page of its own, with no server behind it. */
export const SOLO = import.meta.env.MODE === 'artifact';

export const CREDITS = [
  ['Voices', 'Computer voices made with Kokoro (Apache 2.0).'],
  ['Music', 'Written in code for this game with Strudel. Played on VSCO 2 Community Edition by Versilian Studios (CC0), Salamander Grand Piano by Alexander Holm (CC BY 3.0), tonejs-instruments by Nicholaus Brosowsky (CC BY 3.0), and the MuseScore General and FluidR3 soundfonts (MIT).'],
  ['Lettering', 'Ranchers by Impallari Type and Limelight by Sorkin Type (Open Font Licence).'],
  ['Drawn with', 'PixiJS (MIT).'],
] as const;
export function openCredits(host: HTMLElement): void {
  sheet(host, 'Credits', CREDITS.map(([a, b]) => el('p', 'credit', '', el('b', '', a), el('span', '', b))));
}

/** How the game is getting to you, for the menu. */
export const VIA: Record<Via, string> = {
  couch: '', calling: '', host: ', on this machine. If you leave, it closes', server: ', on the server', direct: ', straight from the host', relay: ', from the host by way of the server',
};

/** Playing with people elsewhere: start a room or join one. */
function openOnline(host: HTMLElement, go: { host: (server: boolean) => void; join: (code: string) => void }): void {
  const code = el('input');
  Object.assign(code, { maxLength: CODE_LENGTH, placeholder: 'Room code', autocomplete: 'off', spellcheck: false });
  code.setAttribute('aria-label', 'Room code');
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  const join = () => {
    const typed = cleanCode(code.value);
    if (typed.length < CODE_LENGTH) return void (note.textContent = `A room code is ${CODE_LENGTH} letters.`);
    shut();
    go.join(typed);
  };
  code.onkeydown = (e) => void (e.key === 'Enter' && join());
  const shut = sheet(host, 'Play online', [
    el('p', 'hint', 'Host with your own story and share the code, or the page’s link. Guests keep what they earn and what they see.'),
    button('Host online', '', () => {
      shut();
      go.host(false);
    }),
    button('Host on the server', '', () => {
      shut();
      go.host(true);
    }),
    el('p', 'hint', 'Hosting runs the game on your machine and friends connect straight to it. On the server, it goes on even if you leave.'),
    el('div', 'row', '', code, button('Join', '', join)), note,
    ...(PACKS.some((p) => p.from === 'yours') ? [el('p', 'hint', 'Mods you added yourself stay at home. Online rooms use the ones on the server.')] : []),
  ], 'Never mind');
}

export interface TitleChoice {
  hero: HeroId;
  name: string;
  tier: Campaign['difficulty'];
}
export interface TitleActions {
  play: (c: TitleChoice) => void;
  /** `server` keeps the room on the server. Otherwise it is in this tab, and friends connect to it. */
  host: (c: TitleChoice, server: boolean) => void;
  join: (c: TitleChoice, code: string) => void;
  restart: (c: TitleChoice) => void;
}

/** The title card. `solo` leaves out the online row, for a build with no server behind it. Rebuilt each time it is shown, so it always tells the truth about the save. */
export function buildTitle(menu: HTMLElement, story: Campaign, was: { hero: HeroId; name: string; code: string; solo: boolean }, go: TitleActions): { note: (t: string) => void } {
  const choice: TitleChoice = { hero: was.hero, name: was.name, tier: story.difficulty };
  const nameBox = el('input');
  Object.assign(nameBox, { maxLength: 14, placeholder: 'Your name', value: was.name });
  nameBox.setAttribute('aria-label', 'Your name');
  nameBox.oninput = () => void (choice.name = nameBox.value);
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  const begun = story.flags.includes('seen:intro');
  const says = el('p', 'hint', DIFFICULTY[choice.tier].says);
  const tiers = el('div', 'tabs', '', ...TIERS.map((id) => {
    const b = button(DIFFICULTY[id].name, 'tab', () => {
      choice.tier = id;
      says.textContent = DIFFICULTY[id].says;
      [...tiers.children].forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    });
    b.setAttribute('aria-pressed', String(id === choice.tier));
    return b;
  }));
  // Someone who followed a link wants that room first and their own story second.
  const own = button(begun ? 'Continue' : 'Begin', was.code ? '' : 'main', () => go.play(choice));
  const play = was.code ? button(`Join room ${was.code}`, 'main', () => go.join(choice, was.code)) : own;
  const small = [button('Settings', 'plain', () => openSettings(document.body)), button('Controls', 'plain', () => openControls(document.body)), button('Credits', 'plain', () => openCredits(document.body))];
  if (begun) small.push(button('Start over', 'plain', () => {
    const shut = sheet(document.body, 'Start over?', [
      el('p', 'hint', 'The story goes back to the first page. Your heroes keep their levels and gear.'),
      button('Yes, from the top', '', () => {
        shut();
        go.restart(choice);
      }),
    ], 'No, keep my place');
  }));
  const beaten = bossesBeaten(story.flags);
  const where = begun ? `Your story: ${beaten} of 6 big bosses beaten${story.loop ? `, telling number ${story.loop + 1}` : ''}` : 'A co-operative calamity in needle and thread';
  menu.replaceChildren(el('div', 'card title', '',
    el('h1', '', 'Silk'), el('p', 'tag', where),
    heroPicks((i) => i, choice.hero, (id) => void (choice.hero = id)),
    tiers, says,
    el('div', 'row', '', nameBox, play),
    el('div', 'row', '', ...(was.code ? [own] : []),
      ...(SOLO ? [] : [button('Play online', '', () => openOnline(document.body, { host: (server) => go.host(choice, server), join: (code) => go.join(choice, code) }))]),
      button('Scrapbook', '', () => openBook(document.body, loadStory().flags)), button('Extras', '', () => openExtras(document.body))),
    note, el('div', 'row small', '', ...small)));
  play.focus({ preventScroll: true });
  return { note: (t) => void (note.textContent = t) };
}
