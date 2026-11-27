/**
 * The eligibility page (ELIG1, D-BIZ-32; Rahul's norms of 27-11-2026): questions on the left, the answer and its paper on
 * the right (below on a phone). The default path asks eight fields with one applicant and one income (rule 17): the loan,
 * the age, an income's kind and amount, running EMIs, rate, tenure (blank: the longest) and the loan wanted. A field joins
 * only when an answer needs it: the retirement age with a salary, the municipal taxes with rent, whether you live in a
 * home you own with future rent; more applicants (up to four) and incomes by a button; a property under construction,
 * running loans that end and a rising EMI under "More options". Every figure is the engine's (`engine/eligibility.ts`),
 * worked twice (`eligibility-check.ts`); the page words them and adds nothing. It opens empty (EMPTY1).
 */
import { useMemo, useState } from 'preact/hooks';
import { parseAmount } from '../../../engine/parse';
import { lakhCrore, rs } from '../../../engine/util';
import { APPLICANTS_MOST, ELIG_DATA, INCOMES, LOANS, MORATORIUM, TIERS, WAYS, incomeRule, type EligInput, type Eligibility, type Home, type IncomeKind,
  type LoanKind, type Way } from '../../../engine/eligibility';
import { checkedEligibility } from '../../../engine/eligibility-check';
import { readBack } from '../amount';
import { BUTTON, Choice, HINT, LABEL, MoreOptions, SelectField, SourceNote, StartLine, TextField, useKept, useStart } from '../fields';
import { Downloads } from '../Downloads';
import { eligibilityDoc } from './document';
import { MISSING, NOTHING_LINE, PER, W, WAY_HOW, WAY_NAME, lineWhy, loanName, noRoomLine, noTenureLine, pct, span, tierTurn, whose, working } from './words';

interface Line { kind: IncomeKind | ''; amount: string; taxes: string }
interface Person { age: string; retire: string; lines: Line[] }
interface End { emi: string; left: string }
interface State {
  loan?: LoanKind; people: Person[]; running: string; rate: string; years: string; wanted: string; home?: Home;
  build: boolean; months: string; interest?: 'paid' | 'added'; ends: End[]; step: string;
}
const line = (): Line => ({ kind: '', amount: '', taxes: '' });
const person = (): Person => ({ age: '', retire: '', lines: [line()] });
const blank = (): State => ({ people: [person()], running: '', rate: '', years: '', wanted: '', build: false, months: '', ends: [], step: '' });

const num = (t: string) => { const n = parseAmount(t); return n === undefined || !Number.isFinite(n) ? undefined : n; };
const plain = (t: string) => { const s = t.trim(); if (!s) return undefined; const n = Number(s.replace(/%|years?|yrs?|months?/gi, '').trim()); return Number.isFinite(n) ? n : undefined; };
const age = (t: string) => { const a = plain(t); return a !== undefined && a >= 18 && a < 100 ? Math.floor(a) : undefined; };

function inputOf(s: State): EligInput {
  const running = num(s.running), rate = plain(s.rate), years = plain(s.years), wanted = num(s.wanted), months = plain(s.months), step = plain(s.step);
  return {
    loan: s.loan,
    applicants: s.people.map((p) => ({
      age: age(p.age), retireAge: age(p.retire),
      incomes: p.lines.filter((l) => l.kind).map((l) => ({ kind: l.kind as IncomeKind, amount: num(l.amount), ...(l.kind === 'rent' ? { taxes: num(l.taxes) } : {}) })),
    })),
    running: running !== undefined && running >= 0 ? running : undefined,
    ratePct: rate !== undefined && rate > 0 && rate < 40 ? rate : undefined,
    years: years !== undefined && years >= 1 ? Math.floor(years) : undefined,
    wanted: wanted !== undefined && wanted > 0 ? wanted : undefined,
    ...(s.home ? { home: s.home } : {}),
    ...(s.build ? { build: { months: months !== undefined && months >= 1 && months <= 120 ? Math.floor(months) : undefined, interest: s.interest } } : {}),
    ...(s.ends.some((x) => x.emi.trim() || x.left.trim()) ? { ends: s.ends.filter((x) => x.emi.trim() || x.left.trim()).map((x) => {
      const emi = num(x.emi), left = plain(x.left);
      return { emi: emi !== undefined && emi > 0 ? emi : undefined, monthsLeft: left !== undefined && left >= 0 ? Math.floor(left) : undefined };
    }) } : {}),
    ...(step !== undefined && step > 0 && step <= 50 ? { stepPct: step } : {}),
  };
}

