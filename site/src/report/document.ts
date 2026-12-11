/**
 * The project report as a document to download, written three times (site/src/doc/), laid out as a lender reads a
 * project report (DOC1): a cover and a contents page; 1 the project at a glance (what is still needed, the key figures,
 * the proposal, the projections in brief); 2 the promoters and the business, with the report's words once ticked
 * (words.ts); 3 the cost of the project and its means of finance; 4 the basis of the projections; 5 the projected
 * statements; 6 DSCR, break-even, the key ratios and working capital; 7 the repayment schedule; an annex of how the
 * figures are worked out and the rules' sources; and the declaration, signed. Built from the page's state and preview
 * only: the tables are the page's (model.ts), every figure the engine's or as typed, none computed here.
 */
import { scheduleChart, type ScheduleView } from '../worked/schedule';
import { inr } from '../../../engine/util';
import { parseMonth } from '../../../engine/parse';
import { monthAfter } from '../../../engine/loan';
import { sureLower, sureText, type Marked } from '../../../engine/sure';
import { ASSUMED_SET, COST_HEADS, EQUATIONS, MUDRA, PMEGP, REPORT_REVIEW_BY, WORKING_CAPITAL } from '../../../engine/report';
import { ratioFigure } from '../../../engine/ratio-set';
import { SEGS, glanceText, type Glance, type GlanceDscr, type GlancePl, type GlanceRatio, type GlanceRatios, type Seg } from '../doc/glance';
import { GUARANTEES } from '../../../engine/guarantee';
import { WORTH } from '../../../engine/worth';
import { overdueNote, todayIso } from '../../../engine/review';
import { BORROWERS } from '../../../engine/tax';
import { soldBy } from '../../../engine/sold-by';
import { bound, HOLIDAY_BAND, INSTALMENTS_BAND, type Block, type Cell, type Chart, type Doc, type Row, type Table, type Test } from '../doc/doc';
import { RATIOS, levelFor } from '../../../engine/ratios';
import { inSentence, levelsOf, partNote } from '../board-model';
import { forDocument, inShort } from '../doc/doc';
import { chartFigure, chartHead, chartScale, rupees } from '../money';
import { ALL_ANSWERED, verdictWords, workWords } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { monthText } from '../dscr/model';
import { breakFigures, forLender } from '../dscr/document';
import { LENDER } from '../../../engine/lender';
import { SITE_NAME } from '../site';
import { ACTIVITY_CHOICES, AREA_CHOICES, CATEGORY_CHOICES, CGTMSE, HEADS, REPAYMENT_CHOICES, besideLine, guaranteeOf, plainOf, pmegpConditions, statusText, tidyAmount, wcByOf, withMode, type ReportFacts, type ReportPreview, type ReportState, type ReportWords, type ViewTable } from './model';
import { wordsNeeds, wordsSections } from './words';
import { activityOf, assumptionsOf, inputOf, tarunAsked } from './model';
import { fitted } from './choices';
import { reportExample } from './example';
import { specimenInput } from './specimen';
import { paperFromTree } from './paper';
import { stampPaper } from './record';
import { drawingsWords } from '../../../engine/prove/paper';
import { edition, fingerprint as answersPrint, recordLine } from '../../../engine/report-record';
import type { Part } from '../doc/doc';
import { DEFAULT_LEVEL, LEVEL_DEFS, composeReport, type ComposeInput, type Composed, type LevelId, type ReportStory, type Span, type StatementId, type StatementTable, type TradeRules } from '../../../engine/report-compose';
import { fingerprint, isRead, storyFrom } from './read';
import MANUFACTURING from '../../../engine/data/report/rules/manufacturing.json';
import SERVICE from '../../../engine/data/report/rules/service.json';

/** How sure each rule the report rests on is (D-DATA-25, TRUST1): the tax by who the borrower is, the working-capital
 *  method, and the scheme and guarantee chosen. A mark never changes a figure. The levels the ratios are read against are
 *  the page's, not the report's: the report shows no level (DOC1). */
// FLOW1: each of these reads the case as its early choices leave it (`choices.ts`): nothing a choice rules out is printed.
const sureRules = (s0: ReportState) => {
  const s = fitted(s0), who = BORROWERS.find((b) => b.id === s.borrower), gid = guaranteeOf(s);
  return [
    ...(who ? [`The tax for a ${who.label.replace(/^\w/, (c) => c.toLowerCase())}: ${sureLower(who)}.`] : []),
    ...(wcByOf(s) === 'none' ? [] : [`The working-capital method: ${sureLower(WORKING_CAPITAL as Marked)}.`]),
    ...(s.scheme === 'pmegp' ? [`PMEGP's rules: ${sureLower(PMEGP as Marked)}.`] : s.scheme === 'mudra' ? [`Mudra's rules: ${sureLower(MUDRA as Marked)}.`] : []),
    ...(gid ? [`The guarantee fee (${gid.toUpperCase()}): ${sureLower(GUARANTEES[gid] as Marked)}.`] : []),
  ];
};

/** What the document still needs of the page's own fields, then of the report's words (words.ts). */
export function docNeeds(f: ReportFacts, w?: ReportWords): string[] {
  const needs: string[] = [];
  const ask = (t: string, what: string, wanted = true) => {
    // In letters the PDF prints, with no PAN, GSTIN, Udyam or Aadhaar number in it (ids.ts, D-BIZ-39 point 7).
    const n = textNeed(t, what, wanted); if (n) needs.push(n);
  };
  ask(f.name, 'The business’s name');
  ask(f.activity, 'What the business does');
  ask(f.address, 'The business’s address');
  ask(f.lender, 'The lender', false);
  ask(f.preparedBy, 'Prepared by', false);
  // The AI words (Words.tsx) are off the walk (UX-43.15): words drafted and never ticked do not print, so are no need;
  // words ticked (kept from before) print, so what they still lack is asked.
  return [...needs, ...(w?.confirmed ? wordsNeeds(w) : [])];
}
/**
 * The factory's tree for the page as it stands (engine/report-compose.ts), worked once a preview: the write-up step reads
 * it and the needs count it, many times a render. None before the figures are worked out.
 */
const trees = new WeakMap<ReportPreview, { s: ReportState; c: Composed | undefined }>();
export function treeOf(s: ReportState, p: ReportPreview): Composed | undefined {
  const hit = trees.get(p);
  if (hit?.s === s) return hit.c;
  const r = p.view && !p.blocked ? composeReport(treeInput(s, p, todayIso())) : undefined, c = r && !('needs' in r) && !('blocked' in r) ? r : undefined;
  trees.set(p, { s, c });
  return c;
}
/** The words that change by themselves, left out of a chapter's fingerprint: the report's date (read.ts). */
export const readSkip = (today: string) => [longDate(today)];
/**
 * The write-up is read, never accepted (UX-43.13): no chapter waits on the owners, so none is a need. Kept as a function
 * for the callers that ask; a fact a chapter lacks is printed as still to be written in its place (rule 14).
 */
export function readNeeds(_s: ReportState, _p: ReportPreview): string[] { return []; }
/**
 * What the level chosen prints (TIERS, Rahul's rule of 28-11-2026: an early choice rules out what follows it): a chapter
 * the level drops is neither asked to be read nor counted, and a part it goes without leaves the page's paper too.
 */
