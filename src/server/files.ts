import { createHash } from 'node:crypto';
import { createReadStream, existsSync, realpathSync } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg',
  '.woff': 'font/woff', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.ogg': 'audio/ogg', '.opus': 'audio/ogg',
};
/** Everything else is squeezed already. */
const SQUEEZE = new Set(['.html', '.js', '.css', '.svg', '.json', '.txt']);
const squeeze = promisify(gzip);

/** The hosted game loads its own modules. The single-file edition allows only its bundled script. */
export function contentPolicy(scripts = "'self'"): string {
  return `default-src 'self'; script-src ${scripts}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'`;
}

/** Browsers only honour frame-ancestors in a response header. */
export const HEADERS = {
  'content-security-policy': contentPolicy() + "; frame-ancestors 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
};

interface Kept { stamp: string; body: Buffer }

/** Serves the built game, and remembers the squeezed copies. */
export class Files {
  private readonly dir: string;
  /** Pages made up in here, by path. */
  private readonly made = new Map<string, { type: string; body: Buffer; zip: Promise<Buffer>; tag: string }>();
  private readonly zipped = new Map<string, Kept>();

  constructor(dir: string) {
    // The dev server can start before the first production build.
    this.dir = existsSync(dir) ? realpathSync.native(dir) : resolve(dir);
  }

  add(path: string, type: string, text: string): void {
    const body = Buffer.from(text);
    this.made.set(path, { type, body, zip: squeeze(body), tag: `"${createHash('sha256').update(body).digest('hex').slice(0, 20)}"` });
  }

  async serve(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const say = (code: number, text = '') => void res.writeHead(code, { ...HEADERS, 'content-type': 'text/plain' }).end(text);
    if (req.method !== 'GET' && req.method !== 'HEAD') return say(405);
    let path: string;
    try {
      path = decodeURIComponent((req.url ?? '/').split(/[?#]/, 1)[0]!);
    } catch {
      return say(400);
    }
    if (path.includes('\0')) return say(400);
    const zips = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    const made = this.made.get(path);
    if (made) {
      const body = zips ? await made.zip : made.body;
      return this.send(req, res, { type: made.type, tag: made.tag, cache: 'no-cache', zip: zips, body });
    }
    if (path === '/') path = '/index.html';
    // Only ordinary asset names. No hidden files, alternate streams or platform-specific separators.
    if (!/^\/[\w-][\w.-]*(\/[\w-][\w.-]*)*$/.test(path)) return say(403);
    const ext = extname(path);
    if (!Object.hasOwn(MIME, ext)) return say(404);
    const file = join(this.dir, path);
    // A link anywhere in the path could otherwise put a private file under a public name.
    const actual = await realpath(file).catch(() => null);
    if (actual && actual !== file) return say(403);
    const info = actual ? await stat(actual).catch(() => null) : null;
    if (!info?.isFile()) return say(404, 'Not found. Run "pnpm build" first, or use "pnpm dev".');
    const stamp = `${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}`;
    const o = {
      type: MIME[ext]!, tag: `W/"${stamp}"`,
      // The build puts a hash in the names of these, so what is in them never changes.
      cache: path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    };
    if (!zips || !SQUEEZE.has(ext)) return this.send(req, res, { ...o, zip: false, size: info.size, file });
    let kept = this.zipped.get(file);
    if (kept?.stamp !== stamp) this.zipped.set(file, kept = { stamp, body: await squeeze(await readFile(file)) });
    this.send(req, res, { ...o, zip: true, body: kept.body });
  }

  private send(req: IncomingMessage, res: ServerResponse, o: { type: string; tag: string; cache: string; zip: boolean; body?: Buffer; size?: number; file?: string }): void {
    const head = { ...HEADERS, etag: o.tag, 'cache-control': o.cache, vary: 'accept-encoding' };
    if (req.headers['if-none-match'] === o.tag) return void res.writeHead(304, head).end();
    res.writeHead(200, { ...head, 'content-type': o.type, 'content-length': o.body?.length ?? o.size!, ...(o.zip ? { 'content-encoding': 'gzip' } : {}) });
    if (req.method === 'HEAD') return void res.end();
    if (o.body) return void res.end(o.body);
    // Straight off the disc and into the socket: music does not have to fit in memory for everyone at once.
    const from = createReadStream(o.file!);
    from.on('error', () => res.destroy());
    res.on('close', () => from.destroy());
    from.pipe(res);
  }
}
