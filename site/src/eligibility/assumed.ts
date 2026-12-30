/**
 * What the eligibility assumes, for the notepad's Assumptions: the rules the figures stand on (the income a lender leaves
 * for the EMI, what it lends on the property, the rate, the tenure, what counts of each income), then each blank box taken
 * at a stated value. Every value is the engine's; `q`, the box that changes it, edited where it is read.
 */
import { ELIG_DATA, LAST_PAY, LRD_SHARE, NO_RETIRE, OLD_PENSION, PENSION_KEEP, PENSION_LOAN, PENSION_TAX, RBI_LTV, RENT_NIL, RETIRE_SHARE, RUNNING_END, TAKE_HOME, fyLabel, plInterestOf, type EligInput, type Eligibility, type Question } from '../../../engine/eligibility';
import { termOf } from '../../../engine/elig-seat';
import { loanName } from '../../../engine/loan-name';
import { rs } from '../../../engine/util';
import type { AssumedLine } from '../desk/contract';
import { pctWords } from './ask';
import { boxOf } from './steps';
import { lineWhy, pct, span } from './words';

export interface EligAssumed { id: string; q?: Question; what: string; value: string; reason: string; why?: string; own?: string }
/** The pension's tax rate assumed (Rahul, 03-12-2026: "say right then and there that we are assuming x rate"): the engine's rate on the first pension whose rate is not typed. */
export const taxWords = (e: Eligibility) => { const p = e.lines.find((l) => l.pension && l.pension.taxPct === undefined)?.pension; return p ? `${pctWords(p.ratePct)}%, the slabs` : undefined; };

/** Each blank box taken at a stated value, with its reason and the box that settles it. */
export function assumedOf(input: EligInput, e: Eligibility, all: Question[]): EligAssumed[] {
  const find = (id: Question['id'], on: (q: Question) => boolean = () => true) => all.find((q) => q.id === id && on(q));
    return e.assumed.map((id): EligAssumed => id === 'retireShare'
    ? { id, q: find('retirePct'), what: 'Repaid at retirement', value: `${e.ways.retire?.retire?.sharePct ?? RETIRE_SHARE.value}% of the balance`, reason: 'The share of the balance the bank asks you to repay from your retirement benefits; the EMI is then recalculated on the rest.', own: 'Bank practice, not a regulation.' }
    : id === 'lastPay'
    ? { id, q: find('amount', (q) => q.kind === 'oldPension'), what: 'The pension', value: `${OLD_PENSION.sharePct}% of today’s basic + DA`, reason: 'No pay or DA rise to retirement, so the loan figure is conservative.', why: LAST_PAY.why, own: 'Our rule: no future pay rise is counted.' }
    : id === 'runningEnd'
    ? { id, q: find('loanEnds', (q) => !q.answered), what: 'A running loan’s end, not given', value: RUNNING_END.brief, reason: 'Its EMI is deducted every month for the whole tenure, so the actual loan can be higher. The options where the EMI rises when it ends are not shown.', why: RUNNING_END.why, own: 'Our rule.' }
    : id === 'pensionTax'
    ? { id, q: find('pensionTaxPct'), what: 'The tax on the pension', value: taxWords(e) ?? 'taxed alone, new regime', reason: input.loan === 'pension' ? 'Taxed as salary after the standard deduction, at individual slabs, with no other income.' : 'Taxed as salary after the standard deduction, at individual slabs, with no other income. Future rent counts at 60%, which allows for its own tax.', why: PENSION_TAX.why, own: 'Our rule.' }
    : id === 'pensionKeep'
    ? { id, q: find('takeHome'), what: 'Household expenses', value: `${rs(e.pension?.keep ?? 0)} per month`, reason: PENSION_KEEP.shown, why: PENSION_LOAN.keep, own: 'Our rule for a pension loan.' }
    : id === 'rentNil'
    ? { id, q: find('taxes', (q) => !q.answered) ?? find('upkeep', (q) => !q.answered), what: 'A rent’s taxes or maintenance, left blank', value: RENT_NIL.brief, reason: 'The rent then counts in full; type them if there are any.', why: RENT_NIL.why, own: 'Our rule.' }
    : id === 'lrdShare'
    ? { id, q: find('leaseShare'), what: 'The EMI’s share of the rent', value: `${e.lease!.sharePct}% of the net rent`, reason: 'The usual share when the bank has not set its own.', why: LRD_SHARE.why, own: 'Bank practice, not a regulation.' }
    : id === 'noRetire'
    ? { id, q: find('retireAge', (q) => !q.answered), what: 'Retirement age, left blank', value: NO_RETIRE.shown, reason: 'A salary then counts as long as any other income.', why: NO_RETIRE.why, own: 'Our rule.' }
    : { id, q: find('profitYear'), what: 'The year of the profit', value: fyLabel(e.profitYear!), reason: 'A running loan’s interest is added back for the last financial year ended.', own: 'Our assumption, until you choose another year.' });
}

