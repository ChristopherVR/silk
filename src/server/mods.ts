import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { installPack, MEDIA, readPack } from '../sim/packs.ts';

/** What /mods.json serves. Pages install the same files, and echo `print` when they join a room. */
export interface HouseMods {
  print: string;
  packs: unknown[];
}

const TYPES: Record<string, string> = {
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
  for (const key of ['pictures', 'sounds'] as const) {
    const all = (raw as Record<string, unknown> | null)?.[key];
    if (!all || typeof all !== 'object' || Array.isArray(all)) continue;
    const entries = Object.entries(all);
    const { many, most } = MEDIA[key];
    if (entries.length > many) {
      missing.push(`${key}: should have at most ${many} entries`);
      continue;
    }
    for (const [name, file] of entries) {
      if (typeof file !== 'string' || file.startsWith('data:')) continue;
      const type = TYPES[extname(file).toLowerCase()];
      if (!type || !/^[\w-]+(\/[\w-]+)*\.\w+$/.test(file)) {
        missing.push(`${key}.${name}: ${JSON.stringify(file.slice(0, 80))} should be a picture or sound file in the mods folder`);
        continue;
      }
      try {
        const path = join(realpathSync.native(dir), file);
        if (realpathSync.native(path) !== path) {
          missing.push(`${key}.${name}: links are not allowed`);
          continue;
        }
        const info = statSync(path);
        const prefix = `data:${type};base64,`;
        if (!info.isFile() || prefix.length + Math.ceil(info.size / 3) * 4 > most) {
          missing.push(`${key}.${name}: expected a regular file small enough for this pack`);
          continue;
        }
        (all as Record<string, string>)[name] = prefix + readFileSync(path).toString('base64');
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
    files = readdirSync(dir, { withFileTypes: true })
      .filter(f => f.isFile() && !f.name.startsWith('.') && f.name.endsWith('.json'))
      .map(f => f.name).sort();
  } catch { /* No folder, no mods. */ }
  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch {
      // A JSON parser's error message can include a sample of a private file.
      say(`mods/${file} could not be read as JSON.`);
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
