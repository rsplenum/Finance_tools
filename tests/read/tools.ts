/** The notes of the other tools, finished with a made-up case's own figures: `npm run notes -- dscr` (or cma, report,
 * projections). The cases are the tools' own fictional ones, bent until each note is raised. Nobody's case. */
import { cma, type Cma, type CmaInput, type Figures, type YearId } from '../../engine/cma';
import { cmaOfficerQueries } from '../../engine/cma-officer';
import { fyRange, planStatement, type ProjectionYear } from '../../engine/dscr';
import { dscrOfficerQueries } from '../../engine/dscr-officer';
import type { DscrCase } from '../../engine/dscr-plan';
import type { LoanTerms } from '../../engine/loan';
import { officerQueries, type OfficerAsk } from '../../engine/officer';
import type { ReportInput } from '../../engine/report';
import { EXAMPLE } from '../../site/src/cma/example';
import { exampleState, preview, rulesFor, shortState, type ProjState } from '../../site/src/projections/model';
import { specimenInput } from '../../site/src/report/specimen';

type Said = Record<string, string[]>;
interface Note { id: string; eq?: string; says: string; question?: string }
/** A note as the page prints it: its equation, then after the mark what it means and what to do. */
const line = (q: Note) => `[${q.id}] ${q.eq ? `${q.eq} ¦ ` : ''}${q.says}${q.question ? ` ${q.question}` : ''}`;