/** The income counted in the first month an instalment falls, as one bar: kept, running EMIs, the new EMI, left over. */
function Split({ e }: { e: Eligibility }) {
  const sp = e.split!, total = e.counted!;
  const parts = [
    { n: sp.keep, label: 'You keep', cls: 'bg-ink/10' },
    { n: sp.running, label: 'Running EMIs', cls: 'bg-ink/35' },
    { n: sp.emi, label: 'New EMI', cls: 'bg-ink' },
    { n: sp.left, label: 'Room left', cls: 'bg-ink/5 ring-1 ring-inset ring-ink/15' },
  ].filter((p) => p.n >= 0.5);
  return <figure data-testid="elig-split" class="mt-6">
    <figcaption class="text-sm text-ink-muted">The {rs(total)} a month counted{e.hold ? ' after possession' : ''}, in the first month of repayment</figcaption>
    <div class="mt-2 flex h-4 w-full overflow-hidden rounded-full" aria-hidden="true">{parts.map((p) => <span key={p.label} class={p.cls} style={{ width: `${(p.n / total) * 100}%` }} />)}</div>
    <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
      {parts.map((p) => <span key={p.label} class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`inline-block size-2.5 rounded-full ${p.cls}`} />{p.label} {rs(p.n)}</span>)}
    </p>
  </figure>;
}

const SHADES = ['bg-ink', 'bg-ink/60', 'bg-ink/40', 'bg-ink/25'];

/** A way's tiers as steps: each column as wide as its months and as tall as its EMI, the months to possession first. */
function Tiers({ w, hold, applicants, testid }: { w: Way; hold: number; applicants: number; testid: string }) {
  const top = Math.max(...w.tiers.map((t) => t.first));
  return <div data-testid={testid} class="mt-5">
    <div class="flex h-24 items-end gap-0.5" aria-hidden="true">
      {hold > 0 && <span class="h-1 rounded-sm bg-ink/15" style={{ width: `${(hold / w.months) * 100}%` }} />}
      {w.tiers.map((t, k) => <span key={k} class={`rounded-t-sm ${SHADES[k]}`} style={{ width: `${(t.months / w.months) * 100}%`, height: `${Math.max(6, (t.first / top) * 100)}%` }} />)}
    </div>
    <ol class="mt-3 space-y-2 text-sm">
      {hold > 0 && <li class="flex gap-2"><span aria-hidden="true" class="mt-1.5 inline-block size-2.5 shrink-0 rounded-full bg-ink/15" />
        <span>Months 1 to {hold}, to possession: no instalment, the interest {w.schedule.added > 0 ? 'added to the loan' : 'paid each month'}.</span></li>}
      {w.tiers.map((t, k) => <li key={k} class="flex gap-2"><span aria-hidden="true" class={`mt-1.5 inline-block size-2.5 shrink-0 rounded-full ${SHADES[k]}`} />
        <span>{w.tiers.length > 1 && <b class="font-medium">Tier {k + 1}. </b>}Months {t.from} to {t.to} ({span(t.months)}): <b class="font-medium tabular-nums">{rs(t.first)}</b> a month
          {t.last !== t.first && <>{w.id === 'tiered' || w.id === 'emi' ? ', the last ' : ' falling to '}{rs(t.last)}</>}, from {whose(t.who, applicants)}.</span></li>)}
    </ol>
  </div>;
}

