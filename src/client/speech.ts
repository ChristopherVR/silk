import { LINES, lineTicks } from '../sim/story.ts';
import { DT } from '../sim/types.ts';
import { hush, voice } from './audio.ts';

/** One voice at a time. Shows the words for as long as they are spoken, recording or not. */
export class Speech {
  current = '';
  private left = 0;
  private duration = 0;
  private queue: string[] = [];

  /** Progress through the spoken words, excluding the pause at the end. */
  get progress(): number {
    return this.duration ? Math.max(0, 1 - Math.max(0, this.left - 0.25) / this.duration) : 0;
  }

  /** Say it after whatever is being said, unless there is already a backlog. */
  say(id: string): void {
    if (!LINES[id]) return;
    if (!this.current) this.start(id);
    else if (this.queue.length < 2) this.queue.push(id);
  }
  /** Say it now, or fall silent for ''. */
  cut(id: string, offset = 0): void {
    this.queue = [];
    if (id) this.start(id, offset);
    else if (this.current) this.stop();
  }
  private start(id: string, offset = 0): void {
    this.current = id;
    this.duration = lineTicks(id) * DT;
    this.left = this.duration - offset + 0.25;
    // Recordings from packs are not in the ledger, so go by the recording itself.
    voice(id, (s) => {
      if (this.current === id && s + 0.25 > this.left) {
        this.duration = s + offset;
        this.left = s + 0.25;
      }
    }, offset);
  }
  private stop(): void {
    this.current = '';
    this.duration = 0;
    hush();
  }
  update(dt: number): void {
    if (!this.current || (this.left -= dt) > 0) return;
    const next = this.queue.shift();
    if (next) this.start(next);
    else this.stop();
  }
}
