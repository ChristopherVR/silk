import { CODE_LENGTH, cleanCode } from '../net/protocol.ts';
import { VOICED_BY } from '../sim/voice.gen.ts';
import { DIFFICULTY, HEROES, HERO_IDS, STATS, TIERS } from '../sim/data.ts';
import type { Campaign, HeroId } from '../sim/types.ts';
import { ZONES, lampAt } from '../sim/zone.ts';
import { portrait } from './art/portrait.ts';
import { assetUrl } from './files.ts';
import { PACKS } from '../sim/packs.ts';
import { openBook } from './book.ts';
import { openExtras } from './extras.ts';
import { openControls } from './controls/page.ts';
import { loadHero, loadStory, playTime } from './saves.ts';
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
  // Start on the page that is showing, if there are pages.
  openScreen(root, shut, root.querySelector<HTMLElement>('.tabs [aria-pressed="true"]') ?? undefined);
  return shut;
}

export function heroPicks(slotOf: (i: number) => number, chosen: HeroId | null, pick: (id: HeroId) => void): HTMLElement {
  const all = HERO_IDS.map((id, i) => {
    const art = portrait(id, slotOf(i), !chosen);
    const b = button('', 'hero', () => {
      all.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      pick(id);
    }, art, el('b', '', HEROES[id].name), el('small', '', HEROES[id].blurb));
    b.setAttribute('aria-pressed', String(id === chosen));
    return b;
  });
  return el('div', 'heroes', '', ...all);
}

type Dial = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
export function slider(name: string, key: Dial, min = 0, max = 1, step = 0.1): HTMLElement {
  const i = el('input');
  Object.assign(i, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(settings[key]) });
  i.oninput = () => change({ [key]: Number(i.value) });
  return el('label', 'opt', '', el('span', '', name), i);
}
export function toggle(name: string, says: string, key: Switch): HTMLElement {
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
}

export function openSettings(host: HTMLElement): void {
  sheet(host, 'Settings', [el('div', 'options', '',
    slider('Music', 'music'), slider('Voices', 'voice'), slider('Effects', 'effects'), slider('Screen shake', 'shake'),
    toggle('Minimap', 'The ground around you, in the corner of the screen', 'minimap'),
    toggle('Guiding thread', 'Show the next task and follow gold stitches through the house', 'guide'),
    toggle('Subtitles', 'Show every spoken line', 'subtitles'),
    toggle('Rumble', 'Shake the controller with every blow', 'rumble'),
    toggle('Reduced motion', 'No flashes, slower grain, still pictures', 'calm'),
    toggle('Film grain', 'Scratches, dust and flicker', 'grain'),
    ...(SOLO ? [] : [toggle('Hide my address', 'Online, play by way of the server, so the others cannot see your IP address. A little slower', 'hidden')]),
  ), button('Controls', '', () => openControls(host))]);
}

/** The build published as a page of its own, with no server behind it. */
export const SOLO = import.meta.env.MODE === 'artifact';

export const CREDITS = [
  ['Voices', `Computer voices made with ${VOICED_BY.map((v) => (v === 'Kokoro' ? 'Kokoro (Apache 2.0)' : v)).join(' and ')}.`],
  ['Music', 'Four film cues made with OpenAI Sound. The rest of the score was written in Strudel and played on VSCO 2 Community Edition by Versilian Studios (CC0), Salamander Grand Piano by Alexander Holm (CC BY 3.0), tonejs-instruments by Nicholaus Brosowsky (CC BY 3.0), and the MuseScore General and FluidR3 soundfonts (MIT).'],
  ['Lettering', 'Ranchers by Pablo Impallari and Brenda Gallo, Limelight by Sorkin Type (Open Font Licence).'],
  ['Illustrations', 'Painted backgrounds, portraits and scenery created with OpenAI image generation.'],
  ['Drawn with', 'PixiJS and Three.js (MIT).'],
] as const;
export function openCredits(host: HTMLElement): void {
  const credits: Node[] = CREDITS.map(([a, b]) => el('p', 'credit', '', el('b', '', a), el('span', '', b)));
  if (import.meta.env.PROD) credits.push(button('Save licences', '', () => {
    const link = el('a');
    link.href = assetUrl('notices.txt');
    link.download = 'Silk-licences.txt';
    link.click();
  }));
  sheet(host, 'Credits', credits);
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
  films: () => void;
  /** Several people round this screen. */
  together: (c: TitleChoice) => void;
  /** `server` keeps the room on the server. Otherwise it is in this tab, and friends connect to it. */
  host: (c: TitleChoice, server: boolean) => void;
  join: (c: TitleChoice, code: string) => void;
  restart: (c: TitleChoice) => void;
}

