/**
 * The DSCR question pages (SEO2a, T2 of docs/SEO-PLAN.md): eight questions people search, each answered with one fictional
 * case run through the DSCR's engine at build time. Every figure on a page is read from the engine's preview (`previewOf`)
 * or from engine/guide.ts; this module only puts them into words (CLAUDE.md 12). No two pages share a case, so no two
 * share a paragraph (the thin-page check, scripts/thin.mjs). Held by tests/guide.test.ts, which works each case again by hand.
 */
import { previewOf, exampleLoaded } from '../dscr/worked';
import { ratioText, type Line, type Preview, type State, type StatementView } from '../dscr/model';
import { running, MACHINE, OFFICE, FIRM, LLP, type Running } from '../dscr/examples';
import { EXAMPLE } from '../dscr/words';
import { POOJA, LAKSHMI, RAVI, GUIDE_MONTH } from './cases';
import { typedStatement, type YearIn } from '../../../engine/guide';
import { inr } from '../../../engine/util';
import DSCR from '../../../engine/data/dscr.json';
import { equationOf, withDef, benchView, typedView, yearsTable, coverOf, LEVEL_TEXT, AVERAGE_TEXT, type Equation, type Fact, type SnapRow, type BenchView } from './dscr-bench';
import { overOfGuide, profitIsPlan, runningOf, type DscrGuideId } from '../dscr/carry';

export type { Fact, Equation, SnapRow };
export interface Row { cells: string[]; kind?: Line['kind'] | 'muted' }
export interface Table { caption: string; head: string[]; rows: Row[] }
export interface Block { head: string; text: string[]; table?: Table; equation?: Equation; cells?: Sheet }
/** A spreadsheet as it looks: column letters, row numbers, each cell's value and the formula behind it. */
export interface Sheet { cols: string[]; rows: { n: number; cells: { value: string; formula?: string; head?: boolean }[] }[] }
export interface Calc { start: YearIn; fy: string; show: ('dscr' | 'net' | 'iscr')[] }
/** The workbench's table: rows that set the bench, the case's own row marked. */
export interface SnapTable { caption: string; head: string[]; rows: SnapRow[]; on: string; note: string }
export interface Guide {
  slug: string; question: string; title: string; description: string;
  /** The plain cash logic, in 40 to 60 words, before any formula or case (the SEO page standard, rule 2). */
  capsule: string;
  who: { name: string; line: string };
  /** The case's facts the bench does not change. */
  facts: Fact[];
  /** The bench's four figures on the worked case, as the page draws them before any script. */
  answer: Fact[];
  bench: { profitLabel?: string; cta: string };
  years: SnapTable; compare: Table;
  statement: Table; equation: Equation; blocks: Block[]; calc: Calc;
}

const BENCH = Object.fromEntries(DSCR.benchmarks.map((b) => [b.target, b])) as Record<'average' | 'minimum', (typeof DSCR.benchmarks)[number]>;
export const BENCHMARKS = DSCR.benchmarks.map((b) => ({ what: b.what, value: b.value.toFixed(2), source: b.source, date: b.date, sure: b.sure }));
const PRESET = Object.fromEntries(DSCR.presets.map((p) => [p.id, p])) as Record<string, (typeof DSCR.presets)[number]>;

const WHO: Record<string, string> = { proprietor: 'Proprietor', firm: 'Partnership firm', company: 'Private company', llp: 'LLP' };
const lakhs = (t: string) => t.replace(/\s*L$/, ' lakh').replace(/\s*Cr$/, ' crore');
function factsOf(x: Running): Fact[] {
  return [
    { label: 'Borrower', value: WHO[x.who] ?? x.who },
    { label: 'Books of', value: x.fy },
    { label: 'Depreciation', value: `₹${x.books.depreciation}` },
    ...(x.books.interestOther !== '0' ? [{ label: 'Cash credit interest', value: `₹${x.books.interestOther}` }] : []),
    ...x.loans.map((l) => ({ label: `Loan running since ${l.taken}`, value: `₹${lakhs(l.amount)} at ${l.rate}%, ${l.tenure} months` })),
    ...(x.holiday && x.holiday !== '0' ? [{ label: 'Interest only', value: `The new loan’s first ${x.holiday} months` }] : []),
  ];
}

