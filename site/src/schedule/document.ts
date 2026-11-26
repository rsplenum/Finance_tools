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
import { EVERY_WORD, KIND_WORDS, monthLabel, type Answer } from './model';

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const amount = (n: number, exact: boolean): Cell => {
  const d = exact && Math.abs(n - Math.round(n)) >= 0.005 ? 2 : 0;
  return { text: inr(n, d), figure: { value: d ? n : Math.round(n), kind: 'amount', decimals: d } };
};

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
    ['How repaid', `${KIND_WORDS[a.kind].label}, an instalment every ${every}`],
    ['Instalments', a.instalments],
    ['Interest over the loan', `₹${inr(s.interest, exact ? 2 : 0)}`],
    ...(plan.start ? [['First month of interest', monthLabel(s, 1)] as [string, string]] : []),
    ...(a.vsEmi ? [['Against an EMI', a.vsEmi.text] as [string, string]] : []),
  ];
  const years: Row[] = s.years.map((y) => ({ cells: [{ text: y.year }, { text: String(y.instalments), figure: { value: y.instalments, kind: 'count', decimals: 0 } },
    amount(y.principal, exact), amount(y.interest, exact), amount(y.closing, exact)] }));
  years.push({ kind: 'total', cells: [{ text: 'Over the loan' }, { text: String(s.count), figure: { value: s.count, kind: 'count', decimals: 0 } },
    { text: '' }, amount(s.interest, exact), { text: '' }] });
  const months: Row[] = s.rows.map((r) => ({ cells: [{ text: monthLabel(s, r.k) }, { text: r.instalment ? String(r.instalment) : r.k <= (plan.holidayMonths ?? 0) ? 'Holiday' : '' },
    amount(r.opening, exact), amount(r.interest, exact), amount(r.principal, exact), amount(r.paid, exact), ...(s.prepaid ? [amount(r.prepaid ?? 0, exact)] : []), amount(r.closing, exact)] }));
  const blocks: Block[] = [
    { kind: 'heading', text: 'The loan' }, { kind: 'facts', lines: [facts] },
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
        unit: 'Rupees', columns: [{ label: 'Year', wrap: 1 }, { label: 'Instalments' }, { label: 'Repaid' }, { label: 'Interest' }, { label: 'Balance at the end' }], rows: years } }] },
      { name: 'By month', section: '3. Every month', blocks: [{ kind: 'heading', text: 'Every month' }, { kind: 'table', table: {
        unit: 'Rupees', size: 'small', freeze: 1, rows: months,
        columns: [{ label: 'Month', wrap: 1 }, { label: 'Instalment' }, { label: 'Owed at the start' }, { label: 'Interest' }, { label: 'Principal' }, { label: 'Paid' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Owed at the end' }] } }] },
      { name: 'How', section: '4. How it is worked', flow: true, blocks: [{ kind: 'heading', text: 'How it is worked' },
        ...DATA.conventions.map((t): Block => ({ kind: 'text', text: t, small: true })),
        { kind: 'text', small: true, text: `Conventions dated ${dmy(DATA.date)}: ${DATA.status}` }] },
    ],
  };
}
