/**
 * The eligibility's map from a client (SUBS2). The eligibility works a person's income. A proprietor's business is the
 * proprietor's own, so its latest year comes over as one applicant's business income (profit before tax, depreciation and
 * tax a year); a firm's or a company's profit is not a person's income, so nothing comes over for those. Tested in
 * tests/clients-map.test.ts.
 */
import { pastLinesOf } from '../../../engine/client';
import type { Applicant, EligInput, IncomeLine } from '../../../engine/eligibility';
import { bookYears, headsOf } from './books';
import type { Client } from './client';

export function toEligibility(c: Client, I: EligInput): EligInput {
  if (c.borrower !== 'proprietor') return I;
  const y = bookYears(c)[0];
  if (y === undefined) return I;
  const l = pastLinesOf(headsOf(c, y)), p = pastLinesOf(headsOf(c, y - 1));
  // A loss, or no profit, is no business income to lend on: nothing comes over, and the band says why (`told.ts`).
  if (l.pbt === undefined || l.pbt <= 0) return I;
  // Only what the books hold: a blank depreciation or tax is left for the eligibility to ask, never 0 (CLAUDE.md 14); the
  // year before comes too when its books give its profit, for the eligibility to average when the profit rose.
  const line: IncomeLine = { kind: 'business', amount: l.pbt, ...(l.depreciation !== undefined ? { depreciation: l.depreciation } : {}), ...(l.tax !== undefined ? { tax: l.tax } : {}),
    ...(p.pbt !== undefined ? { hasPrior: true, prior: { profit: p.pbt, ...(p.depreciation !== undefined ? { depreciation: p.depreciation } : {}), ...(p.tax !== undefined ? { tax: p.tax } : {}) } } : {}) };
  const first: Applicant = { ...(I.applicants[0] ?? {}), profile: 'business', incomes: [line, ...(I.applicants[0]?.incomes ?? []).filter((i) => i.kind !== 'business')] };
  return { ...I, applicants: [first, ...I.applicants.slice(1)] };
}
