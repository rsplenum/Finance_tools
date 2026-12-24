/**
 * The DSCR's desk (REV43e, Rahul's UX-43d.2: "the sliders and ratios" as on the project report): the loan, the
 * instalments and the year's profit as upright levers on the shared desk, the score under them, every figure the
 * engine's (engine/dscr-plan.ts through levers.ts). From the figures as typed; nothing changes until "Use these changes",
 * which writes the loan and the instalments, never the profit (this year's actual figure, MV5).
 */
import { useMemo, useState } from 'preact/hooks';
import { BUTTON, FILLED, HINT } from '../fields';
import { Desk, DeskFold, Score, type DeskLever } from '../MakeItWork';
import { DSCR_AS_TYPED, applyDscrPlan, dscrBoardOf, dscrPlanOf, sameDscrLevers, type DscrLeverId, type DscrLevers } from './levers';
import type { State } from './model';

const NAME: Record<DscrLeverId, string> = { cut: 'Loan', more: 'EMIs', profit: 'Profit' };
const DOWN = new Set<DscrLeverId>(['cut']), MONEY = new Set<DscrLeverId>(['cut', 'profit']);

export function DscrTune({ s, change }: { s: State; change: (f: (x: State) => State) => void }) {
  const base = useMemo(() => JSON.stringify(s), [s]);
  // The levers stand on the figures they were moved on; a figure changed under them starts them again as typed.
  const [at, setAt] = useState<{ on: string; lv: DscrLevers }>();
  const [open, setOpen] = useState(false);
  const lv = at?.on === base ? at.lv : DSCR_AS_TYPED;
  const plan = useMemo(() => (open ? dscrPlanOf(s) : undefined), [open, base]);
  const b = useMemo(() => (plan ? dscrBoardOf(plan, lv) : undefined), [plan, lv]);
  const move = (id: DscrLeverId, n: number) => setAt({ on: base, lv: { ...lv, [id]: n } });
  const group = (by: 'borrower' | 'lender'): DeskLever[] => !plan || !b ? [] : plan.cards.filter((c) => c.by === by).map((c) => ({
    id: c.id, head: c.head, short: NAME[c.id], m: b.moves[c.id], value: lv[c.id], set: (n: number) => move(c.id, n), down: DOWN.has(c.id), step: MONEY.has(c.id) ? 1000 : 1 }));
  const writes = lv.cut > 0 || lv.more > 0;
  return <DeskFold testid="dscr-tune" title="Try your own changes" sub="Move the loan, its term and the profit, and watch the DSCR." open={open} onToggle={setOpen}>
    {plan && b && <>
      <p class={HINT}>Each slider moves one figure, from your figures as they stand. Nothing changes until you use them; the profit is only shown, never written.</p>
      <Desk testid="dscr-dock" pre="dscr" head="Slide up for more, down for less."
        groups={[{ id: 'borrower', name: 'Yours to change', levers: group('borrower') }, { id: 'lender', name: 'If the lender agrees', levers: group('lender') }]} />
      <Score pre="dscr" checks={b.checks} line={b.line} ok={b.works} />
      {b.steps.length > 0 && <ol data-testid="dscr-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
      <p data-testid="dscr-plan-limits" class={HINT}>{plan.limits}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        {writes && <button type="button" data-testid="dscr-plan-use" class={FILLED} onClick={() => { change((x) => applyDscrPlan(x, lv).s); setOpen(false); }}>Use these changes</button>}
        {!sameDscrLevers(lv, DSCR_AS_TYPED) && <button type="button" data-testid="dscr-plan-back" class={BUTTON} onClick={() => setAt(undefined)}>Back to your figures</button>}
      </div>
    </>}
    {open && !plan && <p class={HINT}>The sliders need every figure of the loan and the years first.</p>}
  </DeskFold>;
}
