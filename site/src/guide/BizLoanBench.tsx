/**
 * The business loan calculator (AIO2): the EMI, the interest, and the yearly cost with the processing fee inside it, which is
 * the annual percentage rate a lender's Key Facts Statement gives. Every figure is engine/scheme-bench.ts's `loanCost`.
 */
import { inr } from '../../../engine/util';
import { loanCost } from '../../../engine/scheme-bench';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go } from './workbench';
import { AmountBar } from './bars';
import { useBench, type Case, type SnapRow } from './use-bench';
import { scheduleHref } from '../schedule/carry';

type K = 'amount' | 'rate' | 'years' | 'fee' | 'type';
const KINDS = { amount: 'amount', rate: { min: 8, max: 30 }, years: { min: 1, max: 10 }, fee: { min: 0, max: 5 }, type: ['floating', 'fixed'] } as const;

export default function BizLoanBench({ start, who, rows, cta }: { start: Case<K>; who: string; rows: SnapRow[]; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const amount = read(s.amount), rate = Number(s.rate), years = Number(s.years), fee = Number(s.fee);
  const m = amount ? loanCost(amount, rate, years * 12, fee) : undefined, after = m?.afterYear;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="bl-amount" label="Loan amount" value={s.amount} set={put('amount')} bad={!amount} />
        <Slider id="bl-rate" label="Interest rate" shown={`${rate}% a year`} spoken={`${rate}% a year`} value={rate} min={KINDS.rate.min} max={KINDS.rate.max} step={0.25} set={put('rate')} />
        <Slider id="bl-years" label="Tenure" shown={years === 1 ? '1 year' : `${years} years`} spoken={years === 1 ? '1 year' : `${years} years`} value={years} min={KINDS.years.min} max={KINDS.years.max} set={(n) => put('years')(Math.round(n))} />
        <Slider id="bl-fee" label="Processing fee, with GST" shown={`${fee}% of the loan`} spoken={`${fee}% of the loan`} value={fee} min={KINDS.fee.min} max={KINDS.fee.max} step={0.25} set={put('fee')} />
        <Choice id="bl-type" label="Interest rate type" value={s.type} items={[['floating', 'Floating'], ['fixed', 'Fixed']]} set={put('type')} hint="Whether a prepayment charge applies depends on this." />
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {!amount ? <p class="text-ink">Still needed: the loan amount, such as 10 L or 10,00,000.</p>
          : !m ? <p class="text-ink">Not calculated: check the loan amount, the rate and the tenure.</p> : <>
            <Headline label="EMI" value={rs(m.emi)} tone="plain" badge={`APR ${m.aprPct.toFixed(2)}%`} />
            <Figures items={[['Total interest', rs(m.interest)], ['Processing fee', rs(Math.round(m.fee))], ['Amount received after the fee', rs(Math.round(m.received))]]} />
            <figure class="mt-7 space-y-4">
              <figcaption class="sr-only">Loan, interest and fee: {rs(Math.round(amount + m.cost))} in total.</figcaption>
              <AmountBar name={`Total paid over ${m.instalments} instalments`} scale={amount + m.cost} parts={[{ name: 'Loan', value: amount, wash: 'principal' }, { name: 'Interest', value: m.interest, wash: 'interest' }, ...(m.fee ? [{ name: 'Fee', value: m.fee, wash: 'plain' as const }] : [])]} />
            </figure>
            <div class="mt-7 w-fit max-w-full overflow-x-auto rounded-card border border-line" tabindex={0} role="region" aria-label="The loan year by year">
              <table class="text-sm tabular-nums">
                <caption class="sr-only">Principal, interest and the balance at the end of each year of the loan</caption>
                <thead><tr class="border-b border-line text-ink-muted">{['Year', 'Principal (₹)', 'Interest (₹)', 'Balance (₹)'].map((h, i) => <th key={h} scope="col" class={`px-2 py-2 font-normal first:pl-3 last:pr-3 sm:px-4 ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
                <tbody>{m.years.map((y, i) => (
                  <tr key={y.year} class="text-ink"><th scope="row" class="px-2 py-1.5 pl-3 text-left font-normal sm:px-4">{i + 1}</th>
                    {[y.principal, y.interest, y.closing].map((v, k) => <td key={k} class="whitespace-nowrap px-2 py-1.5 text-right last:pr-3 sm:px-4">{inr(Math.round(v))}</td>)}</tr>
                ))}</tbody>
              </table>
            </div>
            {after && <p class="mt-4 text-sm text-ink">{s.type === 'floating'
              ? `To close this loan after a year, you repay the balance of ${rs(Math.round(after.balance))}. A commercial bank cannot add a prepayment charge if you are a micro or small enterprise. For other lenders, see the table of prepayment charges below.`
              : `To close this loan after a year, you repay the balance of ${rs(Math.round(after.balance))}. Each 1% of prepayment charge adds ${rs(Math.round(after.onePct))}.`}</p>}
            <Go href={scheduleHref({ amount, rate, tenure: years * 12, holiday: 0, treat: 'paid' })} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
