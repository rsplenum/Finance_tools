/**
 * What a credit officer reads first on a DSCR statement and in the notepad's At a glance (DESK-DSCR): the lowest year, the
 * average, the ISCR and the maximum eligible loan; the loan beside the DSCR it gives alone and with every other debt; the
 * benchmarks; and each year's cash against its debt service with the DSCR over it. Drawn once, here, so the screen, a trial
 * on the cockpit and page 2 of the PDF are the same blocks (`glancePart`). Every figure is a view's, none is worked here.
 */
import { rs } from '../../../engine/util';
import type { Block, Cell, Chart, KeyFigure, Row, Test } from '../doc/doc';
import type { GlanceDscr } from '../doc/glance';
import { chartFigure, chartHead, chartScale, whole } from '../money';
import type { LenderLine, Preview } from './model';
import { W } from './words';
import { barsOf } from './worked';

const G = W.glance;
const bare = (t: string) => t.replace(/^(−?)₹ ?/, '$1');
const amount = (text: string, value: number): Cell => ({ text: bare(text), figure: { value, kind: 'amount', decimals: 0 } });
const ratio = (text: string, value: number | undefined): Cell => (value === undefined || !Number.isFinite(value) ? { text } : { text, figure: { value, kind: 'ratio', decimals: (text.split('.')[1] ?? '').length } });

/** The benchmark each figure is read against, as the paper writes it ("Benchmark 1.25"). */
export interface GlanceLevels { average: { text: string; n: number; figure: string }; lowest: { text: string; n: number; figure: string } }

/** The average the benchmark is read against: without a last part year that lifts it, as the cockpit's own box shows it (UX-99.8). With no benchmark typed there is no verdict to read it from: the case's own two averages say it. */
export const testedOf = (p: Preview) => { const r = p.verdict?.rows?.find((x) => x.id === 'average'), w = r?.without;
  if (r) return w && w.value < r.value ? w : undefined;
  const a = p.reach?.averages, all = a?.find((x) => x.id === 'all'), last = a?.find((x) => x.id === 'last');
  return all && last?.fy && last.n < all.n ? { fy: last.fy, text: last.value, value: last.n } : undefined;
};

/** The four figures of the page: a part year's effect on the average is said under it, never left to the reader. */
export function glanceFigures(p: Preview, l: GlanceLevels): KeyFigure[] {
  if (p.average === undefined || p.lowest === undefined) return [];
  const tested = testedOf(p), i = p.lender?.iscr, o = p.one;
  return [
    { label: G.lowest, value: p.lowest, level: l.lowest.text, note: `in ${p.lowestYear}` },
    tested ? { label: G.average, value: tested.text, level: l.average.text, note: G.without(tested.fy, p.average) } : { label: G.average, value: p.average, level: l.average.text, note: G.counted },
    ...(i ? [{ label: G.iscr, value: i.lowest, note: G.iscrNote(i.lowestYear, i.average) }] : []),
    ...(o?.limits.length ? [{ label: G.most, value: rs(o.amount), ...(o.asked !== undefined ? { note: G.sought(rs(o.asked)) } : {}) }] : []),
  ];
}

