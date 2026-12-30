import { px } from './iso.ts';
import { WAKE_LINES } from '../sim/story.ts';
import { FX } from './fx.gen.ts';
import { assetUrl } from './files.ts';
import { HOT, ROOMS } from './score.ts';
import { onSettings, settings } from './settings.ts';

/**
 * The sound desk. Everything it plays is a recording made by tools/audio and served from public/audio;
 * a missing file is simply silent. What to play, and when, is decided in score.ts and foley.ts.
 */
let ctx: AudioContext | null = null;
let master: GainNode;
let voices: GainNode;
let music: GainNode;
let air: GainNode;
/** Shuts like a door between you and the band: open in play, nearly closed under a menu. */
let door: BiquadFilterNode;
let echo: ConvolverNode;
let echoLevel: GainNode;
let muted = false;
let muffled = false;

/** Browsers only allow audio after a click, so call this from one. */
export function startAudio(): void {
  if (ctx) return void ctx.resume();
  // On an iPhone the ring switch would otherwise silence the game.
  const phone = (navigator as { audioSession?: { type: string } }).audioSession;
  if (phone) phone.type = 'playback';
  ctx = new AudioContext();
  const out = new DynamicsCompressorNode(ctx, { threshold: -12, ratio: 4, attack: 0.004, release: 0.18 });
  // The compressor makes up its own gain, so leave a little headroom after it.
  out.connect(new GainNode(ctx, { gain: 0.84 })).connect(ctx.destination);
  master = ctx.createGain();
  // A good theatre loudspeaker: some weight, and only the very top taken off, to sit beside the music.
  const horn = master.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 60 })).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 12000 }));
  horn.connect(out);
  echo = ctx.createConvolver();
  echoLevel = new GainNode(ctx, { gain: 0 });
  horn.connect(echo).connect(echoLevel).connect(out);
  voices = ctx.createGain();
  voices.connect(out);
  door = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: OPEN, Q: 0.4 });
  door.connect(out);
  music = ctx.createGain();
  music.connect(door);
  air = ctx.createGain();
  air.connect(door);
  levels();
  void load('fx');
  for (const id of STINGS) void load(`music/${id}`);
  if (wanted) playTrack();
  const place = airWanted;
  airWanted = '';
  setAir(place);
}
const OPEN = 20000;

function levels(): void {
  if (!ctx) return;
  const at = ctx.currentTime;
  const on = muted ? 0 : 1;
  const talk = !!speaking && !held && settings.voice > 0;
  // A fast party can meet the first patrol during Auntie's directions.
  // Keep the timing of hits audible without masking the destination.
  const effects = talk ? (directions ? .36 : .72) : .95;
  master.gain.setTargetAtTime(on * settings.effects * effects, at, talk ? .035 : .23);
  voices.gain.setTargetAtTime(held ? 0 : on * settings.voice * 1.1, at, 0.008);
  // The band plays softer while someone is talking, and comes back slower than it went.
  music.gain.setTargetAtTime(on * settings.music * (talk ? 0.3 : 0.75), at, talk ? 0.12 : 0.5);
  air.gain.setTargetAtTime(on * settings.effects * (talk ? 0.127 : 0.55), at, talk ? 0.1 : 0.55);
  door.frequency.setTargetAtTime(muffled ? 650 : OPEN, at, 0.12);
}
onSettings(levels);
document.addEventListener('visibilitychange', () => void (document.hidden ? ctx?.suspend() : ctx?.resume()));

export function toggleMute(): boolean {
  muted = !muted;
  levels();
  return muted;
}
/** A menu is open: the band is in the next room. */
export function muffle(on: boolean): void {
  if (on === muffled) return;
  muffled = on;
  levels();
}

// ---- recordings

/** The phone build carries MP3s: not every phone will open an Opus file. */
const KIND = import.meta.env.MODE === 'artifact' ? 'mp3' : 'opus';
/** Sounds that came in packs, by `<pack>/<name>`, and which of them says which line. */
const packed = new Map<string, string>();
const spoken = new Map<string, string>();
export const addSound = (key: string, uri: string): void => void packed.set(key, uri);
export const addVoice = (line: string, key: string): void => void spoken.set(line, key);
async function bytes(path: string): Promise<ArrayBuffer> {
  const own = packed.get(path.startsWith('voice/') ? spoken.get(path.slice(6)) ?? '' : path.slice(6));
  // Unpacked by hand, because a page may not be allowed to fetch a data: address.
  if (own) return Uint8Array.from(atob(own.slice(own.indexOf(',') + 1)), (ch) => ch.charCodeAt(0)).buffer;
  const r = await fetch(assetUrl(`audio/${path}.${KIND}`));
  if (!r.ok) throw new Error(path);
  return r.arrayBuffer();
}

