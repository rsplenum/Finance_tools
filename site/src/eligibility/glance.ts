/**
 * What a credit officer reads first on a loan eligibility and in the notepad's At a glance (DESK-ELIG): the maximum
 * eligible loan, its EMI, the FOIR against its norm and the loan-to-value ratio; every ceiling the loan is held to on one
 * scale, the one that sets it marked; the loan beside what a rise in the interest rate does to it; and how the purchase is
 * funded. Drawn once, here, so the screen and page 2 of the PDF are the same blocks (`glancePart` in desk/pages.ts finds
 * the part by its figures and its `side`). Every figure is `eligRead`'s, none is worked here; a fact not given is not named.
 */
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import { eligRead, outlasts, type Ceiling, type EligRead, type Funding } from '../../../engine/elig-officer';
import { rs } from '../../../engine/util';
import type { Block, Cell, Chart, Part, Row } from '../doc/doc';
import { inShort } from '../doc/doc';
import { chartAmount, chartScale } from '../money';
import { pct, span } from './words';

export const GLANCE_TITLE = 'Eligibility at a glance';
/** A share of a figure to one decimal, as the page's own readings give it: 58.3%. */
export const share = (n: number) => (Number.isFinite(n) ? pct(Math.round(n * 10) / 10) : 'Not covered');
/** An amount under a head that names the rupee once. */
export const amount = (n: number): Cell => ({ text: rs(n).replace(/^(−?)₹ ?/, '$1'), figure: { value: n, kind: 'amount', decimals: 0 } });
/** The EMIs' share of the income, by the name the loan's own norm carries. */
export const ratioName = (i: EligInput) => (i.loan === 'lrd' ? 'EMI to net rent' : 'FOIR');
/** The loan the readings are for, named: sought, needed for the purchase, or the largest itself. */
export const loanWord = (r: EligRead) => (r.asked ? 'Loan sought' : r.loan === r.eligible ? 'Maximum eligible loan' : 'Loan required');

const CEILING: Record<Ceiling['id'], (i: EligInput) => string> = {
  income: (i) => (i.loan === 'lrd' ? 'Net rent' : i.loan === 'pension' ? 'Pension (FOIR)' : 'Income (FOIR)'),
  property: () => 'Property (LTV)', age: () => 'Age at maturity', own: () => 'Loan supported by contribution',
};
/** The instalment, named: the first of several where the repayment rises or falls in steps. */
export const emiName = (r: EligRead) => (r.stepped ? 'First EMI (monthly)' : 'EMI (monthly)');
export const ceilingName = (i: EligInput, c: Ceiling) => CEILING[c.id](i);

/** Every ceiling on one scale, the lowest that sets the loan marked, and the loan sought as a rule across them. */
export function ceilingsChart(i: EligInput, r: EligRead): Block[] {
  if (r.ceilings.length < 2 && r.loan === r.eligible) return [];
  const c: Chart = { title: 'Loan ceilings compared', unit: '', names: ['Ceiling', ''], tightName: 'sets the limit', kind: 'bars',
    // What the borrower's money supports is no limit on eligibility (the shortfall is funded apart), so it stands under a head of its own.
    rows: r.ceilings.map((x) => ({ ...(r.ownCap !== undefined ? { group: x.id === 'own' ? 'Funds of the borrower' : 'Limits on the loan' } : {}), label: ceilingName(i, x), values: [x.amount, 0], texts: ['', ''], ...(x.id === r.binds ? { tight: true } : {}) })) };
  const ruled = r.loan !== r.eligible, s = chartScale([...r.ceilings.map((x) => x.amount), ...(ruled ? [r.loan] : [])]);
  return [{ kind: 'chart', chart: bare(inShort(c, '', ruled ? { values: [r.loan], note: () => '' } : undefined), ruled ? { level: r.loan, levelName: `${loanWord(r)} ${chartAmount(r.loan, s)}` } : {}) }];
}
/** One amount a row: the second, unused column prints nothing. */
const bare = (c: Chart, more: Partial<Chart> = {}): Chart => ({ ...c, ...more, rows: c.rows.map((r) => ({ ...r, texts: [r.texts[0], ''] })) });

/** The month's income down to the surplus the EMI is worked on: what is counted, less what is retained and what already goes in EMIs. */
export function incomeChart(i: EligInput, e: Eligibility): Block[] {
  if (e.counted === undefined || e.keep === undefined || e.room === undefined || e.room <= 0) return [];
  const row = (label: string, v: number, more: Partial<Chart['rows'][number]> = {}): Chart['rows'][number] => ({ label, values: [v, 0], texts: [amount(v).text, ''], ...more }), rent = i.loan === 'lrd';
  return [{ kind: 'chart', chart: { title: rent ? 'Surplus available for the EMI, from the monthly rent' : 'Surplus available for the EMI, from the monthly income', unit: 'Rupees', names: ['Monthly', ''], tightName: '', kind: 'bars', rows: [
    row(rent ? 'Net rent counted' : 'Net income counted', e.counted, { step: 'up' }), row(rent ? 'Less: retained from the rent' : 'Less: retained for living expenses', e.keep, { step: 'down' }),
    ...(e.running ? [row('Less: existing EMIs', e.running, { step: 'down' })] : []), row('Surplus available for the EMI', e.room),
  ] } }];
}

/** What the price is of, in the words of the purchase. */
export const priceName = (i: EligInput) => (i.purpose === 'build' ? 'Cost of construction' : i.purpose === 'plot-build' ? 'Cost of plot and construction' : i.purpose === 'improve' ? 'Cost of improvement' : i.loan === 'home' ? 'Price of the property' : 'Purchase price');
export const CHARGES = 'Stamp duty, registration and other charges', OWN = 'Borrower’s contribution', GAP = 'Shortfall to be arranged', SPARE = 'Contribution in excess of the requirement';

