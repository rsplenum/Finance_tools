/**
 * The answer's story (ANSWER2a, D-UX-415; Rahul, 04-12-2026: "go back to first principles"). One object holds what the
 * page says, in the order it says it: the borrower's four questions, each with its answer, the years as one picture and
 * the lender's tests as rows. The page, in Simple and Expert, only sets it down; no pass or fail, no sentence and
 * no order is decided in a component. Every figure is the engine's, through the model's `Preview` (rule 12): the ratios
 * are its texts, each pass or fail its `ok`, the room its break points. Nothing is worked here but which sentence fits.
 * No DOM: tests read it directly (`tests/dscr-answer.test.ts`).
 */
import { lakhCrore } from '../../../engine/util';
import type { PlanCell } from '../worked/answer/parts';
import type { YearRow } from '../worked/YearChart';
import { ratioText, type Preview } from './model';
import { barsOf, money, pastBarsOf, type OptionCard, type Reading } from './worked';
import { MEND as M, N, STORY, W } from './words';
import type { DscrMend } from './rounds';
import type { CauseView, MendHeadView } from '../worked/Mend';
import { rupees } from '../money';

/** A question and its answer: the heading of a block. `word` is the answer's one large word ("Yes."). */
export interface Told { q: string; a: string; word?: string }
/** One of the lender's tests: the engine's own texts and its own pass or fail. */
/** With no benchmark set, a row is the ratio alone: no `bench`, no `ok`. */
export interface TestRow { id: string; label: string; bench?: string; yours: string; ok?: boolean }
export interface Story {
  state: Reading['state'];
  /** The figures are in and no benchmark is set: the ratios are told, the verdict is not. */
  open?: true;
  can: Told & { word: string };
  /** Why, or why not: the sentence, the years as columns (the past years first), the lowest year's key and the tests. */
  why?: Told & {
    years: YearRow[]; low?: string; level?: number; levelText: string; notes: string[]; tests: TestRow[];
    /** ISCR (Rahul, 14-12-2026): the interest cover's lowest year and average, the ratio alone (no `bench`, no `ok`). */
    iscr?: { rows: TestRow[]; whole: boolean };
    key?: { fy: string; cash: string; due: string; gap?: { text: string; short: boolean } };
    /** The new loan's instalment and its interest in all, the engine's texts (`loanLine`); absent when the dues are typed. */
    loan?: { id: 'instalment' | 'total-interest'; label: string; value: string }[];
  };
  /** When it falls short: the ready plans, each a sentence, the profit it would take, or nothing the loan alone can do. */
  fix?: Told & { kind: 'plans' | 'profit' | 'none'; plans: PlanLine[] };
  /** The borrower's own figures, each changed where it stands: how much room when it carries, what else when it does not. */
  room?: Told & { tile?: { big: string; line: string }[] };
  paper: Told;
}

/** A ready plan as the page sets it down (POL3): a row of the plans' table, each figure the plan's own line, marked where it
 * differs from the loan as typed, and what it costs in interest against that loan; the shortest that works under it. */
export interface PlanLine { id: string; title: string; loan: PlanCell; own: PlanCell; over: PlanCell; each: PlanCell; extra: string; more?: string; least?: { line: string; use: string }; note?: string }

const S = STORY;

function planOf(o: OptionCard): PlanLine {
  const cell = (label: string): PlanCell => { const r = o.rows.find((x) => x.label === label); return { text: r?.now ?? '–', changed: Boolean(r?.was) }; };
  return { id: o.id, title: o.title, ...(o.more ? { more: o.more } : {}), extra: o.extra,
    loan: cell('The loan'), own: cell('Margin money'), over: cell('Tenure'), each: cell('Each instalment'),
    ...(o.least ? { least: { line: o.least.line, use: N.options.useLeast(o.least.term) } } : {}), ...(o.note ? { note: o.note } : {}),
    ...(o.bars?.length && o.level !== undefined ? { bars: o.bars, level: o.level } : {}) };
}

