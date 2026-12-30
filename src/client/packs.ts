import { PACKS, installPack, readPack, type Pack } from '../sim/packs.ts';
import { addPicture } from './art/pictures.ts';
import { assetUrl } from './files.ts';
import { addSound, addVoice } from './audio.ts';
import { switchPack } from './saves.ts';
import { readBig, store, writeBig } from './store.ts';

/** Packs added in this browser, as the files they came from. They only work for couch play. */
const MINE = 'silk:mods';
/** Room for a good few pictures and a couple of songs. Each one has its own limit in sim/packs.ts. */
export const MOST_BYTES = 8_000_000;

let print = '';
/** Which of the server's packs this page has: the server turns away anyone out of step. */
export const housePrint = () => print;

let mine: unknown[] = [];
async function readMine(): Promise<void> {
  try {
    // They used to live in localStorage, before they could hold pictures.
    const old = store.get(MINE);
    if (old) {
      await writeBig(MINE, JSON.parse(old));
      store.drop(MINE);
    }
    const all = await readBig(MINE);
    mine = Array.isArray(all) ? all : [];
  } catch {
    mine = [];
  }
}
const idOf = (raw: unknown) => (raw as { id?: unknown } | null)?.id;

/** Hand its pictures and sounds round, then add the rest to the game. Returns what would not open. */
async function adopt(pack: Pack, from: 'house' | 'yours'): Promise<string[]> {
  const { id } = pack.info;
  const names = Object.keys(pack.pictures);
  const fine = await Promise.all(names.map((n) => addPicture(`${id}/${n}`, pack.pictures[n]!)));
  for (const [n, uri] of Object.entries(pack.sounds)) addSound(`${id}/${n}`, uri);
  for (const [line, n] of Object.entries(pack.voices)) addVoice(line, `${id}/${n}`);
  installPack(pack, from);
  return names.filter((_, i) => !fine[i]).map((n) => `pictures.${n} would not open, or is more than 1024 dots across. A borrowed drawing stands in for it.`);
}

/** Run before anything reads a save, so that saves can mention what packs add. */
export async function loadPacks(): Promise<void> {
  try {
    const got = await (await fetch(assetUrl('mods.json'), { signal: AbortSignal.timeout(8000) })).json() as { print: string; packs: unknown[] };
    for (const raw of got.packs) {
      const { pack, problems } = readPack(raw);
      if (!problems.length) problems.push(...await adopt(pack, 'house'));
      if (problems.length) console.warn(`${pack.info.name}: ${problems.join('; ')}`);
    }
    print = got.print;
  } catch { /* No server: couch play still works, with whatever is in this browser. */ }
  await readMine();
  for (const raw of mine) {
    const { pack, problems } = readPack(raw);
    if (!problems.length) await adopt(pack, 'yours');
  }
}

/** Take in a file someone picked. Returns what is wrong with it, if anything. */
export async function addPack(file: File): Promise<{ added: boolean; problems: string[] }> {
  const no = (...problems: string[]) => ({ added: false, problems });
  if (file.size > MOST_BYTES) return no(`That file is too big. Packs can be up to ${MOST_BYTES / 1e6} MB.`);
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch (e) {
    return no(`That is not a JSON file: ${(e as Error).message}`);
  }
  const { pack, problems } = readPack(raw);
  if (problems.length) return no(...problems);
  try {
    await writeBig(MINE, [...mine, raw]);
  } catch {
    return no('This browser has no room to keep it. Take another mod out first, or try a window that is not private.');
  }
  mine.push(raw);
  const short = await adopt(pack, 'yours');
  switchPack(pack.info.id, true);
  return { added: true, problems: short };
}

/** Take one of yours out. The tables cannot be unpicked, so the page starts afresh. */
export async function removePack(id: string): Promise<void> {
  switchPack(id, false);
  await writeBig(MINE, mine.filter((raw) => idOf(raw) !== id)).catch(() => {});
  location.reload();
}
export const packNamed = (id: string) => PACKS.find((p) => p.id === id);