const loaded = new Map<string, Promise<AudioBuffer | null>>();
function load(path: string): Promise<AudioBuffer | null> {
  let p = loaded.get(path);
  if (!p) {
    p = bytes(path).then((b) => ctx!.decodeAudioData(b)).catch(() => null);
    loaded.set(path, p);
  }
  if (path.startsWith('voice/')) forget(path);
  return p;
}
/** The last few things said, in case they are said again. A second of any sound, once opened, is a third of a megabyte. */
const said: string[] = [];
function forget(path: string): void {
  const i = said.indexOf(path);
  if (i >= 0) said.splice(i, 1);
  said.push(path);
  if (said.length > 8) loaded.delete(said.shift()!);
}
/** Decoded music is big, so keep only what is on, or about to be. */
function clearShelf(): void {
  const on = new Set([wanted, playing?.id].flatMap((id) => [`music/${id}`, `music/${id}.heat`]));
  for (const path of loaded.keys()) {
    if (path.startsWith('music/') && !on.has(path) && !STINGS.some((s) => path === `music/${s}`)) loaded.delete(path);
    if (path.startsWith('air/') && path !== `air/${airWanted}`) loaded.delete(path);
  }
}

let speaking: AudioBufferSourceNode | null = null;
let directions = false;
let turn = 0;
let held = false;

/** Stop the playhead along with the solo film. Keep the pause menu audible. */
export function holdVoice(on: boolean): void {
  if (held === on) return;
  held = on;
  if (speaking) speaking.playbackRate.value = on ? 0 : 1;
  if (playing?.start !== undefined && ctx) {
    for (const instrument of playing.src) instrument.playbackRate.value = on ? 0 : 1;
    if (!on) playing.start = ctx.currentTime - (position ?? 0);
  }
  levels();
}

/** A short look ahead lets the very first consonant land on the right frame. */
export function prepareVoices(lines: string[]): void {
  if (ctx) for (const id of lines) void load(`voice/${id}`);
}

/** `started` hears how long it will take, in seconds. */
export function voice(id: string, started?: (seconds: number) => void, offset = 0): void {
  hush();
  if (!ctx) return;
  const mine = ++turn;
  void load(`voice/${id}`).then((buffer) => {
    if (!buffer || mine !== turn) return;
    const take = new AudioBufferSourceNode(ctx!, { buffer, playbackRate: held ? 0 : 1 });
    speaking = take;
    directions = WAKE_LINES.includes(id) || id === 'wake3';
    take.connect(voices);
    take.onended = () => {
      take.disconnect();
      if (speaking === take) {
        speaking = null;
        levels();
      }
    };
    const start = Math.min(buffer.duration, Math.max(0, offset));
    take.start(0, start);
    started?.(buffer.duration - start);
    levels();
  });
}
export function hush(): void {
  turn++;
  speaking?.stop();
  speaking = null;
  levels();
}

// ---- the band

interface Record_ {
  id: string;
  /** Audio clock at the first beat of a timed cue. */
  start: number | undefined;
  src: AudioBufferSourceNode[];
  gain: GainNode;
  hot: GainNode;
}
let wanted = '';
let position: number | undefined;
let rate = 1;
let heat = 0;
/** The band waits for a sting to finish. */
let restUntil = 0;
let playing: Record_ | null = null;
/** Counts calls to playTrack, so a slow download cannot start a record nobody wants any more. */
let asks = 0;

