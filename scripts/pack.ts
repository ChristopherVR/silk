/** Make one shareable file of a pack and the pictures and sounds it names. Usage: pnpm pack:mod mods/hatbox.json [out.json] */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { bringIn } from '../src/server/mods.ts';
import { readPack } from '../src/sim/packs.ts';

const [from, to] = process.argv.slice(2);
if (!from) throw new Error('Which pack? pnpm pack:mod mods/hatbox.json [out.json]');
const raw: unknown = JSON.parse(readFileSync(from, 'utf8'));
const missing = bringIn(raw, dirname(from));
const problems = missing.length ? missing : readPack(raw).problems;
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const out = to ?? basename(from).replace(/\.json$/, '.pack.json');
const text = JSON.stringify(raw);
writeFileSync(out, text);
console.log(`${out}: ${Math.round(text.length / 1000)} KB. Anyone can add it under Extras.`);