/** The rules behind the figures: the lender's norms and what each income counts at. */
export function rulesOf(input: EligInput, e: Eligibility, all: Question[]): (AssumedLine & { q?: Question })[] {
  const find = (id: Question['id']) => all.find((q) => q.id === id), main = e.main ? e.ways[e.main] : undefined, s = e.split, out: (AssumedLine & { q?: Question })[] = [];
  const add = (what: string, value: string, basis: string, q?: Question) => out.push({ what, value, basis, ...(q ? { q, box: boxOf(q) } : {}) });
  if (s && s.keepBy !== 'pension') add(input.loan === 'lrd' ? 'Rent kept back' : 'Living expenses kept back', `${rs(s.keep)} per month`,
    s.keepBy === 'own' ? 'As you set it' : s.keepBy === 'pct' ? `${TAKE_HOME.pct}% of the income counted, for income up to ${rs(TAKE_HOME.upToYear)} per year` : s.keepBy === 'most' ? `Maximum take-home kept, for income over ${rs(TAKE_HOME.upToYear)} per year` : 'Share of the rent kept back', find(input.loan === 'lrd' ? 'leaseShare' : 'takeHome'));
  if (e.cap?.rbi) add('RBI’s LTV limit', `${e.cap.rbi.pct}% of ${rs(e.cap.cost)}`, RBI_LTV.why);
  if (e.cap) add('Bank’s share', `${100 - e.cap.marginPct}% of the value`, 'You pay the rest as margin', find('margin'));
  if (input.ratePct !== undefined) add('Interest rate', `${input.ratePct}% p.a.`, 'Charged on the reducing balance; the same rate for the whole tenure', find('rate'));
  if (e.horizon && main) add('Tenure', span(termOf(e) ?? e.horizon.months), e.horizon.sets === 'exit' || (termOf(e) ?? Infinity) < e.horizon.months && e.horizon.sets !== 'asked' ? 'The loan is repaid before the income stops at retirement' : e.horizon.sets === 'asked' ? 'As you asked' : e.horizon.sets === 'lease' ? 'Ends with the lease' : 'The longest tenure for this loan', find('years'));
  if (e.foir !== undefined && input.loan !== 'lrd') add('FOIR at the maximum loan', pct(e.foir, 2), `All EMIs, as a share of the income counted. Norms as on ${ELIG_DATA.date.split('-').reverse().join('-')}`);
  const soon = (e.loans ?? []).filter((l) => l.soon);
  if (soon.length) add('EMIs ending within 12 months', 'Not counted', `${soon.map((l) => loanName(input.loans, l.k)).join(', ')}: banks usually leave out a loan about to end. Each sets its own cut-off`);
  if (e.lines.some((l) => l.counted > 0 && (l.kind === 'bonus' || l.kind === 'variable'))) add('Bonus and variable pay', '50% of the average', 'It can fall in a poor year, so half of the average of the years entered is counted, after its income tax');
  if (input.applicants.some((a) => plInterestOf(a))) add('Loan interest in the accounts', 'Added back once', 'The full EMI, interest included, is already deducted from the income. At most one year of these EMIs is added back');
  for (const l of e.lines) if (l.counted > 0) add(`${l.label}${input.applicants.length > 1 ? `, applicant ${l.who}` : ''}`, `${rs(Math.round(l.counted))} per month`, lineWhy(l, undefined, 'page'));
  return out;
}
