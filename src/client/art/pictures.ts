import { INK, type Ctx } from './ink.ts';

/**
 * Pictures that came in a pack, by `<pack>/<name>`. They are decoded before the game starts, so
 * drawing one is as immediate as drawing anything else. One that will not decode is simply not here,
 * and whatever wanted it falls back on a borrowed drawing.
 */
const pictures = new Map<string, HTMLImageElement>();
/** Enough for the biggest boss at full size, and small enough that a phone can hold a few. */
const MOST = 1024;

export async function addPicture(key: string, uri: string): Promise<boolean> {
  const img = new Image();
  img.src = uri;
  try {
    await img.decode();
  } catch {
    return false;
  }
  if (!img.naturalWidth || img.naturalWidth > MOST || img.naturalHeight > MOST) return false;
  pictures.set(key, img);
  return true;
}
export const hasPicture = (key: string | undefined): key is string => !!key && pictures.has(key);

/** Fit a picture in a w by h box whose bottom centre is x, y. */
export function drawPicture(c: Ctx, key: string, x: number, y: number, w: number, h: number): void {
  const img = pictures.get(key);
  if (!img) {
    c.fillStyle = INK;
    c.fillRect(x - w / 4, y - h / 2, w / 2, h / 2);
    return;
  }
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k];
  c.drawImage(img, x - iw / 2, y - ih, iw, ih);
}
