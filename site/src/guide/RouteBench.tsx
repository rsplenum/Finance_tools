/**
 * The loan-route calculator (AIO1; /project-report/msme-loan/): the loan a project needs once the owner's margin is in, its
 * EMI, each route open to it and the documents the bank reads. Every figure and fit is engine/scheme-bench.ts `loanRoutes`'s.
 */
import { loanRoutes, type Fit, type RouteId, type Sector } from '../../../engine/scheme-bench';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go, MeetBar } from './workbench';
import { useBench, handoff, type Case, type SnapRow } from './use-bench';
import { ROUTES } from './route-words';

type K = 'outlay' | 'own' | 'sector' | 'collateral' | 'rate' | 'years';
const KINDS = { outlay: 'amount', own: 'amount', sector: ['manufacturing', 'service', 'trading'], collateral: ['no', 'yes'], rate: { min: 7, max: 18 }, years: { min: 1, max: 15 } } as const;
const SAID: Record<Fit, string> = { yes: 'Available', if: 'Conditional', no: 'Not available' };
const MARK: Record<Fit, string> = { yes: 'text-good', if: 'text-ink', no: 'text-ink-muted' };

export default function RouteBench({ start, who, rows, base, holiday, cta }: { start: Case<K>; who: string; rows: SnapRow[]; base: { machinery: number; building: number; loan: number; [k: string]: number | string }; holiday: number; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const outlay = read(s.outlay), own = read(s.own), rate = Number(s.rate), years = Number(s.years);
  const r = outlay && own !== undefined ? loanRoutes(outlay, own, s.sector as Sector, s.collateral === 'yes', rate, years) : undefined;
  const scale = (outlay ?? Number(start.outlay)) / Number(start.outlay), part = (n: number) => (scale === 1 ? n : Math.round((n * scale) / 1000) * 1000);
  const href = handoff('msme', base, { machinery: part(base.machinery), building: part(base.building), loan: r?.loan ?? base.loan, rate: s.rate, tenure: years * 12 + holiday });
  const shown = r ? [...r.routes].sort((a, b) => Number(b.id === r.first) - Number(a.id === r.first) || 'yes if no'.indexOf(a.fit) - 'yes if no'.indexOf(b.fit)) : [];
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="ro-outlay" label="Project cost" value={s.outlay} set={put('outlay')} bad={!outlay} hint="Machines, building, fittings and the first months’ working capital." />
        <Typed id="ro-own" label="Margin money (your contribution)" value={s.own} set={put('own')} bad={own === undefined || (!!outlay && own >= outlay)} />
        <Choice id="ro-sector" label="Sector" value={s.sector} items={[['manufacturing', 'Manufacturing'], ['service', 'Service'], ['trading', 'Trading']]} set={put('sector')} />
        <Choice id="ro-collateral" label="Collateral offered, such as a house or land" value={s.collateral} items={[['no', 'No'], ['yes', 'Yes']]} set={put('collateral')} />
        <Slider id="ro-rate" label="Interest rate" shown={`${rate}% a year`} spoken={`${rate}% a year`} value={rate} min={7} max={18} step={0.25} set={put('rate')} />
        <Slider id="ro-years" label="Tenure" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={15} set={(n) => put('years')(Math.round(n))} />
      </Controls>
      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {!outlay || own === undefined ? <p class="text-ink">Still needed: {[!outlay && 'the project cost', own === undefined && 'the margin money (0 if none)'].filter(Boolean).join(' and ')}.</p>
          : own >= outlay ? <p class="text-ink">Your margin money covers the whole cost. No loan is needed.</p>
          : !r ? <p class="text-ink">Not calculated: check the project cost, margin money, rate and tenure.</p> : <>
            <Headline label="Suggested loan route" value={ROUTES[r.first].name} tone="plain" badge={`Loan of ${rs(r.loan)}`} />
            <MeetBar label="How the project cost is met" parts={[
              { name: `Margin money, ${+r.ownPct.toFixed(1)}%`, value: own, shown: rs(own), tone: 'own' },
              { name: 'Loan', value: r.loan, shown: rs(r.loan), tone: 'loan' }]} />
            <Figures items={[['EMI', rs(r.emi)], ['Margin money', `${+r.ownPct.toFixed(1)}%`]]} />
            <ul class="mt-6 divide-y divide-line border-y border-line text-sm">
              {shown.map(({ id, fit }) => (
                <li key={id} class="py-2.5">
                  <span class="flex flex-wrap items-baseline justify-between gap-x-4"><a href={ROUTES[id as RouteId].href} class="font-medium text-link underline underline-offset-2">{ROUTES[id].name}</a><span class={MARK[fit]}>{SAID[fit]}</span></span>
                  {fit !== 'no' && <span class="mt-0.5 block text-ink-muted">{ROUTES[id][fit]}</span>}
                </li>
              ))}
            </ul>
            <p class="mt-4 text-sm text-ink">For the bank: a project report with its DSCR statement{r.cma ? ', and CMA data for the cash credit limit that finances stock' : '; CMA data too if a working-capital limit is asked'}.</p>
            <Go href={href} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
