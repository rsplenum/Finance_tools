/**
 * The documents a borrower submits with a loan eligibility for its appraisal (DESK-ELIG): the list in
 * `data/elig-documents.json`, each row kept only where its condition holds in the case: payslips for a salary, returns and
 * accounts for a business or a profession, the property's papers where one stands behind the loan; each existing loan
 * by its name, and the closure letter of each one to be closed (ELIG-PAPER6). Pure, no DOM.
 */
import DATA from './data/elig-documents.json';
import { assetCost, buysOn, type EligInput, type Eligibility } from './eligibility';
import { openLoans } from './elig-seat';
import type { DscrDocument, DscrDocuments } from './dscr-documents';
import { loanName } from './loan-name';
import { rs } from './util';

interface Row extends DscrDocument { from: string; when?: string[]; n?: Record<string, number> }

export function eligDocuments(i: EligInput, e: Eligibility): DscrDocuments {
  const at = (first: boolean | undefined, ...kinds: string[]) => e.lines.some((l) => kinds.includes(l.kind) && l.amount > 0 && (first === undefined || (l.who <= 1) === first)), has = (...kinds: string[]) => at(undefined, ...kinds), open = openLoans(e), price = assetCost(i);
  const onLand = ['home', 'mortgage', 'property', 'lrd'].includes(i.loan ?? ''), buys = buysOn(i) && price !== undefined, own = i.own ?? 0;
  const shut = (e.loans ?? []).filter((l) => l.closed && !l.soon), ending = (e.loans ?? []).filter((l) => l.soon && (l.monthsLeft ?? 0) > 0), names = (ls: { k: number }[]) => [...ls].sort((a, b) => a.k - b.k).map((l) => loanName(i.loans, l.k)).join(', ');
  const booked = i.applicants.reduce((s, a) => s + (a.plInterest ?? 0), 0), many = i.applicants.length, emiOf = (ls: { k: number }[]) => ls.reduce((s, l) => s + (i.loans?.[l.k]?.emi ?? 0), 0);
  const holds: Record<string, boolean> = {
    salary: at(true, 'salary'), variable: has('variable'), bonus: has('bonus'), self: at(true, 'business', 'profession'),
    depreciation: i.applicants.some((a) => a.incomes.some((l) => (l.depreciation ?? 0) > 0)), plInterest: booked > 0, co: many > 1, coSalary: at(false, 'salary'), coSelf: at(false, 'business', 'profession'), closing: shut.length > 0, ending: ending.length > 0, rent: has('rent'), pension: has('pension') || i.loan === 'pension',
    other: e.lines.some((l) => l.amount > 0 && !['salary', 'variable', 'bonus', 'business', 'profession', 'rent', 'future', 'pension', 'lease', 'addback'].includes(l.kind)),
    emis: open.length > 0, property: onLand, buys: buys && i.loan === 'home' && !['build', 'improve'].includes(i.purpose ?? ''), builds: i.loan === 'home' && ['build', 'improve', 'plot-build'].includes(i.purpose ?? ''),
    lease: i.loan === 'lrd', goods: buys && i.loan !== 'home', own: buysOn(i) && own > 0,
  };
  const says: Record<string, string> = { emis: rs(open.reduce((s, l) => s + (l.counted ?? 0), 0)), price: rs(price), own: rs(own), each: many > 1 ? 'each applicant' : 'the applicant', co: many > 2 ? 'each co-applicant' : 'the co-applicant',
    loans: i.loans?.length ? names(open) : 'each existing loan', closing: names(shut), closingEmi: rs(emiOf(shut)), ending: names(ending), plInterest: rs(booked) };
  const fill = (t: string, n: Record<string, number> = {}) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(n[k] ?? says[k]));
  return { title: DATA.title, groups: DATA.groups.map((g) => ({ id: g.id, title: g.title,
    rows: (g.rows as Row[]).filter((w) => (w.when ?? []).every((k) => holds[k])).map((w) => ({ id: w.id, what: fill(w.what, w.n), why: fill(w.why, w.n) })) })).filter((g) => g.rows.length) };
}
