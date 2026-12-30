/**
 * The prepayment calculator (AIO3, /repayment-schedule/prepayment/): a lump sum in one month, and an extra sum a year if any,
 * used to end the loan sooner or to lower the EMI, the two side by side. Every figure is engine/guide-more.ts's
 * `earlyRepayment`, worked twice there.
 */
import { earlyRepayment } from '../../../engine/guide-more';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go } from './workbench';
import { AmountBar } from './bars';
import { useBench, type Case, type SnapRow } from './use-bench';
import { scheduleHref } from '../schedule/carry';

type K = 'amount' | 'rate' | 'years' | 'at' | 'lump' | 'yearly' | 'use';
const KINDS = { amount: 'amount', rate: { min: 6, max: 24 }, years: { min: 2, max: 30 }, at: { min: 1, max: 359 }, lump: 'amount', yearly: 'amount', use: ['tenure', 'emi'] } as const;
const whole = (n: number) => rs(Math.round(n));
const after = (m: number) => (m % 12 ? `Month ${m} (year ${Math.ceil(m / 12)})` : `Month ${m} (end of year ${m / 12})`);

export default function EarlyBench({ start, month, who, rows, cta }: { start: Case<K>; month: string; who: string; rows: SnapRow[]; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const amount = read(s.amount), lump = read(s.lump), yearly = read(s.yearly), rate = Number(s.rate), years = Number(s.years), last = years * 12 - 1, at = Math.min(Number(s.at), last);
  const missing = [!amount && 'the loan amount', lump === undefined && 'the prepayment', yearly === undefined && 'the extra yearly payment'].filter(Boolean) as string[];
  const e = missing.length ? undefined : earlyRepayment({ amount: amount!, ratePct: rate, years, at, lump: lump!, yearly: yearly!, start: month });
  const tenure = s.use === 'tenure', w = e && (tenure ? e.sooner : e.smaller);
  const rowsOf = e ? [['EMI after the prepayment', rs(e.sooner.emi), rs(e.smaller.emi)], ['Months saved', String(e.sooner.fewer), String(e.smaller.fewer)], ['Total interest', whole(e.sooner.interest), whole(e.smaller.interest)], ['Interest saved', whole(e.sooner.saves), whole(e.smaller.saves)]] : [];
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="ea-amount" label="Loan amount" value={s.amount} set={put('amount')} bad={!amount} />
        <Slider id="ea-rate" label="Interest rate" shown={`${rate}% p.a.`} spoken={`${rate}% p.a.`} value={rate} min={KINDS.rate.min} max={KINDS.rate.max} step={0.05} set={(n) => put('rate')(+n.toFixed(2))} />
        <Slider id="ea-years" label="Original tenure" shown={`${years} years`} spoken={`${years} years`} value={years} min={KINDS.years.min} max={KINDS.years.max} set={(n) => put('years')(Math.round(n))} />
        <Typed id="ea-lump" label="One-time prepayment" value={s.lump} set={put('lump')} bad={lump === undefined} />
        <Slider id="ea-at" label="Prepayment month" shown={`Month ${at} (year ${Math.ceil(at / 12)})`} spoken={after(at)} value={at} min={1} max={last} set={(n) => put('at')(Math.round(n))} />
        <Typed id="ea-yearly" label="Extra payment every year" value={s.yearly} set={put('yearly')} bad={yearly === undefined} hint={e ? `Paid with every 12th instalment; 0 for none. One extra EMI is ${rs(e.emi)}.` : 'Paid with every 12th instalment; 0 for none.'} />
        <Choice id="ea-use" label="After the prepayment" value={s.use} items={[['tenure', 'Reduce tenure'], ['emi', 'Reduce EMI']]} set={put('use')} />
      </Controls>
      <div aria-live="polite" class="min-w-0">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 5 L or 5,00,000{amount ? ', or 0 for none' : ''}.</p>
          : lump! + yearly! === 0 ? <p class="text-ink">Enter a prepayment or an extra yearly payment to see what it saves.</p>
          : !e || !w ? <p class="text-ink">Not calculated: the prepayment must be less than the balance left in that month. Check the amounts.</p> : <>
            <Headline label="Total interest saved" value={whole(w.saves)} tone="good" badge={tenure ? `Loan ends ${e.sooner.fewer} months early` : `EMI falls to ${rs(e.smaller.emi)}`} />
            <Figures items={tenure
              ? [['EMI, unchanged', rs(e.emi)], ['Instalments paid', `${w.count} of ${e.months}`], ['Balance before prepaying', whole(e.balance)]]
              : [['EMI before', rs(e.emi)], ['EMI after', rs(e.smaller.emi)], ['Balance before prepaying', whole(e.balance)]]} />
            <figure class="mt-7 space-y-4">
              <figcaption class="text-sm text-ink-muted">Total interest on the loan</figcaption>
              {([['No prepayment', e.interest, 0], ['Reduce EMI', e.smaller.interest, e.smaller.saves], ['Reduce tenure', e.sooner.interest, e.sooner.saves]] as const).map(([name, paid, saved]) => (
                <AmountBar key={name} name={name} scale={e.interest} parts={[{ name: 'Interest paid', value: paid, wash: 'interest' }]} />
              ))}
            </figure>
            <div class="mt-7 w-fit max-w-full overflow-x-auto rounded-card border border-line" tabindex={0} role="region" aria-label="Reduce tenure beside reduce EMI">
              <table class="text-sm tabular-nums">
                <caption class="sr-only">The same prepayment used to reduce the tenure and to reduce the EMI</caption>
                <thead><tr class="border-b border-line text-ink-muted">{['', 'Reduce tenure', 'Reduce EMI'].map((h, i) => (i ? <th key={i} scope="col" class="px-2 py-2 text-right font-normal last:pr-3 sm:px-4">{h}</th> : <td key={i} />))}</tr></thead>
                <tbody>{rowsOf.map(([n, a, b]) => <tr key={n} class="text-ink"><th scope="row" class="px-2 py-1.5 pl-3 text-left font-normal sm:px-4">{n}</th>{[a, b].map((v, i) => <td key={i} class="whitespace-nowrap px-2 py-1.5 text-right last:pr-3 sm:px-4">{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p class="mt-4 text-sm text-ink">{e.sooner.saves > e.smaller.saves + 0.5
              ? `Reducing the tenure saves ${whole(e.sooner.saves - e.smaller.saves)} more than reducing the EMI, because the EMI stays at ${rs(e.emi)} and clears the balance faster.`
              : 'With this little of the loan left, both ways save about the same.'}</p>
            <Go href={scheduleHref({ amount: amount!, rate, tenure: years * 12, holiday: 0, treat: 'paid', ...(lump ? { prepay: { at, amount: lump, then: tenure ? 'sooner' as const : 'smaller' as const } } : {}) })} cta={cta} />
            {yearly! > 0 && <p class="mt-2 text-sm text-ink-muted">The schedule opens with the one-time prepayment. To include the yearly prepayments, add {rs(Math.round(yearly!))} there as a further lump sum for each year.</p>}
          </>}
      </div>
    </Bench>
  );
}
