/**
 * The business sheet (SHEET1, Rahul's recording of 12-12-2026, `docs/briefs/sheet/`): one calm A4 sheet that writes itself
 * as the case comes in, the report's At a glance on paper and the case so far beside the steps. This is its one model:
 * the rail draws it (`BusinessSheet.tsx`) and the paper prints it (`sheetBlocks`), so the two never part.
 *
 * Parts, in the sheet's order: the heading (the business, who and where), the key figures two to a line, the cost of the
 * project and the means of finance, operations (what it makes, what it costs to run, the loan's terms, the security),
 * the ratios against their benchmarks, the assumptions numbered, the marks on the lines they explain.
 *
 * Before the engine has worked the report, the sheet reads back what is typed, each line a way to its box, and the
 * engine's own sums so far marked with what they leave out (D-UX-358, `engine/report-review.ts`). Once it has, every
 * figure is the report's own, read off its tables by name (rule 12): nothing here adds, rounds or converts an amount.
 */
import { HEADS } from '../../../engine/report';
import { reviewSums } from '../../../engine/report-review';
import { inr } from '../../../engine/util';
import { bound, type Block, type Table, type Cell, type Row } from '../doc/doc';
import { answerRows } from './answers';
import { BORROWER_CHOICES, KIND_CHOICES, PURPOSE_CHOICES, assumptionsOf, factsOf, inputOf, type ReportPreview, type ReportState, type ViewTable } from './model';

export type PartId = 'head' | 'key' | 'money' | 'ops' | 'ratios' | 'notes';
/** The parts in the order the sheet writes them, each named as the progress line says it. */
export const PARTS_IN_ORDER: [PartId, string][] = [['head', 'the heading'], ['key', 'the key figures'], ['money', 'cost and means'], ['ops', 'operations'], ['ratios', 'ratios and returns'], ['notes', 'the assumptions']];

/** A line of the sheet: a label and its value; `box` the box it was typed in (a tap there changes it), `mark` the
 * assumption's number that explains it, `total` the bold line under its rule, `short` a ratio short of its benchmark. */
export interface SheetLine { label: string; value: string; box?: string; mark?: number; total?: boolean; short?: boolean; note?: string;
  /** The engine’s exact figure behind a table’s line, for the Excel copy’s cell. */
  n?: number }
export interface SheetKey { label: string; value: string; note?: string; box?: string }
export interface SheetGroup { label: string; lines: SheetLine[] }
export interface SheetNote { n: number; id: string; text: string; /** In a few words, for the rail. */ brief: string }
export interface SheetModel {
  /** The heading: the date, Provisional while anything is still needed, the name (or none yet), who and where. */
  date: string; provisional: boolean; name?: string; about: SheetLine[]; who: SheetLine[];
  key: SheetKey[];
  cost: { rows: SheetLine[]; total?: SheetLine; leaves?: string };
  means: { rows: SheetLine[]; total?: SheetLine; after: SheetLine[] };
  ops: SheetGroup[];
  ratios: SheetLine[];
  notes: SheetNote[];
  /** The parts with something on them, in order; whether the engine has worked the report. */
  written: PartId[]; worked: boolean;
}

