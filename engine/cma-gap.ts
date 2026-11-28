/**
 * Where a balance sheet's gap most likely is (CMA4, D-UX-46). For a year whose two sides differ, each single slip in one
 * typed figure that would close the gap exactly, found by its shape: the term-loan instalments due within 12 months
 * counted twice or left out of the term loans; the year's profit kept missing from the reserves or in them twice; a
 * figure on the wrong side; a figure counted twice; a figure typed in the wrong unit (zeros too many or too few, or in
 * thousands, lakh or crore); two digits swapped; and last, rounding, when the gap is no more than rounding can leave. Each is verified by summing both sides again with that slip undone, by
 * cma-check.ts's own lists of heads, and dropped unless they then match. Never applied: the figures stay as typed and
 * the year stays unbalanced until the borrower changes one; these only say where to look first.
 */
import DATA from './data/cma.json';
import { subtotalsCheck } from './cma-check';
import { HEADS, type HeadId } from './cma';

export type SlipKind = 'rounding' | 'dueTwice' | 'dueLeftOut' | 'profitLeftOut' | 'profitTwice' | 'side' | 'twice' | 'unit' | 'swap';
export interface Slip {
  kind: SlipKind;
  /** The figure to look at first; none for rounding. */
  head?: HeadId;
  /** The figure as typed, and what it would be for the sides to match (unit and swap). */
  typed?: number; would?: number;
  /** The amount the slip is about: the instalments due, the profit kept, the figure, or for rounding the unit. */
  amount: number;
  /** For a unit slip: the power of ten, positive when the figure typed is too small. */
  power?: number;
}
/** `whole` and `half`: what to look for on the audited balance sheet when no one figure explains it (a figure left out
 * or counted twice is the whole gap, one on the wrong side half of it); `nine`: the gap divides by 9, as two digits
 * swapped anywhere would leave. */
export interface Gap { assets: number; liabilities: number; diff: number; slips: Slip[]; whole: number; half: number; nine: boolean }

const III = HEADS.filter((h) => h.form === 'III' && h.id !== 'tlDue12').map((h) => h.id as HeadId);
const LIABILITY = new Set(III.slice(0, III.indexOf('netBlock' as HeadId)));
const POWERS: number[] = DATA.gap.powers;
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, 1e-9 * Math.max(Math.abs(a), Math.abs(b)));
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Two digits side by side swapped, each way that changes the figure and starts with no zero. */
function swaps(v: number): number[] {
  if (!Number.isInteger(v)) return [];
  const s = String(Math.abs(v)), out: number[] = [];
  for (let i = 0; i + 1 < s.length; i++) {
    if (s[i] === s[i + 1] || (i === 0 && s[1] === '0')) continue;
    out.push(Math.sign(v) * Number(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)));
  }
  return out;
}

/** The largest power of ten every figure on the balance sheet is a whole multiple of, up to a crore. */
function unitOf(f: Record<string, number>): number {
  let u = 1;
  while (u < 1e7 && III.every((h) => f[h] === 0 || Number.isInteger(f[h] / (u * 10)))) u *= 10;
  return III.every((h) => Number.isInteger(f[h] / u)) ? u : 0;
}

/** The slips that would each close this year's gap, most likely first; undefined while a head of the balance sheet is
 * missing or the sides match. `quasi` changes no side's total, so it is not asked. */
export function gapOf(f: Partial<Record<HeadId, number>>): Gap | undefined {
  const sides = subtotalsCheck(f);
  if (sides.assets === undefined || sides.liabilities === undefined) return undefined;
  const { assets, liabilities } = sides, diff = assets - liabilities;
  if (close(assets, liabilities)) return undefined;
  const g = f as Record<string, number>, slips: Slip[] = [];
  // Verified: the sides summed again, by cma-check.ts's lists, with the one figure changed.
  const matches = (change: Partial<Record<HeadId, number>>) => {
    const t = subtotalsCheck({ ...f, ...change });
    return t.assets !== undefined && close(t.assets, t.liabilities as number);
  };
  const heavier = (h: HeadId) => LIABILITY.has(h) === diff < 0;

  // The instalments due within 12 months are part of the term loans: counted again in the other current liabilities,
  // or left out of the term loans typed.
  if (g.tlDue12 > 0 && diff < 0 && g.otherCl >= g.tlDue12 && matches({ otherCl: g.otherCl - g.tlDue12 }))
    slips.push({ kind: 'dueTwice', head: 'otherCl', amount: g.tlDue12 });
  if (g.tlDue12 > 0 && diff > 0 && matches({ termLoans: g.termLoans + g.tlDue12 }))
    slips.push({ kind: 'dueLeftOut', head: 'termLoans', amount: g.tlDue12 });

  // The year's profit kept (net profit less drawings), from the year's own operating statement.
  const net = subtotalsCheck(f).netProfit;
  if (net !== undefined && num(g.drawings)) {
    const kept = net - g.drawings;
    if (!close(kept, 0) && matches({ reserves: g.reserves + kept })) slips.push({ kind: 'profitLeftOut', head: 'reserves', amount: kept });
    if (!close(kept, 0) && matches({ reserves: g.reserves - kept })) slips.push({ kind: 'profitTwice', head: 'reserves', amount: kept });
  }

  // A figure on the heavier side: on the wrong side moves it across (its side less it, the other more), counted twice
  // takes it out once.
  for (const h of III) if (heavier(h) && g[h] > 0 && matches({ [h]: -g[h] })) slips.push({ kind: 'side', head: h, amount: g[h] });
  for (const h of III) if (heavier(h) && g[h] > 0 && matches({ [h]: 0 })) slips.push({ kind: 'twice', head: h, amount: g[h] });

  // A figure in the wrong unit, or with two digits swapped: the figure it would be.
  for (const h of III) {
    if (g[h] === 0) continue;
    for (const p of POWERS) for (const power of [p, -p]) {
      const would = power > 0 ? g[h] * 10 ** power : g[h] / 10 ** -power;
      if (matches({ [h]: would })) slips.push({ kind: 'unit', head: h, typed: g[h], would, amount: g[h], power });
    }
  }
  for (const h of III) for (const would of swaps(g[h])) if (matches({ [h]: would })) slips.push({ kind: 'swap', head: h, typed: g[h], would, amount: g[h] });
  // Rounding, last: a figure rounded to the unit u is off by at most half of it, so the sides by at most half of u a
  // figure. Figures typed in round lakh can leave lakhs this way, so a slip that closes the gap exactly comes first.
  const u = unitOf(g), many = III.filter((h) => g[h] !== 0).length;
  if (u && Math.abs(diff) <= (many * u) / 2) slips.push({ kind: 'rounding', amount: u });
  const whole = Math.abs(diff);
  return { assets, liabilities, diff, slips, whole, half: whole / 2, nine: Number.isInteger(whole) && whole % 9 === 0 };
}
