/**
 * The project report as a document to download, written three times (site/src/doc/), laid out as a lender reads a
 * project report (DOC1): a cover and a contents page; 1 the project at a glance (what is still needed, the key figures,
 * the proposal, the projections in brief); 2 the promoters and the business, with the report's words once ticked
 * (words.ts); 3 the cost of the project and its means of finance; 4 the basis of the projections; 5 the projected
 * statements; 6 DSCR, break-even, the key ratios and working capital; 7 the repayment schedule; an annex of how the
 * figures are worked out and the rules' sources; and the declaration, signed. Built from the page's state and preview
 * only: the tables are the page's (model.ts), every figure the engine's or as typed, none computed here.
 */
import { briefed } from '../doc/brief';
import { dmy } from '../dates';
import { monthShort, scheduleChart, type ScheduleView } from '../worked/schedule';
import { inr } from '../../../engine/util';
import { parseMonth } from '../../../engine/parse';
import { monthAfter } from '../../../engine/loan';
import { ASSUMED_SET, COST_HEADS, EQUATIONS, MUDRA, PMEGP, PMFME } from '../../../engine/report';
import { ratioFigure } from '../../../engine/ratio-set';
import { SEGS, type Glance, type GlanceDscr, type GlancePl, type Seg } from '../doc/glance';
import { GUARANTEES } from '../../../engine/guarantee';
import { WORTH } from '../../../engine/worth';
import { todayIso } from '../../../engine/review';
import { BORROWERS } from '../../../engine/tax';
import { soldBy } from '../../../engine/sold-by';
import { bound, paperLine, HOLIDAY_BAND, INSTALMENTS_BAND, type Block, type Cell, type Chart, type Doc, type Row, type Table, type Test } from '../doc/doc';
import { RATIOS, levelFor } from '../../../engine/ratios';
import { inSentence, levelsOf, partNote } from '../board-model';
import { forDocument, inShort } from '../doc/doc';
import { chartFigure, chartHead, chartScale, rupees } from '../money';
import { ALL_ANSWERED } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { monthText } from '../dscr/model';
import { breakFigures, iscrBlocks, paperWhy } from '../dscr/document';
import { LENDER } from '../../../engine/lender';
import { SITE_NAME } from '../site';
import { ACTIVITY_CHOICES, AREA_CHOICES, CATEGORY_CHOICES, CGTMSE, HEADS, REPAYMENT_CHOICES, besideLine, guaranteeOf, plainOf, pmegpConditions, pmfmeConditions, statusText, tidyAmount, wcByOf, withMode, type ReportFacts, type ReportPreview, type ReportState, type ReportWords, type ViewTable } from './model';
import { wordsNeeds, wordsSections } from './words';
import { activityOf, assumptionsOf, factsOf, inputOf, tarunAsked } from './model';
import { fitted } from './choices';
import { reportExample } from './example';
import { specimenInput } from './specimen';
import { paperFromTree } from './paper';
import { glanceFacts, glanceKpis, glanceReturns } from './glance';
import { stampPaper } from './record';
import { drawingsWords } from '../../../engine/prove/paper';
import { edition, fingerprint as answersPrint, recordLine } from '../../../engine/report-record';
import type { Part } from '../doc/doc';
import { DEFAULT_LEVEL, LEVEL_DEFS, composeReport, type ComposeInput, type Composed, type LevelId, type ReportStory, type Span, type StatementId, type StatementTable, type TradeRules } from '../../../engine/report-compose';
import { fingerprint, isRead, storyFrom } from './read';
import MANUFACTURING from '../../../engine/data/report/rules/manufacturing.json';
import SERVICE from '../../../engine/data/report/rules/service.json';
import { issuedDoc } from '../doc/headings';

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
export const allNeeds = (s: ReportState, p: ReportPreview) => [...p.needs, ...(p.short ? [p.short] : []), ...docNeeds(factsOf(s), s.words)];
/** Nothing left to confirm in the write-up (UX-43.13): no line. */
export const readLine = (_s: ReportState, _p: ReportPreview): string | undefined => undefined;
export const docStatus = (s: ReportState, p: ReportPreview) => {
  const own = docNeeds(factsOf(s), s.words).length;
  return own && statusText(p) === ALL_ANSWERED ? forDocument(own) : statusText(p, own);
};
export function fileName(s: ReportState, p: ReportPreview, ext: string): string {
  const name = s.doc.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  // The level in the name when it is not the standard one (TIERS), so two files of one report never take the same name.
  const level = s.level && s.level !== DEFAULT_LEVEL ? `, ${LEVEL_DEFS.find((l) => l.id === s.level)?.label ?? s.level}` : '';
  return `Project report${level}${name ? ` - ${name}` : ''}${allNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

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
    ...monthsOnPaper(sch),
    { kind: 'table', again: true, table: {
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

/**
 * The term loan month by month as the paper prints it (D-DOC-41, Rahul 22-12-2026): the month, the instalment's number,
 * the interest, the principal and the balance at the month's end, in two sets on a page, read down the left and then
 * down the right; each financial year closed by its own totals in bold (the engine's, `ScheduleYear`), so a year's
 * interest and principal read straight across to the profit and loss and the DSCR. Left off: the balance at a month's
 * start (the line above's at its end) and what is paid, where that is the interest and the principal together; where a
 * month pays something else (interest added to the loan, or paid in one sum), the paid column stays. The instalment and
 * the moratorium are said once, over the table, in the schedule's own figures.
 */
function monthsOnPaper(sch: ScheduleView): Block[] {
  const money = (text: string, value: number): Cell => ({ text, figure: { value, kind: 'amount', decimals: 0 } });
  const all = sch.years.flatMap((y) => y.months), paying = all.filter((m) => m.instalment && !m.holiday), held = all.filter((m) => m.holiday);
  const plainPaid = all.every((m) => Math.abs(m.n.paid - m.n.interest - m.n.principal) < 1);
  const said: string[] = [];
  // An equated instalment is said once where every one but the last is the same sum.
  const body = paying.slice(0, -1), last = paying[paying.length - 1];
  if (plainPaid && body.length > 1 && body.every((m) => Math.abs(m.n.paid - body[0].n.paid) < 0.5))
    said.push(`Instalment: ₹${body[0].paid} a month${last && Math.abs(last.n.paid - body[0].n.paid) >= 0.5 ? `, the last ₹${last.paid}` : ''}.`);
  if (held.length) {
    const span = held.length > 1 ? `${held[0].month} to ${held[held.length - 1].month}` : held[0].month;
    const served = held.every((m) => Math.abs(m.n.paid - m.n.interest) < 1 && m.n.principal < 0.5), even = held.every((m) => Math.abs(m.n.interest - held[0].n.interest) < 0.5);
    said.push(`Moratorium: ${span}${served ? (even ? `; interest of ₹${held[0].interest} a month is paid as it falls due` : '; each month’s interest is paid as it falls due') : ''}.`);
  }
  const row = (m: (typeof all)[number]): Row => ({ cells: [
    { text: monthShort(m.ym) }, m.instalment ? { text: String(m.instalment), figure: { value: m.instalment, kind: 'count' as const, decimals: 0 } } : { text: '' },
    money(m.interest, m.n.interest), money(m.principal, m.n.principal), ...(plainPaid ? [] : [money(m.paid, m.n.paid)]), money(m.closing, m.n.closing),
  ] });
  return [
    ...(said.length ? [{ kind: 'text', text: said.join(' '), small: true, paper: true } as Block] : []),
    { kind: 'table', paper: true, table: {
      unit: 'Amounts in rupees', size: 'small', sets: 2,
      columns: ['Month', 'No.', 'Interest', 'Principal', ...(plainPaid ? [] : ['Paid']), 'Balance'].map((label) => ({ label })),
      rows: sch.years.flatMap((y): Row[] => [
        ...y.months.map(row),
        { kind: 'total', cells: [{ text: `FY ${y.fy}` }, { text: '' }, money(y.interest, y.n.interest), money(y.principal, y.n.principal), ...(plainPaid ? [] : [{ text: '' }]), money(y.closing, y.n.closing)] },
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
  // PMFME (ODOP1): the district and its ODOP product as typed, whether the unit makes it, and its conditions.
  if (s.scheme === 'pmfme') {
    const odop = s.odopProduct?.trim() ? `${s.district?.trim() ? `${s.district.trim()}'s` : 'the district\'s'} ODOP product ${s.odopProduct.trim()}${s.state ? ` (${s.state}, the ministry's ODOP list)` : ', as entered'}, ${s.odop ? 'which the unit makes' : 'not the unit\'s own'}` : s.district?.trim() ? `${s.district.trim()} district, its ODOP product not yet said` : 'the district and its ODOP product not yet said';
    pairs.push(['Scheme', `PMFME; ${odop}; its conditions ${s.pmfmeConfirmed ? 'confirmed' : 'not yet confirmed'}`]);
  }
  // Whether a Tarun loan was repaid only where Mudra asks it: above Tarun's most (Tarun Plus), or once ticked.
  if (s.scheme === 'mudra') pairs.push(['Scheme', tarunAsked(s) ? `Mudra; ${s.tarunRepaid ? 'a Tarun loan taken and repaid' : 'no Tarun loan repaid'}` : 'Mudra']);
  pairs.push([s.scheme === 'pmegp' || s.scheme === 'pmfme' ? 'Term loan applied for' : 'Term loan', `${amount(l.amount)} at ${plainOf(l.ratePct)}% a year, first drawn in ${month ? monthText(month) : l.disbursed}; ${m ? `${m} months' moratorium` : 'no moratorium'}; ${plainOf(l.instalments)} instalments, ${rep && inSentence(rep)}`]);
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
      pairs.push([`Sales: ${pr.name.trim()}`, `${pr.units.trim()} ${u.many} a month at full capacity, at ₹${tidyAmount(pr.price)} ${u.per}`]);
    }
    pairs.push(['The prices', `Growing ${plainOf(s.priceGrowth)}% a year${s.salesBy === 'expansion' ? ' once the new line is full' : ''}`]);
    pairs.push([s.salesBy === 'expansion' ? 'The new line\'s use' : 'Use of the capacity', `${s.utilisation.split(/[,\s]+/).filter(Boolean).join('%, ')}% by year from the first sales`]);
  }
  // Both months beside the count (SIM1p point 5): 12 months of holiday typed from a December draw left the first sale in
  // the 13th month, so the count read apart from the holiday; the months say which.
  const drawn = parseMonth(e.loan.disbursed), sale = drawn && months !== undefined ? monthAfter(drawn, Number(months)) : undefined;
  pairs.push(['Months from the loan to the first sales', months === undefined ? 'Still needed' : `${months}${drawn && sale ? `: first drawn in ${monthText(drawn)}, first sale in ${monthText(`${sale.year}-${String(sale.month).padStart(2, '0')}`)}` : ''}`]);
  pairs.push(['Materials and other variable costs', `${plainOf(s.variablePct)}% of sales`]);
  const shape = inputOf(s0).fixedShape, first = inputOf(s0).fixedCosts;
  if (shape && first !== undefined) pairs.push(['Fixed costs by year', `${shape.map((f) => `₹${tidyAmount(String(Math.round(first * f)))}`).join(', ')} from the first sales`]);
  else pairs.push(['Fixed costs in a full first year', `${amount(e.fixed)}${growth === undefined ? '' : `, growing ${growth}% a year`}`]);
  pairs.push(['Stock, debtors and creditors', `${plainOf(s.days.stock)}, ${plainOf(s.days.debtors)} and ${plainOf(s.days.creditors)} days`]);
  // DRAW (D-POL-52): a proprietor's drawings, as the engine took them, said as typed (the examiner's question 4 reads it).
  if (s.borrower === 'proprietor') { const d = inputOf(s0).drawingsMonth; pairs.push(['The owner’s drawings', d === undefined ? 'Still needed' : drawingsWords(d)]); }
  return pairs;
}

/**
 * How far from the benchmark (DSCR8d, D-12 points 3 and 9), beside the DSCR: the lowest year's headroom, how far PBDIT
 * may fall and the rate rise, as the DSCR's paper draws them (`breakFigures`); then the DSCR over all borrowings. Every
 * figure is the engine's (`lenderReadings`), already in words. `no` numbers the heading in section 6. ISCR2: the interest
 * service cover year by year after them; `withIscr` false in the download, which prints it in Annex A, continued.
 */
function readingBlocks(p: ReportPreview, no?: () => string, withIscr = true): Block[] {
  const r = p.readings, a = r?.all, ic = withIscr ? r?.iscr : undefined;
  if (!r || (!r.breaks && !a && !ic)) return [];
  return [
    { kind: 'heading', text: `${no ? `${no()} ` : ''}How far from the benchmark` },
    ...(r.breaks ? [breakFigures(r.breaks)] : []),
    ...(a ? [{ kind: 'text', text: `${a.label}: ${a.average} on average, ${a.lowest} in the lowest year, ${a.lowestYear}. ${LENDER.all.how.split(';')[0]}; the DSCR above counts the term loans alone.${r.allBelow ? ` In ${a.lowestYear} it is below ${r.allBelow}, the level the DSCR above is held to; the verdict rests on the DSCR above, and a lender who counts every borrowing will look at that year.` : ''}` } as Block] : []),
    // ISCR2 (D-POL-75): the interest service cover beside the DSCR, year by year, as the DSCR's paper prints it.
    ...(ic ? iscrBlocks(ic) : []),
  ];
}

/**
 * Every stated assumption printed whole with its reason (DSCR8d; the "Stated assumptions printed whole" row, as the DSCR's
 * and the CMA's papers): what the page assumes until the borrower changes it. A reason that only tells the site's user
 * what to type is left out, as the report factory's chapter does.
 */
function assumedBlocks(s: ReportState, p: ReportPreview): Block[] {
  const items = assumptionsOf(s, p.taxYears).map((a) => {
    const why = paperWhy(a).split(/;\s*type /i)[0];
    return `${a.what}: ${paperLine(a.shown)}.${!why || /^type /i.test(why) ? '' : ` ${why}.`}`;
  });
  return items.length ? [{ kind: 'heading', text: `Assumed until changed, as set on ${ASSUMED_SET}` }, { kind: 'list', items }] : [];
}

/** The method as equations (UX-43.2, Rahul: "replace them with equations"): a name and its working, no sentences. */
const equations = (worth: boolean): Block[] => [{ kind: 'pairs', pairs: [...EQUATIONS, ...(worth ? WORTH.equations as [string, string][] : [])] },
  { kind: 'text', small: true, text: `Every figure is worked out twice, by two separate methods, and shown only when the two agree.${worth ? ` ${WORTH.basis}.` : ''}` }];

/** The parts by name (a sheet in the Excel copy; a place on the page's live paper, Paper.tsx), and each section's title. */
export const PARTS = { cover: 'Cover', glance: '1 At a glance', business: '2 Business', cost: '3 Cost and finance', basis: '4 Basis', statements: '5 Statements', ratios: '6 DSCR and ratios', repayment: '7 Repayment' } as const;
const TITLES = ['The project at a glance', 'Promoters and the business', 'Cost of the project and means of finance', 'The basis of the projections', 'Projected financial statements',
  'DSCR, break-even, ratios and working capital', 'Repayment of the term loan'];
const whoOf = (s: ReportState) => BORROWERS.find((b) => b.id === s.borrower);
const numbered = (k: number, t: string) => ({ kind: 'title', text: `${k}. ${t}`, small: true }) as Block;
/** The cover, from the report's own facts: `lines` under the name, the lender's after them; `mark` while anything is open. */
function coverOf(s: ReportState, lines: string[], mark: { title: string; text: string } | undefined, today: string): Block {
  const f = factsOf(s), name = ok(f.name), by = ok(f.preparedBy), lender = ok(f.lender), activity = ok(f.activity);
  return {
    kind: 'cover', kicker: 'Project report', title: name || 'Project report', ...(activity ? { sub: activity } : {}),
    lines: [...lines, lender ? `Submitted to ${lender}` : ''].filter(Boolean),
    facts: [['Address', ok(f.address) || 'Still needed'], ['Constitution', whoOf(s)?.label ?? ''], ...(by ? [['Prepared by', by] as [string, string]] : []), ['Prepared on', dmy(today)]],
    ...(mark ? { mark } : {}),
  };
}
/** Section 2's lines: who the business is, as typed. */
const businessPairs = (s: ReportState): [string, string][] => {
  const f = factsOf(s), lender = ok(f.lender);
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
  const sells = s.salesBy === 'typed' ? [] : s.products.filter((pr) => pr.name.trim()).map((pr) => [`Sells: ${pr.name.trim()}`, [pr.units.trim() && `${pr.units.trim()} ${soldBy(pr.unit).many} a month at full capacity`, pr.price.trim() && `₹${tidyAmount(pr.price)} ${soldBy(pr.unit).per}`].filter(Boolean).join(', at ') || 'Still needed'] as [string, string]);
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
function testsOf(p: ReportPreview): Block | undefined {
  const items: Test[] = (p.checks ?? []).filter((c) => c.verdict !== 'wait' && c.value).map((c) => {
    const rest = c.worst.slice((c.value as string).length).trim().replace(/^in /, '');
    return { label: c.label, ...(rest ? { sub: rest } : {}), value: c.value as string, n: Number(c.value), target: bound(c.level), ok: c.verdict === 'meets', word: c.verdict === 'meets' ? 'Meets' : c.near ? 'Near' : 'Falls short' };
  });
  return items.length ? { kind: 'tests', rows: true, title: 'Key ratios', figureName: 'Figure', targetName: 'Benchmark', items, ...(p.loses || p.misses || partNote(p.checks ?? []) ? { said: [p.loses, p.misses, partNote(p.checks ?? [])].filter(Boolean).join(' ') } : {}) } : undefined;
}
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
/** The returns and margins a lender reads beside the DSCR, a row a ratio, a column a year, as the engine words them. */
const RETURNS = ['roce', 'roe', 'ebitdaMarginPct', 'netMarginPct', 'bepPct'];
function returnsOf(p: ReportPreview): Block[] {
  const rows = RETURNS.flatMap((id) => p.ratios?.filter((r) => r.id === id) ?? []);
  if (!rows.length) return [];
  const years = rows[0].years.map((y) => y.fy);
  return [{ kind: 'heading', text: 'Returns and margins, year by year' }, { kind: 'table', table: { size: 'small', unit: 'Per cent', columns: [{ label: 'Ratio' }, ...years.map((label) => ({ label }))],
    rows: rows.map((r) => ({ cells: [{ text: r.label }, ...years.map((fy): Cell => { const y = r.years.find((c) => c.fy === fy); return { text: y?.value === undefined ? y?.none ?? '—' : ratioFigure(r, y.value) }; })] })) } }];
}
/** The glance as a block: drawn in the PDF and on the page; the Word and Excel copies keep the DSCR chart and a small table. */
function glanceBlocks(s: ReportState, p: ReportPreview, download = false): Block[] {
  const g = glanceOf(s, p), chart = coverChart(s, p), t = p.view?.tables.find((x) => x.id === 'pl');
  if (!g) return [];
  const pick = (labels: string[]) => labels.flatMap((l) => t?.rows.filter((r) => r.label === l) ?? []);
  const plain: Block[] = [...(chart ? [{ kind: 'chart', chart } as Block] : []),
    ...(t ? tableOf({ id: 'pl', title: 'Profit and loss in brief', first: t.first, columns: t.columns, rows: pick(['Sales', 'Profit before interest, depreciation and tax', 'Profit after tax']) }).map((b) => (download ? { ...b, again: true as const } : b)) : [])];
  return [{ kind: 'glance', glance: g, plain }];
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

/** D-POL-50, said once on a paper: the limit asked and the gap it funds in a full first year on one scale (drawn in the PDF; the
 *  Word and Excel copies keep the sentence, which holds every figure), then the engine's sentence. */
/** SIM22e: under the working-capital table, beside a limit typed, the limit this site would work out and which of the two
 *  it takes (`besideLine`, the page's words under the limit box). */
const besideBlocks = (s: ReportState): Block[] => { const t = besideLine(s); return t ? [{ kind: 'text', text: t }] : []; };

function aboveGapBlocks(p: ReportPreview): Block[] {
  const a = p.aboveGap;
  if (!a) return [];
  return [
    ...(a.times !== undefined ? [{ kind: 'limits', drawn: true, limits: { title: 'The working-capital limit against the gap it funds', unit: 'Rupees', setsName: `${a.times.toFixed(2)} times the gap`,
      rows: [{ label: 'Limit asked', value: a.limit, text: inr(a.limit), sets: true }, { label: `Gap, a full year at ${a.fy}’s rate`, value: a.gap, text: inr(a.gap) }] } } as Block] : []),
    { kind: 'text', text: a.text },
  ];
}

/**
 * One At a glance (REV46, UX-46.1): the same as the desk's panel and the phone's drop-down, on the paper's first two pages
 * after the cover. Page 1 the case, organised: the five key figures, the cost of the project over the means of finance,
 * then the answers by their heads, two to a line. Page 2 the findings: each ratio against its benchmark, the key figures of
 * the return, the DSCR and the profit and loss a bar a year, the returns, and what is assumed in brief. Read off the page's
 * tables and answers; nothing worked out here.
 */
function sideBySide(v: NonNullable<ReportPreview['view']>): Block[] {
  // One table of two columns, the cost over the means of finance, each with its total: four columns side by side split
  // in the PDF's narrow width and set one table's figures against the other's names (REV46 walk).
  const cost = v.tables.find((t) => t.id === 'cost'), fin = v.tables.find((t) => t.id === 'finance');
  if (!cost || !fin) return [];
  const cell = (r: ViewTable['rows'][number], label = r.label): Cell[] => [{ text: label }, r.n?.[0] !== undefined && Number.isFinite(r.n[0]) ? { text: r.values[0], figure: { value: r.n[0], kind: 'amount', decimals: 0 } } : { text: r.values[0] ?? '' }];
  // A line under the total (what the promoters’ contribution holds) stays under it, muted, as the sheet sets it (UX-47.5).
  const part = (t: ViewTable, head: string, totalLabel: string): Row[] => {
    const end = t.rows.findIndex((r) => r.kind === 'total'), line = (r: ViewTable['rows'][number], k: number) => r.kind !== 'total' && r.kind !== 'head' && (end < 0 || k < end);
    return [
      { kind: 'head', cells: [{ text: head }, { text: '' }] },
      ...t.rows.filter(line).map((r) => ({ cells: cell(r) })),
      ...t.rows.filter((r) => r.kind === 'total').map((r) => ({ kind: 'total' as const, cells: cell(r, totalLabel) })),
      ...(end < 0 ? [] : t.rows.slice(end + 1).filter((r) => r.kind !== 'head' && r.kind !== 'total').map((r) => ({ note: true, cells: cell(r) }))),
    ];
  };
  return [{ kind: 'table', table: { unit: 'Amounts in rupees', columns: [{ label: 'The project' }, { label: 'Amount' }],
    rows: [...part(cost, 'Cost of the project', 'Total cost of the project'), ...part(fin, 'Means of finance', 'Total means of finance')] } }];
}
/** The paper's glance as an issued report sets it: the cost of the project beside the means of finance, each a table of its own with its total. */
function issuedCost(v: NonNullable<ReportPreview['view']>): Block[] {
  const cost = v.tables.find((t) => t.id === 'cost'), fin = v.tables.find((t) => t.id === 'finance');
  if (!cost || !fin) return [];
  const one = (t: ViewTable, title: string, head: string, totalLabel: string): Block[] => {
    const end = t.rows.findIndex((r) => r.kind === 'total');
    const cell = (r: ViewTable['rows'][number], label = r.label): Cell[] => [{ text: label }, r.n?.[0] !== undefined && Number.isFinite(r.n[0]) ? { text: r.values[0], figure: { value: r.n[0], kind: 'amount', decimals: 0 } } : { text: r.values[0] ?? '' }];
    const rows: Row[] = [
      ...t.rows.filter((r, k) => r.kind !== 'total' && r.kind !== 'head' && (end < 0 || k < end)).map((r) => ({ cells: cell(r) })),
      ...t.rows.filter((r) => r.kind === 'total').map((r) => ({ kind: 'total' as const, cells: cell(r, totalLabel) })),
    ];
    return [{ kind: 'heading', text: title }, { kind: 'table', table: { columns: [{ label: head, wrap: 1 }, { label: 'Amount (₹)' }], rows } }];
  };
  // Side by side, the two totals on one line (D-DOC-41, Rahul 22-12-2026): in exact rupees.
  return [{ kind: 'side', paper: true, split: 2, level: true, plain: [...one(cost, 'Cost of project', 'Particulars', 'Total project cost'), ...one(fin, 'Means of finance', 'Source', 'Total means of finance')] }];
}
/** The answers the proposal states in full (scheme, the loan's terms, the limit, collateral): its lines stand in for them;
 *  and the business’s name, trade and address, which the cover and Chapter 2 already say; and the sales typed, the head’s. */
const PROPOSED = /^fld-(scheme-|category-|area-|activity-|tl-|subsidy$|unsecured$|years$|collateral$|wcBy-|wcLimit$|sales$|rep-(?:name|activity|address)$)/;
/** The ISCR as one figure (ISCR2): the lowest year's, as the DSCR's tiles lead, the average beside it. */
const iscrFigure = (ic: NonNullable<NonNullable<ReportPreview['readings']>['iscr']>) => ({ label: ic.label, value: ic.lowest, note: `lowest, in ${ic.lowestYear}; ${ic.average} on average; no pass or fail` });
export function glanceParts(s: ReportState, p: ReportPreview, download = false): { glance: Block[]; findings: Block[]; facilities: Block[]; repay: Block[] } {
  const v = p.view;
  if (!v || p.blocked) return { glance: [], findings: [], facilities: [], repay: [] };
  const kpis = glanceKpis(s, p).filter((k) => k.value);
  // The download prints Chapter 5's table, A.1 and Chapter 7's ratios whole: At a glance's cut of them is the Excel copy's alone (PDF-REDESIGN §3).
  const again = (bs: Block[]): Block[] => (download ? bs.map((b) => ({ ...b, again: true as const })) : bs);
  const tables = again(sideBySide(v));
  // §2, §4.3: the case's particulars under one heading, two to a line; a fact with nothing in it is left out, the lender's and
  // the report's own lines are the cover's on the download, and a security of neither kind is said as an issued report says it.
  const said = (k: string, v: string) => (/security/i.test(k) && /^neither$/i.test(v.trim()) ? 'No collateral specified' : v);
  const rows = glanceFacts(s, tables.length > 0, PROPOSED).filter(({ head }) => !(download && head === 'Lender and report')).flatMap(({ rows: r }) => r)
    .filter(([, v]) => !/^[—–-]?$/.test(v.trim())).map(([k, v]) => [k, said(k, v)] as [string, string]);
  const lines = (r: [string, string][]) => r.reduce<[string, string][][]>((out, x, i) => (i % 2 ? (out[out.length - 1].push(x), out) : [...out, [x]]), []);
  // The security is one of the facility's terms: on the download's paper it stands with them in the cost chapter (D-DOC-41),
  // so the particulars there leave it out; the Excel copy and the page keep it here.
  const security = rows.filter(([k]) => /security/i.test(k)), plainRows = download ? rows.filter(([k]) => !/security/i.test(k)) : rows;
  // D-DOC-27, D-DOC-41: the cover and the two tables under the strip say the cost, the loan and the promoters' share, so
  // the download's paper keeps one line of figures (the sales and the returns) and states the limit among the particulars.
  const limit = kpis.find((k) => k.id === 'wc'), limitFact: [string, string][] = download && limit?.value ? [[limit.label, limit.sub ? `${limit.value} at ${limit.sub}` : limit.value]] : [];
  const paperRows = [...limitFact, ...plainRows];
  const facts: Block[] = rows.length ? [{ kind: 'heading', text: 'Project particulars' },
    ...(download ? [{ kind: 'facts', lines: lines(paperRows), paper: true } as Block, { kind: 'facts', lines: lines(rows), again: true } as Block] : [{ kind: 'facts', lines: lines(rows) } as Block])] : [];
  // The proposal as asked, the loan's terms in full; a limit far above its gap said just under it (D-POL-50).
  const asked = proposal(s).map(([k, v]) => [k, said(k, v)] as [string, string]);
  // What the findings add beside the DSCR: on the download's paper they stand in the DSCR's chapter, one home each (D-DOC-27).
  const beside: Block[] = !download ? [] : [
    ...(p.readings?.iscr ? [{ kind: 'figures', items: [iscrFigure(p.readings.iscr)] } as Block] : []),
    ...readingBlocks(p, undefined, false),
  ];
  // A key figure the head already shows, under its own name or another ("Cost of the project"), is not shown again.
  // A DSCR the benchmark tiles already show with its benchmark is not shown again among the key figures.
  const tests = testsOf(p), tiled = tests?.kind === 'tests' ? tests.items.filter((i) => /DSCR/.test(i.label)).map((i) => i.value) : [];
  // The returns and worth stand under the five figures, as on the sheet (UX-47.5); the findings do not say them again.
  const worth = glanceReturns(p);
  const returns = v.key.filter(({ label, value }) => !(worth && /return \(IRR\)/.test(label)) && !kpis.some((k) => k.label === label || k.value === value || k.value === `₹${value}`) && !(/DSCR/.test(label) && tiled.includes(value)));
  const assumed = assumptionsOf(s, p.taxYears).map((a) => `${a.what}: ${a.shown}`);
  // The guarantee's fee is one of the facility's terms: on the download's paper it stands with them (D-DOC-41).
  const keyFigure = ({ label, value, note }: (typeof returns)[number]) => (label === 'Average DSCR' ? { label, value } : { label, value, ...(note ? { note } : {}) });
  const fee = download ? returns.filter((x) => /^Guarantee fee/.test(x.label)) : [], shownReturns = returns.filter((x) => !fee.includes(x));
  const figure = ({ label, value, sub }: { label: string; value?: string; sub?: string }) => ({ label, value: value!, ...(sub ? { note: sub } : {}) });
  const onStrip = [...kpis.filter((k) => !['cost', 'loan', 'own', 'wc'].includes(k.id)).map(figure), ...(worth ?? []).map(figure)];
  return {
    glance: [
      ...(download && onStrip.length ? [{ kind: 'figures', items: onStrip, paper: true } as Block] : []),
      // The download sets the key figures and the returns as one band, four to a line, so the glance keeps to its one page (§2).
      ...(download ? again : (bs: Block[]) => bs)(download && kpis.length && worth ? [{ kind: 'figures', items: [...kpis.map(figure), ...worth.map(figure)] } as Block] : [
        ...(kpis.length ? [{ kind: 'figures', items: kpis.map(figure) } as Block] : []),
        ...(worth ? [{ kind: 'figures', items: worth.map(figure) } as Block] : []),
      ]),
      ...tables,
      ...(download ? issuedCost(v) : []),
      // The proposal as asked, the loan's facts in full; a limit far above its gap said just under it (D-POL-50). The page's
      // paper says that beside the working capital in section 6. The download's paper prints the proposal in its cost
      // chapter (`facilities`), so here it is the Excel copy's alone.
      ...again([{ kind: 'heading', text: 'Proposal' }, { kind: 'pairs', pairs: asked }, ...(download ? aboveGapBlocks(p) : [])]),
      ...facts,
    ],
    facilities: !download ? [] : [{ kind: 'heading', text: 'Proposed credit facilities' },
      { kind: 'pairs', pairs: [...asked, ...security, ...fee.map(keyFigure).map((f): [string, string] => [f.label, [f.value, f.note].filter(Boolean).join('; ')])] }, ...aboveGapBlocks(p)],
    repay: beside,
    findings: [
      ...(p.flags.length ? [{ kind: 'box', title: s.scheme === 'pmfme' ? 'PMFME: to look at' : s.scheme === 'pmegp' ? 'PMEGP: to look at' : 'To look at', items: p.flags } as Block] : []),
      ...(tests ? [tests] : []),
      ...(shownReturns.length ? [{ kind: 'figures', items: shownReturns.map(keyFigure) } as Block] : []),
      ...(fee.length ? [{ kind: 'figures', items: fee.map(keyFigure), again: true } as Block] : []),
      // ISCR2 (D-POL-75): the interest service cover beside the DSCR, its lowest year leading; a figure without a pass or fail.
      // The DSCR a bar a year is the DSCR chapter's on the download's paper (D-DOC-27): the Excel copy keeps it here.
      ...again([...(p.readings?.iscr ? [{ kind: 'figures', items: [iscrFigure(p.readings.iscr)] } as Block] : []), ...glanceBlocks(s, p, download)]),
      ...(leftOutAt(s, 'table.ratios') ? [] : again(returnsOf(p))),
      // The page's paper prints the readings beside the DSCR in section 6; the download's paper in its DSCR chapter (`repay`).
      ...again(download ? readingBlocks(p, undefined, false) : []),
      ...(p.beforeSale ? [{ kind: 'text', text: p.beforeSale } as Block] : []),
      // The download prints them whole in Chapter 11; only the page's paper lists them here.
      ...(assumed.length && !download ? [{ kind: 'heading', text: 'What is assumed' } as Block, { kind: 'list', items: assumed, small: true } as Block] : []),
    ],
  };
}

/** The page's own paper, beside the questions (Paper.tsx), laid out by the page's tables (DOC1); the download is `reportDoc`. */
function pageDocWhole(s: ReportState, p: ReportPreview, today: string): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const f = factsOf(s), needs = allNeeds(s, p), name = ok(f.name);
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
      // REV46: the one At a glance, the case then the findings, as the download and the sheet show it.
      sec(1, PARTS.glance, [
        ...(needs.length ? [{ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs } as Block] : []),
        ...glanceParts(s, p).glance, ...glanceParts(s, p).findings,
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
        ...(s.scheme === 'pmegp' ? [{ kind: 'heading', text: 'PMEGP: the rules used' } as Block, { kind: 'list', items: [...PMEGP.rules, PMEGP.ours,
          `Source: ${PMEGP.source}. The guideline of 2023.`] } as Block,
          { kind: 'heading', text: 'PMEGP: its conditions' } as Block, { kind: 'list', items: [...pmegpConditions(s, 'guideline'), `${s.pmegpConfirmed ? 'Confirmed by the borrower' : 'Not yet confirmed by the borrower'}. Source: ${PMEGP.conditionsSource}`] } as Block] : []),
        ...(s.scheme === 'pmfme' ? [{ kind: 'heading', text: 'PMFME: the rules used' } as Block, { kind: 'list', items: [...PMFME.rules, PMFME.ours, PMFME.odop.newUnits,
          `Source: ${PMFME.source}.`] } as Block,
          { kind: 'heading', text: 'PMFME: its conditions' } as Block, { kind: 'list', items: [...pmfmeConditions('guideline'), `${s.pmfmeConfirmed ? 'Confirmed by the borrower' : 'Not yet confirmed by the borrower'}. Source: ${PMFME.conditionsSource}`] } as Block] : []),
        ...(s.scheme === 'mudra' ? [{ kind: 'heading', text: 'Mudra: the rules used' } as Block, { kind: 'list', items: [...MUDRA.rules, `Apply on ${MUDRA.apply.label}: ${MUDRA.apply.url}.`, `Source: ${MUDRA.source}`] } as Block] : []),
        ...(gid ? [{ kind: 'heading', text: `The guarantee fee: ${gid.toUpperCase()}` } as Block, { kind: 'list', items: [...(p.hybrid ? [p.hybrid] : []), `Source: ${GUARANTEES[gid].source}`] } as Block] : []),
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
  const f = factsOf(s);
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
  return { input: inputOf(s), story: storyOf(s, today, p), statements, trade: { rules: rulesOf(s) }, ...(wordsSections(s.words).length ? { keep: ['what'] } : {}) };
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
  'respond.down': 'Mitigation in a downturn', 'respond.severe': 'Mitigation in a severe downturn',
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
  const blocks = first.blocks.flatMap((b, i): Block[] => (i === 0 && b.kind === 'cover' ? [b, { kind: 'box', title, items: left }] : [b]));
  // What is still needed said once, in its box; the chapters, a line each until then, run on under each other (PDF-REDESIGN).
  // Issued under the names a bank expects (headings.ts); the page's draft keeps its own.
  return issuedDoc({ ...d, mark: 'Provisional', parts: [{ ...first, blocks }, ...rest.map((x) => ({ ...x, flow: true }))] });
}

/**
 * The report to download: the factory's tree (engine/report-compose.ts) printed by paper.ts, with the page's working the
 * tree does not print yet kept whole after Annex A: the repayment month by month, collateral and net worth, how the
 * figures are worked out and the rules' sources. Provisional, with what is missing, while the page or the tree lacks a fact.
 */
function reportDocWhole(s: ReportState, p: ReportPreview, today: string, preview = false): Doc | undefined {
  const v = p.view, old = pageDoc(s, p, today);
  if (!v || !old) return provisionalDraft(s, p, today);
  const input: ComposeInput = { ...treeInput(s, p, today), ...(s.level ? { level: s.level } : {}) }, first = composeReport(input);
  if ('needs' in first || 'blocked' in first) return issuedDoc(old);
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
  if ('needs' in c || 'blocked' in c) return issuedDoc(old);
  const get = (id: string) => v.tables.find((t) => t.id === id);
  const exact = Object.fromEntries(Object.entries(EXACT).flatMap(([no, id]) => (get(id) ? [[no, { rows: get(id)!.rows }]] : [])));
  const tail = (id: string, no: string) => (get(id) ? tableOf(get(id) as ViewTable, no) : []);
  // The tree's A.7 is the project's worth, discounted: the page's own copy of it would print the same twice.
  const hasWorth = c.chapters.some((ch) => ch.blocks.some((b) => (b.kind === 'table' || b.kind === 'picture') && b.no === 'A.7'));
  const annex = old.parts.find((x) => x.name === 'Annex');
  const more: Part[] = [{
    name: 'Annex A, more', section: 'Annex A, continued. The interest cover, the loan month by month, and the rules used', blocks: [
      { kind: 'title', text: 'Annex A, continued. The interest cover, the loan month by month, and the rules used', small: true },
      ...tail('collateral', 'A.9'), ...(hasWorth ? [] : tail('worth', 'A.10')),
      // ISCR2 (D-POL-75): the interest service cover year by year; At a glance gives its lowest and average, so not again here.
      ...(p.readings?.iscr ? iscrBlocks(p.readings.iscr, false) : []),
      // The tree prints the loan year by year (its A.8); here it is month by month, as the title says (PAPER2a review).
      ...(p.schedule ? monthsOf(p.schedule, 'A.11') : []),
      ...(annex?.blocks.slice(1) ?? []),
    ] }];
  const f = factsOf(s), name = ok(f.name), by = ok(f.preparedBy);
  const paper = paperFromTree(c, {
    title: `Project report${name ? `, ${name}` : ''}`, header: name ? `${name} · Project report` : 'Project report', creator: SITE_NAME, ...(by || name ? { author: by || name } : {}),
    needs, exact, more, words: wordsSections(s.words), record: recordLine({ answers, edition: ed }),
    unread: waiting,
    // REV46: one At a glance, the sheet's, on pages 1 and 2; no brief repeating it.
    ...(() => { const g = glanceParts(s, p, true); return { glance: g.glance, findings: g.findings, facilities: g.facilities, repay: g.repay }; })(),
    equations: EQUATIONS, ...(hasWorth ? { returnBasis: WORTH.equations as [string, string][] } : {}),
  });
  // The cover keeps the page's lines a reader looks for first: the years projected, and the lender's name when typed.
  const cover = paper.parts[0].blocks[0], lender = ok(f.lender);
  // What the business does, under its name (REV43b): the borrower's own words.
  if (cover.kind === 'cover' && ok(f.activity) && !cover.sub) cover.sub = ok(f.activity);
  // Rahul, 22-12-2026 (§1): a calm cover set in type: the kind of report, the name, three key figures under thin rules, and
  // the particulars a desk files it by along the foot. The figures are At a glance's own (glance.ts), read off the engine.
  if (cover.kind === 'cover') {
    // The kind of enterprise from what the borrower said it does, or from the scheme's activity; none said, none printed (rule 14).
    const act = activityOf(s), kind = s.kind === 'trading' ? 'Trading enterprise' : s.kind === 'profession' ? 'Professional practice'
      : act === 'manufacturing' ? 'Manufacturing enterprise' : act === 'service' ? 'Service enterprise' : undefined;
    cover.kicker = kind ? `Detailed project report · ${kind}` : 'Detailed project report';
    const k = glanceKpis(s, p), fig = (id: string, label: string) => { const x = k.find((y) => y.id === id); return x?.value ? [{ label, value: x.value, ...(x.sub ? { note: x.sub } : {}) }] : []; };
    cover.figures = [...fig('cost', 'Project outlay'), ...fig('loan', 'Term loan'), ...fig('own', 'Promoter contribution')];
    const facts = cover.facts, of = (re: RegExp) => facts.find(([key]) => re.test(key))?.[1];
    cover.meta = ([['Projection period', `${v.years[0]} to ${v.years[v.years.length - 1]}`], ['Report reference', of(/^report$/i) ?? ''], ['Date', of(/^date$/i) ?? ''],
      ['Submitted to', lender ?? ''], ['Prepared by', by ?? '']] as [string, string][]).filter(([, x]) => x);
    cover.lines = cover.lines.filter((x) => !x.startsWith('Projections for '));
    cover.facts = facts.filter(([key]) => !/^(report|date|prepared by|submitted to|lender)$/i.test(key));
  }
  if (keep) stampPaper(s.doc.name, answers, ed, today, true, paper);
  return paper;
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const reportDoc = briefed(reportDocWhole);

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const pageDoc = briefed(pageDocWhole);
