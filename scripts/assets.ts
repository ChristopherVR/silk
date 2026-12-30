import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { contentPolicy } from '../src/server/files.ts';

/** Plain file hosts and offline copies do not have the game server's response headers. */
export function securedPage(html: string, scripts?: string): string {
  if (!html.includes('<head>')) throw new Error('Missing page head');
  return html.replace('<head>', `<head>
    <meta http-equiv="Content-Security-Policy" content="${contentPolicy(scripts)}" />
    <meta name="referrer" content="no-referrer" />`);
}

/** Only finished media goes into either edition. Leave hidden files, links and studio sources behind. */
export function mediaFiles(dir: string, extension: '.webp' | '.opus' | '.mp3'): string[] {
  if (!lstatSync(dir).isDirectory()) throw new Error('Expected a regular media directory at ' + dir);
  // Recursive readdir can descend into Windows junctions. Check each directory before entering it.
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) {
      for (const child of mediaFiles(join(dir, entry.name), extension)) files.push(join(entry.name, child));
    } else if (entry.isFile() && entry.name.endsWith(extension)) files.push(entry.name);
  }
  return files;
}
