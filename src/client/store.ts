/**
 * What this browser remembers. Private windows and some embedded pages refuse storage outright, and
 * the game should still play there: it just starts afresh next time.
 */
const spare = new Map<string, string>();

export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key) ?? spare.get(key) ?? null;
    } catch {
      return spare.get(key) ?? null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
      spare.delete(key);
    } catch {
      spare.set(key, value);
    }
  },
  drop(key: string): void {
    spare.delete(key);
    try {
      localStorage.removeItem(key);
    } catch { /* It was never kept. */ }
  },
};

/** Packs carry pictures and music, which is more than localStorage will hold. One list, one key. */
const open = () => new Promise<IDBDatabase>((yes, no) => {
  const r = indexedDB.open('silk', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('packs');
  r.onsuccess = () => yes(r.result);
  r.onerror = r.onblocked = () => no(r.error);
});
export async function readBig(key: string): Promise<unknown> {
  const db = await open();
  try {
    return await new Promise((yes, no) => {
      const r = db.transaction('packs').objectStore('packs').get(key);
      r.onsuccess = () => yes(r.result);
      r.onerror = () => no(r.error);
    });
  } finally {
    db.close();
  }
}
export async function writeBig(key: string, value: unknown): Promise<void> {
  const db = await open();
  try {
    await new Promise<void>((yes, no) => {
      const t = db.transaction('packs', 'readwrite');
      t.objectStore('packs').put(value, key);
      t.oncomplete = () => yes();
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally {
    db.close();
  }
}
