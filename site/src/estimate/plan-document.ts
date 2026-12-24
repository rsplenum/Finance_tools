/**
 * The planning estimate as a document to download (A15), written three times (site/src/doc/): page 1 the facts, the
 * abstract of cost by section, the total in figures and words and the cost a sq ft, signed; Annex 1 every item once under its
 * section, its quantity over the rooms added up, with its rate and amount (MODE4b, UX-26.4, REP4: where it goes, the
 * specification and the brands are the bill of quantities'; each unit said once, in its quantity column's head); for a new house, Annex 2 its stages for a construction loan (E5); then what the estimate assumes,
 * one line each. Annexes are numbered in order with no gap (D-DOC-09). Built from the page's state and preview only: every figure
 * is the engine's, and none is computed here. The flags, the five-level strip, the change from the package and the sources stay on the page.
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import type { Block, Cell, Chart, Doc, Figure, Table } from '../doc/doc';
import { forDocument, PROOFS_NOTE } from '../doc/doc';
import { measure } from '../doc/layout';
import { ALL_ANSWERED } from '../verdict';
import { onPaper, textNeed } from '../ids';
import { BRAND_NOTICE, BRAND_NOTICE_SHORT, SITE_NAME } from '../site';
import { inr } from '../../../engine/util';
import { statusText, type PlanFacts, type PlanState } from './plan-state';
import type { PlanPreview } from './plan-model';
import type { PlanSheet } from '../doc/plan-sheet';

/** What the document needs that the page does not ask: the owner's name and the property, in letters the PDF prints. */
export function planDocNeeds(f: PlanFacts): string[] {
  const needs: string[] = [];
  const ask = (t: string, what: string, wanted = true) => {
    // In letters the PDF prints, with no PAN, GSTIN, Udyam or Aadhaar number in it (ids.ts, D-BIZ-39 point 7).
    const n = textNeed(t, what, wanted); if (n) needs.push(n);
  };
  ask(f.owner, "The owner's name");
  ask(f.property, 'The property’s address');
  ask(f.lender, 'The lender', false);
  ask(f.preparedBy, 'Prepared by', false);
  return needs;
}

export const planAllNeeds = (s: PlanState, p: PlanPreview) => [...p.needs, ...planDocNeeds(s.doc)];
export const planDocStatus = (s: PlanState, p: PlanPreview) => {
  const own = planDocNeeds(s.doc);
  return own.length && statusText(p) === ALL_ANSWERED ? forDocument(own.length) : statusText(p, own);
};

export function planFileName(s: PlanState, p: PlanPreview, ext: string): string {
  const name = s.doc.owner.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `Planning estimate${name ? ` - ${name}` : ''}${planAllNeeds(s, p).length ? ' (provisional)' : ''}.${ext}`;
}

const dmy = (iso: string) => iso.split('-').reverse().join('-');
/** Assumptions said elsewhere: the city and the rates' date in the facts, the sections in the abstract, the bathrooms in the rooms. */
const ON_PAGE_1 = ['City', 'Rates', 'Sections', 'Bathrooms'];
const ok = onPaper;
/** Whether the estimate's lines name a brand: an item's own name, or the brand chosen for it; only then the brand notice (D-BIZ-05). */
const branded = (v: NonNullable<PlanPreview['view']>) => v.sections.some((x) => x.no > 0 && (x.brands || x.lines.some((l) => l.brand)));
/**
 * Each unit said once (REP4, docs/DESIGN.md "Say it once"): a quantity column headed by each unit on more than three
 * rows, most used first, however many there are (INK1b: a fourth, "set", once fell to the rest and was said on four
 * rows); the rest in one column with their unit beside the figure. At most `most` such columns: past the page's width
 * the table split in two and printed every item twice (a commercial building's sq ft, nos and cum), so the caller keeps
 * only as many as fit and the rarer units join the rest.
 */
