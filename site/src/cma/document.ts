/**
 * The CMA data as a document to download, written as a PDF and an Excel workbook (site/src/doc/): page 1 Form I with the
 * limit, the key observations and what is still needed, signed; then Forms II and III; Forms IV to VI; and the ratios. The
 * Excel copy holds every figure as a number, never a formula that works one out (D-DOC-40). Built from the page's state and preview only:
 * the tables are the page's (model.ts), every figure the engine's.
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import { paperLine, type Block, type Cell, type Chart, type Doc, type Table } from '../doc/doc';
import { forDocument, inShort, PROOFS_NOTE } from '../doc/doc';
import { ALL_ANSWERED } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { SITE_NAME } from '../site';
import DSCR_FILE from '../../../engine/data/dscr.json';
import { aheadRules, type Ahead } from '../../../engine/cma-ahead';
import { inr } from '../../../engine/util';
import { assumptionsFor, type CmaWay } from './choices';
import { assessed } from '../../../engine/cma-officer';
import { cmaDocuments } from '../../../engine/cma-documents';
import { assessedSide, glanceCharts, testsBlock } from './glance';
import { levelsOf } from './levers';
import { inputOf, statusText, type CmaFacts, type CmaPreview, type CmaState, type CmaView, type ViewTable } from './model';
import { CMA_FORMS } from '../doc/headings';
import { yearsInLakh } from '../doc/lakh';

const DOCUMENTS = 'Documents to submit for CC / working-capital assessment';
const F = DSCR_FILE.basis.items.framework;
/** The accounting framework, the DSCR statement's line: the books' framework, and the DSCR's cash worked as lenders work it. */
// The framework only: the CMA paper carries no DSCR (MV4), so the DSCR's cash clause stays on the DSCR paper.
const FRAMEWORK = `${F.what}: ${F.text}.`;