export function EligibilityTool() {
  const [s, setS] = useState<State>(blank);
  useKept('eligibility', s, setS, blank());
  const c = useStart('elig', s, setS, blank);
  const set = (p: Partial<State>) => setS((o) => ({ ...o, ...p }));
  const setPerson = (w: number, p: Partial<Person>) => setS((o) => ({ ...o, people: o.people.map((x, j) => (j === w ? { ...x, ...p } : x)) }));
  const setLine = (w: number, k: number, p: Partial<Line>) => setS((o) => ({ ...o, people: o.people.map((x, j) => (j === w ? { ...x, lines: x.lines.map((l, i) => (i === k ? { ...l, ...p } : l)) } : x)) }));
  const setEnd = (k: number, p: Partial<End>) => setS((o) => ({ ...o, ends: o.ends.map((x, j) => (j === k ? { ...x, ...p } : x)) }));
  const input = useMemo(() => inputOf(s), [s]);
  const e = useMemo(() => checkedEligibility(input), [input]);
  const loan = loanName(s.loan), many = s.people.length;
  const said = (t: string) => readBack(t) || undefined;
  const main = e.main ? e.ways[e.main] : undefined, one = e.ways.emi, tiers = e.ways.tiered;
  const future = s.people.some((p) => p.lines.some((l) => l.kind === 'future'));
  const fid = (base: string, w: number, k?: number) => `${base}${w ? `-a${w + 1}` : ''}${k === undefined ? '' : `-${k}`}`;
  const gaps = (['loan', 'age', 'retire', 'rate', 'build', 'ends'] as const).filter((m) => e.missing.includes(m));

  const answer = e.counted === undefined
    ? <p data-testid="elig-empty" class="text-ink-muted">Give an income and its amount: the largest loan it carries shows here as you type.</p>
    : <>
      {e.nothingCounts ? <p data-testid="elig-nothing" class="text-pretty text-ink">{NOTHING_LINE}</p>
        : e.noTenure ? <p data-testid="elig-notenure" class="text-pretty text-ink">{noTenureLine(e)}</p>
        : main ? <>
          <p class="text-sm text-ink-muted">The largest {loan} the income carries</p>
          <p data-testid="elig-largest" class="mt-1 text-hero leading-none text-ink">{lakhCrore(main.largest)}</p>
          <p data-testid="elig-largest-line" class="mt-3 text-pretty text-ink">
            {main.id === 'tiered'
              ? <>{rs(main.largest)} at {input.ratePct}% over {span(main.months)}, repaid in {main.tiers.length} tiers: {tierTurn(main)}.</>
              : <>{rs(main.largest)} at an EMI of <b>{rs(main.first)}</b> a month for {span(main.instalments)} at {input.ratePct}%{e.hold ? `, after ${span(e.hold)} to possession` : ''}.</>}
          </p>
          {main.id === 'tiered' && <Tiers w={main} hold={e.hold} applicants={many} testid="elig-tiers" />}
          {main.id === 'tiered' && one && <p data-testid="elig-more" class="mt-4 text-pretty text-sm text-ink">That is <b>{rs(e.more!)} more</b>, {pct(e.morePct!)}, than one EMI for the whole loan, which carries {rs(one.largest)}.</p>}
          {main.id === 'emi' && tiers && e.more! > 0 && <details data-testid="elig-more" class="mt-5 rounded-card border border-line bg-canvas px-4">
            <summary class="flex min-h-11 cursor-pointer items-center py-2 text-pretty text-ink">With tiered repayment you could borrow&nbsp;<b>{rs(e.more!)} more</b></summary>
            <div class="pb-4">
              <p class="text-pretty text-sm text-ink">{rs(tiers.largest)} in all, {pct(e.morePct!)} more, at {input.ratePct}% over {span(tiers.months)}: {tierTurn(tiers)}. Under {TIERS.mainFromPct}% more, the answer leads with one EMI.</p>
              <Tiers w={tiers} hold={e.hold} applicants={many} testid="elig-more-tiers" />
            </div>
          </details>}
          {e.split && <Split e={e} />}
        </>
        : e.noRoom ? <p data-testid="elig-noroom" class="text-pretty text-ink">{noRoomLine(e)}</p>
        : <>
          <p class="text-sm text-ink-muted">Room for a new EMI{e.hold ? ' after possession' : ''}</p>
          <p data-testid="elig-room" class="mt-1 text-hero leading-none text-ink">{rs(e.room!)}<span class="text-base text-ink-muted"> a month</span></p>
          <p class="mt-3 text-pretty text-sm text-ink-muted">From {rs(e.counted)} a month counted, less {rs(e.keep!)} you keep{e.running ? ` and ${rs(e.running)} of running EMIs` : ''}. For the loan it carries, give: {gaps.map((m) => MISSING[m].charAt(0).toLowerCase() + MISSING[m].slice(1)).join('; ')}.</p>
        </>}
      {Object.keys(e.ways).length > 1 && <section class="mt-7" aria-labelledby="elig-ways-h">
        <h3 id="elig-ways-h" class="font-medium text-ink">Four ways to repay</h3>
        <ul data-testid="elig-ways" class="mt-2 divide-y divide-line border-y border-line">
          {WAYS.map((id) => {
            const w = e.ways[id];
            return <li key={id} data-way={id} data-main={e.main === id || undefined} class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5">
              <span class="min-w-0"><span class={`text-ink ${e.main === id ? 'font-semibold' : 'font-medium'}`}>{WAY_NAME[id]}</span>{e.main === id && <span class="text-sm text-ink-muted"> · the answer</span>}</span>
              <span class={`text-right tabular-nums ${e.main === id ? 'font-semibold text-ink' : 'text-ink'}`}>{w ? rs(w.largest) : ''}</span>
              <span class="col-span-2 mt-0.5 text-sm text-ink-muted text-pretty">
                {w ? <span class="tabular-nums text-ink">{span(w.instalments)}, {rs(w.first)}{w.last !== w.first ? ` to ${rs(w.last)}` : ''}. </span>
                  : <span class="text-ink">{id === 'step' ? (input.stepPct === undefined ? 'Give the rise a year under More options. ' : 'No room at that rise. ') : id === 'tiered' ? 'Adds nothing here: one EMI carries as much. ' : 'No room. '}</span>}
                {WAY_HOW[id]}.</span>
            </li>;
          })}
        </ul>
      </section>}
      {e.wanted && <p data-testid="elig-wanted" data-fits={e.wanted.fits} class={`mt-6 border-l-4 pl-3 text-pretty ${e.wanted.fits ? 'border-ink' : 'border-warn'}`}>
        {e.wanted.fits
          ? <>The {lakhCrore(e.wanted.amount)} you want fits inside the {lakhCrore(main!.largest)} the income carries{main!.id === 'tiered' ? ', repaid in tiers' : ''}.</>
          : <>The {lakhCrore(e.wanted.amount)} you want needs an EMI of {rs(e.wanted.emi)} over {span(e.wanted.months - e.hold)}. A lender would need to count <b>{rs(e.wanted.incomeNeeded)}</b> of income a month: <b>{rs(e.wanted.more)} more</b> than the {rs(e.wanted.income)} counted in its tightest month.</>}
      </p>}
      {e.missing.length > 0 && <p data-testid="elig-provisional" class="mt-5 text-sm text-warn text-pretty">Provisional, still to give: {e.missing.map((m) => MISSING[m].charAt(0).toLowerCase() + MISSING[m].slice(1)).join('; ')}.</p>}
      {!e.check.ok && <p data-testid="elig-withheld" class="mt-5 text-sm text-bad">The figures did not agree when worked out twice, so the loan is not shown.</p>}
    </>;

  return <div class="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-14">
    <header class="lg:col-span-2 lg:max-w-3xl">
      <p data-testid="tool-kind" class="caps text-ink-muted">{W.kind}</p>
      <h1 class="mt-3 text-balance text-hero text-ink">{W.title}</h1>
      <p class="mt-4 max-w-prose text-pretty text-ink-muted">{W.lead}</p>
      <StartLine c={c} />
    </header>
    <div class="min-w-0">
      <form id="elig-questions" data-testid="elig-questions" class="-mt-4 lg:-mt-6" onSubmit={(ev) => ev.preventDefault()}>
        <Choice<LoanKind> name="fld-loan" legend="Which loan?" columns value={s.loan} onChange={(v) => set({ loan: v })}
          options={LOANS.map((l) => ({ value: l.id as LoanKind, label: l.label, hint: `Up to ${l.maxYears} years` }))} />
        {s.people.map((p, w) => {
          const salary = p.lines.some((l) => l.kind === 'salary');
          return <fieldset key={w} data-testid={`elig-applicant-${w}`} class="mt-8 min-w-0">
            <legend class="block font-medium text-ink">{many > 1 ? `Applicant ${w + 1}` : 'You'}</legend>
            {w === 0 && many === 1 && <p class={HINT}>Each kind of income you have, on its own line: a lender counts each its own way.</p>}
            <div class="mt-3 grid gap-x-3 sm:grid-cols-2">
              <TextField id={fid('fld-age', w)} label={many > 1 ? 'Age' : 'Your age'} unit="years" value={p.age} inputMode="numeric" onCommit={(t) => setPerson(w, { age: t })}
                hint="Today, in whole years" invalid={p.age.trim() !== '' && age(p.age) === undefined} said={p.age.trim() !== '' && age(p.age) === undefined ? 'An age from 18 to 99' : undefined} />
              {salary && <TextField id={fid('fld-retire', w)} label="Retirement age at the employer" unit="years" value={p.retire} inputMode="numeric" onCommit={(t) => setPerson(w, { retire: t })}
                hint="A salary counts until then" />}
            </div>
            {p.lines.map((l, k) => {
              const r = l.kind ? incomeRule(l.kind) : undefined;
              return <div key={k} data-testid={`elig-line${w ? `-a${w + 1}` : ''}-${k}`} class="mt-2 grid gap-x-3 sm:grid-cols-2 sm:grid-rows-[auto_auto_auto]">
                <SelectField class="grid grid-rows-subgrid row-span-3 content-start" id={fid('fld-kind', w, k)} label={k ? `Income ${k + 1}` : 'Kind of income'} value={l.kind} placeholder="Choose"
                  options={INCOMES.map((i) => ({ value: i.id, label: i.label }))} onChange={(v) => setLine(w, k, { kind: v as IncomeKind })} />
                <TextField id={fid('fld-amount', w, k)} label={r ? (r.period === 'value' ? 'Its market value' : `Amount ${PER[r.period]}`) : 'Amount'} unit="₹" value={l.amount} inputMode="decimal"
                  onCommit={(t) => setLine(w, k, { amount: t })} said={said(l.amount)} hint={r?.hint} />
                {l.kind === 'rent' && <TextField id={fid('fld-taxes', w, k)} label="Municipal taxes a year" unit="₹" value={l.taxes} inputMode="decimal"
                  onCommit={(t) => setLine(w, k, { taxes: t })} said={said(l.taxes) ?? (l.taxes.trim() === '0' ? 'None' : undefined)} hint="On the property let out; 0 if none" />}
              </div>;
            })}
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" data-testid={`elig-add${w ? `-a${w + 1}` : ''}`} class={BUTTON} onClick={() => setPerson(w, { lines: [...p.lines, line()] })}>Add another income</button>
              {p.lines.length > 1 && <button type="button" class={BUTTON} onClick={() => setPerson(w, { lines: p.lines.slice(0, -1) })}>Remove the last income</button>}
              {w > 0 && w === many - 1 && <button type="button" data-testid="elig-remove-applicant" class={BUTTON} onClick={() => set({ people: s.people.slice(0, -1) })}>Remove applicant {w + 1}</button>}
            </div>
          </fieldset>;
        })}
        {many < APPLICANTS_MOST && <div class="mt-4">
          <button type="button" data-testid="elig-add-applicant" class={BUTTON} onClick={() => set({ people: [...s.people, person()] })}>Add an applicant</button>
          <p class={HINT}>A co-applicant’s income counts too, until their own exit age: up to {APPLICANTS_MOST} applicants.</p>
        </div>}
        {future && <div class="mt-6"><Choice<Home> name="fld-home" legend="Your own home" value={s.home} onChange={(v) => set({ home: v })}
          options={[{ value: 'own-live', label: 'We own a home and live in it', hint: 'The new property can be let: its rent counts' },
            { value: 'own-away', label: 'We own a home but live elsewhere', hint: 'Its rent does not count' },
            { value: 'none', label: 'We do not own a home', hint: 'Its rent does not count' }]} /></div>}
        <div class="mt-8 grid gap-x-3 gap-y-2 sm:grid-cols-2">
          <TextField id="fld-running" label="Running EMIs a month" unit="₹" value={s.running} inputMode="decimal" onCommit={(t) => set({ running: t })}
            said={said(s.running) ?? (s.running.trim() === '0' ? 'None' : undefined)} hint={many > 1 ? 'All the applicants’ loans repaid now; 0 if none' : 'All loans you repay now; 0 if none'} />
          <TextField id="fld-rate" label="Rate of interest" unit="%" value={s.rate} inputMode="decimal" onCommit={(t) => set({ rate: t })} hint="A year, as the lender quotes" />
          <TextField id="fld-years" label="Tenure" unit="years" value={s.years} inputMode="numeric" onCommit={(t) => set({ years: t })} hint="Blank for the longest the loan and the ages allow" />
          <TextField id="fld-wanted" label="The loan you want" unit="₹" value={s.wanted} inputMode="decimal" onCommit={(t) => set({ wanted: t })}
            said={said(s.wanted)} hint="If you have one in mind" />
        </div>
        <MoreOptions what="a property under construction, loans that end, a rising EMI" class="mt-10">
          <label class="mt-2 flex items-start gap-3"><input id="fld-build" type="checkbox" class="mt-1 size-5" checked={s.build} onChange={(ev) => set({ build: ev.currentTarget.checked })} />
            <span><span class="text-ink">The property is under construction</span><span class={HINT}>{MORATORIUM.why}.</span></span></label>
          {s.build && <div class="mt-3 grid gap-x-3 sm:grid-cols-2">
            <TextField id="fld-possession" label="Months to possession" unit="months" value={s.months} inputMode="numeric" onCommit={(t) => set({ months: t })} hint="Inside the tenure" />
            <div class="sm:col-span-2"><Choice<'paid' | 'added'> name="fld-interest" legend="The interest till possession" value={s.interest} onChange={(v) => set({ interest: v })}
              options={[{ value: 'paid', label: 'Paid each month', hint: 'It must fit the room then' }, { value: 'added', label: 'Added to the loan', hint: 'The loan grows till possession' }]} /></div>
          </div>}
          <fieldset class="mt-8 min-w-0"><legend class={LABEL}>Running loans that end</legend>
            <p class={HINT}>Of the running EMIs, each that ends, with the EMIs left: its room goes to the new loan after. The rest are taken to run through it.</p>
            {s.ends.map((x, k) => <div key={k} class="mt-2 grid gap-x-3 sm:grid-cols-2">
              <TextField id={`fld-end-emi-${k}`} label={`EMI ${k + 1}`} unit="₹" value={x.emi} inputMode="decimal" onCommit={(t) => setEnd(k, { emi: t })} said={said(x.emi)} />
              <TextField id={`fld-end-left-${k}`} label="EMIs left" unit="months" value={x.left} inputMode="numeric" onCommit={(t) => setEnd(k, { left: t })} />
            </div>)}
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" data-testid="elig-add-end" class={BUTTON} onClick={() => set({ ends: [...s.ends, { emi: '', left: '' }] })}>Add a loan that ends</button>
              {s.ends.length > 0 && <button type="button" class={BUTTON} onClick={() => set({ ends: s.ends.slice(0, -1) })}>Remove the last</button>}
            </div>
          </fieldset>
          <div class="mt-8 grid sm:grid-cols-2">
            <TextField id="fld-step" label="Step-up EMI: rise a year" unit="%" value={s.step} inputMode="decimal" onCommit={(t) => set({ step: t })}
              hint="For the step-up way: the EMI, and the income with it, taken to rise this much each year" />
          </div>
        </MoreOptions>
      </form>
    </div>

    <div class="min-w-0 lg:sticky lg:top-20 lg:self-start">
      <section id="elig-answer" data-testid="elig-answer" aria-live="polite" class="rounded-panel bg-surface p-5 sm:p-7">
        <h2 class="sr-only">The answer</h2>
        {answer}
      </section>
      {e.counted !== undefined && <details id="how" class="mt-6">
        <summary class="flex min-h-11 cursor-pointer items-center font-medium text-ink">How this is worked out</summary>
        <h3 class="mt-3 text-sm font-medium text-ink">Each income, and what a lender counts</h3>
        <table data-testid="elig-lines" class="mt-2 w-full text-sm">
          <thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Income</th><th class="py-1 text-right font-normal">Counted a month</th></tr></thead>
          <tbody>
            {e.lines.map((l, k) => <tr key={k} class="border-t border-line align-top"><td class="py-1.5 pr-3">
              {many > 1 && <span class="text-ink-muted">Applicant {l.who}: </span>}{l.label}, {rs(l.amount)} {PER[l.period]}
              <span class="block text-ink-muted text-pretty">{lineWhy(l)}</span></td>
              <td class="py-1.5 text-right tabular-nums">{rs(l.counted)}</td></tr>)}
          </tbody>
        </table>
        {e.stretches.length > 0 && <>
          <h3 class="mt-6 text-sm font-medium text-ink">The room for the new EMI, month by month</h3>
          <div class="mt-2 overflow-x-auto"><table data-testid="elig-stretches" class="w-full min-w-[22rem] text-sm">
            <thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Months</th><th class="py-1 text-right font-normal">Counted</th><th class="py-1 text-right font-normal">Kept</th><th class="py-1 text-right font-normal">Running</th><th class="py-1 text-right font-normal">Room</th></tr></thead>
            <tbody>{e.stretches.map((x, k) => <tr key={k} class="border-t border-line"><td class="py-1.5">{Math.max(x.from, e.hold + 1)} to {x.to}</td>
              <td class="py-1.5 text-right tabular-nums">{rs(x.income)}</td><td class="py-1.5 text-right tabular-nums">{rs(x.keep)}</td>
              <td class="py-1.5 text-right tabular-nums">{rs(x.running)}</td><td class="py-1.5 text-right tabular-nums">{rs(x.room)}</td></tr>)}</tbody>
          </table></div>
        </>}
        <ol data-testid="elig-working" class="mt-5 list-decimal space-y-2 pl-5 text-sm text-pretty">{working(input, e, loan).map((t, k) => <li key={k}>{t}</li>)}</ol>
        <SourceNote what="Where these norms come from" reviewBy={ELIG_DATA.reviewBy}>{ELIG_DATA.status} Source: {ELIG_DATA.source}, as of {ELIG_DATA.date.split('-').reverse().join('-')}.</SourceNote>
      </details>}
      {e.counted !== undefined && <section class="mt-6" data-testid="elig-downloads">
        <h2 class="font-medium text-ink">Take it to the lender</h2>
        <Downloads pre="elig" cards doc={(today) => eligibilityDoc(input, e, today)} name={(k) => `${loan.replace(/\s+/g, '-')}-eligibility.${k}`} />
      </section>}
    </div>
  </div>;
}