/** The statement as a table: the years across, the engine's lines down. */
function tableOf(v: StatementView, caption: string): Table {
  return { caption, head: ['', ...v.years], rows: v.lines.filter((l) => l.kind !== 'memo' && (l.kind === 'head' || l.values.some((x) => x && x !== '0' && x !== '—'))).map((l) => ({ cells: [l.label, ...l.values], kind: l.kind })) };
}
const line = (v: StatementView, id: Line['id']) => v.lines.find((l) => l.id === id);
const byLabel = (v: StatementView, re: RegExp) => v.lines.filter((l) => re.test(l.label));
const at = (l: Line | undefined, i: number) => l?.values[i] ?? '';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const num = (ls: Line[], i: number) => ls.reduce((t, l) => t + (l.n?.[i] ?? 0), 0);

/** The calculator's start: the lowest year's four figures, from the engine's lines. */
function calcOf(p: Preview, fy: string, show: Calc['show']): Calc {
  const v = p.statement!, i = v.years.indexOf(fy);
  const interest = num(byLabel(v, /^Add: interest on/), i), principal = num(byLabel(v, /^Instalments on/), i), depreciation = num(byLabel(v, /^Add: depreciation/), i);
  const available = line(v, 'available')?.n?.[i] ?? 0, other = num(byLabel(v, /working capital/i), i);
  return { fy, show, start: { pat: Math.round(available - depreciation - interest), depreciation: Math.round(depreciation), interest: Math.round(interest), principal: Math.round(principal), ...(show.includes('iscr') ? { other: Math.round(other) } : {}) } };
}

const preview = (s: State) => { const p = previewOf(s); if (!p.statement || !p.average || !p.lowest || !p.lowestYear) throw new Error(`guide case not whole: ${p.needs.join(', ')}`); return p as Preview & { statement: StatementView; average: string; lowest: string; lowestYear: string }; };
const ratioRow = (p: Preview) => line(p.statement!, 'dscr')!;
const notCounted = (p: Preview) => (p.notCounted ? ` ${p.notCounted}` : '');

function formula(): Made {
  const c = running(MACHINE, GUIDE_MONTH), p = preview(c.s), v = p.statement, eq = equationOf(p, p.lowestYear);
  const runP = byLabel(v, /^Instalments on loans already running/)[0], last = runP ? v.years.filter((_, i) => (runP.n?.[i] ?? 0) > 0).pop() : undefined;
  const ic = p.lender?.iscr;
  return {
    slug: 'formula', question: 'The DSCR formula',
    title: 'DSCR formula with a worked example', description: `The DSCR formula worked year by year for an example ₹24 lakh machine loan: average ${p.average}, lowest ${p.lowest} in ${p.lowestYear}. Change any figure and see it again.`,
    who: { name: 'Kiran Precision Works', line: 'A proprietor’s engineering unit buying a CNC machine, with a machine loan of 2024 still running' },
    facts: factsOf(MACHINE),
    statement: tableOf(v, `Kiran Precision Works, the years of the new loan.${notCounted(p)}`), equation: eq,
    blocks: [
      { head: 'The formula', text: [
        'Cash available (A) = profit after tax + depreciation + interest on term loans',
        'Debt service (B) = interest on term loans + principal repaid on term loans',
        'DSCR = A ÷ B',
        'Depreciation is added back because no cash leaves for it. Term-loan interest is added back because it is paid from the same cash the lender looks at, and then counted again in what is repaid.',
      ] },
      { head: 'Every term loan counts', text: [
        `The machine loan of 2024 is still being repaid, so its interest sits in A and its interest and principal sit in B until it closes${last ? ` in ${last}` : ''}. ${last === p.lowestYear ? `That is why ${p.lowestYear} is the lowest year: the new loan’s first full year of instalments meets the old loan’s last.` : `The years both loans repay carry the most debt service.`}`,
        'The cash credit’s interest is a cost of running the business. It lowers the profit and is never added back.',
      ] },
      ...(ic ? [{ head: 'Interest cover beside it', text: [`The same case’s interest service cover (ISCR) is ${ic.average} on average and ${ic.lowest} in ${ic.lowestYear}: cash before interest over interest alone, so it ignores the principal and reads higher.`] }] : []),
    ],
    calc: calcOf(p, p.lowestYear, ['dscr']),
  };
}

