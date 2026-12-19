/**
 * The CGTMSE workbench (/project-report/cgtmse/, RuleWorkbench.astro): the loans covered on a slider from ₹10 lakh to
 * ₹10 crore, the years of EMIs and the three groups that each take 10% off; the loan's rate, the limit inside the cover and
 * the months before the first EMI under one closed More options, opened on Kiran Packaging's. Beside them the fee a year,
 * the first twelve months' fee and the fee over the loan, all from engine/guide-schemes.ts `cgtmseLoan`, and the slabs
 * with the loan marked. Rates and groups come from engine/data/report.json alone (CGTMSE_RULES).
 */
import { useState } from 'preact/hooks';
import { cgtmseLoan, CGTMSE_RULES as G } from '../../../engine/guide-schemes';
import { inr, lakhCrore } from '../../../engine/util';
import { MoreOptions } from '../fields';
import type { Calc } from './report-guides';
import { read, num, rs } from './calc-parts';
import { Bench, Controls, Slider, Typed, Pills, Headline, Figures, Sum, SlabBar, Go, useSnap, useQuery } from './workbench';

type C = Extract<Calc, { kind: 'cgtmse' }>;
interface S { cover: string; groups: boolean[]; years: number; limit: string; rate: string; hold: string }
const LOW = 1000000, TOP = G.slabs[G.slabs.length - 1].upTo;
/** The groups in a few words for the pills; the data's whole words show under them for each one that is on. */
const SHORT = ['Woman, SC/ST, disability, Agniveer or transgender', 'North-East, J&K, Ladakh or aspirational district', 'ZED-certified'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const short = (n: number) => lakhCrore(n, { about: false }).replace('₹', '').replace(' lakh', ' L').replace(' crore', ' Cr');
const amount = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);

