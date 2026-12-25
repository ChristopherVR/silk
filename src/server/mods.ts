import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { installPack, readPack } from '../sim/packs.ts';

/** What /mods.json serves. Pages install the same files, and echo `print` when they join a room. */
export interface HouseMods {
  print: string;
  packs: unknown[];
}

const MEDIA: Record<string, string> = {
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
};
/**
 * A pack on this machine may name files beside it ("hatbox/hat.webp") instead of carrying them.
 * They are read in here, so everyone else only ever sees one self-contained file. Changes `raw`;
 * returns what could not be found. Only names inside the folder count: no `..`, no full paths.
 */
export function bringIn(raw: unknown, dir: string): string[] {
  const missing: string[] = [];
  for (const key of ['pictures', 'sounds']) {
    const all = (raw as Record<string, unknown> | null)?.[key];
    if (!all || typeof all !== 'object') continue;
    for (const [name, file] of Object.entries(all as Record<string, unknown>)) {
      if (typeof file !== 'string' || file.startsWith('data:')) continue;
      const type = MEDIA[extname(file).toLowerCase()];
      if (!type || !/^[\w-]+(\/[\w-]+)*\.\w+$/.test(file)) {
        missing.push(`${key}.${name}: ${JSON.stringify(file.slice(0, 80))} should be a picture or sound file in the mods folder`);
        continue;
      }
      try {
        (all as Record<string, string>)[name] = `data:${type};base64,${readFileSync(join(dir, file)).toString('base64')}`;
      } catch {
        missing.push(`${key}.${name}: there is no file ${file}`);
      }
    }
  }
  return missing;
}

/** Install every pack in a folder. A broken one is reported and left out; the rest still load. */
export function loadMods(dir: string, say: (msg: string) => void = console.log): HouseMods {
  const packs: unknown[] = [];
  let files: string[] = [];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  } catch { /* No folder, no mods. */ }
  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (e) {
      say(`mods/${file} is not valid JSON: ${(e as Error).message}`);
      continue;
    }
    const missing = bringIn(raw, dir);
    if (missing.length) {
      say(`mods/${file} was left out:\n  ${missing.join('\n  ')}`);
      continue;
    }
    const { pack, problems } = readPack(raw);
    if (problems.length) {
      say(`mods/${file} was left out:\n  ${problems.join('\n  ')}`);
      continue;
    }
    installPack(pack, 'house');
    packs.push(raw);
    say(`mods/${file}: ${pack.info.name} ${pack.info.version}`);
  }
  return { print: packs.length ? createHash('sha256').update(JSON.stringify(packs)).digest('hex').slice(0, 16) : '', packs };
}