export function docNeeds(f: CmaFacts): string[] {
  const needs: string[] = [];
  // In letters the PDF prints, with no PAN, GSTIN, Udyam or Aadhaar number in it (ids.ts, D-BIZ-39 point 7).
  for (const [t, what, wanted] of [[f.name, 'The business’s name', true], [f.lender ?? '', 'The lender', false], [f.preparedBy, 'Prepared by', false]] as const) {
    const n = textNeed(t, what, wanted); if (n) needs.push(n);
  }
  return needs;
}
export const allNeeds = (s: CmaState, p: CmaPreview) => [...p.needs, ...docNeeds(s.doc)];
export const docStatus = (s: CmaState, p: CmaPreview) => {
  const own = docNeeds(s.doc).length;
  return own && statusText(p) === ALL_ANSWERED ? forDocument(own) : statusText(p, own);
};
export function fileName(s: CmaState, p: CmaPreview, ext: string): string {
  const name = s.doc.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `CMA data${name ? ` - ${name}` : ''}${allNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const ok = onPaper;

/** A table of the page as a table of the document: the engine's figures beside the words, and the engine's numbers for the Excel copy. */
export function tableOf(v: ViewTable): Block[] {
  const t: Table = {
    columns: [{ label: v.first }, ...v.columns.map((label) => ({ label }))],
    rows: v.rows.map((r) => (r.kind === 'head'
      ? { kind: 'head', cells: [{ text: r.label }] }
      : { ...(r.kind ? { kind: r.kind } : {}), cells: [{ text: r.label }, ...r.values.map((text, i): Cell => {
        const x = r.n?.[i];
        return x === undefined || !Number.isFinite(x) || text === '—' ? { text }
          : { text, figure: { value: x, kind: r.fig ?? 'amount', decimals: (text.replace('%', '').split('.')[1] ?? '').length } };
      })] })),
  };
  return [{ kind: 'heading', text: CMA_FORMS[v.id] ?? v.title }, { kind: 'table', table: t }];
}

/** How each year's working-capital gap is met, as on the page (O2b): the borrower's own part and the bank's, a row a year. */
const KIND_NAME = { audited: 'Audited', estimate: 'Estimate', projection: 'Projection' } as const;
export const fundingChart = (v: Pick<CmaView, 'funding' | 'marginPct'>): Block => ({ kind: 'chart', chart: inShort(<Chart>{
  title: 'Financing of the working-capital gap', unit: '',
  names: ['Net working capital', 'Bank borrowing'], tightName: `shortfall in the ${v.marginPct}% margin`,
  // The kind of year named once above its first, never beside each (REP1: "(audited)" stood on three years and the table's head).
  rows: v.funding.map((y) => ({ label: y.year.replace(/ \([^()]*\)$/, ''), group: KIND_NAME[y.kind], values: [y.nwc, y.bank] as [number, number], texts: [y.texts.nwc, y.texts.bank] as [string, string], ...(y.short ? { tight: true } : {}) })),
}, ', net working capital and bank borrowing') });

/**
 * `ahead`: some figure of the years ahead is still the page's pencil (NEW3), so the paper says how they were carried; given
 * as the engine's years ahead, the rule on a year's loss prints only when one makes a loss (FLOW1), and given as `true`, never.
 * `way`: the Simple's first choice, so what is assumed says that case's own words (`choices.ts`).
 */
function cmaDocWhole(s: CmaState, p: CmaPreview, today: string, ahead: boolean | Pick<Ahead, 'losses' | 'taxBy' | 'partners' | 'duesGiven'> = false, way?: CmaWay | ''): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const needs = allNeeds(s, p), name = ok(s.doc.name), by = ok(s.doc.preparedBy), table = (id: string) => tableOf(v.tables.find((t) => t.id === id) as ViewTable);
  const { exact, printed } = v.run, docs = cmaDocuments(printed, inputOf(s)), a = assessed(printed), last = printed.years[printed.years.length - 1], rs = (n: number) => `${n < 0 ? '−' : ''}₹${inr(Math.abs(n))}`;
  const lender = ok(s.doc.lender ?? ''), kv = (k: string, x: string): [string, string] => [k, x];
  const mpbf = a.by === 'second' ? 'second method of lending' : 'turnover method';
  const provisional: Block[] = needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs }] : [];
  const cover: Block[] = [
    { kind: 'cover', kicker: 'CMA data', title: name || 'CMA data', sub: `Credit monitoring arrangement data, ${v.years[0]} to ${v.years[v.years.length - 1]}`, lines: lender ? [`Submitted to ${lender}`] : [], facts: [],
      figures: [{ label: 'Limit sought', value: rs(a.sought) }, { label: `Assessed MPBF, ${a.fy}`, value: rs(a.limit) }, { label: `Projected sales, ${last.fy}`, value: rs(last.f.sales) }],
      meta: [kv('Nature of proposal', docs.name), ...(by ? [kv('Prepared by', by)] : []), kv('Prepared on', dmy(today))],
      ...(needs.length ? { mark: { title: `Provisional: ${needs.length} still needed`, text: 'The particulars awaited are listed at the head of CMA at a glance.' } } : {}), contents: 'Contents',
      // The worked example's line goes among the cover's notes (LoadExample.tsx), so page 2 holds the whole glance.
      notes: [] },
    { kind: 'contents', title: 'Contents', again: true },
  ];
  // Page 2 and the notepad's At a glance are these blocks: one source, one set of figures (cma/glance.ts).
  const glance: Block[] = [
    { kind: 'title', text: 'CMA at a glance', small: true }, ...provisional,
    { kind: 'figures', items: [
      { label: `Assessed MPBF, ${a.fy}`, value: rs(a.limit), note: `By the ${mpbf}` }, { label: 'Limit sought', value: rs(a.sought), note: a.over > 0 ? `${rs(a.over)} above the MPBF` : 'Within the MPBF' },
      { label: 'Net working capital', value: rs(last.nwc) }, { label: 'Current ratio', value: v.key[2].value }] },
    ...assessedSide(exact, printed),
    { kind: 'facts', lines: [[kv('Nature of proposal', docs.name), kv('Existing limit', printed.existingLimit ? rs(printed.existingLimit) : 'Nil')]] },
    ...testsBlock(levelsOf(s)?.checks ?? []), glanceCharts(exact),
  ];
  const formOne: Block[] = [
    { kind: 'title', text: 'Limits sought and assessed', small: true },
    // The limit against the borrowing planned and today's, drawn on one scale as on the page (O2b).
    { kind: 'limits', limits: { title: 'Assessed limit against projected bank borrowings and existing limit', unit: 'Rupees', setsName: 'Assessed limit',
      // The drawing's figure is short and says its unit (1.04 crore); the Word copy's table prints rupees in full under "Rupees", as Form I does (UX-78.1).
      rows: v.limits.map((l) => ({ label: l.label, value: l.n, text: l.text.replace('₹', ''), plain: inr(l.n), ...(l.main ? { sets: true } : {}) })) } },
    ...(v.key[0]?.note ? [{ kind: 'text', text: `The assessed limit is ${v.key[0].note}.`, small: true } as Block] : []),
    ...table('form1'),
    ...(v.flags.length ? [{ kind: 'box', title: 'Key observations', items: v.flags } as Block] : []),
  ];
  const papers: Block[] = [
    { kind: 'title', text: DOCUMENTS, small: true },
    { kind: 'table', table: { columns: [{ label: 'Document', wrap: 40 }, { label: 'Purpose', wrap: 40 }],
      rows: docs.groups.flatMap((g) => [{ kind: 'head' as const, cells: [{ text: g.title }] }, ...g.rows.map((r) => ({ cells: [{ text: r.what }, { text: r.why }] }))]) } },
    { kind: 'signature', lines: [`For ${name || 'the business'}`, '', 'Authorised signatory', 'Date:', 'Place:'] },
  ];
  return {
    title: `CMA data${name ? `, ${name}` : ''}`,
    header: `CMA data${name ? ` · ${name}` : ''}`,
    ...(needs.length ? { mark: 'Provisional' } : {}),
    footer: preparedLine(today),
    workbookNote: `Each cell holds the exact figure, in whole rupees. ${PROOFS_NOTE}`,
    ...(by || name ? { author: by || name } : {}),
    creator: SITE_NAME,
    compact: true,
    parts: [
      { name: 'Cover', blocks: cover },
      { name: 'CMA at a glance', section: 'CMA at a glance', onePage: true, blocks: glance },
      { name: 'Form I', section: 'Limits sought and assessed', blocks: formOne },
      { name: 'Forms II and III', section: 'Operating statement and balance sheet', flow: true, blocks: [{ kind: 'title', text: 'Forms II and III — Operating statement and balance sheet', small: true }, ...table('form2'), ...table('form3')] },
      { name: 'Forms IV to VI', section: 'Working capital, MPBF and fund flow', flow: true, blocks: [{ kind: 'title', text: 'Forms IV to VI — Working capital, MPBF and fund flow', small: true }, ...table('form4'), ...table('form5'), ...table('form5second'), ...table('form6')] },
      // The title names the table: its own heading ("Ratios") under it said the same twice (UX-78.2).
      { name: 'Ratios', section: 'Selected financial ratios', flow: true, blocks: [{ kind: 'title', text: 'Selected financial ratios', small: true }, ...table('ratios').filter((b) => b.kind !== 'heading'),
        // ISCR2 (D-POL-75): what the interest service cover counts, said once under the table; no pass or fail.
        ...(v.tables.find((t) => t.id === 'ratios')?.rows.some((r) => r.label.startsWith(DSCR_FILE.lender.iscr.label)) ? [{ kind: 'text', small: true, text: `${DSCR_FILE.lender.iscr.label} = (net profit + depreciation + interest on term loans and working capital − drawings or dividend) ÷ interest on term loans and working capital.` } as Block] : []),
        { kind: 'heading', text: 'Assumed until changed' }, { kind: 'list', items: assumptionsFor(way).map((a) => `${a.what}: ${paperLine(a.shown)}.${paperLine(a.why) ? ` ${paperLine(a.why)}.` : ''}`) },
        ...(ahead ? [{ kind: 'heading', text: 'The years ahead, carried from the latest audited year until changed' } as Block,
          { kind: 'list', items: aheadRules(ahead === true ? undefined : ahead).map((r) => `${r.what}: ${paperLine(r.shown)}.${paperLine(r.why) ? ` ${paperLine(r.why)}.` : ''}`) } as Block] : []),
        // How sure each rule is (D-DATA-25) stays on the page: a lender's paper never says a rule is unchecked (D-UX-439, COPY3).
        // The accounting framework, as on the DSCR's paper (DSCR8e, D-12 point 16): the books', and the DSCR's cash the lenders' way.
        { kind: 'heading', text: 'Taken as given' }, { kind: 'list', items: [FRAMEWORK] }] },
      { name: 'Documents to submit', section: DOCUMENTS, flow: true, ends: true, blocks: papers },
    ],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const cmaDoc = issued(briefed((...a: Parameters<typeof cmaDocWhole>) => { const d = cmaDocWhole(...a); return d && yearsInLakh(d); }));
