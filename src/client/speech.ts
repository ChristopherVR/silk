import { LINES, lineTicks } from '../sim/story.ts';
import { DT } from '../sim/types.ts';
import { hush, voice } from './audio.ts';

/** One voice at a time. Shows the words for as long as they are spoken, recording or not. */
export class Speech {
  current = '';
  private left = 0;
  private queue: string[] = [];

  /** Say it after whatever is being said, unless there is already a backlog. */
  say(id: string): void {
    if (!LINES[id]) return;
    if (!this.current) this.start(id);
    else if (this.queue.length < 2) this.queue.push(id);
  }
  /** Say it now, or fall silent for ''. */
  cut(id: string): void {
    this.queue = [];
    if (id) this.start(id);
    else if (this.current) this.stop();
  }
  private start(id: string): void {
    this.current = id;
    this.left = lineTicks(id) * DT + 0.25;
    // Recordings from packs are not in the ledger, so go by the recording itself.
    voice(id, (s) => {
      if (this.current === id) this.left = Math.max(this.left, s + 0.25);
    });
  }
  private stop(): void {
    this.current = '';
    hush();
  }
  update(dt: number): void {
    if (!this.current || (this.left -= dt) > 0) return;
    const next = this.queue.shift();
    if (next) this.start(next);
    else this.stop();
  }
}
