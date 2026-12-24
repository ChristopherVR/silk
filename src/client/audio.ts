import type { GameEvent } from '../sim/types.ts';
import { onSettings, settings } from './settings.ts';

/**
 * Effects are synthesised here. Voices and music are recordings made by tools/audio and served
 * from public/audio; a missing file is simply silent.
 */
let ctx: AudioContext | null = null;
let master: GainNode;
let voices: GainNode;
let music: GainNode;
let noise: AudioBuffer;
let muted = false;

/** Browsers only allow audio after a click, so call this from one. */
export function startAudio(): void {
  if (ctx) return void ctx.resume();
  ctx = new AudioContext();
  const out = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 4 });
  out.connect(ctx.destination);
  master = ctx.createGain();
  // A gramophone horn for the effects: no deep bass, no sparkle.
  master.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 130 })).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 5200 })).connect(out);
  voices = ctx.createGain();
  voices.connect(out);
  music = ctx.createGain();
  music.connect(out);
  levels();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const id of ['win', 'lose']) void load(`music/${id}`);
  if (wanted) playTrack();
}

function levels(): void {
  if (!ctx) return;
  const at = ctx.currentTime;
  const on = muted ? 0 : 1;
  master.gain.setTargetAtTime(on * settings.effects * 0.7, at, 0.03);
  voices.gain.setTargetAtTime(on * settings.voice * 1.1, at, 0.03);
  // The band plays softer while someone is talking.
  music.gain.setTargetAtTime(on * settings.music * (speaking ? 0.32 : 0.75), at, 0.18);
}
onSettings(levels);
document.addEventListener('visibilitychange', () => void (document.hidden ? ctx?.suspend() : ctx?.resume()));

export function toggleMute(): boolean {
  muted = !muted;
  levels();
  return muted;
}

// ---- recordings

const loaded = new Map<string, Promise<AudioBuffer | null>>();
function load(path: string): Promise<AudioBuffer | null> {
  let p = loaded.get(path);
  if (!p) {
    p = fetch(`/audio/${path}.opus`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => ctx!.decodeAudioData(b)).catch(() => null);
    loaded.set(path, p);
  }
  return p;
}

let speaking: AudioBufferSourceNode | null = null;
let turn = 0;
export function voice(id: string): void {
  hush();
  if (!ctx) return;
  const mine = ++turn;
  void load(`voice/${id}`).then((buffer) => {
    if (!buffer || mine !== turn) return;
    speaking = new AudioBufferSourceNode(ctx!, { buffer });
    speaking.connect(voices);
    speaking.start();
    levels();
  });
}
export function hush(): void {
  turn++;
  speaking?.stop();
  speaking = null;
  levels();
}

let wanted = '';
let rate = 1;
/** The band waits for a sting to finish. */
let restUntil = 0;
let playing: { id: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
/** Which record is on. `speed` nudges the turntable: a boss in its last phase plays a little sharp. */
export function setTrack(id: string, speed = 1): void {
  if (id !== wanted) {
    wanted = id;
    rate = speed;
    if (ctx) playTrack();
  } else if (speed !== rate) {
    rate = speed;
    if (ctx) playing?.src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.4);
  }
}
function playTrack(): void {
  if (playing) {
    const { gain, src, id } = playing;
    gain.gain.setTargetAtTime(0, ctx!.currentTime, 0.25);
    src.stop(ctx!.currentTime + 1.4);
    // Decoded music is big, so keep only what is on.
    if (id !== wanted) loaded.delete(`music/${id}`);
    playing = null;
  }
  const id = wanted;
  if (!id) return;
  void load(`music/${id}`).then((buffer) => {
    if (!buffer || wanted !== id || playing) return;
    const src = new AudioBufferSourceNode(ctx!, { buffer, loop: true, playbackRate: rate });
    const gain = new GainNode(ctx!, { gain: 0 });
    const at = Math.max(ctx!.currentTime, restUntil);
    gain.gain.setTargetAtTime(1, at, 0.15);
    src.connect(gain).connect(music);
    src.start(at);
    playing = { id, src, gain };
  });
}
/** A short flourish, with the band stopped for it. */
export function sting(id: 'win' | 'lose'): void {
  if (!ctx) return;
  restUntil = ctx.currentTime + 5;
  if (playing) {
    playing.src.stop(ctx.currentTime + 0.25);
    playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    playing = null;
    wanted = '';
  }
  void load(`music/${id}`).then((buffer) => {
    if (!buffer) return;
    const src = new AudioBufferSourceNode(ctx!, { buffer });
    src.connect(music);
    src.start();
  });
}
/** For the screenshot script: what is on, and is it really running. */
export const audioState = () => ({ state: ctx?.state, track: playing?.id, seconds: playing?.src.buffer?.duration, speaking: !!speaking });

// ---- effects

