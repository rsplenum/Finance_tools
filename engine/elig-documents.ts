/**
 * The documents a borrower submits with a loan eligibility for its appraisal (DESK-ELIG): the list in
 * `data/elig-documents.json`, each row kept only where its condition holds in the case: payslips for a salary, returns and
 * accounts for a business or a profession, the property's papers where one stands behind the loan. Pure, no DOM.
 */
import DATA from './data/elig-documents.json';
import { assetCost, buysOn, type EligInput, type Eligibility } from './eligibility';
import { openLoans } from './elig-seat';
import type { DscrDocument, DscrDocuments } from './dscr-documents';
import { rs } from './util';

interface Row extends DscrDocument { from: string; when?: string[]; n?: Record<string, number> }

export function eligDocuments(i: EligInput, e: Eligibility): DscrDocuments {
  const has = (...kinds: string[]) => e.lines.some((l) => kinds.includes(l.kind) && l.amount > 0), open = openLoans(e), price = assetCost(i);
  const onLand = ['home', 'mortgage', 'property', 'lrd'].includes(i.loan ?? ''), buys = buysOn(i) && price !== undefined, own = i.own ?? 0;
  const holds: Record<string, boolean> = {
    salary: has('salary'), variable: has('variable', 'bonus'), self: has('business', 'profession'), rent: has('rent'), pension: has('pension') || i.loan === 'pension',
    other: e.lines.some((l) => l.amount > 0 && !['salary', 'variable', 'bonus', 'business', 'profession', 'rent', 'future', 'pension', 'lease'].includes(l.kind)),
    emis: open.length > 0, property: onLand, buys: buys && i.loan === 'home' && !['build', 'improve'].includes(i.purpose ?? ''), builds: i.loan === 'home' && ['build', 'improve', 'plot-build'].includes(i.purpose ?? ''),
    lease: i.loan === 'lrd', goods: buys && i.loan !== 'home', own: buysOn(i) && own > 0,
  };
  const says: Record<string, string> = { emis: rs(open.reduce((s, l) => s + (l.counted ?? 0), 0)), price: rs(price), own: rs(own), each: i.applicants.length > 1 ? 'each applicant' : 'the applicant' };
  const fill = (t: string, n: Record<string, number> = {}) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(n[k] ?? says[k]));
  return { title: DATA.title, groups: DATA.groups.map((g) => ({ id: g.id, title: g.title,
    rows: (g.rows as Row[]).filter((w) => (w.when ?? []).every((k) => holds[k])).map((w) => ({ id: w.id, what: fill(w.what, w.n), why: fill(w.why, w.n) })) })).filter((g) => g.rows.length) };
}