/** The years as one picture: the audited years as if the loan had run, then the years ahead, each with the engine's ratio. */
export function yearsOf(p: Preview, bench: string): YearRow[] {
  const mark = new Map((p.marks ?? []).map((m) => [m.fy, m]));
  const past: YearRow[] = pastBarsOf(p).map((b) => {
    const below = b.meets === false, note = [W.yearKind.proForma, b.actual && `${W.yearKind.actual} ${b.actual}`].filter(Boolean).join(' · ');
    return { key: `past-${b.fy}`, label: b.fy, cash: b.cash, due: b.service, cashText: b.cashText, dueText: b.serviceText, ratio: b.ratio, below,
      note: b.actual ? `(${b.actual})` : undefined, group: W.yearGroup.past,
      spoken: `${b.fy}, ${note}: ${N.chart.cash} ${rupees(b.cash)}, ${N.chart.service} ${rupees(b.service)}, DSCR ${b.ratio}${below ? `, ${N.years.below} ${bench}` : ''}` };
  });
  // With no benchmark there are no marks: the year's ratio is then the statement's own DSCR line, the engine's text.
  const own = p.statement?.lines.find((l) => l.id === 'dscr')?.values;
  return [...past, ...barsOf(p).map((b, i) => {
    const m = mark.get(b.fy), below = !!m && m.counted && !m.meets, ratio = m?.dscr ?? (own?.[i] || undefined);
    return { key: b.fy, label: b.fy, cash: b.cash, due: b.service, cashText: b.cashText, dueText: b.serviceText, ratio, below, part: !!b.part,
      note: b.part || undefined, ...(past.length ? { group: W.yearGroup.ahead } : {}),
      spoken: `${b.fy}${past.length ? `, ${W.yearKind.projected}` : ''}${b.part ? `, ${b.part}` : ''}: ${N.chart.cash} ${rupees(b.cash)}, ${N.chart.service} ${rupees(b.service)}${ratio ? `, DSCR ${ratio}` : ''}${below ? `, ${N.years.below} ${bench}` : ''}` };
  })];
}

/** The lender's tests as rows, each the engine's (`Preview.verdict.rows`): its text, its benchmark, its own pass or fail. */
/** Every figure is in and the statement stands, yet no benchmark is set: the engine gives the ratios and no verdict. */
const openOf = (p: Preview) => !p.blocked && !!p.statement && !p.verdict && p.average !== undefined && p.lowest !== undefined;

export function testsOf(p: Preview): TestRow[] {
  const T = S.why.tests;
  if (openOf(p)) return [{ id: 'minimum', label: T.minimum(p.lowestYear), yours: p.lowest! }, { id: 'average', label: T.average, yours: p.average! }];
  return (p.verdict?.rows ?? []).flatMap((x): TestRow[] => {
    const row: TestRow = { id: x.id, label: x.id === 'minimum' ? T.minimum(x.fy) : T.average, bench: x.targetText, yours: x.text, ok: x.ok };
    // The average without the last part year is the engine's second reading of the same test; its pass is the row's own.
    return x.without ? [row, { id: `${x.id}-without`, label: T.without(x.without.fy), bench: x.targetText, yours: x.without.text, ok: x.ok }] : [row];
  });
}

/** ISCR: the lowest year and the average, as the engine's texts; none until the engine works it. */
export function iscrOf(p: Preview): { iscr?: { rows: TestRow[]; whole: boolean } } {
  const x = p.lender?.iscr, T = S.why.tests;
  return x ? { iscr: { rows: [{ id: 'iscr-minimum', label: T.minimum(x.lowestYear), yours: x.lowest }, { id: 'iscr-average', label: T.average, yours: x.average }], whole: x.whole } } : {};
}

