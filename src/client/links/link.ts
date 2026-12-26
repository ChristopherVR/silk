import type { ClientMsg, ServerMsg } from '../../net/protocol.ts';

/** How the game is reaching whoever runs the room. */
export type Via = 'couch' | 'host' | 'server' | 'direct' | 'relay' | 'calling';

/** A session's end of the line. It neither knows nor cares what is at the other. */
export interface Link {
  send: (m: ClientMsg) => void;
  close: () => void;
  /** Only where the room is in this tab: move it on by one step. */
  tick?: () => void;
  readonly via: Via;
}
export interface LinkEvents {
  hear: (m: ServerMsg) => void;
  /** It is over, and this is why. Never called after close(). */
  lost: (why: string) => void;
  /** Hosting only: people can call this code now. It may change if the server was away. */
  code: (room: string) => void;
}
