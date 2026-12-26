/**
 * The documents a borrower submits with a CMA for a cash credit or working-capital assessment (DESK-CMA): the list in
 * `data/cma-documents.json`, each row kept only where its condition holds in the case. A fresh limit has no limit held; one
 * held and sought no higher is a renewal, sought higher an enhancement. Pure, no DOM; every amount is the case's own.
 */
import DATA from './data/cma-documents.json';
import { rs as rupees } from './util';
import type { Cma, CmaInput } from './cma';

export type CmaProposal = 'fresh' | 'renewal' | 'enhancement';
export interface CmaDocument { id: string; what: string; why: string }
export interface CmaDocuments { proposal: CmaProposal; name: string; groups: { id: string; title: string; rows: CmaDocument[] }[] }
interface Row extends CmaDocument { source: string; when?: string[]; n?: Record<string, number> }

export function cmaDocuments(r: Cma, input: Pick<CmaInput, 'quasiEquity' | 'collateral'>): CmaDocuments {
  const y = r.years[r.years.length - 1], held = r.existingLimit, up = r.proposed - held;
  const proposal: CmaProposal = !(held > 0) ? 'fresh' : up > 0.5 ? 'enhancement' : 'renewal';
  const rs = (n: number) => rupees(Math.round(n)), offered = input.collateral ?? 0, promoter = y.f.promoterLoans;
  const holds: Record<string, boolean> = {
    existing: held > 0, enhancement: proposal === 'enhancement', term: r.years.some((x) => x.kind !== 'audited' && x.f.termLoans > 0),
    quasi: !!input.quasiEquity && promoter > 0, collateral: offered > 0,
  };
  const says: Record<string, string> = {
    estimate: (r.years.find((x) => x.kind === 'estimate') ?? y).fy, existing: rs(held), increase: rs(up), promoter: rs(promoter), collateral: rs(offered),
  };
  const fill = (t: string, n: Record<string, number> = {}) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(n[k] ?? says[k]));
  return {
    proposal, name: DATA.proposals[proposal],
    groups: DATA.groups.map((g) => ({
      id: g.id, title: g.title,
      rows: (g.rows as Row[]).filter((w) => (w.when ?? []).every((k) => holds[k])).map((w) => ({ id: w.id, what: fill(w.what, w.n), why: fill(w.why, w.n) })),
    })).filter((g) => g.rows.length),
  };
}