function benchmark(): Made {
  const c = running(POOJA, GUIDE_MONTH), p = preview(c.s), v = p.statement;
  const most = p.largest?.most, fewest = p.fewest?.fewest, asked = p.largest?.asked;
  const fewYears = fewest ? `${Math.floor(fewest / 12)} years${fewest % 12 ? ` ${fewest % 12} months` : ''}` : undefined;
  const missed = p.verdict?.missed ?? 0;
  return {
    slug: 'benchmark', question: 'DSCR benchmarks banks use',
    title: 'Ideal DSCR for a bank loan, with an example', description: `Lenders commonly look for an average DSCR of ${BENCH.average.value.toFixed(2)} and ${BENCH.minimum.value.toFixed(2)} in the lowest year. An example bakery at ${p.average} and ${p.lowest}, and the loan that would meet both.`,
    who: { name: 'Pooja Bakers', line: 'A partnership firm’s bakery with a cash credit, asking for an oven line' },
    facts: factsOf(POOJA),
    statement: tableOf(v, `Pooja Bakers, the years of the new loan.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'Two tests, not one', text: [
        `The average is total cash available over total debt service across the years counted. The lowest year is the single year with the least cover; here ${p.lowestYear}, the first full year of instalments, when the profit has grown least.`,
        'A first or last year with only a few instalments shows a high DSCR and lifts the average, which is why lenders look at the lowest year beside it.',
      ] },
      ...(most && asked && fewYears ? [{ head: 'What would meet both', text: [
        `On the same profit, rate and term, the largest loan that meets both benchmarks is ₹${inr(most)}, against ₹${inr(asked)} asked.`,
        `Or keep ₹${inr(asked)} and repay it over ${fewYears}: the fewest months that meet both.`,
        'Either one is worked out by the engine on the same statement, so the figures above and these never disagree.',
      ] }] : []),
    ],
    calc: calcOf(p, p.lowestYear, ['dscr']),
  };
}

function averageOrLowest(): Made {
  const c = running(LLP, GUIDE_MONTH), p = preview(c.s), v = p.statement;
  const mean = preview(withDef(c.s, { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'mean' }));
  const all = preview(withDef(c.s, { interest: 'term-loans', leases: 'no', years: 'debt-service', average: 'totals' }));
  const A = line(v, 'available')?.total?.text, B = line(v, 'service')?.total?.text, r = ratioRow(p);
  const yearRows = v.years.map((fy, i) => ({ cells: [fy, at(line(v, 'available'), i), at(line(v, 'service'), i), r.values[i] || '—'], kind: v.counted[i] ? undefined : 'muted' as const }));
  return {
    slug: 'average-or-lowest', question: 'Average DSCR or lowest year: what lenders use',
    title: 'Average DSCR and minimum DSCR, worked out', description: `Average DSCR by totals, by the mean of the yearly ratios, and the lowest year, on one example LLP: ${p.average}, ${mean.average} and ${p.lowest}.`,
    who: { name: 'Tarang Consulting LLP', line: 'A services LLP fitting out a new office, with six months of interest only first' },
    facts: factsOf(LLP),
    statement: tableOf(v, `Tarang Consulting LLP.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'The average, by totals', text: [`Add the cash available over the years counted and divide by the debt service over the same years: ${A} ÷ ${B} = ${p.average}. This is how a lender calculates it from the table.`],
        table: { caption: 'Each year’s cash available, debt service and DSCR', head: ['Year', 'Cash available (A)', 'Debt service (B)', 'DSCR'], rows: yearRows } },
      { head: 'Three averages from one case', text: [
        `By totals over the repayment years: ${p.average}.`,
        `The mean of the yearly ratios: ${mean.average}. The first and last years repay only a few instalments, so their high ratios pull the mean up.`,
        `Counting the interest-only months as a year of debt service: ${all.average}, with ${all.lowest} in ${all.lowestYear}.`,
        'Say which one a statement uses. The same business can look stronger or weaker by method alone.',
      ] },
    ],
    calc: calcOf(p, p.lowestYear, ['dscr']),
  };
}

