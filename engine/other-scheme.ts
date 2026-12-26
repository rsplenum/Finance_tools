/**
 * The other schemes (REPORT37-W3, PR-05): ODOP, CM Yuva Udyami, Stand-Up India, AIF, a State's MSME capital subsidy, and one
 * the reader names. Pure, no DOM; what each gives is in engine/data/schemes-other.json, dated and marked. The subsidy is
 * worked twice, and withheld when the two workings part.
 */
import DATA from './data/schemes-other.json';
import { money } from './util';

export type OtherSchemeId = 'odop' | 'cmYuva' | 'standUp' | 'aif' | 'state' | 'custom';
/** `upTo`: the project cost this tier runs to; the subsidy its share of the cost, never under `least` nor over `most`. */
export interface Tier { upTo?: number; pct: number; least?: number; most?: number }
export interface OtherScheme {
  id: OtherSchemeId; label: string; short: string; says: string; note?: string;
  subsidy: 'tiers' | 'typed' | 'none'; tiers?: Tier[]; paper: string; source: string; sure: string; read?: string; date: string;
  /** The loan the scheme takes, ₹, and the most of the project cost it may be, %. */
  loanLeast?: number; loanMost?: number; shareMost?: number;
}
export const OTHER_SCHEMES = DATA.schemes as OtherScheme[];
export const OTHER_BASE = DATA.base;
export const otherScheme = (id: string | undefined): OtherScheme | undefined => OTHER_SCHEMES.find((s) => s.id === id);

export interface OtherAsk { id: OtherSchemeId; cost: Partial<Record<string, number>>; pct?: number; cap?: number }
/** `held`: the scheme's most is what set the subsidy. */
export interface OtherSubsidy { base: number; subsidy: number; pct?: number; held?: boolean }
/** The tiers again from their corners: a straight line between each pair, so no tier's rule is read twice the same way. */
function byCorners(tiers: Tier[], cost: number): number {
  const at = (t: Tier, v: number) => Math.min(t.most ?? Infinity, Math.max(t.least ?? 0, (t.pct * v) / 100));
  const cuts = [0, ...tiers.flatMap((t) => [t.upTo, t.least && (t.least * 100) / t.pct, t.most && (t.most * 100) / t.pct]).filter((v): v is number => !!v)].sort((a, b) => a - b);
  const tierOf = (v: number) => tiers.find((t) => t.upTo === undefined || v <= t.upTo) as Tier;
  const hi = cuts.find((v) => v >= cost), lo = [...cuts].reverse().find((v) => v < cost) ?? 0;
  if (hi === undefined) return at(tiers[tiers.length - 1], cost);
  // Both ends read on the tier that holds the stretch, as the rule may step between two tiers.
  const t = tierOf((lo + hi) / 2), a = at(t, lo), b = at(t, hi);
  return hi === lo ? b : a + ((b - a) * (cost - lo)) / (hi - lo);
}
/** The capital subsidy of a scheme on these costs; undefined while its share or the cost is not known, or it gives none. */
export function otherSubsidy(a: OtherAsk): OtherSubsidy | undefined {
  const s = otherScheme(a.id);
  if (!s || s.subsidy === 'none') return undefined;
  const base = Object.entries(a.cost).reduce((t, [k, v]) => t + (k !== 'land' && k !== 'preliminary' && typeof v === 'number' && v > 0 ? v : 0), 0);
  if (!(base > 0)) return undefined;
  if (s.subsidy === 'typed') {
    if (!(a.pct !== undefined && a.pct > 0 && a.pct <= 100)) return undefined;
    const cap = a.cap !== undefined && a.cap > 0 ? a.cap : Infinity, worked = (a.pct / 100) * base, held = worked > cap, subsidy = held ? cap : worked;
    // Again as the cost the most is reached at: past it, the cap; before it, the cost less the share left over.
    const again = base > (cap * 100) / a.pct ? cap : base - (base * (100 - a.pct)) / 100;
    return money(subsidy, again) ? { base, subsidy, pct: a.pct, held } : undefined;
  }
  const t = (s.tiers as Tier[]).find((k) => k.upTo === undefined || base <= k.upTo) as Tier, share = (t.pct / 100) * base;
  const subsidy = Math.min(t.most ?? Infinity, Math.max(t.least ?? 0, share));
  return money(subsidy, byCorners(s.tiers as Tier[], base)) ? { base, subsidy, pct: t.pct, held: subsidy !== share } : undefined;
}
/** Where the loan sits outside the scheme's own limits: flagged, never stopped. `share`: the loan's part of the project cost, %. */
export type SchemeFlag = { kind: 'least' | 'most'; at: number } | { kind: 'share'; at: number; is: number };
export function schemeFlags(id: OtherSchemeId | undefined, loan?: number, cost?: number): SchemeFlag[] {
  const s = otherScheme(id), out: SchemeFlag[] = [];
  if (!s || !(loan !== undefined && loan > 0)) return out;
  // The scheme says "above" the least and "up to" the most.
  if (s.loanLeast && loan <= s.loanLeast) out.push({ kind: 'least', at: s.loanLeast });
  if (s.loanMost && loan > s.loanMost) out.push({ kind: 'most', at: s.loanMost });
  if (s.shareMost && cost && loan * 100 > s.shareMost * cost + 0.5) out.push({ kind: 'share', at: s.shareMost, is: (loan / cost) * 100 });
  return out;
}
