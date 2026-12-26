/**
 * How the game's messages travel between two browsers, down a data channel or through the relay.
 * One byte says what the rest is, and the rest is text, squeezed if it is long. The relay only ever
 * looks at that byte. Through the relay, a host's frames also start with whose they are (4 bytes).
 */
export const Frame = {
  /** Squeezed. Otherwise plain text. */
  Zip: 1,
  /** Late is worse than never: whoever is carrying it may drop it. */
  Loose: 2,
} as const;

/** The most either side will take in one go, before and after unsqueezing. */
export const FROM_GUEST = { frame: 16_000, text: 32_000, frames: 400, bytes: 220_000 } as const;
export const FROM_HOST = { frame: 128_000, text: 1_000_000, frames: 150, bytes: 1_500_000 } as const;
/** `frames` and `bytes` are a second, and twice that in a burst. */
export type Limits = { readonly frame: number; readonly text: number; readonly frames: number; readonly bytes: number };

/** Below this, squeezing costs more than it saves. */
const WORTH = 700;

export async function pack(text: string, loose = false): Promise<Uint8Array<ArrayBuffer>> {
  const flag = loose ? Frame.Loose : 0;
  const plain = new TextEncoder().encode(text);
  const zip = plain.length >= WORTH;
  const body = zip ? new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) : plain;
  const out = new Uint8Array(body.length + 1);
  out[0] = flag | (zip ? Frame.Zip : 0);
  out.set(body, 1);
  return out;
}

/** The text in a frame, or null if it is broken or too big. Stops unsqueezing as soon as it is too big, since a few bytes can hold a great many. */
export async function unpack(frame: Uint8Array<ArrayBuffer>, most: Limits): Promise<string | null> {
  if (frame.length < 2 || frame.length > most.frame) return null;
  const body = frame.subarray(1);
  if (!(frame[0]! & Frame.Zip)) return new TextDecoder().decode(body);
  const reader = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const [text, words] = [new TextDecoder(), [] as string[]];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return words.join('') + text.decode();
      if ((size += value.length) > most.text) {
        void reader.cancel().catch(() => {});
        return null;
      }
      words.push(text.decode(value, { stream: true }));
    }
  } catch {
    return null;
  }
}