const YEAR = { assetIncome: 0, depreciation: 1_00_000, nonCash: 0, interestOther: 0, leaseRentals: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25 };
const years = (over: Partial<ProjectionYear> = {}, n = 16): ProjectionYear[] => fyRange('2026-27', n).map((fy) => ({ fy, pbdit: 8_00_000, ...YEAR, ...over }));
const LOAN: LoanTerms = { amount: 12_00_000, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, instalments: 48, frequency: 'monthly', style: 'equal-principal' };
const dscrCase = (o: Partial<DscrCase> = {}): DscrCase => ({ proj: years(), shown: 4, loan: LOAN, def: { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' }, target: { average: 1.5, minimum: 1.25 }, ...o });
export const DSCR: Record<string, DscrCase> = {
  'short of cash': dscrCase({ proj: years({ drawings: 2_40_000 }) }),
  'a part year': dscrCase({ loan: { ...LOAN, disbursed: '2026-12' }, proj: years({ pbdit: 5_60_000 }) }),
  'a firm, no drawings': dscrCase({ proj: years({ taxBy: 'firm', taxPct: undefined }) }),
  'rests on depreciation': dscrCase({ proj: years({ pbdit: 5_00_000, depreciation: 5_00_000, taxPct: 0 }), loan: { ...LOAN, amount: 10_00_000 } }),
  'running loans': dscrCase({ proj: years({ otherLoansInterest: 25_000, otherLoansPrincipal: 1_50_000 }) }),
  'interest on the cash credit': dscrCase({ target: { minimum: 1.25 } as DscrCase['target'], proj: years({ interestOther: 1_60_000 }) }),
  'a long moratorium': dscrCase({ loan: { ...LOAN, moratoriumMonths: 18, instalments: 60 }, shown: 7 }),
  'thin on the rate': dscrCase({ target: { minimum: 1.6 } as DscrCase['target'] }),
};
/** What the page says where the case cannot be worked out: the reasons themselves. */
const stopped = (r: object): string[] => Object.values(r).flat().map((t) => `[missing] ${typeof t === 'string' ? t : JSON.stringify(t)}`);
export const dscrOf = (c: DscrCase): string[] => { const p = planStatement(c.proj, c.loan, c.def, c.start); return 'statement' in p ? dscrOfficerQueries(c, p).map(line) : stopped(p); };
export const dscrSaid = (): Said => Object.fromEntries(Object.entries(DSCR).map(([name, c]) => [name, dscrOf(c)]));

const IDS: YearId[] = ['a1', 'a2', 'a3', 'est', 'proj'], L = 1e5;
const books = (over: Record<string, number> = {}, more: Partial<CmaInput> = {}): CmaInput => {
  const figures = Object.fromEntries(IDS.map((id, i) => [id, Object.fromEntries(Object.entries(EXAMPLE.rows as Record<string, number[]>).map(([k, v]) => [k, Math.round(v[i] * L)]))])) as unknown as Record<YearId, Figures>;
  for (const [k, v] of Object.entries(over)) (figures.proj as Record<string, number>)[k] = Math.round(v * L);
  return { startYear: 2026, figures, existingLimit: 70 * L, ...more };
};
export const CMA: Record<string, CmaInput> = {
  'as given': books(), 'a machine on the cash credit': books({ netBlock: 140, bankWc: 125 }),
  'sales up without assets': books({ sales: 712, netBlock: 64, cash: 290.8, reserves: 244.8 }), 'materials too low': books({ materials: 299, cash: 91.8, reserves: 91.8 }),
  'slow debtors': books({ debtors: 110, cash: 0.8 }), 'fast debtors': books({ debtors: 7, cash: 103.8 }),
  'slow stock': books({ stock: 100, cash: 12.8 }), 'suppliers paid sooner': books({ creditors: 15, cash: 25.8 }), 'drawings above the profit': books({ drawings: 70, reserves: 10, cash: 10 }),
  'promoters’ loans leave': books({ promoterLoans: 5, cash: 42.8 }, { quasiEquity: true }), 'cash below nil': books({ cash: -7 }),
};
/** Read at the tool's own levels, and at higher ones, where the notes on the ISCR, the DSCR and the debts are raised. */
export function cmaOf(x: CmaInput): string[] {
  const r = cma(x), done = !('needs' in r || 'blocked' in r), at = (levels?: object) => cmaOfficerQueries(x, done ? r as Cma : undefined, levels ? { levels } : undefined).map(line);
  return [...new Set([...(done ? [] : stopped(r)), ...at(), ...(done ? at({ iscr: 5, dscrLowest: 4, tolTnw: 1 }) : [])])];
}
export const cmaSaid = (): Said => Object.fromEntries(Object.entries(CMA).map(([name, x]) => [name, cmaOf(x)]));

const of = (id: 'snacks' | 'boxes' | 'laundry') => specimenInput(id).input as ReportInput;
export const REPORT: Record<string, [ReportInput, OfficerAsk]> = {
  'a loss before the loan': [{ cost: {}, loan: {}, salesBy: 'typed', sales: 5000000, variablePct: 70, fixedCosts: 2000000 } as ReportInput, { kind: 'making', of: 'msme' }],
  'a loan past its share': [{ ...of('boxes'), loan: { ...of('boxes').loan, amount: (of('boxes').loan.amount as number) * 1.4 } }, { kind: 'making', of: 'msme' }],
  'a limit above the gap': [{ ...of('boxes'), wcLimit: 3 * (of('boxes').wcLimit as number), loan: { ...of('boxes').loan, amount: (of('boxes').loan.amount as number) * 1.15 } }, { kind: 'making', of: 'msme' }],
  'costs too low': [{ ...of('snacks'), variablePct: 30 }, { kind: 'making', of: 'msme' }],
  'a loss year': [{ ...of('laundry'), loan: { ...of('laundry').loan, amount: (of('laundry').loan.amount as number) * 1.15 } }, { kind: 'service', of: 'msme' }],
  'a long loan': [{ ...of('snacks'), loan: { ...of('snacks').loan, tenureMonths: 200, moratoriumMonths: 13 } }, { kind: 'making', of: 'msme' }],
  'a short moratorium': [{ ...of('snacks'), loan: { ...of('snacks').loan, moratoriumMonths: 1 } }, { kind: 'making', of: 'msme' }],
};
export const reportOf = ([x, a]: [ReportInput, OfficerAsk]): string[] => officerQueries(x, a).map(line);
export const reportSaid = (): Said => Object.fromEntries(Object.entries(REPORT).map(([name, c]) => [name, reportOf(c)]));

/** The projections raise no officer's notes: these are the sentences the page says about the case and its rules. */
export function projOf(s: ProjState): string[] {
  const { view: v, blocked, needs } = preview(s), out: string[] = [], add = (at: string, t?: string) => { if (t) out.push(`[${at}] ${t}`); };
  if (!v) return [`[missing] ${blocked ?? needs.join(', ')}`];
  add('verdict', v.verdict); add('collateral', v.collateral); add('cash', v.cashRunsOut); add('above', v.aboveLimit);
  const c = v.mend?.head.cause; add('count', v.mend?.head.count); add('what', v.mend?.what);
  // The figures stand in a small table of labels, so they are printed as a heading: only the words under it are a sentence.
  if (c) add('cause', `${[c.head, ...c.rows.map((r) => `${r.label} ${r.value}`), c.short && `${c.short.label} ${c.short.value}`].filter(Boolean).join('; ')} ¦ ${[c.note, c.why].filter(Boolean).join(' ')}`);
  for (const p of v.mend?.plans ?? []) add('plan', `${p.title}: ${p.now} → ${p.becomes} ¦ ${p.limit}${p.lowest ? `, ${p.lowest}` : ''}`);
  for (const f of v.fixes) add('fix', `${f.text}. ${f.then}`);
  for (const t of v.cannot) add('cannot', t);
  for (const k of v.checks) add('check', k.na && `${k.label}: ${k.na}`);
  for (const r of rulesFor(s, preview(s).p)) add('rule', `${r.what}: ${r.brief}. ${r.reason}`);
  return out;
}
export const PROJ: Record<string, ProjState> = { 'the example': exampleState(2026), 'a short case': shortState() };
export const projSaid = (): Said => Object.fromEntries(Object.entries(PROJ).map(([name, s]) => [name, projOf(s)]));

export const TOOLS: Record<string, () => Said> = { dscr: dscrSaid, cma: cmaSaid, report: reportSaid, projections: projSaid };
