/**
 * The eligibility page (ELIG1, D-BIZ-32): questions on the left, the answer and its paper on the right (below on a phone).
 * The default path asks eight fields with one income line (rule 17): the loan, an income's kind and amount, running EMIs,
 * age, rate, tenure (blank: the longest) and the loan wanted. Every figure is the engine's (`engine/eligibility.ts`),
 * worked twice (`eligibility-check.ts`); the page words them and adds nothing. It opens empty (EMPTY1).
 */
import { useMemo, useState } from 'preact/hooks';
import { parseAmount } from '../../../engine/parse';
import { lakhCrore, rs } from '../../../engine/util';
import { ELIG_DATA, INCOMES, LOANS, incomeRule, type IncomeKind, type LoanKind, type EligInput } from '../../../engine/eligibility';
import { checkedEligibility } from '../../../engine/eligibility-check';
import { readBack } from '../amount';
import { BUTTON, Choice, SelectField, SourceNote, TextField } from '../fields';
import { Downloads } from '../Downloads';
import { eligibilityDoc } from './document';
import { MISSING, PER, W, loanName, noRoomLine, noTenureLine, pct, tenureWhy } from './words';

interface Line { kind: IncomeKind | ''; amount: string }
interface State { loan?: LoanKind; lines: Line[]; running: string; age: string; rate: string; years: string; wanted: string }
const EMPTY: State = { lines: [{ kind: '', amount: '' }], running: '', age: '', rate: '', years: '', wanted: '' };

const num = (t: string) => { const n = parseAmount(t); return n === undefined || !Number.isFinite(n) ? undefined : n; };
const plain = (t: string) => { const s = t.trim(); if (!s) return undefined; const n = Number(s.replace(/%|years?|yrs?/gi, '').trim()); return Number.isFinite(n) ? n : undefined; };

function inputOf(s: State): EligInput {
  const running = num(s.running), age = plain(s.age), rate = plain(s.rate), years = plain(s.years), wanted = num(s.wanted);
  return {
    loan: s.loan,
    incomes: s.lines.filter((l) => l.kind).map((l) => ({ kind: l.kind as IncomeKind, amount: num(l.amount) })),
    running: running !== undefined && running >= 0 ? running : undefined,
    age: age !== undefined && age >= 18 && age < 100 ? Math.floor(age) : undefined,
    ratePct: rate !== undefined && rate > 0 && rate < 40 ? rate : undefined,
    years: years !== undefined && years >= 1 ? Math.floor(years) : undefined,
    wanted: wanted !== undefined && wanted > 0 ? wanted : undefined,
  };
}

/** The counted income as one bar: running EMIs, the new loan's EMI, and what is left to live on. */
function Split({ counted, running, emi, left, room }: { counted: number; running: number; emi: number; left: number; room?: boolean }) {
  const w = (n: number) => `${(n / counted) * 100}%`;
  const parts = [
    { n: running, label: 'Running EMIs', cls: 'bg-ink/35' },
    { n: emi, label: room ? 'Room for a new EMI' : 'New EMI', cls: 'bg-ink' },
    { n: left, label: 'Rest of the income counted', cls: 'bg-ink/10' },
  ].filter((p) => p.n > 0);
  return <figure data-testid="elig-split" class="mt-5">
    <div class="flex h-4 w-full overflow-hidden rounded-full" aria-hidden="true">{parts.map((p) => <span key={p.label} class={p.cls} style={{ width: w(p.n) }} />)}</div>
    <figcaption class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
      {parts.map((p) => <span key={p.label} class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`inline-block size-2.5 rounded-full ${p.cls}`} />{p.label} {rs(p.n)}</span>)}
    </figcaption>
  </figure>;
}

