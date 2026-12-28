/**
 * The CGTMSE calculator (AIO1; /project-report/cgtmse/): the share of a loan the guarantee covers for this borrower, the
 * fee by the loan's slab, and the rate the loan costs once the fee is counted. Every figure is engine/scheme-bench.ts
 * `cgtmseCover`'s.
 */
import { cgtmseCover, COVER_GROUPS, type CoverGroup } from '../../../engine/scheme-bench';
import { CGTMSE_RULES as G } from '../../../engine/guide-schemes';
import { lakhCrore } from '../../../engine/util';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go, SlabBar, MeetBar } from './workbench';
import { useBench, handoff, type Case, type SnapRow } from './use-bench';

type K = 'loan' | 'group' | 'rate' | 'years';
const KINDS = { loan: 'amount', group: COVER_GROUPS, rate: { min: 7, max: 18 }, years: { min: 1, max: 10 } } as const;
const TOP = G.slabs[G.slabs.length - 1].upTo, LOW = 100000;
export const GROUP_SHORT: Record<CoverGroup, string> = { general: 'General', micro: 'Micro enterprise', women: 'Woman or Agniveer', special: 'SC or ST, disability', northeast: 'North-East, J&K, Ladakh' };
const short = (n: number) => lakhCrore(n, { about: false }).replace('₹', '').replace(' lakh', ' L').replace(' crore', ' Cr');

export default function GuaranteeBench({ start, who, rows, base, holiday, cta }: { start: Case<K>; who: string; rows: SnapRow[]; base: { machinery: number; building: number; loan: number; [k: string]: number | string }; holiday: number; cta: string }) {
  const slabOf = (loan: number | undefined) => (loan ? G.slabs.find((x) => loan <= x.upTo) : undefined);
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows, (x) => { const v = slabOf(read(x.loan)); return v && String(v.upTo); });
  const loan = read(s.loan), rate = Number(s.rate), years = Number(s.years), group = s.group as CoverGroup;
  const c = loan ? cgtmseCover(loan, group, rate, years) : undefined, slab = c ? G.slabs.indexOf(c.fee.slab) : 0, lo = slab > 0 ? G.slabs[slab - 1].upTo : 0;
  const scale = (loan ?? base.loan) / base.loan, part = (n: number) => Math.round((n * scale) / 1000) * 1000;
  const href = handoff('cgtmse', base, { machinery: part(base.machinery), building: part(base.building), loan: loan ?? base.loan, rate: s.rate, tenure: years * 12 + holiday });
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="gu-loan" label="Loan amount" value={s.loan} set={put('loan')} bad={!loan || loan < LOW || loan > TOP} hint="From ₹1,00,000 to ₹10,00,00,000, without collateral." />
        <Choice id="gu-group" label="Borrower" value={group} items={(['general', 'micro', 'women', 'special', 'northeast'] as CoverGroup[]).map((g) => [g, GROUP_SHORT[g]])} set={put('group')} />
        <Slider id="gu-rate" label="Interest rate" shown={`${rate}% a year`} spoken={`${rate}% a year`} value={rate} min={7} max={18} step={0.25} set={put('rate')} />
        <Slider id="gu-years" label="Tenure" shown={`${years} ${years === 1 ? 'year' : 'years'}`} spoken={`${years} years`} value={years} min={1} max={10} set={(n) => put('years')(Math.round(n))} />
      </Controls>
      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {!loan ? <p class="text-ink">Still needed: the loan amount, such as 40 L or 40,00,000.</p>
          : loan > TOP ? <p class="text-ink">CGTMSE guarantees at most {rs(TOP)} for one borrower.</p>
          : !c ? <p class="text-ink">Not calculated: check the loan, the rate and the tenure.</p> : <>
            <Headline label="Guarantee cover" value={`${c.pct}%`} tone="plain" badge={`${rs(Math.round(c.covered))} of the loan`} />
            <MeetBar label="Share of loss if the loan fails" parts={[
              { name: 'CGTMSE', value: c.covered, shown: rs(Math.round(c.covered)), tone: 'gift' },
              { name: 'The bank', value: c.uncovered, shown: rs(Math.round(c.uncovered)), tone: 'loan' }]} />
            <Figures items={[['Fee a year', `${c.fee.ratePct.toFixed(2)}%`], ['Fee in the first year', rs(Math.round(c.fee.fee))], ['EMI', rs(c.emi)], ['EMI and fee a month', rs(Math.round(c.dueMonth))]]} />
            <SlabBar label="Standard fee by loan size" slabs={G.slabs.map((x) => ({ top: short(x.upTo), rate: `${x.ratePct.toFixed(2)}%` }))} at={{ slab, within: (loan - lo) / (G.slabs[slab].upTo - lo) }} />
            <p class="mt-4 text-sm text-ink">With the fee, the loan costs about {c.allInPct.toFixed(2)}% a year instead of {rate}%.{c.fee.concessions ? ` This borrower’s fee is ${G.concessionPct}% below the standard ${c.fee.standard.toFixed(2)}%.` : ''}</p>
            <Go href={href} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