type Qty = { qty: string; unit: string; n: { qty: number } };
function unitColumns(lines: Qty[], most = Infinity) {
  const count = new Map<string, number>();
  for (const l of lines) count.set(l.unit, (count.get(l.unit) ?? 0) + 1);
  const heads = [...count].filter(([, n]) => n > 3).sort((a, b) => b[1] - a[1]).map(([u]) => u).slice(0, most);
  const other = lines.some((l) => !heads.includes(l.unit));
  return {
    columns: [...heads.map((u) => ({ label: 'Quantity', sub: u })), ...(other ? [{ label: 'Quantity', sub: heads.length ? 'other' : 'with unit' }] : [])],
    cells: (l: Qty): Cell[] => [...heads.map((u) => (l.unit === u ? cell(l.qty, l.n.qty, 'quantity') : { text: '' })), ...(other ? [{ text: heads.includes(l.unit) ? '' : `${l.qty} ${l.unit}` }] : [])],
    blank: heads.length + (other ? 1 : 0),
  };
}
/** Whether the bill's lines name brands: it prints each item's brands as examples ("Such as …"), or the one chosen. */
const billBranded = (v: NonNullable<PlanPreview['view']>) => v.sections.some((x) => x.no > 0 && x.lines.some((l) => l.brands));
/** The brand notice (D-BIZ-03) where a line names a brand: in the body's type, never smaller or lighter than the brands. */
const brandNotice = (named: boolean, text = BRAND_NOTICE): Block[] => (named ? [{ kind: 'text', text }] : []);
const LETTERS = 'ABCDEFGHIJ';
const cell = (text: string, value: number, kind: Figure['kind'] = 'amount'): Cell =>
  ({ text, figure: { value, kind, decimals: (text.split('.')[1] ?? '').length } });
/** A paper's rate column, all to the paisa where one rate has paise, else all in whole rupees (never 5,310 under 11,900.55). */
const rateCell = (rates: number[]) => { const d = rates.some((r) => !Number.isInteger(r)) ? 2 : 0; return (n: number): Cell => cell(inr(n, d), n); };

/** The document, or undefined while the page shows no estimate. `today` as 2026-10-03. */
/** `plan`: a home's rooms as drawn (plan-paper.ts), for the plan's annex on a page of its own (PLAN1); none for a shed, a
 * commercial building or a plan not yet laid out, and no annex then. */
