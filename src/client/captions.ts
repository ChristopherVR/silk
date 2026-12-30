/** Break a long line of speech into short phrases for the space between
 * two thumbs. Prefer a full stop or comma close to a balanced break, and
 * never cut a word in two. The recording has a duration but no word marks. */
export function phrases(text: string, limit: number) {
  const parts: { at: number; text: string }[] = [];
  let start = 0;
  while (text.length - start > limit) {
    const left = text.length - start;
    const aim = left / Math.ceil(left / limit);
    let best = Infinity, end = -1;
    for (let i = text.indexOf(' ', start + 1); i > start && i - start <= limit; i = text.indexOf(' ', i + 1)) {
      const short = i - start < aim * 0.55 || text.length - i < 12;
      const punctuation = short ? 0 : /[.!?…]/.test(text[i - 1]!) ? 18 : /[,—]/.test(text[i - 1]!) ? 13 : 0;
      const cost = Math.abs(i - start - aim) - punctuation;
      if (cost < best) {
        best = cost;
        end = i;
      }
    }
    if (end < 0) end = text.indexOf(' ', start + 1);
    if (end < 0) break;
    parts.push({ at: start / text.length, text: text.slice(start, end) });
    start = end + 1;
  }
  parts.push({ at: start / Math.max(1, text.length), text: text.slice(start) });
  return parts;
}
