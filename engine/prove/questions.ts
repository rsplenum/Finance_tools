/**
 * The examiner's questions (SIM22, D-TECH-133, docs/rows/SIM.md section 12): the doubts an appraiser brings to a paper,
 * each written once and asked of every paper. A question is a relation between figures the paper already holds, or two
 * of them named side by side; it never works a new figure by a new method, and it is not a verdict: "right and strange,
 * or wrong" is a person's call, and Rahul's when it is a lending rule. A question a decision already answers is quiet,
 * with the decision's id (`engine/data/prove/examine.json` `decided`). Thresholds sit in that file, set from the
 * made-up papers in `tests/prove/questions.test.ts`. Pure — no DOM.
 */
import RULES from '../data/prove/examine.json';
import REPORT from '../data/report.json';
import { round2 } from '../util';
import { rupee, within } from '../cast';
import { footings } from './footing';
import { COSTS, monthWords, rupees, type CostId, type Paper, type PaperMove, type PaperYear, type Treatment } from './paper';

export type QuestionId = 'binds' | 'months' | 'kinds' | 'typed' | 'order' | 'books' | 'screen' | 'maker' | 'worth' | 'limit' | 'growth' | 'bridge' | 'casting' | 'drawings';
export const QUESTIONS: { id: QuestionId; n: number; title: string }[] = [
  { id: 'binds', n: 1, title: 'What binds: the test and the year that set each suggestion' },
  { id: 'months', n: 2, title: 'A part year carries its own months of each cost' },
  { id: 'kinds', n: 3, title: 'One kind of year, one treatment' },
  { id: 'typed', n: 4, title: 'As typed, as printed' },
  { id: 'order', n: 5, title: 'The order of things: money due before it is earned' },
  { id: 'books', n: 6, title: 'Books and tax apart' },
  { id: 'screen', n: 7, title: 'A suggestion reads what is on the paper' },
  { id: 'maker', n: 8, title: 'Every figure names its maker' },
  // From the readers of SIM22's pack, held through the three gates (SIM22b, docs/READER.md's ratchet).
  { id: 'worth', n: 9, title: 'The project\'s return counts only the project\'s money' },
  { id: 'limit', n: 10, title: 'A working-capital limit far above the gap it funds' },
  { id: 'growth', n: 11, title: 'One base for growth: the price and the costs' },
  // From the second reading of the Moradabad pack (READ, 05-12-2026, its 6).
  { id: 'bridge', n: 12, title: 'The profit the tax sees, bridged from the books' },
  // Row CAST (docs/rows/SIM.md): a lender casts every table before reading it.
  { id: 'casting', n: 13, title: 'A printed table whose parts miss their total' },
  // Row DRAW (D-POL-52): a proprietor lives on what the business makes.
  { id: 'drawings', n: 14, title: 'A proprietor\'s drawings, neither typed nor said' },
];
export interface Question { id: QuestionId; n: number; title: string; year?: string; what: string }
export type Rules = typeof RULES;

const two = (v: number) => (Math.abs(v) >= 1000 ? rupees(v) : String(round2(v)));
const fig = (m: PaperMove, v: number) => `${m.unit ?? ''}${two(v)}`;
const ratio = (v: number | undefined) => (v === undefined ? 'not read' : v.toFixed(2));
/** A typed fact as a person reads it: its first printed form, else the form's own value. */
const asTyped = (f: Paper['facts'][number]) => f.forms[0] ?? f.typed;
/** The text prints `v` as cast: to the rupee, or up to `within` rupees off it. */
const printsNear = (text: string, v: number) => Array.from({ length: 2 * within + 1 }, (_, i) => rupee(v) + i - within).some((n) => text.includes(rupees(n)));

const LABEL: Record<CostId, string> = { fixed: 'fixed costs', variable: 'materials and other variable costs', depreciation: 'depreciation', preliminary: 'preliminary expenses written off', tlInterest: 'term-loan interest', wcInterest: 'working-capital interest' };

/** A cost's months in a part year, against the first full year after it: 12 × the part year's ÷ the full year's. The new
 * term loan's interest, when the paper holds its schedule, is read on the schedule instead: the months, counted back from
 * the year's end, whose interest makes up the year's cost (on a loan repaid fast, the next year's interest is far lower
 * a month, and the first rule would count too many). */
