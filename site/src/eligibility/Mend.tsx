/**
 * Make it work, on the eligibility (MEND1c; the DSCR's and the report's check carried, D-UX-438): when the loan wanted
 * misses a limit, the count of limits missed, the cause drawn (the room each stretch of the loan's months leaves against
 * the EMI, the short dashed to the line), one line on the tightest stretch in FOIR words and what drives it, then the
 * locks and the plans, least change first. Every figure is the engine's (`engine/mend-elig.ts`, which runs the
 * eligibility again for each plan); this file words and draws them.
 */
import { useState } from 'preact/hooks';
import { rs } from '../../../engine/util';
import { ELIG_LOCK_IDS, eligPlansLeft, type EligCause, type EligLockId, type EligMend, type EligPlan, type EligPlanId } from '../../../engine/mend-elig';
import type { WayId } from '../../../engine/eligibility';
import { Cause, Locks, type CauseView } from '../worked/Mend';
import { Plans, type Plan } from '../worked/answer/parts';
import { WAY_NAME, paysDown, pct, span } from './words';

/** The tightest stretch as rows, every figure the engine's. */
export function eligCause(c: EligCause): CauseView {
  const C = MEND_E.cause, foir = c.foirNeeded !== undefined && c.foirAllowed !== undefined;
  return {
    head: C.head(MEND_E.period(c.from, c.to)),
    rows: [
      { label: C.income, value: rs(c.income) },
      ...(c.kind === 'exit' && c.before ? [{ label: C.before, value: rs(c.before.income) }] : []),
      ...(c.running > 0 ? [{ label: C.running, value: rs(c.running) }] : []),
      { label: C.emi, value: rs(c.emi) },
      ...(foir ? [{ label: C.takes, value: pct(c.foirNeeded!), bad: true }, { label: C.allows, value: pct(c.foirAllowed!) }] : []),
    ],
    short: { label: C.short, value: rs(c.short) },
    ...((foir ? C.why[c.kind] : C.none) ? { why: (foir ? C.why[c.kind] : C.none)! } : {}),
  };
}

export const MEND_E = {
  title: 'Ways to meet the benchmark',
  count: (missed: number, read: number, names: string) => `${missed} of ${read} ${read === 1 ? 'limit' : 'limits'} missed: ${names}.`,
  limit: { income: 'what your income supports', property: 'what the property allows' },
  chart: 'Surplus for the EMI, month by month',
  line: (emi: string) => `the EMI, ${emi}`,
  period: (from: number, to: number) => (from === to ? `month ${from}` : (from - 1) % 12 === 0 && to % 12 === 0
    ? (to - from === 11 ? `year ${to / 12}` : `years ${(from - 1) / 12 + 1} to ${to / 12}`) : `months ${from} to ${to}`),
  /** The cause as a ledger (UX-41.1: never an equation in a sentence): a figure a row, the short under a rule. */
  cause: {
    head: (period: string) => `${period.replace(/^./, (x) => x.toUpperCase())}, the months with the lowest surplus`,
    income: 'In-hand income, a month', before: 'In-hand income before, a month', running: 'Your existing EMIs, a month',
    emi: 'The new EMI', takes: 'The EMIs would take of it', allows: 'The lender allows', short: 'Short of the EMI, a month',
    none: 'No income is counted in these months.',
    why: { running: 'Your existing EMIs use up that surplus. Without them, the loan would be within your limit.', exit: 'The income counted falls in these months.', thin: undefined },
  },
  property: 'The loan is above what the property’s value allows, so a longer tenure or another repayment plan will not raise it.',
  locks: { money: 'I cannot contribute more', terms: 'Loan terms stay as applied for' } satisfies Record<EligLockId, string>,
  plans: (n: number) => (n === 1 ? 'This one works.' : `Any of these ${n === 2 ? 'two' : 'three'} works, smallest change first.`),
  none: 'With both held, no plan here makes it work. Change your case instead:',
  head: { plan: 'Plan', loan: 'The loan', own: 'Down payment', over: 'Tenure', each: 'First EMI', extra: 'Total interest', caption: 'Plans that work' },
  use: 'Use this',
  title_: { way: (id: WayId) => `Another repayment option: ${WAY_NAME[id]}`, longer: 'Longer tenure', smaller: 'Pay a larger down payment' },
  /** A loan on a property already owned, or on its rent, buys nothing: no down payment to speak of (UX-82.2). */
  owned: { own: 'Margin', smaller: 'Take a smaller loan' },
};

