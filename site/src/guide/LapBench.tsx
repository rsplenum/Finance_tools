/**
 * The loan against property calculator (/eligibility/loan-against-property/, Gate 2): the property's value, the loan, the
 * rate and tenure, the income and the EMIs already paid, with the two shares a lender sets (LTV and FOIR) under one closed
 * More options. Beside them the EMI and the interest over the whole loan, and the loan asked for drawn against what the
 * property allows and what the income repays. Every figure is engine/lap.ts's `propertyLoanOn`.
 */
import { useState } from 'preact/hooks';
import { propertyLoanOn } from '../../../engine/lap';
import { inr } from '../../../engine/util';
import { MoreOptions } from '../fields';
import { read, num, rs } from './calc-parts';
import { Bench, Controls, Typed, Slider, Headline, Figures, Go, useSnap, useQuery } from './workbench';
import { AmountBar } from './bars';

export interface LapStart { value: number; loan: number; ratePct: number; years: number; income: number; running: number; ltvPct: number; foirPct: number }
interface S { value: string; loan: string; rate: number; years: number; income: string; running: string; ltv: string; foir: string }
const MONEY = ['value', 'loan', 'income', 'running'] as const, PCT = ['ltv', 'foir'] as const;
const KEYS = ['value', 'loan', 'rate', 'years', 'income', 'running', 'ltv', 'foir'] as const;
const whole = (n: number) => rs(Math.round(n));
const pct = (n: number) => `${Number(n.toFixed(1))}%`;
const RATE = { min: 7, max: 20 }, YEARS = { min: 1, max: 20 };

export default function LapBench({ start: c, who, rows, go }: { start: LapStart; who: string; rows: { key: string; set: Record<string, number | string> }[]; go: { href: string; cta: string } }) {
  const of = (x: Record<string, number | string>): S => ({ value: inr(Number(x.value)), loan: inr(Number(x.loan)), rate: Number(x.ratePct), years: Number(x.years), income: inr(Number(x.income)), running: inr(Number(x.running)), ltv: String(x.ltvPct), foir: String(x.foirPct) });
  const start = of({ ...c });
  const [s, setS] = useState<S>(start);
  const put = (k: keyof S) => (v: string | number) => setS((o) => ({ ...o, [k]: v }));
  const changed = KEYS.some((k) => s[k] !== start[k]);

  const value = read(s.value), loan = read(s.loan), income = read(s.income), running = read(s.running), ltv = num(s.ltv), foir = num(s.foir);
  const missing = [value === undefined && 'the property’s value', loan === undefined && 'the loan amount', income === undefined && 'the net monthly income', running === undefined && 'the existing EMIs',
    ltv === undefined && 'the share of the value lent', foir === undefined && 'the share of income for EMIs'].filter(Boolean) as string[];
  const l = missing.length ? undefined : propertyLoanOn({ value: value!, loan: loan!, ratePct: s.rate, years: s.years, income: income!, running: running!, ltvPct: ltv!, foirPct: foir! });

  const on = rows.find((r) => { const x = of(r.set); return KEYS.every((k) => x[k] === s[k]); })?.key;
  useSnap(on, (set) => setS(of(set)));
  const query = changed ? new URLSearchParams(KEYS.map((k) => [k, String(s[k]).replace(/,/g, '')])).toString() : '';
  useQuery(query, (q) => setS((o) => {
    const n = { ...o };
    for (const k of MONEY) { const v = q.get(k); if (v !== null && read(v) !== undefined) n[k] = inr(read(v)!); }
    for (const k of PCT) { const v = q.get(k); if (v !== null && num(v) !== undefined) n[k] = String(num(v)); }
    const r = num(q.get('rate') ?? ''), y = num(q.get('years') ?? '');
    if (r !== undefined && r >= RATE.min && r <= RATE.max) n.rate = r;
    if (y !== undefined && y >= YEARS.min && y <= YEARS.max) n.years = Math.round(y);
    return n;
  }));

  const overCap = !!l && loan! > l.cap, overIncome = !!l && loan! > l.carries, scale = l ? Math.max(loan!, l.cap, l.carries, 1) : 1;
  const years = `${s.years} ${s.years === 1 ? 'year' : 'years'}`;
  return (
    <Bench>
      <Controls told who={who} changed={changed} reset={() => setS(start)}>
        <Typed id="lp-value" label="Property’s market value" value={s.value} set={put('value')} bad={value === undefined} />
        <Typed id="lp-loan" label="Loan amount" value={s.loan} set={put('loan')} bad={loan === undefined} />
        <Slider id="lp-rate" label="Interest rate" shown={`${s.rate}%`} spoken={`${s.rate} per cent per year`} value={s.rate} min={RATE.min} max={RATE.max} step={0.05} set={(n) => put('rate')(Number(n.toFixed(2)))} />
        <Slider id="lp-years" label="Tenure" shown={years} spoken={years} value={s.years} min={YEARS.min} max={YEARS.max} set={put('years')} />
        <Typed id="lp-income" label="Net monthly income" value={s.income} set={put('income')} bad={income === undefined} hint="After income tax. For a business, the yearly profit after tax with depreciation added back, divided by 12." />
        <Typed id="lp-running" label="Existing EMIs per month" value={s.running} set={put('running')} bad={running === undefined} hint="Type 0 for none." />
        <MoreOptions what="the lender’s LTV and FOIR" class="-mt-px">
          <Typed id="lp-ltv" label="Loan to value (LTV)" unit="% of value" value={s.ltv} set={put('ltv')} bad={ltv === undefined} hint={`${c.ltvPct}% is assumed, the lower end of what lenders commonly finance.`} />
          <Typed id="lp-foir" label="Income for all EMIs (FOIR)" unit="% of income" value={s.foir} set={put('foir')} bad={foir === undefined} hint={`${c.foirPct}% is assumed. Each lender sets its own, by income.`} />
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {missing.length ? <p class="text-ink">Still needed: {missing.join(', ')}. Type an amount such as 70 L, 1.2 Cr or 70,00,000.</p>
          : !l ? <p class="text-ink">Not calculated: the value, the loan and the income must be above nil, and LTV and FOIR between 1% and 100%. Check those figures.</p> : <>
          <Headline label="Monthly EMI" value={whole(l.emi)} tone={l.fits ? 'good' : 'bad'}
            badge={l.fits ? 'Within both limits' : overCap && overIncome ? 'Above both limits' : overCap ? `Above the property limit by ${whole(loan! - l.cap)}` : `Above the income limit by ${whole(loan! - l.carries)}`} />
          <Figures items={[['Total interest', whole(l.interest)], ['Total repaid', whole(l.paid)], ['Loan to value', pct(l.ltvPct)], ['Maximum loan', whole(l.largest)], ['Limit set by', l.binds === 'property' ? 'The property' : 'The income'], ['Share of income on EMIs (FOIR)', pct(l.foirPct)]]} />
          <figure class="mt-7 space-y-3">
            <figcaption class="sr-only">The loan asked for beside the two limits, on one scale</figcaption>
            <AmountBar name="Loan amount" parts={[{ name: 'Loan', value: loan!, wash: l.fits ? 'cash' : 'principal' }]} scale={scale} />
            <AmountBar name={`Property’s limit, ${pct(ltv!)} of its value`} parts={[{ name: 'Property', value: l.cap, wash: 'interest' }]} scale={scale} />
            <AmountBar name={`Income limit, ${whole(l.room)} per month for the new EMI`} parts={[{ name: 'Income', value: l.carries, wash: 'plain' }]} scale={scale} />
          </figure>
          <Go href={go.href} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}