export default function CgtmseBench({ calc: c, who, go }: { calc: C; who: string; go: { href: string; cta: string } }) {
  const start: S = { cover: amount(c.cover), groups: [...c.concessions], years: c.years, limit: amount(c.limit), rate: String(c.ratePct), hold: String(c.holidayMonths) };
  const [s, setS] = useState<S>(start);
  const put = <K extends keyof S>(k: K) => (v: S[K]) => setS((o) => ({ ...o, [k]: v }));
  const changed = JSON.stringify(s) !== JSON.stringify(start);

  const cover = read(s.cover), limit = read(s.limit), rate = num(s.rate), hold = num(s.hold), count = s.groups.filter(Boolean).length;
  const missing = [cover === undefined && 'the loans covered', limit === undefined && 'the working-capital limit', rate === undefined && 'the interest rate', (hold === undefined || !Number.isInteger(hold)) && 'the months before the first EMI'].filter(Boolean) as string[];
  const why = missing.length ? `Still needed: ${missing.join(', ')}.`
    : cover! > TOP ? `CGTMSE covers at most ${rs(TOP)} for one unit.`
    : cover! <= limit! ? 'The working-capital limit is part of the loans covered: make it less than them, or nil.' : undefined;
  const loan = why ? undefined : cgtmseLoan({ cover: cover!, limit: limit!, ratePct: rate!, years: s.years, holidayMonths: hold!, disbursed: c.disbursed, concessions: count });

  const slab = loan ? G.slabs.indexOf(loan.fee.slab) : -1;
  useSnap(slab >= 0 ? String(G.slabs[slab].upTo) : undefined, (set) => setS((o) => ({ ...o, cover: amount(Number(set.cover)) })));
  const query = changed ? new URLSearchParams({ cover: s.cover.replace(/,/g, ''), groups: s.groups.map(Number).join(''), years: String(s.years), limit: s.limit.replace(/,/g, ''), rate: s.rate, hold: s.hold }).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o }, a = (k: string) => { const v = q.get(k); return v === null ? undefined : read(v); };
    if (a('cover') !== undefined) n.cover = amount(a('cover')!);
    if (a('limit') !== undefined) n.limit = amount(a('limit')!);
    const g = q.get('groups'); if (g && /^[01]{3}$/.test(g)) n.groups = [...g].map((x) => x === '1');
    const y = num(q.get('years') ?? ''); if (y !== undefined && Number.isInteger(y) && y >= 1 && y <= 15) n.years = y;
    const r = num(q.get('rate') ?? ''); if (r !== undefined && r > 0) n.rate = String(r);
    const h = num(q.get('hold') ?? ''); if (h !== undefined && Number.isInteger(h) && h >= 0) n.hold = String(h);
    return n;
  }));

  const [yy, mm] = c.disbursed.split('-').map(Number), drawn = `${MONTHS[mm - 1]} ${yy}`;
  const lo = slab > 0 ? G.slabs[slab - 1].upTo : 0, within = loan ? (cover! - lo) / (G.slabs[slab].upTo - lo) : 0;
  const rate2 = (n: number) => `${n.toFixed(G.rateDecimals)}%`;
  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setS(start)}>
        <Slider id="cg-cover" label="Loans covered" shown={cover === undefined ? 'Not set' : rs(Math.round(cover))} spoken={cover === undefined ? 'not set' : lakhCrore(cover)} value={cover ?? LOW} min={LOW} max={TOP} log
          set={(n) => put('cover')(inr(Math.round(n / 10000) * 10000))} hint="The term loan and the working-capital limit together." />
        <Typed id="cg-cover-typed" label="Or type the amount" value={s.cover} set={put('cover')} bad={cover === undefined || cover > TOP} />
        <Slider id="cg-years" label="Years of EMIs" shown={`${s.years} ${s.years === 1 ? 'year' : 'years'}`} spoken={`${s.years} years`} value={s.years} min={1} max={15} set={(n) => put('years')(Math.round(n))} />
        <Pills label="The unit is" items={SHORT.map((label, k) => ({ label, on: s.groups[k] }))} toggle={(k) => put('groups')(s.groups.map((x, j) => (j === k ? !x : x)))}
          hint={`${G.concessionPct}% off the rate for each.${s.groups.some(Boolean) ? ' ' + G.groups.filter((_, k) => s.groups[k]).join('. ') + '.' : ''}`} />
        <MoreOptions what="the loan’s rate and dates" class="mt-2">
          <Typed id="cg-limit" label="Working-capital limit, part of the loans covered" value={s.limit} set={put('limit')} bad={limit === undefined} />
          <Typed id="cg-rate" label="Interest rate on the term loan" value={s.rate} set={put('rate')} unit="% a year" bad={rate === undefined} />
          <Typed id="cg-hold" label="Months before the first EMI" value={s.hold} set={put('hold')} unit="months" bad={hold === undefined} hint={`Drawn in ${drawn}, as in the example.`} />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {why ? <p class="text-ink">{why}</p> : !loan ? <p class="text-ink">Not worked out: check that the rate and the years are above nil.</p> : <>
          <Headline label="Fee a year" value={rate2(loan.fee.ratePct)} tone="plain"
            badge={`Slab ${slab + 1} of ${G.slabs.length}: up to ${lakhCrore(G.slabs[slab].upTo, { about: false })}`} />
          <SlabBar label="The slabs, by the loans covered" slabs={G.slabs.map((x) => ({ top: short(x.upTo), rate: rate2(x.ratePct) }))} at={{ slab, within }} />
          <Figures items={[
            ['First 12 months', rs(Math.round(loan.firstYear))],
            [`Over ${s.years} ${s.years === 1 ? 'year' : 'years'} of EMIs`, rs(Math.round(loan.total))],
            ['Term loan covered', rs(Math.round(loan.termLoan))],
          ]} />
          <Sum name="Fee a year" op="×" terms={[`slab ${rate2(loan.fee.standard)}`, count ? `${100 - G.concessionPct * count}% for ${count === 1 ? 'one group' : `${count} groups`}` : 'no group']} result={rate2(loan.fee.ratePct)} />
          <Sum name="First 12 months" op="×" terms={[rs(Math.round(cover!)), rate2(loan.fee.ratePct)]} result={rs(Math.round(loan.firstYear))} />
          <Go href={go.href} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}
