/**
 * The projections as a document to download (PROJ1), written as a PDF, a Word copy and an Excel workbook (site/src/doc/):
 * page 1 the limit for the first projected year against the borrowing and today's, every benchmark against its worst year
 * ahead, Form I and what to look at, signed; then the profit and loss and balance sheet, year by year; the working capital,
 * the limit and the funds flow; and the ratios with the rules the years ahead were built on. Built from the page's state
 * and preview only: the tables are the page's (model.ts), every figure the engine's; no formula in the workbook but a check of its figures (D-DOC-40).
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import { dmy } from '../dates';
import { inr } from '../../../engine/util';
import { paperLine, type Block, type Doc, type Table } from '../doc/doc';
import { forDocument, PROOFS_NOTE } from '../doc/doc';
import { ALL_ANSWERED } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { SITE_NAME } from '../site';
import { fundingChart, tableOf } from '../cma/document';
import { asksTermLoans, rulesFor, statusText, type ProjFacts, type ProjPreview, type ProjState } from './model';
import type { ViewTable } from '../cma/model';
import { P } from './words';

export function docNeeds(f: ProjFacts): string[] {
  const needs: string[] = [];
  // In letters the PDF prints, with no PAN, GSTIN, Udyam or Aadhaar number in it (ids.ts, D-BIZ-39 point 7).
  for (const [t, what, wanted] of [[f.name, 'The business’s name', true], [f.lender ?? '', 'The bank', false], [f.preparedBy, 'Prepared by', false]] as const) {
    const n = textNeed(t, what, wanted); if (n) needs.push(n);
  }
  return needs;
}
export const allNeeds = (s: ProjState, p: ProjPreview) => [...p.needs, ...docNeeds(s.doc)];
export const docStatus = (s: ProjState, p: ProjPreview) => {
  const own = docNeeds(s.doc).length;
  return own && statusText(p) === ALL_ANSWERED ? forDocument(own) : statusText(p, own);
};
export function fileName(s: ProjState, p: ProjPreview, ext: string): string {
  const name = s.doc.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `Projections${name ? ` - ${name}` : ''}${allNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

const ok = onPaper;
const READ = { meets: 'Meets', misses: 'Falls short', wait: 'Not yet computed', na: 'Not applicable' } as const;
// The limit's chart names only what stands beside it: a lower borrowing picked, the limit today (PROJ1b).
const AGAINST: Record<string, string> = { proposed: 'projected bank borrowings', today: 'existing limit' };
const limitsTitle = (rows: { key: string }[]) => {
  const others = rows.map((r) => AGAINST[r.key]).filter(Boolean);
  return others.length ? `Assessed limit against ${others.join(' and ')}` : 'Assessed limit by the turnover method';
};

/** The page's verdict as a paper says it: the reading, never a count of passes (the two voices, D-UX-455). */
const paperVerdict = (t: string) => t
  .replace(/^Meets (?:the|both|all \d+) benchmarks?\./, 'Each ratio meets its benchmark in the projected years.')
  .replace(/^Misses (?:the benchmark|1 of \d+ benchmarks)/, 'Benchmark not met')
  .replace(/^Misses \d+ of \d+ benchmarks/, 'Benchmarks not met')
  .replace(/^Meets \d+ of \d+ benchmarks; (\d+) not worked out yet/, 'Ratios not yet computed: $1')
  .replace(/In (one|\d+) of the coming years, the business needs more money than the bank will lend\./, (_, n) => `The requirement exceeds the bank finance in ${n === 'one' ? 'one year' : `${n} years`} of the projection: a funding gap.`);

