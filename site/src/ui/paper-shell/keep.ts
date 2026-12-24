/**
 * A preview's own keep (PAPER1): its drafts sit under `preview:` keys in this browser, so a preview never reads or
 * writes what the live tool keeps. The one file of the shell that touches the browser's storage.
 */
const name = (key: string) => `preview:${key}`;

export const keep = {
  read<T>(key: string): T | undefined {
    try { const raw = localStorage.getItem(name(key)); return raw === null ? undefined : (JSON.parse(raw) as T); } catch { return undefined; }
  },
  write(key: string, value: unknown) { try { localStorage.setItem(name(key), JSON.stringify(value)); } catch { /* a full or closed store keeps nothing */ } },
  drop(key: string) { try { localStorage.removeItem(name(key)); } catch { /* nothing to drop */ } },
};