export const SHEET = {
  kicker: 'Business information sheet', provisional: 'Provisional', prepared: (d: string) => `Prepared ${d}`,
  noName: 'The business’s name, not given yet',
  key: 'Key figures', cost: 'Cost of the project', means: 'Means of finance', amount: 'Amount (₹)',
  ownAssets: 'The project’s own assets only', promotersReturn: 'The promoters’ return', ratio: 'Ratio', figure: 'Figure', benchmark: 'Benchmark', ops: 'Operations, facility and viability', ratios: 'Key ratios and returns', notes: 'Assumptions',
  soFar: 'Total so far', leaves: 'Before the margin for working capital and the interest before sales, which the report adds.',
  costTotal: 'Total cost of the project', outlay: 'Total outlay', loanNote: (pct: string, rate?: string) => `${pct} of the cost${rate ? ` · ${rate} a year` : ''}`,
  promoters: 'Promoters’ share', promotersNote: (pct: string) => `${pct} of the cost, the margin`,
  wc: 'Working-capital limit', wcNote: (rate?: string) => `Cash credit${rate ? ` · ${rate} a year` : ''}`, wcSoFar: 'from the days and the sales so far',
  sales: 'Sales in a full year', salesNote: (fy: string, use?: string) => `${fy}${use ? `, ${use} of the capacity` : ''}`, fullRunning: 'at full running, as typed',
  costSoFar: 'Cost so far', costSoFarNote: 'before the margin and the interest the report adds',
  termLoan: 'Term loan', asked: 'as asked',
  product: 'Product and output', running: 'Cost structure', loan: 'Term loan schedule', security: 'Collateral security', capital: 'Working capital',
  // The benchmark as the paper's tiles write it (`bound`): "≥ 1.25", the words said once, never on every row.
  norm: (level: string) => `(${bound(level)})`, shortHead: 'Short of the benchmark', metHead: 'Meets the benchmark', inRed: 'In red: short of the benchmark.', shortSr: ', short of the benchmark',
  writing: (part: string) => `Writing ${part}`, parts: (k: number, n: number) => `${k} of ${n} parts written`,
};

const ok = (t?: string) => t?.trim() || undefined;
const rs = (n: number) => `₹${inr(n)}`;
const find = (t: ViewTable | undefined, f: (label: string) => boolean) => t?.rows.find((r) => f(r.label));

