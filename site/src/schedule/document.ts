/**
 * The repayment schedule on paper (REPAY1): PDF for the lender, Excel for the accountant, Word to edit, all from one Doc
 * (site/src/doc). Page 1 is the whole answer at a glance (Rahul, 06-12-2026): the key figures, each run of instalments
 * (every tier's), the loan against its interest drawn once, and the facts; the schedule itself from page 2, tables
 * alone, no bars; then how it is worked. Every figure is the engine's (engine/schedule.ts), only formatted here.
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import { HOLIDAY_BAND, INSTALMENTS_BAND, type Block, type Cell, type Doc, type Row } from '../doc/doc';
import { SITE_NAME } from '../site';
import DATA from '../../../engine/data/schedule.json';
import { inr } from '../../../engine/util';
import { isLevel } from '../../../engine/schedule';
import { EVERY_WORD, KIND_WORDS, TIER_SET_WORDS, monthLabel, tierDrawingOf, type Answer } from './model';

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
  if (plan.kind === 'tiered') out.push(['Tiers', `EMI set for ${TIER_SET_WORDS[plan.tierSet ?? 'every'].toLowerCase()}: ${(plan.tiers ?? []).map((t) => `${t.count} ${t.instalment === undefined ? 'worked out' : `at ${rupee(t.instalment)}`}${t.surplus === undefined ? '' : `, surplus ${rupee(t.surplus)}`}`).join('; then ')}`]);
  if (plan.kind === 'negotiated') out.push(['Agreed principal', (plan.runs ?? []).map((t) => (t.principal === undefined ? `${t.count} repaying the rest` : `${t.count} of ${rupee(t.principal)}`)).join(', then ')]);
  for (const x of plan.prepay ?? []) out.push(['Lump sum', `${rupee(x.amount)} with instalment ${x.at}, then ${x.then === 'sooner' ? 'the instalment kept, finishing sooner' : 'the end kept, a smaller instalment'}`]);
  for (const x of plan.rates ?? []) out.push(['Rate change', `${x.ratePct}% per year from instalment ${x.at}`]);
  return out;
}

export function fileName(a: Answer | undefined, ext: string) {
  return `Repayment schedule${a ? ` - ${KIND_WORDS[a.kind].label}` : ''}.${ext}`;
}

function scheduleDocWhole(a: Answer | undefined, today: string): Doc | undefined {
  if (!a || a.blocked.length) return undefined;
  const { s, plan } = a, exact = Boolean(plan.exact), every = EVERY_WORD[plan.every as 1];
  const facts: [string, string][] = [
    ['Loan amount', `₹${inr(plan.amount as number)}${a.largest !== undefined ? ', the maximum repayable in tiers' : ''}`], ['Rate of interest', `${plan.ratePct}% per year`],
    ['Total tenure', `${plan.tenureMonths} months, including any moratorium`],
    ['Moratorium', plan.holidayMonths ? `${plan.holidayMonths} months, interest ${plan.holidayInterest === 'added' ? 'capitalised' : 'serviced monthly'}` : 'None'],
    ['Mode of repayment', `${KIND_WORDS[a.kind].label}, one instalment every ${every}${plan.interestMonthly && every !== 'month' && !isLevel(a.kind) ? ', interest serviced monthly' : ''}`],
    ...termsOf(plan),
    ...(plan.start ? [['First month of interest', monthLabel(s, 1)] as [string, string]] : []),
    ...(a.vsEmi ? [['Against an EMI', a.vsEmi.text] as [string, string]] : []),
    ...(a.saves ? [['Prepayments', a.saves] as [string, string]] : []),
    ['Rounding', exact ? 'To the paisa, unrounded' : 'Interest to the nearest rupee; the instalment rounded up to the next rupee'],
  ];
  // With a prepayment, the year's prepaid beside its repaid, so each year's balance follows from the one before.
  const years: Row[] = s.years.map((y) => ({ cells: [{ text: y.year.replace(/^Year (\d+)$/, '$1') }, { text: String(y.instalments), figure: { value: y.instalments, kind: 'count', decimals: 0 } },
    amount(y.principal, exact), ...(s.prepaid ? [amount(y.prepaid ?? 0, exact)] : []), amount(y.interest, exact), amount(y.closing, exact)] }));
  years.push({ kind: 'total', cells: [{ text: 'Total' }, { text: String(s.count), figure: { value: s.count, kind: 'count', decimals: 0 } },
    { text: '' }, ...(s.prepaid ? [amount(s.prepaid, exact)] : []), amount(s.interest, exact), { text: '' }] });
  // Say it once (REP1): the holiday named in a band over its months, never "Holiday" on each; the instalments where they start.
  const held = (k: number) => k <= (plan.holidayMonths ?? 0);
  const months: Row[] = s.rows.flatMap((r): Row[] => [
    ...(held(r.k) && r.k === 1 ? [{ kind: 'head' as const, cells: [{ text: HOLIDAY_BAND }] }] : []),
    ...(!held(r.k) && r.k > 1 && held(r.k - 1) ? [{ kind: 'head' as const, cells: [{ text: INSTALMENTS_BAND }] }] : []),
    { cells: [{ text: monthLabel(s, r.k).replace(/^Month (\d+)$/, '$1') }, { text: r.instalment ? String(r.instalment) : '' },
      amount(r.opening, exact), amount(r.interest, exact), amount(r.principal, exact), amount(r.paid, exact), ...(s.prepaid ? [amount(r.prepaid ?? 0, exact)] : []), amount(r.closing, exact)] },
  ]);
  const money = (n: number) => `₹${inr(n, exact ? 2 : 0)}`, every1 = every === 'half year' ? 'half years' : `${every}s`;
  const lastK = [...s.rows].reverse().find((r) => r.instalment)?.k ?? s.rows.length;
  // Page 1: the answer first, as the page's hero says it; each run of equal instalments on its own line, so every
  // tier's or step's amount reads at a glance (Rahul, 06-12-2026: "the second, third, fourth tier EMI should show").
  const runs: Row[] = s.stretches.map((x) => ({ cells: [{ text: x.from === x.to ? `${x.from}` : `${x.from} to ${x.to}` },
    { text: String(x.to - x.from + 1), figure: { value: x.to - x.from + 1, kind: 'count', decimals: 0 } }, amount(x.amount, exact)] }));
  // Tiered (UX-19.2, UX-19.7): the tiers drawn to scale, then each tier's EMI as a row beside its surplus, the verdict and
  // what the surplus cannot repay; the runs table only where a prepayment or a rate change moves the instalments within a tier.
  const t = a.tiers, moved = Boolean(plan.prepay?.length || plan.rates?.length), surplus = Boolean(t?.rows.some((x) => x.surplus));
  const tierRows: Row[] = (t?.rows ?? []).map((x) => ({ cells: [{ text: x.label }, { text: x.from === x.to ? `${x.from}` : `${x.from} to ${x.to}` },
    { text: String(x.count), figure: { value: x.count, kind: 'count', decimals: 0 } }, amount(x.n.emi, exact), { text: x.set ? 'Set' : 'Worked out' },
    ...(surplus ? [x.n.surplus === undefined ? { text: '' } : amount(x.n.surplus, exact), x.n.over === undefined ? { text: '' } : amount(x.n.over, exact)] : [])] }));
  const tierBlocks: Block[] = t ? [
    { kind: 'tiers', tiers: tierDrawingOf(t) },
    { kind: 'table', table: { unit: 'Rupees', rows: tierRows, columns: [{ label: 'Tier', wrap: 1 }, { label: 'Instalments', wrap: 1 }, { label: 'Number' }, { label: 'EMI' },
      { label: 'Basis', wrap: 1 }, ...(surplus ? [{ label: 'Surplus' }, { label: 'Above the surplus' }] : [])] } },
    ...(t.say ? [{ kind: 'text', text: t.say } as Block] : []), ...(t.shortfall ? [{ kind: 'text', text: t.shortfall } as Block] : []),
    { kind: 'text', text: t.rounding, small: true },
  ] : [];
  const runsBlocks: Block[] = s.stretches.length > 1 && s.stretches.length <= 12
    ? [{ kind: 'heading', text: 'Instalments' }, { kind: 'table', table: { unit: 'Rupees', columns: [{ label: 'Instalment no.', wrap: 1 }, { label: 'Number' }, { label: 'Amount' }], rows: runs } }]
    : [{ kind: 'text', text: `Instalments: ${a.instalments}.` }];
  const blocks: Block[] = [
    { kind: 'title', text: 'Repayment schedule', sub: `${rupee(plan.amount)} at ${plan.ratePct}% per year, ${a.kind === 'emi' ? 'by EMI' : KIND_WORDS[a.kind].label.toLowerCase()}, over ${plan.tenureMonths} months` },
    { kind: 'figures', items: [
      { label: a.hero.label, value: a.hero.figure, note: a.hero.per },
      { label: 'Total interest', value: money(s.interest) },
      { label: s.prepaid ? 'Paid in instalments' : 'Total repayment', value: money(s.paid), note: s.prepaid ? `and ${money(s.prepaid)} prepaid` : 'principal and interest' },
      plan.start ? { label: 'Last instalment', value: monthLabel(s, lastK), note: `${s.count} ${s.count === 1 ? every : every1} of repayment` }
        : { label: 'Repayment period', value: `${s.count} ${s.count === 1 ? every : every1}`, ...(plan.holidayMonths ? { note: `after a ${plan.holidayMonths}-month moratorium` } : {}) },
    ] },
    ...tierBlocks, ...(t && !moved ? [] : runsBlocks),
    { kind: 'limits', drawn: true, limits: { title: 'Principal and total interest', unit: 'Rupees', setsName: '',
      rows: [{ label: 'Principal', value: plan.amount as number, text: rupee(plan.amount) }, { label: 'Total interest', value: s.interest, text: money(s.interest) }] } },
    { kind: 'heading', text: 'Terms of the loan' }, { kind: 'facts', lines: [facts.slice(0, 2), ...facts.slice(2).map((f) => [f])] },
    ...a.notes.map((t): Block => ({ kind: 'text', text: t, small: true })),
  ];
  return {
    title: 'Repayment schedule', header: `Repayment schedule · ${KIND_WORDS[a.kind].label}`,
    footer: preparedLine(today),
    creator: SITE_NAME,
    parts: [
      { name: 'Schedule', section: '1. Terms and summary', blocks },
      { name: 'By year', section: '2. Year-wise schedule', blocks: [{ kind: 'heading', text: 'Year-wise schedule' }, { kind: 'table', table: {
        unit: 'Rupees', columns: [{ label: 'Year', wrap: 1 }, { label: 'Instalments' }, { label: 'Principal' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Interest' }, { label: 'Closing balance' }], rows: years } }] },
      { name: 'By month', section: '3. Month-wise schedule', blocks: [{ kind: 'heading', text: 'Month-wise schedule' }, { kind: 'table', table: {
        unit: 'Rupees', size: 'small', freeze: 1, rows: months,
        columns: [{ label: 'Month', wrap: 1 }, { label: 'Instalment' }, { label: 'Opening balance' }, { label: 'Interest' }, { label: 'Principal' }, { label: 'Paid' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Closing balance' }] } }] },
      { name: 'How', section: '4. Basis of computation', flow: true, blocks: [{ kind: 'heading', text: 'Basis of computation' },
        ...DATA.conventions.map((t): Block => ({ kind: 'text', text: t, small: true })),
        { kind: 'text', small: true, text: `Conventions as at ${dmy(DATA.date)}.` }] },
    ],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const scheduleDoc = issued(briefed(scheduleDocWhole));
