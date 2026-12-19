/**
 * The dairy's working case (SEO3 rebuilt, demo/flour-mill.html's shape): seven sliders, and beside them the DSCR, the
 * years and every lender check, worked again by the project report's engine at each move (dairy-page.ts). It opens on
 * the model's own figures, so the page reads whole without scripts; the button at its foot opens the report on the
 * reader's figures.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { YearChart } from '../worked/YearChart';
import { HINT, LINK_BUTTON } from '../fields';
import { DAIRY_SLIDERS, DAIRY_START, dairyView, type DairyKey, type DairyView } from './dairy-page';

const NAMES = { cash: 'Cash for the loan', due: 'Loan due', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };

export default function DairyCase(p: { month: string }) {
  const [y, m] = p.month.split('-').map(Number);
  const today = useMemo(() => new Date(Date.UTC(y, m - 1, 1)), [p.month]);
  const [v, setV] = useState<Record<DairyKey, number>>({ ...DAIRY_START });
  const out = useMemo(() => dairyView(v, today), [v, today]);
  const changed = (Object.keys(v) as DairyKey[]).some((k) => v[k] !== DAIRY_START[k]);
  const view = 'reason' in out ? undefined : (out as DairyView);
  // The report's button, further down the page, opens the report on the figures as the reader has set them.
  useEffect(() => { const a = document.querySelector<HTMLAnchorElement>('[data-report-button]'); if (a && view) a.href = `/project-report/?${view.query}`; }, [view?.query]);

  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      <p class="pt-3 text-sm text-ink-muted">Change any figure. The DSCR and every check beside it are worked again.</p>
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
      {changed && <button type="button" class={`${LINK_BUTTON} mt-3`} onClick={() => setV({ ...DAIRY_START })}>Back to the model’s figures</button>}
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
          </dl>
        </div>
        <p class={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${view.ok ? 'bg-good-tint text-good' : 'bg-bad-tint text-bad'}`}>{view.verdict}</p>

        <div class="mt-6">
          <YearChart rows={view.years} level={view.level} levelText={view.levelText} names={NAMES}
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

    {view && view.lowest && <div aria-hidden="true" class="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 bg-ink px-4 py-3 text-canvas tabular-nums lg:hidden">
      <span>Lowest DSCR <b class="text-xl">{view.lowest.dscr}</b></span><span class="text-sm">{view.ok ? 'Meets every check' : view.verdict.replace(/ lender checks.*/, '')}</span>
    </div>}

  </div>;
}
