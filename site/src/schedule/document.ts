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
import type { CashWhat, Take } from '../../../engine/cash';
import { MONTH_NAMES } from './cash';
import { EVERY_WORD, KIND_WORDS, TIER_SET_WORDS, monthLabel, tierDrawingOf, type Answer } from './model';

/** The mode of repayment as the paper names it: the page's own words for a schedule from cash speak to its reader. */
const MODE = (k: Answer['kind']) => (k === 'cash' ? 'Instalments designed from the cash available' : KIND_WORDS[k].label);
const dmy = (iso: string) => iso.split('-').reverse().join('-');
const amount = (n: number, exact: boolean): Cell => {
  const d = exact && Math.abs(n - Math.round(n)) >= 0.005 ? 2 : 0;
  return { text: inr(n, d), figure: { value: d ? n : Math.round(n), kind: 'amount', decimals: d } };
};

const rupee = (n: number | undefined) => `₹${inr(n as number)}`;
/** Where the cash comes from and how the instalments take it, in the paper's words (Voice 2): the page's own are its reader's. */
const SOURCE: Record<CashWhat, string> = { income: 'Monthly surplus', rent: 'Rental income', freed: 'Cash released on closure of an existing loan', season: 'Seasonal income', once: 'One-time receipt' };
const BASIS: Record<Take, string> = {
  even: 'Equated instalment, reduced only where the cash available is less', share: 'Instalment at a uniform share of the cash available', equal: 'Equal principal, with interest on the reducing balance',
  first: 'Higher principal in the earlier years', later: 'Higher principal in the later years', soonest: 'Entire cash available applied to the loan', own: 'Principal as specified for each period',
};
/** The terms typed beyond the default path, each said as typed: the kind's own, then each prepayment and rate change. */
function termsOf(plan: Answer['plan']): [string, string][] {
  const out: [string, string][] = [];
  if (plan.kind === 'step') out.push(['Step each year', `${plan.stepPct}%`]);
  if (plan.kind === 'balloon') out.push(['Balloon with the last instalment', rupee(plan.balloon)]);
  if (plan.kind === 'staggered') out.push(['Each year’s share of the loan', (plan.shares ?? []).map((x) => `${x}%`).join(', ')]);
  if (plan.kind === 'tiered') out.push(['Tiers', `EMI set for ${TIER_SET_WORDS[plan.tierSet ?? 'every'].toLowerCase()}: ${(plan.tiers ?? []).map((t) => `${t.count} ${t.instalment === undefined ? 'worked out' : `at ${rupee(t.instalment)}`}${t.surplus === undefined ? '' : `, surplus ${rupee(t.surplus)}`}`).join('; then ')}`]);
  if (plan.kind === 'negotiated') out.push(['Agreed principal', (plan.runs ?? []).map((t) => (t.principal === undefined ? `${t.count} repaying the rest` : `${t.count} of ${rupee(t.principal)}`)).join(', then ')]);
  if (plan.kind === 'cash' && plan.cash) {
    for (const x of plan.cash.streams) out.push([SOURCE[x.what], `${rupee(x.amount)}${x.what === 'once' ? ` in month ${x.from}` : `${x.what === 'season' ? ` in each of ${(x.months ?? []).map((m) => MONTH_NAMES[m - 1]).join(', ')}` : ' per month'}, month ${x.from} to ${x.to ?? plan.tenureMonths}${x.risePct ? `, increasing ${x.risePct}% every 12 months` : ''}`}`]);
    if ((plan.cash.cover ?? 1) > 1) out.push(['Cushion retained', `Cash available not less than ${plan.cash.cover!.toFixed(2)} times each instalment`]);
    out.push(['Basis of instalments', BASIS[plan.cash.take]]);
    if (plan.cash.take === 'own') out.push(['Principal specified', (plan.runs ?? []).map((t) => (t.principal === undefined ? `${t.count} repaying the balance` : `${t.count} of ${rupee(t.principal)}`)).join(', then ')]);
  }
  for (const x of plan.prepay ?? []) out.push(['Lump sum', `${rupee(x.amount)} with instalment ${x.at}, then ${x.then === 'sooner' ? 'the instalment kept, finishing sooner' : 'the end kept, a smaller instalment'}`]);
  for (const x of plan.rates ?? []) out.push(['Rate change', `${x.ratePct}% p.a. from instalment ${x.at}`]);
  return out;
}

