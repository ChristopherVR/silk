import { PROTOCOL, type ClientMsg, type ServerMsg } from '../net/protocol.ts';
import { lerp } from '../sim/math.ts';
import { sceneRecovery } from '../sim/story.ts';
import type { Bag } from '../sim/data.ts';
import type { Act, Campaign, HeroId, PlayerInput, Profile, World } from '../sim/types.ts';
import { Foresight, runner, type Runner, type View as Scene } from './foresight.ts';
import type { Device } from './controls/input.ts';
import { Couch } from './links/couch.ts';
import { Dial } from './links/dial.ts';
import { Host } from './links/host.ts';
import type { Link, LinkEvents } from './links/link.ts';
import { Slow, weather } from './links/slow.ts';
import { housePrint } from './packs.ts';
import { settings } from './settings.ts';

/** One player sitting at this machine. */
export interface Local extends Runner {
  /** Couch seat, which decides whose save this is. */
  seat: number;
  /** Who they sat down as, whatever the host may say later. */
  hero: HeroId;
  device: Device;
  /** What this player owns, as last told by the server. */
  bag: Bag | null;
}

/** Where the room is. Online without a code is hosting: in this tab with the door open, or on the server. */
export type Mode = { online: false } | { online: true; code: string; server?: boolean };
/** This long without a word, and there is nobody there. */
const SILENCE = 12_000;

export interface SessionEvents {
  onReady: (room: string) => void;
  onClosed: (why: string) => void;
  onNotice: (msg: string) => void;
  /** Hosting: friends need a different code from now on. */
  onCode: (room: string) => void;
  /** Something worth saving changed. */
  onProgress: () => void;
}

/** What to draw this frame. */
export type View = Scene & { flags: string[]; loop: number };

export class Session {
  readonly online: boolean;
  room = '';
  rtt = 0;
  readonly locals: Local[] = [];
  /** Loopback only: the live world, for debugging and screenshots. */
  debugWorld: World | null = null;
  campaign: Campaign;
  private link: Link;
  private readonly sight: Foresight;
  private readonly devices: { device: Device; seat: number; hero: HeroId }[];
  private readonly on: SessionEvents;
  private pinger = 0;
  private ready = false;
  private heard = 0;

  constructor(mode: Mode, players: { profile: Profile; device: Device }[], campaign: Campaign, on: SessionEvents) {
    this.campaign = campaign;
    this.online = mode.online;
    const here = !mode.online || (!mode.code && !mode.server);
    this.sight = new Foresight(this.locals, {
      away: !here,
      // Anything sent directly can be lost, so the last few go along again.
      send: (pid, i, was) => this.send({ t: 'in', pid, i, ...(was.length && this.link.via === 'direct' ? { was } : {}) }),
    });
    this.on = on;
    this.devices = players.map((p, seat) => ({ device: p.device, seat, hero: p.profile.hero }));
    const profiles = players.map((p) => p.profile);
    const ears: LinkEvents = {
      hear: (m) => this.receive(m),
      lost: (why) => {
        clearInterval(this.pinger);
        on.onClosed(why);
      },
      code: (room) => on.onCode(this.room = room),
    };
    if (import.meta.env.MODE === 'artifact' || here) {
      const table = import.meta.env.MODE !== 'artifact' && mode.online
        ? new Host(profiles, campaign, housePrint(), !settings.hidden, ears)
        : new Couch(profiles, campaign, ears).open();
      this.debugWorld = table.room.world;
      this.link = table;
    } else {
      const call = (on: LinkEvents) => new Dial({ t: 'hello', v: PROTOCOL, mods: housePrint(), room: mode.code, players: profiles, campaign }, !settings.hidden, on);
      this.link = import.meta.env.DEV && weather ? new Slow(call, ears, weather) : call(ears);
    }
  }

  /** How we are connected, for the menu. */
  get via(): Link['via'] {
    return this.link.via;
  }

  /** Ask how far away the room is, once a second, and notice if it stops answering. */
  private keepTime(): void {
    const ping = () => {
      if (performance.now() - this.heard > SILENCE) {
        this.close();
        return this.on.onClosed('The connection was lost.');
      }
      this.send({ t: 'ping', c: Math.round(performance.now()) });
    };
    ping();
    this.pinger = window.setInterval(ping, 1000);
  }

  private send(m: ClientMsg): void {
    this.link.send(m);
  }

  close(): void {
    clearInterval(this.pinger);
    this.link.close();
  }

  act(pid: number, act: Act): void {
    this.send({ t: 'act', pid, act });
  }

  dropLocal(pid: number): void {
    const i = this.locals.findIndex((l) => l.pid === pid);
    if (i < 0) return;
    this.locals.splice(i, 1);
    this.devices.splice(i, 1);
    this.send({ t: 'drop', pid });
  }

  addLocal(profile: Profile, device: Device, seat: number): void {
    this.devices.push({ device, seat, hero: profile.hero });
    this.send({ t: 'add', profile });
  }

  /** Somebody put down the phone and picked up a pad, or the other way about. */
  swapDevice(from: Device, to: Device): void {
    for (const o of [...this.devices, ...this.locals]) if (o.device === from) o.device = to;
  }

  get usedDevices(): Device[] {
    return this.devices.map((d) => d.device);
  }

  private seat(pid: number): void {
    const who = this.devices[this.locals.length];
    if (who) this.locals.push({ ...runner(pid), ...who, bag: null });
  }

  private receive(m: ServerMsg): void {
    this.heard = performance.now();
    // Over a line that does not keep things in order, the first picture can get here before the welcome.
    if (!this.ready && m.t !== 'welcome' && m.t !== 'error') return;
    switch (m.t) {
      case 'welcome':
        if (this.ready) break;
        this.ready = true;
        this.room = m.room;
        m.pids.forEach((pid) => this.seat(pid));
        this.on.onReady(m.room);
        if (!this.link.tick) this.keepTime();
        break;
      case 'added':
        if (this.locals.length < this.devices.length) this.seat(m.pid);
        break;
      case 'pong': {
        const sample = performance.now() - m.c;
        this.rtt = this.rtt ? lerp(this.rtt, sample, 0.25) : sample;
        break;
      }
      case 'error':
        if (this.devices.length > this.locals.length) this.devices.pop();
        this.on.onNotice(m.msg);
        break;
      case 'bag': {
        const l = this.locals.find((o) => o.pid === m.pid);
        if (l) l.bag = m.bag;
        this.on.onProgress();
        break;
      }
      case 'story':
        this.campaign = m.campaign;
        this.on.onProgress();
        break;
      case 'snap':
      case 'news': this.sight.hear(m); break;
      case 'bye': break;
    }
  }

  /** The server owns time online. On the couch recover only the frozen
   * performance clock, then let the next tick handle any votes normally. */
  catchUp(lost: number): void {
    if (this.online || !(this.link instanceof Couch)) return;
    const scene = this.link.room.world.scene;
    if (scene) scene.t += sceneRecovery(scene, lost);
  }

  /** One fixed 60 Hz step. */
  step(sample: (l: Local) => Omit<PlayerInput, 'seq'>): void {
    this.sight.step((pid) => {
      const l = this.locals.find((o) => o.pid === pid);
      return l ? sample(l) : null;
    });
    this.link.tick?.();
  }

  view(alpha: number): View | null {
    const v = this.sight.view(alpha);
    return v && { ...v, flags: this.campaign.flags, loop: this.campaign.loop };
  }
}
