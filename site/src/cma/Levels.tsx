/**
 * The CMA against a lender's levels (D-UX-51) and "Make it viable" (D-UX-52, MV4, D-UX-56): each ratio as a bar in its
 * worse year of the estimate and the projection; then, on a tap, each lever alone and the engine's plan as sliders, the
 * borrower's first and the lender's last. The sliders change nothing in the columns until "Use this plan". Figures:
 * engine/cma-plan.ts only, via levers.ts.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Benchmarks, Checks, Lever } from '../Board';
import { Desk, Score } from '../MakeItWork';
import { BUTTON, FILLED, HINT, LINK_BUTTON, TextField, keepYears } from '../fields';
import { amountOf, tidyAmount, type CmaState } from './model';
import { misread } from '../words';
import {
  CMA_AS_TYPED, cmaBoardOf, cmaPlanOf, cmaViableOf, levelsOf, sameCmaLevers,
  type CmaLeverId, type CmaLevers, type CmaPlanView,
} from './levers';
import { benchmarkFields, withBenchmark, type ViableView } from '../board-model';

type Update = (f: (s: CmaState) => CmaState) => void;
const MUTED = 'text-ink-muted';
// The desk's two-word names (REV43d, as the report's dock, UX-43c.3): the promoters' loans are "Quasi capital" by Rahul's word (UX-63.3, in place of REV43d's "Self loan").
const DOCK_NAME: Record<CmaLeverId, string> = { quasi: 'Quasi capital', capital: 'Own capital', sales: 'Sales', collateral: 'Colla\u00adteral', months: 'Longer tenure' };
const MONEY = new Set<CmaLeverId>(['capital', 'collateral']);

export function Levels({ s, update, use, rows = true }: { s: CmaState; update: Update; use: (l: CmaLevers) => void;
  /** The ratio rows; off once they are in At a glance under the line (GLANCE2), leaving the benchmarks to change and Make it viable. */
  rows?: boolean }) {
  const lv = useMemo(() => levelsOf(s), [s]);
  if (!lv) return null;
  // Under the answer's sheet in its panel, on the page itself: a second sheet arriving with its shadow read as a sudden
  // dark smudge (UX8, D-UX-106).
  return <div data-testid="cma-levels" class={rows ? 'mt-4' : ''}>
    {!rows && lv.checks && <>
      <h3 data-testid="cma-work-h" class="text-sub text-ink">Make it work</h3>
    </>}
    {lv.ask && <p data-testid="cma-levels-ask" class="text-sm text-warn">{lv.ask}</p>}
    {lv.checks && <div data-testid="cma-checks">
      {lv.benchmarks && <p data-testid="cma-benchmarks-note" class="mt-1 text-sm text-warn">{lv.benchmarks}</p>}
      {rows && <Checks checks={lv.checks} pre="cma" />}
      <Benchmarks pre="cma" fields={benchmarkFields(s.loanCase || undefined, s.benchmarks)} reset={() => update((t) => ({ ...t, benchmarks: undefined }))}
        set={(id, t) => update((u) => ({ ...u, benchmarks: withBenchmark(u.benchmarks, id, t) }))} />
    </div>}
    {lv.collateralNote && <p data-testid="cma-collateral-note" class={`mt-1 ${HINT}`}>{lv.collateralNote}</p>}
    {lv.checks && <Viable s={s} misses={!!lv.misses} update={update} use={use} />}
  </div>;
}

/** "Make it viable", worked on a tap since it runs the whole CMA many times; any figure changed closes it, and the
 * promoters' most works the plan again. */
