/**
 * The repayment schedule as words and rupees (the loan's life, Rahul's eighth review, point 3), shared by the DSCR and the
 * project report (O2) so the page's picture and the papers read the same: every month, grouped by financial year with the
 * year's totals, the loan and its whole interest, and the months the life turns on. Every figure is the engine's
 * (`Amortization`, engine/dscr.ts); nothing is worked out here but the words.
 */
import type { Amortization } from '../../../engine/dscr';
import type { YearDebt } from '../../../engine/loan';
import { inShort, type Block, type Cell, type Chart, type Row } from '../doc/doc';
import { castWithTotal } from '../../../engine/cast';
import { inr } from '../../../engine/util';
import { rupees } from '../money';

type Money<K extends string> = Record<K, string> & { n: Record<K, number> };
/** A month and a year of the schedule: rounded rupees in words, and the engine's exact figures in `n`. */
/** `holiday`: one of the loan's holiday months, by the holiday asked, never by "no instalment yet": a quarterly loan's
 * first instalment can fall up to two months after its holiday ends (review of #327). */
export type MonthView = Money<'opening' | 'interest' | 'principal' | 'paid' | 'closing'> & { ym: string; month: string; instalment?: number; holiday?: true };
export type ScheduleYear = Money<'interest' | 'principal' | 'closing'> & { fy: string; months: MonthView[]; paid?: string };
/** A month the loan's life turns on (Rahul's eighth review, point 3): its first instalment, the first month the
 * instalment repays more of the loan than it pays in interest, the month the balance is first half the loan or less,
 * and the last instalment. Months chosen from the engine's rows, never a figure worked out. */
export interface ScheduleMark { kind: 'first' | 'cross' | 'half' | 'last'; ym: string; month: string }
/** The repayment schedule: the instalment in words, the loan and its whole interest (the engine's), the months the life
 * turns on, then each year with its months. */
