/**
 * Security for the loans (REPORT37-W3): the primary security, which is what the loan itself buys (PR-13), and the
 * collateral beyond it (PR-15). Pure, no DOM. A property's realisable value stays in engine/data/ratios.json; each paper
 * security's counted share is in engine/data/security.json, with its source. Every total is worked twice.
 */
import DATA from './data/security.json';
import { inPaise, money } from './util';

/** Securities a lender can turn into money on paper alone. Property is typed apart (`ReportInput.collateral`). */
export const PAPER_KINDS = ['deposit', 'insurance', 'savings', 'goldBond'] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];
export type PaperSecurities = Partial<Record<PaperKind, number>>;
export interface PaperRule { id: PaperKind; label: string; valueLabel: string; countedPct: number; source: string; date: string; sure: string }
export const PAPER_RULES = DATA.kinds as PaperRule[];
export const paperRule = (id: PaperKind): PaperRule => PAPER_RULES.find((k) => k.id === id) as PaperRule;

export interface CountedLine { id: PaperKind; label: string; value: number; counted: number }
export interface Counted { lines: CountedLine[]; value: number; counted: number }
/** Each paper security's value and the part the security cover counts; undefined when the two workings part. */
export function countedPapers(p: PaperSecurities | undefined): Counted | undefined {
  const lines = PAPER_KINDS.flatMap((id): CountedLine[] => {
    const v = p?.[id];
    if (!(typeof v === 'number' && Number.isFinite(v) && v > 0)) return [];
    const k = paperRule(id);
    return [{ id, label: k.label, value: v, counted: (v * k.countedPct) / 100 }];
  });
  const value = lines.reduce((t, l) => t + l.value, 0), counted = lines.reduce((t, l) => t + l.counted, 0);
  // Again from the other side: the value less what each kind's margin leaves out.
  const again = value - lines.reduce((t, l) => t + l.value * (1 - paperRule(l.id).countedPct / 100), 0);
  return money(counted, again) ? { lines, value, counted } : undefined;
}

export type PrimaryId = 'land' | 'building' | 'machinery' | 'vehicles' | 'fittings' | 'stocks';
/** `civil` is mortgaged, `movable` hypothecated; stock and book debts secure the working-capital limit. */
export interface PrimaryLine { id: PrimaryId; group: 'civil' | 'movable' | 'current'; amount?: number }
export interface Primary { lines: PrimaryLine[]; civil: number; movable: number; total: number; /** Civil's part of the two, %. */ civilPct: number }
export interface PrimaryAsk {
  cost: Partial<Record<string, number>>;
  /** Of the machinery's cost, what buys commercial vehicles, ₹. */
  vehicles?: number;
  wcLimit?: number;
}
/** The assets the loan buys, split into what is mortgaged and what is hypothecated. Contingency and the preliminary
 * expenses buy no asset yet, so they are left out. Undefined while nothing is typed, or when the workings part. */
export function primarySecurity(a: PrimaryAsk): Primary | undefined {
  const of = (k: string) => { const v = a.cost[k]; return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0; };
  const plant = of('machinery'), vehicles = Math.min(plant, Math.max(0, a.vehicles ?? 0));
  const all: PrimaryLine[] = [
    { id: 'land', group: 'civil', amount: of('land') }, { id: 'building', group: 'civil', amount: of('building') },
    { id: 'machinery', group: 'movable', amount: plant - vehicles }, { id: 'vehicles', group: 'movable', amount: vehicles },
    { id: 'fittings', group: 'movable', amount: of('furniture') + of('otherAssets') },
  ];
  const lines = all.filter((l) => (l.amount ?? 0) > 0);
  if ((a.wcLimit ?? 0) > 0.5) lines.push({ id: 'stocks', group: 'current' });
  if (!lines.length) return undefined;
  const sum = (g: PrimaryLine['group']) => lines.filter((l) => l.group === g).reduce((t, l) => t + (l.amount ?? 0), 0);
  const civil = sum('civil'), movable = sum('movable'), total = civil + movable;
  if (!money(total, inPaise(['land', 'building', 'machinery', 'furniture', 'otherAssets'].map(of)))) return undefined;
  return { lines, civil, movable, total, civilPct: total > 0 ? (civil / total) * 100 : 0 };
}
