/**
 * What the preview keeps between visits, through the shell's `keep` alone (its keys carry the `preview:` prefix, so the
 * live tool's draft, marks, mode and cover are never read or written here). The draft waits on the live tool's own
 * "Where you left off" card (`useHeld`, `Resume`), as `useKept` makes it wait there.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { keep } from '../../ui/paper-shell';
import type { Held } from '../../fields';

export const KEYS = { draft: 'eligibility:draft', marks: 'eligibility:marks', way: 'eligibility:way', cover: 'eligibility:cover' } as const;

/** The state kept as it changes: read once on opening; a draft that holds something waits for "Carry on". `ok` turns away
 * a kept value this version cannot read. */
export function useKeepDraft<T>(key: string, s: T, set: (s: T) => void, blank: T, ok: (x: unknown) => boolean, held?: Held) {
  const ready = useRef(false), empty = JSON.stringify(blank);
  useEffect(() => {
    const got = keep.read<T>(key);
    if (got !== undefined && !ok(got)) keep.drop(key);
    else if (got !== undefined) {
      if (held && JSON.stringify(got) !== empty) held.add(key, got, () => set(got), () => keep.drop(key));
      else set(got);
    }
    ready.current = true;
  }, []);
  useLayoutEffect(() => {
    if (!ready.current) return;
    const blankNow = JSON.stringify(s) === empty;
    if (held?.has(key)) { if (blankNow) return; held.release(key); }
    if (blankNow) keep.drop(key); else keep.write(key, s);
  }, [s]);
}

/** One small value kept as it is set (the way of asking, the cover): read on opening, written on every change. */
export function useKeepValue<T>(key: string, blank: T, ok: (x: unknown) => boolean): [T, (f: T | ((v: T) => T)) => void] {
  const [v, setV] = useState<T>(blank), ready = useRef(false), none = JSON.stringify(blank);
  // The write comes first, so the opening pass (not ready yet) never wipes what the read below is about to bring back.
  useEffect(() => { if (!ready.current) return; if (JSON.stringify(v) === none) keep.drop(key); else keep.write(key, v); }, [v]);
  useEffect(() => { const got = keep.read<T>(key); if (got !== undefined && ok(got)) setV(got); ready.current = true; }, []);
  return [v, setV];
}
