import { cleanCode } from './protocol.ts';

/**
 * How two browsers find each other. The host opens a line on the switchboard (server/switchboard.ts)
 * and gets a code; a guest calls that code. The switchboard passes notes between them until they can
 * talk directly, over WebRTC. If they cannot, it carries the game itself: see frame.ts.
 */
export type LobbyAsk =
  /** Only the original host has the resume token for a dropped line. */
  | { t: 'host'; v: number; mods: string; want: string; resume?: string; direct: boolean }
  /** Put me through to this room, whoever runs it. */
  | { t: 'call'; v: number; mods: string; room: string }
  | { t: 'note'; to: number; note: Note }
  /** Host only: this one is no longer welcome. */
  | { t: 'hang'; to: number };

export interface IceServer {
  urls: string;
  username?: string;
  credential?: string;
}
export type LobbySay =
  /** The line is open. */
  | { t: 'line'; room: string; resume?: string; ice: IceServer[]; direct: boolean; relay: boolean }
  /** That room is on the server itself: say hello on this same socket. */
  | { t: 'here' }
  | { t: 'ring'; from: number }
  | { t: 'note'; from: number; note: Note }
  | { t: 'gone'; from: number }
  | { t: 'error'; msg: string };

/** What browsers have to tell each other to connect. */
export type Note =
  | { k: 'offer' | 'answer'; sdp: string }
  | { k: 'ice'; candidate: string; mid: string; line: number };

/** Session descriptions for a data channel alone are about a kilobyte. */
const MOST_SDP = 8000;
const isText = (v: unknown, most: number): v is string => typeof v === 'string' && v.length <= most;
const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

export function cleanNote(raw: unknown): Note | null {
  const n = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if ((n.k === 'offer' || n.k === 'answer') && isText(n.sdp, MOST_SDP)) return { k: n.k, sdp: n.sdp };
  if (n.k === 'ice' && isText(n.candidate, 600) && isText(n.mid, 32) && isId(n.line)) return { k: 'ice', candidate: n.candidate, mid: n.mid, line: n.line };
  return null;
}

/** What a browser asked of the switchboard, or null if it is not for the switchboard at all. */
export function parseAsk(raw: string): LobbyAsk | null {
  let m: Record<string, unknown>;
  try {
    m = Object(JSON.parse(raw)) as Record<string, unknown>;
  } catch {
    return null;
  }
  const v = typeof m.v === 'number' ? m.v : 0;
  const mods = isText(m.mods, 40) ? m.mods : '';
  switch (m.t) {
    case 'host': return { t: 'host', v, mods, want: cleanCode(m.want), resume: isText(m.resume, 32) ? m.resume : undefined, direct: m.direct === true };
    case 'call': return { t: 'call', v, mods, room: cleanCode(m.room) };
    case 'hang': return isId(m.to) ? { t: 'hang', to: m.to } : null;
    case 'note': {
      const note = cleanNote(m.note);
      return note && isId(m.to) ? { t: 'note', to: m.to, note } : null;
    }
    default: return null;
  }
}
