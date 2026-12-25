import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { PROTOCOL, parseClientMsg, type ServerMsg } from '../net/protocol.ts';
import { Room } from '../net/room.ts';
import { loadMods } from './mods.ts';
import { MAX_PLAYERS, TICK_RATE, type Campaign } from '../sim/types.ts';

const PORT = Number(process.env.PORT ?? 8787);
const MAX_ROOMS = 200;
const DIST = join(import.meta.dirname, '../../dist');
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.ogg': 'audio/ogg', '.opus': 'audio/ogg',
};

/** Read once, at the start: everyone who plays here plays with the same packs. */
const mods = loadMods(process.env.SILK_MODS ?? join(import.meta.dirname, '../../mods'));
const modsBody = JSON.stringify(mods);

const rooms = new Map<string, Room>();

function openRoom(campaign: Campaign): Room {
  // No vowels: codes stay pronounceable-ish and never spell anything.
  const letters = 'BCDFGHJKLMNPQRSTVWXZ';
  let code: string;
  do code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('');
  while (rooms.has(code));
  const room = new Room(code, randomInt(2 ** 31), campaign);
  rooms.set(code, room);
  return room;
}

const http = createServer(async (req, res) => {
  const path = decodeURIComponentSafe(new URL(req.url ?? '/', 'http://x').pathname);
  if (path === '/mods.json') return void res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(modsBody);
  const file = normalize(join(DIST, path === '/' ? 'index.html' : path));
  if (!file.startsWith(DIST + sep)) return void res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found. Run "pnpm build" first, or use "pnpm dev".');
  }
});
function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return '/';
  }
}

const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 16_384,
  // Snapshots repeat themselves a great deal, so even the cheapest squeeze is worth it.
  perMessageDeflate: { threshold: 1024, serverNoContextTakeover: true, zlibDeflateOptions: { level: 1 } },
});

wss.on('connection', (ws: WebSocket) => {
  let seat: ReturnType<Room['join']> | null = null;
  // Sharing one serialised snapshot between peers matters more than anything else here.
  const send = (m: ServerMsg) => {
    if (ws.readyState !== ws.OPEN) return;
    // A peer that cannot keep up skips snapshots instead of building a backlog. Events in them are lost.
    if (m.t === 'snap' && ws.bufferedAmount > 256_000) return;
    ws.send(m.t === 'snap' ? encodeSnap(m) : JSON.stringify(m));
  };
  const refuse = (msg: string) => {
    send({ t: 'error', msg });
    ws.close();
  };

  ws.on('message', (data) => {
    const m = parseClientMsg(String(data));
    if (!m) return;
    if (seat) return seat.receive(m);
    if (m.t !== 'hello') return;
    if (m.v !== PROTOCOL) return refuse('Your game is out of date. Refresh the page.');
    if (m.mods !== mods.print) return refuse('This house has had some rooms added. Refresh the page.');
    if (!m.players.length) return refuse('No players.');
    if (!m.room && rooms.size >= MAX_ROOMS) return refuse('The server is full.');
    const room = m.room ? rooms.get(m.room) : openRoom(m.campaign);
    if (!room) return refuse(`No room called ${m.room}.`);
    if (room.playerCount + m.players.length > MAX_PLAYERS) return refuse('That party is full.');
    seat = room.join(send, m.players);
  });
  ws.on('close', () => seat?.leave());
  ws.on('error', () => ws.terminate());
});

let lastSnap: ServerMsg | null = null;
let lastText = '';
function encodeSnap(m: ServerMsg): string {
  if (m !== lastSnap) {
    lastSnap = m;
    lastText = JSON.stringify(m);
  }
  return lastText;
}

// Fixed-step loop that corrects for timer drift and drops time after a long stall.
const step = 1000 / TICK_RATE;
let next = performance.now();
setInterval(() => {
  const now = performance.now();
  if (now - next > 250) next = now;
  while (next <= now) {
    for (const [code, room] of rooms) {
      if (room.empty) rooms.delete(code);
      else room.tick();
    }
    next += step;
  }
}, 4);

http.listen(PORT, () => console.log(`Silk server on http://localhost:${PORT}`));
