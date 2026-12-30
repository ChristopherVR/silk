import { randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { Bucket } from '../net/bucket.ts';
import { Caller, type Hello } from '../net/caller.ts';
import { parseAsk } from '../net/lobby.ts';
import { CODE_LENGTH, CODE_LETTERS, PROTOCOL, type ServerMsg } from '../net/protocol.ts';
import { Room } from '../net/room.ts';
import { TICK_RATE } from '../sim/types.ts';
import { Files } from './files.ts';
import { Guard } from './guard.ts';
import { iceFrom } from './ice.ts';
import { loadMods } from './mods.ts';
import { Switchboard, type End } from './switchboard.ts';

/**
 * Everything here can be reached by anyone, so nothing they send may bring it down: every message is
 * cleaned and counted before it is used, and a room that breaks takes nobody else's with it.
 *
 *   PORT           8787
 *   SILK_MODS      the folder of packs to play with
 *   SILK_ORIGINS   other sites whose pages may play here, comma-separated
 *   SILK_PROXY=1   there is a proxy of ours in front, which writes x-forwarded-for
 *   SILK_RELAY=off do not carry the game for players who cannot reach each other
 *   and see ice.ts for STUN and TURN
 */
const { env } = process;
const PORT = Number(env.PORT ?? 8787);
const MAX_ROOMS = 200;
const MAX_LINES = 500;

/** Read once, at the start: everyone who plays here plays with the same packs. */
const mods = loadMods(env.SILK_MODS ?? join(import.meta.dirname, '../../mods'));
const files = new Files(join(import.meta.dirname, '../../dist'));
files.add('/mods.json', 'application/json', JSON.stringify(mods));

const guard = new Guard({ origins: (env.SILK_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean), proxied: env.SILK_PROXY === '1' });
const rooms = new Map<string, Room>();
const isFree = (code: string) => !rooms.has(code) && !board.has(code);
function newCode(): string {
  let code: string;
  do code = Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
  while (!isFree(code));
  return code;
}
const board: Switchboard = new Switchboard({ most: MAX_LINES, relay: env.SILK_RELAY !== 'off', ice: iceFrom(env), code: newCode });

const http = createServer((req, res) => {
  files.serve(req, res).catch((e: unknown) => {
    console.error('While serving a file:', e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});
// Nobody needs long to ask for a file. A thousand half-asked questions would otherwise use up every socket.
http.headersTimeout = 10_000;
http.requestTimeout = 20_000;

const wss = new WebSocketServer({ noServer: true, maxPayload: 140_000,
  // Snapshots repeat themselves a great deal, so even the cheapest squeeze is worth it.
  perMessageDeflate: { threshold: 1024, serverNoContextTakeover: true, clientNoContextTakeover: true, zlibDeflateOptions: { level: 1 } },
});
http.on('upgrade', (req, socket, head) => {
  const address = guard.addressOf(req);
  // Hang up on them, and not just let go of our end: this socket is out of HTTP's hands, so nothing else ever would.
  const turnAway = (why: string) => {
    socket.once('finish', () => socket.destroy());
    socket.end(`HTTP/1.1 ${why}\r\nConnection: close\r\n\r\n`);
  };
  socket.on('error', () => socket.destroy());
  if (req.url?.split('?', 1)[0] !== '/ws') return turnAway('404 Not Found');
  if (!guard.welcomes(req)) return turnAway('403 Forbidden');
  if (!guard.enter(address, performance.now())) return turnAway('429 Too Many Requests');
  // However it ends, even before it has begun.
  socket.once('close', () => guard.leave(address));
  wss.handleUpgrade(req, socket, head, (ws) => connect(ws, address));
});

/** Sockets that have answered since we last asked. The others are cables that were pulled out. */
const alive = new WeakSet<WebSocket>();
/** Nobody sits in the hall for longer than this without saying what they came for. */
const HALL_MS = 10_000;
/** Bytes waiting for somebody who is not listening. */
const MOST_UNHEARD = 4_000_000;

function connect(ws: WebSocket, address: string): void {
  const now = () => performance.now();
  alive.add(ws);
  ws.on('pong', () => alive.add(ws));
  const hall = setTimeout(() => ws.terminate(), HALL_MS);
  const send = (m: ServerMsg) => {
    if (ws.readyState !== ws.OPEN) return;
    // A peer that cannot keep up skips snapshots instead of building a backlog. Events in them are lost.
    if (m.t === 'snap' && ws.bufferedAmount > 256_000) return;
    // One that does not listen at all is let go, before what it has not heard fills the house.
    if (ws.bufferedAmount > MOST_UNHEARD) return ws.terminate();
    ws.send(m.t === 'snap' ? encodeSnap(m) : JSON.stringify(m));
  };
  const caller = new Caller({ send, hangUp: () => ws.close() }, { mods: () => mods.print, room: (m) => find(m, address) });
  const end: End = {
    say: (m) => {
      if (ws.readyState !== ws.OPEN) return;
      if (ws.bufferedAmount > MOST_UNHEARD) return ws.terminate();
      ws.send(JSON.stringify(m));
    },
    carry: (frame) => void (ws.readyState === ws.OPEN && ws.send(frame, { compress: false })),
    get backlog() {
      return ws.bufferedAmount;
    },
    close: () => ws.close(),
  };
  /** On the switchboard, and so not in a room of ours. */
  let onLine = false;
  // Counted before anything is made of it. A room counts its own; this is for everybody else.
  const words = new Bucket(20, 200);
  const letters = new Bucket(40_000, 200_000);

  const hear = (data: Buffer, binary: boolean): void => {
    if (binary) return board.carry(end, data, now());
    if (data.length > 16_384) return ws.terminate();
    if (!caller.seated && !(words.take(now()) && letters.take(now(), data.length))) return ws.terminate();
    const text = data.toString();
    const ask = caller.seated ? null : parseAsk(text);
    if (ask && onLine) return board.hear(end, ask, now());
    if (ask?.t === 'host' || ask?.t === 'call') {
      if (ask.v !== PROTOCOL) return caller.refuse('Your game is out of date. Refresh the page.');
      if (ask.t === 'host') {
        if (ask.mods !== mods.print) return caller.refuse('This house has had some rooms added. Refresh the page.');
        if (!guard.mayOpen(address, now())) return caller.refuse('That is a lot of rooms. Wait a minute.');
        board.open(end, ask, isFree);
      } else if (guard.guessing(address, now())) return caller.refuse(GUESSING);
      else if (rooms.has(ask.room)) return end.say({ t: 'here' });
      else if (board.has(ask.room)) board.call(end, ask);
      else return caller.refuse(noRoom(ask.room, address));
      onLine = true;
      return clearTimeout(hall);
    }
    if (onLine) return;
    caller.hear(text, now());
    if (caller.seated) clearTimeout(hall);
  };
  ws.on('message', (data, binary) => {
    if (ws.readyState !== ws.OPEN) return;
    try {
      hear(data as Buffer, binary);
    } catch (e) {
      console.error('While hearing from a player:', e);
      ws.terminate();
    }
  });
  ws.on('close', () => {
    clearTimeout(hall);
    caller.gone();
    board.drop(end);
  });
  ws.on('error', () => ws.terminate());
}

const GUESSING = 'Too many wrong codes. Wait a minute, then try again.';
function noRoom(code: string, address: string): string {
  guard.missed(address, performance.now());
  return `No room called ${code}.`;
}
function find(m: Hello, address: string): Room | string {
  if (m.room) return guard.guessing(address, performance.now()) ? GUESSING : (rooms.get(m.room) ?? noRoom(m.room, address));
  if (rooms.size >= MAX_ROOMS) return 'The server is full.';
  if (!guard.mayOpen(address, performance.now())) return 'That is a lot of rooms. Wait a minute.';
  const room = new Room(newCode(), randomInt(2 ** 31), m.campaign);
  rooms.set(room.code, room);
  return room;
}

let lastSnap: ServerMsg | null = null;
let lastText = '';
/** Sharing one serialised snapshot between peers matters more than anything else here. */
function encodeSnap(m: ServerMsg): string {
  if (m !== lastSnap) {
    lastSnap = m;
    lastText = JSON.stringify(m);
  }
  return lastText;
}

setInterval(() => {
  for (const ws of wss.clients) {
    if (!alive.delete(ws)) ws.terminate();
    else ws.ping();
  }
  guard.sweep(performance.now());
  // Or the last snapshot of the last room would stay for ever.
  if (!rooms.size) [lastSnap, lastText] = [null, ''];
}, 15_000);

// Fixed-step loop that corrects for timer drift and drops time after a long stall.
const step = 1000 / TICK_RATE;
let next = performance.now();
setInterval(() => {
  const now = performance.now();
  // Nobody home: do not count up time that will only be thrown away.
  if (!rooms.size || now - next > 250) next = now;
  while (next <= now) {
    for (const [code, room] of rooms) {
      if (room.empty) rooms.delete(code);
      else {
        try {
          room.tick();
        } catch (e) {
          console.error(`Room ${code} fell over:`, e);
          rooms.delete(code);
          room.close('Something in this room broke. Sorry. Everything up to a moment ago is kept.');
        }
      }
    }
    next += step;
  }
}, 4);

http.listen({ port: PORT, host: process.argv.includes('--local') ? 'localhost' : undefined },
  () => console.log(`Silk server on http://localhost:${PORT}`));