/** The title card. `solo` leaves out the online row, for a build with no server behind it. Rebuilt each time it is shown, so it always tells the truth about the save. */
export function buildTitle(menu: HTMLElement, story: Campaign, was: { hero: HeroId; name: string; code: string; solo: boolean }, go: TitleActions): { note: (t: string) => void } {
  const choice: TitleChoice = { hero: was.hero, name: was.name, tier: story.difficulty };
  menu.style.setProperty('--cover', `url("${new URL(assetUrl('art/title.webp'), document.baseURI).href}")`);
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
  tiers.setAttribute('role', 'group');
  tiers.setAttribute('aria-label', 'Difficulty');
  // Someone who followed a link wants that room first and their own story second.
  const own = button(begun ? 'Continue' : 'Begin', was.code ? '' : 'main', () => go.play(choice));
  const play = was.code ? button(`Join room ${was.code}`, 'main', () => go.join(choice, was.code)) : own;
  const small = [button('Settings', 'plain', () => openSettings(document.body)), button('Controls', 'plain', () => openControls(document.body)), button('Credits', 'plain', () => openCredits(document.body))];
  small.unshift(button('Films', 'plain films', go.films));
  if (begun) small.push(button('Start over', 'plain', () => {
    const shut = sheet(document.body, 'Start over?', [
      el('p', 'hint', 'The story goes back to the first page. Your heroes keep their levels and gear.'),
      button('Yes, from the top', '', () => {
        shut();
        go.restart(choice);
      }),
    ], 'No, keep my place');
  }));
  // Where you left off: who, how far along, and which lamp is still burning for you.
  const where = el('p', 'tag');
  const resting = () => {
    if (!begun) return void (where.textContent = 'A co-operative calamity in needle and thread');
    const lamp = lampAt(story.lamp);
    const { stats } = loadHero(0, choice.hero, '');
    const at = ZONES[lamp.zone]!.name;
    const [h, m] = [Math.floor(playTime() / 3600), Math.floor((playTime() % 3600) / 60)];
    const bits = [...(lamp.name && lamp.name !== at ? [at] : []), `${HEROES[choice.hero].name}, level ${1 + STATS.reduce((s, k) => s + stats[k], 0)}`,
      ...(h || m ? [h ? `${h} h ${m} min` : `${m} min`] : []), ...(story.loop ? [`telling number ${story.loop + 1}`] : [])];
    where.replaceChildren(el('b', '', lamp.name ?? at), el('small', '', bits.join('  ·  ')));
  };
  resting();
  const notes = el('p', 'hint hero-note', HEROES[choice.hero].blurb);
  notes.setAttribute('aria-live', 'polite');
  const cast = heroPicks((i) => i, choice.hero, (id) => {
    choice.hero = id;
    notes.textContent = HEROES[id].blurb;
    resting();
  });
  cast.setAttribute('role', 'group');
  cast.setAttribute('aria-label', 'Choose a hero');
  const logo = menu.querySelector<HTMLImageElement>('.wordmark');
  const heading = logo?.naturalWidth ? el('h1', '', '', logo) : el('h1', 'lettering', 'Silk');
  menu.replaceChildren(el('div', 'card title', '',
    heading, where,
    cast, notes,
    tiers, says,
    el('div', 'row begin', '', nameBox, play),
    el('div', 'row more', '', ...(was.code ? [own] : []),
      button('Play together', '', () => go.together(choice)),
      ...(SOLO ? [] : [button('Play online', '', () => openOnline(document.body, { host: (server) => go.host(choice, server), join: (code) => go.join(choice, code) }))]),
      button('Scrapbook', '', () => openBook(document.body, loadStory().flags)), button('Extras', '', () => openExtras(document.body))),
    note, el('div', 'row small', '', ...small)));
  play.focus({ preventScroll: true });
  return { note: (t) => void (note.textContent = t) };
}
