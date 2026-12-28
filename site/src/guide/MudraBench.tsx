/**
 * The Mudra calculator (AIO1; /project-report/mudra/): the loan's level, its EMI, the guarantee fee, and the month's cash
 * against both, before and after what the household takes. Every figure is engine/scheme-bench.ts `mudraBench`'s.
 */
import { mudraBench } from '../../../engine/scheme-bench';
import { MUDRA_LEVELS } from '../../../engine/guide-schemes';
import { lakhCrore } from '../../../engine/util';
import { ratio } from '../worked/Mend';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go } from './workbench';
import { RatioBar } from './bars';
import { useBench, handoff, type Case, type SnapRow } from './use-bench';

type K = 'loan' | 'tarun' | 'surplus' | 'drawings' | 'rate' | 'years';
const KINDS = { loan: 'amount', tarun: ['no', 'yes'], surplus: 'amount', drawings: 'amount', rate: { min: 7, max: 18 }, years: { min: 1, max: 7 } } as const;
const TOP = MUDRA_LEVELS[MUDRA_LEVELS.length - 1].upTo;

export default function MudraBench({ start, who, rows, level, base, holiday, cta }: { start: Case<K>; who: string; rows: SnapRow[]; level: number; base: Record<string, number | string>; holiday: number; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const loan = read(s.loan), surplus = read(s.surplus), drawings = read(s.drawings), rate = Number(s.rate), years = Number(s.years);
  const missing = [!loan && 'the loan', surplus === undefined && 'the month’s cash surplus', drawings === undefined && 'the household drawings (0 if none)'].filter(Boolean) as string[];
  const m = missing.length ? undefined : mudraBench({ loan: loan!, tarunRepaid: s.tarun === 'yes', ratePct: rate, years, surplusMonth: surplus!, drawingsMonth: drawings! });
  const tone = !m || m.coverAfter < 1 ? 'bad' : m.coverAfter < level ? 'plain' : 'good', two = (n: number) => `${ratio(n, level)} times`;
  const href = handoff('mudra', base, { machinery: loan ?? 0, loan: loan ?? 0, rate: s.rate, tenure: years * 12 + holiday, tarun: s.tarun });
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="mu-loan" label="Loan amount, term loan and limit together" value={s.loan} set={put('loan')} bad={!loan || loan > TOP} hint="From ₹50,000 to ₹20,00,000." />
        {loan !== undefined && loan > MUDRA_LEVELS[2].upTo && loan <= TOP && <Choice id="mu-tarun" label="Earlier Tarun loan, taken and repaid" value={s.tarun} items={[['no', 'No'], ['yes', 'Yes']]} set={put('tarun')} />}
        <Slider id="mu-rate" label="Interest rate" shown={`${rate}% a year`} spoken={`${rate}% a year`} value={rate} min={7} max={18} step={0.25} set={put('rate')} />
        <Slider id="mu-years" label="Tenure" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={7} set={(n) => put('years')(Math.round(n))} />
        <Typed id="mu-surplus" label="Business cash surplus a month" value={s.surplus} set={put('surplus')} bad={surplus === undefined} hint="Sales less every cost and tax, before any EMI." />
        <Typed id="mu-drawings" label="Household drawings a month" value={s.drawings} set={put('drawings')} bad={drawings === undefined} hint="Money taken from the business each month for household expenses." />
      </Controls>
      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}.</p>
          : loan! > TOP ? <p class="text-ink">Mudra stops at {rs(TOP)}. A larger loan can go under <a href="/project-report/cgtmse/" class="text-link underline underline-offset-2">CGTMSE’s guarantee</a>.</p>
          : !m ? <p class="text-ink">Not calculated: check the loan, the rate and the tenure.</p> : <>
            <Headline label="Mudra level" value={m.fit.level!.label} tone={m.blocked ? 'bad' : 'plain'}
              badge={m.blocked ? 'Needs a repaid Tarun loan first' : `Loans up to ${lakhCrore(m.fit.level!.upTo, { about: false })}`} />
            {m.blocked && <p class="mt-3 text-sm text-ink">Above {rs(MUDRA_LEVELS[2].upTo)} only a borrower who took a Tarun loan and repaid it can apply. A first loan stops at {rs(MUDRA_LEVELS[2].upTo)}.</p>}
            <Figures items={[['EMI', rs(m.emi)], ['Guarantee fee, first year', rs(Math.round(m.feeYear))], ['EMI and fee a month', rs(Math.round(m.dueMonth))]]} />
            <div class="mt-7 space-y-5">
              <RatioBar name="Cash cover before household drawings" shown={two(m.coverBefore)} value={m.coverBefore} level={level} scale={Math.max(3, m.coverBefore)} />
              <RatioBar name="Cash cover after household drawings" shown={two(m.coverAfter)} value={m.coverAfter} level={level} scale={Math.max(3, m.coverBefore)} />
            </div>
            <p class={`mt-4 text-sm ${tone === 'bad' ? 'text-bad' : 'text-ink'}`}>{m.leftMonth < 0 ? `Short by ${rs(Math.round(-m.leftMonth))} a month: the EMI, the fee and the drawings come to more than the surplus.` : `${rs(Math.round(m.leftMonth))} left each month after the EMI, the fee and the drawings.`}</p>
            <Go href={href} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