function whyOf(p: Preview, r: Reading, bench: string): Story['why'] {
  const open = openOf(p);
  if (!open && (r.state === 'wait' || !p.statement || !p.verdict)) return undefined;
  if (!p.statement) return undefined;
  const rows = p.verdict?.rows ?? [], low = rows.find((x) => x.id === 'minimum'), avg = rows.find((x) => x.id === 'average');
  const b = p.reach?.breaks, fy = b?.fy ?? low?.fy ?? p.lowestYear ?? '';
  const ok = r.state === 'carries';
  let a: string;
  if (open) a = S.why.ratios(p.average!, p.lowest!, p.lowestYear);
  else if (b?.short && !(low?.ok)) a = S.why.below(b.fy, b.headroom);
  else if (low && !low.ok) a = S.why.belowRatio(fy, low.text, low.targetText);
  else if (avg && !avg.ok) a = S.why.average(avg.text, avg.targetText);
  else if (!ok && p.one && p.one.by !== 'ahead') a = S.why.limit(N.pic.limits.by[p.one.by](''), lakhCrore(p.one.amount));
  else if (b && !b.short) a = S.why.above(b.fy, b.headroom);
  else if (low) a = S.why.aboveRatio(fy, low.text, low.targetText);
  else a = r.text;
  const years = yearsOf(p, bench), level = Number(bench);
  // The lowest year's own figures, in rupees, from the statement's lines; the gap is the engine's headroom.
  const at = p.statement.years.indexOf(fy), line = (id: string) => p.statement!.lines.find((l) => l.id === id)?.values[at];
  const cash = line('available'), due = line('service');
  const notes = [S.why.under, ...Object.entries(p.partYears ?? {}).map(([y, t]) => `${y}: ${t}.`.replace(/\.\.$/, '.')), ...(p.cashLine?.checked ? [p.cashLine.text] : [])];
  return {
    q: open ? S.why.stand : S.why.q(ok), a, years, ...(fy ? { low: fy } : {}), ...(Number.isFinite(level) && bench.trim() ? { level } : {}), levelText: bench, notes, tests: testsOf(p), ...iscrOf(p),
    ...(p.loanLine ? { loan: [
      { id: 'instalment' as const, label: /^EMI /.test(p.loanLine.instalment) ? S.why.loan.emi : S.why.loan.instalment, value: p.loanLine.instalment.replace(/^EMI /, '') },
      { id: 'total-interest' as const, label: S.why.loan.interest, value: p.loanLine.totalInterest }] } : {}),
    ...(at >= 0 && cash && due ? { key: { fy, cash, due, ...(b && b.fy === fy ? { gap: { text: rupees(Math.abs(b.n.headroom)), short: b.short } } : {}) } } : {}),
  };
}

function fixOf(p: Preview, r: Reading, options: OptionCard[]): Story['fix'] {
  if (r.state !== 'short' && r.state !== 'cannot') return undefined;
  if (options.length) return { kind: 'plans', q: S.fix.q, a: options.length === 1 ? S.fix.one : S.fix.some(options.length), plans: options.map(planOf) };
  const b = p.reach?.breaks;
  if (b?.pbdit?.way === 'rise') return { kind: 'profit', q: S.fix.takes, a: S.fix.profit(b.fy, b.pbdit.by, b.pbdit.pct), plans: [] };
  return { kind: 'none', q: S.fix.q, a: S.fix.none, plans: [] };
}

function roomOf(p: Preview, r: Reading): Story['room'] {
  if (r.state === 'wait') return undefined;
  if (r.state !== 'carries') return { q: S.room.else, a: S.room.any };
  // The whole answer, every test it is held to (ANSWER2b); the lowest year alone stays in the reach tiles.
  const w = p.reach?.answer;
  if (!w || (!w.pbdit && !w.rate)) return { q: S.room.else, a: S.room.any };
  const points = w.rate && 'points' in w.rate ? w.rate.points : undefined;
  return { q: S.room.q, a: S.room.holds(w.pbdit?.pct, w.pbdit?.gives, w.rate),
    tile: [...(w.pbdit ? [{ big: w.pbdit.pct, line: S.room.tile(w.pbdit.gives) }] : []),
      ...(points && w.rate && 'gives' in w.rate ? [{ big: points.replace(/ points?$/, ''), line: S.room.rateTile(w.rate.gives) }] : [])] };
}