function grossAndNet(): Made {
  const c = running(OFFICE, GUIDE_MONTH), p = preview(c.s), v = p.statement;
  const net = preview(withDef(c.s, { interest: 'none', leases: 'no', years: 'repayment', average: 'totals' }));
  const g = ratioRow(p), n = ratioRow(net), nv = net.statement;
  return {
    slug: 'gross-and-net', question: 'Gross DSCR and net DSCR compared',
    title: 'Gross DSCR and net DSCR, side by side', description: `Gross DSCR counts interest and principal; net DSCR principal alone. An example clinic: gross ${p.average}, net ${net.average}, the lowest year ${p.lowestYear} one way, ${net.lowestYear} the other.`,
    who: { name: 'Nirmala Clinics Private Limited', line: 'A company buying the floor its clinic now rents, ₹1.2 crore over 10 years' },
    facts: factsOf(OFFICE),
    statement: tableOf(v, `Nirmala Clinics, the gross DSCR.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'Year by year, gross against net', text: [
        `In the early years most of an EMI is interest, so the net DSCR runs far above the gross one. As the loan ages the principal grows, and the net DSCR’s lowest year moves to ${net.lowestYear}, near the end of the loan.`,
      ], table: { caption: 'Each year’s DSCR both ways', head: ['Year', 'Gross DSCR', 'Net DSCR', 'Principal repaid'], rows: v.years.map((fy, i) => ({ cells: [fy, g.values[i] || '—', n.values[i] || '—', at(line(nv, 'service'), nv.years.indexOf(fy))] })) } },
      { head: 'Which one to show', text: [
        'Lenders in India usually read the gross DSCR: interest is paid before principal, so leaving it out flatters the cover. Show the net one only beside it, named, when a lender asks.',
      ] },
    ],
    calc: calcOf(p, p.lowestYear, ['dscr', 'net']),
  };
}

function termLoan(): Made {
  const c = running(FIRM, GUIDE_MONTH), p = preview(c.s), v = p.statement;
  const rbi = preview({ ...c.s, method: 'rbi-2020' } as State);
  const wc = byLabel(v, /working capital/i)[0], wcNow = wc ? at(wc, v.years.indexOf(p.lowestYear)) : '';
  return {
    slug: 'term-loan', question: 'DSCR for a term loan: the interest that counts',
    title: 'DSCR formula for a term loan, and the RBI 2020 reading', description: `For a term loan, only term-loan interest is usually added back; the RBI’s 2020 reading counts all interest. An example hardware firm: ${p.average} one way, ${rbi.average} the other.`,
    who: { name: 'Sharma Brothers', line: 'A partnership firm trading in hardware, with a cash credit and a van loan running, adding a godown' },
    facts: factsOf(FIRM),
    statement: tableOf(v, `Sharma Brothers, term loans only.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'Cash credit interest on both sides', text: [
        `In ${p.lowestYear} the cash credit costs ${wcNow.replace(/^\(|\)$/g, '')} in interest. The common reading leaves it as a cost. The 2020 reading adds it to cash available and to debt service alike, and adding the same sum to both sides pulls any ratio towards 1: ${p.lowest} becomes ${rbi.lowest}.`,
      ], table: tableOf(rbi.statement, 'The same years on the RBI 2020 reading') },
      { head: 'Where each reading comes from', text: [PRESET['common']?.source ?? '', PRESET['rbi-2020']?.source ?? ''].filter(Boolean) },
    ],
    calc: calcOf(p, p.lowestYear, ['dscr']),
  };
}