/** The loan and what it asks of the cash, beside the DSCR on each footing: the loan alone, every term loan, every borrowing. */
export function glanceSide(p: Preview): Block[] {
  const st = p.statement, total = (id: string) => st?.lines.find((x) => x.id === id)?.total, a = total('available'), b = total('service'), sch = p.schedule;
  if (!st || p.average === undefined || p.lowest === undefined) return [];
  const sums: Row[] = [
    ...(sch ? [{ cells: [{ text: G.loan }, amount(sch.loan, sch.n.loan)] }, { cells: [{ text: G.interest }, amount(sch.total.interest, sch.n.interest)] }] : []),
    ...(a?.n !== undefined && b?.n !== undefined ? [{ cells: [{ text: G.cash }, amount(a.text, a.n)] }, { cells: [{ text: G.service }, amount(b.text, b.n)] }] : []),
  ];
  const line = (x: LenderLine, label: unknown = x.label): Row => ({ cells: [{ text: typeof label === 'string' ? label : x.label }, ratio(x.lowest, x.n.lowest), ratio(x.without ? x.without.average : x.average, x.without ? x.n.without : x.n.average)] });
  const s = p.stack, dscr = st.lines.find((x) => x.id === 'dscr'), low = p.lowestYear ? dscr?.n?.[st.years.indexOf(p.lowestYear)] : undefined;
  // The average a benchmark is read against (D-POL-25): on the row itself, or on a row of its own under "All years counted", so a
  // stressed row never stands above it.
  const tested = testedOf(p), byYears = !s?.alone && !p.lender?.all;
  const on: Row = { cells: [{ text: s?.alone ? W.stack.terms : p.lender?.all ? W.stack.one : G.asEntered }, ratio(p.lowest, low), tested && !byYears ? ratio(tested.text, tested.value) : ratio(p.average, dscr?.total?.n)] };
  const footing: Row[] = [
    ...(s?.alone ? [line(s.alone, W.stack.alone)] : []), on,
    ...(tested && byYears ? [{ cells: [{ text: G.withoutRow(tested.fy) }, p.lowestYear === tested.fy ? { text: '' } : ratio(p.lowest, low), ratio(tested.text, tested.value)] }] : []),
    ...(p.lender?.all ? [line(p.lender.all, W.stack.all)] : []),
    ...(s?.full?.parts.length ? [{ cells: [{ text: G.fullRow }, s.full.parts.includes(p.lowestYear ?? '') ? { text: '' } : ratio(p.lowest, low), ratio(s.full.average, s.full.n)] }] : []),
  ];
  if (!sums.length) return [];
  // The two tables stand line for line: a loan with no other debt beside it shows what a harder year does to its DSCR.
  const stress = [...(p.lender?.rate ?? []).slice(-1), ...(s?.shocks ?? [])].slice(0, Math.max(0, sums.length - footing.length));
  footing.push(...stress.map(line));
  return [
    { kind: 'side', split: 2, ...(footing.length === sums.length ? { level: true } : {}), plain: [
      { kind: 'heading', text: sch ? G.summary : G.totals },
      { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Rupees' }], rows: sums } },
      { kind: 'heading', text: s?.alone || p.lender?.all ? G.against : stress.length ? G.stressed : G.reading },
      { kind: 'table', table: { columns: [{ label: 'DSCR' }, { label: 'Minimum' }, { label: 'Average' }], rows: footing } },
    ] },
    ...(tested && (!byYears || stress.length) ? [{ kind: 'text', small: true, text: byYears ? G.stressWithout(tested.fy) : G.averageWithout(tested.fy) } as Block] : []),
    ...(s?.full?.parts.length ? [{ kind: 'text', small: true, text: G.partYears(s.full.parts) } as Block] : []),
  ];
}

/** The benchmarks, a line each: both DSCRs, and the loan sought against the most the cash allows. */
export function glanceTests(p: Preview, dscr: Test[]): Block[] {
  const o = p.one, fits = o?.asked !== undefined && o.limits.length ? o.asked <= o.amount : undefined;
  const items: Test[] = [...dscr, ...(fits === undefined ? [] : [{ label: G.loan, value: rs(o!.asked!), target: `≤ ${rs(o!.amount)}`, ok: fits, word: fits ? 'Meets' : 'Falls short' }])];
  return dscr.length ? [{ kind: 'tests', rows: true, title: 'Benchmarks', figureName: 'Figure', targetName: 'Benchmark', items }] : [];
}

/** At every tenure, upright (Rahul, 27-12-2026, UX-99.4): each projected year's cash and debt service as one bar, the DSCR on top, the cash the benchmark needs marked on it. */
export function glanceYears(p: Preview, l: GlanceLevels): Block[] {
  const st = p.statement, dscr = st?.lines.find((x) => x.id === 'dscr'), bars = barsOf(p);
  if (!st || !bars.length || p.average === undefined) return [];
  const sg = chartScale(bars.flatMap((b) => [b.cash, b.service])), below = (fy: string) => p.marks?.some((m) => m.fy === fy && m.counted && !m.meets) === true;
  const rows: GlanceDscr['rows'] = bars.map((b) => {
    const i = st.years.indexOf(b.fy), r = dscr?.values[i];
    return { label: b.fy, cash: b.cash, due: b.service, cashText: chartFigure(b.cash, sg), dueText: chartFigure(b.service, sg), ...(r && st.counted[i] && dscr?.n?.[i] !== undefined ? { ratio: r } : { note: 'not counted' }), ...(below(b.fy) ? { tight: true } : {}) };
  });
  const d: GlanceDscr = {
    title: G.chart, unit: chartHead(sg), names: { cash: 'Cash available', due: 'Debt service', ratio: 'DSCR on top', level: G.level(l.lowest.figure), tight: 'Below the benchmark' }, level: l.lowest.n, rows,
    spoken: `${G.chart}. ${bars.map((b, i) => `${b.fy}: cash available ${whole(b.cash)}, debt service ${whole(b.service)}, ${rows[i].ratio ? `DSCR ${rows[i].ratio}` : 'not counted'}`).join('; ')}`,
  };
  return [{ kind: 'glance', glance: { unit: d.unit!, tall: true, dscr: d, spoken: d.spoken! }, plain: [], drawn: true }];
}
