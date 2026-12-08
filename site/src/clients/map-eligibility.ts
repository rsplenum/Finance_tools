/**
 * The eligibility's map from a client (SUBS2). The eligibility works a person's income. A proprietor's business is the
 * proprietor's own, so its latest year comes over as one applicant's business income (profit before tax, depreciation and
 * tax a year). A firm's or a company's profit is not a person's income, so it never comes over; the person the loan is for
 * does (SUBS2b): a partner's share of profit, remuneration and interest on capital, or a director's salary and commission,
 * from the latest year typed in the card, each a line of their own income, the first applicant's. What the card replaces
 * or clears among the lines typed before is said in the band (`gaveWay`). Tested in tests/clients-map.test.ts and
 * tests/clients-people.test.ts.
 */
import { pastLinesOf } from '../../../engine/client';
import { bookYears, headsOf, lowerFirst } from './books';
import { incomeRule, incomesFor, type Applicant, type EligInput, type IncomeKind, type IncomeLine } from '../../../engine/eligibility';
import { PERSON_LABELS, peopleOf, personIncome, type Client } from './client';

/** `who`: the person the loan is for, by their id in the card; a firm's or a company's case brings nothing without one. */
export function toEligibility(c: Client, I: EligInput, who?: string): EligInput {
  return laid(c, I, who)?.I ?? I;
}

/**
 * The lines typed before that the card cleared, said beside what came over ("The salary typed before is cleared."), or
 * nothing when none gave way. A kind the card brings again is not named: the band already says it comes from the card.
 */
export function gaveWay(c: Client, I: EligInput, who?: string): string | undefined {
  const gone = laid(c, I, who)?.gone;
  if (!gone?.length) return undefined;
  const w = gone.map((k) => `the ${lowerFirst(k in PERSON_LABELS ? PERSON_LABELS[k as keyof typeof PERSON_LABELS] : incomeRule(k).label.replace(/ \(.*\)$/, ''))}`);
  const all = w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0];
  return `${all.charAt(0).toUpperCase()}${all.slice(1)} typed before ${w.length > 1 ? 'are' : 'is'} cleared.`;
}

/** The first applicant as the card makes them, and the kinds typed before that gave way; nothing when the card changes nothing. */
function laid(c: Client, I: EligInput, who?: string): { I: EligInput; gone: IncomeKind[] } | undefined {
  const was = I.applicants[0];
  if (c.borrower !== 'proprietor') {
    const p = peopleOf(c).find((x) => x.id === who), got = p && personIncome(c, p);
    if (!got) return undefined;
    const lines: IncomeLine[] = got.brings.map((x) => ({ kind: x.kind, amount: x.amount }));
    const u = under(I, lines.map((l) => l.kind), got.left.map((x) => x.kind as IncomeKind));
    // A share of a loss is no income to lend on, so it stays behind and the band says so (`told.ts`); a year that brings
    // nothing still clears the same kinds typed before, and leaves the applicant as they were otherwise.
    if (!lines.length) return u.gone.length && was ? { I: { ...I, applicants: [{ ...was, incomes: u.kept }, ...I.applicants.slice(1)] }, gone: u.gone } : undefined;
    const first: Applicant = { ...(was ?? {}), profile: 'business', hasOther: true, incomes: [...lines, ...u.kept] };
    return { I: { ...I, applicants: [first, ...I.applicants.slice(1)] }, gone: u.gone };
  }
  const y = bookYears(c)[0];
  if (y === undefined) return undefined;
  const l = pastLinesOf(headsOf(c, y)), p = pastLinesOf(headsOf(c, y - 1));
  // A loss, or no profit, is no business income to lend on: nothing comes over, and the band says why (`told.ts`).
  if (l.pbt === undefined || l.pbt <= 0) return undefined;
  // Only what the books hold: a blank depreciation or tax is left for the eligibility to ask, never 0 (CLAUDE.md 14); the
  // year before comes too when its books give its profit, for the eligibility to average when the profit rose. The books'
  // tax is that year's ITR's (ELIG6c); the ITR's gross total income, and whether the profit came in each of the last three years,
  // are the borrower's to say: the books hold neither; so are its two ticks, verifiable and continuous (ELIG10).
  const line: IncomeLine = { kind: 'business', amount: l.pbt, ...(l.depreciation !== undefined ? { depreciation: l.depreciation } : {}),
    ...(p.pbt !== undefined ? { prior: { profit: p.pbt, ...(p.depreciation !== undefined ? { depreciation: p.depreciation } : {}) } } : {}) };
  const u = under(I, ['business'], []);
  const first: Applicant = { ...(was ?? {}), profile: 'business', incomes: [line, ...u.kept], ...(l.tax !== undefined ? { itr: { ...was?.itr, tax: l.tax } } : {}),
    // D-POL-63: a year's tax is the applicant's, asked once after the incomes; the year before's comes with its profit.
    ...(p.pbt !== undefined && p.tax !== undefined ? { itrPrior: { ...was?.itrPrior, tax: p.tax } } : {}) };
  return { I: { ...I, applicants: [first, ...I.applicants.slice(1)] }, gone: u.gone };
}

/**
 * The first applicant's lines typed before, under the card's: a kind the card brings or leaves behind takes the place of
 * the same kind typed before, and once the card brings a business person's income, a line a business person cannot hold
 * (a salary, a profession's income) gives way, as it does when Business is picked by hand (`ask.ts`). `gone`: the kinds
 * cleared that the card does not bring again.
 */
function under(I: EligInput, brings: IncomeKind[], clears: IncomeKind[]) {
  const was = I.applicants[0]?.incomes ?? [], ok = brings.length ? incomesFor('business', I.loan, I.purpose) : undefined;
  const stays = (l: IncomeLine) => !brings.includes(l.kind) && !clears.includes(l.kind) && (!ok || ok.includes(l.kind));
  return { kept: was.filter(stays), gone: [...new Set(was.filter((l) => !stays(l) && !brings.includes(l.kind)).map((l) => l.kind))] };
}