export function costMonths(p: Paper, part: PaperYear, c: CostId): number | undefined {
  if (c === 'tlInterest' && part.tlByMonth?.length && part.tlNew !== undefined) return part.tlNew > 0 ? scheduleMonths(part.tlNew, part.tlByMonth) : undefined;
  const i = p.years.indexOf(part), full = p.years.slice(i + 1).find((y) => y.months === 12);
  if (!full || full.costs[c] <= 0 || part.costs[c] <= 0) return undefined;
  return (12 * part.costs[c]) / full.costs[c];
}

/** The months, from the year's end back, whose interest on the schedule makes up `cost`; past the schedule's months, at
 * their average a month. */
export function scheduleMonths(cost: number, byMonth: number[]): number {
  let left = cost, k = 0;
  for (let i = byMonth.length - 1; i >= 0 && left > 1e-9; i--) { const v = byMonth[i]; if (v <= 0) { k++; continue; } const t = Math.min(1, left / v); k += t; left -= t * v; }
  const sum = byMonth.reduce((s, v) => s + Math.max(0, v), 0);
  return left > 1e-9 && sum > 0 ? k + left / (sum / byMonth.length) : k;
}

/** The share of a move the hungriest full year needs, from the test year by year now and at the move: 0 when every full
 * year meets as it stands, endless when one is no nearer at the move. Undefined with no full year read. */
export function fullYearsNeed(m: PaperMove): number | undefined {
  const b = m.binds, full = (m.years ?? []).filter((y) => y.months === 12 && y.now !== undefined && y.then !== undefined);
  if (!b || !full.length) return undefined;
  let most = 0;
  for (const y of full) {
    const now = y.now as number, then = y.then as number, gap = b.at === 'least' ? b.level - now : now - b.level, gain = b.at === 'least' ? then - now : now - then;
    if (gap <= 0) continue;
    most = Math.max(most, gain > 0 ? gap / gain : Infinity);
  }
  return most;
}

