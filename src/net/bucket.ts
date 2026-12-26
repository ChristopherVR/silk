/**
 * An allowance that fills back up. Holds `most` and gains `rate` a second: a short burst is fine,
 * keeping it up is not. The time is passed in, so that nothing here needs a clock.
 */
export class Bucket {
  private left: number;
  private at = -1;
  private readonly rate: number;
  private readonly most: number;

  constructor(rate: number, most: number) {
    this.rate = rate;
    this.most = this.left = most;
  }

  /** Take `n` out if there is enough. */
  take(now: number, n = 1): boolean {
    if (this.at >= 0) this.left = Math.min(this.most, this.left + (Math.max(0, now - this.at) / 1000) * this.rate);
    this.at = now;
    if (this.left < n) return false;
    this.left -= n;
    return true;
  }

  /** Whether there is any left, without taking it. */
  has(now: number, n = 1): boolean {
    return this.at < 0 ? this.left >= n : this.left + (Math.max(0, now - this.at) / 1000) * this.rate >= n;
  }

  /** Nothing has been taken lately, so there is nothing to remember. */
  full(now: number): boolean {
    return this.at < 0 || this.left + ((now - this.at) / 1000) * this.rate >= this.most;
  }
}