function Viable({ s, misses, update, use }: { s: CmaState; misses: boolean; update: Update; use: (l: CmaLevers) => void }) {
  const [worked, setV] = useState<{ on: string; v: ViableView | undefined }>();
  const [planned, setPlan] = useState<{ on: string; plan: CmaPlanView | undefined }>();
  const [lv, setLv] = useState<CmaLevers>(CMA_AS_TYPED);
  const [touched, setTouched] = useState<CmaLeverId[]>([]);
  const base = useMemo(() => JSON.stringify({ ...s, promotersMost: '', doc: undefined }), [s]);
  // Read at render, not reset in an effect after paint, which could undo a tap made just after a figure changed (UX6).
  const open = worked?.on === base, v = open ? worked.v : undefined, plan = planned?.on === base ? planned.plan : undefined;
  const replan = (ids: CmaLeverId[], at: CmaLevers) => {
    const q = cmaPlanOf(s, Object.fromEntries(ids.map((id) => [id, at[id]])));
    setPlan({ on: base, plan: q }); setTouched(ids); if (q) setLv(q.levers);
  };
  useEffect(() => { if (plan) replan(touched, lv); }, [s.promotersMost]);
  const b = useMemo(() => (plan ? cmaBoardOf(plan, lv, s) : undefined), [plan, lv]);
  const move = (id: CmaLeverId, n: number) => { setLv((l) => ({ ...l, [id]: n })); if (!touched.includes(id)) setTouched([...touched, id]); };
  const group = (by: 'borrower' | 'lender', title: string) => {
    const ls = v?.lines.filter((l) => l.by === by) ?? [];
    return ls.length > 0 && <>
      <h4 class="mt-4 text-base font-semibold text-ink">{title}</h4>
      <ul class="mt-1 space-y-2">{ls.map((l) => <Lever key={l.id} l={l} pre="cma" />)}</ul>
    </>;
  };
  // The levers on one desk, as the report's (REV43d): the borrower's under "Yours to change", the lender's under "If the
  // lender agrees", each with the figure it sets above it, worked by the engine (BoardMove.fig).
  const desk = () => {
    if (!plan || !b) return false;
    const group = (by: 'borrower' | 'lender') => plan.cards.filter((c) => c.by === by).map((c) => ({ id: c.id, head: c.head, short: DOCK_NAME[c.id],
      m: b.moves[c.id], value: lv[c.id], set: (n: number) => move(c.id, n), step: MONEY.has(c.id) ? 1000 : 1 }));
    const yours = group('borrower'), theirs = group('lender');
    return yours.length + theirs.length > 0 && <Desk testid="cma-dock" pre="cma" head="Slide up for more, down for less."
      groups={[{ id: 'borrower', name: 'Yours to change', levers: yours }, { id: 'lender', name: 'If the lender agrees', levers: theirs }]} />;
  };
  // The fewest months beside the whole years, while the slider stands where the plan put it (D-POL-24).
  const least = plan?.least && lv.months === plan.levers.months ? plan.least : undefined;
  const bad = !!s.promotersMost.trim() && amountOf(s.promotersMost) === undefined;
  return <>
    {/* The button stays and closes what it opened (the owner, 01-11-2026: it disappeared after clicking). */}
    <button type="button" id="cma-viable" data-testid="cma-viable" aria-expanded={open} class={`mt-2 ${BUTTON}`} onClick={() => {
      if (open) { setV(undefined); setPlan(undefined); return; }
      setV({ on: base, v: cmaViableOf(s) }); if (misses) replan([], CMA_AS_TYPED);
    }}>
      {open ? 'Close' : misses ? 'Make it viable' : 'Sensitivity to sales'}</button>
    {v && !plan && <div data-testid="cma-viable-box" tabIndex={-1} class="mt-2">
      <p class="font-medium text-ink">{v.title}</p>
      {group('borrower', v.meets ? 'Headroom' : 'Your changes')}
      {group('lender', 'The lender’s, if it agrees')}
      <p class={`mt-2 ${HINT}`}>{v.foot}</p>
    </div>}
    {v && plan && b && <div data-testid="cma-plan" tabIndex={-1} class="mt-6 border-t-2 border-ink pt-4">
      <h3 class="text-sub text-ink">The plan: the levers together</h3>
      <p class={HINT}>The suggested plan lists the changes you control first and the ones the lender must agree to last. The sliders change none of the figures above until you use the plan.</p>
      <TextField id="fld-cma-promotersMost" class="mt-3" label="Maximum capital the promoters can bring in, if known" hint="Without it, no further capital from them is assumed."
        unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad}
        said={bad ? misread.amount('the promoters’ maximum capital', '10,00,000 or 10 L') : undefined} onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
      {desk()}
      {least && <div class="mt-2 flex flex-wrap items-center gap-x-3">
        <p data-testid="cma-least-months" class="text-sm text-ink-muted">{least.line}</p>
        <button type="button" data-testid="cma-use-least-months" class={LINK_BUTTON} onClick={() => move('months', least.months)}>{`Use ${least.months} months`}</button>
      </div>}
      {/* The verdict, said once: the score under the desk, pinned while a slider is in view, every benchmark at the sliders (REV43e). */}
      <Score pre="cma" lineId="cma-plan-verdict" pin="bottom-12 lg:bottom-0" checks={b.checks} line={b.line} ok={b.works} />
      {!b.checks && <p class={HINT}>{b.verdict}</p>}
      {b.steps.length
        ? <ol data-testid="cma-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{keepYears(t)}</li>)}</ol>
        : <p data-testid="cma-plan-steps" class="mt-3 text-sm text-ink">No single change within its limit meets the benchmarks.</p>}
      {b.promoters && <p data-testid="cma-plan-promoters" class={`mt-1 text-sm ${b.over ? 'font-medium text-bad' : 'text-ink'}`}>{b.promoters}</p>}
      {b.still.length > 0 && <ul data-testid="cma-plan-still" class="mt-0.5 list-disc space-y-0.5 pl-5 text-sm text-bad">{b.still.map((t) => <li key={t}>{t}</li>)}</ul>}
      <p data-testid="cma-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        {/* Offered only once the plan meets every level (RC-2): a plan that still misses is moved on, never used. */}
        {b.works && b.steps.length > 0 && <button type="button" data-testid="cma-plan-use" class={FILLED} onClick={() => use(lv)}>Use this plan</button>}
        {touched.length > 0 && <button type="button" data-testid="cma-plan-rest" class={BUTTON} onClick={() => replan(touched, lv)}>Calculate the rest</button>}
        {(touched.length > 0 || !sameCmaLevers(lv, plan.levers)) && <button type="button" data-testid="cma-plan-back" class={BUTTON} onClick={() => replan([], CMA_AS_TYPED)}>Back to the suggested plan</button>}
      </div>
      <p class={HINT}>{v.foot}</p>
    </div>}
  </>;
}