/** Which record is on. `speed` nudges the turntable: a boss in its last phase plays a little sharp. */
export function setTrack(id: string, speed = 1, seconds?: number): void {
  const drift = ctx && !held && playing?.start !== undefined && seconds !== undefined
    ? ctx.currentTime - playing.start - seconds : 0;
  position = seconds;
  if (id !== wanted || Math.abs(drift) > .23) {
    wanted = id;
    rate = speed;
    if (ctx) playTrack();
  } else if (speed !== rate) {
    rate = speed;
    // Both layers get the same instruction at the same moment, so they stay in step.
    if (ctx) for (const s of playing?.src ?? []) s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.4);
  }
}
/** 0..1: how many of the band are on their feet. */
export function setHeat(to: number): void {
  if (to === heat) return;
  const up = to > heat;
  heat = to;
  if (ctx) playing?.hot.gain.setTargetAtTime(heat, ctx.currentTime, up ? 0.25 : 1.4);
}

function lift(fall: number): void {
  if (!ctx || !playing) return;
  const { gain, src } = playing;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(0, ctx.currentTime, fall);
  for (const s of src) s.stop(ctx.currentTime + fall * 6);
  // Cut loose once it has faded, or the desk would hold on to every record ever played.
  src[0]!.onended = () => gain.disconnect();
  playing = null;
}
function playTrack(): void {
  lift(playing?.start !== undefined || position !== undefined ? .055 : .3);
  // Including any that were still on their way when something else was asked for.
  clearShelf();
  const id = wanted;
  const mine = ++asks;
  if (!id) return;
  void Promise.all([load(`music/${id}`), HOT.has(id) ? load(`music/${id}.heat`) : null]).then((buffers) => {
    if (mine !== asks || !buffers[0]) return;
    const gain = new GainNode(ctx!, { gain: 0 });
    const hot = new GainNode(ctx!, { gain: heat });
    // Read the current picture position *after* decoding. A late file or a
    // jump to the next line should never play the cue from the beginning.
    const seek = position;
    const at = seek === undefined ? Math.max(ctx!.currentTime + .03, restUntil) : ctx!.currentTime;
    gain.gain.setTargetAtTime(1, at, seek === undefined ? .2 : .022);
    gain.connect(music);
    hot.connect(gain);
    const src = buffers.flatMap((buffer, i) => {
      if (!buffer) return [];
      const s = new AudioBufferSourceNode(ctx!, { buffer, loop: seek === undefined, playbackRate: seek !== undefined && held ? 0 : rate });
      s.connect(i ? hot : gain);
      if (seek === undefined) s.start(at);
      else s.start(at, Math.min(buffer.duration, seek));
      return [s];
    });
    playing = { id, src, gain, hot, start: seek === undefined ? undefined : at - seek };
  });
}

export const STINGS = ['win', 'lose', 'enter', 'phase', 'thread', 'rest', 'found'] as const;
export type Sting = (typeof STINGS)[number];
/** A short flourish. With `rest`, the band stops for that many seconds; without, it plays on underneath. */
export function sting(id: Sting, rest = 0): void {
  if (!ctx) return;
  if (rest) {
    restUntil = ctx.currentTime + rest;
    // Losing is the gramophone running down.
    if (id === 'lose') for (const s of playing?.src ?? []) s.playbackRate.setTargetAtTime(0.2, ctx.currentTime, 0.45);
    wanted = '';
    asks++;
    lift(id === 'lose' ? 0.4 : 0.07);
  }
  const asked = ctx.currentTime;
  void load(`music/${id}`).then((buffer) => {
    // Late is worse than never.
    if (!buffer || ctx!.currentTime - asked > 0.6) return;
    const src = new AudioBufferSourceNode(ctx!, { buffer });
    const gain = new GainNode(ctx!, { gain: rest ? 1.15 : 0.85 });
    src.connect(gain).connect(music);
    src.onended = () => gain.disconnect();
    src.start(id === 'lose' ? ctx!.currentTime + 0.5 : 0);
  });
}

// ---- the place

