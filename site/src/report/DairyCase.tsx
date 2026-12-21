/**
 * The dairy's working case (SEO3, DAIRY2): the herd (2 to 50 buffaloes) and seven sliders, and beside them the DSCR, the
 * years and every lender check, worked again by the project report's engine at each move (dairy-page.ts). It opens on the
 * starting figures, so the page reads whole without scripts; then it takes the figures in the page's address, keeps the
 * address in step with every move (the canonical stays the bare page), answers a tap on a row of the table by herd size,
 * and hands the herd to the 24-month picture (dairy-store.ts). The button at the page's foot opens the report on the same
 * figures.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { YearChart } from '../worked/YearChart';
import { HINT, LINK_BUTTON } from '../fields';
import { DAIRY_SLIDERS, DAIRY_START, HERD_SIZES, dairyChangeOf, dairyView, type DairyView } from './dairy-page';
import type { DairyInputs } from '../../../engine/businesses';
import { showHerd } from './dairy-store';
import { useSnap } from '../guide/workbench';

const NAMES = { cash: 'Cash for the loan', due: 'Loan due', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };
const SOURCE = 'Cycle follows NABARD’s dairy model; starting prices are illustrative 2026 figures. Change any figure to match your local rates and quotations.';
const same = (a: DairyInputs, b: DairyInputs) => (Object.keys(a) as (keyof DairyInputs)[]).every((k) => a[k] === b[k]);

export default function DairyCase(p: { month: string }) {
  const [y, m] = p.month.split('-').map(Number);
  const today = useMemo(() => new Date(Date.UTC(y, m - 1, 1)), [p.month]);
  const [v, setV] = useState<DairyInputs>({ ...DAIRY_START });
  const read = useRef(false);
  const out = useMemo(() => dairyView(v, today), [v, today]);
  const changed = !same(v, DAIRY_START);
  const view = 'reason' in out ? undefined : (out as DairyView);

  // Once, after the page is drawn: the figures a shared link carries.
  useEffect(() => {
    const c = dairyChangeOf(location.search);
    read.current = true;
    if (Object.keys(c).length) setV((o) => ({ ...o, ...c }));
  }, []);

  // Each move: the address, the report's button and the herd's picture.
  useEffect(() => {
    if (!view) return;
    if (read.current) history.replaceState(history.state, '', `${location.pathname}${view.query ? `?${view.query}` : ''}${location.hash}`);
    const a = document.querySelector<HTMLAnchorElement>('[data-report-button]');
    if (a) a.href = `/project-report/?example=dairy-farm${view.query ? `&${view.query}` : ''}`;
    showHerd({ herd: v.herd, litresDay: v.litresDay });
  }, [view?.query]);

  // A tap on a row of the table by herd size (IndustryWorkbench.astro) sets the herd here and brings the case into view;
  // the row in hand is marked.
  useSnap(String(v.herd), (set) => {
    const herd = Number(set.herd);
    if (!HERD_SIZES.includes(herd)) return;
    setV((o) => ({ ...o, herd }));
    document.getElementById(`dairy-herd-${herd}`)?.focus({ preventScroll: true });
  }, 'calculator');

  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      {/* The phone's answer while the sliders move (UX-69.4, UX-70.1): pinned under the site's header by --pin, following it up
        * when it hides (the old fixed 60 px left a gap the sliders showed through), and the width of the screen, opaque, with a
        * hairline under it, so no slider shows around it; it leaves with the card. The answer itself is below. */}
      {view && view.lowest && <div aria-hidden="true" data-pill data-under-bar class="sticky z-10 mx-[calc(50%-50vw)] -mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-surface px-5 py-3 text-ink tabular-nums lg:hidden">
        <span class="whitespace-nowrap">{v.herd} buffaloes, DSCR <b class="text-xl">{view.lowest.dscr}</b></span><span class="whitespace-nowrap text-sm">{view.ok ? 'Meets all 8 checks' : view.verdict.replace(/ lender checks.*/, '')}</span>
      </div>}
      <p data-start-line class="pt-3 text-sm text-ink-muted">{SOURCE}</p>
      <fieldset class="border-b border-line py-3.5">
        <legend class="float-left flex w-full items-baseline justify-between gap-3 text-base font-medium text-ink"><span>Herd size</span><span class="tabular-nums">{v.herd} buffaloes</span></legend>
        <div class="clear-left flex flex-wrap gap-1.5 pt-2" role="radiogroup" aria-label="Herd size, buffaloes">
          {HERD_SIZES.map((n) => <label key={n} class={`relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-medium tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${v.herd === n ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`}>
            <input id={`dairy-herd-${n}`} type="radio" name="dairy-herd" value={n} checked={v.herd === n} class="sr-only" onChange={() => setV((o) => ({ ...o, herd: n }))} />
            {n}
          </label>)}
        </div>
        {view?.under.herd && <p class={HINT}>{view.under.herd}</p>}
      </fieldset>
      {DAIRY_SLIDERS.map((s) => {
        const id = `dairy-${s.key}`, under = view?.under[s.key];
        return <div key={s.key} class="border-b border-line py-3.5 last:border-b-0">
          <div class="flex items-baseline justify-between gap-3">
            <label for={id} class="text-base font-medium text-ink">{s.label}</label>
            <output for={id} class="shrink-0 font-semibold text-ink tabular-nums">{s.show(v[s.key])}</output>
          </div>
          {under && <p class={HINT}>{under}</p>}
          <input id={id} type="range" class="mt-2 h-11 w-full accent-marigold" min={s.min} max={s.max} step={s.step} value={v[s.key]}
            aria-valuetext={s.spoken(v[s.key])} onInput={(e) => { const n = Number(e.currentTarget.value); setV((o) => ({ ...o, [s.key]: n })); }} />
        </div>;
      })}
      {changed && <button type="button" data-reset class={`${LINK_BUTTON} mt-3`} onClick={() => setV({ ...DAIRY_START })}>Reset to defaults</button>}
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
          <dl class="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-sm">
            <dt class="text-ink-muted">Cost of the project</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.cost}</dd>
            <dt class="text-ink-muted">Term loan</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.loan}</dd>
            <dt class="text-ink-muted">Monthly EMI</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.emi}</dd>
          </dl>
        </div>
        <p class={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${view.ok ? 'bg-good-tint text-good' : 'bg-bad-tint text-bad'}`}>{view.verdict}</p>

        <div class="mt-6">
          <YearChart still rows={view.years} level={view.level} levelText={view.levelText} names={NAMES}
            belowLine={view.below ? `${view.below} ${view.below === 1 ? 'year falls' : 'years fall'} short of the benchmark` : undefined} testid="dairy-years" />
        </div>

        <h3 class="mt-8 text-base font-semibold text-ink">Lender checks</h3>
        <ul class="mt-3 grid gap-2 sm:grid-cols-2">
          {view.checks.map((k) => <li key={k.id} class={`grid grid-cols-[1fr_auto] items-baseline gap-x-3 rounded-xl border px-4 py-3 ${k.meets === false ? 'border-bad/40 bg-bad-tint' : 'border-line'}`}>
            <span class="font-medium text-ink">{k.label}</span>
            <span data-fig class="text-lg font-semibold text-ink tabular-nums">{k.value}</span>
            <span class="text-sm text-ink-muted">{k.bench}{k.fy && k.meets === false ? `; ${k.fy}` : ''}</span>
            <span class={`text-right text-sm font-medium ${k.meets === false ? 'text-bad' : 'text-good'}`}>{k.meets === undefined ? '' : k.meets ? 'Meets' : 'Falls short'}</span>
          </li>)}
        </ul>
      </>}
    </div>


  </div>;
}