export interface ScheduleView {
  level: string; years: ScheduleYear[];
  loan: string; interest: string; n: { loan: number; interest: number };
  /** The year table's ruled total (POL3): what is repaid and the interest over the loan, the years' printed figures adding to it. */
  total: { principal: string; interest: string; paid?: string };
  /** Everything paid over the loan, instalments and lump sums, from the engine (the schedule tool's Total paid). */
  paid?: string;
  /** Under the year table's total, when the principal repaid is not the loan borrowed: why (UX-124). */
  why?: string;
  /** Instalments in all. */
  count: number;
  marks: ScheduleMark[];
  /** The holiday's interest is owed and paid in one sum at its end, never added to the loan (review of #327, point 2). */
  lump?: true;
}
/** How the loan is repaid, as both tools name it. */
export type RepaymentWay = 'emi' | 'monthly' | 'stepped' | 'quarterly';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthText = (ym: string) => `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const monthShort = (ym: string) => `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1].slice(0, 3)} ${ym.slice(0, 4)}`;
/** A stepped instalment's yearly rise (engine/loan.ts), as a percentage. */
export const stepWords = (step: number) => `${+(step * 100).toFixed(1)}%`;

/** Rounded rupees for the screen, with the exact figures beside them. */
function money<K extends string>(from: Record<K, number>, keys: readonly K[]): Money<K> {
  const words = Object.fromEntries(keys.map((k) => [k, inr(from[k])])) as Record<K, string>;
  return { ...words, n: Object.fromEntries(keys.map((k) => [k, from[k]])) as Record<K, number> };
}
type MonthRow = Amortization['months'][number];

/** The repayment schedule in words and rupees: every month, grouped by financial year with the year's totals; the first
 * `holiday` months (the loan's holiday, the engine's rows starting with its first month) marked as the holiday. */
/** `printed`: the years cast (`castSchedule`, engine/cast-dscr.ts, CAST2), so the balance is last year's printed balance
 * less the printed principal; the words are those, `n` stays the engine's. */
export function scheduleView(a: Amortization, repayment?: RepaymentWay, step = 0, holiday = 0, lump = false, printed?: YearDebt[]): ScheduleView {
  const loan = a.months[0]?.opening ?? 0, inHoliday = new Set(a.months.slice(0, Math.max(0, holiday)).map((m) => m.month)), paying = a.months.filter((m) => m.instalment);
  const mark = (kind: ScheduleMark['kind'], m: MonthRow | undefined): ScheduleMark[] => (m ? [{ kind, ym: m.month, month: monthShort(m.month) }] : []);
  const first = paying[0], cross = paying.find((m) => m.principal > m.interest), half = paying.find((m) => m.closing <= loan / 2);
  const one = first !== undefined && first === paying[paying.length - 1];
  // A loan repaid by one payment has one mark, not three on the same month.
  const marks = one ? mark('last', first) : [...mark('first', first), ...(cross && cross !== first ? mark('cross', cross) : []), ...mark('half', half), ...mark('last', paying[paying.length - 1])]
    .sort((x, y) => x.ym.localeCompare(y.ym));
  // The years' repaid and interest cast (engine/cast.ts): each a whole rupee, adding to the ruled total under them.
  const repaid = castWithTotal((printed ?? a.years).map((y) => y.principal)), paidIn = castWithTotal((printed ?? a.years).map((y) => y.interest));
  return {
    loan: inr(loan), interest: inr(a.totalInterest), n: { loan, interest: a.totalInterest },
    total: { principal: inr(repaid.total), interest: inr(paidIn.total) },
    count: paying.reduce((k, m) => Math.max(k, m.instalment ?? 0), 0),
    marks, ...(lump ? { lump: true as const } : {}),
    level: repayment === 'emi'
      ? `EMI ${rupees(a.level)} per month, interest included, to the nearest rupee.`
      : repayment === 'stepped' ? `${rupees(a.level)} per month in the first year, interest included, rising ${stepWords(step)} per year.`
      : `Principal ${rupees(a.level)} per ${repayment === 'quarterly' ? 'quarter' : 'month'}, and interest on the balance every month.`,
    years: a.years.map((y, k) => ({
      fy: y.fy, ...money(y, ['interest', 'principal', 'closing'] as const), principal: inr(repaid.parts[k]), interest: inr(paidIn.parts[k]), closing: inr((printed?.[k] ?? y).closing),
      months: a.months.filter((m) => m.fy === y.fy).map((m) => ({
        ym: m.month, month: monthShort(m.month), ...money(m, ['opening', 'interest', 'principal', 'paid', 'closing'] as const),
        ...(m.instalment ? { instalment: m.instalment } : {}), ...(inHoliday.has(m.month) ? { holiday: true as const } : {}),
      })),
    })),
  };
}

/**
 * The loan's life on paper (O2, show-dont-tell "A schedule"; the papers carry the page's pictures): a row a year, what is
 * repaid and the interest as two bars on one scale, the balance left at the year's end beside the year, each in the
 * rupees the page's year by year shows (the papers hold no figure the page did not show). The DSCR's and the project
 * report's papers alike, above the tables.
 */
export function scheduleChart(sch: ScheduleView): Chart {
  // UX-43.10: in lakh or crore, the balance on the same scale as the bars, the unit said once.
  return inShort({
    // FLOW1, point 3: the words once, in the line above the rows; each row's note is the balance alone.
    title: 'The loan year by year: what is repaid and the interest', unit: '',
    names: ['Repaid', 'Interest'], tightName: '',
    rows: sch.years.map((y) => ({ label: y.fy, values: [y.n.principal, y.n.interest] as [number, number],
      texts: [y.principal, y.interest] as [string, string], note: y.closing })),
  }, ', repaid / interest; beside each year, the balance at its end', { values: sch.years.map((y) => y.n.closing), note: (t) => t });
}

/**
 * The term loan month by month as the paper prints it (D-DOC-41, Rahul 22-12-2026): the month, the instalment's number,
 * the interest, the principal and the balance at the month's end, in two sets on a page, read down the left and then
 * down the right; each financial year closed by its own totals in bold (the engine's, `ScheduleYear`), so a year's
 * interest and principal read straight across to the profit and loss and the DSCR. Left off: the balance at a month's
 * start (the line above's at its end) and what is paid, where that is the interest and the principal together; where a
 * month pays something else (interest added to the loan, or paid in one sum), the paid column stays. The instalment and
 * the moratorium are said once, over the table, in the schedule's own figures.
 */
export function monthsOnPaper(sch: ScheduleView): Block[] {
  const money = (text: string, value: number): Cell => ({ text, figure: { value, kind: 'amount', decimals: 0 } });
  const all = sch.years.flatMap((y) => y.months), paying = all.filter((m) => m.instalment && !m.holiday), held = all.filter((m) => m.holiday);
  const plainPaid = all.every((m) => Math.abs(m.n.paid - m.n.interest - m.n.principal) < 1);
  const said: string[] = [];
  // An equated instalment is said once where every one but the last is the same sum.
  const body = paying.slice(0, -1), last = paying[paying.length - 1];
  if (plainPaid && body.length > 1 && body.every((m) => Math.abs(m.n.paid - body[0].n.paid) < 0.5))
    said.push(`Instalment: ₹${body[0].paid} per month${last && Math.abs(last.n.paid - body[0].n.paid) >= 0.5 ? `, the last ₹${last.paid}` : ''}.`);
  if (held.length) {
    const span = held.length > 1 ? `${held[0].month} to ${held[held.length - 1].month}` : held[0].month;
    const served = held.every((m) => Math.abs(m.n.paid - m.n.interest) < 1 && m.n.principal < 0.5), even = held.every((m) => Math.abs(m.n.interest - held[0].n.interest) < 0.5);
    said.push(`Moratorium: ${span}${served ? (even ? `; interest of ₹${held[0].interest} per month is paid as it falls due` : '; each month’s interest is paid as it falls due') : ''}.`);
  }
  const row = (m: (typeof all)[number]): Row => ({ cells: [
    { text: monthShort(m.ym) }, m.instalment ? { text: String(m.instalment), figure: { value: m.instalment, kind: 'count' as const, decimals: 0 } } : { text: '' },
    money(m.interest, m.n.interest), money(m.principal, m.n.principal), ...(plainPaid ? [] : [money(m.paid, m.n.paid)]), money(m.closing, m.n.closing),
  ] });
  return [
    ...(said.length ? [{ kind: 'text', text: said.join(' '), small: true, paper: true } as Block] : []),
    { kind: 'table', paper: true, table: {
      unit: 'Amounts in rupees', size: 'small', sets: 2,
      columns: ['Month', 'No.', 'Interest', 'Principal', ...(plainPaid ? [] : ['Paid']), 'Balance'].map((label) => ({ label })),
      rows: sch.years.flatMap((y): Row[] => [
        ...y.months.map(row),
        { kind: 'total', cells: [{ text: `FY ${y.fy}` }, { text: '' }, money(y.interest, y.n.interest), money(y.principal, y.n.principal), ...(plainPaid ? [] : [{ text: '' }]), money(y.closing, y.n.closing)] },
      ]),
    } },
  ];
}