/** The whole answer, for the page and every paper that tells it: what is asked, what is said, in this order. */
export function storyOf(p: Preview, r: Reading, options: OptionCard[], bench: string): Story {
  const h = r.hero, asked = h ? money(h.asked) : '';
  const open = openOf(p);
  const a = open ? S.can.open : !h ? (r.state === 'cannot' ? S.can.cannot : r.text)
    : h.tail === N.hero.asked ? S.can.carries(h.who, asked)
    : h.most !== undefined && h.signed ? S.can.weighed(h.who, h.lead, h.figure, h.most < h.asked ? '<' : '>', asked)
    : S.can.said(h.who, h.lead, h.figure, h.tail);
  const why = whyOf(p, r, bench), fix = fixOf(p, r, options), room = roomOf(p, r);
  return {
    state: r.state, ...(open ? { open } : {}), can: { q: S.can.q, word: S.can.word[r.state], a },
    ...(why ? { why } : {}), ...(fix ? { fix } : {}), ...(room ? { room } : {}),
    paper: { q: S.paper.q, a: open ? S.paper.open : r.state === 'wait' ? S.paper.wait : r.state === 'carries' ? S.paper.carries : S.paper.short },
  };
}

/** The check's head in words (MEND1b): the count from the tests the answer's table shows, the chart's bars, and the cause
 * of the weakest year with what reaches the benchmark: the profit the lowest year needs when the engine finds it (said
 * here once, in place of a line of its own), else the cash short. `years` (the answer's year by year, `yearsOf`): the
 * books' years as if the loan had run join the chart before the years ahead, each kind said once above its run, so the
 * chart is the answer's one year by year (MEND1c); their ratios are the engine's text. */
export function mendViewOf(m: DscrMend, tests: TestRow[], b: NonNullable<Preview['reach']>['breaks'], years: YearRow[] = []): MendHeadView {
  const read = tests.filter((t) => t.ok !== undefined), missed = read.filter((t) => t.ok === false).length, c = m.cause;
  const level = m.level.toFixed(2);
  const C = M.cause, rise = c && b?.fy === c.fy && b.pbdit?.way === 'rise' ? b.pbdit : undefined;
  const cause: CauseView | undefined = c && {
    head: C.head(c.fy),
    rows: [{ label: C.cash, value: rupees(c.available) }, { label: C.service, value: rupees(c.service) },
      ...(c.kind === 'running' ? [{ label: C.running, value: rupees(c.running) }] : []),
      ...(c.kind === 'heavy' ? [{ label: C.average, value: rupees(c.serviceAverage) }] : []),
      ...(c.kind === 'falls' && c.before ? [{ label: C.before(c.before.fy), value: rupees(c.before.available) }] : []),
      { label: C.times, value: ratioText(c.dscr, m.level), bad: true }, { label: C.level, value: `${level} or more` }],
    short: rise ? { label: M.profit, value: rupees(b?.n.pbdit) } : { label: M.cash, value: rupees(c.short) },
    ...(rise?.pct ? { note: M.profitPct(rise.pct) } : {}),
    why: c.kind === 'thin' ? C.why.thin(c.available < c.service) : C.why[c.kind],
  };
  const past = years.filter((y) => y.key.startsWith('past-') && y.ratio !== undefined && Number.isFinite(Number(y.ratio)));
  const ahead = m.bars.map((x) => years.find((y) => !y.key.startsWith('past-') && y.label === x.fy));
  const cols = past.length && ahead.every(Boolean)
    ? [...past.map((y) => ({ key: y.key, spoken: y.spoken, group: y.group, past: true })), ...ahead.map((y) => ({ key: y!.key, spoken: y!.spoken, group: y!.group }))] : undefined;
  const bars = cols ? [...past.map((y) => ({ fy: y.label, dscr: Number(y.ratio), short: 0, months: 12 })), ...m.bars] : m.bars;
  return { count: M.count(missed, read.length), bars, level: m.level, text: (n) => ratioText(n, m.level), ...(cols ? { cols } : {}), ...(cause ? { cause } : {}) };
}