function iscr(): Made {
  const c = running(LAKSHMI, GUIDE_MONTH), p = preview(c.s), v = p.statement, ic = p.lender?.iscr;
  if (!ic) throw new Error('the ISCR guide needs the interest cover');
  const extra = ic.years.filter((y) => !v.counted[v.years.indexOf(y.fy)]);
  return {
    slug: 'iscr', question: 'ISCR, and how it differs from DSCR',
    title: 'ISCR (interest service coverage ratio) with an example', description: `ISCR is cash before interest over the interest charged. An example cold storage: ISCR ${ic.average} on average and ${ic.lowest} at its lowest, beside a DSCR of ${p.average}.`,
    who: { name: 'Lakshmi Cold Storage Private Limited', line: 'A company adding a chamber, ₹80 lakh over 8 years, the first 12 months interest only' },
    facts: factsOf(LAKSHMI),
    statement: tableOf(v, `Lakshmi Cold Storage, the DSCR.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'The ISCR formula', text: [
        'ISCR = (profit after tax + depreciation + all interest) ÷ all interest',
        'All interest means the term loans’ and the cash credit’s. No principal enters it, so the ISCR is always above the DSCR when a loan is being repaid.',
      ], table: { caption: 'Lakshmi Cold Storage, the ISCR year by year', head: ['Year', 'Cash before interest', 'Interest', 'ISCR'], rows: ic.years.map((y) => ({ cells: [y.fy, y.cash, y.interest, y.iscr] })) } },
      ...(extra.length ? [{ head: 'The interest-only year', text: [`${extra.map((y) => y.fy).join(' and ')} repays no principal, so the DSCR does not count ${extra.length > 1 ? 'them' : 'it'}. The ISCR does: interest is due from the first month, ${extra.map((y) => `${y.iscr} in ${y.fy}`).join(', ')}.`] }] : []),
      { head: 'No pass mark here', text: ['The ISCR is read beside the DSCR, not instead of it. Lenders who quote one set their own; this page shows the figure and no verdict on it.'] },
    ],
    calc: calcOf(p, ic.lowestYear, ['dscr', 'iscr']),
  };
}

function excel(): Made {
  const t = typedStatement(RAVI)!, cols = ['A', ...RAVI.map((_, i) => String.fromCharCode(66 + i))], L = cols[cols.length - 1];
  const r2 = (x?: number) => (x === undefined ? '—' : ratioText(x));
  const sheetRows: Sheet['rows'] = [
    { n: 1, cells: [{ value: 'Year', head: true }, ...RAVI.map((y) => ({ value: y.fy, head: true }))] },
    { n: 2, cells: [{ value: 'Profit after tax' }, ...RAVI.map((y) => ({ value: inr(y.pat) }))] },
    { n: 3, cells: [{ value: 'Depreciation' }, ...RAVI.map((y) => ({ value: inr(y.depreciation) }))] },
    { n: 4, cells: [{ value: 'Interest on term loan' }, ...RAVI.map((y) => ({ value: inr(y.interest) }))] },
    { n: 5, cells: [{ value: 'Cash available (A)', head: true }, ...t.rows.map((r, i) => ({ value: inr(r.available), formula: `=${cols[i + 1]}2+${cols[i + 1]}3+${cols[i + 1]}4` }))] },
    { n: 6, cells: [{ value: 'Principal repaid' }, ...RAVI.map((y) => ({ value: inr(y.principal) }))] },
    { n: 7, cells: [{ value: 'Debt service (B)', head: true }, ...t.rows.map((r, i) => ({ value: inr(r.service), formula: `=${cols[i + 1]}4+${cols[i + 1]}6` }))] },
    { n: 8, cells: [{ value: 'DSCR (A ÷ B)', head: true }, ...t.rows.map((r, i) => ({ value: r2(r.dscr), formula: `=${cols[i + 1]}5/${cols[i + 1]}7` }))] },
    { n: 9, cells: [{ value: 'Average DSCR', head: true }, { value: r2(t.average), formula: `=SUM(B5:${L}5)/SUM(B7:${L}7)` }] },
    { n: 10, cells: [{ value: 'Lowest year', head: true }, { value: r2(t.minimum?.dscr), formula: `=MIN(B8:${L}8)` }] },
  ];
  const low = t.minimum!, li = t.rows.findIndex((r) => r.fy === low.fy), ly = RAVI[li], lr = t.rows[li];
  const statement: Table = { caption: 'Ravi Auto Spares, the three years typed', head: ['', ...RAVI.map((y) => y.fy)], rows: [
    { cells: ['Profit after tax', ...RAVI.map((y) => inr(y.pat))] }, { cells: ['Add: depreciation', ...RAVI.map((y) => inr(y.depreciation))] },
    { cells: ['Add: interest on the term loan', ...RAVI.map((y) => inr(y.interest))] }, { cells: ['Cash available (A)', ...t.rows.map((r) => inr(r.available))], kind: 'total' },
    { cells: ['Interest on the term loan', ...RAVI.map((y) => inr(y.interest))] }, { cells: ['Principal repaid', ...RAVI.map((y) => inr(y.principal))] },
    { cells: ['Debt service (B)', ...t.rows.map((r) => inr(r.service))], kind: 'total' }, { cells: ['DSCR (A ÷ B)', ...t.rows.map((r) => r2(r.dscr))], kind: 'ratio' },
  ] };
  return {
    slug: 'excel', question: 'How to calculate DSCR in Excel',
    title: 'DSCR in Excel: the formulas, cell by cell', description: `Lay out DSCR in a spreadsheet with five formulas. An example auto spares shop’s three years: average ${r2(t.average)}, lowest ${r2(low.dscr)}, and why AVERAGE() would say ${r2(t.mean)}.`,
    who: { name: 'Ravi Auto Spares', line: 'A running shop repaying a term loan that ends in its third year, the years typed straight from its projections' },
    facts: [{ label: 'Years', value: `${RAVI[0].fy} to ${RAVI[RAVI.length - 1].fy}` }, { label: 'Definition', value: 'Term-loan interest added back' }],
    statement, equation: { name: `DSCR, ${low.fy}`, top: [{ label: 'Profit after tax', value: inr(ly.pat) }, { label: 'Depreciation', value: inr(ly.depreciation) }, { label: 'Interest on the term loan', value: inr(ly.interest) }], topSum: inr(lr.available), bottom: [{ label: 'Interest on the term loan', value: inr(ly.interest) }, { label: 'Principal repaid', value: inr(ly.principal) }], bottomSum: inr(lr.service), result: r2(low.dscr) },
    blocks: [
      { head: 'The sheet', text: ['Type rows 2, 3, 4 and 6 from the projections; rows 5 and 7 to 10 are formulas. Each cell below shows its value and, under it, the formula that makes it.'], cells: { cols, rows: sheetRows } },
      { head: 'One formula to avoid', text: [
        `=AVERAGE(B8:${L}8) gives ${r2(t.mean)}, the mean of the yearly ratios. It gives a weak year the same weight as a strong one. Lenders work the average from the totals, as in row 9.`,
        'Keep the ratio cells unrounded and format them to two decimals; a ratio rounded before it is averaged can cross a benchmark it does not meet.',
      ] },
    ],
    calc: { fy: low.fy, show: ['dscr'], start: { pat: ly.pat, depreciation: ly.depreciation, interest: ly.interest, principal: ly.principal } },
  };
}

function projectReport(): Made {
  const c = exampleLoaded(GUIDE_MONTH), p = preview(c.s), v = p.statement, parts = Object.entries(p.partYears ?? {});
  const r = ratioRow(p), firstFy = v.years.find((_, i) => v.counted[i]), firstI = firstFy ? v.years.indexOf(firstFy) : 0;
  return {
    slug: 'project-report', question: 'DSCR in a project report for a new business',
    title: 'DSCR in a project report or PMEGP application', description: `A new business has no books, so its DSCR comes from its plan. An example trading firm’s ₹12 lakh loan over 5 years: average ${p.average}, lowest ${p.lowest} in ${p.lowestYear}.`,
    who: { name: EXAMPLE.name, line: EXAMPLE.line.replace(/^Asha Traders, /, '').replace(/^a /, 'A ') },
    facts: [{ label: 'Borrower', value: 'Partnership firm' }, { label: 'Books', value: 'None yet: the figures come from the plan' }],
    statement: tableOf(v, `${EXAMPLE.name}, from its plan.${notCounted(p)}`), equation: equationOf(p, p.lowestYear),
    blocks: [
      { head: 'The plan stands in for the books', text: [
        'With no audited year, the statement starts from the plan’s first year. Tax is worked on the profit after interest and depreciation, by who the borrower is: here a firm, at a firm’s flat rate.',
        'The same statement goes into the project report’s chapter on repayment, beside the projected balance sheet and cash flow.',
      ] },
      ...(parts.length ? [{ head: 'Part years at both ends', text: [
        `${parts.map(([fy, t]) => `${fy}: ${t}`).join('; ')}.`,
        `A part year sets a whole year’s cash against a few instalments, so its DSCR runs high (${r.values[firstI]} in ${firstFy}). The lowest full year, ${p.lowestYear}, is the one to look at.`,
      ] }] : []),
    ],
    calc: calcOf(p, p.lowestYear, ['dscr']),
  };
}

/** Each page's opening answer: how the money works, in plain words, before a formula or a case. */
const CAPSULE: Record<string, string> = {
  formula: 'Before a term loan, a lender asks one thing: will the cash the business makes each year cover what it owes the lender that year? DSCR sets the two side by side. The cash left after tax, with depreciation and loan interest added back, is divided by the year’s interest and principal. Above 1, the instalments are covered.',
  benchmark: `At a DSCR of 1, every rupee earned goes to the lender and nothing is left for a bad month. So lenders ask for room, commonly an average of ${AVERAGE_TEXT} over the loan and no single year below ${LEVEL_TEXT}. Each lender sets its own figures. Miss them, and the usual fixes are a smaller loan or more years to repay.`,
  'average-or-lowest': 'A loan is repaid over many years, and a business does not earn the same in each. The average says whether the cash covers the instalments over the whole loan. The lowest year says whether any one year runs short. A strong average can hide a tight first year, so lenders check both.',
  'gross-and-net': 'An instalment holds two things: interest, the price of the money, and principal, the loan coming back. Gross DSCR sets the cash against both. Net DSCR takes interest out of the cash and out of the instalment, and asks only whether the principal is covered. Early in a loan, when interest is most of each EMI, the two differ most.',
  'term-loan': 'A business may pay interest on a term loan and on a cash credit. Cash credit interest is a running cost, like rent, so the common term-loan DSCR leaves it in the profit and counts only the term loans’ interest and principal. The RBI’s 2020 reading counts the interest on every borrowing, on both sides, which pulls the ratio towards 1.',
  iscr: 'Before any principal comes back, a lender wants its interest paid. ISCR asks only that: the cash before interest, divided by all the interest charged that year. With no principal in it, ISCR reads above DSCR, and it counts the interest-only months a moratorium starts with, when DSCR has no instalment to measure.',
  excel: 'A spreadsheet works DSCR the way a lender does: a column for each year, the cash available and the debt service in rows, and the ratio in a row beneath. Five formulas do all of it. The average is the one most often wrong: total cash divided by total debt service, not AVERAGE() of the yearly ratios.',
  'project-report': 'A new business has no audited years, so a lender works out its repayment from the plan: the first year’s profit before interest, depreciation and tax, and how fast it should grow. Tax follows the kind of borrower. The statement goes into the project report, where the lowest full year counts for more than any part year.',
};

/** ISCR beside DSCR, on this page's own case: what each counts, and the two figures the engine gives for it. */
function compareOf(name: string, c: { dscr: { average: string; lowest: string }; iscr: { average: string; lowest: string } }): Table {
  return { caption: `ISCR and DSCR for ${name}`, head: ['', 'DSCR', 'ISCR'], rows: [
    { cells: ['Cash in the ratio', 'Profit after tax, depreciation and term-loan interest', 'Profit after tax, depreciation and all interest'] },
    { cells: ['Divided by', 'Interest and principal on term loans', 'Interest alone, on every borrowing'] },
    { cells: ['Months of interest only', 'Not counted, as no instalment is due', 'Counted from the first month'] },
    { cells: ['Average', c.dscr.average, c.iscr.average], kind: 'total' },
    { cells: ['Lowest year', c.dscr.lowest, c.iscr.lowest], kind: 'total' },
  ] };
}

const CTA = 'Open in the DSCR statement';
type Made = Omit<Guide, 'capsule' | 'answer' | 'bench' | 'years' | 'compare'>;
/** The bench, its table and the comparison for a guide whose case is run whole by the engine. */
function dressed(x: Made): Guide {
  const id = x.slug as DscrGuideId, v = benchView(id, overOfGuide(id));
  if ('need' in v) throw new Error(`guide ${id}: ${v.need}`);
  const t = yearsTable(id, x.who.name), first = t.rows[0]?.key, last = t.rows[t.rows.length - 1]?.key;
  return {
    ...x, capsule: CAPSULE[id], answer: v.cells,
    bench: { profitLabel: profitIsPlan(id) ? 'First year’s profit before interest, depreciation and tax' : `Profit before tax, ${runningOf(id)?.fy ?? ''}`, cta: CTA },
    years: { caption: `${x.who.name}, the same loan over ${first} to ${last} years`, head: t.head, rows: t.rows, note: t.note, on: overOfGuide(id).years },
    compare: compareOf(x.who.name, coverOf(id)),
  };
}
/** The typed years' bench (the Excel guide): a row a year, and the ISCR the engine works on the same three years. */
function typed(x: Made): Guide {
  const t = typedStatement(RAVI)!, v = typedView(RAVI, t.minimum!.fy) as BenchView, ic = t.iscr!, r2 = (n: number) => ratioText(n);
  return {
    ...x, capsule: CAPSULE.excel, answer: v.cells, bench: { cta: 'Open the DSCR statement' },
    years: { caption: `${x.who.name}, year by year`, head: ['Year', 'Cash available (A)', 'Debt service (B)', 'DSCR'], on: t.minimum!.fy, note: `${x.who.name}’s three years.`,
      rows: t.rows.map((r) => ({ key: r.fy, set: { year: r.fy }, on: r.fy === t.minimum!.fy, cells: [r.fy, `₹${inr(r.available)}`, `₹${inr(r.service)}`, r.dscr === undefined ? '—' : r2(r.dscr)] })) },
    compare: compareOf(x.who.name, { dscr: { average: r2(t.average!), lowest: `${r2(t.minimum!.dscr)} in ${t.minimum!.fy}` }, iscr: { average: r2(ic.average), lowest: `${r2(ic.minimum.iscr)} in ${ic.minimum.fy}` } }),
  };
}

const MAKERS: (() => Made)[] = [formula, benchmark, averageOrLowest, grossAndNet, termLoan, iscr, excel, projectReport];
let built: Guide[] | undefined;
/** The eight guides, in the order the DSCR page lists them. Built once per build. */
export function dscrGuides(): Guide[] { return (built ??= MAKERS.map((m) => m()).map((x) => (x.slug === 'excel' ? typed(x) : dressed(x)))); }
export const GUIDE_SLUGS = ['formula', 'benchmark', 'average-or-lowest', 'gross-and-net', 'term-loan', 'iscr', 'excel', 'project-report'];
