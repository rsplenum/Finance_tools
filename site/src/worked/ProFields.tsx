/**
 * The way in use, Simple or Professional, kept on the device beside the tool's answers (ledger UX-20.4b), so Professional
 * stays on from one head to the next and from one visit to the next. Every tool that has the pill reads it here. Read
 * after the page wakes: the server draws Simple.
 *
 * MODE2b: the panel of extra fields under each question (MODE1) is gone; since MODE3 to MODE2 each tool is one form in
 * heads, where Professional shows its assumed boxes in place (`worked/Assumed.tsx`), so nothing drew the panel.
 */
import { useEffect, useState } from 'preact/hooks';

export function useProWay(tool: string): [boolean, (on: boolean) => void] {
  const [on, set] = useState(false), key = `way:${tool}`;
  useEffect(() => { try { if (localStorage.getItem(key) === 'pro') set(true); } catch { /* the way is a convenience */ } }, []);
  return [on, (v) => { set(v); try { if (v) localStorage.setItem(key, 'pro'); else localStorage.removeItem(key); } catch { /* as above */ } }];
}
