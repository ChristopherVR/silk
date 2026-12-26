import { createHmac, randomBytes } from 'node:crypto';
import type { IceServer } from '../net/lobby.ts';

const listed = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
/** Long enough for an evening. */
const LASTS = 12 * 3600;

/**
 * Where browsers can find out their own address (STUN) and, if there is one, a relay of the usual
 * kind (TURN). A TURN password goes to anyone who asks, so each is made up on the spot and wears out:
 * coturn calls this `use-auth-secret`.
 *
 *   SILK_STUN         comma-separated, or `off`
 *   SILK_TURN         for example turn:turn.example.org:3478,turns:turn.example.org:5349
 *   SILK_TURN_SECRET  coturn's static-auth-secret
 */
export function iceFrom(env: Record<string, string | undefined>, now: () => number = Date.now): () => IceServer[] {
  const stun = env.SILK_STUN === 'off' ? [] : listed(env.SILK_STUN ?? 'stun:stun.l.google.com:19302,stun:stun.cloudflare.com:3478');
  const turn = listed(env.SILK_TURN);
  const secret = env.SILK_TURN_SECRET ?? '';
  return () => {
    const out: IceServer[] = stun.map((urls) => ({ urls }));
    if (turn.length && secret) {
      const username = `${Math.floor(now() / 1000) + LASTS}:${randomBytes(6).toString('hex')}`;
      const credential = createHmac('sha1', secret).update(username).digest('base64');
      out.push(...turn.map((urls) => ({ urls, username, credential })));
    }
    return out;
  };
}
