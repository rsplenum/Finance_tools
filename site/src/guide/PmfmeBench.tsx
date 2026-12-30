/**
 * The PMFME calculator (AIO2): one eligible cost split into the owner's share, the 35% grant and the loan, for a food unit
 * or a group's shared facility, with the EMI before and after the grant. The figures are engine/scheme-bench.ts's.
 */
import { lakhCrore } from '../../../engine/util';
import { pmfmeBench, type PmfmeUnit } from '../../../engine/scheme-bench';
import { PMFME } from '../../../engine/report';
import { read, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Choice, Headline, Figures, Go, MeetBar } from './workbench';
import { useBench, handoff, type Case, type SnapRow } from './use-bench';

type K = 'unit' | 'cost' | 'rate' | 'years';
const KINDS = { unit: ['unit', 'group'], cost: 'amount', rate: { min: 7, max: 18 }, years: { min: 3, max: 10 } } as const;
interface Props { start: Case<K>; who: string; rows: SnapRow[]; base: { machinery: number; building: number; loan: number; [k: string]: number | string }; holiday: number; cta: string }

export default function PmfmeBench({ start, who, rows, base, holiday, cta }: Props) {
  const { s, put, changed, reset } = useBench<K>(start, KINDS, rows);
  const cost = read(s.cost), rate = Number(s.rate), years = Number(s.years), group = s.unit === 'group';
  const x = cost ? pmfmeBench(cost, s.unit as PmfmeUnit, rate, years) : undefined, whole = (n: number) => rs(Math.round(n));
  // The sample unit's machinery, building and loan move together with the eligible cost; the report then works its own split.
  const scale = (cost ?? Number(start.cost)) / Number(start.cost), part = (n: number) => (scale === 1 ? n : Math.round((n * scale) / 1000) * 1000);
  const href = group ? '/project-report/' : handoff('pmfme', base, { machinery: part(base.machinery), building: part(base.building), loan: part(base.loan), rate: s.rate, tenure: years * 12 + holiday });
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={reset}>
        <Choice id="pf-unit" label="Applicant" value={s.unit} items={[['unit', 'One food unit'], ['group', 'Group facility']]} set={put('unit')} hint="A group facility is shared processing, storage or packing run by a farmer producer organisation (FPO), a self-help group or a co-operative." />
        <Typed id="pf-cost" label="Eligible project cost" value={s.cost} set={put('cost')} bad={!cost} hint={`Machinery, and a building of up to ${PMFME.civilMaxPct}% of this cost. Leave out land and working capital.`} />
        <Slider id="pf-rate" label="Interest rate" shown={`${rate}% p.a.`} spoken={`${rate}% p.a.`} value={rate} min={KINDS.rate.min} max={KINDS.rate.max} step={0.25} set={put('rate')} />
        <Slider id="pf-years" label="Repayment after the moratorium" shown={`${years} years`} spoken={`${years} years`} value={years} min={KINDS.years.min} max={KINDS.years.max} set={(n) => put('years')(Math.round(n))} />
      </Controls>
      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {!cost ? <p class="text-ink">Still needed: the eligible project cost, such as 20 L or 20,00,000.</p>
          : !x ? <p class="text-ink">Not calculated: check the cost, the rate and the tenure.</p> : <>
            <Headline label="PMFME grant" value={whole(x.grant)} tone="good" badge={x.capped ? `capped at ${lakhCrore(x.ceiling, { about: false })}` : `${x.subsidyPct}% of the eligible cost`} />
            <MeetBar label="Split of the eligible cost" parts={[
              { name: `Own contribution, ${x.ownPct}%`, value: x.own, shown: whole(x.own), tone: 'own' },
              { name: 'Grant', value: x.grant, shown: whole(x.grant), tone: 'gift' },
              { name: 'Loan left after the grant', value: x.repaid, shown: whole(x.repaid), tone: 'loan' }]} />
            <Figures items={[['Bank loan sanctioned', whole(x.loan)], ['EMI after the grant', rs(x.emi)], ['EMI without it', rs(x.emiWithout)]]} />
            <p class="mt-4 text-sm text-ink">{x.capped ? `${x.subsidyPct}% of the cost is ${whole(x.worked)}, but PMFME pays at most ${whole(x.ceiling)}, so you get ${whole(x.worked - x.grant)} less. ` : ''}The bank keeps the grant in a separate account for {PMFME.lockInYears} years, then adjusts it against the loan.{group ? ' The project report calculates the grant for one food unit only. For a group facility, enter the project there without the grant.' : ''}</p>
            <Go href={href} cta={group ? 'Open the project report' : cta} />
          </>}
      </div>
    </Bench>
  );
}