function planDocWhole(s: PlanState, p: PlanPreview, today: string, plan?: PlanSheet): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const f = s.doc, needs = planAllNeeds(s, p), owner = ok(f.owner), by = ok(f.preparedBy);
  const sections = v.sections.filter((x) => x.no > 0);

  const facts: [string, string][][] = [
    [['Owner', owner || 'Still needed']],
    [['Property', ok(f.property) || 'Still needed']],
    [['Work', [v.kind, ['Flat', 'House'].includes(v.home) ? v.home.toLowerCase() : v.home, v.bhk].filter(Boolean).join(', ')], [v.areaName, v.area]],
    [['City', v.city], ['Level', v.level]],
    [['Rates as of', v.ratesDate], ...(ok(f.lender) ? [['Lender', ok(f.lender)] as [string, string]] : [])],
  ];
  if (by) facts.push([['Prepared by', by]]);

  const abstract: Table = {
    columns: [{ label: 'Abstract of cost' }, { label: 'Rupees' }],
    rows: [
      ...sections.map((x) => ({ cells: [{ text: `${x.no}. ${x.name}` }, cell(x.amount, x.n)] })),
      { kind: 'ratio' as const, cells: [{ text: 'Total estimated cost' }, cell(v.total, v.n.total)] },
    ],
  };
  const blocks: Block[] = [
    { kind: 'title', text: v.title, sub: `Planning estimate, ${dmy(today)}.` }, // the site's name once, in the footer (UXR1's P7)
    { kind: 'facts', lines: facts },
  ];
  if (needs.length) blocks.push({ kind: 'box', title: `Provisional: ${needs.length} still needed`, items: needs });
  blocks.push({ kind: 'table', table: abstract });
  blocks.push({ kind: 'text', text: `In words: ${v.words}` });
  blocks.push({ kind: 'text', text: `Cost per sq ft: ₹${v.perSqft} of ${v.perName.toLowerCase()}` });
  if (v.split) blocks.push({ kind: 'table', table: { columns: [{ label: 'Break-up of the total' }, { label: 'Rupees' }], rows: v.split.map((x) => ({ cells: [{ text: x.label }, cell(x.amount, x.n)] })) } });
  // A new house: its stages for a construction loan are an annex of their own, so page 1 stays the signed abstract.
  if (v.stages) blocks.push({ kind: 'text', text: `The stages of construction, for disbursement of the ${v.loan === 'extension' ? 'extension' : 'construction'} loan, are in Annex 2.` });
  blocks.push({ kind: 'signature', lines: [`For ${by || 'the engineer or architect who adopts this estimate'}`, '', 'Signature and seal', 'Name and registration number:', 'Date:', 'Place:'] });

  // Annex 1 as one table across the page: each item once (D-UX-36), never split into column groups that repeat it.
  const detailWith = (most: number): Table => {
    const units = unitColumns(v.abstract.flatMap((x) => x.lines), most), rate = rateCell(v.abstract.flatMap((x) => x.lines.map((l) => l.n.rate))), gap = Array.from({ length: units.blank + 1 }, () => ({ text: '' }));
    return {
      columns: [{ label: 'Item' }, ...units.columns, { label: 'Rate' }, { label: 'Amount' }],
      rows: [
        ...v.abstract.flatMap((x) => [
          { kind: 'head' as const, cells: [{ text: `${x.no}. ${x.name}` }] },
          ...x.lines.map((l) => ({ cells: [{ text: `${l.no} ${l.item}` }, ...units.cells(l), rate(l.n.rate), cell(l.amount, l.n.amount)] })),
          { kind: 'total' as const, cells: [{ text: `Total of ${x.name.toLowerCase()}` }, ...gap, cell(x.amount, x.n)] },
        ]),
        { kind: 'ratio' as const, cells: [{ text: 'Total estimated cost' }, ...gap, cell(v.total, v.n.total)] },
      ],
      size: 'small',
    };
  };
  let detail = detailWith(Infinity);
  for (let most = detail.columns.length - 3; most >= 0 && measure(detail).groups.length > 1; most--) detail = detailWith(most);

  // A new house's stages (E5): what each covers, its amount, its share of the total and the share by its end.
  const stages: Table | undefined = v.stages && {
    columns: [{ label: 'Stage' }, { label: 'Rupees' }, { label: 'Share' }, { label: 'Cumulative' }],
    rows: [
      ...v.stages.map((x) => ({ cells: [{ text: x.name }, cell(x.amount, x.n), { text: x.share }, { text: x.upTo }] })),
      { kind: 'total' as const, cells: [{ text: 'Total estimated cost' }, cell(v.total, v.n.total), { text: '100%' }, { text: '' }] },
    ],
  };
  const assumedNo = stages ? 3 : 2;

  return {
    title: `${v.title}${owner ? `, ${owner}` : ''}`,
    header: `Planning estimate${owner ? ` · ${owner}` : ''}`,
    ...(needs.length ? { mark: 'Provisional' } : {}),
    footer: preparedLine(today),
    workbookNote: `Each cell holds the exact figure, shown in whole rupees. ${PROOFS_NOTE}`,
    ...(by || owner ? { author: by || owner } : {}),
    creator: SITE_NAME,
    parts: [
      { name: 'Estimate', blocks },
      { name: 'Detailed estimate', blocks: [
        { kind: 'title', text: 'Annex 1. Detailed estimate', small: true },
        { kind: 'text', text: 'In rupees. Each item is stated once, with its quantity across all rooms; the rate is per unit of the quantity column and includes fixing, wastage and labour at the city’s rates. Locations and specifications are in the bill of quantities.', small: true },
        ...brandNotice(branded(v)),
        { kind: 'table', table: detail },
      ] },
      // The short annexes run on under the one before, a page apart only when they do not fit (UX-26.4: a house's paper
      // ran to seven pages, three of them a third full); each is still its own sheet in the Excel copy.
      ...(stages ? [{ name: 'Stages', flow: true, blocks: [
        { kind: 'title' as const, text: 'Annex 2. Stages of construction', small: true },
        // The same picture as the page (O2): each stage's share and the share paid by its end, climbing to the whole.
        { kind: 'chart' as const, chart: <Chart>{
          title: 'Stage-wise cost', unit: 'Per cent of the total, stage / cumulative',
          names: ['Stage', 'Cumulative'], tightName: '', decimals: 1,
          rows: (v.stages ?? []).map((x) => ({ label: x.name, values: [x.part * 100, x.by * 100] as [number, number], texts: [x.share, x.upTo] as [string, string] })),
        } },
        { kind: 'table' as const, table: stages },
      ] }] : []),
      { name: 'Assumptions', flow: true, blocks: [
        { kind: 'title', text: `Annex ${assumedNo}. What the estimate assumes`, small: true },
        { kind: 'pairs', pairs: v.assumed.filter((a) => !ON_PAGE_1.includes(a.what)).map((a): [string, string] => [a.what, a.what === 'Rooms' ? `${a.brief}. ${a.shown}` : a.shown]) },
      ] },
      // The assumptions annex never prints (D-DOC-36), so the plan takes its number.
      ...(plan ? [planPart(plan, assumedNo)] : []),
    ],
  };
}