/** The sheet from the page's state and preview; `date` as it prints (dd-mm-yyyy). */
export function sheetOf(s: ReportState, p: ReportPreview, date: string): SheetModel {
  const v = p.view && !p.blocked ? p.view : undefined, worked = !!v;
  const rows = Object.values(answerRows(s)).flat();
  const typed = (box: string | RegExp) => rows.find((r) => (typeof box === 'string' ? r[2] === box : box.test(r[2] ?? '')));
  const line = (box: string | RegExp, label?: string): SheetLine | undefined => { const r = typed(box); return r ? { label: label ?? r[0], value: r[1], box: r[2] } : undefined; };
  const some = <T,>(xs: (T | undefined | false | '')[]) => xs.filter((x): x is T => !!x);
  const f = factsOf(s), sums = reviewSums(inputOf(s));
  const get = (id: string) => v?.tables.find((t) => t.id === id);

  // The notes first: the marks on the lines point to their numbers.
  const said = (what: string, how: string) => `${what}: ${/^[A-Z][a-z]/.test(how) ? how.charAt(0).toLowerCase() + how.slice(1) : how}`;
  const notes: SheetNote[] = assumptionsOf(s, p.taxYears).map((a, i) => ({ n: i + 1, id: a.id, text: said(a.what, a.shown), brief: said(a.what, a.brief ?? a.shown) }));
  const markOf = (...ids: string[]) => notes.find((x) => ids.includes(x.id))?.n;

  const name = ok(f.name);
  const about = some<SheetLine>([ok(f.activity) && { label: 'What it does', value: ok(f.activity)!, box: 'fld-rep-activity' }, ok(f.address) && { label: 'Address', value: ok(f.address)!, box: 'fld-rep-address' }]);
  const pick = <T extends string>(list: { value: T; label: string }[], val: T | undefined, box: string, label: string): SheetLine | undefined => {
    const l = val ? list.find((o) => o.value === val)?.label : undefined; return l ? { label, value: l, box } : undefined; };
  const who = some<SheetLine>([pick(BORROWER_CHOICES, s.borrower, `fld-borrower-${s.borrower}`, 'Borrower'), pick(KIND_CHOICES, s.kind, `fld-kind-${s.kind}`, 'Kind of business'),
    pick(PURPOSE_CHOICES, s.purpose, `fld-purpose-${s.purpose}`, 'The report is to'), line(/^fld-scheme-/, 'Scheme')]);

  // The cost of the project and the means of finance: the report's tables once worked, the typed lines before.
  const costT = get('cost'), finT = get('finance');
  const headBox = (label: string) => { const h = HEADS.find((x) => x.label === label); return h && s.cost[h.id]?.trim() ? `fld-cost-${h.id}` : undefined; };
  const cost: SheetModel['cost'] = costT ? {
    rows: costT.rows.filter((r) => r.kind !== 'total').map((r) => ({ label: r.label, value: r.values[0], n: r.n?.[0], box: headBox(r.label),
      mark: /^Interest/.test(r.label) ? markOf('beforeSales', 'holidayInterest') : /^Margin/.test(r.label) ? markOf('days', 'wcUsed') : undefined })),
    total: ((t) => t && { label: SHEET.costTotal, value: t.values[0], n: t.n?.[0], total: true })(costT.rows.find((r) => r.kind === 'total')),
  } : { rows: some<SheetLine>(HEADS.map((h) => line(`fld-cost-${h.id}`))), ...(sums.cost ? { total: { label: SHEET.soFar, value: rs(sums.cost.total), total: true }, leaves: SHEET.leaves } : {}) };
  const at = finT ? finT.rows.findIndex((r) => r.kind === 'total') : -1;
  const means: SheetModel['means'] = finT ? {
    rows: finT.rows.slice(0, at).map((r) => ({ label: r.label, value: r.values[0], n: r.n?.[0], ...(/^Term loan/.test(r.label) ? { box: 'fld-tl-amount', mark: markOf('simpleRepaid') } : {}),
      ...(/^Promoters/.test(r.label) ? { mark: markOf('simpleFunds') } : {}) })),
    total: { label: finT.rows[at].label, value: finT.rows[at].values[0], n: finT.rows[at].n?.[0], total: true },
    after: finT.rows.slice(at + 1).map((r) => ({ label: r.label, value: r.values[0], n: r.n?.[0] })),
  } : { rows: some<SheetLine>([line('fld-tl-amount'), line('fld-subsidy'), line('fld-unsecured')]), after: [] };

  // The key figures, two to a line: the report's once worked; before, what is typed and the engine's sums so far.
  const key: SheetKey[] = [];
  if (v && costT && finT) {
    const loan = find(finT, (l) => /^Term loan/.test(l)), promoters = find(finT, (l) => /^Promoters/.test(l)), pl = get('pl');
    if (cost.total) key.push({ label: SHEET.cost, value: `₹${cost.total.value}`, note: SHEET.outlay });
    if (loan) key.push({ label: SHEET.termLoan, value: `₹${loan.values[0]}`, note: SHEET.loanNote(v.facts.loanPct, v.facts.loanRatePct), box: 'fld-tl-amount' });
    if (promoters) key.push({ label: SHEET.promoters, value: `₹${promoters.values[0]}`, note: SHEET.promotersNote(v.facts.promoterPct) });
    if (v.facts.wcLimit) key.push({ label: SHEET.wc, value: v.facts.wcLimit, note: SHEET.wcNote(v.facts.wcRatePct), box: typed('fld-wcLimit') ? 'fld-wcLimit' : undefined });
    // The first full year's sales, and the use of the capacity in it, as the profit and loss prints them.
    const months = find(pl, (l) => /^Months of/.test(l)), use = find(pl, (l) => /use$|^Use of the capacity/i.test(l)), sales = find(pl, (l) => l === 'Sales');
    const k = months?.n ? months.n.findIndex((m) => m === 12) : 0;
    if (sales && k >= 0 && sales.values[k]) key.push({ label: SHEET.sales, value: `₹${sales.values[k]}`, note: SHEET.salesNote(v.years[k], use?.values[k] && use.values[k] !== '—' ? use.values[k] : undefined) });
    // The scheme's and the guarantee's own figures, as the report's key figures give them (v.key).
    for (const k of v.key) if (/^PMEGP|^Mudra|^Guarantee fee/.test(k.label)) key.push({ label: k.label, value: k.value, ...(k.note ? { note: k.note } : {}) });
  } else {
    if (sums.cost) key.push({ label: SHEET.costSoFar, value: rs(sums.cost.total), note: SHEET.costSoFarNote });
    const loan = typed('fld-tl-amount'), rate = typed('fld-tl-rate');
    if (loan) key.push({ label: SHEET.termLoan, value: loan[1], note: rate ? rate[1] : SHEET.asked, box: 'fld-tl-amount' });
    const wc = typed('fld-wcLimit');
    if (wc) key.push({ label: SHEET.wc, value: wc[1], note: SHEET.asked, box: 'fld-wcLimit' });
    else if (sums.wc) key.push({ label: SHEET.wc, value: rs(sums.wc.limit), note: SHEET.wcSoFar });
    if (sums.sales) key.push({ label: SHEET.sales, value: rs(sums.sales.year), note: SHEET.fullRunning });
  }

  // Operations, facility and viability: each a few lines of facts, as typed or as the report sets them.
  const coll = get('collateral');
  const ops: SheetGroup[] = [
    { label: SHEET.product, lines: some<SheetLine>([...rows.filter((r) => /^fld-product-|^fld-sales$/.test(r[2] ?? '')).map((r) => ({ label: r[0], value: r[1], box: r[2] })), line('fld-sellFrom')]) },
    { label: SHEET.running, lines: some<SheetLine>([line('fld-variablePct'), line('fld-fixedMonth'), line('fld-drawings')]) },
    { label: SHEET.loan, lines: some<SheetLine>([line('fld-tl-rate'), line('fld-tl-moratorium'), line('fld-years'), line(/^fld-tl-repayment-/)]) },
    { label: SHEET.security, lines: coll ? coll.rows.filter((r) => r.kind !== 'head' && r.values[0]).map((r) => ({ label: r.label, value: /^\d/.test(r.values[0]) ? `₹${r.values[0]}` : r.values[0] }))
      // "Neither" reads as the check words it: the project's own assets only (checkOf).
      : some<SheetLine>([((l) => l && (l.box === 'fld-security-neither' ? { ...l, value: SHEET.ownAssets } : l))(line(/^fld-security-/)), line('fld-collateral')]) },
    { label: SHEET.capital, lines: some<SheetLine>([line(/^fld-wcBy-(?!worked)/)]) },
  ].filter((g) => g.lines.length);

  // The ratios against their benchmarks, the engine's verdicts (p.checks); the returns where it gives them.
  const ratios: SheetLine[] = v ? [
    // The lowest year's DSCR names its year, as the tiles did (`testsOf`): "DSCR in the lowest year, 2026-27".
    ...(p.checks ?? []).filter((c) => c.verdict !== 'wait' && c.value).map((c) => ({ label: ((y) => (y && /lowest year/i.test(c.label) ? `${c.label}, ${y}` : c.label))(c.worst.slice((c.value as string).length).trim().replace(/^in /, '')), value: c.value as string, note: SHEET.norm(c.level), ...(c.verdict === 'misses' ? { short: true } : {}) })),
    // The sheet speaks of the business, not to the reader: the promoters' return, as the report's key figures name it.
    ...(p.worthTiles?.tiles ?? []).map((t) => ({ label: t.id === 'own' ? SHEET.promotersReturn : t.label, value: `${t.value}${t.unit ? `${/^[a-z]/i.test(t.unit) ? ' ' : ''}${t.unit}` : ''}` })),
  ] : [];

  const written = PARTS_IN_ORDER.map(([id]) => id).filter((id) => ({
    head: !!name || about.length > 0 || who.length > 0, key: key.length > 0, money: cost.rows.length > 0 || means.rows.length > 0,
    ops: ops.length > 0, ratios: ratios.length > 0, notes: (cost.rows.length > 0 || means.rows.length > 0 || worked) && notes.length > 0,
  })[id]);
  return { date, provisional: !worked || p.needs.length > 0, name, about, who, key, cost, means, ops, ratios, notes: written.includes('notes') ? notes : [], written, worked };
}