export function fileName(a: Answer | undefined, ext: string) {
  return `Repayment schedule${a ? ` - ${MODE(a.kind)}` : ''}.${ext}`;
}

function scheduleDocWhole(a: Answer | undefined, today: string): Doc | undefined {
  if (!a || a.blocked.length) return undefined;
  const { s, plan } = a, exact = Boolean(plan.exact), every = EVERY_WORD[plan.every as 1];
  const facts: [string, string][] = [
    ['Loan amount', `₹${inr(plan.amount as number)}${a.cashMost ? '' : a.largest !== undefined ? ', the maximum repayable in tiers' : ''}`], ['Rate of interest', `${plan.ratePct}% p.a.`],
    ...(a.cashMost ? [['Basis of loan amount', 'Maximum eligible loan supported by the cash available'] as [string, string]] : []),
    ['Total tenure', `${plan.tenureMonths} months, including any moratorium`],
    ['Moratorium', plan.holidayMonths ? `${plan.holidayMonths} months, interest ${plan.holidayInterest === 'added' ? 'capitalised' : 'serviced monthly'}` : 'None'],
    ['Mode of repayment', `${MODE(a.kind)}, one instalment every ${every}${plan.interestMonthly && every !== 'month' && !isLevel(a.kind) ? ', interest serviced monthly' : ''}`],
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
    amount(s.principal, exact), ...(s.prepaid ? [amount(s.prepaid, exact)] : []), amount(s.interest, exact), { text: '' }] });
  // Say it once (REP1): the holiday named in a band over its months, never "Holiday" on each; the instalments where they start.
  const held = (k: number) => k <= (plan.holidayMonths ?? 0);
  const cash = plan.kind === 'cash', left = a.cash?.left ?? 0;
  const months: Row[] = s.rows.flatMap((r): Row[] => [
    ...(held(r.k) && r.k === 1 ? [{ kind: 'head' as const, cells: [{ text: HOLIDAY_BAND }] }] : []),
    ...(!held(r.k) && r.k > 1 && held(r.k - 1) ? [{ kind: 'head' as const, cells: [{ text: INSTALMENTS_BAND }] }] : []),
    { cells: [{ text: monthLabel(s, r.k).replace(/^Month (\d+)$/, '$1') }, { text: r.instalment ? String(r.instalment) : '' },
      amount(r.opening, exact), amount(r.interest, exact), amount(r.principal, exact), amount(r.paid, exact), ...(cash ? [held(r.k) ? { text: '' } : amount(r.cash ?? 0, exact)] : []), ...(s.prepaid ? [amount(r.prepaid ?? 0, exact)] : []), amount(r.closing, exact)] },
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
  // Designed from cash: each stretch of cash against the instalments it pays, and what stays unpaid (UX-124).
  const highest = s.largest - s.first >= 1, varies = s.stretches.length > 1;
  const cashBlocks: Block[] = cash ? [
    ...(left > 0 ? [{ kind: 'text', text: `The cash available does not repay the loan within the tenure. ${money(left)} of principal remains outstanding after month ${plan.tenureMonths}.` } as Block] : []),
    ...(a.cash?.phases.length ? [{ kind: 'heading', text: 'Cash available and instalments' } as Block, { kind: 'table', table: { unit: 'Rupees',
      columns: [{ label: 'Months', wrap: 1 }, { label: `Cash available per ${every}` }, { label: `Instalment per ${every}` }, { label: 'Total interest' }, { label: 'Total principal' }, { label: 'Closing balance' }],
      rows: a.cash.phases.map((x): Row => ({ cells: [{ text: x.holiday ? `${x.months} (moratorium)` : x.months }, x.n.cash > 0 ? amount(x.n.cash, exact) : { text: '' },
        x.n.high - x.n.low < 1 ? amount(x.n.high, exact) : { text: `${inr(x.n.low)} to ${inr(x.n.high)}` }, amount(x.n.interest, exact), amount(x.n.principal, exact), amount(x.n.closing, exact)] })) } } as Block] : []),
  ] : [];
  const blocks: Block[] = [
    { kind: 'title', text: 'Repayment schedule', sub: `${rupee(plan.amount)} at ${plan.ratePct}% p.a., ${a.kind === 'emi' ? 'by EMI' : MODE(a.kind).toLowerCase()}, over ${plan.tenureMonths} months` },
    { kind: 'figures', items: [
      cash ? { label: varies ? 'First instalment' : 'Instalment', value: money(s.first), note: highest ? `highest ${money(s.largest)}` : varies ? `last ${money(s.last)}` : `per ${every}` } : { label: a.hero.label, value: a.hero.figure, note: a.hero.per },
      { label: 'Total interest', value: money(s.interest) },
      { label: s.prepaid ? 'Paid in instalments' : 'Total repayment', value: money(s.paid), note: s.prepaid ? `and ${money(s.prepaid)} prepaid` : 'principal and interest' },
      left > 0 ? { label: 'Balance outstanding', value: money(left), note: `after ${plan.tenureMonths} months` } : plan.start ? { label: 'Last instalment', value: monthLabel(s, lastK), note: `${s.count} ${s.count === 1 ? every : every1} of repayment` }
        : { label: 'Repayment period', value: `${s.count} ${s.count === 1 ? every : every1}`, ...(plan.holidayMonths ? { note: `after a ${plan.holidayMonths}-month moratorium` } : {}) },
    ] },
    ...tierBlocks, ...cashBlocks, ...(cash && a.cash?.phases.length ? [] : t && !moved ? [] : runsBlocks),
    ...(cash ? [] : [{ kind: 'limits', drawn: true, limits: { title: 'Principal and total interest', unit: 'Rupees', setsName: '',
      rows: [{ label: 'Principal', value: plan.amount as number, text: rupee(plan.amount) }, { label: 'Total interest', value: s.interest, text: money(s.interest) }] } } as Block]),
    { kind: 'heading', text: 'Terms of the loan' }, { kind: 'facts', lines: [facts.slice(0, 2), ...facts.slice(2).map((f) => [f])] },
    ...(cash ? [] : a.notes).map((t): Block => ({ kind: 'text', text: t, small: true })),
  ];
  return {
    title: 'Repayment schedule', header: `Repayment schedule · ${MODE(a.kind)}`,
    footer: preparedLine(today),
    creator: SITE_NAME,
    parts: [
      { name: 'Schedule', section: '1. Terms and summary', blocks },
      { name: 'By year', section: '2. Year-wise schedule', blocks: [{ kind: 'heading', text: 'Year-wise schedule' }, { kind: 'table', table: {
        unit: 'Rupees', columns: [{ label: 'Year', wrap: 1 }, { label: 'Instalments' }, { label: 'Principal' }, ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Interest' }, { label: 'Closing balance' }], rows: years } }] },
      { name: 'By month', section: '3. Month-wise schedule', blocks: [{ kind: 'heading', text: 'Month-wise schedule' }, { kind: 'table', table: {
        unit: 'Rupees', size: 'small', freeze: 1, rows: months,
        columns: [{ label: 'Month', wrap: 1 }, { label: 'Instalment' }, { label: 'Opening balance' }, { label: 'Interest' }, { label: 'Principal' }, { label: 'Paid' }, ...(cash ? [{ label: 'Cash available' }] : []), ...(s.prepaid ? [{ label: 'Prepaid' }] : []), { label: 'Closing balance' }] } }] },
      { name: 'How', section: '4. Basis of computation', flow: true, blocks: [{ kind: 'heading', text: 'Basis of computation' },
        ...DATA.conventions.map((t): Block => ({ kind: 'text', text: t, small: true })),
        ...(cash ? DATA.cash : []).map((t): Block => ({ kind: 'text', text: t, small: true })),
        { kind: 'text', small: true, text: `Conventions as at ${dmy(DATA.date)}.` }] },
    ],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const scheduleDoc = issued(briefed(scheduleDocWhole));