function tone(type: OscillatorType, from: number, to: number, dur: number, gain: number, at = 0, out: AudioNode = master): void {
  const t = ctx!.currentTime + at;
  const o = new OscillatorNode(ctx!, { type, frequency: from });
  const g = new GainNode(ctx!, { gain: 0 });
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hiss(freq: number, q: number, dur: number, gain: number, at = 0, out: AudioNode = master): void {
  const t = ctx!.currentTime + at;
  const s = new AudioBufferSourceNode(ctx!, { buffer: noise, loop: true });
  const f = new BiquadFilterNode(ctx!, { type: 'bandpass', frequency: freq, Q: q });
  const g = new GainNode(ctx!, { gain });
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur);
}

export function playEvent(e: GameEvent): void {
  if (!ctx) return;
  switch (e.e) {
    case 'swing': return hiss(e.big ? 700 : 1500, 1.4, e.big ? 0.2 : 0.11, 0.35);
    case 'hit':
      tone('square', e.big ? 190 : 270, 70, 0.1, 0.22);
      return hiss(e.big ? 900 : 1900, 0.8, 0.08, 0.5);
    case 'ouch':
      tone('sawtooth', 420, 110, 0.22, 0.28);
      return hiss(500, 0.7, 0.14, 0.5);
    case 'parry':
      tone('triangle', 880, 1760, 0.16, 0.4);
      return tone('triangle', 1320, 2640, 0.24, 0.3, 0.05);
    case 'slip': return [988, 1319, 1976].forEach((f, i) => tone('triangle', f, f * 1.02, 0.18, 0.28, i * 0.035));
    case 'cast':
      hiss(2600, 2, 0.14, 0.3);
      return e.caught ? tone('triangle', 330, 880, 0.14, 0.3, 0.05) : undefined;
    case 'launch': return tone('sine', 240, 980, 0.22, 0.32);
    case 'splat': tone('square', 160, 60, 0.12, 0.25); return hiss(600, 0.7, 0.12, 0.5);
    case 'wound': return tone('triangle', 660, 1320, 0.14, 0.3);
    case 'grand': [262, 392, 523, 784].forEach((f, i) => tone('sawtooth', f, f * 1.5, 0.4, 0.16, i * 0.05)); return hiss(900, 0.6, 0.4, 0.5);
    case 'evade': return tone('sine', 600, 1100, 0.09, 0.12);
    case 'dodge': return tone('sine', 260, 560, 0.16, 0.2);
    case 'heal': return [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.2, 0.25, i * 0.07));
    case 'special': return tone('sawtooth', 300, 1400, 0.24, 0.22);
    case 'down': return tone('triangle', 520, 60, 0.8, 0.4);
    case 'revived':
    case 'levelup': return [392, 523, 659, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.26, i * 0.08));
    case 'slam':
      tone('sine', 170, 40, 0.5, 0.9);
      return hiss(240, 0.6, 0.35, 0.9);
    case 'bonk': return tone('sine', 900, 140, 0.4, 0.5);
    case 'break': return [220, 330, 440].forEach((f) => tone('square', f, f * 0.5, 0.5, 0.14));
    case 'roar':
      tone('sawtooth', 130, 60, 1, 0.5);
      return hiss(420, 1.2, 0.9, 0.6);
    case 'pins': return [0, 1, 2].forEach((i) => tone('triangle', 1500 + i * 300, 900, 0.08, 0.16, i * 0.03));
    case 'whoosh': return hiss(420, 1, 0.7, 0.5);
    case 'poof': return hiss(800, 0.5, 0.25, 0.5);
    case 'snare': return tone('triangle', 200, 210, 0.3, 0.4);
    case 'pickup': return tone('square', 900, 1400, 0.12, 0.14);
    case 'rest': return [392, 494, 587, 784].forEach((f, i) => tone('sine', f, f, 0.6, 0.2, i * 0.12));
    case 'wipe': return sting('lose');
    case 'victory': return sting('win');
    case 'fight': return [0, 0.09, 0.18, 0.4].forEach((at) => hiss(1500, 0.9, 0.09, 0.5, at));
    case 'boom':
      tone('sine', 210, 50, 0.3, 0.6);
      return hiss(500, 0.6, 0.22, 0.6);
    case 'pop': return tone('sine', 500, 1500, 0.07, 0.25);
    case 'clank': return tone('square', 1500, 1150, 0.08, 0.14);
    case 'snap': return [1900, 1300].forEach((f, i) => tone('triangle', f, f * 0.4, 0.14, 0.35, i * 0.04));
    case 'lever': return [320, 210, 440].forEach((f, i) => tone('square', f, f * 0.8, 0.09, 0.2, i * 0.12));
    case 'reveal': case 'chest': return [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.3, 0.24, i * 0.07));
    case 'pinned': return [0, 0.07, 0.14].forEach((at) => tone('triangle', 1200, 500, 0.07, 0.3, at));
    case 'freed': return tone('triangle', 300, 1200, 0.18, 0.3);
    case 'use': return tone('sine', 420, 840, 0.18, 0.3);
    case 'shoot': return tone('triangle', 900, 420, 0.09, 0.22);
    case 'loot': return [784, 988].forEach((f, i) => tone('triangle', f, f, 0.16, 0.2, i * 0.08));
    case 'zone': return hiss(700, 0.5, 0.5, 0.3);
    default: return;
  }
}
