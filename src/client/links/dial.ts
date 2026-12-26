import { FROM_HOST, pack } from '../../net/frame.ts';
import type { Hello } from '../../net/caller.ts';
import type { LobbyAsk, LobbySay } from '../../net/lobby.ts';
import type { ClientMsg, ServerMsg } from '../../net/protocol.ts';
import { parseServerMsg } from '../../net/trust.ts';
import type { Link, LinkEvents, Via } from './link.ts';
import { Peer } from './peer.ts';

export const switchboard = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
/** From picking up the phone to somebody saying welcome. */
const RINGS = 20_000;

/**
 * Calls a room, or opens a new one on the server. With a code, the switchboard says who runs it:
 * the server itself, which then answers on this same socket, or somebody's browser, which we then
 * try to reach directly.
 */
export class Dial implements Link {
  private readonly ws = new WebSocket(switchboard());
  private readonly on: LinkEvents;
  private readonly hello: Hello;
  private peer: Peer | null = null;
  private talking = false;
  private done = false;
  private why = 'Could not reach the server.';
  private nonsense = 0;
  private readonly timer: number;

  constructor(hello: Hello, direct: boolean, on: LinkEvents) {
    this.on = on;
    this.hello = hello;
    const { ws } = this;
    ws.binaryType = 'arraybuffer';
    this.timer = window.setTimeout(() => this.end('Nobody answered.'), RINGS);
    ws.onopen = () => {
      this.why = 'The connection was lost.';
      if (hello.room) return this.ask({ t: 'call', v: hello.v, mods: hello.mods, room: hello.room });
      this.talking = true;
      this.send(hello);
    };
    ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
      if (typeof data !== 'string') return this.peer?.take(new Uint8Array(data), 'relay');
      if (this.talking) return this.heard(JSON.parse(data) as ServerMsg);
      this.told(JSON.parse(data) as LobbySay, direct);
    };
    ws.onclose = () => {
      // Playing directly, the server is not needed any more.
      if (this.peer) this.peer.relayGone();
      else this.end(this.why);
    };
  }

  get via(): Via {
    if (this.talking) return 'server';
    return this.peer && this.peer.way !== 'none' ? this.peer.way : 'calling';
  }

  private ask(m: LobbyAsk): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private told(m: LobbySay, direct: boolean): void {
    switch (m.t) {
      case 'here':
        this.talking = true;
        this.send(this.hello);
        break;
      case 'line':
        if (this.peer) break;
        this.peer = new Peer({
          caller: true, direct: direct && m.direct, ice: m.ice, limits: FROM_HOST,
          note: (note) => this.ask({ t: 'note', to: 0, note }),
          relay: m.relay ? (frame) => void (this.ws.readyState === WebSocket.OPEN && this.ws.send(frame)) : null,
        }, {
          ready: () => this.send(this.hello),
          moved: () => {},
          // The host is a stranger's browser, whoever they say they are.
          text: (text) => {
            const said = parseServerMsg(text);
            if (said) this.heard(said);
            else if (++this.nonsense > 20) this.end('The host is not making any sense.');
          },
          lost: (why) => this.end(why),
        });
        this.peer.open();
        break;
      case 'note': this.peer?.note(m.note); break;
      case 'gone': this.peer?.relayGone(); break;
      case 'error':
        this.why = m.msg;
        break;
      case 'ring': break;
    }
  }

  private heard(m: ServerMsg): void {
    if (this.done) return;
    if (m.t === 'welcome') {
      clearTimeout(this.timer);
      // The code we called, not the one they say it is.
      return this.on.hear({ ...m, room: this.hello.room || m.room });
    }
    if (m.t === 'bye') return this.end(m.msg);
    if (m.t === 'error') this.why = m.msg;
    this.on.hear(m);
  }

  send(m: ClientMsg): void {
    if (this.peer) {
      const loose = m.t === 'in' || m.t === 'ping';
      this.peer.send(pack(JSON.stringify(m), loose), loose);
    } else if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private end(why: string): void {
    if (this.done) return;
    // What the host said last explains it better than a dead line does.
    const last = this.why;
    this.close();
    this.on.lost(last !== 'The connection was lost.' && why === 'The connection was lost.' ? last : why);
  }
  close(): void {
    if (this.done) return;
    this.done = true;
    clearTimeout(this.timer);
    this.ws.onopen = this.ws.onmessage = this.ws.onclose = null;
    this.ws.close();
    this.peer?.close();
  }
}
