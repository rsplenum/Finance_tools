/**
 * The eligibility's map from a client (SUBS2). The eligibility works a person's income. A proprietor's business is the
 * proprietor's own, so its latest year comes over as one applicant's business income (profit before tax, depreciation and
 * tax a year). A firm's or a company's profit is not a person's income, so it never comes over; the person the loan is for
 * does (SUBS2b): a partner's share of profit, remuneration and interest on capital, or a director's salary and commission,
 * from the latest year typed in the card, each a line of their own income, the first applicant's. Tested in
 * tests/clients-map.test.ts.
 */
import { pastLinesOf } from '../../../engine/client';
import { bookYears, headsOf } from './books';
import { incomesFor, type Applicant, type EligInput, type IncomeKind, type IncomeLine } from '../../../engine/eligibility';
import { peopleOf, personIncome, type Client } from './client';

/** `who`: the person the loan is for, by their id in the card; a firm's or a company's case brings nothing without one. */
export function toEligibility(c: Client, I: EligInput, who?: string): EligInput {
  if (c.borrower !== 'proprietor') return toPerson(c, I, who);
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

/**
 * A partner's or a director's own income, each figure above nil a line of the first applicant's, who earns from a business;
 * a share of a loss is no income to lend on, so it stays behind and the band says so (`told.ts`). The applicant's other
 * answers stay (their date of birth, an income of their own typed here); the same kinds typed here give way to the card's.
 */
function toPerson(c: Client, I: EligInput, who?: string): EligInput {
  const p = peopleOf(c).find((x) => x.id === who), got = p && personIncome(c, p);
  if (!got || !got.brings.length) return I;
  const was = I.applicants[0], kinds = got.brings.map((x) => x.kind as IncomeKind), ok = incomesFor('business', I.loan, I.purpose);
  const lines: IncomeLine[] = got.brings.map((x) => ({ kind: x.kind, amount: x.amount }));
  const first: Applicant = { ...(was ?? {}), profile: 'business', hasOther: true,
    incomes: [...lines, ...(was?.incomes ?? []).filter((l) => ok.includes(l.kind) && !kinds.includes(l.kind))] };
  return { ...I, applicants: [first, ...I.applicants.slice(1)] };
}
