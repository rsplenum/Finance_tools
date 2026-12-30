/**
 * The home loan by salary calculator (AIO3, /eligibility/by-salary/): the loan the salary supports beside the loan RBI's
 * loan-to-value bands allow on the home, and the lower of the two. Every figure is engine/salary-home.ts's `salaryHome`.
 */
import { salaryHome } from '../../../engine/salary-home';
import { linkOf } from '../../../engine/home-sliders';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go } from './workbench';
import { AmountBar } from './bars';
import { MoreOptions } from '../fields';
import { useBench, type Case, type SnapRow } from './use-bench';

type K = 'net' | 'running' | 'rate' | 'years' | 'value' | 'co' | 'foir';
const FOIRS = ['rule', '40', '50', '55', '60', '65'] as const;
const KINDS = { net: 'amount', running: 'amount', rate: { min: 6, max: 14 }, years: { min: 5, max: 30 }, value: 'amount', co: 'amount', foir: FOIRS } as const;
const pct = (n: number) => `${+n.toFixed(1)}%`;

export default function SalaryBench({ start, who, rows, keepRule, cta }: { start: Case<K>; who: string; rows: SnapRow[]; keepRule: string; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const net = read(s.net), running = read(s.running), value = read(s.value), co = read(s.co), ratePct = Number(s.rate), years = Number(s.years);
  const missing = [!net && 'the net monthly salary', running === undefined && 'the existing EMIs', !value && 'the property value', co === undefined && 'the co-applicant’s salary'].filter(Boolean) as string[];
  const a = missing.length ? undefined : salaryHome({ net: net!, co: co!, running: running!, ratePct, years, value: value!, ...(s.foir === 'rule' ? {} : { foirPct: Number(s.foir) }) });
  const top = a ? Math.max(a.bySalary, a.byRbi, value!) : 1;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="sa-net" label="Net monthly salary" value={s.net} set={put('net')} bad={!net} hint="The amount credited to your bank account after PF and tax." />
        <Typed id="sa-running" label="Existing EMIs per month" value={s.running} set={put('running')} bad={running === undefined} />
        <Typed id="sa-value" label="Property value" value={s.value} set={put('value')} bad={!value} hint="Without stamp duty and registration." />
        <Slider id="sa-rate" label="Interest rate" shown={`${ratePct}% p.a.`} spoken={`${ratePct}% p.a.`} value={ratePct} min={KINDS.rate.min} max={KINDS.rate.max} step={0.05} set={(n) => put('rate')(+n.toFixed(2))} />
        <Slider id="sa-years" label="Tenure" shown={`${years} years`} spoken={`${years} years`} value={years} min={KINDS.years.min} max={KINDS.years.max} set={(n) => put('years')(Math.round(n))} />
        <Typed id="sa-co" label="Co-applicant’s net monthly salary" value={s.co} set={put('co')} bad={co === undefined} hint="0 if you apply alone." />
        <MoreOptions what="the share of income for EMIs" class="-mt-px">
          <Choice id="sa-foir" label="FOIR the bank allows" value={s.foir as (typeof FOIRS)[number]} items={FOIRS.map((f) => [f, f === 'rule' ? 'Living costs rule' : `${f}%`])} set={put('foir')} hint={keepRule} />
        </MoreOptions>
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 85,000 or 75 L{net && value ? ', or 0 for none' : ''}.</p>
          : !a ? <p class="text-ink">Not calculated: check the salary, the EMIs and the property value.</p>
          : a.loan <= 0 ? <p class="text-ink">No surplus for a new EMI: {rs(Math.round(a.keep))} is kept for living costs and {rs(running!)} goes to existing EMIs, out of {rs(a.income)} per month. Closing an existing loan or adding a co-applicant leaves more for the new EMI.</p> : <>
            <Headline label="Maximum eligible loan" value={rs(a.loan)} tone="plain" badge={a.sets === 'salary' ? 'Limited by the salary' : 'Limited by the property'} />
            <Figures items={[['EMI', rs(a.emi)], ['FOIR with the new EMI', pct(a.usedPct)], ['Your contribution (margin money)', rs(Math.round(a.own))]]} />
            <figure class="mt-7 space-y-4">
              <figcaption class="text-sm text-ink-muted">The loan is the lower of the two limits</figcaption>
              <AmountBar name="Income-based limit" scale={top} parts={[{ name: 'Salary', value: a.bySalary, wash: 'cash' }]} />
              <AmountBar name={`Property-based limit, RBI’s ${a.rbiPct}% band`} scale={top} parts={[{ name: 'RBI', value: a.byRbi, wash: 'principal' }]} />
              <AmountBar name="Property value" scale={top} parts={[{ name: 'Property', value: value!, wash: 'plain' }]} />
            </figure>
            <p class="mt-5 text-sm text-ink">{a.sets === 'salary'
              ? `Out of ${rs(Math.round(a.income))} per month, ${rs(Math.round(a.keep))} is kept for living costs${running ? ` and ${rs(running)} goes to existing EMIs` : ''}, so ${rs(Math.round(a.room))} is left for the new EMI.`
              : `The salary could support a loan of ${rs(a.bySalary)}, but RBI’s limit on this property is ${rs(a.byRbi)}, so the loan stops there.`}</p>
            <Go href={`/eligibility/?${linkOf(a.link)}`} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