/** The loan that meets the cost, named: the largest when the cost needs all of it, else the loan sought or required. */
export const fundedBy = (r: EligRead, f: Funding) => (f.loan === r.eligible ? 'Maximum eligible loan' : loanWord(r));

/** The cost built up, then what meets it taken off, down to the shortfall when there is one. */
export function fundingChart(i: EligInput, r: EligRead, f: Funding): Block[] {
  const row = (group: string, label: string, v: number, more: Partial<Chart['rows'][number]> = {}): Chart['rows'][number] => ({ group, label, values: [v, 0], texts: ['', ''], ...more });
  const cost = 'Cost', means = 'Means of finance';
  return [{ kind: 'chart', chart: bare(inShort({ title: f.charges === undefined ? 'Funding of the purchase, before stamp duty and other charges' : 'Funding of the purchase', unit: '', names: ['Amount', ''], tightName: '', kind: 'bars', rows: [
    row(cost, priceName(i), f.price, { step: 'up' }),
    ...(f.charges ? [row(cost, CHARGES, f.charges, { step: 'up' })] : []),
    row(means, fundedBy(r, f), f.loan, { step: 'down' }), row(means, OWN, f.own, { step: 'down' }),
    ...(f.gap > 0 ? [row(means, GAP, f.gap, { tight: true })] : f.spare > 0 ? [row(means, SPARE, f.spare, { part: true })] : []),
  ] })) }];
}

/** A rate as it is said, never padded: 8.5%, 8.35%. */
export const rateOf = (n: number) => `${Math.round(n * 100) / 100}%`;
/** The rate, today's and each rise, with the EMI and its share of the income. */
export const rateText = (s: EligRead['stress'][number]) => `${rateOf(s.ratePct)}${s.points ? '' : ' (present)'}`;

/** The most the property lets the loan be of its value, by whichever of the margin and RBI's ceiling sets it. */
const ltvNorm = (cap: NonNullable<Eligibility['cap']>) => share(cap.sets === 'rbi' && cap.rbi ? cap.rbi.pct : 100 - cap.marginPct);
/** What the first rise in the rate does to a loan already at the longest tenure (UX-104.1): said here, calmly, and a query only when
 * the raised EMI is over the norm. Nothing for tiers, or where today's EMI still repays it in time. */
export function rateLine(i: EligInput, r: EligRead): Block[] {
  const s = r.stress[1];
  if (!s || r.stepped || !s.pastAge || !r.exit || s.breaks || !s.fits) return [];
  return [{ kind: 'text', text: `At ${rateOf(s.ratePct)} (+${s.points}%), the tenure cannot extend past ${outlasts(i)}: the EMI rises by ${rs(s.emi - r.emi)} to ${rs(s.emi)} (${ratioName(i)} ${share(s.foir)}, within ${share(r.norm)}).` }];
}
/** Page 2 of the paper and the notepad's own At a glance; none while the officer has no reading of the case. */
export function eligGlance(i: EligInput, e: Eligibility): Part | undefined {
  const r = eligRead(i, e);
  if (!r) return undefined;
  const word = loanWord(r), on = r.loan === r.eligible ? '' : `on the ${word.toLowerCase()}, `, name = ratioName(i), cap = e.cap;
  const loan: Row[] = [
    { cells: [{ text: word }, amount(r.loan)] },
    { cells: [{ text: emiName(r) }, amount(r.emi)] },
    { cells: [{ text: 'Total interest' }, amount(r.interest)] },
  ];
  const stress: Row[] = r.stress.map((s) => ({ cells: [{ text: rateText(s) }, amount(s.emi), { text: share(s.foir) }] }));
  const blocks: Block[] = [
    { kind: 'title', text: GLANCE_TITLE, small: true },
    { kind: 'figures', items: [
      { label: 'Maximum eligible loan', value: rs(r.eligible), note: `set by the ${r.binds === 'property' ? 'property' : r.binds === 'age' ? 'age at maturity' : i.loan === 'lrd' ? 'net rent' : i.loan === 'pension' ? 'pension' : 'income'}` },
      { label: emiName(r), value: rs(r.emi), note: `${on}${span(r.instalments)} at ${rateOf(r.ratePct)}` },
      { label: name, value: share(r.foir), level: `Norm ${share(r.norm)}`, ...(on ? { note: on.slice(0, -2) } : {}) },
      ...(r.ltv !== undefined && cap ? [{ label: 'Loan to value (LTV)', value: share(r.ltv), level: `Ceiling ${ltvNorm(cap)}`, ...(on ? { note: on.slice(0, -2) } : {}) }] : []),
    ] },
    ...ceilingsChart(i, r),
    { kind: 'side', split: 2, ...(loan.length === stress.length ? { level: true } : {}), plain: [
      { kind: 'heading', text: 'Loan and repayment' },
      { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Rupees' }], rows: loan } },
      { kind: 'heading', text: 'Rise in the interest rate' },
      { kind: 'table', table: { columns: [{ label: 'Interest rate' }, { label: r.stepped ? 'First EMI (₹)' : 'EMI (₹)' }, { label: name }], rows: stress } },
    ] },
    ...rateLine(i, r),
    ...(r.closeAll && r.closeAll.unlocks > 0 ? [{ kind: 'facts' as const, lines: [[['Eligible loan with the existing loans closed', `${rs(r.closeAll.eligible)}, an increase of ${rs(r.closeAll.unlocks)}`] as [string, string]]] }] : []),
    ...incomeChart(i, e),
    ...(r.funding ? fundingChart(i, r, r.funding) : []),
  ];
  return { name: GLANCE_TITLE, section: GLANCE_TITLE, onePage: true, blocks };
}
