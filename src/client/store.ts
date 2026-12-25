/** What this browser remembers. Some pages are not allowed any storage; then it lasts until the tab closes. */
const spare = new Map<string, string>();
export function recall(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? spare.get(key) ?? null;
  } catch {
    return spare.get(key) ?? null;
  }
}
export function remember(key: string, value: string): void {
  spare.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch { /* Kept in the spare map. */ }
}
