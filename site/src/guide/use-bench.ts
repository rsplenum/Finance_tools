/**
 * What every loan-route calculator keeps (AIO1): the case as typed, whether it has changed, the table row it stands on,
 * and the address that holds it. Each answer is an amount, a number inside its range, or one of a few choices; an address
 * that does not read as its kind is left out.
 */
import { useState } from 'preact/hooks';
import { inr } from '../../../engine/util';
import { read, num } from './calc-parts';
import { useSnap, useQuery } from './workbench';

export type Kind = 'amount' | { min: number; max: number } | readonly string[];
export type Case<K extends string> = Record<K, string | number>;
export interface SnapRow { key: string; set: Record<string, number | string> }

const shown = (kind: Kind, v: string | number) => (kind === 'amount' && String(v).trim() !== '' ? inr(Number(v)) : String(v));

export function useBench<K extends string>(start: Case<K>, kinds: Record<K, Kind>, rows: SnapRow[], rowOf?: (s: Record<K, string>) => string | undefined) {
  const keys = Object.keys(kinds) as K[];
  const first = Object.fromEntries(keys.map((k) => [k, shown(kinds[k], start[k])])) as Record<K, string>;
  const [s, setS] = useState<Record<K, string>>(first);
  const put = (k: K) => (v: string | number) => setS((o) => ({ ...o, [k]: String(v) }));
  const over = (set: Record<string, string | number>) => Object.fromEntries(keys.filter((k) => k in set).map((k) => [k, shown(kinds[k], set[k])])) as Partial<Record<K, string>>;
  const alike = (k: K, v: string) => (kinds[k] === 'amount' ? read(s[k]) !== undefined && read(s[k]) === read(v) : s[k] === v);
  const on = rowOf ? rowOf(s) : rows.find((r) => Object.entries(over(r.set)).every(([k, v]) => alike(k as K, v as string)))?.key;
  useSnap(on, (set) => setS((o) => ({ ...o, ...over(set) })));
  const moved = keys.filter((k) => !alike(k, first[k]));
  const plain = (k: K) => (kinds[k] === 'amount' ? String(read(s[k]) ?? '') : s[k]);
  useQuery(new URLSearchParams(moved.map((k) => [k, plain(k)] as [string, string]).filter(([, v]) => v)).toString(), (q) => setS((o) => {
    const n = { ...o };
    for (const k of keys) {
      const v = q.get(k), kind = kinds[k];
      if (v === null) continue;
      if (kind === 'amount') { const a = read(v); if (a !== undefined) n[k] = inr(a); }
      else if (Array.isArray(kind)) { if (kind.includes(v)) n[k] = v; }
      else { const x = num(v), r = kind as { min: number; max: number }; if (x !== undefined && x >= r.min && x <= r.max) n[k] = String(x); }
    }
    return n;
  }));
  return { s, put, changed: moved.length > 0, reset: () => setS(first) };
}

/** The project report's address on a guide's case, with the figures that differ from it as plain digits (site/src/report/carry.ts reads it). */
export function handoff(id: string, base: Record<string, string | number>, now: Record<string, string | number>): string {
  const q = new URLSearchParams(Object.keys(now).filter((k) => String(now[k]) !== String(base[k])).map((k) => [k, String(now[k])]));
  return `/project-report/?example=guide-${id}${q.size ? `&${q}` : ''}`;
}