let airWanted = '';
let blowing: { src: AudioBufferSourceNode; gain: GainNode; id: string } | null = null;
/** The noise a place makes when nothing is happening, and how much it rings. */
export function setAir(id: string): void {
  if (id === airWanted) return;
  airWanted = id;
  if (!ctx) return;
  const [seconds, wet] = ROOMS[id] ?? ROOMS.box!;
  echo.buffer = room(seconds);
  echoLevel.gain.setTargetAtTime(wet, ctx.currentTime, 0.1);
  if (blowing) {
    blowing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    const { src, gain } = blowing;
    src.stop(ctx.currentTime + 3);
    src.onended = () => gain.disconnect();
    blowing = null;
  }
  clearShelf();
  if (!id) return;
  void load(`air/${id}`).then((buffer) => {
    if (!buffer || airWanted !== id || blowing) return;
    const src = new AudioBufferSourceNode(ctx!, { buffer, loop: true });
    const gain = new GainNode(ctx!, { gain: 0 });
    gain.gain.setTargetAtTime(1, ctx!.currentTime, 0.8);
    src.connect(gain).connect(air);
    // Not always from the same creak.
    src.start(0, Math.random() * buffer.duration);
    blowing = { src, gain, id };
  });
}
function room(seconds: number): AudioBuffer {
  const n = Math.ceil(ctx!.sampleRate * seconds);
  const b = ctx!.createBuffer(2, n, ctx!.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let dull = 0;
    // Later echoes have lost their highs.
    for (let i = 0; i < n; i++) {
      const k = i / n;
      dull += (Math.random() * 2 - 1 - dull) * (0.75 - 0.6 * k);
      d[i] = dull * Math.exp(-5 * k);
    }
  }
  return b;
}

// ---- effects

export type Fx = keyof typeof FX;
export const has = (id: string): id is Fx => Object.hasOwn(FX, id);
type Spot = { x: number; y: number };
let heads: Spot[] = [];
/** Whose ears to hear with: everyone sitting at this screen. */
export const ears = (at: Spot[]): void => void (heads = at.map(({ x, y }) => ({ x, y })));

const lastTake = new Map<Fx, number>();
const lastTime = new Map<Fx, number>();
let busy = 0;
const FAR = 1500;
const CROWD = 28;

export function fx(id: Fx, o: { at?: Spot | undefined; gain?: number; rate?: number } = {}): void {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  // Ten hits in one frame are one loud hit, not ten.
  if (busy >= CROWD || now - (lastTime.get(id) ?? -1) < 0.04) return;
  let gain = o.gain ?? 1;
  let pan = 0;
  if (o.at && heads.length) {
    const { x, y } = o.at;
    const d = Math.min(...heads.map((h) => Math.hypot(h.x - x, h.y - y)));
    if (d > FAR) return;
    gain /= 1 + (d / 650) ** 2;
    const middle = heads.reduce((s, h) => s + px(h.x, h.y), 0) / heads.length;
    pan = Math.max(-0.75, Math.min(0.75, (px(x, y) - middle) / 900));
  }
  lastTime.set(id, now);
  void load('fx').then((buffer) => {
    if (!buffer || ctx!.currentTime - now > 0.15) return;
    const takes = FX[id];
    // Never the same take twice running, and never quite the same pitch.
    let i = Math.floor(Math.random() * takes.length);
    if (i === lastTake.get(id)) i = (i + 1) % takes.length;
    lastTake.set(id, i);
    const [from, length] = takes[i]!;
    const src = new AudioBufferSourceNode(ctx!, { buffer, playbackRate: (o.rate ?? 1) * (0.96 + Math.random() * 0.08) });
    const side = new StereoPannerNode(ctx!, { pan });
    src.connect(new GainNode(ctx!, { gain })).connect(side).connect(master);
    busy++;
    src.onended = () => {
      busy--;
      side.disconnect();
    };
    src.start(0, from, length);
  });
}

/** These are close sounds beside a voice, recorded for a much louder fight. */
const stageLevels: Partial<Record<Fx, number>> = {
  treadle: .32, match: .4, needle: .59, spark: .62, wind: .55, door: .65, page: .76, snap: .56,
  boing: .43, clock: .57, whoosh: .33, snare: .45, slam: .38, bonk: .48, pins: .45, hop: .57, step_soft: .6, step_wood: .56,
};
export function cue(name: string): void {
  const id = name === 'bell' ? 'toll' : name === 'paper' ? 'page' : name;
  if (has(id)) fx(id, { gain: stageLevels[id] ?? .9 });
}

/** For the screenshot script: what is on, and is it really running. */
export const audioState = () => ({
  state: ctx?.state, track: playing?.id, layers: playing?.src.length, seconds: playing?.src[0]?.buffer?.duration, heat, air: blowing?.id, speaking: !!speaking, heard: Object.fromEntries(lastTime),
});
