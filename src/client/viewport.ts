/** The full pad reaches 250 px in from the side and 278 px up. Shrink the
 * default layout on short screens while honouring a larger custom layout. */
export function thumbScale(width: number, height: number, preference: number): number {
  const scale = Math.min(1, Math.max(0.8, Math.min(width / 394, height / 364)));
  return Math.max(0.7, preference * scale);
}

/** The vertical space available for a keeper and the party on touch screens.
 * Reserve a steady strip for speech so individual phrases don't move the camera.
 * On short upright phones subtitles sit below the keeper meter. On taller
 * ones they sit just above the controls. See the touch rules in style.css. */
export function fightFrame(width: number, height: number, seats: number, preference: number) {
  const upright = width <= 520 && height >= width;
  const short = height <= 760;
  const size = thumbScale(width, height, preference);
  const top = upright
    ? short ? (seats >= 3 ? 231 : 184) : (seats >= 3 ? 246 : 182)
    : 70;
  const bottom = upright
    ? Math.min(height * 0.37, 248 * size) + (short ? 0 : 100)
    : 70;
  return { height: Math.max(132, height - top - bottom), offset: (top - bottom) / 2 };
}
