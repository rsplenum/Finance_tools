/**
 * The going rate suggested for a new business loan (PR-09) and the loan's share of the cost of project beside the share
 * banks usually lend (PR-10), D-POL-89. Both are guidance: the rate fills an empty box and is typed over; the share warns
 * and never blocks. The figures live in engine/data/report.json (`goingRate`, `loanShare`), the repo rate in its one home, engine/repo-rate.ts.
 */
import DATA from './data/report.json';
import { PMEGP, PMFME, type Category } from './report';
import { REPO, overRepo } from './repo-rate';

/** RBI's repo rate plus the average spread on banks' new MSME loans, % a year. */
export const GOING_RATE = { ...DATA.goingRate, repoPct: REPO.pct, source: `${REPO.source}; ${DATA.goingRate.source.replace(/^The repo rate: repo-rate\.json; /, '')}`, pct: overRepo(DATA.goingRate.spreadPoints) };
export const LOAN_SHARE = DATA.loanShare;

/** Who the usual share is read for: a scheme's own rule, else the kind of business. */
export type ShareFor = 'pmegp' | 'pmfme' | 'farm' | 'trading' | 'msme';
export interface ShareAsk {
  /** The cost of project so far and every loan that pays for it, ₹. */
  cost: number; loan: number; of: ShareFor; category?: Category;
  /** The bank's required margin, % of the cost, when the borrower knows it: it takes the usual share's place. */
  marginPct?: number;
}
export interface LoanShare {
  pct: number; /** The usual share, % of the cost: from and up to. */ from: number; to: number; typed: boolean;
  /** The most the usual share would lend on this cost, and what the loan asked is above it (0 when within). */
  usual: number; over: number;
}
/** A dairy or poultry farm, read from the words the borrower gave the activity; a shop that sells milk is not one. */
export const isFarm = (activity: string): boolean => new RegExp(`\\b(${LOAN_SHARE.farmWords.join('|')})`, 'i').test(activity);

/** The usual share for a case: a scheme's is the cost less the borrower's own least share, which the scheme sets. */
export function usualShare(of: ShareFor, category?: Category): { from: number; to: number } {
  if (of === 'pmegp') {
    const own = category ? [PMEGP.ownPct[category]] : Object.values(PMEGP.ownPct);
    return { from: 100 - Math.max(...own), to: 100 - Math.min(...own) };
  }
  if (of === 'pmfme') return { from: 100 - PMFME.ownPct, to: 100 - PMFME.ownPct };
  const r = LOAN_SHARE[of];
  return { from: r.fromPct, to: r.toPct };
}
/** The loan's share beside the usual one; undefined until there is a cost and a loan, or when the two workings part. */
export function loanShare(a: ShareAsk): LoanShare | undefined {
  if (!(a.cost > 0) || !(a.loan > 0)) return undefined;
  const typed = a.marginPct !== undefined && Number.isFinite(a.marginPct) && a.marginPct >= 0 && a.marginPct < 100;
  const { from, to } = typed ? { from: 100 - (a.marginPct as number), to: 100 - (a.marginPct as number) } : usualShare(a.of, a.category);
  const pct = (a.loan / a.cost) * 100, usual = (a.cost * to) / 100, above = a.loan - usual, over = above > 0.5 ? above : 0;
  // Again from the margin's side: what the borrower brings against what the bank asks them to.
  const brings = a.cost - a.loan, asks = a.cost * (1 - to / 100), again = asks - brings > 0.5 ? asks - brings : 0;
  if (Math.abs(over - again) > 0.01 || Math.abs(pct - (100 - (brings / a.cost) * 100)) > 1e-6) return undefined;
  return { pct, from, to, typed, usual, over };
}
