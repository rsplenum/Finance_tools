/**
 * The PMEGP calculator (AIO1; /project-report/pmegp/): a project cost split into the owner's share, the subsidy and the
 * loan the EMIs repay. Every figure is engine/scheme-bench.ts `pmegpBench`'s.
 */
import { pmegpBench, SCHEME_RULES } from '../../../engine/scheme-bench';
import type { Activity, Area, Category } from '../../../engine/guide-schemes';
import { lakhCrore } from '../../../engine/util';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go, MeetBar } from './workbench';
import { useBench, handoff, type Case, type SnapRow } from './use-bench';

type K = 'cost' | 'activity' | 'category' | 'area' | 'rate' | 'years';
const Y = SCHEME_RULES.pmegp.years;
const KINDS = { cost: 'amount', activity: ['manufacturing', 'service'], category: ['general', 'special'], area: ['urban', 'rural'], rate: { min: 7, max: 18 }, years: { min: Y.from, max: Y.to } } as const;

export default function SubsidyBench({ start, who, rows, base, holiday, cta }: { start: Case<K>; who: string; rows: SnapRow[]; base: { machinery: number; building: number; loan: number; [k: string]: number | string }; holiday: number; cta: string }) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const cost = read(s.cost), rate = Number(s.rate), years = Number(s.years);
  const p = cost ? pmegpBench(cost, s.category as Category, s.area as Area, s.activity as Activity, rate, years) : undefined, x = p?.split;
  const scale = (cost ?? Number(start.cost)) / Number(start.cost), part = (n: number) => (scale === 1 ? n : Math.round((n * scale) / 1000) * 1000);
  const href = handoff('pmegp', base, { machinery: part(base.machinery), building: part(base.building), loan: part(base.loan), rate: s.rate, tenure: years * 12 + holiday, category: s.category, area: s.area, activity: s.activity });
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Typed id="su-cost" label="Project cost, without land" value={s.cost} set={put('cost')} bad={!cost} hint="Machines, building and working capital." />
        <Choice id="su-activity" label="Activity" value={s.activity} items={[['manufacturing', 'Manufacturing'], ['service', 'Business or service']]} set={put('activity')} />
        <Choice id="su-category" label="Applicant" value={s.category} items={[['general', 'General'], ['special', 'Special']]} set={put('category')} hint="Special: women, SC, ST, OBC, minorities, ex-servicemen, transgender persons, persons with disabilities, and the North-East, hill and border areas." />
        <Choice id="su-area" label="Area" value={s.area} items={[['urban', 'Urban'], ['rural', 'Rural']]} set={put('area')} />
        <Slider id="su-rate" label="Interest rate" shown={`${rate}% p.a.`} spoken={`${rate}% p.a.`} value={rate} min={7} max={18} step={0.25} set={put('rate')} />
        <Slider id="su-years" label="Repayment after the moratorium" shown={`${years} years`} spoken={`${years} years`} value={years} min={Y.from} max={Y.to} set={(n) => put('years')(Math.round(n))} />
      </Controls>
      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {!cost ? <p class="text-ink">Still needed: the project cost, such as 15 L or 15,00,000.</p>
          : !p || !x ? <p class="text-ink">Not calculated: check the cost, the rate and the tenure.</p> : <>
            <Headline label="Margin money subsidy" value={rs(Math.round(x.margin))} tone="good" badge={`${x.ratePct}% of ${x.capped ? lakhCrore(x.ceiling, { about: false }) : 'the project cost'}`} />
            <MeetBar label="How the project cost is met" parts={[
              { name: `Own contribution, ${x.ownPct}%`, value: x.own, shown: rs(Math.round(x.own)), tone: 'own' },
              { name: 'Subsidy', value: x.margin, shown: rs(Math.round(x.margin)), tone: 'gift' },
              { name: 'Loan left after subsidy', value: x.repaid, shown: rs(Math.round(x.repaid)), tone: 'loan' }]} />
            <Figures items={[[`Bank finance, ${100 - x.ownPct}%`, rs(Math.round(x.loan))], ['EMI after the subsidy', rs(p.emi)], ['EMI without it', rs(p.emiWithout)]]} />
            <p class="mt-4 text-sm text-ink">{x.capped ? `The subsidy is calculated on at most ${rs(x.ceiling)} of project cost. The bank may finance the cost above that, with no subsidy on it. ` : ''}The bank keeps the subsidy as a deposit for {SCHEME_RULES.pmegp.lockYears} years, then adjusts it against the loan.</p>
            <Go href={href} cta={cta} />
          </>}
      </div>
    </Bench>
  );
}
