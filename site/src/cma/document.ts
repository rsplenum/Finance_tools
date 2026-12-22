/**
 * The CMA data as a document to download, written as a PDF and an Excel workbook (site/src/doc/): page 1 Form I with the
 * limit, the key observations and what is still needed, signed; then Forms II and III; Forms IV to VI; and the ratios. The
 * Excel copy holds every figure as a number, never a formula that works one out (D-DOC-40). Built from the page's state and preview only:
 * the tables are the page's (model.ts), every figure the engine's.
 */
import { briefed } from '../doc/brief';
import { paperLine, type Block, type Cell, type Chart, type Doc, type Table } from '../doc/doc';
import { forDocument, inShort, PROOFS_NOTE } from '../doc/doc';
import { ALL_ANSWERED } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { SITE_NAME } from '../site';
import DSCR_FILE from '../../../engine/data/dscr.json';
import { aheadRules, type Ahead } from '../../../engine/cma-ahead';
import { inr } from '../../../engine/util';
import { assumptionsFor, type CmaWay } from './choices';
import { statusText, type CmaFacts, type CmaPreview, type CmaState, type CmaView, type ViewTable } from './model';
import { CMA_FORMS } from '../doc/headings';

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
  title: 'How the working-capital gap is met', unit: '',
  names: ['The business’s own', 'The bank’s'], tightName: `the ${v.marginPct}% margin short`,
  // The kind of year named once above its first, never beside each (REP1: "(audited)" stood on three years and the table's head).
  rows: v.funding.map((y) => ({ label: y.year.replace(/ \([^()]*\)$/, ''), group: KIND_NAME[y.kind], values: [y.nwc, y.bank] as [number, number], texts: [y.texts.nwc, y.texts.bank] as [string, string], ...(y.short ? { tight: true } : {}) })),
}, ', the net working capital from the business and the bank’s borrowing') });

/**
 * `ahead`: some figure of the years ahead is still the page's pencil (NEW3), so the paper says how they were carried; given
 * as the engine's years ahead, the rule on a year's loss prints only when one makes a loss (FLOW1), and given as `true`, never.
 * `way`: the Simple's first choice, so what is assumed says that case's own words (`choices.ts`).
 */
function cmaDocWhole(s: CmaState, p: CmaPreview, today: string, ahead: boolean | Pick<Ahead, 'losses' | 'taxBy' | 'partners' | 'duesGiven'> = false, way?: CmaWay | ''): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const needs = allNeeds(s, p), name = ok(s.doc.name), by = ok(s.doc.preparedBy), table = (id: string) => tableOf(v.tables.find((t) => t.id === id) as ViewTable);
  const facts: [string, string][][] = [[['Years', `${v.years[0]} to ${v.years[v.years.length - 1]}`], ['Prepared on', dmy(today)]]];
  if (ok(s.doc.lender ?? '')) facts.push([['Lender', ok(s.doc.lender ?? '')]]);
  if (by) facts.push([['Prepared by', by]]);
  const first: Block[] = [
    // The typographic head an issued paper opens with (§1): the kind of paper in small capitals, the name, its years; page 1 stays signed.
    { kind: 'cover', kicker: 'CMA data', title: name || 'CMA data', sub: `Credit monitoring arrangement data, ${v.years[0]} to ${v.years[v.years.length - 1]}`, lines: [], facts: [] },
    { kind: 'facts', lines: facts },
    ...(needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs } as Block] : []),
    // The limit against the borrowing planned and today's, drawn on one scale as on the page (O2b); the current ratio beside.
    { kind: 'limits', limits: { title: 'The limit, against the borrowing planned and the limit today', unit: 'Rupees', setsName: 'Assessed limit',
      // The drawing's figure is short and says its unit (1.04 crore); the Word copy's table prints rupees in full under "Rupees", as Form I does (UX-78.1).
      rows: v.limits.map((l) => ({ label: l.label, value: l.n, text: l.text.replace('₹', ''), plain: inr(l.n), ...(l.main ? { sets: true } : {}) })) } },
    ...(v.key[0]?.note ? [{ kind: 'text', text: `The limit is ${v.key[0].note}.`, small: true } as Block] : []),
    ...(v.key[2] ? [{ kind: 'figures', items: [v.key[2]] } as Block] : []),
    ...table('form1'),
    ...(v.flags.length ? [{ kind: 'box', title: 'Key observations', items: v.flags } as Block] : []),
    { kind: 'signature', lines: [`For ${name || 'the business'}`, '', 'Authorised signatory', 'Date:', 'Place:'] },
  ];
  return {
    title: `CMA data${name ? `, ${name}` : ''}`,
    header: `CMA data${name ? ` · ${name}` : ''}`,
    ...(needs.length ? { mark: 'Provisional' } : {}),
    footer: `Made with ${SITE_NAME} on ${dmy(today)} from the figures entered; every figure worked out twice.`,
    workbookNote: `Each cell holds the exact figure, in whole rupees. ${PROOFS_NOTE}`,
    ...(by || name ? { author: by || name } : {}),
    creator: SITE_NAME,
    compact: true,
    parts: [
      { name: 'Summary', blocks: first },
      { name: 'Forms II and III', blocks: [{ kind: 'title', text: 'Forms II and III — Operating statement and balance sheet', small: true }, ...table('form2'), ...table('form3')] },
      { name: 'Forms IV to VI', flow: true, blocks: [{ kind: 'title', text: 'Forms IV to VI — Working capital, the limit and fund flow', small: true }, fundingChart(v), ...table('form4'), ...table('form5'), ...table('form6')] },
      // The title names the table: its own heading ("Ratios") under it said the same twice (UX-78.2).
      { name: 'Ratios', flow: true, blocks: [{ kind: 'title', text: 'Selected financial ratios', small: true }, ...table('ratios').filter((b) => b.kind !== 'heading'),
        // ISCR2 (D-POL-75): what the interest service cover counts, said once under the table; no pass or fail.
        ...(v.tables.find((t) => t.id === 'ratios')?.rows.some((r) => r.label.startsWith(DSCR_FILE.lender.iscr.label)) ? [{ kind: 'text', small: true, text: `${DSCR_FILE.lender.iscr.label}: the net profit with the depreciation and every interest added back, less the drawings or dividend, ÷ the term-loan and working-capital interest. ${DSCR_FILE.lender.iscr.level}.` } as Block] : []),
        { kind: 'heading', text: 'Assumed until changed' }, { kind: 'list', items: assumptionsFor(way).map((a) => `${a.what}: ${paperLine(a.shown)}.${paperLine(a.why) ? ` ${paperLine(a.why)}.` : ''}`) },
        ...(ahead ? [{ kind: 'heading', text: 'The years ahead, carried from the latest audited year until changed' } as Block,
          { kind: 'list', items: aheadRules(ahead === true ? undefined : ahead).map((r) => `${r.what}: ${paperLine(r.shown)}.${paperLine(r.why) ? ` ${paperLine(r.why)}.` : ''}`) } as Block] : []),
        // How sure each rule is (D-DATA-25) stays on the page: a lender's paper never says a rule is unchecked (D-UX-439, COPY3).
        // The accounting framework, as on the DSCR's paper (DSCR8e, D-12 point 16): the books', and the DSCR's cash the lenders' way.
        { kind: 'heading', text: 'Taken as given' }, { kind: 'list', items: [FRAMEWORK] }] },
    ],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const cmaDoc = briefed(cmaDocWhole);