export function billFileName(s: PlanState, ext: string): string {
  const name = s.doc.owner.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `Bill of quantities${name ? ` - ${name}` : ''}.${ext}`;
}

/**
 * The bill of quantities for contractors to quote like for like (E4a, D-UX-36): each item once, with its specification,
 * its rooms and its quantity from the engine; the rate, the amount, the make offered and every total left blank. None of
 * our levels, rates or totals, so a contractor is not anchored to them. Undefined while the page shows no estimate.
 */
function billDocWhole(s: PlanState, p: PlanPreview, today: string): Doc | undefined {
  const v = p.view;
  if (!v || p.blocked) return undefined;
  const owner = ok(s.doc.owner), property = ok(s.doc.property);
  const facts: [string, string][][] = [
    ...(owner ? [[['Owner', owner] as [string, string]]] : []),
    ...(property ? [[['Property', property] as [string, string]]] : []),
    [['Work', [v.kind, ['Flat', 'House'].includes(v.home) ? v.home.toLowerCase() : v.home, v.bhk].filter(Boolean).join(', ')], [v.areaName, v.area]],
    [['City', v.city]],
  ];
  const blank = (n: number) => Array.from({ length: n }, () => ({ text: '' }));
  // Each unit said once (REP4): a table for each unit on more than three lines, its unit in the Quantity head, and one
  // for the rest with a Unit column; the sections under their heads in each, numbered as one bill. Where an item goes:
  // a section's rooms in its head when all its lines share them; a blank for the whole home.
  const lines = v.bill.flatMap((x) => x.lines), count = new Map<string, number>(), home = ['Flat', 'House'].includes(v.home) ? v.home.toLowerCase() : 'home';
  for (const l of lines) count.set(l.unit, (count.get(l.unit) ?? 0) + 1);
  const heads = [...count].filter(([, k]) => k > 3).sort((x, y) => y[1] - x[1]).map(([u]) => u);
  const groups = [...heads.map((u) => [u]), [...count.keys()].filter((u) => !heads.includes(u))].filter((g) => g.length);
  const tables: Block[] = groups.flatMap((g, i) => {
    const one = g.length === 1 && heads.includes(g[0]), sections = v.bill.map((x) => ({ ...x, lines: x.lines.filter((l) => g.includes(l.unit)) })).filter((x) => x.lines.length);
    const where = sections.some((x) => x.lines.some((l) => l.where)), n = (where ? 1 : 0) + (one ? 1 : 2) + 3;
    // The rooms named once, on the first of the lines they share; "Whole flat" only in a section that also names rooms.
    const said = (x: (typeof sections)[number]) => x.lines.map((l, j) => (j && l.where === x.lines[j - 1].where ? '' : l.where || (x.lines.some((m) => m.where) ? `Whole ${home}` : '')));
    const table: Table = {
      columns: [{ label: 'No.' }, { label: 'Item and specification', wrap: 3 }, ...(where ? [{ label: 'Where', wrap: 2 }] : []),
        ...(one ? [{ label: 'Quantity', sub: g[0] }] : [{ label: 'Quantity' }, { label: 'Unit' }]), { label: 'Rate' }, { label: 'Amount' }, { label: 'Make offered' }],
      rows: [
        ...sections.flatMap((x) => [
          { kind: 'head' as const, cells: [{ text: `${x.no}. ${x.name}${x.where ? `: ${x.where}` : ''}` }] },
          ...x.lines.map((l, j) => ({ cells: [{ text: l.no }, { text: l.item }, ...(where ? [{ text: said(x)[j] }] : []), cell(l.qty, l.n.qty, 'quantity'), ...(one ? [] : [{ text: l.unit }]), ...blank(3)] })),
        ]),
        { kind: 'total' as const, cells: [{ text: '' }, { text: `Total of table ${LETTERS[i]}` }, ...blank(n)] },
      ],
      size: 'small',
    };
    return [{ kind: 'text' as const, text: `${LETTERS[i]}. ${one ? `Items in ${g[0]}` : heads.length ? 'Items in other units' : 'Items'}`, small: true }, { kind: 'table' as const, table }];
  });
  const close: Table = {
    columns: [{ label: 'Summary of quotation' }, { label: 'Rupees' }],
    rows: [
      ...groups.map((_, i) => ({ cells: [{ text: `Total of table ${LETTERS[i]}` }, { text: '' }] })),
      { kind: 'total' as const, cells: [{ text: 'Total of all tables' }, { text: '' }] },
      { cells: [{ text: 'GST, if not included in the rates' }, { text: '' }] },
      { kind: 'ratio' as const, cells: [{ text: 'Total quoted, including GST' }, { text: '' }] },
    ],
    size: 'small',
  };
  const anyWhere = lines.some((l) => l.where);
  return {
    title: `Bill of quantities${owner ? `, ${owner}` : ''}`,
    header: `Bill of quantities${owner ? ` · ${owner}` : ''}`,
    footer: preparedLine(today),
    workbookNote: 'The quantities are the exact figures of the estimate; Rate, Amount and Make offered are for the contractor to fill in.',
    ...(owner ? { author: owner } : {}),
    creator: SITE_NAME,
    parts: [{ name: 'Bill of quantities', blocks: [
      { kind: 'title', text: 'Bill of quantities', sub: `For quotations: ${v.title.toLowerCase()}, ${dmy(today)}.` },
      { kind: 'facts', lines: facts },
      { kind: 'text', text: `The contractor is requested to quote a rate for supplying and fixing each item, inclusive of wastage, and the amount for its quantity, and to state whether the rates include GST. ${billBranded(v) ? 'Where brands are named, any make of equivalent quality is acceptable; the make offered is to be stated.' : 'The make offered is to be stated.'} An item not quoted for is to be left blank.` },
      ...brandNotice(billBranded(v), BRAND_NOTICE_SHORT),
      { kind: 'text', text: `The quantities are estimated from the floor area and the rooms, not measured on site; the contractor is to verify them at site.${anyWhere ? ` The column “Where” names the rooms once, for the lines under it; a section that names none applies to the whole ${home}, or to the room it is named after.` : ''}`, small: true },
      ...tables,
      { kind: 'table', table: close },
      { kind: 'signature', lines: ['Quoted by', '', 'Name of the contractor or firm:', 'GSTIN, if registered:', 'Signature and date:', 'Rates valid until:'] },
    ] }],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const planDoc = issued(briefed(planDocWhole));

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const billDoc = issued(briefed(billDocWhole));

/**
 * The plan's annex, from a new page (PLAN1): each floor drawn to one scale, the road or the lobby at the foot with the way
 * in, and a scale bar; then any rule the rooms could not keep, in plain words. Each room's sides are in the assumptions.
 */
function planPart(plan: PlanSheet, no: number): Doc['parts'][number] {
  // Floors added on a house are reached by its stair, with no way in from the road to draw.
  const many = plan.floors.length > 1, n = plan.rules.length, way = plan.floors.some((f) => f.marks.some((m) => m.t === 'text' && m.text === 'Entrance'));
  return { name: 'Plan', blocks: [
    { kind: 'title', text: `Annex ${no}. Plan of the rooms`, small: true },
    { kind: 'text', text: `Drawn to a scale of 1:${plan.scale} on A4${many ? ', floor by floor' : ''}${way ? ', the entrance at the foot' : ''}. The scale bar under each plan holds at any print size.${plan.part ? ` ${plan.part} shaded, the rest of the home faint.` : ''}` },
    { kind: 'plan', plan },
    ...(n ? [
      { kind: 'text' as const, text: n === 1 ? 'One planning rule is not met with these rooms; the room concerned is tinted:' : `${n} planning rules are not met with these rooms; the rooms concerned are tinted:` },
      { kind: 'list' as const, items: plan.rules },
    ] : []),
  ] };
}
