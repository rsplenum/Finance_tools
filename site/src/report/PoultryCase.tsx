/**
 * The poultry farm's working case (SEO-TODO row 13): layers or broilers, the birds (1,000 to 20,000) and eight sliders, and
 * beside them the DSCR, the years and every lender check, worked again by the project report's engine at each move
 * (poultry-page.ts). It opens on the starting figures, so the page reads whole without scripts; then it takes the figures in
 * the page's address, keeps the address matched to every move (the canonical stays the bare page), answers a tap on a row of
 * the table by flock size, and hands the farm to the 24-month picture (poultry-store.ts). The button at the page's foot
 * opens the report on the same figures.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { YearChart } from '../worked/YearChart';
import { HINT, LINK_BUTTON } from '../fields';
import { FLOCK_KINDS, FLOCK_SIZES, KIND_LABEL, POULTRY_SLIDERS, POULTRY_START, changesOf, poultryChangeOf, poultryView, switchKind, type PoultryView } from './poultry-page';
import { POULTRY_FACTS, poultryCase, poultryStart, type PoultryInputs } from '../../../engine/poultry';
import { inr } from '../../../engine/util';
import { showFlock } from './poultry-store';
import { rangeFill, useSnap } from '../guide/workbench';
import { CaseChecks, CasePill, CaseVerdict, useFixes } from './CaseVerdict';
import { fixesOf } from './industry-view';

/** Why sheds and cages take a term loan and the first flock a cash credit limit (UX-72.1): the loan lasts as long as what it buys. */
const LF = POULTRY_FACTS.layer;
const SPLIT_WHY = `Sheds and cages last for years, so a term loan repays them over years. A flock lasts ${LF.rearMonths + LF.layMonths} months, from chick to spent hen, and its egg money buys the next one, so the farm always has its money in one flock: a cash credit limit funds that, not the term loan.`;

const NAMES = { cash: 'Cash for the loan', due: 'Loan due', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };
const SOURCE = 'Starting prices are illustrative 2026 figures. Change any figure to match your local rates and quotations.';
const same = (a: PoultryInputs, b: PoultryInputs) => (Object.keys(a) as (keyof PoultryInputs)[]).every((k) => a[k] === b[k]);
const birdsOf = (n: number) => `${inr(n)} birds`;