export function ask(p: Paper, r: Rules = RULES): Question[] {
  const out: Question[] = [];
  const raise = (id: QuestionId, what: string, year?: string) => { const q = QUESTIONS.find((k) => k.id === id) as (typeof QUESTIONS)[number]; out.push({ id, n: q.n, title: q.title, ...(year ? { year } : {}), what }); };
  const decided = (q: string, f: Record<string, string>) => r.decided.find((d) => d.q === q && Object.entries(f).every(([k, v]) => (d as unknown as Record<string, string>)[k] === v));
  const part = p.years[0] && p.years[0].months < 12 ? p.years[0] : undefined;

  // 1. What binds.
  for (const m of p.moves) {
    const b = m.binds, set = b?.fy ? p.years.find((y) => y.fy === b.fy) : undefined;
    const named = m.named?.map((n) => p.years.find((y) => y.fy === n.fy)).find((y) => y && y.months < 12);
    if (set && set.months < 12) raise('binds', `${m.label}: ${fig(m, m.asks)} instead of ${fig(m, m.now)} is set by ${b?.label} in ${set.fy}, a year of ${set.months} months of sales (${ratio(b?.value)} against ${ratio(b?.level)} once put back).`, set.fy);
    else if (named) raise('binds', `${m.label}: ${fig(m, m.asks)} instead of ${fig(m, m.now)} is named as set in ${named.fy}, a year of ${named.months} months of sales.`, named.fy);
    else {
      const need = fullYearsNeed(m);
      if (need !== undefined && need < Infinity && (need === 0 || 1 / need >= r.binds.manyTimes)) raise('binds', need === 0
        ? `${m.label}: ${fig(m, m.asks)} instead of ${fig(m, m.now)}, yet every full year meets ${b?.label} as it stands.`
        : `${m.label}: ${fig(m, m.asks)} instead of ${fig(m, m.now)}; the hungriest full year meets ${b?.label} with ${Math.round(need * 1000) / 10}% of that move (${b?.label} in ${b?.fy ?? 'the binding year'} stands at ${ratio(b?.value)} once put back).`, b?.fy);
    }
  }

  // 2. A part year carries its own months.
  if (part) for (const c of COSTS) {
    if (c === 'variable') continue;
    const k = costMonths(p, part, c);
    if (k === undefined || !(k > part.months + r.months.overBy && k > part.months * r.months.overShare)) continue;
    const d = decided('months', { cost: c });
    if (!d) raise('months', `${part.fy} has ${part.months} months of sales and ₹${rupees(part.costs[c])} of ${LABEL[c]}: ${Math.round(k * 10) / 10} months of the first full year's.`, part.fy);
  }

  // 3. One kind of year, one treatment.
  for (const kind of ['first', 'last'] as const) {
    const read = p.tests.filter((t) => t[kind] !== undefined), rules = new Set(read.map((t) => t[kind] as Treatment));
    if (rules.size < 2) continue;
    const bare = read.filter((t) => !decided('kinds', { test: t.id, year: kind, rule: t[kind] as string }));
    if (bare.length) raise('kinds', `The ${kind === 'first' ? 'first part year of sales' : "loan's last part year"} is ${read.map((t) => `${t[kind]} by ${t.label}`).join('; ')}; no decision names ${bare.map((t) => t.label).join(', ')}.`);
  }

  // 4. As typed, as printed.
  const real = p.from === 'download';
  for (const f of p.facts) {
    if (f.kept !== undefined && f.kept !== f.typed) raise('typed', `${f.label}: typed ${f.typed}; the tool's own schedule holds ${f.kept}.`);
    else if (real && f.forms.length && f.maker === 'typed' && !f.forms.some((s) => p.text.includes(s))) raise('typed', `${f.label}: typed ${asTyped(f)}; the paper never prints it as typed (${f.forms.join(' or ')}).`);
  }

  // 5. The order of things.
  const due = p.dues.find((d) => !d.funded);
  if (due && p.start && !p.text.includes(monthWords(due.month))) raise('order', `${due.what === 'instalment' ? 'An instalment' : 'Interest'} of ₹${rupees(due.amount)} falls due in ${monthWords(due.month)}, before the first sale in ${monthWords(p.start)}, with no cost of the project carrying it and no line naming the month.`, due.fy);

  // 6. Books and tax apart.
  if (part && part.months < r.books.belowMonths) {
    const k = costMonths(p, part, 'depreciation');
    if (k !== undefined && k >= r.books.taxMonths * r.books.near && k > part.months + r.months.overBy && !decided('books', {})) raise('books', `${part.fy} has ${part.months} months of sales; its books' depreciation of ₹${rupees(part.costs.depreciation)} is ${Math.round(k * 10) / 10} months of the first full year's: the tax's half a year under 180 days, in the books' profit${part.taxDepreciation === undefined ? ', with no depreciation for the tax worked apart' : ''}.`, part.fy);
  }

  // 7. A suggestion reads what is on the paper.
  for (const m of p.moves) if (m.shown !== undefined && Math.abs(m.now - m.shown) > r.screen.near * Math.max(1, Math.abs(m.shown))) raise('screen', `${m.label}: the suggestion starts from ${fig(m, m.now)}; the paper shows ${fig(m, m.shown)}.`);

  // 8. Every figure names its maker.
  // An assumption is said when the paper prints its own words (SIM22b (c): a proprietor's only income, never printed).
  // A stated assumption stays on the page, never on a paper (Rahul, 14-12-2026, D-DOC-36): only what the tool or a slider made must be named.
  for (const f of p.facts) if (f.maker !== 'typed' && f.maker !== 'assumption' && !f.said) raise('maker', `${f.label}: ${asTyped(f)}, made by ${f.maker === 'slider' ? 'a slider on the page' : 'the tool'}; the paper does not say so.`);

  // 9. The project's return counts only the project's money (SIM22b (e), D-POL-17): the working capital the business
  // holds of its own, as the project's flows imply it (the margin at the first draw, then each year's cash available less
  // its flow), never below the gap's own floor, nil, or the gap itself when creditors exceed stock and debtors. Below it,
  // borrowing beyond the need is counted as the project's inflow.
  // A rupee, or a billionth of the largest figure added (PROVE2): at ₹21 lakh crore crore a double holds no figure closer
  // than ₹4, and ₹2 was raised.
  if (p.worth) {
    let own = p.worth.margin, said = false, size = 0;
    for (const f of p.worth.flows) {
      const y = p.years.find((k) => k.fy === f.fy);
      if (!y || y.available === undefined || !y.wc) break;
      own += y.available - f.amount; size = Math.max(size, Math.abs(y.available), Math.abs(f.amount));
      const beyond = Math.min(0, y.wc.gap) - own;
      if (beyond > r.worth.nearRupees + 1e-9 * size) { raise('worth', `In ${f.fy} the project's flow is ₹${rupees(f.amount)} against cash available of ₹${rupees(y.available)}: ₹${rupees(beyond)} of the bank's limit beyond the gap (stock and debtors less creditors, ₹${rupees(y.wc.gap)}) is counted as the project's own money.`, f.fy); said = true; break; }
    }
    const lastY = p.years[p.years.length - 1], beyondEnd = lastY?.wc ? Math.min(0, lastY.wc.gap) - (p.worth.end - p.worth.netBlock) : 0;
    if (!said && lastY?.wc && beyondEnd > r.worth.nearRupees + 1e-9 * Math.max(size, Math.abs(p.worth.end))) raise('worth', `The project's value at the end, ₹${rupees(p.worth.end)}, is ₹${rupees(beyondEnd)} below its net fixed assets and the gap's own floor: the bank's limit beyond the gap is deducted from the project's value.`, lastY.fy);
  }

  // 10. A working-capital limit far above the gap it funds (SIM22b (b)): the largest limit against the largest gap of any
  // full year. The limit is drawn in full (`wcUsed`, engine/data/report.json), so the rest sits as cash, paying interest.
  // The level is the report's own (`workingCapital.aboveGap`, D-POL-50): quiet once the paper prints the engine's sentence.
  const wcYears = p.years.filter((y) => y.months === 12 && y.wc), said = !!p.aboveGap && p.text.includes(p.aboveGap) && !!decided('limit', { rule: 'said' });
  if (wcYears.length && !said) {
    const most = wcYears.reduce((a, y) => ((y.wc as { gap: number }).gap > (a.wc as { gap: number }).gap ? y : a)), gap = (most.wc as { gap: number }).gap;
    const limit = Math.max(...wcYears.map((y) => (y.wc as { limit: number }).limit));
    if (limit > 0 && limit > REPORT.workingCapital.aboveGap.times * Math.max(0, gap) + 0.005) raise('limit', gap > 0
      ? `The working-capital limit, ₹${rupees(limit)}, is ${round2(limit / gap)} times the largest gap of any full year (stock and debtors less creditors, ₹${rupees(gap)} in ${most.fy}); drawn in full, the rest sits as cash, paying interest.`
      : `A working-capital limit of ₹${rupees(limit)}, with no gap to fund in any full year (creditors at least stock and debtors).`, most.fy);
  }

  // 11. One base for growth (SIM22b (d), CONVENTIONS Q6): fixed costs growing faster than the price, by more than the
  // points allowed, put one figure in today's rupees beside another that inflates.
  if (p.growth && p.growth.fixed - p.growth.price > r.growth.apartPts && !decided('growth', {})) raise('growth', `Fixed costs grow ${round2(p.growth.fixed)}% per year while the price a unit grows ${round2(p.growth.price)}%: the margin narrows every year by that choice alone.`);

  // 12. The profit the tax sees, bridged from the books (READ, 05-12-2026: ChatGPT's 6 on the Moradabad pack, raised in
  // the first reading too). Where the tax's depreciation differs from the books', a borrower's paper prints it, or the
  // profit taxed cannot be worked from what is printed. Asked of a download only: a generated paper's text is ours. The
  // paper prints its figures cast (row CAST, `engine/cast.ts`), so the figure may stand a few rupees from the engine's.
  const hidden = real ? p.years.find((y) => y.taxDepreciation !== undefined && Math.abs(y.taxDepreciation - y.costs.depreciation) > r.bridge.nearRupees && !printsNear(p.text, y.taxDepreciation)) : undefined;
  if (hidden) raise('bridge', `In ${hidden.fy} the tax's depreciation is ₹${rupees(hidden.taxDepreciation as number)} against the books' ₹${rupees(hidden.costs.depreciation)}; the paper never prints the tax's, so the profit it taxes has no working.`, hidden.fy);

  // 13. Printed parts add to their printed total (row CAST): each table cast as a lender casts it, in whole rupees, and the
  // figures one table carries to another (`engine/prove/footing.ts`). Asked of a download only, once a table, its first miss.
  if (real) {
    const misses = footings(p.text), seen = new Set<string>();
    for (const m of misses) {
      if (seen.has(m.table)) continue;
      seen.add(m.table);
      const n = misses.filter((k) => k.table === m.table).length;
      raise('casting', `${m.table}: ${m.row}${m.col ? ` in ${m.col}` : ''} prints ${rupees(m.printed)}; its printed parts make ${rupees(m.parts)}${n > 1 ? ` (and ${n - 1} more in this table)` : ''}.`, m.col && /^\d{4}-\d{2}$/.test(m.col) ? m.col : undefined);
    }
  }
  // 14. A proprietor's drawings (DRAW, D-POL-52): the owner lives on the business, so a paper that neither types what
  // the owner takes nor names drawings at all leaves every rupee of profit in the cash for the loan and in the net worth.
  if (p.proprietor && p.proprietor.drawingsMonth === undefined && !/drawings/i.test(p.text)) raise('drawings', 'The borrower is a proprietor whose living comes from the business. The report does not say what the owner draws per month, or that nothing is drawn, so the cash for the loan and the net worth are shown before drawings.');
  return out;
}
