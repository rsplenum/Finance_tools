/**
 * The documents a borrower submits with a DSCR statement for a term loan's appraisal (DESK-DSCR): the list in
 * `data/dscr-documents.json`, each row kept only where its condition holds in the case: an existing loan's papers where one
 * runs, the partners' deed for a firm, quotations where the loan buys assets. Pure, no DOM; every amount is the case's own.
 */
import DATA from './data/dscr-documents.json';
import { rs } from './util';

/** The case as the list reads it: a fact not given is left out, and its rows with it. */
export interface DscrPapersCase {
  first: string; last: string;
  borrower?: string;
  existing?: boolean; workingCapital?: boolean; newAsset?: boolean;
  /** The years typed as they stand, with no loan scheduled here. */
  ownFigures?: boolean;
  /** The owners' drawings a year, when they are deducted. */
  drawings?: number;
}
export interface DscrDocument { id: string; what: string; why: string }
export interface DscrDocuments { title: string; groups: { id: string; title: string; rows: DscrDocument[] }[] }
interface Row extends DscrDocument { from: string; when?: string[]; n?: Record<string, number> }

const OWNERS: Record<string, [owners: string, each: string]> = { proprietor: ['proprietor', 'the proprietor'], firm: ['partners', 'each partner'], company: ['directors', 'each director'] };

export function dscrDocuments(c: DscrPapersCase): DscrDocuments {
  const who = c.borrower && OWNERS[c.borrower], [owners, each] = who || ['promoters', 'each promoter'];
  const holds: Record<string, boolean> = {
    existing: !!c.existing, wc: !!c.workingCapital, asset: !!c.newAsset, own: !!c.ownFigures, drawings: (c.drawings ?? 0) > 0,
    firm: c.borrower === 'firm', company: c.borrower === 'company', unsaid: !who,
  };
  const says: Record<string, string> = { first: c.first, last: c.last, owners, each, drawings: rs(Math.round(c.drawings ?? 0)) };
  const fill = (t: string, n: Record<string, number> = {}) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(n[k] ?? says[k]));
  return {
    title: DATA.title,
    groups: DATA.groups.map((g) => ({
      id: g.id, title: g.title,
      rows: (g.rows as Row[]).filter((w) => (w.when ?? []).every((k) => holds[k])).map((w) => ({ id: w.id, what: fill(w.what, w.n), why: fill(w.why, w.n) })),
    })).filter((g) => g.rows.length),
  };
}