export default function PoultryCase(p: { month: string }) {
  const [y, m] = p.month.split('-').map(Number);
  const today = useMemo(() => new Date(Date.UTC(y, m - 1, 1)), [p.month]);
  const [v, setV] = useState<PoultryInputs>({ ...POULTRY_START });
  const read = useRef(false);
  const out = useMemo(() => poultryView(v, today), [v, today]);
  const changed = !same(v, POULTRY_START);
  const view = 'reason' in out ? undefined : (out as PoultryView);
  const sliders = POULTRY_SLIDERS[v.kind];
  // While a check misses: the smallest change of a slider that clears it (UX-71.3), the engine run again at each value.
  const fix = useFixes(JSON.stringify(v), !!view && !view.ok, () => fixesOf(v, (u) => poultryCase(changesOf(u)), sliders, today, 'The farm'));

  // Once, after the page is drawn: the figures a shared link carries, on its kind's own starting figures.
  useEffect(() => {
    const c = poultryChangeOf(location.search);
    read.current = true;
    if (Object.keys(c).length) setV({ ...poultryStart(c.kind ?? POULTRY_START.kind), ...c });
  }, []);

  // Each move: the address, the report's button and the flock's picture.
  useEffect(() => {
    if (!view) return;
    if (read.current) history.replaceState(history.state, '', `${location.pathname}${view.query ? `?${view.query}` : ''}${location.hash}`);
    const a = document.querySelector<HTMLAnchorElement>('[data-report-button]');
    if (a) a.href = `/project-report/?example=poultry-farm${view.query ? `&${view.query}` : ''}`;
    showFlock(v);
  }, [view?.query]);

  // A tap on a row of the table by flock size (IndustryWorkbench.astro) sets the case to that row, the table's kind at its
  // starting figures, so it matches the row's cost, loan and DSCR (UX-71.2: never a slider the reader moved), and brings it into view.
  useSnap(v.kind === POULTRY_START.kind && same(v, { ...POULTRY_START, birds: v.birds }) ? String(v.birds) : undefined, (set) => {
    const birds = Number(set.birds);
    if (!FLOCK_SIZES.includes(birds)) return;
    setV({ ...poultryStart(POULTRY_START.kind), birds });
    document.getElementById(`poultry-birds-${birds}`)?.focus({ preventScroll: true });
  }, 'calculator');

  const chip = (on: boolean) => `relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-medium tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${on ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;

  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      {/* The phone's answer while the sliders move (UX-69.4, UX-70.1): pinned under the site's header by --pin, following it up
        * when it hides (the old fixed 60 px left a gap the sliders showed through), and the width of the screen, opaque, with a
        * hairline under it, so no slider shows around it; it leaves with the card. The answer itself is below. */}
      {view && <CasePill size={birdsOf(v.birds)} view={view} />}
      <p data-start-line class="pt-3 text-sm text-ink-muted">{SOURCE}</p>
      <fieldset class="border-b border-line py-3.5">
        <legend class="float-left w-full text-base font-medium text-ink">Kind of farm</legend>
        <div class="clear-left flex flex-wrap gap-1.5 pt-2" role="radiogroup" aria-label="Kind of farm">
          {FLOCK_KINDS.map((k) => <label key={k} class={chip(v.kind === k)}>
            <input id={`poultry-kind-${k}`} type="radio" name="poultry-kind" value={k} checked={v.kind === k} class="sr-only" onChange={() => setV((o) => switchKind(o, k))} />
            {KIND_LABEL[k]}{k === 'layer' ? ', eggs' : ', meat'}
          </label>)}
        </div>
      </fieldset>
      <fieldset class="border-b border-line py-3.5">
        <legend class="float-left flex w-full items-baseline justify-between gap-3 text-base font-medium text-ink"><span>Flock size</span><span class="tabular-nums">{birdsOf(v.birds)}</span></legend>
        <div class="clear-left flex flex-wrap gap-1.5 pt-2" role="radiogroup" aria-label="Flock size, birds">
          {FLOCK_SIZES.map((n) => <label key={n} class={chip(v.birds === n)}>
            <input id={`poultry-birds-${n}`} type="radio" name="poultry-birds" value={n} checked={v.birds === n} class="sr-only" onChange={() => setV((o) => ({ ...o, birds: n }))} />
            {inr(n)}
          </label>)}
        </div>
        {view?.under.birds && <p class={HINT}>{view.under.birds}</p>}
      </fieldset>
      {sliders.map((s) => {
        const id = `poultry-${s.key}`, under = view?.under[s.key];
        return <div key={`${v.kind}-${s.key}`} class="border-b border-line py-3.5 last:border-b-0">
          <div class="flex items-baseline justify-between gap-3">
            <label for={id} class="text-base font-medium text-ink">{s.label}</label>
            <output for={id} class="shrink-0 font-semibold text-ink tabular-nums">{s.show(v[s.key])}</output>
          </div>
          {under && <p class={HINT}>{under}</p>}
          <input id={id} type="range" class="mt-2 h-11 w-full accent-marigold" min={s.min} max={s.max} step={s.step} value={v[s.key]} style={rangeFill(v[s.key], s.min, s.max)}
            aria-valuetext={s.spoken(v[s.key])} onInput={(e) => { const n = Number(e.currentTarget.value); setV((o) => ({ ...o, [s.key]: n })); }} />
        </div>;
      })}
      {changed && <button type="button" data-reset class={`${LINK_BUTTON} mt-3`} onClick={() => setV({ ...POULTRY_START })}>Reset to defaults</button>}
    </div>

    <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
      {!view ? <p class="text-ink">Not worked out: {(out as { reason: string }).reason}</p> : <>
        <div class="flex flex-wrap items-end gap-x-8 gap-y-3">
          {view.lowest && <div>
            <p class="text-sm text-ink-muted">Lowest DSCR, {view.lowest.fy}</p>
            <p data-fig class="text-[3.5rem] leading-none font-semibold tracking-tight text-ink tabular-nums">{view.lowest.dscr}</p>
          </div>}
          {view.average && <div>
            <p class="text-sm text-ink-muted">Average DSCR</p>
            <p data-fig class="text-3xl leading-none font-semibold text-ink tabular-nums">{view.average.dscr}</p>
          </div>}
          {/* UX-73.1: the project cost above the two parts that add to it; a cash credit limit below a hairline, apart from the cost. */}
          <dl class="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-sm">
            <dt class="text-ink-muted">Cost of the project</dt><dd data-fig class="m-0 text-right font-medium text-ink tabular-nums">{view.cost}</dd>
            <dt class="pl-3 text-ink-muted">Term loan</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.loan}</dd>
            <dt class="pl-3 text-ink-muted">Own money</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.ownMoney}</dd>
            <dt class="text-ink-muted">Monthly EMI</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.emi}</dd>
            {view.cashCredit && <>
              <dt class="mt-1.5 border-t border-line pt-1.5 text-ink-muted">Cash credit limit<span class="block text-xs">Working capital, outside the project cost</span></dt>
              <dd data-fig class="m-0 mt-1.5 border-t border-line pt-1.5 text-right text-ink tabular-nums">{view.cashCredit}</dd>
            </>}
          </dl>
        </div>
        {/* UX-72.1: why the loan is split, on the layer farm only, where a cash credit limit funds the first flock. */}
        {view.cashCredit && <p data-split class="mt-3 max-w-prose text-sm text-ink-muted">{SPLIT_WHY}</p>}
        <CaseVerdict view={view} fixes={fix.fixes} fresh={fix.fresh} apply={(key, n) => setV((o) => ({ ...o, [key]: n }))} />

        <div class="mt-6">
          <YearChart still rows={view.years} level={view.level} levelText={view.levelText} names={NAMES}
            belowLine={view.below ? `${view.below} ${view.below === 1 ? 'year falls' : 'years fall'} short of the benchmark` : undefined} testid="poultry-years" />
        </div>

        <CaseChecks view={view} />
      </>}
    </div>


  </div>;
}