function projDocWhole(s: ProjState, p: ProjPreview, today: string): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const needs = allNeeds(s, p), name = ok(s.doc.name), by = ok(s.doc.preparedBy), lender = ok(s.doc.lender);
  const table = (id: string) => { const t = v.tables.find((x) => x.id === id); return t ? tableOf(t as ViewTable) : []; };
  const span = `${v.years[0]} to ${v.years[v.years.length - 1]}`;
  const facts: [string, string][][] = [
    [['Years', span], ['Prepared on', dmy(today)]],
    [['Growth in sales, current year', v.growth.est], ['Growth in sales, projected years', v.growth.ahead]],
    // How the term loans are repaid only when the books show one owed (Rahul, 28-11-2026: a choice rules out what does not apply).
    [['Constitution', v.taxBy], ...(asksTermLoans(s) ? [['Term loan repayments', v.repaid] as [string, string]] : [])],
  ];
  if (lender) facts.push([['Bank', lender]]);
  if (by) facts.push([['Prepared by', by]]);
  // Every benchmark against its worst year ahead (D-DOC-31): the page's checks, word for word. A reading only where one
  // does not meet (REP1, docs/DESIGN.md "Say it once": Meets stood on every row); all meeting, the verdict above says so.
  const said = v.checks.some((k) => k.verdict !== 'meets');
  const checks: Table = {
    columns: [{ label: 'Ratio' }, { label: 'Benchmark' }, { label: 'Least favourable year' }, ...(said ? [{ label: 'Reading' }] : [])],
    rows: v.checks.map((k) => ({ cells: [{ text: k.label }, { text: k.level }, { text: k.na ?? (k.fy ? `${k.worst} (${k.fy})` : k.worst) },
      ...(said ? [{ text: k.verdict === 'meets' ? '' : k.near ? 'Near' : READ[k.verdict] }] : [])] })),
  };
  const first: Block[] = [
    { kind: 'title', text: name || 'Projections', sub: `Projected financial statements for a cash-credit limit, ${span}` },
    { kind: 'facts', lines: facts },
    ...(needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs } as Block] : []),
    { kind: 'limits', limits: { title: limitsTitle(v.limits), unit: 'Rupees', setsName: 'Assessed limit',
      // The drawing's figure is short and says its unit; the Word and Excel copies print rupees in full under "Rupees" (PAPER-TAGS).
      rows: v.limits.map((l) => ({ label: l.label, value: l.n, text: l.text.replace('₹', ''), plain: inr(l.n), ...(l.main ? { sets: true } : {}) })) } },
    ...(v.aboveLimit ? [{ kind: 'text', text: P.above(v.aboveLimit), small: true } as Block] : []),
    { kind: 'heading', text: 'Projected ratios against benchmarks' },
    { kind: 'text', text: paperVerdict(v.verdict) },
    { kind: 'table', table: checks },
    ...(v.used.length ? [{ kind: 'box', title: 'Adjustments made to meet the benchmarks', items: v.used.map((u) => u.text) } as Block] : []),
    ...table('form1'),
    ...(v.flags.length ? [{ kind: 'box', title: 'Key observations', items: v.flags } as Block] : []),
    { kind: 'signature', lines: [`For ${name || 'the business'}`, '', 'Authorised signatory', 'Date:', 'Place:'] },
  ];
  return {
    title: `Projections${name ? `, ${name}` : ''}`,
    header: `Projections${name ? ` · ${name}` : ''}`,
    ...(needs.length ? { mark: 'Provisional' } : {}),
    footer: preparedLine(today),
    workbookNote: `Each cell holds the exact figure, in whole rupees. ${PROOFS_NOTE}`,
    ...(by || name ? { author: by || name } : {}),
    creator: SITE_NAME,
    parts: [
      { name: 'Summary', blocks: first },
      { name: 'P&L and balance sheet', blocks: [{ kind: 'title', text: 'Forms II and III — Operating statement and balance sheet', small: true }, ...table('form2'), ...table('form3')] },
      { name: 'Working capital', blocks: [{ kind: 'title', text: 'Forms IV to VI — Working capital, MPBF and fund flow', small: true }, fundingChart(v), ...table('form4'), ...table('form5'), ...table('form6')] },
      { name: 'Ratios', blocks: [{ kind: 'title', text: 'Selected financial ratios', small: true }, ...table('ratios').filter((b) => b.kind !== 'heading'),
        { kind: 'heading', text: 'How the years ahead were built' }, { kind: 'list', items: rulesFor(s, p.p).map((r) => `${r.what}: ${paperLine(r.shown)}.`) }] },
    ],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const projDoc = issued(briefed(projDocWhole));