/**
 * The sheet as the paper prints it (At a glance): the same parts in the same order, in the paper's own blocks; the
 * Word and Excel copies keep it as text and tables. A mark prints as a superscript number after its line's label.
 */
export function sheetBlocks(m: SheetModel, said?: string): Block[] {
    const sup = (n?: number) => (n ? `${String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}` : '');
  // A table's figure as the report prints it, the exact figure kept for the Excel copy; a typed line before the report
  // is worked prints as typed.
  const amountCell = (r: SheetLine): Cell => { const text = r.value.replace(/^₹/, ''); return r.n !== undefined && Number.isFinite(r.n) ? { text, figure: { value: r.n, kind: 'amount', decimals: 0 } } : { text }; };
  const table = (title: string, rows: SheetLine[], total?: SheetLine, after: SheetLine[] = []): Block[] => {
    if (!rows.length) return [];
    const t: Table = { unit: 'Amounts in rupees', columns: [{ label: title }, { label: SHEET.amount }],
      rows: [...rows.map((r) => ({ cells: [{ text: `${r.label}${sup(r.mark)}` }, amountCell(r)] })),
        ...(total ? [{ kind: 'total' as const, cells: [{ text: total.label }, amountCell(total)] }] : []),
        ...after.map((r) => ({ cells: [{ text: r.label }, amountCell(r)] }))] };
    return [{ kind: 'table', table: t }];
  };
  return [
    { kind: 'text', text: [SHEET.kicker, SHEET.prepared(m.date), ...(m.provisional ? [SHEET.provisional] : [])].join(' · '), small: true },
    { kind: 'title', text: m.name ?? SHEET.noName, ...(m.about.length ? { sub: m.about.map((a) => a.value).join(' · ') } : {}) },
    ...(m.who.length ? [{ kind: 'text', text: m.who.map((a) => a.value).join(' · '), small: true } as Block] : []),
    ...(m.key.length ? [{ kind: 'figures', cols: 2, items: m.key.map(({ label, value, note }) => ({ label, value, ...(note ? { note } : {}) })) } as Block] : []),
    ...table(SHEET.cost, m.cost.rows, m.cost.total),
    ...(m.cost.leaves ? [{ kind: 'text', text: m.cost.leaves, small: true } as Block] : []),
    ...table(SHEET.means, m.means.rows, m.means.total, m.means.after),
    ...(m.ops.length ? [{ kind: 'heading', text: SHEET.ops } as Block, { kind: 'pairs', pairs: m.ops.map((g) => [g.label, g.lines.map((l) => `${l.label} ${l.value}`).join('; ')] as [string, string]) } as Block] : []),
    // The ratios as a lender's table: the figure, then the benchmark ("≥ 1.25"); when any falls short, the short ones first
    // under one head that says so, the rest under another: the mark said once, never on each row.
    ...(m.ratios.length ? [{ kind: 'heading', text: SHEET.ratios } as Block, { kind: 'table', table: { columns: [{ label: SHEET.ratio }, { label: SHEET.figure }, { label: SHEET.benchmark }],
      rows: ratioRows(m.ratios) } } as Block, ...(said ? [{ kind: 'text', text: said, small: true } as Block] : [])] : []),
    ...(m.notes.length ? [{ kind: 'heading', text: SHEET.notes } as Block, ...m.notes.map((x) => ({ kind: 'text', text: `${x.n}. ${x.text}`, small: true }) as Block)] : []),
  ];
}

const ratioRows = (ratios: SheetLine[]): Row[] => {
  const row = (r: SheetLine): Row => ({ cells: [{ text: r.label }, { text: r.value }, { text: (r.note ?? '').replace(/^\(|\)$/g, '') }] });
  const short = ratios.filter((r) => r.short), met = ratios.filter((r) => !r.short);
  if (!short.length) return met.map(row);
  const head = (text: string): Row => ({ kind: 'head', cells: [{ text }, { text: '' }, { text: '' }] });
  return [head(SHEET.shortHead), ...short.map(row), ...(met.length ? [head(SHEET.metHead), ...met.map(row)] : [])];
};