const levelOf = (s: ReportState) => LEVEL_DEFS.find((l) => l.id === (s.level ?? DEFAULT_LEVEL));
export const printedAt = (s: ReportState) => { const drop = new Set(levelOf(s)?.drop ?? []); return (ch: { id: string }) => !drop.has(ch.id); };
export const leftOutAt = (s: ReportState, part: string) => !!levelOf(s)?.without?.includes(part);
/** Every chapter read and confirmed as it now reads: for a state brought in whole, and for the tests. */
export function readAll(s: ReportState, p: ReportPreview): ReportState {
  const c = treeOf(s, p);
  return c ? { ...s, read: Object.fromEntries(c.chapters.filter((ch) => isRead(ch.id)).map((ch) => [ch.id, fingerprint(ch, readSkip(todayIso()))])) } : s;
}
export const allNeeds = (s: ReportState, p: ReportPreview) => [...p.needs, ...(p.short ? [p.short] : []), ...docNeeds(s.doc, s.words)];
/** Nothing left to confirm in the write-up (UX-43.13): no line. */
export const readLine = (_s: ReportState, _p: ReportPreview): string | undefined => undefined;
export const docStatus = (s: ReportState, p: ReportPreview) => {
  const own = docNeeds(s.doc, s.words).length;
  return own && statusText(p) === ALL_ANSWERED ? forDocument(own) : statusText(p, own);
};
export function fileName(s: ReportState, p: ReportPreview, ext: string): string {
  const name = s.doc.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  // The level in the name when it is not the standard one (TIERS), so two files of one report never take the same name.
  const level = s.level && s.level !== DEFAULT_LEVEL ? `, ${LEVEL_DEFS.find((l) => l.id === s.level)?.label ?? s.level}` : '';
  return `Project report${level}${name ? ` - ${name}` : ''}${allNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const ok = onPaper;

/** What a table's figures are in, said above it. */
const UNITS: Record<string, string> = {
  sales: 'Units as stated; amounts in rupees', ratios: 'Ratios in times; margin in per cent', glance: 'Amounts in rupees; DSCR in times',
};
/** The first column's name as a lender's report has it; "Rupees" goes to the unit above the table. */
const firstOf = (t: string) => (['Rupees', 'Item', 'Source', 'Value'].includes(t) ? 'Particulars' : t);

/** A table of the page as a table of the document, numbered, the engine's figures beside the words for the Excel copy. */
/** The term loan month by month (the engine's schedule, `ScheduleView`): its picture by year, then every month under its
 * year, each figure the engine's own, as the DSCR statement's last chapter prints it. */
function monthsOf(sch: ScheduleView, no: string): Block[] {
  const money = (text: string, value: number): Cell => ({ text, figure: { value, kind: 'amount', decimals: 0 } });
  return [
    { kind: 'heading', text: `${no} The term loan month by month` },
    { kind: 'chart', chart: scheduleChart(sch) },
    { kind: 'table', table: {
      unit: 'Amounts in rupees, rounded', size: 'small', freeze: 1,
      columns: ['Month', 'Instalment', 'Balance at start', 'Interest', 'Principal', 'Paid', 'Balance at end'].map((label) => ({ label })),
      // Say it once (REP1): the holiday named in a band over its months, never "Holiday" on each; instalments named where they start.
      rows: sch.years.flatMap((y) => [
        { kind: 'head' as const, cells: [{ text: y.fy }] },
        ...y.months.flatMap((m, i): Row[] => [
          ...(m.holiday && !y.months[i - 1]?.holiday ? [{ kind: 'head' as const, cells: [{ text: HOLIDAY_BAND }] }] : []),
          ...(!m.holiday && i > 0 && y.months[i - 1].holiday ? [{ kind: 'head' as const, cells: [{ text: INSTALMENTS_BAND }] }] : []),
          { cells: [
            { text: m.month }, m.instalment ? { text: String(m.instalment), figure: { value: m.instalment, kind: 'count' as const, decimals: 0 } } : { text: '' },
            money(m.opening, m.n.opening), money(m.interest, m.n.interest), money(m.principal, m.n.principal), money(m.paid, m.n.paid), money(m.closing, m.n.closing),
          ] },
        ]),
      ]),
    } },
  ];
}

function tableOf(v: ViewTable, no?: string): Block[] {
  const t: Table = {
    unit: UNITS[v.id] ?? 'Amounts in rupees',
    columns: [{ label: firstOf(v.first) }, ...v.columns.map((label) => ({ label: label === 'Rupees' ? 'Amount' : label }))],
    rows: v.rows.map((r) => (r.kind === 'head'
      ? { kind: 'head', cells: [{ text: r.label }] }
      : { ...(r.kind ? { kind: r.kind } : {}), cells: [{ text: r.label }, ...r.values.map((text, i): Cell => {
        const x = r.n?.[i];
        return x === undefined || !Number.isFinite(x) || text === '—' ? { text } : { text, figure: { value: x, kind: r.fig ?? 'amount', decimals: (text.replace('%', '').split('.')[1] ?? '').length } };
      })] })),
  };
  return [...(no === '' ? [] : [{ kind: 'heading', text: no ? `${no} ${v.title}` : v.title } as Block]), { kind: 'table', table: t }];
}

const amount = (t: string) => (t.trim() ? `₹${tidyAmount(t)}` : 'None');

/** The proposal as typed: the scheme, the guarantee, the loans, any subsidy, the collateral. */
function proposal(s0: ReportState): [string, string][] {
  const s = fitted(s0), pairs: [string, string][] = [];
  // Simple mode's loan as expert mode's fields hold it: its month, holiday and instalments as assumed or worked out.
  const e = withMode(s, 'expert'), l = e.loan, rep = REPAYMENT_CHOICES.find((r) => r.value === l.repayment)?.label ?? '';
  const month = parseMonth(l.disbursed), m = plainOf(l.moratoriumMonths);
  if (s.scheme === 'pmegp') {
    const label = <T,>(c: { value: T; label: string }[], v?: T) => c.find((o) => o.value === v)?.label ?? '';
    pairs.push(['Scheme', `PMEGP; ${inSentence(label(CATEGORY_CHOICES, s.category).split(':')[0])} category; ${inSentence(label(AREA_CHOICES, s.area))}; ${inSentence(label(ACTIVITY_CHOICES, activityOf(s)))}; its conditions ${s.pmegpConfirmed ? 'confirmed' : 'not yet confirmed'}`]);
  }
  // Whether a Tarun loan was repaid only where Mudra asks it: above Tarun's most (Tarun Plus), or once ticked.
  if (s.scheme === 'mudra') pairs.push(['Scheme', tarunAsked(s) ? `Mudra; ${s.tarunRepaid ? 'a Tarun loan taken and repaid' : 'no Tarun loan repaid'}` : 'Mudra']);
  pairs.push([s.scheme === 'pmegp' ? 'Term loan applied for' : 'Term loan', `${amount(l.amount)} at ${plainOf(l.ratePct)}% a year, first drawn in ${month ? monthText(month) : l.disbursed}; ${m ? `${m} months' moratorium` : 'no moratorium'}; ${plainOf(l.instalments)} instalments, ${rep && inSentence(rep)}`]);
  // The limit as the page holds it: typed, or worked out by the engine (D-UX-112), with its rate as assumed. A worked limit
  // read "None" here while the cover gave its figure, and simple mode's rate read "undefined" (BUILD1: the live paper showed it).
  // SIM22e: the limit and its rate as the engine takes them (`inputOf`): a typed "50 L" read as no figure by `plainOf`
  // and dropped the rate; a simple report's empty rate box is the term loan's rate, said so (its stated assumption).
  const x = inputOf(s), worked = wcByOf(s) === 'worked', lim = x.wcLimit, rate = x.wcRatePct;
  const limit = worked ? (lim ? `₹${inr(lim)}` : 'Worked out once the questions are answered') : amount(s.wcLimit);
  const its = s.mode === 'simple' && !s.wcRate.trim() ? ', the term loan’s rate' : '';
  pairs.push(['Working-capital limit applied for', `${limit}${lim !== undefined && lim > 0.5 && rate !== undefined && Number.isFinite(rate) ? ` at ${rate}% a year${its}` : ''}`]);
  const g = guaranteeOf(s);
  if (g) pairs.push(['Guarantee', `${g === 'cgfmu' ? 'CGFMU' : 'CGTMSE'}${g === 'cgtmse' ? `; concessions: ${CGTMSE.groups.filter((_, k) => s.concessions?.[k]).map((t) => inSentence(t.split(',')[0])).join('; ') || 'none'}` : ''}${s.feeRate.trim() ? `; its fee at ${plainOf(s.feeRate)}% a year, as the lender quotes` : ''}`]);
  if (s.subsidy.trim()) pairs.push(['Capital subsidy', amount(s.subsidy)]);
  if (s.unsecured.trim()) pairs.push(['Unsecured loans', amount(s.unsecured)]);
  if (s.collateral.trim() && inputOf(s).collateral !== undefined) pairs.push(['Collateral, beside the project\'s assets: market value', amount(s.collateral)]);
  return pairs;
}

/** The basis of the projections as typed: sales, the costs, the working capital's days. */
function basis(s0: ReportState): [string, string][] {
  const s = fitted(s0);
  // Simple mode's months, fixed costs and their growth as expert mode's fields hold them (as the proposal's loan above):
  // read raw, they printed "undefined" on a simple report's paper.
  const pairs: [string, string][] = [], e = withMode(s, 'expert'), months = plainOf(e.monthsToStart), growth = plainOf(e.fixedGrowth);
  if (s.salesBy === 'typed') pairs.push(['Sales in a full first year', `${amount(s.sales)}, growing ${plainOf(s.salesGrowth)}% a year`]);
  else {
    if (s.salesBy === 'expansion') pairs.push(['Today\'s sales in a full first year', `${amount(s.sales)}, growing ${plainOf(s.salesGrowth)}% a year`]);
    for (const pr of s.products) {
      const u = soldBy(pr.unit);
      pairs.push([`Sales: ${pr.name.trim()}`, `${pr.units.trim()} ${u.many} a month at full running, at ₹${tidyAmount(pr.price)} ${u.per}`]);
    }
    pairs.push(['The prices', `Growing ${plainOf(s.priceGrowth)}% a year${s.salesBy === 'expansion' ? ' once the new line is full' : ''}`]);
    pairs.push([s.salesBy === 'expansion' ? 'The new line\'s use' : 'Use of the capacity', `${s.utilisation.split(/[,\s]+/).filter(Boolean).join('%, ')}% by year from the first sales`]);
  }
  // Both months beside the count (SIM1p point 5): 12 months of holiday typed from a December draw left the first sale in
  // the 13th month, so the count read apart from the holiday; the months say which.
  const drawn = parseMonth(e.loan.disbursed), sale = drawn && months !== undefined ? monthAfter(drawn, Number(months)) : undefined;
  pairs.push(['Months from the loan to the first sales', months === undefined ? 'Still needed' : `${months}${drawn && sale ? `: first drawn in ${monthText(drawn)}, first sale in ${monthText(`${sale.year}-${String(sale.month).padStart(2, '0')}`)}` : ''}`]);
  pairs.push(['Materials and other variable costs', `${plainOf(s.variablePct)}% of sales`]);
  pairs.push(['Fixed costs in a full first year', `${amount(e.fixed)}${growth === undefined ? '' : `, growing ${growth}% a year`}`]);
  pairs.push(['Stock, debtors and creditors', `${plainOf(s.days.stock)}, ${plainOf(s.days.debtors)} and ${plainOf(s.days.creditors)} days`]);
  // DRAW (D-POL-52): a proprietor's drawings, as the engine took them, said as typed (the examiner's question 4 reads it).
  if (s.borrower === 'proprietor') { const d = inputOf(s0).drawingsMonth; pairs.push(['The owner’s drawings', d === undefined ? 'Still needed' : drawingsWords(d)]); }
  return pairs;
}

/**
 * How far from the benchmark (DSCR8d, D-12 points 3 and 9), beside the DSCR: the lowest year's headroom, how far PBDIT
 * may fall and the rate rise, as the DSCR's paper draws them (`breakFigures`); then the DSCR over all borrowings. Every
 * figure is the engine's (`lenderReadings`), already in words. `no` numbers the heading in section 6.
 */
function readingBlocks(p: ReportPreview, no?: () => string): Block[] {
  const r = p.readings, a = r?.all;
  if (!r) return [];
  return [
    { kind: 'heading', text: `${no ? `${no()} ` : ''}How far from the benchmark` },
    ...(r.breaks ? [breakFigures(r.breaks)] : []),
    ...(a ? [{ kind: 'text', text: `${a.label}: ${a.average} on average, ${a.lowest} in the lowest year, ${a.lowestYear}. ${LENDER.all.how.split(';')[0]}; the DSCR above counts the term loans alone.${r.allBelow ? ` In ${a.lowestYear} it is below ${r.allBelow}, the level the DSCR above is held to; the verdict rests on the DSCR above, and a lender who weighs every borrowing will look at that year.` : ''}` } as Block] : []),
  ];
}

/**
 * Every stated assumption printed whole with its reason (DSCR8d; the "Stated assumptions printed whole" row, as the DSCR's
 * and the CMA's papers): what the page assumes until the borrower changes it. A reason that only tells the site's user
 * what to type is left out, as the report factory's chapter does.
 */
function assumedBlocks(s: ReportState, p: ReportPreview): Block[] {
  const items = assumptionsOf(s, p.taxYears).map((a) => {
    const why = forLender(a.why).split(/;\s*type /i)[0];
    return `${a.what}: ${a.shown}.${/^type /i.test(why) ? '' : ` ${why}.`}`;
  });
  return items.length ? [{ kind: 'heading', text: `Assumed until changed, as set on ${ASSUMED_SET}` }, { kind: 'list', items }] : [];
}

/** The method as equations (UX-43.2, Rahul: "replace them with equations"): a name and its working, no sentences. */
const equations = (worth: boolean): Block[] => [{ kind: 'pairs', pairs: [...EQUATIONS, ...(worth ? WORTH.equations as [string, string][] : [])] },
  { kind: 'text', small: true, text: `Every figure is worked out twice, by two separate methods, and shown only when the two agree.${worth ? ` The net present value and the IRRs: ${WORTH.status[0].toLowerCase()}${WORTH.status.slice(1)}.` : ''}` }];

/** The parts by name (a sheet in the Excel copy; a place on the page's live paper, Paper.tsx), and each section's title. */
export const PARTS = { cover: 'Cover', glance: '1 At a glance', business: '2 Business', cost: '3 Cost and finance', basis: '4 Basis', statements: '5 Statements', ratios: '6 DSCR and ratios', repayment: '7 Repayment' } as const;
const TITLES = ['The project at a glance', 'Promoters and the business', 'Cost of the project and means of finance', 'The basis of the projections', 'Projected financial statements',
  'DSCR, break-even, ratios and working capital', 'Repayment of the term loan'];
const whoOf = (s: ReportState) => BORROWERS.find((b) => b.id === s.borrower);
const numbered = (k: number, t: string) => ({ kind: 'title', text: `${k}. ${t}`, small: true }) as Block;
/** The cover, from the report's own facts: `lines` under the name, the lender's after them; `mark` while anything is open. */
function coverOf(s: ReportState, lines: string[], mark: { title: string; text: string } | undefined, today: string): Block {
  const f = s.doc, name = ok(f.name), by = ok(f.preparedBy), lender = ok(f.lender), activity = ok(f.activity);
  return {
    kind: 'cover', kicker: 'Project report', title: name || 'Project report', ...(activity ? { sub: activity } : {}),
    lines: [...lines, lender ? `Submitted to ${lender}` : ''].filter(Boolean),
    facts: [['Address', ok(f.address) || 'Still needed'], ['Constitution', whoOf(s)?.label ?? ''], ...(by ? [['Prepared by', by] as [string, string]] : []), ['Prepared on', dmy(today)]],
    ...(mark ? { mark } : {}),
    ...(s.cover ? { art: s.cover } : {}),
  };
}
/** Section 2's lines: who the business is, as typed. */
const businessPairs = (s: ReportState): [string, string][] => {
  const f = s.doc, lender = ok(f.lender);
  return [['Name', ok(f.name) || 'Still needed'], ['Constitution', whoOf(s)?.label ?? ''], ['Activity', ok(f.activity) || 'Still needed'], ['Address', ok(f.address) || 'Still needed'], ...(lender ? [['Lender', lender] as [string, string]] : [])];
};
const headOf = (s: ReportState, today: string) => {
  const name = ok(s.doc.name), by = ok(s.doc.preparedBy);
  return { title: `Project report${name ? `, ${name}` : ''}`, header: name ? `${name} · Project report` : 'Project report', footer: `Prepared on ${dmy(today)}${by ? ` by ${by}` : ''}`, ...(by || name ? { author: by || name } : {}), creator: SITE_NAME };
};

/**
 * The paper before the report has its figures (BUILD1, D-UX-340): the same cover and the same parts under the same
 * titles, for the page's live paper only, never a file. What was typed is read back as typed; a part the engine has yet
 * to work out stands as faint lines (`ghost`) under one line that says what it waits for. No figure is worked out here.
 */
export function draftDoc(typedState: ReportState, p: ReportPreview, today: string): Doc {
  const s = fitted(typedState); // what the case rules out is off the draft too (FLOW1, REPORT9)
  const left = p.blocked ? [p.blocked] : p.needs, n = left.length;
  const waits = 'Worked out once the questions are answered.';
  const wait = (k: number, name: string, blocks: Block[], ghost: number, flow = false) =>
    ({ name, section: `${k}. ${TITLES[k - 1]}`, blocks: [numbered(k, TITLES[k - 1]), ...blocks, { kind: 'text', text: waits, small: true } as Block], ghost, ...(flow ? { flow } : {}) });
  const typed = HEADS.filter((h) => plainOf(s.cost[h.id] ?? '') !== undefined || s.cost[h.id]?.trim()).map((h) => [h.label, amount(s.cost[h.id])] as [string, string]);
  const asked = [...(s.loan.amount.trim() ? [['Term loan asked for', amount(s.loan.amount)] as [string, string]] : []), ...(s.loan.ratePct.trim() ? [['Interest rate', `${s.loan.ratePct.trim().replace(/%$/, '')}% a year`] as [string, string]] : [])];
  const sells = s.salesBy === 'typed' ? [] : s.products.filter((pr) => pr.name.trim()).map((pr) => [`Sells: ${pr.name.trim()}`, [pr.units.trim() && `${pr.units.trim()} ${soldBy(pr.unit).many} a month at full running`, pr.price.trim() && `₹${tidyAmount(pr.price)} ${soldBy(pr.unit).per}`].filter(Boolean).join(', at ') || 'Still needed'] as [string, string]);
  return {
    ...headOf(s, today), mark: 'Draft',
    parts: [
      { name: PARTS.cover, blocks: [coverOf(s, [], { title: p.blocked ? 'No figures yet' : 'Draft: it fills in as you answer', text: p.blocked ?? 'Each answer goes into this report as you give it. The figures are worked out once the questions are answered.' }, today), { kind: 'contents', title: 'Contents' }] },
      wait(1, PARTS.glance, n && !p.blocked ? [{ kind: 'box', title: `Still needed: ${n}`, items: left }] : [], 4),
      { name: PARTS.business, section: `2. ${TITLES[1]}`, flow: true, blocks: [numbered(2, TITLES[1]), { kind: 'pairs', pairs: businessPairs(s) }] },
      wait(3, PARTS.cost, typed.length || asked.length ? [{ kind: 'pairs', pairs: [...typed, ...asked] }] : [], 6),
      wait(4, PARTS.basis, sells.length ? [{ kind: 'pairs', pairs: sells }] : [], 4, true),
      wait(5, PARTS.statements, [], 14),
      wait(6, PARTS.ratios, [], 10),
      wait(7, PARTS.repayment, [], 6, true),
    ],
  };
}
/** The paper the page shows beside the questions: the report itself once it has figures, its draft until then. */
export const paperDoc = (s: ReportState, p: ReportPreview, today: string): Doc => pageDoc(s, p, today) ?? draftDoc(s, p, today);

/**
 * Each ratio tested against its benchmark, as the engine says (`p.checks`); and (`coverChart`) the years' cash for the
 * loan against what is due, from the DSCR table the engine fills, where the cash must reach for the lowest-year benchmark
 * marked; At a glance draws it (`glanceOf`). Nothing worked out here.
 */
function coverChart(s: ReportState, p: ReportPreview): Chart | undefined {
  const t = p.view?.tables.find((x) => x.id === 'dscr'), row = (label: string) => t?.rows.find((r) => r.label === label);
  const a = row('Cash available (A)'), b = row('Debt service (B)'), d = row('DSCR (A ÷ B)');
  if (!t || !a?.n || !b?.n || !d?.n) return undefined;
  const level = levelFor('dscrLowest', 'fresh', levelsOf(s.benchmarks));
  const rows = t.columns.filter((c) => c !== 'Total').flatMap((fy, i): Chart['rows'] => {
    const cash = a.n![i], due = b.n![i], x = d.n![i];
    if (cash === undefined || due === undefined) return [];
    return [{ label: fy, values: [cash, due], texts: [a.values[i], b.values[i]], ...(due > 0 && x !== undefined && Number.isFinite(x) && x < level ? { tight: true } : {}),
      ...(due ? {} : { note: 'nothing due' }), ...(due > 0 && d.values[i] && d.values[i] !== '—' ? { ratio: d.values[i] } : {}) }];
  });
  // UX-43.10: the amounts in lakh or crore, one unit for the chart said once in its head.
  return rows.length ? inShort({ kind: 'cover', title: 'Year by year: cash for the loan, what is due, and the DSCR', unit: '', names: ['Cash available', 'Debt service'],
    tightName: 'below the benchmark', level, levelName: `Cash needed for ${level.toFixed(2)}`, rows }, ', cash / due') : undefined;
}
/**
 * At a glance (GLANCE1, review-11 "The plan" 3): the findings as one packed page, no verdict prose. The DSCR a bar a year
 * (the cash for the loan its height, what is due a band within it, the ratio on top) and the profit and loss a bar a year
 * (sales its height, cut into what it pays for, EBITDA marked), both read off the tables the engine fills, by their
 * rows' names: the texts are the tables' own, the numbers only size the marks. Nothing worked out here.
 */
const VARIABLE = new Set(['Less: materials and other variable costs', ...COST_HEADS.variable.map((h: { label: string }) => `Less: ${h.label.toLowerCase()}`)]);
function glanceOf(s: ReportState, p: ReportPreview): Glance | undefined {
  const chart = coverChart(s, p), t = p.view?.tables.find((x) => x.id === 'pl');
  // UX-43.10: each panel in lakh or crore by its own largest figure, the unit once in its head; read aloud in rupees.
  const head = (values: (number | undefined)[]) => chartHead(chartScale(values));
  const dscr: GlanceDscr | undefined = chart ? {
    title: 'DSCR, year by year', level: chart.level, unit: head(chart.rows.flatMap((r) => r.values)),
    names: { cash: 'Cash available (A)', due: 'Debt service (B)', ratio: 'DSCR (A ÷ B) on top', ...(chart.levelName ? { level: chart.levelName } : {}), tight: chart.tightName },
    rows: chart.rows.map((r) => ({ label: r.label, cash: r.values[0], due: r.values[1], cashText: r.texts?.[0] ?? '', dueText: r.texts?.[1] ?? '', ...(r.ratio ? { ratio: r.ratio } : {}), ...(r.tight ? { tight: true } : {}), ...(r.note ? { note: r.note } : {}) })),
  } : undefined;
  let pl: GlancePl | undefined, plSaid: string[] = [];
  const at = (label: string) => t?.rows.findIndex((r) => r.label === label) ?? -1;
  const iS = at('Sales'), iE = at('Profit before interest, depreciation and tax'), iB = at('Profit before tax'), iT = at('Less: tax'), iP = at('Profit after tax');
  if (t && iS >= 0 && iE > iS && iB > iE && iP > iB) {
    const segOf = (i: number): Seg | undefined => (i > iS && i < iE ? (VARIABLE.has(t.rows[i].label) ? 'variable' : 'fixed') : i > iE && i < iB && t.rows[i].label.startsWith('Less:') ? 'finance' : i === iT ? 'tax' : undefined);
    const cols = t.columns.flatMap((label, j) => {
      const sales = t.rows[iS].n?.[j], pat = t.rows[iP].n?.[j];
      if (sales === undefined || pat === undefined || !(sales > 0)) return [];
      const parts = SEGS.filter((seg) => seg !== 'profit').map((seg) => ({ seg, value: t.rows.reduce((sum, r, i) => (segOf(i) === seg ? sum + Math.max(0, r.n?.[j] ?? 0) : sum), 0) })).filter((x) => x.value > 0);
      return [{ label, sales, parts, pat, ebitda: t.rows[iE].n?.[j] }];
    });
    const sc = chartScale(cols.flatMap((c) => [c.sales, c.pat, c.ebitda]));
    const rows: GlancePl['rows'] = cols.map((c) => ({ ...c, salesText: chartFigure(c.sales, sc), ebitdaText: chartFigure(c.ebitda, sc), patText: chartFigure(c.pat, sc) }));
    plSaid = cols.map((c) => `${c.label}: sales ${rupees(c.sales)}, EBITDA ${rupees(c.ebitda)}, profit after tax ${rupees(c.pat)}`);
    if (rows.length) pl = { title: 'Profit and loss, year by year', unit: chartHead(sc), rows, names: { sales: 'Sales', ebitda: 'EBITDA', variable: 'Materials and other variable costs', fixed: 'Fixed costs', finance: 'Depreciation, interest and other charges', tax: 'Tax', profit: 'Profit after tax' } };
  }
  const spoken = [...(dscr && chart ? [dscr.title, ...chart.rows.map((r) => `${r.label}: cash available ${rupees(r.values[0])}, debt service ${rupees(r.values[1])}${r.ratio ? `, DSCR ${r.ratio}` : ''}`)] : []),
    ...(pl ? [pl.title, ...plSaid] : [])].join('. ');
  return dscr || pl ? { unit: 'Rupees', ...(dscr ? { dscr } : {}), ...(pl ? { pl } : {}), spoken } : undefined;
}
/** At a glance's three groups (REV43c, Rahul's image 2), each with the question it answers; a benchmark the engine adds
 * later and no group names joins Solvency. Words only: the rows are the engine's checks. */
const GLANCE_GROUPS = [
  { label: 'Repayment capacity', question: 'Can the business pay the loan from what it earns?', ids: ['dscrLowest', 'dscrAverage', 'interestCover'] },
  { label: 'Solvency', question: 'Does it owe too much against its own money?', ids: ['tolTnw', 'debtEquity', 'facr', 'securityCover'] },
  { label: 'Liquidity', question: 'Can it meet what falls due within a year?', ids: ['currentRatio'] },
];
const RATIO_NAMES: GlanceRatios['names'] = { ratio: 'Ratio', years: 'Year by year', value: 'Figure', level: 'Benchmark', view: 'Lender’s view', meets: 'Meets', misses: 'Falls short' };

/** The top of At a glance (REV43c): the view and the returns beside the cost and the NPV, the ratios in their groups with
 * their years, and the takeaways, each line from an engine verdict. Every figure is a text the engine's tables print. */
function glanceTop(s: ReportState, p: ReportPreview): Pick<Glance, 'head' | 'ratios' | 'takeaways'> {
  const checks = (p.checks ?? []).filter((c) => c.verdict !== 'wait' || c.value), lv = levelsOf(s.benchmarks);
  const tiles = p.worthTiles?.tiles ?? [], npv = tiles.find((t) => t.id === 'npv');
  const costRow = p.view?.tables.find((t) => t.id === 'cost')?.rows.find((r) => r.kind === 'total'), cost = costRow?.n?.[0];
  const missed = checks.filter((c) => c.verdict === 'misses'), wait = checks.filter((c) => c.verdict === 'wait');
  const out: Pick<Glance, 'head' | 'ratios' | 'takeaways'> = {};
  if (cost !== undefined && checks.length) {
    const word = workWords(missed.length, wait.length, p.runsOut).split(':')[0];
    out.head = {
      word, ok: !missed.length && !p.runsOut, say: `${verdictWords('benchmark', checks.length, missed.length, wait.length)}${p.runsOut ? `; cash runs out in ${p.runsOut}` : ''}`,
      cost: { label: 'Cost of the project', text: `₹${costRow?.values[0] ?? rupees(cost)}`, n: cost },
      ...(npv?.n !== undefined ? { npv: { label: npv.note.replace(/, the loan’s rate$/, ''), text: npv.n < 0 ? `-${npv.value}` : npv.value, n: npv.n } } : {}),
      returns: tiles.filter((t) => t.id !== 'npv').map((t) => ({ label: `${t.label} (${t.note})`, text: t.value })),
    };
  }
  const yearsOf = (id: string) => p.ratios?.find((r) => r.id === id);
  const rowOf = (c: NonNullable<ReportPreview['checks']>[number]): GlanceRatio => {
    const rr = yearsOf(c.id === 'dscrLowest' ? 'dscr' : c.id), def = RATIOS.find((k) => k.id === c.id);
    const years = (rr?.years ?? []).map((y) => ({ fy: y.fy, ...(y.value !== undefined ? { v: y.value } : {}) }));
    const read = years.filter((y) => y.v !== undefined), n = Number(c.value);
    const level = rr?.level ?? (def ? levelFor(c.id as never, 'fresh', lv) : undefined), at = rr?.at ?? (def?.at as 'least' | 'most' | undefined);
    return {
      label: c.label, ...(def?.how ? { tip: `${c.label} = ${def.how}` } : rr?.how ? { tip: `${c.label} = ${rr.how}` } : {}),
      years: c.id === 'dscrAverage' || read.length < 2 ? [] : years, ...(c.id === 'dscrAverage' || read.length < 2 ? (Number.isFinite(n) ? { one: n } : {}) : {}),
      ...(level !== undefined ? { level } : {}), ...(at ? { at } : {}),
      value: c.value ?? '—', levelText: bound(c.level), ...(c.verdict !== 'wait' ? { verdict: c.verdict } : {}),
    };
  };
  if (checks.length) {
    const placed = new Set(GLANCE_GROUPS.flatMap((g) => g.ids));
    const groups = GLANCE_GROUPS.map((g, i) => ({ label: g.label, question: g.question,
      rows: checks.filter((c) => g.ids.includes(c.id) || (i === 1 && !placed.has(c.id))).sort((a, b) => g.ids.indexOf(a.id) - g.ids.indexOf(b.id)).map(rowOf) })).filter((g) => g.rows.length);
    // Profitability: the return on the capital, its years and its weakest, where the level prints the ratios.
    const roce = leftOutAt(s, 'table.ratios') ? undefined : yearsOf('roce'), rv = roce?.years.filter((y) => y.value !== undefined) ?? [];
    if (roce && rv.length) {
      const low = Math.min(...rv.map((y) => y.value as number));
      groups.push({ label: 'Profitability', question: 'What it earns on the money in it, at its weakest', rows: [{ label: roce.label, tip: `${roce.label} = ${roce.how}`,
        years: roce.years.map((y) => ({ fy: y.fy, ...(y.value !== undefined ? { v: y.value } : {}) })), value: ratioFigure(roce, low), levelText: '—' }] });
    }
    out.ratios = { names: RATIO_NAMES, groups };
    // The takeaways: a line a group from its verdicts; a miss says its figure as the engine words it.
    const of = (ids: string[]) => checks.filter((c) => ids.includes(c.id));
    const items: { ok: boolean; text: string }[] = [];
    const say = (ids: string[], good: string) => { const g = of(ids); if (!g.length) return; const bad = g.filter((c) => c.verdict === 'misses');
      if (bad.length) bad.forEach((c) => items.push({ ok: false, text: `${c.label} falls short: ${c.worst}, against ${c.level}` }));
      else if (g.every((c) => c.verdict === 'meets')) items.push({ ok: true, text: good }); };
    const tol = yearsOf('tolTnw')?.years.map((y) => y.value).filter((v): v is number => v !== undefined) ?? [];
    say(GLANCE_GROUPS[0].ids, 'Its cash pays the loan in every year, above the bank’s cover');
    say(GLANCE_GROUPS[1].ids, tol.length > 1 && tol.every((v, i) => !i || v < tol[i - 1]) ? 'Owes less against its own money each year' : 'Owes within the bank’s limits against its own money');
    say(GLANCE_GROUPS[2].ids, 'Can meet what falls due within a year');
    if (p.runsOut) items.push({ ok: false, text: `Cash runs out in ${p.runsOut}` });
    if (npv?.n !== undefined) items.push({ ok: npv.n >= 0, text: npv.n >= 0 ? 'Earns more than its money costs, at the loan’s rate' : 'Earns less than its money costs, at the loan’s rate' });
    if (items.length) out.takeaways = { title: 'Key takeaways', items };
  }
  return out;
}
/** The top's copy for Word and Excel: the figures, one table of the ratios and their years, and the takeaways. */
function glanceTopPlain(g: Pick<Glance, 'head' | 'ratios' | 'takeaways'>): Block[] {
  const out: Block[] = [];
  if (g.head) out.push({ kind: 'figures', items: [{ label: g.head.word, value: g.head.say }, { label: g.head.cost.label, value: g.head.cost.text },
    ...(g.head.npv ? [{ label: g.head.npv.label, value: g.head.npv.text }] : []), ...g.head.returns.map((r) => ({ label: r.label, value: r.text }))] });
  if (g.ratios) {
    const years = [...new Set(g.ratios.groups.flatMap((gr) => gr.rows.flatMap((r) => r.years.map((y) => y.fy))))], n = g.ratios.names;
    const fig = (r: GlanceRatio, v?: number) => (v === undefined ? '' : r.value.endsWith('%') ? `${v.toFixed(1)}%` : v.toFixed(2));
    out.push({ kind: 'table', table: { size: 'small', columns: [{ label: n.ratio }, ...years.map((label) => ({ label })), { label: n.value }, { label: n.level }, { label: n.view }],
      rows: g.ratios.groups.flatMap((gr): Row[] => [{ kind: 'head', cells: [{ text: `${gr.label}: ${gr.question}` }] },
        ...gr.rows.map((r): Row => ({ cells: [{ text: r.label }, ...years.map((fy) => ({ text: fig(r, r.years.find((y) => y.fy === fy)?.v) })), { text: r.value }, { text: r.levelText },
          { text: r.verdict === 'meets' ? '✓' : r.verdict ? n.misses : '' }] }))]) } });
  }
  if (g.takeaways) out.push({ kind: 'heading', text: g.takeaways.title }, { kind: 'list', items: g.takeaways.items.map((t) => `${t.ok ? '✓' : '✗'} ${t.text}`) });
  return out;
}
/** The glance as two blocks, each kept on its page: the view, the ratios and the takeaways; then the DSCR and the profit
 * and loss a bar a year. The Word and Excel copies keep their tables, the DSCR chart and a small profit and loss. */
function glanceBlocks(s: ReportState, p: ReportPreview): Block[] {
  const g = glanceOf(s, p), top = glanceTop(s, p), chart = coverChart(s, p), t = p.view?.tables.find((x) => x.id === 'pl');
  const pick = (labels: string[]) => labels.flatMap((l) => t?.rows.filter((r) => r.label === l) ?? []);
  const out: Block[] = [];
  if (top.head || top.ratios) {
    const g1: Glance = { unit: 'Rupees', ...top };
    out.push({ kind: 'glance', glance: { ...g1, spoken: glanceText(g1).join('. ') }, plain: glanceTopPlain(top) });
  }
  if (g) out.push({ kind: 'glance', glance: g, plain: [...(chart ? [{ kind: 'chart', chart } as Block] : []),
    ...(t ? tableOf({ id: 'pl', title: 'Profit and loss in brief', first: t.first, columns: t.columns, rows: pick(['Sales', 'Profit before interest, depreciation and tax', 'Profit after tax']) }) : [])] });
  return out;
}
/** Section 3's picture: who pays for the project, a bar a source on one scale, the promoters' share named (the page's bar). */
function whoPays(v: NonNullable<ReportPreview['view']>): Block | undefined {
  const t = v.tables.find((x) => x.id === 'finance'), end = t ? t.rows.findIndex((r) => r.kind === 'total') : -1;
  const rows = (t?.rows ?? []).slice(0, end < 0 ? undefined : end).filter((r) => (r.n?.[0] ?? 0) > 0.005);
  const own = rows.find((r) => r.label.startsWith('Promoters'));
  if (rows.length < 2 || !own) return undefined;
  const pct = own.label.match(/\(([\d.]+%)\)/)?.[1];
  return { kind: 'limits', drawn: true, limits: { title: 'Who pays for the project', unit: 'Rupees', setsName: pct ? `${pct} of the cost` : 'Your own',
    rows: rows.map((r) => ({ label: r.label.replace(/ \([\d.]+%\)$/, '').replace(/:.*$/, ''), value: r.n?.[0] ?? 0, text: r.values[0], ...(r === own ? { sets: true } : {}) })) } };
}

/** D-POL-50, said once on a paper: the limit asked and the largest full year's gap on one scale (drawn in the PDF; the
 *  Word and Excel copies keep the sentence, which holds every figure), then the engine's sentence. */
/** SIM22e: under the working-capital table, beside a limit typed, the limit this site would work out and which of the two
 *  it takes (`besideLine`, the page's words under the limit box). */
const besideBlocks = (s: ReportState): Block[] => { const t = besideLine(s); return t ? [{ kind: 'text', text: t }] : []; };

function aboveGapBlocks(p: ReportPreview): Block[] {
  const a = p.aboveGap;
  if (!a) return [];
  return [
    ...(a.times !== undefined ? [{ kind: 'limits', drawn: true, limits: { title: 'The working-capital limit against the gap it funds', unit: 'Rupees', setsName: `${a.times.toFixed(2)} times the gap`,
      rows: [{ label: 'Limit asked', value: a.limit, text: inr(a.limit), sets: true }, { label: `Largest gap, ${a.fy}`, value: a.gap, text: inr(a.gap) }] } } as Block] : []),
    { kind: 'text', text: a.text },
  ];
}

/** The page's own paper, beside the questions (Paper.tsx), laid out by the page's tables (DOC1); the download is `reportDoc`. */
export function pageDoc(s: ReportState, p: ReportPreview, today: string): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const f = s.doc, needs = allNeeds(s, p), name = ok(f.name);
  const has = (id: string) => v.tables.some((t) => t.id === id), get = (id: string) => v.tables.find((t) => t.id === id) as ViewTable;
  const gid = guaranteeOf(s), words = wordsSections(s.words), who = BORROWERS.find((b) => b.id === s.borrower), period = `${v.years[0]} to ${v.years[v.years.length - 1]}`;
  // The figures as the page shows them, read off its tables by name: none worked out here.
  const shown = (id: string, label: (l: string) => boolean) => get(id).rows.find((r) => label(r.label));
  const promoters =shown('finance', (l) => l.startsWith('Promoters'));
  const n = numbered;
  const we = who?.id === 'proprietor' ? 'I' : 'We', our = who?.id === 'proprietor' ? 'my' : 'our';
  // No figure on the cover (D-UX-437): the loan asked is At a glance's, never said twice.
  const cover = coverOf(s, [`Projections for ${period}`], needs.length ? { title: `Provisional: ${needs.length} still needed`, text: 'What is still needed is listed in section 1, The project at a glance. The report is to be submitted once it is complete.' } : undefined, today);
  const sec = (k: number, name: string, blocks: Block[], flow = false, title = TITLES[k - 1]) => ({ name, section: `${k}. ${title}`, blocks: [n(k, title), ...blocks], ...(flow ? { flow } : {}) });
  // A level without the ratio table (Basic) leaves it out of this paper too, and out of the section's name.
  const noRatios = leftOutAt(s, 'table.ratios');
  return {
    ...headOf(s, today),
    ...(needs.length ? { mark: 'Provisional' } : {}),
    workbookNote: 'Each cell holds the exact figure of the report, shown in whole rupees; there are no formulas.',
    parts: [
      { name: PARTS.cover, blocks: [cover, { kind: 'contents', title: 'Contents' }] },
      sec(1, PARTS.glance, [
        ...(needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs } as Block] : []),
        ...(p.flags.length ? [{ kind: 'box', title: 'PMEGP: to look at', items: p.flags } as Block] : []),
        ...glanceBlocks(s, p),
        { kind: 'heading', text: '1.1 The proposal' },
        { kind: 'pairs', pairs: [...(promoters ? [[promoters.label, `₹${promoters.values[0]}`] as [string, string]] : []), ...proposal(s)] },
        ...(p.beforeSale ? [{ kind: 'text', text: p.beforeSale } as Block] : []),
      ]),
      sec(2, PARTS.business, [
        { kind: 'pairs', pairs: businessPairs(s) },
        ...words.flatMap(([label, text], i): Block[] => [{ kind: 'heading', text: `2.${i + 1} ${label}` }, { kind: 'text', text }]),
      ], true),
      sec(3, PARTS.cost, [...(whoPays(v) ? [whoPays(v) as Block] : []), ...tableOf(get('cost'), '3.1'), ...tableOf(get('finance'), '3.2'), ...(has('collateral') ? tableOf(get('collateral'), '3.3') : [])]),
      sec(4, PARTS.basis, [{ kind: 'pairs', pairs: basis(s) }], true),
      (() => { let k = 0; const no = () => `5.${++k}`; return sec(5, PARTS.statements, [...(has('sales') ? tableOf(get('sales'), no()) : []), ...tableOf(get('pl'), no()), ...tableOf(get('bs'), no()), ...tableOf(get('cf'), no())]); })(),
      (() => { let k = 0; const no = () => `6.${++k}`; return sec(6, PARTS.ratios, [...tableOf(get('dscr'), no()), ...readingBlocks(p, no), ...tableOf(get('bep'), no()), ...(noRatios ? [] : tableOf(get('ratios'), no())), ...tableOf(get('wc'), no()), ...besideBlocks(s), ...aboveGapBlocks(p), ...(has('worth') ? tableOf(get('worth'), no()) : [])], false, noRatios ? 'DSCR, break-even and working capital' : TITLES[5]); })(),
      sec(7, PARTS.repayment, [...(p.schedule ? [{ kind: 'chart', chart: scheduleChart(p.schedule) } as Block] : []), ...tableOf(get('schedule'), '')], true),
      { name: 'Annex', section: 'Annex. How the figures are worked out, and the rules’ sources', blocks: [
        { kind: 'title', text: 'Annex. How the figures are worked out, and the rules’ sources', small: true },
        { kind: 'heading', text: 'How the figures are worked out' }, ...equations(has('worth')),
        // ChatGPT's reading of the Moradabad paper (SIM22b, Q8): "how has the security cover been calculated?" Each ratio's working,
        // the one the engine reads (engine/data/ratios.json), the security cover only where collateral is counted.
        ...(noRatios ? [] : [{ kind: 'heading', text: 'How each ratio is worked out' } as Block, { kind: 'pairs', pairs: RATIOS.filter((r) => !r.id.startsWith('dscr') && (r.id !== 'securityCover' || has('collateral'))).map((r) => [r.label, r.how.replace(/, at each year's end$/, '')] as [string, string]) } as Block]),
        ...assumedBlocks(s, p),
        { kind: 'heading', text: 'The rules used, and how sure each is' }, { kind: 'list', items: sureRules(s) },
        ...(s.scheme === 'pmegp' ? [{ kind: 'heading', text: 'PMEGP: the rules used' } as Block, { kind: 'list', items: [...PMEGP.rules, PMEGP.ours,
          `Source: ${PMEGP.source}. The guideline of 2023: ${sureLower(PMEGP as Marked)}. ${overdueNote(REPORT_REVIEW_BY, todayIso())}`.trim()] } as Block,
          { kind: 'heading', text: 'PMEGP: its conditions' } as Block, { kind: 'list', items: [...pmegpConditions(s, 'guideline'), `${s.pmegpConfirmed ? 'Confirmed by the borrower' : 'Not yet confirmed by the borrower'}. Source: ${PMEGP.conditionsSource}`] } as Block] : []),
        ...(s.scheme === 'mudra' ? [{ kind: 'heading', text: 'Mudra: the rules used' } as Block, { kind: 'list', items: [...MUDRA.rules, `Apply on ${MUDRA.apply.label}: ${MUDRA.apply.url}.`, `Source: ${MUDRA.source} ${sureText(MUDRA as Marked)}.`] } as Block] : []),
        ...(gid ? [{ kind: 'heading', text: `The guarantee fee: ${gid.toUpperCase()}` } as Block, { kind: 'list', items: [...(p.hybrid ? [p.hybrid] : []), `Source: ${GUARANTEES[gid].source} ${sureText(GUARANTEES[gid] as Marked)}.`] } as Block] : []),
      ] },
      { name: 'Declaration', section: 'Declaration', flow: true, blocks: [
        { kind: 'title', text: 'Declaration', small: true },
        { kind: 'text', text: `${we} declare that the information in this report is true to the best of ${our} knowledge and belief, and that the projections are ${our} honest estimate on the basis set out in section 4.` },
        { kind: 'signature', lines: [`For ${name || 'the business'}`, '', 'Authorised signatory', 'Date:', 'Place:'] },
      ] },
    ],
  };
}

/* ---------- The paper to download (PAPER2a): the report factory's document tree, printed ---------- */

const EXAMPLE_DOC = reportExample().doc;
/** The page's worked example, as long as it is the example's business: it carries the specimen's story (LIB1). */
export const isExample = (s: ReportState) => (['name', 'activity', 'address'] as const).every((k) => s.doc[k].trim() === EXAMPLE_DOC[k]);
const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * The story the factory is given from the page: the business's name, address and line as typed, and the owners' facts
 * from the write-up step (WRITE1), cleaned by read.ts; what a chapter lacks drops its sentence and is listed as missing.
 * Not yet numbered: the record's number comes with REC1.
 */
function storyOf(s: ReportState, today: string, p?: ReportPreview): ReportStory {
  const f = s.doc;
  return {
    name: ok(f.name), address: ok(f.address), oneLine: ok(f.activity), report: { no: 'not yet numbered', version: 1, date: longDate(today) } /* numbered by REC1 in reportDoc */,
    ...storyFrom(s.story),
    assumed: assumptionsOf(s, p?.taxYears).map((a) => a.id),
  };
}

/** What the factory is given: the example's own story and trade pack, or the page's facts alone. */
export function treeInput(s: ReportState, p: ReportPreview, today: string): ComposeInput {
  if (isExample(s)) {
    const c = specimenInput('snacks', s);
    return { ...c, story: { ...c.story, report: { ...c.story.report, date: longDate(today) } } };
  }
  const statements: Partial<Record<StatementId, StatementTable>> = {};
  for (const t of p.view?.tables ?? []) if (['pl', 'bs', 'cf', 'dscr', 'wc'].includes(t.id)) statements[t.id as StatementId] = { title: t.title, first: t.first, columns: t.columns, rows: t.rows.map((w) => ({ label: w.label, values: w.values, kind: w.kind })) };
  return { input: inputOf(s), story: storyOf(s, today, p), statements, trade: { rules: rulesOf(s) } };
}

/** The levels of report for the page's choice (TIERS): each with this report's own chapters at that level, as the engine
 *  composes them, and the ones it adds over the standard level; undefined until the report has figures. */
export interface LevelView { id: LevelId; label: string; says: string; chapters: { id: string; no: string; title: string }[]; added: string[] }
export function reportLevels(s: ReportState, p: ReportPreview, today: string): LevelView[] | undefined {
  if (!p.view || p.blocked) return undefined;
  const base = treeInput(s, p, today), at = LEVEL_DEFS.map((l) => [l, composeReport({ ...base, level: l.id })] as const);
  const std = at.find(([l]) => l.id === DEFAULT_LEVEL)?.[1];
  if (!std || 'needs' in std || 'blocked' in std) return undefined;
  const has = new Set(std.chapters.map((ch) => ch.id)), plain = (t: Span[]) => t.map((x) => (x.t === 'br' ? ' ' : x.s)).join('');
  return at.flatMap(([l, c]) => ('needs' in c || 'blocked' in c ? [] : [{
    id: l.id, label: l.label, says: l.says,
    chapters: c.chapters.filter((ch) => /^\d+$/.test(ch.no)).map((ch) => ({ id: ch.id, no: ch.no, title: plain(ch.title) })),
    added: c.chapters.filter((ch) => !has.has(ch.id)).map((ch) => ch.id),
  }]));
}

/** The trade's rules the factory works by: a service's, or a maker's. */
const rulesOf = (s: ReportState) => (activityOf(s) === 'service' ? SERVICE : MANUFACTURING) as TradeRules;
/** The worse cases the trade works, each a cause for the owners to write (the cases chapter); a case of things going
 *  better (TIERS, the Professional report) needs no cause. */
export const tradeCases = (s: ReportState) => rulesOf(s).cases.filter((k) => k.id !== 'base' && !k.better);
/** The story's facts the tree found missing ("piece.part: {slot}"), in plain words, each once. */
const STORY_NEEDS: Record<string, string> = {
  'promoter.name': 'The name of the owner or the first partner', who: 'The name of the owner or the first partner',
  past: 'What the owners have done before', 'use.1': 'How full the unit runs in its first year, and why',
  'risk.1': 'The main risk the owners see', 'buyer.1': 'Who has said they will buy, and how firmly', products: 'What the unit makes, in the owners’ words', unit: 'The unit each product is sold by',
  'why.this': 'Why this business', 'why.here': 'Why this place', 'why.now': 'Why now', market: 'What the owners know of their market',
  'respond.down': 'What the owners would do if things go worse', 'respond.severe': 'What the owners would do if things go much worse',
};
export const storyNeeds = (missing: string[]): string[] => [...new Set(missing.map((m) => {
  const slot = m.match(/\{(.+)\}$/)?.[1], cause = m.match(/the cause of the case "(.+)"$/)?.[1];
  return slot ? STORY_NEEDS[slot] ?? `For the report: ${slot.replace(/[.\d]+/g, ' ').trim()}` : cause ? `Why things could go ${cause.toLowerCase()}` : m;
}))];

/** Annex A's tables by number, with the page's exact figures behind them for the Excel copy. */
const EXACT: Record<string, string> = { 'A.1': 'pl', 'A.2': 'bs', 'A.3': 'cf', 'A.4': 'dscr', 'A.6': 'wc' };

/** Before the figures are worked out (an empty page, EMPTY1): the draft, marked Provisional, with what is still needed. */
function provisionalDraft(s: ReportState, p: ReportPreview, today: string): Doc {
  const d = draftDoc(s, p, today), left = p.blocked ? [p.blocked] : allNeeds(s, p), n = left.length;
  const title = `Provisional: ${n} still needed`, [first, ...rest] = d.parts;
  const blocks = first.blocks.flatMap((b, i): Block[] => (i === 0 && b.kind === 'cover' ? [{ ...b, mark: { title, text: 'The figures are worked out once these are answered.' } }, { kind: 'box', title, items: left }] : [b]));
  return { ...d, mark: 'Provisional', parts: [{ ...first, blocks }, ...rest] };
}

/**
 * The report to download: the factory's tree (engine/report-compose.ts) printed by paper.ts, with the page's working the
 * tree does not print yet kept whole after Annex A: the repayment month by month, collateral and net worth, how the
 * figures are worked out and the rules' sources. Provisional, with what is missing, while the page or the tree lacks a fact.
 */
export function reportDoc(s: ReportState, p: ReportPreview, today: string, preview = false): Doc | undefined {
  const v = p.view, old = pageDoc(s, p, today);
  if (!v || !old) return provisionalDraft(s, p, today);
  const input: ComposeInput = { ...treeInput(s, p, today), ...(s.level ? { level: s.level } : {}) }, first = composeReport(input);
  if ('needs' in first || 'blocked' in first) return old;
  // Every paper its own record (REC1): the answers' fingerprint and the edition, and, but for the worked example's fixed
  // number, the report's number and version from this device's record, kept once the paper is final. The free preview
  // (PAY1) is stamped as the paper would be, never kept: a paper marked PREVIEW is not a version handed to anyone.
  // Nothing waits on the owners (UX-43.13): the write-up prints as drafted, a fact not given as still to be written.
  const waiting: string[] = [];
  const needs = allNeeds(s, p), answers = answersPrint({ ...input, story: { ...input.story, report: undefined }, waiting });
  const ed = edition(first.used, input.trade.rules), example = isExample(s);
  // Read first, as the paper prints its number; kept once the paper is made, with it (the same answers, the same stamp).
  const keep = !example && !needs.length && !preview, stamp = example ? undefined : stampPaper(s.doc.name, answers, ed, today, false);
  const c = stamp ? composeReport({ ...input, story: { ...input.story, report: { no: stamp.no, version: stamp.version, date: longDate(stamp.date) } } }) : first;
  if ('needs' in c || 'blocked' in c) return old;
  const get = (id: string) => v.tables.find((t) => t.id === id);
  const exact = Object.fromEntries(Object.entries(EXACT).flatMap(([no, id]) => (get(id) ? [[no, { rows: get(id)!.rows }]] : [])));
  const tail = (id: string, no: string) => (get(id) ? tableOf(get(id) as ViewTable, no) : []);
  // The tree's A.7 is the project's worth, discounted: the page's own copy of it would print the same twice.
  const hasWorth = c.chapters.some((ch) => ch.blocks.some((b) => (b.kind === 'table' || b.kind === 'picture') && b.no === 'A.7'));
  const annex = old.parts.find((x) => x.name === 'Annex');
  const more: Part[] = [{
    name: 'Annex A, more', section: 'Annex A, continued. The loan month by month, and the rules used', blocks: [
      { kind: 'title', text: 'Annex A, continued. The loan month by month, and the rules used', small: true },
      ...tail('collateral', 'A.9'), ...(hasWorth ? [] : tail('worth', 'A.10')),
      // The tree prints the loan year by year (its A.8); here it is month by month, as the title says (PAPER2a review).
      ...(p.schedule ? monthsOf(p.schedule, 'A.11') : []),
      ...(annex?.blocks.slice(1) ?? []),
    ] }];
  const toWrite = storyNeeds(c.missing);
  const f = s.doc, name = ok(f.name), by = ok(f.preparedBy);
  const paper = paperFromTree(c, {
    title: `Project report${name ? `, ${name}` : ''}`, header: name ? `${name} · Project report` : 'Project report', creator: SITE_NAME, ...(by || name ? { author: by || name } : {}),
    needs, toWrite, exact, more, words: wordsSections(s.words), record: recordLine({ answers, edition: ed }),
    unread: waiting,
    brief: [...(p.flags.length ? [{ kind: 'box', title: 'PMEGP: to look at', items: p.flags } as Block] : []), { kind: 'heading', text: 'The proposal, as asked' }, { kind: 'pairs', pairs: proposal(s) }, ...aboveGapBlocks(p), ...readingBlocks(p)],
    glance: glanceBlocks(s, p),
  });
  // The cover keeps the page's lines a reader looks for first: the years projected, and the lender's name when typed.
  const cover = paper.parts[0].blocks[0], lender = ok(f.lender);
  // The drawing the borrower tapped (COVER1), on the paper that prints as on the draft.
  if (cover.kind === 'cover' && s.cover) cover.art = s.cover;
  // What the business does, under its name (REV43b): the borrower's own words.
  if (cover.kind === 'cover' && ok(f.activity) && !cover.sub) cover.sub = ok(f.activity);
  if (cover.kind === 'cover') cover.lines.push(`Projections for ${v.years[0]} to ${v.years[v.years.length - 1]}`, ...(lender ? [`Submitted to ${lender}`] : []), ...(by ? [`Prepared by ${by}`] : []));
  if (keep) stampPaper(s.doc.name, answers, ed, today, true, paper);
  return paper;
}
