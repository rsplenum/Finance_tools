/**
 * The term loan calculator (AIO1; /repayment-schedule/term-loan-emi/): the EMI after a moratorium, the interest over the
 * loan against the same loan with none, and each year's split. Every figure is engine/scheme-bench.ts `moratoriumCost`'s.
 */
import { moratoriumCost, type Treat } from '../../../engine/scheme-bench';
import { inr } from '../../../engine/util';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go } from './workbench';
import { AmountBar } from './bars';
import { useBench, type Case, type SnapRow } from './use-bench';
import { scheduleHref } from '../schedule/carry';

type K = 'amount' | 'rate' | 'years' | 'holiday' | 'treat';
const KINDS = { amount: 'amount', rate: { min: 6, max: 18 }, years: { min: 1, max: 20 }, holiday: { min: 0, max: 24 }, treat: ['paid', 'added'] } as const;

export default function TermLoanBench({ start, who, rows, cta }: { start: Case<K>; who: string; rows: SnapRow[]; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows, (x) => rows.find((r) => String(r.set.holiday) === x.holiday && (x.holiday === '0' || r.set.treat === x.treat))?.key);
  const amount = read(s.amount), rate = Number(s.rate), years = Number(s.years), holiday = Number(s.holiday), treat = s.treat as Treat;
  const m = amount && holiday < years * 12 ? moratoriumCost({ amount, ratePct: rate, months: years * 12, holiday, treat }) : undefined;
  const scale = m ? amount! + Math.max(m.interest, m.plain.interest) : 1, months = `${holiday} ${holiday === 1 ? 'month' : 'months'}`;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="tl-amount" label="Term loan" value={s.amount} set={put('amount')} bad={!amount} />
        <Slider id="tl-rate" label="Interest rate" shown={`${rate}% p.a.`} spoken={`${rate}% p.a.`} value={rate} min={6} max={18} step={0.25} set={put('rate')} />
        <Slider id="tl-years" label="Tenure, the moratorium included" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={20} set={(n) => put('years')(Math.round(n))} />
        <Slider id="tl-holiday" label="Moratorium" shown={holiday ? months : 'None'} spoken={holiday ? months : 'none'} value={holiday} min={0} max={24} set={(n) => put('holiday')(Math.round(n))} />
        {holiday > 0 && <Choice id="tl-treat" label="Interest in the moratorium" value={treat} items={[['paid', 'Paid monthly'], ['added', 'Added to the loan']]} set={put('treat')} />}
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {!amount ? <p class="text-ink">Still needed: the term loan, such as 25 L or 25,00,000.</p>
          : holiday >= years * 12 ? <p class="text-ink">The moratorium takes the whole tenure: make it shorter, or the tenure longer.</p>
          : !m ? <p class="text-ink">Not calculated: check the loan, the rate and the tenure.</p> : <>
            <Headline label="EMI" value={rs(m.emi)} tone="plain" badge={`${m.instalments} instalments${holiday ? `, after ${months}` : ''}`} />
            <Figures items={[['Total interest', rs(m.interest)], ['Extra interest for the moratorium', rs(m.extraInterest)], ['EMI with no moratorium', rs(m.plain.emi)]]} />
            <figure class="mt-7 space-y-4">
              <figcaption class="sr-only">The loan and its interest, with the moratorium and without</figcaption>
              <AmountBar name="With no moratorium" scale={scale} parts={[{ name: 'Loan', value: amount, wash: 'principal' }, { name: 'Interest', value: m.plain.interest, wash: 'interest' }]} />
              {holiday > 0 && <AmountBar name={`With ${months}, interest ${treat === 'paid' ? 'paid' : 'added'}`} scale={scale} parts={[{ name: 'Loan', value: amount, wash: 'principal' }, { name: 'Interest', value: m.interest, wash: 'interest' }]} />}
            </figure>
            <div class="mt-7 w-fit max-w-full overflow-x-auto rounded-card border border-line" tabindex={0} role="region" aria-label="The loan year by year">
              <table class="text-sm tabular-nums">
                <caption class="sr-only">Interest, principal and the balance left in each year of the loan</caption>
                <thead><tr class="border-b border-line text-ink-muted">{['Year', 'Interest (₹)', 'Principal (₹)', 'Balance (₹)'].map((h, i) => <th key={h} scope="col" class={`px-2 py-2 font-normal first:pl-3 last:pr-3 sm:px-4 ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
                <tbody>{m.years.map((y, i) => <tr key={y.year} class="text-ink"><th scope="row" class="px-2 py-1.5 pl-3 text-left font-normal sm:px-4">{i + 1}</th>{[y.interest, y.principal, y.closing].map((v, k) => <td key={k} class="whitespace-nowrap px-2 py-1.5 text-right last:pr-3 sm:px-4">{inr(Math.round(v))}</td>)}</tr>)}</tbody>
              </table>
            </div>
            {m.added > 0 && <p class="mt-3 text-sm text-ink-muted">During the moratorium, {rs(m.added)} of interest is added to the loan of {rs(amount!)}, so the EMIs repay {rs(m.base)}.</p>}
            <Go href={scheduleHref({ amount, rate, tenure: years * 12, holiday, treat })} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