export function EligibilityTool() {
  const [s, setS] = useState<State>(EMPTY);
  const set = (p: Partial<State>) => setS((o) => ({ ...o, ...p }));
  const setLine = (k: number, p: Partial<Line>) => setS((o) => ({ ...o, lines: o.lines.map((l, j) => (j === k ? { ...l, ...p } : l)) }));
  const input = useMemo(() => inputOf(s), [s]);
  const e = useMemo(() => checkedEligibility(input), [input]);
  const loan = loanName(s.loan);
  const said = (t: string) => readBack(t) || undefined;

  const answer = e.counted === undefined
    ? <p data-testid="elig-empty" class="text-ink-muted">Give an income and its amount: the largest loan it carries shows here as you type.</p>
    : <>
      {e.largest !== undefined ? <>
        <p class="text-sm text-ink-muted">The largest {loan} your income carries</p>
        <p data-testid="elig-largest" class="mt-1 text-hero leading-none text-ink">{lakhCrore(e.largest)}</p>
        <p data-testid="elig-largest-line" class="mt-3 text-pretty text-ink">{rs(e.largest)} at an EMI of <b>{rs(e.largestEmi!)}</b> a month for {e.tenure!.years} years at {input.ratePct}%.</p>
      </> : e.noTenure
        ? <p data-testid="elig-notenure" class="text-pretty text-ink">{noTenureLine(e, loan)}</p>
        : e.noRoom
        ? <p data-testid="elig-noroom" class="text-pretty text-ink">{noRoomLine(e)}</p>
        : <>
          <p class="text-sm text-ink-muted">Room for a new EMI</p>
          <p data-testid="elig-room" class="mt-1 text-hero leading-none text-ink">{rs(e.room!)}<span class="text-base text-ink-muted"> a month</span></p>
          <p class="mt-3 text-sm text-ink-muted">Give {[!s.loan && 'the loan', input.ratePct === undefined && 'the rate'].filter(Boolean).join(' and ')} for the loan it carries.</p>
        </>}
      <Split counted={e.counted} running={e.split!.running} emi={e.split!.emi} left={e.split!.rest} room={e.largest === undefined} />
      {e.wanted && <p data-testid="elig-wanted" data-fits={e.wanted.fits} class={`mt-5 border-l-4 pl-3 text-pretty ${e.wanted.fits ? 'border-ink' : 'border-warn'}`}>
        {e.wanted.fits
          ? <>The {lakhCrore(e.wanted.amount)} you want fits: its EMI of {rs(e.wanted.emi)} leaves {rs(e.wanted.spare)} a month of the room.</>
          : <>The {lakhCrore(e.wanted.amount)} you want needs an EMI of {rs(e.wanted.emi)}. A lender would need to count <b>{rs(e.wanted.incomeNeeded)}</b> of income a month: <b>{rs(e.wanted.more)} more</b> than now.</>}
      </p>}
      {e.missing.length > 0 && <p data-testid="elig-provisional" class="mt-5 text-sm text-warn">Provisional, still to give: {e.missing.map((m) => MISSING[m].toLowerCase()).join(', ')}.</p>}
      {!e.check.ok && <p data-testid="elig-withheld" class="mt-5 text-sm text-bad">The figures did not agree when worked out twice, so the loan is not shown.</p>}
    </>;

  return <div class="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-14">
    <header class="lg:col-span-2 lg:max-w-3xl">
        <p data-testid="tool-kind" class="caps text-ink-muted">{W.kind}</p>
        <h1 class="mt-3 text-balance text-hero text-ink">{W.title}</h1>
        <p class="mt-4 max-w-prose text-pretty text-ink-muted">{W.lead}</p>
    </header>
    <div>
      <form id="elig-questions" data-testid="elig-questions" class="-mt-4 lg:-mt-6" onSubmit={(ev) => ev.preventDefault()}>
        <Choice<LoanKind> name="fld-loan" legend="Which loan?" columns value={s.loan} onChange={(v) => set({ loan: v })}
          options={LOANS.map((l) => ({ value: l.id as LoanKind, label: l.label, hint: `Up to ${l.maxYears} years` }))} />
        <fieldset class="mt-6 min-w-0">
          <legend class="block font-medium text-ink">Your income</legend>
          <p class="mt-1 text-sm text-ink-muted">Add each kind you have: a lender counts each its own way.</p>
          {s.lines.map((l, k) => {
            const r = l.kind ? incomeRule(l.kind) : undefined;
            return <div key={k} data-testid={`elig-line-${k}`} class="mt-3 grid gap-x-3 sm:grid-cols-2 sm:grid-rows-[auto_auto_auto]">
              <SelectField class="grid grid-rows-subgrid row-span-3 content-start" id={`fld-kind-${k}`} label={k ? `Income ${k + 1}` : 'Kind of income'} value={l.kind} placeholder="Choose"
                options={INCOMES.map((i) => ({ value: i.id, label: i.label }))} onChange={(v) => setLine(k, { kind: v as IncomeKind })} />
              <TextField id={`fld-amount-${k}`} label={r ? `Amount ${PER[r.period]}` : 'Amount'} unit="₹" value={l.amount} inputMode="decimal"
                onCommit={(t) => setLine(k, { amount: t })} said={said(l.amount)} hint={r?.hint} />
            </div>;
          })}
          <div class="mt-2 flex flex-wrap gap-2">
            <button type="button" data-testid="elig-add" class={BUTTON} onClick={() => set({ lines: [...s.lines, { kind: '', amount: '' }] })}>Add another income</button>
            {s.lines.length > 1 && <button type="button" class={BUTTON} onClick={() => set({ lines: s.lines.slice(0, -1) })}>Remove the last</button>}
          </div>
        </fieldset>
        <div class="mt-6 grid gap-x-3 gap-y-2 sm:grid-cols-2">
          <TextField id="fld-running" label="Running EMIs a month" unit="₹" value={s.running} inputMode="decimal" onCommit={(t) => set({ running: t })}
            said={said(s.running) ?? (s.running.trim() === '0' ? 'None' : undefined)} hint="All loans you repay now; 0 if none" />
          <TextField id="fld-age" label="Your age" unit="years" value={s.age} inputMode="numeric" onCommit={(t) => set({ age: t })} hint="The elder's, with a co-borrower" />
          <TextField id="fld-rate" label="Rate of interest" unit="%" value={s.rate} inputMode="decimal" onCommit={(t) => set({ rate: t })} hint="A year, as the lender quotes" />
          <TextField id="fld-years" label="Tenure" unit="years" value={s.years} inputMode="numeric" onCommit={(t) => set({ years: t })} hint="Blank for the longest allowed" />
        </div>
        <div class="mt-2 grid sm:grid-cols-2">
          <TextField id="fld-wanted" label="The loan you want" unit="₹" value={s.wanted} inputMode="decimal" onCommit={(t) => set({ wanted: t })}
            said={said(s.wanted)} hint="If you have one in mind" />
        </div>
      </form>
    </div>

    <div class="lg:sticky lg:top-20 lg:self-start">
      <section id="elig-answer" data-testid="elig-answer" aria-live="polite" class="rounded-panel bg-surface p-5 sm:p-7">
        <h2 class="sr-only">The answer</h2>
        {answer}
      </section>
      {e.counted !== undefined && <details id="how" class="mt-6">
        <summary class="flex min-h-11 cursor-pointer items-center font-medium text-ink">How this is worked out</summary>
        <table data-testid="elig-lines" class="mt-2 w-full text-sm">
          <thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Income</th><th class="py-1 text-right font-normal">A month</th><th class="py-1 text-right font-normal">Counted</th></tr></thead>
          <tbody>
            {e.lines.map((l, k) => <tr key={k} class="border-t border-line"><td class="py-1.5">{l.label}<span class="block text-ink-muted">{pct(l.share)} counted: {incomeRule(l.kind).why.toLowerCase()}</span></td>
              <td class="py-1.5 text-right tabular-nums">{rs(l.monthly)}</td><td class="py-1.5 text-right tabular-nums">{rs(l.counted)}</td></tr>)}
            <tr class="border-t border-ink font-medium"><td class="py-1.5">Income counted</td><td /><td class="py-1.5 text-right tabular-nums">{rs(e.counted)}</td></tr>
          </tbody>
        </table>
        <ol class="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-pretty">
          <li>All EMIs may take {pct(e.foirPct!)} of the income counted (FOIR): {rs(e.cap!)} a month.</li>
          <li>Less running EMIs {e.running === undefined ? '(not given yet)' : rs(e.running)}: {rs(e.room!)} a month for the new EMI.</li>
          {e.tenure && <li>Tenure {e.tenure.years} years: {tenureWhy(e)}.</li>}
          {e.largest !== undefined && <li>The loan whose EMI fits that room at {input.ratePct}% over {e.months} months, rounded down to the thousand: {rs(e.largest)}.</li>}
        </ol>
        <SourceNote what="Where these levels come from" reviewBy={ELIG_DATA.reviewBy}>{ELIG_DATA.status} Source: {ELIG_DATA.source}, as of {ELIG_DATA.date.split('-').reverse().join('-')}.</SourceNote>
      </details>}
      {e.counted !== undefined && <section class="mt-6" data-testid="elig-downloads">
        <h2 class="font-medium text-ink">Take it to the lender</h2>
        <Downloads pre="elig" cards doc={(today) => eligibilityDoc(input, e, today)} name={(k) => `${loan.replace(/\s+/g, '-')}-eligibility.${k}`} />
      </section>}
    </div>
  </div>;
}
