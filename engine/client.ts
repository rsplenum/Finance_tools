/**
 * A client's books, as the tools read them (SUBS2, docs/rows/SUBS2.md). A client keeps each audited year's figures as
 * typed, in the CMA's heads (engine/data/cma.json); the CMA and the projections take those heads as they are. Two tools
 * want a figure the heads do not hold as typed: the DSCR asks a year's profit before tax, and the client book draws a bar
 * a year of sales and that profit. This file works it, twice, by two routes: the operating statement line by line, and
 * the CMA's own subtotals (`subtotalsOf`, itself checked by cma-check.ts) with the tax added back. Nothing is returned
 * when they disagree past a paisa, or while a line it rests on is not typed: a blank head is never 0 (CLAUDE.md 14).
 * Pure, no DOM.
 */
import { HEADS, subtotalsOf, type HeadId } from './cma';

/** One year's heads, as numbers: a head missing or unreadable is absent, never 0. */
export type YearHeads = Partial<Record<HeadId, number>>;

/** The operating statement's lines a year's profit before tax rests on. */
export const PBT_HEADS: HeadId[] = ['sales', 'otherIncome', 'materials', 'otherDirect', 'employees', 'sga', 'depreciation', 'wcInterest', 'tlInterest'];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Two figures alike to the paisa. */
const same = (a: number, b: number) => Math.abs(a - b) < 0.005;

export type YearProfit = { pbt: number } | { needs: HeadId[] } | { blocked: string };

/**
 * A year's profit before tax: sales and other income, less materials, other direct costs, employees, selling and
 * administration, depreciation and both interests. The second route is the CMA's net profit (after tax) with the tax
 * added back, so it needs the tax typed as well; without it the first route alone stands only when the tax is not a
 * line the year has (never assumed: the tax is then asked).
 */
export function profitOf(f: YearHeads): YearProfit {
  const needs = [...PBT_HEADS, 'tax' as HeadId].filter((h) => !isNum(f[h]));
  if (needs.length) return { needs };
  const v = f as Record<HeadId, number>;
  const pbt = v.sales + v.otherIncome - v.materials - v.otherDirect - v.employees - v.sga - v.depreciation - v.wcInterest - v.tlInterest;
  // The second route: every head of the operating statement but drawings, through the CMA's subtotals.
  const form2 = Object.fromEntries(HEADS.filter((h) => h.form === 'II' && h.id !== 'drawings').map((h) => [h.id, v[h.id as HeadId]])) as YearHeads;
  const sub = subtotalsOf(form2, false);
  if (sub.blocked) return { blocked: sub.blocked };
  if (sub.netProfit === undefined) return { needs: HEADS.filter((h) => h.form === 'II' && h.id !== 'drawings' && !isNum(v[h.id as HeadId])).map((h) => h.id as HeadId) };
  const again = sub.netProfit + v.tax;
  if (!same(pbt, again)) return { blocked: 'The two computations of the profit before tax disagree, so it is not shown. Please report this.' };
  return { pbt };
}

/** The DSCR's lines of a past year, as the client's books give them: the profit worked here, the rest as typed. */
export interface PastLines {
  pbt?: number; tax?: number; depreciation?: number; interestTL?: number; interestOther?: number;
}
/**
 * A year's lines for the DSCR's books (its `SIZING_KEYS`): profit before tax worked above; the tax, depreciation and
 * the two interests are heads the client typed (term-loan interest, and the working-capital interest as the other
 * interest). The principal repaid on term loans is not a head: it is left for the DSCR to ask, never put in.
 */
export function pastLinesOf(f: YearHeads): PastLines {
  const p = profitOf(f), out: PastLines = {};
  if ('pbt' in p) out.pbt = p.pbt;
  if (isNum(f.tax)) out.tax = f.tax;
  if (isNum(f.depreciation)) out.depreciation = f.depreciation;
  if (isNum(f.tlInterest)) out.interestTL = f.tlInterest;
  if (isNum(f.wcInterest)) out.interestOther = f.wcInterest;
  return out;
}

/** A bar a year on the client's card: its sales as typed and its profit before tax, when the year holds both. */
export interface BookBar { year: number; sales?: number; pbt?: number }
export function bookBars(books: Record<number, YearHeads>): BookBar[] {
  return Object.keys(books).map(Number).filter(Number.isFinite).sort((a, b) => a - b).map((year) => {
    const f = books[year], p = profitOf(f), bar: BookBar = { year };
    if (isNum(f.sales)) bar.sales = f.sales;
    if ('pbt' in p) bar.pbt = p.pbt;
    return bar;
  });
}

/**
 * A partner's or a director's own income from the business (SUBS2b): what the firm or the company pays the person, by
 * kind, as the eligibility counts it (engine/data/eligibility.json `incomes`). A firm's or an LLP's partner: their share
 * of its profit, their remuneration and the interest on their capital; a company's director: their salary as director and
 * their commission. Never the firm's or the company's own profit, which is not a person's income.
 */
export type PersonKind = 'share' | 'remuneration' | 'capital' | 'director' | 'commission';
/** The kinds each borrower pays its people, by `tax.json` `borrowers` id; a proprietor's income is the business's own. */
export const PERSON_KINDS: Partial<Record<string, PersonKind[]>> = { firm: ['share', 'remuneration', 'capital'], company: ['director', 'commission'] };
/** A person's year as numbers: a blank or unreadable box is absent, never 0. */
export type PersonYear = Partial<Record<PersonKind, number>>;
/** What comes over to the eligibility from a person's latest year that holds a figure. */
export interface PersonIncome {
  /** The year its April starts (2025 for 2025-26). */
  year: number;
  /** Each figure above nil, in the order of the kinds: each comes over as a line of its own. */
  brings: { kind: PersonKind; amount: number }[];
  /** Each figure at nil or below (a share of a loss): said, never brought, as no income to lend on. */
  left: { kind: PersonKind; amount: number }[];
  /** The figures brought, together, a year. */
  total: number;
}
export function personIncomeOf(years: Record<number, PersonYear>, kinds: PersonKind[]): PersonIncome | undefined {
  const year = Object.keys(years).map(Number).filter(Number.isFinite).sort((a, b) => b - a).find((y) => kinds.some((k) => isNum(years[y][k])));
  if (year === undefined) return undefined;
  const f = years[year], all = kinds.filter((k) => isNum(f[k])).map((kind) => ({ kind, amount: f[kind] as number }));
  const brings = all.filter((x) => x.amount > 0);
  return { year, brings, left: all.filter((x) => x.amount <= 0), total: brings.reduce((s, x) => s + x.amount, 0) };
}