/** The room each stretch leaves, as columns as wide as their months, against the EMI's line; a short dashed to it. */
export function RoomBars({ m }: { m: EligMend }) {
  const emi = m.bars[0]?.emi ?? 0, top = Math.max(emi, ...m.bars.map((b) => b.room)) * 1.12 || 1;
  const h = (n: number) => `${(Math.max(0, n) / top) * 100}%`;
  const said = m.bars.map((b) => `${MEND_E.period(b.from, b.to)}: surplus ${rs(b.room)}${b.short > 0 ? `, ${rs(b.short)} short` : ''}`).join('; ');
  return <figure data-testid="elig-mend-chart" class="m-0 mt-4 max-w-xl">
    <figcaption class="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
      <span class="font-medium text-ink">{MEND_E.chart}</span>
      <span class="text-ink-muted"><span aria-hidden="true" class="mr-1.5 inline-block w-4 border-t border-ink align-middle" />{MEND_E.line(rs(emi))}</span>
    </figcaption>
    <div role="img" aria-label={`${MEND_E.chart}, against ${MEND_E.line(rs(emi))}: ${said}.`} class="h-40 pt-5"><div class="relative flex h-full items-end gap-1.5">
      {m.bars.map((b) => {
        const miss = b.short > 0;
        return <div key={b.from} class="relative h-full min-w-12" style={{ flexGrow: b.to - b.from + 1, flexBasis: 0 }}>
          {miss && <div aria-hidden="true" class="absolute inset-x-0 border-2 border-b-0 border-dashed border-bad" style={{ bottom: h(b.room), top: `${100 - (emi / top) * 100}%` }} />}
          <div aria-hidden="true" class={`absolute inset-x-0 bottom-0 border-t-2 ${miss ? 'border-bad bg-bad/10' : 'border-ink bg-ink/8'}`} style={{ height: h(b.room) }} />
          <span aria-hidden="true" class={`absolute inset-x-0 text-center text-xs font-medium num ${miss ? 'text-bad' : 'text-ink'}`} style={{ bottom: `calc(${(Math.max(Math.max(0, b.room), miss ? emi : 0) / top) * 100}% + 4px)` }}>{rs(b.room)}</span>
        </div>;
      })}
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 border-t border-ink" style={{ bottom: h(emi) }} />
    </div></div>
    <div aria-hidden="true" class="mt-1 flex gap-1.5">
      {m.bars.map((b) => <span key={b.from} class={`min-w-12 text-center text-xs num ${b.short > 0 ? 'font-medium text-bad' : 'text-ink-muted'}`} style={{ flexGrow: b.to - b.from + 1, flexBasis: 0 }}>{MEND_E.period(b.from, b.to).replace(/^./, (x) => x.toUpperCase())}</span>)}
    </div>
  </figure>;
}

/** The check, under the answer, when the loan wanted misses a limit. `onUse` applies a plan; `rest` the questions that can
 * still close the gap (another applicant, a running loan closed), said after the plans. */
export function EligCheck({ m, wanted, loan, onUse, rest }: { m: EligMend; wanted: number; loan?: string; onUse: (p: EligPlan) => void; rest?: preact.ComponentChildren }) {
  const [locks, setLocks] = useState<EligLockId[]>([]);
  const left = eligPlansLeft(m.plans, locks), c = m.cause;
  const cell = (text: string, changed: boolean) => ({ text, changed });
  const down = paysDown(loan), head = down ? MEND_E.head : { ...MEND_E.head, own: MEND_E.owned.own };
  const rows: Plan[] = left.map((p) => ({
    id: p.id, title: p.id === 'way' && p.way ? MEND_E.title_.way(p.way) : p.id === 'smaller' && !down ? MEND_E.owned.smaller : MEND_E.title_[p.id as Exclude<EligPlanId, 'way'>],
    loan: cell(rs(p.amount), p.amount !== wanted), own: cell(p.own ? rs(p.own) : 'None', p.own > 0), over: cell(span(p.months), p.id !== 'smaller'),
    each: cell(`${rs(p.first)} a month`, true), extra: rs(p.interest),
  }));
  return <div data-testid="elig-mend" class="mt-2">
    <p data-testid="elig-mend-count" class="text-base font-medium text-ink">{MEND_E.count(m.misses.length, m.read, m.misses.map((x) => MEND_E.limit[x]).join(' and '))}</p>
    {/* GFX1: one stretch drew one box against one line, the table under it saying the same; the columns earn their place only when stretches differ. */}
    {m.misses.includes('income') && m.bars.length > 1 && <RoomBars m={m} />}
    {c && <div class="mt-3"><Cause c={eligCause(c)} id="elig" /></div>}
    {m.misses.includes('property') && <p data-testid="elig-mend-property" class="mt-3 max-w-prose text-sm text-ink">{MEND_E.property}</p>}
    {m.plans.length > 0 && <Locks id="elig" words={MEND_E.locks} on={locks} set={(l) => setLocks(ELIG_LOCK_IDS.filter((x) => l.includes(x)))} />}
    {rows.length > 0 && <p class="mt-4 text-sm text-ink-muted">{MEND_E.plans(rows.length)}</p>}
    {rows.length > 0 && <Plans plans={rows} use={MEND_E.use} head={head} onUse={(id) => { const p = left.find((x) => x.id === id); if (p) onUse(p); }} />}
    {m.plans.length > 0 && !rows.length && <p data-testid="elig-mend-none" class="mt-4 text-sm text-ink">{MEND_E.none}</p>}
    {rest}
  </div>;
}
