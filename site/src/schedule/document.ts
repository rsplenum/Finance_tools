/**
 * The repayment schedule on paper (REPAY1): PDF for the lender, Excel for the accountant, Word to edit, all from one Doc
 * (site/src/doc). The page's picture first (the loan year by year, `scheduleChart`), then the facts, a row a year and
 * every instalment, then how it is worked. Every figure is the engine's (engine/schedule.ts), only formatted here.
 */
import type { Block, Cell, Doc, Row } from '../doc/doc';
import { SITE_NAME } from '../site';
import { scheduleChart } from '../worked/schedule';
import DATA from '../../../engine/data/schedule.json';
import { inr } from '../../../engine/util';
import { isLevel } from '../../../engine/schedule';
import { EVERY_WORD, KIND_WORDS, monthLabel, type Answer } from './model';

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const amount = (n: number, exact: boolean): Cell => {
  const d = exact && Math.abs(n - Math.round(n)) >= 0.005 ? 2 : 0;
  return { text: inr(n, d), figure: { value: d ? n : Math.round(n), kind: 'amount', decimals: d } };
};

const rupee = (n: number | undefined) => `₹${inr(n as number)}`;
/** The terms typed beyond the default path, each said as typed: the kind's own, then each prepayment and rate change. */
function termsOf(plan: Answer['plan']): [string, string][] {
  const out: [string, string][] = [];
  if (plan.kind === 'step') out.push(['Step each year', `${plan.stepPct}%`]);
  if (plan.kind === 'balloon') out.push(['Balloon with the last instalment', rupee(plan.balloon)]);
  if (plan.kind === 'staggered') out.push(['Each year’s share of the loan', (plan.shares ?? []).map((x) => `${x}%`).join(', ')]);
  if (plan.kind === 'tiered') out.push(['Tiers', (plan.tiers ?? []).map((t) => (t.instalment === undefined ? `${t.count} worked out` : `${t.count} of ${rupee(t.instalment)}`)).join(', then ')]);
  if (plan.kind === 'negotiated') out.push(['Agreed principal', (plan.runs ?? []).map((t) => (t.principal === undefined ? `${t.count} repaying the rest` : `${t.count} of ${rupee(t.principal)}`)).join(', then ')]);
  for (const x of plan.prepay ?? []) out.push(['Part-prepayment', `${rupee(x.amount)} with instalment ${x.at}, then ${x.then === 'sooner' ? 'the instalment kept, finishing sooner' : 'the end kept, a smaller instalment'}`]);
  for (const x of plan.rates ?? []) out.push(['Rate change', `${x.ratePct}% a year from instalment ${x.at}`]);
  return out;
}

export function fileName(a: Answer | undefined, ext: string) {
  return `Repayment schedule${a ? ` - ${KIND_WORDS[a.kind].label}` : ''}.${ext}`;
}

export function scheduleDoc(a: Answer | undefined, today: string): Doc | undefined {
  if (!a || a.blocked.length) return undefined;
  const { s, plan } = a, exact = Boolean(plan.exact), every = EVERY_WORD[plan.every as 1];
  const facts: [string, string][] = [
    ['Loan', `₹${inr(plan.amount as number)}`], ['Rate of interest', `${plan.ratePct}% a year`],
    ['Whole tenure', `${plan.tenureMonths} months, the holiday inside it`],
    ['Holiday', plan.holidayMonths ? `${plan.holidayMonths} months, its interest ${plan.holidayInterest === 'added' ? 'added to the loan' : 'paid each month'}` : 'None'],
    ['How repaid', `${KIND_WORDS[a.kind].label}, an instalment every ${every}${plan.interestMonthly && every !== 'month' && !isLevel(a.kind) ? ', interest paid every month' : ''}`],
    ...termsOf(plan),
    ['Instalments', a.instalments],
    ['Interest over the loan', `₹${inr(s.interest, exact ? 2 : 0)}`],
    ...(plan.start ? [['First month of interest', monthLabel(s, 1)] as [string, string]] : []),
    ...(a.vsEmi ? [['Against an EMI', a.vsEmi.text] as [string, string]] : []),
    ...(a.saves ? [['Prepayments', a.saves] as [string, string]] : []),
    ['Figures', exact ? 'To the paisa, unrounded' : 'As a lender rounds: interest to the rupee, the instalment up to the next rupee'],
  ];
  // With a prepayment, the year's prepaid beside its repaid, so each year's balance follows from the one before.
  const years: Row[] = s.years.map((y) => ({ cells: [{ text: y.year.replace(/^Year (\d+)$/, '$1') }, { text: String(y.instalments), figure: { value: y.instalments, kind: 'count', decimals: 0 } },
    amount(y.principal, exact), ...(s.prepaid ? [amount(y.prepaid ?? 0, exact)] : []), amount(y.interest, exact), amount(y.closing, exact)] }));
  years.push({ kind: 'total', cells: [{ text: 'Over the loan' }, { text: String(s.count), figure: { value: s.count, kind: 'count', decimals: 0 } },
    { text: '' }, ...(s.prepaid ? [amount(s.prepaid, exact)] : []), amount(s.interest, exact), { text: '' }] });
  const months: Row[] = s.rows.map((r) => ({ cells: [{ text: monthLabel(s, r.k).replace(/^Month (\d+)$/, '$1') }, { text: r.instalment ? String(r.instalment) : r.k <= (plan.holidayMonths ?? 0) ? 'Holiday' : '' },
    amount(r.opening, exact), amount(r.interest, exact), amount(r.principal, exact), amount(r.paid, exact), ...(s.prepaid ? [amount(r.prepaid ?? 0, exact)] : []), amount(r.closing, exact)] }));
  const blocks: Block[] = [
    { kind: 'heading', text: 'The loan' }, { kind: 'facts', lines: [facts.slice(0, 2), ...facts.slice(2).map((f) => [f])] },
    ...a.notes.map((t): Block => ({ kind: 'text', text: t })),
    { kind: 'chart', chart: scheduleChart(a.view) },
  ];
  return {
    title: 'Repayment schedule', header: `Repayment schedule · ${KIND_WORDS[a.kind].label}`, mark: 'Illustrative',
    footer: `Made with ${SITE_NAME} on ${dmy(today)} from the figures entered; every figure worked out twice. A lender's own schedule may round and date differently.`,
    creator: SITE_NAME,
    parts: [
      { name: 'Schedule', section: '1. The loan and its life', blocks },
      { name: 'By year', section: '2. Year by year', flow: true, blocks: [{ kind: 'heading', text: 'Year by year' }, { kind: 'table', table: {
        unit: 'Rupees', columns: [{ label: 'Year', wrap: 1 }, { label: 'Instalments' }, { label: 'Repaid' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Interest' }, { label: 'Balance at the end' }], rows: years } }] },
      { name: 'By month', section: '3. Every month', blocks: [{ kind: 'heading', text: 'Every month' }, { kind: 'table', table: {
        unit: 'Rupees', size: 'small', freeze: 1, rows: months,
        columns: [{ label: 'Month', wrap: 1 }, { label: 'Instalment' }, { label: 'Owed at the start' }, { label: 'Interest' }, { label: 'Principal' }, { label: 'Paid' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Owed at the end' }] } }] },
      { name: 'How', section: '4. How it is worked', flow: true, blocks: [{ kind: 'heading', text: 'How it is worked' },
        ...DATA.conventions.map((t): Block => ({ kind: 'text', text: t, small: true })),
        { kind: 'text', small: true, text: `Conventions dated ${dmy(DATA.date)}: ${DATA.status}` }] },
    ],
  };
}
