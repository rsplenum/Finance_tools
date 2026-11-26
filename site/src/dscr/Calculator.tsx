/**
 * The DSCR calculator. The front door (D-UX-10, P1f) asks the owner's eight inputs: who the borrower is, this year's
 * profit and its growth, EMIs already paid, depreciation if any, and the loan's amount, rate and term; the loan is taken
 * as drawn this month, by EMI. Everything else sits under one closed "More options": the detailed form below. It opens
 * with the assumptions in engine/data/defaults.json answered (D-UX-08); each is listed with the results until changed. The two start questions
 * (where the yearly figures come from, how DSCR is worked out) stay on top to change. Then the loan (or the years); who
 * the borrower is (it sets the tax and which existing EMIs count) and the yearly figures, with loans already running as
 * EMIs a month and the new asset's income; the lender's target; and a free preview that stays provisional while anything
 * is missing: the DSCR statement in the layout chartered accountants use, and the repayment schedule. Last, the statement
 * to download: the document's own facts asked once, then a PDF, an Excel copy and a Word copy made in the browser (document.ts).
 * Figures: engine/dscr.ts only, via model.ts.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { AmountField } from '../AmountField';
import { componentsOf, OPTIONS, PAST_LABELS, PRESETS, type Component, type Definition } from '../../../engine/dscr';
import { LENDER, WC_BOOKS_LABELS, type WcBooks } from '../../../engine/lender';
import { STEPPED } from '../../../engine/loan';
import { parseMonth } from '../../../engine/parse';
import { leastSure, sureText, type Marked } from '../../../engine/sure';
import { BORROWERS, TAX_STATUS, borrowerOf } from '../../../engine/tax';
import { inr, rs } from '../../../engine/util';
import DSCR_FILE from '../../../engine/data/dscr.json';
import TAX_FILE from '../../../engine/data/tax.json';
import { answerRule, AnswerBar, How, Why, BUTTON, CellInput, Choice, Counter, Dash, docLink, FILLED, focusBox, Folded, goTo, HINT, Ledger, type LedgerRow, Section, SourceNote, STATE, TextField, Tick, InAppNote, Verdict, useHomeCase, useKept, useStart, StartLine, StartNotes, MoreOptions } from '../fields';
import { Downloads } from '../Downloads';
import { DSCR_HOME } from './home-case';
import { printable } from '../doc/face';
import { isoDate } from '../download';
import { verdictWords, workWords } from '../verdict';
import { allNeeds, docNeeds, docStatus, fileName, gstinOf, statementDoc } from './document';
import {
  ASSUMED, BORROWER_CHOICES, checkNext, dscrMarks, EXAMPLE_TARGETS, GROUP_TITLES, NO_LENDER, NO_PAST, NO_SIZING, latestChoices, type SizingText, definitionOf, PAST_KEYS, pastCell, pastYearsOf, type PastKey, type PastText, OPTION_KEYS, NO_LOAN, NO_RUNNING_TERMS, amountOf, barText, choicesOf, emisAsk, frontDoor, loanRead, modeOf, monthText, numberOf,
  parseFy, presetText, preview, rowValues, rowsOf, statusText, sureLine, targetText, tidyAmount, withBorrower, withFrontNeeds, FRONT, frontAt, withPlanStart, withSource, yearsOf,
  changeLoan, runOf, tenureText, withInstalments, withYears, yearsText, wcByOf, growthOf, pctText,
  type DocFacts, type PastView, type ProFormaView, type LenderLine, type LenderText, type LenderView, type Line, type LoanText, type Preview, type RowDef, type RowMode, type RunningText, type RunningTermsText, type ScheduleView, type State, type StatementView, type Years,
} from './model';
import { Levels } from './Levels';
import { Schedule } from './Schedule';
import { Mark } from './Pictures';
import { N, W } from './words';
import { Steps, type Step } from '../worked/Steps';
import { useSwipe } from '../worked/swipe';
import { SHARED } from '../words';
import { Rounds } from './MakeItWork';
import { roundKey, setupOf, termWords, writeTerms } from './rounds';
import { AnswersColumn, foldGrid, SeeAnswer, useFold, type AnswerGroup } from '../Fold';
import type { LinkTerms } from '../../../engine/dscr-linked';

export type Update = (f: (s: State) => State) => void;
/** What round 1 had in a field a later round changed, said under it while the rounds are kept. */
type Was = (key: 'amount' | 'instalments') => string | undefined;
const showDate = (iso: string) => iso.split('-').reverse().join('-');
const notUnderstood = (text: string, read: (t: string) => unknown, example: string) =>
  text.trim() && read(text) === undefined ? `Not understood. Type ${example}.` : undefined;
const MUTED = 'text-ink-muted';

export function DscrCalculator() {
  const start = () => frontDoor(isoDate(new Date()).slice(0, 7));
  const [s, setS] = useState<State>(start);
  const home = useHomeCase(setS, () => DSCR_HOME);
  useKept('dscr', s, setS, start());
  const c = useStart('dscr', s, setS, start, () => DSCR_HOME);
  const [more, setMore] = useState(false);
  const update: Update = (f) => setS(f);
  const y = useMemo(() => yearsOf(s), [s]);
  const p = useMemo(() => withFrontNeeds(s, preview(s), y.years[0]), [s, y]);
  const rows = useMemo(() => rowsOf(s), [s]);
  // The answers fold once given (OR9, D-UX-231): "See the answer" or Make it work folds them to a rail beside the answer
  // from 1024 px, which opens in place to change them, and on a phone to "Edit answers" and a sheet. While open to change,
  // they stay folded even if an answer is emptied; closed with one missing, the page unfolds to show what is needed.
  const ready = s.source === 'plan' && p.started && !p.blocked && !p.needs.length;
  const f = useFold(ready, 'preview', s.source === 'plan'), fold = f.fold;
  const openMore = () => {
    const was = fold;
    f.unfold(); setMore(true);
    if (was) requestAnimationFrame(() => document.getElementById('more-options')?.scrollIntoView());
  };
  // The rounds (LOOP1b): "See round N" writes the loan's three answers; each round seen is kept, with round 1 the loan
  // as typed, while nothing else changes, and a tap on one writes it back.
  const [rounds, setRounds] = useState<{ on: string; list: LinkTerms[] }>();
  const trail = rounds && rounds.on === roundKey(s) ? rounds.list : [];
  const see = (t: LinkTerms) => {
    const now = setupOf(s)?.typed;
    if (!now) return;
    const list = trail.length ? trail : [now];
    if (!list.some((x) => x.amount === t.amount && x.instalments === t.instalments && x.ratePct === t.ratePct)) setRounds({ on: roundKey(s), list: [...list, t] });
    else setRounds({ on: roundKey(s), list });
    setS(writeTerms(s, t));
  };
  const back = (t: LinkTerms) => setS(writeTerms(s, t));
  const first = trail.length > 1 ? trail[0] : undefined, typedNow = first && setupOf(s)?.typed;
  const was: Was = (key) => (first && typedNow && first[key] !== typedNow[key]
    ? `Round 1 had ${key === 'amount' ? rs(first.amount) : `${first.instalments} instalments`}.` : undefined);
  // The answer beside the questions from 1024 px (UX8, D-UX-106): its panel spans the front door and More options, and
  // the working, year by year, runs under both. On a phone the column keeps the old order.
  const results = <>
    <AnswerPanel s={s} p={p} update={update} see={see} back={back} trail={trail} fold={fold} onPlan={f.keep} note={fold && <StartNotes c={c} home={home} />} />
    {p.started && <Working s={s} p={p} openMore={openMore} fold={fold} />}
  </>;
  const door = <FrontDoor s={s} update={update} openMore={openMore} was={was} onSee={ready && !fold ? f.see : undefined} />;
  const bar = <AnswerBar to="preview" testid="answer-bar" text={barText(p)} onSee={ready && !fold ? f.see : undefined} />;
  // One tree folded or not, each part in its own place, so folding never remounts the answer (Make it work keeps its state).
  return <div class={foldGrid(f, 'lg:grid lg:grid-cols-tool lg:gap-x-12')}>
    <AnswersColumn f={f} pre="dscr" groups={() => railOf(s)} rows={3} start={<StartLine c={c} home={home} fold={fold} />}
      unfolded={s.source === 'plan' && door}>{door}</AnswersColumn>
    {/* On the front door the answer comes before More options (review finding 12); with year-by-year figures, after them. */}
    {s.source === 'plan' && results}
    {fold ? null : <MoreOptions what={W.moreHolds} open={more} onToggle={setMore} class="mt-12 lg:col-start-1 lg:row-start-2">
        <Start s={s} update={update} />
        {p.started && <>
          {s.source === 'plan' ? <Loan s={s} update={update} y={y} p={p} was={was} /> : <YearsSection s={s} update={update} y={y} />}
          <Figures s={s} update={update} rows={rows} y={y} p={p} />
          <TargetSection s={s} update={update} />
          {s.source === 'plan' && <PastSection s={s} update={update} y={y} />}
          {s.source === 'plan' && <LenderSection s={s} update={update} y={y} p={p} />}
        </>}
    </MoreOptions>}
    {s.source !== 'plan' && results}
    {p.started && <div class={fold ? 'lg:col-start-2 lg:row-start-3' : 'lg:col-span-2 lg:row-start-4'}><DownloadSection s={s} p={p} update={update} /></div>}
    {/* The answer's echo is text; only the arrow is a target, 44 px, so a field under the bar can still be tapped (WCAG 2.5.8; UX3). */}
    {bar}
  </div>;
}

/** The front door's answers as the rail shows them: as typed (tidied), grouped as the mock-up had them (LOOP1). */
function railOf(s: State): AnswerGroup[] {
  const months = numberOf(tenureText(s.loan));
  const emi = s.modes.otherLoans === 'emi' ? s.running[0]?.emi : undefined, dep = s.modes.depreciation === 'none' ? undefined : s.cells.depreciation?.[0];
  const money = (t?: string) => (t?.trim() ? `₹${t}` : 'None');
  return [
    { title: 'You', rows: [['Who is the borrower', BORROWER_CHOICES.find((b) => b.id === s.borrower)?.label ?? '–']] },
    { title: 'The business', rows: [['Profit this year, before interest, depreciation and tax', money(s.cells.pbdit?.[0])], ['Growth in sales a year', growthOf(s).pct === undefined ? '–' : pctText(growthOf(s).pct as number)],
      ['EMIs already paid', emi?.trim() ? `₹${emi} a month` : 'None'], ['Depreciation a year', money(dep)]] },
    { title: 'The loan', rows: [['Loan amount', money(s.loan.amount)], ['Interest rate', `${s.loan.ratePct}% a year`], ['Repay over', months === undefined ? '–' : termWords(months)]] },
  ];
}

/**
 * The front door: the owner's eight inputs, written into the same state the detailed form uses, so More options shows
 * them too. Depreciation is optional (empty: none); EMIs already paid are one figure a month (empty: none).
 */
function FrontDoor({ s, update, openMore, was, onSee }: { s: State; update: Update; openMore: () => void; was: Was; onSee?: () => void }) {
  // The years are the whole tenure, the holiday inside it (DSCR row C, point 6), as the loan's field in More options.
  const years = yearsText(s.loan);
  const emi = s.modes.otherLoans === 'emi' ? s.running[0]?.emi ?? '' : '';
  const dep = s.modes.depreciation === 'none' ? '' : s.cells.depreciation?.[0] ?? '';
  // The field tidies what is typed (5 L → 5,00,000), so only what is not understood is said under it.
  const amountSaid = (t: string) => notUnderstood(t, amountOf, '5,00,000 or 5 L');
  const first = (key: string, t: string) => (x: State) => ({ ...x, cells: { ...x.cells, [key]: [t, ...(x.cells[key] ?? []).slice(1)] } });
  return <section id="front-door" aria-label="The loan and the business" class="mt-4 @container">
    <Choice name="fld-fd-borrower" legend={W.borrower} columns value={s.borrower as string | undefined}
      options={BORROWER_CHOICES.map((b) => ({ value: b.id, label: b.label }))} onChange={(id) => update((x) => withBorrower(x, id))} />
    <div class="mt-4 grid gap-4 @md:grid-cols-2">
      <TextField id="fld-fd-profit" label={W.profit} unit="₹" inputMode="decimal" value={s.cells.pbdit?.[0] ?? ''}
        tidy={tidyAmount} said={amountSaid(s.cells.pbdit?.[0] ?? '')}
        onCommit={(t) => update((x) => ({ ...first('pbdit', t)(x), modes: { ...x.modes, pbdit: 'grow' } }))} />
      <TextField id="fld-fd-growth" label={W.growth} unit="%" inputMode="decimal" hint={W.growthHint} value={s.rates.pbdit ?? ''}
        said={notUnderstood(s.rates.pbdit ?? '', numberOf, 'a number, like 10')} onCommit={(t) => update((x) => ({ ...x, rates: { ...x.rates, pbdit: t } }))} />
      <TextField id="fld-fd-emis" label={W.emis} unit="₹" hint={<>{W.emisHint}<Why id="fld-fd-emis-why">{emisAsk(s).replace(/\.?$/, '.')}</Why></>} inputMode="decimal" value={emi} tidy={tidyAmount}
        said={amountSaid(emi)} onCommit={(t) => update((x) => (t.trim()
          ? { ...x, modes: { ...x.modes, otherLoans: 'emi' }, running: [{ emi: t, last: x.running[0]?.last ?? '' }, ...x.running.slice(1)] }
          : { ...x, modes: { ...x.modes, otherLoans: 'none' } }))} />
      <TextField id="fld-fd-depreciation" label={W.depreciation} unit="₹" hint={W.empty} inputMode="decimal" value={dep} tidy={tidyAmount}
        said={amountSaid(dep)} onCommit={(t) => update((x) => (t.trim() ? { ...first('depreciation', t)(x), modes: { ...x.modes, depreciation: 'same' } } : { ...x, modes: { ...x.modes, depreciation: 'none' } }))} />
      <TextField id="fld-fd-amount" label={W.amount} unit="₹" hint={was('amount')} inputMode="decimal" value={s.loan.amount} tidy={tidyAmount}
        said={amountSaid(s.loan.amount)} onCommit={(t) => update((x) => ({ ...x, loan: { ...x.loan, amount: t } }))} />
      <TextField id="fld-fd-rate" label={W.rate} unit="%" inputMode="decimal" hint={W.rateHint} value={s.loan.ratePct}
        said={notUnderstood(s.loan.ratePct, numberOf, 'a number, like 12')} onCommit={(t) => update((x) => ({ ...x, loan: { ...x.loan, ratePct: t } }))} />
      <TextField id="fld-fd-years" label={W.years} unit="years" hint={was('instalments') ?? W.yearsHint} inputMode="decimal" value={years}
        said={notUnderstood(years, numberOf, 'a number, like 5')} onCommit={(t) => update((x) => ({ ...x, loan: withYears(x.loan, t) }))} />
    </div>
    {s.door && s.loan.disbursed === s.door.month && <p data-testid="fd-loan-note" class={`mt-3 ${HINT}`}>{W.drawn(monthText(s.door.month))}</p>}
    {/* The way out for experts under the last question, by More options (UXR1's S8): nothing but the lead before the first. */}
    <p data-testid="fd-more" class={`mt-3 ${HINT}`}>{W.more} <a href="#more-options" onClick={openMore}
      class="text-link underline underline-offset-4">{W.useMore}</a>.</p>
    <SeeAnswer pre="dscr" onSee={onSee} />
  </section>;
}

const M = N.pro.method;
/** The parts above and below the line, as the method counts them: what differs from the common way marked. */
function Fraction({ def }: { def: Definition }) {
  const { available, service } = componentsOf(def), odd = (c: Component) => c === 'interestOther' || c === 'leaseRentals';
  const row = (cs: Component[]) => <span class="flex flex-wrap items-center gap-1">
    {cs.map((c, i) => <span key={c} class="inline-flex items-center gap-1">{i > 0 && <span aria-hidden="true" class="text-ink-muted">+</span>}
      <span class={`rounded-[0.3em] px-1.5 py-0.5 text-ink ${odd(c) ? 'ask-mark font-semibold' : 'bg-ink/8'}`}>{M.part[c as keyof typeof M.part] ?? c}</span></span>)}
  </span>;
  return <span class="mt-2 grid gap-1 text-sm">
    <span class="flex items-start gap-2"><span class="w-14 shrink-0 pt-0.5 text-ink-muted">{M.above}</span>{row(available)}</span>
    <span aria-hidden="true" class="ml-16 h-px bg-ink/40" />
    <span class="flex items-start gap-2"><span class="w-14 shrink-0 pt-0.5 text-ink-muted">{M.below}</span>{row(service)}</span>
  </span>;
}

/**
 * The first step (Rahul, 21-11-2026: "help is needed here to choose the right option"): each method as its fraction, the
 * parts it adds marked, and this case's DSCR under it, from the engine; then why adding the same interest above and
 * below the line lowers the DSCR. A wrong pick costs nothing: the figures stay and the answer moves.
 */
function Methods({ s, update, bare }: { s: State; update: Update; bare?: boolean }) {
  const under = useMemo(() => Object.fromEntries(PRESETS.map((m) => {
    const q = preview({ ...s, method: m.id });
    return [m.id, q.average && q.lowest ? M.yours(q.average, q.lowest) : ''];
  })), [s]);
  const pick = (v: string) => update((x) => ({ ...x, method: v }));
  return <fieldset id="fld-method" class={bare ? 'min-w-0' : 'mt-6 min-w-0'}>
    <legend class={bare ? 'sr-only' : 'text-lg font-semibold text-ink'}>{M.legend}</legend>
    {!bare && <p class="mt-1 text-base text-ink-muted">{M.lead}</p>}
    <div class="mt-3 grid gap-2">
      {[...PRESETS.map((m) => ({ id: m.id, label: m.label, def: m.choice as Definition })), { id: 'choose', label: M.choose, def: undefined }].map((m) =>
        <label key={m.id} for={`fld-method-${m.id}`} data-testid={`method-${m.id}`}
          class="flex cursor-pointer items-start gap-3 rounded-card bg-surface p-4 has-checked:outline-2 has-checked:outline-ink">
          <input type="radio" id={`fld-method-${m.id}`} name="fld-method" value={m.id} checked={s.method === m.id} onChange={() => pick(m.id)} class="mt-1 size-4 shrink-0 accent-ink" />
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-center gap-x-2"><span class="font-semibold text-ink">{m.label}</span>
              {m.id === 'common' && <span class="rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-canvas">{M.pick}</span>}</span>
            <span class="mt-0.5 block text-sm text-ink-muted">{M.when[m.id as keyof typeof M.when]}</span>
            {m.def && <Fraction def={m.def} />}
            {under[m.id] && <span data-testid={`method-dscr-${m.id}`} class="mt-2 block text-sm font-semibold text-ink tabular-nums">{under[m.id]}</span>}
          </span>
        </label>)}
    </div>
    <p data-testid="method-why" class="mt-3 flex gap-2 text-sm text-ink-muted"><span aria-hidden="true" class="ask-mark mt-1 h-3 w-5 shrink-0 rounded-[0.2em]" />{M.same}</p>
  </fieldset>;
}

function Start({ s, update }: { s: State; update: Update }) {
  return <div>
    <Choice name="fld-source" legend="Where do the yearly figures come from?" value={s.source} onChange={(v) => update((x) => withSource(x, v))}
      options={[
        { value: 'own', label: 'My own yearly figures', hint: 'Profit after tax, depreciation, interest and instalments for each year.' },
        { value: 'plan', label: 'Work them out from the loan terms', hint: 'You give profit before interest, depreciation and tax; the page works out the loan’s interest and instalments, the tax, and the repayment schedule.' },
      ]} />
    <div id="method" class="scroll-mt-4"><Methods s={s} update={update} /></div>
    <SourceNote what="Where these methods come from" reviewBy={DSCR_FILE.reviewBy}>
      {PRESETS.map((m) => <span key={m.id} class="mt-1 block"><b>{m.label}:</b> {m.source}. Dated {showDate(m.date)}.</span>)}
    </SourceNote>
    <OwnMethod s={s} update={update} />
  </div>;
}

/** The method picked part by part: its four choices, once "choose" is picked. */
const OwnMethod = ({ s, update }: { s: State; update: Update }) => <>{s.method === 'choose' && OPTION_KEYS.map((k) => <Choice key={k} name={`fld-${k}`} legend={OPTIONS[k].question} options={choicesOf(k)}
  value={s.choice[k]} onChange={(v) => update((x) => ({ ...x, choice: { ...x.choice, [k]: v } }))} />)}</>;

/** The loan's fields, each made once: the loan section lays them all out; a change in place uses the few it needs. */
function loanFields(s: State, update: Update, was: Was) {
  const l = s.loan, set = (patch: Partial<LoanText>) => update((x) => ({ ...x, loan: changeLoan(x.loan, patch) }));
  const n = numberOf(l.instalments), every = l.repayment === 'quarterly' ? 'quarterly' : 'monthly';
  return {
    set,
    rate: <TextField id="fld-ratePct" label="Interest rate, % a year" unit="%" hint="Like 10.5." inputMode="decimal" value={l.ratePct}
      onCommit={(t) => set({ ratePct: t })} said={notUnderstood(l.ratePct, numberOf, '10.5')} />,
    drawn: <TextField id="fld-disbursed" type="month" label="Month the loan is first drawn" hint="Like 2026-04." value={l.disbursed}
      onCommit={(t) => set({ disbursed: t })} said={notUnderstood(l.disbursed, parseMonth, '2026-04 or Apr 2026')} />,
    repaid: <Choice name="fld-repayment" legend="How is it repaid?" value={l.repayment} onChange={(v) => set({ repayment: v })} options={[
      { value: 'emi', label: 'EMI every month', hint: 'The same amount each month, interest included.' },
      { value: 'monthly', label: 'Equal principal every month', hint: 'Interest on the balance on top, so the payment falls.' },
      { value: 'stepped', label: 'Stepped every month', hint: `Less at first, rising ${STEPPED.stepPct}% each year; level within the year.` },
      { value: 'quarterly', label: 'Equal principal every quarter', hint: 'Interest on the balance is still paid every month.' },
    ]} />,
    holiday: <TextField id="fld-moratoriumMonths" label="Holiday before the first instalment (months)" unit="months" inputMode="numeric" value={l.moratoriumMonths}
      hint="Interest only, no instalments; 0 if none." onCommit={(t) => set({ moratoriumMonths: t })}
      said={notUnderstood(l.moratoriumMonths, numberOf, '6, or 0 if none')} />,
    // The whole tenure, as the sanction letter gives it, the holiday inside it (DSCR row C, point 6); the engine works out the instalments.
    tenure: <TextField id="fld-tenure" label="Whole tenure, months (holiday included)" unit="months" inputMode="numeric" value={tenureText(l)}
      hint={was('instalments') ?? (n !== undefined && l.repayment && l.tenure !== undefined
        ? `That is ${n} ${every} instalment${n === 1 ? '' : 's'}${(numberOf(l.moratoriumMonths) ?? 0) > 0 ? ' after the holiday' : ''}.`
        : 'Like 60 for five years. The holiday counts inside it.')}
      onCommit={(t) => set({ tenure: t })} said={notUnderstood(tenureText(l), numberOf, '60')} />,
    holidayInterest: (numberOf(l.moratoriumMonths) ?? 0) > 0 && <div class="mt-4"><Pills id="fld-holiday-interest" legend="Interest in the holiday" value={l.holidayInterest}
      options={HOLIDAY_PILLS} onChange={(holidayInterest) => set({ holidayInterest })} />
      {!l.holidayInterest && <p class={`mt-1 text-xs ${MUTED}`}>Not chosen: taken as paid each month, the usual way.</p>}</div>,
  };
}

function Loan({ s, update, y, p, was }: { s: State; update: Update; y: Years; p: Preview; was: Was }) {
  const f = loanFields(s, update, was), read = loanRead(y);
  return <Section id="loan" title="The loan">
    <p class={`mt-2 ${HINT}`}>As in the sanction letter.</p>
    <div class="mt-4"><AmountField value={s.loan.amount} onCommit={(t) => f.set({ amount: t })} /></div>
    <div class="mt-2 grid gap-4 sm:grid-cols-2">{f.rate}{f.drawn}</div>
    {f.repaid}
    <div class="mt-6 grid gap-4 sm:grid-cols-2">{f.holiday}{f.tenure}</div>
    {f.holidayInterest}
    {(read || p.schedule) && <div data-testid="loan-read" class="mt-4 space-y-1 rounded-md bg-surface px-3 py-2 text-sm text-ink">
      {p.schedule && <p data-testid="loan-level">{p.schedule.level}</p>}
      {read && <p data-testid="loan-dates">{read}</p>}
    </div>}
    <NewLoansFields s={s} update={update} />
  </Section>;
}

function YearsSection({ s, update, y }: { s: State; update: Update; y: Years }) {
  return <Section id="years" title="Years">
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      <TextField id="fld-firstYear" label="First year" hint="A financial year, April to March, like 2026-27." value={s.firstYear}
        onCommit={(t) => update((x) => ({ ...x, firstYear: t }))} said={notUnderstood(s.firstYear, parseFy, '2026-27')} />
      <TextField id="fld-yearCount" label="Number of years" unit="years" inputMode="numeric" hint="Every year with interest or instalments." value={s.yearCount}
        onCommit={(t) => update((x) => ({ ...x, yearCount: t }))} />
    </div>
    {y.years.length > 0 && <p data-testid="years-read" class="mt-3 text-sm text-ink-muted">
      {y.years.length > 1 ? `${y.years[0]} to ${y.years[y.years.length - 1]}` : y.years[0]}
    </p>}
  </Section>;
}

/**
 * DSCR7, point 5: a business with audited years is never asked which year its figures start in (Rahul, 25-11-2026,
 * "it creates confusion"). Its years in one line and one strip: the past years from the books, the year the loan is
 * drawn, the year repayment starts after any holiday, and the projected years after.
 */
function RunLine({ run }: { run: NonNullable<ReturnType<typeof runOf>> }) {
  const all = [...run.past, ...run.loan], first = all[0] ?? run.drawn;
  const mark = (fy: string) => (run.past.includes(fy) ? W.start.books : fy === run.drawn && fy === run.repay ? `${W.start.drawn} · ${W.start.repay}` : fy === run.drawn ? W.start.drawn : fy === run.repay ? W.start.repay : '');
  const hatch = { backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)' };
  return <div id="start-question" data-testid="dscr-run" class="mt-6 min-w-0 scroll-mt-4">
    <p class="text-base font-medium text-ink">{W.start.runLegend}</p>
    <p data-testid="dscr-run-line" class={`mt-1 ${HINT}`}>{W.start.run(first, run.drawn, run.repay, run.holiday)}</p>
    <ol class="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
      {all.map((fy) => {
        const books = run.past.includes(fy), only = !books && fy >= run.drawn && fy < run.repay;
        return <li key={fy} data-testid={`run-${fy}`} class="grid w-24 shrink-0 content-start gap-1.5 rounded-card border border-line p-2">
          <span class="text-sm font-semibold text-ink tabular-nums">{fy}</span>
          <span aria-hidden="true" class={`h-2 rounded-full ${books ? 'bg-ink/25' : only ? 'text-ink/45' : 'ask-mark'}`} style={only ? hatch : undefined} />
          <span class="text-xs text-ink-muted">{mark(fy) || W.yearKind.projected}</span>
        </li>;
      })}
    </ol>
  </div>;
}

const HOW: Record<RowMode, string> = {
  grow: 'Grows each year', sales: 'Grows with sales', same: 'Same every year', fall: 'Falls each year (written-down value)', years: 'Each year', none: 'None',
  emi: 'EMIs a month', terms: 'By each loan’s terms', from: 'From the month it starts running', borrower: 'By who the borrower is',
};

/**
 * When the loan's first year has interest only: which year the figures start in, as a picture of the years (Rahul,
 * 21-11-2026, point 4). A tile a year, from the year drawn to the first instalment's: hatched where only interest is paid,
 * marked where the instalments start. A tap picks the first year of figures; a year before it is dimmed, its interest
 * taken as paid from the project cost, not from profits.
 */
function StartQuestion({ s, y, p, update }: { s: State; y: Years; p: Preview; update: Update }) {
  const run = runOf(s, y);
  if (run) return <RunLine run={run} />;
  if (!y.startChoices.length) return null;
  const chosen = y.chosenStart, at = y.startChoices.indexOf(chosen ?? '');
  const hatch = { backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)' };
  return <fieldset id="start-question" data-testid="start-question" class="mt-6 min-w-0 scroll-mt-4">
    <legend class="text-base font-medium text-ink">{W.start.legend}</legend>
    <div class="mt-3 grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
      {y.startChoices.map((fy, i) => {
        const only = y.leading.includes(fy), before = at >= 0 && i < at, amount = p.leadingInterest?.find((d) => d.fy === fy)?.amount;
        return <label key={fy} for={`fld-start-${fy}`} data-testid={`start-${fy}`}
          class={`grid cursor-pointer content-start gap-2 rounded-card border p-3 ${chosen === fy ? 'border-ink ring-1 ring-ink' : 'border-line'} ${before ? 'opacity-55' : ''}`}>
          <span class="flex items-center gap-2">
            <input type="radio" id={`fld-start-${fy}`} name="fld-start" value={fy} checked={chosen === fy} onChange={() => update((x) => withPlanStart(x, fy))} class="size-4 accent-ink" />
            <span class="font-semibold text-ink tabular-nums">{fy}</span></span>
          <span aria-hidden="true" class={`h-3 rounded-full ${only ? 'text-ink/45' : 'ask-mark'}`} style={only ? hatch : undefined} />
          <span class="text-sm text-ink-muted">{before ? W.start.cost : only ? W.start.only(amount) : W.start.paid}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}

function Figures({ s, update, rows, y, p }: { s: State; update: Update; rows: RowDef[]; y: Years; p: Preview }) {
  const years = y.years, last = years[years.length - 1];
  const setYears = (n: number) => update((x) => ({ ...x, planYears: y.skipped.length + n }));
  const plan = s.source === 'plan';
  return <Section id="figures" title={plan ? 'The business' : 'Yearly figures'}>
    {!years.length
      ? <p class={`mt-2 ${HINT}`}>{plan
        ? 'Asked once the month first drawn, how it is repaid, the holiday and the whole tenure are in.'
        : 'The years appear once the first year and the number of years are in.'}</p>
      : <>
        {plan && <BorrowerQuestion s={s} update={update} />}
        {plan && <StartQuestion s={s} y={y} p={p} update={update} />}
        <p class={`mt-3 ${HINT}`}>{plan
          ? `One or two answers a line; the page works out every year from ${years[0]} to ${last}. In rupees, like 18,00,000 or 18 L.`
          : `In rupees, like 1,50,000 or 1.5 L, for ${years[0]} to ${last}.`}</p>
        <div class="mt-4 space-y-3">
          {(() => {
            // The finance cost in its two parts, side by side (Rahul, 21-11-2026, point 10): working-capital interest
            // asked here, term-loan interest from each loan's own terms, so neither is counted twice or left out.
            const gs = groupsOf(rows), fin = plan ? gs.filter((g) => g[0].modeKey === 'interestOther' || g[0].modeKey === 'otherLoans') : [];
            return gs.map((g) => !fin.includes(g) ? <FigureRow key={g[0].modeKey} s={s} group={g} years={years} update={update} />
              : g === fin[0] && <FinanceCost key="finance">{fin.map((f) => <FigureRow key={f[0].modeKey} s={s} group={f} years={years} update={update}
                title={f[0].modeKey === 'interestOther' ? W.finance.wc : W.finance.tl} />)}</FinanceCost>);
          })()}
        </div>
        {plan && <div class="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" data-testid="add-year" class={BUTTON} onClick={() => setYears(years.length + 1)}>Add a year after {last}</button>
          {years.length > (y.loanYears ?? 0) && <button type="button" data-testid="remove-year" class={BUTTON} onClick={() => setYears(years.length - 1)}>Remove {last}</button>}
          <span class="text-sm text-ink-muted">A later year lets the page try a longer repayment.</span>
        </div>}
      </>}
  </Section>;
}

/** Who the borrower is: it sets the tax (worked out for that borrower) and which existing EMIs count (D-POL-06). */
function BorrowerQuestion({ s, update }: { s: State; update: Update }) {
  return <Choice name="fld-borrowerType" legend="Who is the borrower?" value={s.borrower} columns onChange={(id) => update((x) => withBorrower(x, id))}
    options={BORROWER_CHOICES.map((b) => ({ value: b.id, label: b.label, hint: <>Tax: {b.tax}. EMIs: {b.emis.charAt(0).toLowerCase() + b.emis.slice(1)}.</> }))} />;
}

/**
 * The finance cost as its two parts (Rahul, 21-11-2026, point 10: "bifurcation of finance cost into WC interest and
 * term loans interest … not being asked clearly"): a sum drawn in words, working capital plus term loans, then each
 * part's own block. Only the term-loan part is debt service; both are costs before tax.
 */
function FinanceCost({ children }: { children: ComponentChildren }) {
  const F = W.finance;
  return <div data-testid="finance-cost" class="rounded-card border border-line p-3">
    <p class="font-medium text-ink">{F.title}</p>
    <div role="img" aria-label={F.sum} class="mt-2 text-sm text-ink">
      <p class="text-center text-xs text-ink-muted">{F.whole}</p>
      <span aria-hidden="true" class="mx-[25%] mb-1 block h-2 rounded-t-md border-x border-t border-ink/30" />
      <div aria-hidden="true" class="flex gap-1">
        <span class="flex-1 rounded-l-full bg-ink/8 py-1.5 text-center">{F.wcShort}</span>
        <span class="flex-1 rounded-r-full bg-ink/15 py-1.5 text-center">{F.tlShort}</span>
      </div>
    </div>
    <p class={`mt-2 text-xs ${MUTED}`}>{F.why}</p>
    <div class="mt-3 space-y-3">{children}</div>
  </div>;
}

/** Rows answered together (loans already running: EMIs a month, or interest and instalments a year) share one block. */
const groupsOf = (rows: RowDef[]) => rows.reduce<RowDef[][]>((gs, r) => {
  const g = gs.find((x) => x[0].modeKey === r.modeKey);
  if (g) g.push(r); else gs.push([r]);
  return gs;
}, []);

/** One block of figures: how they are given (one choice), then only the one or two fields that answer needs. */
function FigureRow({ s, group, years, update, bare, title: named }: { s: State; group: RowDef[]; years: string[]; update: Update; bare?: boolean; title?: string }) {
  const r0 = group[0], mode = modeOf(s, r0), title = named ?? (group.length > 1 ? GROUP_TITLES[r0.modeKey] ?? r0.label : r0.label);
  const shown = mode ? group.filter((r) => !r.only || r.only.includes(mode)) : [];
  const setMode = (m: RowMode) => update((x) => ({ ...x, modes: { ...x.modes, [r0.modeKey]: m } }));
  return <div id={bare ? undefined : `row-${r0.modeKey}`} data-testid={bare ? `edit-${r0.modeKey}` : `row-${r0.modeKey}`} class={bare ? '' : 'scroll-mt-4 rounded-card bg-surface p-3'}>
    {!bare && <p class="font-medium text-ink">{title}</p>}
    {r0.hint && <p class={`text-xs ${MUTED}`}>{r0.hint}</p>}
    <div role="radiogroup" aria-label={`${title}: how it is given`} class="mt-2 flex flex-wrap gap-2">
      {r0.modes.map((m) => <label key={m} for={`fld-${r0.key}-${m}`}
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-edge bg-field px-3 py-1 text-sm text-ink has-checked:border-ink has-checked:outline has-checked:outline-ink">
        <input type="radio" id={`fld-${r0.key}-${m}`} name={`fld-${r0.key}-how`} checked={mode === m} onChange={() => setMode(m)} class="size-4 accent-ink" />
        {HOW[m]}
      </label>)}
    </div>
    {mode === 'none'
      ? <p class={`mt-2 text-sm ${MUTED}`}>None in any year.</p>
      : shown.map((r) => <RowFields key={r.key} s={s} r={r} mode={mode as RowMode} years={years} update={update} titled={shown.length > 1} />)}
    {mode === 'terms' && <RunningTermsFields s={s} update={update} />}
    {r0.key === 'taxPct' && !bare && <SourceNote what="About these rates" reviewBy={TAX_FILE.reviewBy}>{TAX_STATUS}
      {BORROWERS.map((b) => <span key={b.id} class="mt-1 block"><b>{b.label}:</b> {b.law}. Sources (secondary): {b.source}. Dated {showDate(b.date)}; not yet checked.</span>)}
    </SourceNote>}
  </div>;
}

/** Loans already running, as EMIs a month: one line a loan, and the month of its last EMI only when it ends sooner. */
function RunningFields({ s, update }: { s: State; update: Update }) {
  const set = (i: number, patch: Partial<RunningText>) => update((x) => ({ ...x, running: x.running.map((l, k) => (k === i ? { ...l, ...patch } : l)) }));
  const several = s.running.length > 1;
  return <div class="mt-2">
    <p data-testid="emis-ask" class="text-sm text-ink">{emisAsk(s)}.</p>
    <p class={`text-xs ${MUTED}`}>Interest and principal together; leave their interest out of the working-capital interest. Counted every month unless the last EMI is given.</p>
    {s.running.map((l, i) => <div key={i} class="mt-2 grid gap-3 sm:grid-cols-2">
      <div>
        <label for={`fld-emi-${i + 1}`} class={`block text-xs ${MUTED}`}>{several ? `Loan ${i + 1}: EMI a month` : 'EMI a month'}</label>
        <CellInput id={`fld-emi-${i + 1}`} name={`${several ? `Loan ${i + 1}: ` : ''}EMI a month`} value={l.emi} onCommit={(t) => set(i, { emi: t })}
          tidy={tidyAmount} invalid={!!l.emi.trim() && amountOf(l.emi) === undefined} decimal />
      </div>
      <div>
        <label for={`fld-emiLast-${i + 1}`} class={`block text-xs ${MUTED}`}>Last EMI, if it ends before this loan (month)</label>
        <CellInput id={`fld-emiLast-${i + 1}`} name={`${several ? `Loan ${i + 1}: ` : ''}last EMI`} value={l.last} onCommit={(t) => set(i, { last: t })} month
          invalid={!!l.last.trim() && parseMonth(l.last) === undefined} />
      </div>
    </div>)}
    <div class="mt-2 flex flex-wrap gap-2">
      <button type="button" data-testid="add-loan" class={BUTTON} onClick={() => update((x) => ({ ...x, running: [...x.running, { emi: '', last: '' }] }))}>Add a loan that ends at another time</button>
      {several && <button type="button" data-testid="remove-loan" class={BUTTON} onClick={() => update((x) => ({ ...x, running: x.running.slice(0, -1) }))}>Remove loan {s.running.length}</button>}
    </div>
  </div>;
}

/** A small set of answers as pills, one line: for the many short choices of a loan beside the main one. */
function Pills<T extends string>({ id, legend, value, options, onChange }: { id: string; legend: string; value?: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <fieldset class="min-w-0">
    <legend class={`text-xs ${MUTED}`}>{legend}</legend>
    <div class="mt-1 flex flex-wrap gap-2">
      {options.map(([v, label]) => <label key={v} for={`${id}-${v}`}
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-edge bg-field px-3 py-1 text-sm text-ink has-checked:border-ink has-checked:outline has-checked:outline-ink">
        <input type="radio" id={`${id}-${v}`} name={id} checked={value === v} onChange={() => onChange(v)} class="size-4 accent-ink" />{label}
      </label>)}
    </div>
  </fieldset>;
}

/** One labelled cell: a figure, a number or a month. */
function Cell({ id, label, value, onCommit, kind }: { id: string; label: string; value: string; onCommit: (t: string) => void; kind: 'amount' | 'number' | 'month' }) {
  const bad = !!value.trim() && (kind === 'amount' ? amountOf(value) : kind === 'month' ? parseMonth(value) : numberOf(value)) === undefined;
  return <div>
    <label for={id} class={`block text-xs ${MUTED}`}>{label}</label>
    <CellInput id={id} name={label} value={value} onCommit={onCommit} tidy={kind === 'amount' ? tidyAmount : undefined} invalid={bad}
      decimal={kind !== 'month'} month={kind === 'month'} />
  </div>;
}

const HOLIDAY_PILLS: [NonNullable<RunningTermsText['holidayInterest']>, string][] = [['paid', 'Paid each month'], ['added', 'Added to the loan']];
const thisMonth = () => isoDate(new Date()).slice(0, 7);

/**
 * Loans already running, by their terms (DSCR row A, point 3): so their interest is charged in the profit, set against
 * tax and added back, apart from their principal. One card a loan; the engine works out each schedule.
 */
function RunningTermsFields({ s, update }: { s: State; update: Update }) {
  const loans = s.runningTerms?.length ? s.runningTerms : [NO_RUNNING_TERMS];
  const set = (i: number, patch: Partial<RunningTermsText>) => update((x) => {
    const all = x.runningTerms?.length ? x.runningTerms : [NO_RUNNING_TERMS];
    return { ...x, runningTerms: all.map((l, k) => (k === i ? { ...l, ...patch } : l)) };
  });
  return <div data-testid="running-terms" class="mt-2 space-y-3">
    <p class={`text-xs ${MUTED}`}>As in each loan’s sanction letter or statement. The page works out each year’s interest and principal from the month it was first drawn; years before your figures are left out.</p>
    {loans.map((l, i) => {
      const id = (f: string) => `fld-run-${f}-${i + 1}`, n = loans.length > 1 ? `Loan ${i + 1}: ` : '';
      return <div key={i} data-testid={`running-loan-${i + 1}`} class="rounded-md border border-edge p-3">
        {loans.length > 1 && <p class="text-sm font-medium text-ink">Loan already running {i + 1}</p>}
        <Pills id={id('by')} legend={`${n}What you know`} value={l.by} options={[['amount', 'The amount when taken'], ['balance', 'The balance now']]}
          onChange={(by) => set(i, { by, ...(by === 'balance' ? { asOf: l.asOf ?? thisMonth() } : {}) })} />
        <div class="mt-2 grid gap-3 sm:grid-cols-2">
          {l.by && <Cell id={id('figure')} kind="amount" value={l.figure} onCommit={(t) => set(i, { figure: t, ...(l.by === 'balance' ? { asOf: thisMonth() } : {}) })}
            label={l.by === 'balance' ? `${n}Balance at the start of ${monthText(l.asOf ?? thisMonth())}` : `${n}Amount when taken`} />}
          <Cell id={id('rate')} kind="number" label={`${n}Interest rate, % a year`} value={l.ratePct} onCommit={(t) => set(i, { ratePct: t })} />
          <Cell id={id('start')} kind="month" label={`${n}Month first drawn`} value={l.start} onCommit={(t) => set(i, { start: t })} />
          <Cell id={id('tenure')} kind="number" label={`${n}Whole tenure, months (holiday included)`} value={l.tenure} onCommit={(t) => set(i, { tenure: t })} />
          <Cell id={id('holiday')} kind="number" label={`${n}Holiday before the first instalment, months (0 if none)`} value={l.holiday} onCommit={(t) => set(i, { holiday: t })} />
        </div>
        <div class="mt-2 space-y-2">
          <Pills id={id('repayment')} legend={`${n}How it is repaid`} value={l.repayment} onChange={(repayment) => set(i, { repayment })}
            options={[['emi', 'EMI every month'], ['monthly', 'Equal principal every month'], ['quarterly', 'Equal principal every quarter']]} />
          {(numberOf(l.holiday) ?? 0) > 0 && <Pills id={id('holiday-interest')} legend={`${n}Interest in the holiday`} value={l.holidayInterest}
            options={HOLIDAY_PILLS} onChange={(holidayInterest) => set(i, { holidayInterest })} />}
        </div>
      </div>;
    })}
    <div class="flex flex-wrap gap-2">
      <button type="button" data-testid="add-running" class={BUTTON} onClick={() => update((x) => ({ ...x, runningTerms: [...(x.runningTerms?.length ? x.runningTerms : [NO_RUNNING_TERMS]), NO_RUNNING_TERMS] }))}>Add another loan already running</button>
      {loans.length > 1 && <button type="button" data-testid="remove-running" class={BUTTON} onClick={() => update((x) => ({ ...x, runningTerms: loans.slice(0, -1) }))}>Remove loan {loans.length}</button>}
    </div>
  </div>;
}

/** More new term loans beside the one the page solves for (DSCR row A, point 2): each on its own terms, all counted. */
function NewLoansFields({ s, update }: { s: State; update: Update }) {
  const loans = s.newLoans ?? [];
  const set = (i: number, patch: Partial<LoanText>) => update((x) => ({ ...x, newLoans: (x.newLoans ?? []).map((l, k) => (k === i ? changeLoan(l, patch) : l)) }));
  return <div data-testid="new-loans" class="mt-6 space-y-3">
    {loans.map((l, i) => {
      const id = (f: string) => `fld-new-${f}-${i + 2}`, n = `New term loan ${i + 2}: `;
      return <div key={i} data-testid={`new-loan-${i + 2}`} class="rounded-md border border-edge p-3">
        <p class="text-sm font-medium text-ink">New term loan {i + 2}</p>
        <p class={`text-xs ${MUTED}`}>Counted in full beside the loan above; the largest loan and the shortest repayment move only the loan above.</p>
        <div class="mt-2 grid gap-3 sm:grid-cols-2">
          <Cell id={id('amount')} kind="amount" label={`${n}Amount`} value={l.amount} onCommit={(t) => set(i, { amount: t })} />
          <Cell id={id('rate')} kind="number" label={`${n}Interest rate, % a year`} value={l.ratePct} onCommit={(t) => set(i, { ratePct: t })} />
          <Cell id={id('drawn')} kind="month" label={`${n}Month first drawn`} value={l.disbursed} onCommit={(t) => set(i, { disbursed: t })} />
          <Cell id={id('holiday')} kind="number" label={`${n}Holiday before the first instalment, months (0 if none)`} value={l.moratoriumMonths} onCommit={(t) => set(i, { moratoriumMonths: t })} />
          <Cell id={id('tenure')} kind="number" label={`${n}Whole tenure, months (holiday included)`} value={tenureText(l)} onCommit={(t) => set(i, { tenure: t })} />
        </div>
        <div class="mt-2 space-y-2">
          <Pills id={id('repayment')} legend={`${n}How it is repaid`} value={l.repayment} onChange={(repayment) => set(i, { repayment })}
            options={[['emi', 'EMI every month'], ['monthly', 'Equal principal every month'], ['stepped', 'Stepped every month'], ['quarterly', 'Equal principal every quarter']]} />
          {(numberOf(l.moratoriumMonths) ?? 0) > 0 && <Pills id={id('holiday-interest')} legend={`${n}Interest in the holiday`} value={l.holidayInterest}
            options={HOLIDAY_PILLS} onChange={(holidayInterest) => set(i, { holidayInterest })} />}
        </div>
      </div>;
    })}
    <div class="flex flex-wrap gap-2">
      <button type="button" data-testid="add-new-loan" class={BUTTON} onClick={() => update((x) => ({ ...x, newLoans: [...(x.newLoans ?? []), NO_LOAN] }))}>Add another new term loan</button>
      {loans.length > 0 && <button type="button" data-testid="remove-new-loan" class={BUTTON} onClick={() => update((x) => ({ ...x, newLoans: loans.slice(0, -1) }))}>Remove new term loan {loans.length + 1}</button>}
    </div>
  </div>;
}

/** The fields one row needs for how it is given, and what the page worked out from them. */
function RowFields({ s, r, mode, years, update, titled }: { s: State; r: RowDef; mode: RowMode; years: string[]; update: Update; titled: boolean }) {
  const text = (i: number) => s.cells[r.key]?.[i] ?? '', rate = s.rates[r.key] ?? '';
  const read = r.percent ? numberOf : amountOf, tidy = r.percent ? undefined : tidyAmount;
  const setCell = (i: number, t: string) => update((x) => {
    const cells = [...(x.cells[r.key] ?? [])];
    cells[i] = t;
    return { ...x, cells: { ...x.cells, [r.key]: cells } };
  });
  const cell = (i: number, label: string) => {
    const id = `fld-${r.key}-${years[i]}`, t = text(i);
    return <div key={id}>
      <label for={id} class={`block text-xs ${MUTED}`}>{label}</label>
      <CellInput id={id} name={`${r.label}, ${label.toLowerCase()}`} value={t} onCommit={(v) => setCell(i, v)} tidy={tidy}
        invalid={!!t.trim() && read(t) === undefined} decimal={!r.negative} />
    </div>;
  };
  const rateField = (label: string) => <div>
    <label for={`fld-${r.key}-rate`} class={`block text-xs ${MUTED}`}>{label}</label>
    <CellInput id={`fld-${r.key}-rate`} name={`${r.label}, ${label.toLowerCase()}`} value={rate} decimal
      onCommit={(v) => update((x) => ({ ...x, rates: { ...x.rates, [r.key]: v } }))} invalid={!!rate.trim() && numberOf(rate) === undefined} />
  </div>;
  const worked = mode === 'grow' || mode === 'fall' || mode === 'sales' ? rowValues(s, r, years).values : [];
  // Grows with sales (DSCR row C, point 5): at the profit line's sales growth, or the same every year while it is the same.
  const salesPct = (s.modes.pbdit ?? 'grow') === 'grow' ? growthOf(s).pct : 0;
  const salesWords = salesPct === undefined ? 'at the sales growth on the profit line, still to type'
    : salesPct === 0 ? 'the same every year, as sales are taken as flat' : `at the sales growth, ${+salesPct.toFixed(2)}% a year`;
  const lastValue = worked[worked.length - 1];
  // Figures that step from year to year (EMIs that end, an asset from a month) are read back for every year.
  const steps = mode === 'emi' || mode === 'from' ? rowValues(s, r, years).values : [];
  const asset = s.asset, setAsset = (patch: Partial<State['asset']>) => update((x) => ({ ...x, asset: { ...x.asset, ...patch } }));
  const by = borrowerOf(s.borrower);
  return <div class="mt-2">
    {titled && <p class="text-sm text-ink">{r.label}</p>}
    {mode === 'borrower' && <p data-testid="tax-by" class="mt-2 text-sm text-ink">{by
      ? `Worked out each year for a ${by.label.toLowerCase()}: ${BORROWER_CHOICES.find((b) => b.id === by.id)?.tax}.`
      : 'Say who the borrower is, at the top of this section.'}</p>}
    {mode === 'emi' && <RunningFields s={s} update={update} />}
    {mode === 'from' && <div class="mt-2 grid gap-3 sm:grid-cols-2">
      <div>
        <label for="fld-assetIncome-yearly" class={`block text-xs ${MUTED}`}>A year</label>
        <CellInput id="fld-assetIncome-yearly" name={`${r.label}, a year`} value={asset.yearly} onCommit={(t) => setAsset({ yearly: t })} tidy={tidyAmount}
          invalid={!!asset.yearly.trim() && amountOf(asset.yearly) === undefined} decimal />
      </div>
      <div>
        <label for="fld-assetIncome-start" class={`block text-xs ${MUTED}`}>From the month it starts running</label>
        <CellInput id="fld-assetIncome-start" name={`${r.label}, from the month it starts running`} value={asset.from} onCommit={(t) => setAsset({ from: t })} month
          invalid={!!asset.from.trim() && parseMonth(asset.from) === undefined} />
      </div>
    </div>}
    {mode === 'same' && <div class="mt-2 grid gap-3 sm:grid-cols-2">{cell(0, 'Every year')}</div>}
    {(mode === 'grow' || mode === 'fall') && <div class="mt-2 grid gap-3 sm:grid-cols-2">
      {cell(0, `In ${years[0]}`)}
      {rateField(mode === 'grow' ? (r.key === 'pbdit' ? 'Sales growth, % a year' : 'Then grows by, % a year') : 'Then falls by, % a year')}
    </div>}
    {mode === 'sales' && <div class="mt-2 grid gap-3 sm:grid-cols-2">{cell(0, `In ${years[0]}`)}
      <p data-testid={`sales-${r.key}`} class={`self-end text-xs ${MUTED}`}>Then grows {salesWords}: more sales need a bigger limit.</p></div>}
    {mode === 'years' && <div class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">{years.map((fy, i) => cell(i, fy))}</div>}
    {worked.length > 1 && worked.every((v) => v !== undefined) && years.length > 1 && <YearSpark id={`readback-${r.key}`} years={years} values={worked as number[]} />}
    {steps.length > 0 && steps.every((v) => v !== undefined) && <YearSpark id={`readback-${r.key}`} years={years} values={steps as number[]} steps />}
  </div>;
}

/**
 * A row's figures by year as a small picture (Rahul, 21-11-2026, point 5: "the barrage of numbers … use graphics and
 * text"): a column a year on one scale. A growing row names its first and last year's figure; a row that steps (EMIs
 * that end) names the figure where it changes. Each column carries its year and figure for a screen reader and a hover.
 * The heights only scale the engine's figures; no figure is worked out here.
 */
function YearSpark({ id, years, values, steps }: { id: string; years: string[]; values: number[]; steps?: boolean }) {
  const top = Math.max(...values.map((v) => Math.abs(v)), 1), n = values.length;
  const named = (i: number) => (steps ? i === 0 || values[i] !== values[i - 1] : i === 0 || i === n - 1);
  return <figure data-testid={id} class="m-0 mt-3 max-w-[26rem]">
    <ul class="flex h-14 items-end gap-1">
      {values.map((v, i) => <li key={years[i]} aria-label={`${rs(v)} in ${years[i]}`} title={`${years[i]}: ${rs(v)}`} class="relative flex h-full flex-1 items-end">
        <span aria-hidden="true" class={`w-full rounded-t-[2px] ${v === 0 ? 'h-px bg-line' : steps && i > 0 && v !== values[i - 1] ? 'bg-ink/55' : 'bg-ink/30'}`}
          style={v === 0 ? undefined : { height: `${Math.max(6, (Math.abs(v) / top) * 72)}%` }} />
        {named(i) && steps && <span aria-hidden="true" class="absolute bottom-full left-0 mb-0.5 whitespace-nowrap text-xs text-ink tabular-nums">{rs(v)}</span>}
      </li>)}
    </ul>
    <figcaption class="mt-1 flex justify-between gap-3 text-xs text-ink-muted tabular-nums">
      {steps ? <><span>{years[0]}</span><span>{years[n - 1]}</span></>
        : <><span><span class="text-ink">{rs(values[0])}</span> in {years[0]}</span><span><span class="text-ink">{rs(values[n - 1])}</span> in {years[n - 1]}</span></>}
    </figcaption>
  </figure>;
}

function TargetSection({ s, update }: { s: State; update: Update }) {
  const set = (patch: Partial<State['target']>) => update((x) => ({ ...x, target: { ...x.target, ...patch } }));
  const { average: a, minimum: m } = EXAMPLE_TARGETS;
  return <Section id="target" title="The benchmark to test">
    <p class={`mt-2 ${HINT}`}>The DSCR the lender asks for: the average, the lowest year, or both.</p>
    <div class="mt-4"><TargetFields s={s} update={update} /></div>
    {a && m && <div class="mt-4">
      <button type="button" data-testid="use-examples" class={BUTTON} onClick={() => set({ average: targetText(a.value), minimum: targetText(m.value) })}>
        Use {targetText(a.value)} and {targetText(m.value)}
      </button>
      <p class={HINT}>Commonly quoted. {sureText(leastSure([a, m] as Marked[]))}; each lender sets its own.</p>
      <SourceNote what="Where the examples come from" reviewBy={DSCR_FILE.reviewBy}>{a.source}. Dated {showDate(a.date)}.</SourceNote>
    </div>}
  </Section>;
}

/** The lender's two levels: the average and the lowest year. */
function TargetFields({ s, update }: { s: State; update: Update }) {
  const t = s.target, set = (patch: Partial<State['target']>) => update((x) => ({ ...x, target: { ...x.target, ...patch } }));
  return <div class="grid gap-4 sm:grid-cols-2">
    <TextField id="fld-targetAverage" label="Average" hint="Like 1.50." inputMode="decimal" value={t.average} byDefault={s.assume ? ASSUMED.target.average : undefined}
      onCommit={(v) => set({ average: v })} said={notUnderstood(t.average, numberOf, '1.50')} />
    <TextField id="fld-targetMinimum" label="Lowest year" hint="Like 1.20." inputMode="decimal" value={t.minimum} byDefault={s.assume ? ASSUMED.target.minimum : undefined}
      onCommit={(v) => set({ minimum: v })} said={notUnderstood(t.minimum, numberOf, '1.20')} />
  </div>;
}

/** The box a missing figure is typed in: the first of the needs among the front door's fields `from` to `to`. */
const boxFor = (s: State, p: Preview, from = 0, to = FRONT.length) => {
  if (s.source !== 'plan') return undefined;
  const first = yearsOf(s).years[0];
  const i = p.needs.map((n) => frontAt(n, first)).find((k) => k >= from && k < to);
  return i === undefined ? undefined : FRONT[i][2];
};

/** What is still needed, each in a word or two, with its box where it has one (`to`) and the engine's own words (`full`). */
export const needLinks = (s: State, p: Preview): { text: string; full: string; to?: string }[] => {
  const first = s.source === 'plan' ? yearsOf(s).years[0] : undefined;
  return p.needs.map((n) => {
    const i = first === undefined ? -1 : frontAt(n, first);
    if (i >= 0) return { text: N.todo.front[i], full: n, to: FRONT[i][2] };
    // A past year's line: its short name and its years, to its box in the first year that needs it.
    const m = /^From the books: (.+?) for (\d{4}-\d{2}(?:(?:, | and )\d{4}-\d{2})*)/.exec(n);
    const k = m && (Object.keys(PAST_LABELS) as PastKey[]).find((x) => PAST_LABELS[x].toLowerCase() === m[1].toLowerCase());
    if (m && k && first !== undefined) {
      const fys = m[2].split(/, | and /), at = pastYearsOf(s.past?.count ?? 0, first, s.latestFy).indexOf(fys[0]);
      return { text: `${N.todo.past[k]} · ${fys.join(', ')}`, full: n, to: at < 0 ? undefined : `fld-past-${k}-${at}` };
    }
    return { text: N.todo.short(n), full: n };
  });
};

/** "Answer it" beside the status (OR3, the owner's O7; it replaces audit 7A's "Next:" line): the first answer still needed
 * that has a box. */
function goOf(s: State, p: Preview) {
  if (s.source !== 'plan') return undefined;
  const at = p.needs.map((n) => frontAt(n, yearsOf(s).years[0])).find((i) => i >= 0);
  return at === undefined ? undefined : { to: FRONT[at][2], what: FRONT[at][1], onClick: goTo(FRONT[at][2]) };
}

/**
 * The answer, pinned beside the questions from 1024 px (UX8, D-UX-106) and there from load: the verdict as the paper's
 * heading, one counter of what is still needed opening to its links, and the figures' outline with "—" for each one not
 * yet known, never 0 (review finding 2); then the plan used, why it misses and the largest loan or fewest instalments.
 */
function AnswerPanel({ s, p, update, see, back, trail, fold, onPlan, note }: {
  s: State; p: Preview; update: Update; see: (t: LinkTerms) => void; back: (t: LinkTerms) => void; trail: LinkTerms[]; fold: boolean; onPlan: () => void; note: ComponentChildren;
}) {
  const largest = p.largest?.amount, fewest = p.fewest?.instalments;
  const result = p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready';
  const dash = (what: string, from?: number, to?: number) => <Dash what={what} to={boxFor(s, p, from, to)} />;
  // The panel pins inside a column that spans the questions' rows, so it never runs over the working below.
  // Folded (OR9), the answer takes the centre column and scrolls with the page.
  return <div class={fold ? 'lg:col-start-2 lg:row-start-1' : 'lg:col-start-2 lg:row-start-1 lg:row-end-3'}>{note}<section id="preview" tabIndex={-1} aria-labelledby="preview-h" class={fold ? 'mt-4 outline-none' : 'answer-panel mt-10 outline-none lg:mt-4'}>
    <h2 id="preview-h" class="sr-only">Results</h2>
    {/* The answer as paper, there at once: it changes as the figures are typed (docs/archive/DESIGN-SITE.md, tool pages). */}
    <div class="paper shadow-paper rounded-card p-4 sm:p-6">
    {/* The answer is the paper's heading (UX7): a flat claim, its rule solid once final and dashed while provisional. */}
    {p.verdict && <Verdict id="dscr-verdict" work={workWords(p.verdict.missed)} text={p.verdict.text} rule={answerRule(!p.blocked && !p.needs.length)} />}
    <Counter id="dscr-status" result={result} text={statusText(p)} rule={!p.verdict} class={p.verdict ? 'mt-2' : ''} plain={!!p.verdict} go={goOf(s, p)}>
      {p.needs.length > 0 && <ul data-testid="dscr-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{p.needs.map((n) => {
        const i = s.source === 'plan' ? frontAt(n, yearsOf(s).years[0]) : -1;
        return <li key={n}>{i < 0 ? n : <a href={`#${FRONT[i][2]}`} onClick={goTo(FRONT[i][2])} class="inline-flex min-h-6 items-center text-link">{FRONT[i][1]}</a>}</li>;
      })}</ul>}
    </Counter>
    {p.blocked && <p data-testid="dscr-blocked" role="alert" class={`mt-4 ${answerRule(true)} text-ink`}>{p.blocked}</p>}
    {!p.blocked && <dl class="mt-4 grid grid-cols-2 gap-3">
      <div class="rounded-control bg-surface p-3">
        <dt class={`text-sm ${MUTED}`}>{W.average}</dt>
        <dd data-testid="dscr-average" class="figure text-section text-ink">{p.average ?? dash('Average DSCR')}</dd>
      </div>
      <div class="rounded-control bg-surface p-3">
        <dt class={`text-sm ${MUTED}`}>{W.lowest}</dt>
        <dd class="text-ink">
          <span data-testid="dscr-lowest" class="figure text-section">{p.lowest ?? dash('Lowest year')}</span>
          {p.lowestYear && <>{' '}<span data-testid="dscr-lowest-year" class="whitespace-nowrap text-sm">in {p.lowestYear}</span></>}
        </dd>
      </div>
    </dl>}
    {/* The labels share one row and sit on the figures, so a label on two lines at 360 px never drops its figure below the other (D-UX-222). */}
    {!p.blocked && s.source === 'plan' && <dl data-testid="dscr-loan-line" class="mt-3 grid grid-cols-2 gap-x-3 text-ink">
      <div class="row-span-2 grid grid-rows-subgrid gap-0"><dt class={`self-end text-sm ${MUTED}`}>Each instalment</dt><dd data-testid="dscr-instalment" class="font-semibold tabular-nums">{p.loanLine?.instalment ?? dash('Each instalment', 3)}</dd></div>
      <div class="row-span-2 grid grid-rows-subgrid gap-0"><dt class={`self-end text-sm ${MUTED}`}>Interest over the whole loan</dt><dd data-testid="dscr-total-interest" class="font-semibold tabular-nums">{p.loanLine?.totalInterest ?? dash('Interest over the whole loan', 3)}</dd></div>
    </dl>}
    {p.marks && p.marks.length > 0 && <ul data-testid="dscr-marks" class="mt-4 flex flex-wrap gap-2 text-sm">
      {p.marks.map((m) => <li key={m.fy} data-testid={`mark-${m.fy}`} class={`rounded-full bg-surface px-2.5 py-0.5 ${!m.counted ? 'text-ink-muted' : m.meets ? 'text-good' : 'text-bad'}`}>
        {m.fy}: {m.dscr}, {!m.counted ? 'not counted' : m.meets ? 'meets the benchmark' : 'below the benchmark'}
      </li>)}
    </ul>}
    {/* Once nothing is still to answer (audit 7D): the one thing to check, and how sure what the verdict rests on is. */}
    {p.verdict && !p.blocked && !p.needs.length && (() => {
      const ms = dscrMarks(s);
      return <div class="mt-4 text-sm">
        <p data-testid="dscr-check-next" class="text-ink">{checkNext(ms)}</p>
      </div>;
    })()}
    </div>
    {s.source === 'plan' && trail.length > 1 && <Rounds s={s} list={trail} back={back} />}
    {s.source === 'plan' && p.started && <Levels s={s} lender={p.lender} update={update} see={see} round={trail.length ? trail.length + 1 : 2} onOpen={onPlan} />}
    {p.largest && <div class="mt-3 text-sm text-ink">
      <p data-testid="dscr-largest">{p.largest.text}</p>
      {largest !== undefined && <button type="button" data-testid="use-amount" class={`mt-1 ${BUTTON}`}
        onClick={() => update((x) => ({ ...x, loan: { ...x.loan, amount: inr(largest) } }))}>Use {rs(largest)}</button>}
    </div>}
    {p.fewest && <div class="mt-3 text-sm text-ink">
      <p data-testid="dscr-fewest">{p.fewest.text}</p>
      {fewest !== undefined && <button type="button" data-testid="use-instalments" class={`mt-1 ${BUTTON}`}
        onClick={() => update((x) => ({ ...x, loan: withInstalments(x.loan, String(fewest)) }))}>Use a tenure of {p.fewest?.tenure} months</button>}
    </div>}
  </section></div>;
}

/** The working under the answer, full width from 1024 px: the lenders' tests, what is assumed, the statement year by year
 * and the repayment schedule. */
function Working({ s, p, openMore, fold }: { s: State; p: Preview; openMore: () => void; fold: boolean }) {
  // The method and the target read as one line (D-UX-10: shorter).
  const method = p.assumed.find((a) => a.id === 'method'), target = p.assumed.find((a) => a.id === 'target');
  const rows: LedgerRow[] = p.assumed.filter((a) => !(method && target && a.id === 'target')).map((a) => ({
    ...(a.id === 'method' && target ? { what: 'How DSCR is worked out, and the benchmark', shown: `${a.shown}; ${target.shown.toLowerCase()}`, why: `${a.why}. The benchmark: ${target.why}` } : a),
    id: a.id, to: a.where, go: (e: Event) => { e.preventDefault(); openMore(); requestAnimationFrame(() => goTo(a.where)(e)); },
  }));
  const sure = p.verdict && !p.blocked && !p.needs.length ? sureLine(dscrMarks(s)) : '';
  return <section id="working" aria-label="How it is worked out" class={fold ? 'lg:col-start-2 lg:row-start-2' : 'lg:col-span-2 lg:row-start-3'}>
    {p.lender && <LenderLines v={p.lender} openMore={openMore} level={Number.isFinite(Number(s.target.minimum)) && s.target.minimum ? { n: Number(s.target.minimum), text: s.target.minimum } : undefined}
      base={p.average && p.lowest ? { average: p.average, lowest: p.lowest, lowestYear: p.lowestYear } : undefined} />}
    <StatementTable st={p.statement} parts={p.partYears} past={p.past} />
    <PastTable p={p} />
    {p.beforeStart && <p data-testid="dscr-before-start" class={`mt-2 ${HINT}`}>{p.beforeStart}</p>}
    {p.notCounted && <p data-testid="dscr-not-counted" class={`mt-2 ${HINT}`}>{p.notCounted}</p>}
    {p.notes.length > 0 && <ul data-testid="dscr-notes" class="mt-2 space-y-0.5 text-sm text-warn">{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    {p.schedule && <Schedule sch={p.schedule} />}
    <How>
      <p>{SHARED.twice}</p>
      {sure && <p data-testid="dscr-sure">{sure}</p>}
      <p>{SHARED.rounded} {W.nilLines}</p>
      <Ledger inside id="assumed" testid="dscr-assumed" row="assumed-" rows={rows} />
      {p.lender && <div><p class="font-medium text-ink">{W.tests}</p>
        {'assumed' in p.lender.promoters && <p data-testid="lender-promoters">{p.lender.promoters.assumed}.</p>}
        <p>{LENDER.status} {LENDER.stress.map((x) => `${x.label}: ${x.how}.`).join(' ')} {LENDER.floor.why}.</p></div>}
    </How>
  </section>;
}

/** How the figures are worked out, for the worked page's See the working (NEW1): worked twice, rounding, how far the
 * method was checked, and the lenders' tests with the promoters' loans as assumed. */
export function WorkingNotes({ s, p }: { s: State; p: Preview }) {
  const sure = p.verdict && !p.blocked && !p.needs.length ? sureLine(dscrMarks(s)) : '';
  return <div data-testid="dscr-how" class={`mt-6 space-y-2 ${HINT}`}>
    <p>{SHARED.twice}</p>
    {sure && <p data-testid="dscr-sure">{sure}</p>}
    <p>{SHARED.rounded} {W.nilLines}</p>
    {p.lender && <div><p class="font-medium text-ink">{W.tests}</p>
      {'assumed' in p.lender.promoters && <p data-testid="lender-promoters">{p.lender.promoters.assumed}.</p>}
      <p>{LENDER.status} {LENDER.stress.map((x) => `${x.label}: ${x.how}.`).join(' ')} {LENDER.floor.why}.</p></div>}
  </div>;
}

/**
 * DSCR as lenders test it, beside the borrower's (D-UX-47): never part of the verdict. Drawn as a ladder (Rahul's fifth
 * review, 22-11-2026, point 8: the checks looked "like an orphan"): the borrower's own lowest year on top, then each test,
 * every one a bar to the same scale with the benchmark marked, its lowest DSCR large at the end. Shown on the report right
 * after the year chart, as what happens if things go worse. Figures: the engine's (`LenderLine`); only the bars' lengths
 * are worked out here.
 */
export function LenderLines({ v, openMore, edit, base, level, head = 'h3' }: { v: LenderView; openMore?: () => void; edit?: { s: State; update: Update }; base?: { average: string; lowest: string; lowestYear?: string }; level?: { n: number; text: string }; head?: 'h2' | 'h3' }) {
  const lines: { id: string; l: LenderLine | { label: string; average: string; lowest: string; lowestYear?: string; below: boolean; meets?: boolean; low: number }; own?: boolean }[] = [
    ...(base && (v.stress.length > 0 || 'line' in v.promoters) ? [{ id: 'own', own: true, l: { label: W.asExpected, average: base.average, lowest: base.lowest, lowestYear: base.lowestYear, below: Number(base.lowest) < 1, low: Number(base.lowest) } }] : []),
    ...v.stress.map((l, i) => ({ id: LENDER.stress[i]?.id ?? String(i), l })),
    ...('line' in v.promoters ? [{ id: 'promoters', l: v.promoters.line }] : []),
  ];
  const lv = level && Number.isFinite(level.n) ? level.n : undefined;
  const top = Math.max(1, lv ?? 0, ...lines.map((x) => (Number.isFinite(x.l.low) ? x.l.low : 0))) * 1.12;
  const at = (n: number) => `${Math.min(100, (Math.max(0, n) / top) * 100)}%`;
  const short = (x: (typeof lines)[number]) => x.l.below || x.l.meets === false;
  const H = head, c = v.cash, a = v.audited, td = 'px-2 py-1 text-right tabular-nums';
  // Opened, the questions stay open after the sales go in, until closed.
  const [here, setHere] = useState(false);
  return <div data-testid="dscr-lender" class={head === 'h2' ? 'text-ink' : 'mt-8 text-ink'}>
    <H class={head === 'h2' ? 'text-section text-ink' : 'font-semibold text-ink'}>{W.worse}</H>
    {head === 'h2' && lines.length > 0 && <p class="mt-2 max-w-xl text-lg text-ink-muted">{W.worseLine}</p>}
    {v.blocked && <p role="alert" class="mt-1 text-sm text-bad">{v.blocked}</p>}
    {lines.length > 0 && <ul data-settle data-grow class={`${head === 'h2' ? 'mt-6' : 'mt-3'} max-w-2xl divide-y divide-line/60`}>
      {lines.map((x, i) => <li key={x.id} data-testid={`lender-${x.id}`} style={{ '--i': i }} class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 py-3">
        <div class="min-w-0">
          <p class={`text-base leading-tight ${x.own ? 'font-semibold text-ink' : 'text-ink'}`}>{x.l.label}<span class="sr-only">: </span>
            <span class={`mt-0.5 block text-sm tabular-nums ${short(x) ? 'text-bad' : 'text-ink-muted'}`}>average {x.l.average}, lowest{x.l.lowestYear ? ` in ${x.l.lowestYear}` : ''}{x.l.below ? `; ${W.notCovered}` : ''}</span></p>
          <div aria-hidden="true" class="relative mt-2 h-2.5 rounded-full bg-ink/6">
            <span data-bar class={`absolute inset-y-0 left-0 rounded-full ${short(x) ? 'bg-bad' : x.own ? 'bg-ink' : 'bg-ink/45'}`} style={{ width: at(x.l.low), '--i': i }} />
            {lv !== undefined && <span data-mark class="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full bg-marigold shadow-[0_0_0_2px_var(--canvas)]" style={{ left: at(lv), '--i': lines.length + 2 }} />}
          </div>
        </div>
        <span class="flex items-baseline gap-1.5 leading-none whitespace-nowrap">
          {x.l.meets !== undefined && <span class={x.l.meets ? 'text-good' : 'text-bad'}><span class="sr-only">; </span><Mark ok={x.l.meets} small /><span class="sr-only">{verdictWords('benchmark', 1, x.l.meets ? 0 : 1)}</span></span>}
          <span class={`figure text-[1.75rem] ${short(x) ? 'text-bad' : 'text-ink'}`}><span class="sr-only">lowest </span>{x.l.lowest}</span>
        </span>
      </li>)}
    </ul>}
    {lv !== undefined && lines.length > 0 && <p class="mt-2 flex items-center gap-2 text-sm text-ink-muted"><span aria-hidden="true" class="h-3.5 w-[3px] rounded-full bg-marigold" />{W.worseKey(level!.text)}</p>}
    {(v.ask || (edit && here)) && <p data-testid="lender-ask" class="mt-1 max-w-xl text-base text-ink-muted">{v.ask}{v.ask && ' '}
      {edit ? <button type="button" aria-expanded={here} aria-controls="lender-here" onClick={() => setHere((x) => !x)}
        class="inline-flex min-h-11 items-center text-left font-medium text-link underline underline-offset-4">{here ? W.closeSales : W.addSales}</button>
        : <a href="#lender" onClick={openMore} class="inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4">{W.addSales}</a>}</p>}
    {edit && here && <LenderHere s={edit.s} update={edit.update} id="lender-here" />}
    {v.notStressed && <p class="mt-2 text-sm text-ink-muted">{v.notStressed}.</p>}
    {v.needs.length > 0 && <ul class="mt-1 list-disc pl-5 text-sm text-warn">{v.needs.map((n) => <li key={n}>{n}</li>)}</ul>}
    {c && ('needs' in c
      ? <div data-testid="lender-cash-needs" class="mt-3 text-sm"><p class="font-medium">The cash check still needs</p><ul class="list-disc pl-5">{c.needs.map((n) => <li key={n}>{n}</li>)}</ul></div>
      : <div data-testid="lender-cash" class="mt-3 text-sm"><p class={c.rows.some((r) => r.short) ? 'text-bad' : ''}>{c.text}</p>
        <div class="mt-1 overflow-x-auto"><table class="min-w-full text-xs"><thead><tr class="text-ink-muted">
          <th class="px-2 py-1 text-left">Year</th><th class={td}>Cash available</th><th class={td}>Working capital's growth</th><th class={td}>Replacement capex</th>
          <th class={td}>Debt service</th><th class={td}>Cash left</th><th class={td}>Cover</th></tr></thead>
          <tbody>{c.rows.map((r) => <tr key={r.fy} class={r.short ? 'text-bad' : ''}><td class="px-2 py-1">{r.fy}</td><td class={td}>{r.available}</td>
            <td class={td}>{r.wc}</td><td class={td}>{r.capex}</td><td class={td}>{r.service}</td><td class={td}>{r.left}</td><td class={td}>{r.cover}</td></tr>)}</tbody></table></div>
      </div>)}
    {a && ('needs' in a
      ? <div data-testid="lender-audited-needs" class="mt-3 text-sm"><p class="font-medium">The last audited year still needs</p><ul class="list-disc pl-5">{a.needs.map((n) => <li key={n}>{n}</li>)}</ul></div>
      : <div data-testid="lender-audited" class="mt-3 text-sm"><div class="overflow-x-auto"><table class="min-w-full text-xs"><thead><tr class="text-ink-muted">
          <th class="px-2 py-1 text-left"></th><th class={td}>{a.fy} (audited)</th>{a.nextFy && <th class={td}>{a.nextFy} (projected)</th>}</tr></thead>
          <tbody>{a.rows.map((r) => <tr key={r.label}><td class="px-2 py-1">{r.label}</td><td class={td}>{r.audited}</td>{a.nextFy && <td class={td}>{r.next ?? ''}</td>}</tr>)}</tbody></table></div>
        {a.flags.map((f) => <p key={f} class="mt-1 text-warn">{f}.</p>)}
      </div>)}
  </div>;
}

/** DSCR row B: what the past years from the books say under the year by year (their cards sit in it, DSCR7 point 3):
 * their own average and lowest, and the pro forma with the new loan; never in the answer. */
export function PastTable({ p }: { p: Preview }) {
  const v = p.past;
  if (!v || (!v.statement && !v.blocked)) return null;
  return <div data-testid="dscr-past">
    {v.blocked && <p data-testid="dscr-past-blocked" role="alert" class="mt-8 text-bad">{v.blocked}</p>}
    {v.line && <p data-testid="dscr-past-line" class={`mt-2 ${HINT}`}>{v.line}</p>}
    {v.split && <p data-testid="dscr-past-split" class={`mt-2 ${HINT}`}>{v.split}</p>}
    {v.proForma && <p data-testid="dscr-proforma-line" class={`mt-2 ${HINT}`}>{W.proForma.line(v.proForma.yearly, v.proForma.interest, v.proForma.principal, v.proForma.average, v.proForma.lowest, v.proForma.lowestYear, v.proForma.averageActual)}</p>}
    {v.reconcile && <p data-testid="dscr-reconcile" class={`mt-2 ${HINT}`}>{v.reconcile}</p>}
    {v.notCounted && <p data-testid="dscr-past-not-counted" class={`mt-2 ${HINT}`}>{v.notCounted}</p>}
    {v.notes.length > 0 && <ul class="mt-2 space-y-0.5 text-sm text-warn">{v.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
  </div>;
}

/**
 * Up to three past years from the accounts, under More options: how many, then one year's page of the books at a time
 * (Rahul, 21-11-2026, point 3: a grid of boxes "is the worst visual way to ask for it"). The years sit as tabs, each with
 * a dot for every line it still needs; the open year reads like its profit and loss account, a line and a box each, with
 * the finance cost and, under it, the part on term loans (point 10: the rest is working-capital interest). Next takes
 * the next year. A link to a box in another year opens that year.
 */
/** The latest audited year (point 7): the past years end at it, and the projection counts on from it. */
function LatestFy({ s, update }: { s: State; update: Update }) {
  const d = new Date(), month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, [last, before] = latestChoices(month);
  const kept = s.latestFy && ![last, before].includes(s.latestFy) ? [s.latestFy] : [];
  return <Choice name="fld-latest-fy" legend={N.label.fy} value={s.latestFy} onChange={(v) => update((x) => ({ ...x, latestFy: v }))}
    options={[{ value: last, label: N.ask.fyChoice(last) }, { value: before, label: N.ask.fyOpen(before, last) }, ...kept.map((v) => ({ value: v, label: N.ask.fyChoice(v) }))]} />;
}

/** Size the loan on the three past years (point 8): on or off, then the security's value and the LTV. The result shows with the answer. */
function SizingFields({ s, update }: { s: State; update: Update }) {
  const t = s.sizing ?? NO_SIZING, set = (f: (x: SizingText) => SizingText) => update((x) => ({ ...x, sizing: f(x.sizing ?? NO_SIZING) }));
  return <>
    <Choice name="fld-sizing-on" legend={N.ask.q.sizing} value={t.on ? 'yes' : 'no'} onChange={(v) => set((x) => ({ ...x, on: v === 'yes' }))}
      options={[{ value: 'no', label: N.size.ways.ahead, hint: N.size.ways.aheadLine }, { value: 'yes', label: N.size.ways.books, hint: N.size.ways.booksLine }]} />
    {t.on && <div class="grid gap-x-4 sm:grid-cols-2">
      <TextField id="fld-sizing-value" label={N.size.value} unit="₹" inputMode="decimal" value={t.value} tidy={tidyAmount}
        said={notUnderstood(t.value, amountOf, '1,00,00,000 or 1 Cr')} onCommit={(v) => set((x) => ({ ...x, value: v }))} />
      <TextField id="fld-sizing-ltv" label={N.size.ltv} unit="%" inputMode="decimal" value={t.ltvPct} onCommit={(v) => set((x) => ({ ...x, ltvPct: v }))} />
    </div>}
  </>;
}

function PastSection({ s, update, y }: { s: State; update: Update; y: Years }) {
  const t = s.past ?? NO_PAST, years = pastYearsOf(t.count, y.years[0], s.latestFy), n = years.length, leases = definitionOf(s)?.leases === 'yes';
  const set = (f: (x: PastText) => PastText) => update((x) => ({ ...x, past: f(x.past ?? NO_PAST) }));
  const put = (k: PastKey, i: number, text: string) => set((x) => {
    const cells = [...(x.cells[k] ?? [])];
    cells[n - 1 - i] = text;
    return { ...x, cells: { ...x.cells, [k]: cells } };
  });
  const keys = PAST_KEYS.filter((k) => k !== 'leaseRentals' || leases);
  const asked = keys.filter((k) => k !== 'interestTL' && k !== 'nonCash');
  const [open, setOpen] = useState(0), at = Math.min(open, Math.max(n - 1, 0));
  const reveal = { onreveal: (e: Event) => { const i = Number((e.target as Element).closest('[data-past-year]')?.getAttribute('data-past-year')); if (Number.isInteger(i)) setOpen(i); } };
  return <Section id="past" title={W.pastYears}>
    <p class={`mt-1 ${HINT}`}>{W.pastLead}</p>
    <Choice name="fld-past-count" legend={W.pastCount} columns value={String(t.count)} onChange={(v) => set((x) => ({ ...x, count: Number(v) }))}
      options={['0', '1', '2', '3'].map((v) => ({ value: v, label: v === '0' ? 'None' : `${v} year${v === '1' ? '' : 's'}`, hint: v === '0' ? undefined : pastYearsOf(Number(v), y.years[0], s.latestFy).join(', ') }))} />
    {n > 0 && <LatestFy s={s} update={update} />}
    {n === 3 && <SizingFields s={s} update={update} />}
    {n > 0 && <div data-testid="past-books" class="mt-5" {...reveal}>
      {n > 1 && <div role="group" aria-label={W.pastPick} class="flex gap-2">
        {years.map((fy, i) => {
          const done = asked.filter((k) => pastCell(t, k, i, n).trim()).length, on = i === at;
          return <button key={fy} type="button" data-testid={`past-tab-${fy}`} aria-pressed={on} onClick={() => setOpen(i)}
            aria-label={`${fy}: ${W.pastFilled(done, asked.length)}`}
            class={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-card px-2 py-1.5 ${on ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink hover:bg-ink/10'}`}>
            <span class={`text-sm tabular-nums ${on ? 'font-semibold' : ''}`}>{fy}</span>
            <span aria-hidden="true" class="mt-1 flex gap-1">{asked.map((k) =>
              <span key={k} class={`size-1.5 rounded-full ${pastCell(t, k, i, n).trim() ? (on ? 'bg-canvas' : 'bg-ink') : (on ? 'bg-canvas/35' : 'bg-ink/20')}`} />)}</span>
          </button>;
        })}
      </div>}
      {years.map((fy, i) => <div key={fy} data-testid={`past-card-${fy}`} data-past-year={i} hidden={i !== at} class="paper mt-3 rounded-card p-4 sm:p-5">
        <p class="figure text-2xl text-ink">{fy}</p>
        <p class={`text-xs ${MUTED}`}>{W.pastFrom}</p>
        <div class="mt-3">{keys.map((k) => {
          const under = k === 'interestTL';
          return <div key={k} class={`grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-x-3 py-2 ${under ? 'relative ml-4 pl-3' : 'border-t border-line'}`}>
            {under && <span aria-hidden="true" class="absolute top-0 left-0 h-1/2 w-2.5 rounded-bl-md border-b border-l border-ink/30" />}
            <span class="text-sm text-ink">{W.pastLine[k] ?? PAST_LABELS[k]}
              {W.pastHint[k] && <span class={`block text-xs ${MUTED}`}>{W.pastHint[k]}</span>}</span>
            <span><CellInput id={`fld-past-${k}-${i}`} name={`${PAST_LABELS[k]} ${fy}`} decimal
              value={pastCell(t, k, i, n)} tidy={tidyAmount} onCommit={(v) => put(k, i, v)} /></span>
          </div>;
        })}</div>
        {i < n - 1 && <button type="button" data-testid="past-next" onClick={() => setOpen(i + 1)}
          class="mt-3 inline-flex min-h-11 items-center gap-1 font-medium text-link">{W.pastNext(years[i + 1])}</button>}
      </div>)}
    </div>}
  </Section>;
}

/** The lenders' tests' own inputs, under More options; none of them is asked on the front door. */
/** The figure rows an assumption sits on, by its id (engine/data/defaults.json). */
const IN_ROWS: Record<string, string[]> = {
  tax: ['taxPct'], proprietorTax: ['taxPct'], margin: ['pbdit'], asset: ['assetIncome'], depreciation: ['depreciation'],
  interest: ['interestOther'], interestNone: ['interestOther'], otherLoans: ['otherLoans'], nonCash: ['nonCash', 'leaseRentals'],
  // DSCR7, point 2: a running loan's repayment is changed on its own card, in place, never in another screen.
  runningEmi: ['otherLoans'], aheadEstimate: ['pbdit'],
};
/** Every assumption is changed where it is listed (DSCR7, point 2, as a class: tests/dscr-in-place.test.ts holds it). */
export const IN_PLACE = new Set([...Object.keys(IN_ROWS), 'method', 'target', 'start', 'loanStart', 'promoters', 'pastSplit']);
/** Whether an assumption is changed where it is listed. */
export const changedInPlace = (id: string) => IN_PLACE.has(id);

/**
 * An assumption changed where it is listed (Rahul, 21-11-2026: "the change should happen right where the Change button
 * appears"): the very control Professional mode has for it, its title left off (the line it opens under is the title),
 * written into the same state, so the answer above moves as it is typed. Nothing new to keep in step: one control, two places.
 */
export function InPlace({ id, s, update }: { id: string; s: State; update: Update }) {
  const y = useMemo(() => yearsOf(s), [s]);
  const p = useMemo(() => (id === 'start' ? preview(s) : undefined), [id, s]);
  if (id === 'method') return <><Methods s={s} update={update} bare /><OwnMethod s={s} update={update} /></>;
  if (id === 'target') return <TargetFields s={s} update={update} />;
  if (id === 'start' && p) return <StartQuestion s={s} y={y} p={p} update={update} />;
  if (id === 'promoters') return <LenderPart k="promoters" s={s} update={update} y={y} />;
  if (id === 'pastSplit') return <PastSection s={s} update={update} y={y} />;
  if (id === 'loanStart') {
    const f = loanFields(s, update, () => undefined);
    return <div>{f.drawn}{f.repaid}<div class="mt-4">{f.holiday}</div>{f.holidayInterest}</div>;
  }
  const keys = IN_ROWS[id] ?? [];
  return <div class="grid gap-4">{groupsOf(rowsOf(s)).filter((g) => keys.includes(g[0].modeKey)).map((g) =>
    <FigureRow key={g[0].modeKey} s={s} group={g} years={y.years} update={update} bare />)}</div>;
}

/** The bank's other checks, each a part on its own: the step lays them out as cards; an assumption changed in place uses one. */
type CheckId = 'sales' | 'promoters' | 'audited' | 'cash';
const CHECKS: CheckId[] = ['sales', 'promoters', 'audited', 'cash'];
const C = N.pro.checks;
const filled = (xs: (string | undefined)[]) => xs.some((x) => !!x?.trim());

function LenderPart({ k, s, update, y, p, pre = '' }: { k: CheckId; s: State; update: Update; y: Years; p?: Preview; pre?: string }) {
  const l = s.lender ?? NO_LENDER, set = (f: (x: LenderText) => LenderText) => update((x) => ({ ...x, lender: f(x.lender ?? NO_LENDER) }));
  const at = (xs: string[], i: number, t: string) => { const n = [...xs]; n[i] = t; return n; };
  const cells = (key: 'sales' | 'promoters', name: string) => <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {y.years.map((fy, i) => <label key={fy} class="text-sm">{fy}<CellInput id={`${pre}fld-lender-${key}-${i}`} name={`${name} ${fy}`} decimal value={l[key][i] ?? ''} tidy={tidyAmount}
      onCommit={(t) => set((x) => ({ ...x, [key]: at(x[key], i, t) }))} /></label>)}
  </div>;
  // Owners' loans: asked yes or no first, so no row of empty boxes stands there for the usual answer, none.
  const [back, setBack] = useState(filled(l.promoters));
  if (k === 'sales') return s.modes.pbdit === 'years' ? cells('sales', 'Sales')
    : <TextField id={`${pre}fld-lender-sales`} label="This year’s sales" unit="₹" hint="They grow as the profit does." inputMode="decimal" value={l.sales[0] ?? ''}
      tidy={tidyAmount} said={notUnderstood(l.sales[0] ?? '', amountOf, '50,00,000 or 50 L')} onCommit={(t) => set((x) => ({ ...x, sales: [t] }))} />;
  if (k === 'promoters') return <div>
    <p data-testid="lender-promoters-why" class={HINT}>{LENDER.promoters.why}.</p>
    <div class="mt-3"><Pills id={`${pre}fld-lender-promoters-back`} legend={C.promoters.ask} value={back ? 'yes' : 'no'}
      options={[['no', C.promoters.no], ['yes', C.promoters.yes]]}
      onChange={(v) => { setBack(v === 'yes'); if (v === 'no' && filled(l.promoters)) set((x) => ({ ...x, promoters: [] })); }} /></div>
    {back && <><p class={`mt-3 ${HINT}`}>{C.promoters.byYear}</p>{cells('promoters', 'Owners’ loans paid back in')}</>}
  </div>;
  if (k === 'audited') {
    const aud = (key: keyof LenderText['audited'], label: string) => <TextField id={`${pre}fld-lender-audited-${key}`} label={label} unit="₹" inputMode="decimal" value={l.audited[key]} tidy={tidyAmount}
      onCommit={(t) => set((x) => ({ ...x, audited: { ...x.audited, [key]: t } }))} />;
    return <div>
      <p class={HINT}>{C.audited.when}</p>
      <div class="mt-2 grid gap-3 sm:grid-cols-2">
        {aud('sales', 'Sales')}{aud('pbdit', 'Profit before interest, depreciation and tax')}{aud('depreciation', 'Depreciation')}{aud('interest', 'Interest')}{aud('tax', 'Tax')}
      </div>
    </div>;
  }
  // Working capital from the last balance sheet (DSCR row C, point 7): three figures the borrower knows, worked by the engine.
  const byBooks = wcByOf(l) === 'books';
  const book = (key: keyof WcBooks) => <TextField id={`${pre}fld-lender-books-${key}`} label={WC_BOOKS_LABELS[key]} unit="₹" inputMode="decimal" value={l.books?.[key] ?? ''} tidy={tidyAmount}
    said={notUnderstood(l.books?.[key] ?? '', amountOf, '6,00,000 or 6 L')} onCommit={(t) => set((x) => ({ ...x, books: { ...x.books, [key]: t } }))} />;
  return <div>
    <p data-testid="lender-cash-why" class={HINT}>{LENDER.cashWhy}.</p>
    <div class="mt-3"><Pills id={`${pre}fld-lender-wc-by`} legend="Money tied up in stock and unpaid bills (working capital)" value={wcByOf(l)}
      options={[['books', 'From your last balance sheet'], ['pct', 'As a % of sales']]} onChange={(wcBy) => set((x) => ({ ...x, wcBy }))} /></div>
    {byBooks
      ? <div class="mt-2 grid gap-3 sm:grid-cols-3">{book('stock')}{book('debtors')}{book('creditors')}</div>
      : <div class="mt-2 grid gap-3 sm:grid-cols-2"><TextField id={`${pre}fld-lender-wc`} label="Working capital needed, % of sales" unit="%" hint="Stock and debtors less creditors, as a share of sales." inputMode="decimal" value={l.wcPct}
        onCommit={(t) => set((x) => ({ ...x, wcPct: t }))} said={notUnderstood(l.wcPct, numberOf, '20')} /></div>}
    {byBooks && p?.lender?.wcWorked && <p data-testid="lender-wc-worked" class="mt-2 text-sm text-ink-muted">{p.lender.wcWorked}</p>}
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <TextField id={`${pre}fld-lender-capex`} label="Spent each year replacing worn machines" unit="₹" hint="Replacement capex: the same every year; 0 if none." inputMode="decimal" value={l.capex} tidy={tidyAmount}
        onCommit={(t) => set((x) => ({ ...x, capex: t }))} />
    </div>
  </div>;
}

/**
 * The bank's other checks (Rahul, 21-11-2026: "it might confuse the user in to thinking, man I just completed entering all
 * the information, now what are they asking"): first that the DSCR is done and one may stop; then each check a closed
 * card, what it tells the bank in one line and whether it is added; its boxes only once opened. None changes the DSCR.
 */
function LenderSection({ s, update, y, p }: { s: State; update: Update; y: Years; p: Preview }) {
  return <Section id="lender" title={C.title}>
    <p data-testid="lender-done" class="mt-2 flex items-start gap-2 text-base font-medium text-ink"><Tick />{C.done}</p>
    <p class={`mt-1 ${HINT}`}>{C.lead}</p>
    <LenderChecks s={s} update={update} y={y} p={p} />
  </Section>;
}

/** The lender's four checks, each a fold that opens to its questions: in Professional mode's step, and in place under
 * "If things go worse" (`pre` keeps that copy's boxes their own ids; `open`: the check opened at first). */
function LenderChecks({ s, update, y, p, pre = '', open }: { s: State; update: Update; y: Years; p: Preview; pre?: string; open?: CheckId }) {
  const l = s.lender ?? NO_LENDER;
  const added: Record<CheckId, boolean> = {
    sales: filled(l.sales), promoters: filled(l.promoters), audited: filled(Object.values(l.audited)),
    cash: filled([l.wcPct, l.capex, ...Object.values(l.books ?? {})]),
  };
  const tests = LENDER.stress.map((t) => t.label.charAt(0).toLowerCase() + t.label.slice(1)).join(', and ');
  // In place, the checks lie flat on the panel's own ground, one under the other, rather than cards on a card.
  const x = pre ? '' : 'px-4';
  return <div class={pre ? 'divide-y divide-line' : 'mt-5 grid gap-2'}>
    {CHECKS.map((k) => <details key={k} id={`${pre}check-${k}`} data-testid={`${pre}check-${k}`} open={k === open} class={`check scroll-mt-4 ${pre ? '' : 'rounded-card bg-surface'}`}>
      <summary class={`flex min-h-14 cursor-pointer list-none items-center gap-3 ${x} py-3 [&::-webkit-details-marker]:hidden`}>
        <span class="min-w-0 flex-1">
          <span class="block font-semibold text-ink">{C[k].title}</span>
          <span class="block text-sm text-ink-muted">{k === 'sales' ? C.sales.what(tests) : C[k].what}</span>
        </span>
        <span data-testid={`${pre}check-${k}-state`} class={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${added[k] ? 'bg-ink text-canvas' : 'bg-ink/8 text-ink-muted'}`}>
          {added[k] ? C.added : k === 'promoters' ? C.stays : C.none}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="check-chev size-4 shrink-0 text-ink-muted"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </summary>
      <div class={`${pre ? 'pt-1' : 'border-t border-line pt-3'} ${x} pb-4`}><LenderPart k={k} s={s} update={update} y={y} p={p} pre={pre} /></div>
    </details>)}
  </div>;
}

/** "If things go worse", its questions opened in place under it (Rahul's sixth review, 22-11-2026, point 6: a tap never
 * moves the reader away from the block it is on), on the marigold edge of a change made in place. */
function LenderHere({ s, update, id }: { s: State; update: Update; id: string }) {
  const y = useMemo(() => yearsOf(s), [s]);
  const p = useMemo(() => withFrontNeeds(s, preview(s), y.years[0]), [s, y]);
  const top = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { focusBox(top.current?.querySelector<HTMLElement>('details[open] input'), { preventScroll: true }); }, []);
  return <div ref={top} id={id} data-testid="lender-here" role="group" aria-label={C.title} class="terms-edit mt-2 max-w-2xl py-1">
    <LenderChecks s={s} update={update} y={y} p={p} pre="worse-" open="sales" />
  </div>;
}

/** The statement to download: first what only the document needs, asked once; then the PDF, the Excel copy and the Word copy. */
/** The statement's missing facts, each a link to its box (UXR7, as on the CMA and the report). */
const DOC_LINK = docLink([['The borrower', 'fld-borrower'], ['The lender', 'fld-lender'], ['Prepared by', 'fld-preparedBy'],
  ['The address', 'fld-address'], ['The loan', 'fld-purpose'], ['The GSTIN', 'fld-gstin']]);
/** `example` (NEW1): the worked page's facts still the example's, listed as needed, and every file marked Example; `bare`, inside the page's own fold. */
export function DownloadSection({ s, p: page, update, example = [], bare }: { s: State; p: Preview; update: Update; example?: string[]; bare?: boolean }) {
  const p = example.length ? { ...page, needs: [...page.needs, ...example] } : page, marked = example.length > 0;
  const f = s.doc, set = (patch: Partial<DocFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  const english = (t = '') => (t.trim() && !printable(t) ? 'The document is in English: type this in English letters.' : undefined);
  const gstinSaid = f.gstin?.trim() && !gstinOf(f.gstin) ? 'A GSTIN has 15 letters and digits, as on the GST certificate.' : undefined;
  const own = docNeeds(f), provisional = allNeeds(s, p).length > 0, ready = !!p.statement && !p.blocked;
  const field = (id: keyof DocFacts, label: string, hint?: string) =>
    <TextField id={`fld-${id}`} label={label} hint={hint} value={f[id] ?? ''} onCommit={(t) => set({ [id]: t })}
      said={english(f[id]) ?? (id === 'gstin' ? gstinSaid : undefined)} invalid={!!english(f[id]) || (id === 'gstin' && !!gstinSaid)} />;
  // Before the statement shows figures the section is one line (UX8, review finding 9).
  const wait = <span data-testid="doc-wait">{p.blocked ? 'No document while the two computations disagree.' : SHARED.wait}</span>;
  if (!ready) return bare ? <div id="download"><p class={HINT}>{wait}</p></div> : <Folded id="download" title="Download the statement">{wait}</Folded>;
  // A plain element either way, never a component made here, so a field keeps its focus across a render.
  const body = <>
    <p class={`mt-2 ${HINT}`}>{SHARED.files}</p>
    {ready
      ? <div class="mt-5">
        <div class="grid gap-4 sm:grid-cols-2">
          {field('borrower', W.borrowerName, W.borrowerLike)}
          {field('lender', W.lender, SHARED.lender)}
          {field('preparedBy', W.preparedBy, SHARED.preparedBy)}
        </div>
        <details id="doc-more" class="mt-4">
          <summary class="flex min-h-11 cursor-pointer items-center rounded-card bg-surface px-4 py-3 font-medium text-link">{W.docMore}</summary>
          <div class="grid gap-4 pt-2 pb-4 sm:grid-cols-2">
            {field('address', 'Address', 'The business’s address.')}
            {field('purpose', 'Purpose of the loan', 'Like a new CNC machine.')}
            {field('gstin', 'GSTIN, if registered', '15 letters and digits, as on the GST certificate.')}
          </div>
        </details>
        <div class="mt-5">
        <p data-testid="doc-status" class={`${STATE} ${provisional ? 'text-warn' : 'text-ink'}`}>
          {!provisional && <Tick />}{docStatus(s, p)}
        </p>
        {provisional && <p class={HINT}>The document says so on every page and lists what is still needed{own.length ? ':' : '.'}</p>}
        {own.length > 0 && <ul data-testid="doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(DOC_LINK)}</ul>}
        <Downloads pre="" doc={(today) => statementDoc(s, p, today, marked)} name={(kind) => fileName(s, p, kind, marked)} />
        <InAppNote id="in-app" />
        </div>
      </div>
      : null}
  </>;
  return bare ? <div id="download">{body}</div> : <Section id="download" title="Download the statement">{body}</Section>;
}

/**
 * For professionals (NEW1, docs/WORKED-PAGE.md §4): everything the old page's More options held, whole: where the yearly
 * figures come from and how DSCR is worked out, the loan's every term or the years' own figures, the figures year by
 * year, the lender's levels and the lender's tests. Written into the same state the worked page reads. Laid out as
 * guided steps, one at a time (NEW1e, Rahul, 13-11-2026), in place of one long scroll and of NEW1d's track across.
 */
export function Professionals({ s, update, bar, lead, end, onStep }: {
  s: State; update: Update; bar?: ComponentChildren; lead?: ComponentChildren; end?: ComponentChildren; onStep?: (i: number, n: number) => void;
}) {
  const y = useMemo(() => yearsOf(s), [s]);
  const p = useMemo(() => withFrontNeeds(s, preview(s), y.years[0]), [s, y]);
  const rows = useMemo(() => rowsOf(s), [s]);
  const plan = s.source === 'plan', stop = N.pro.stops;
  const steps: Step[] = [{ id: 'how', name: stop.how, body: <Section id="how" title={N.pro.how}><Start s={s} update={update} /></Section> }];
  if (p.started) {
    steps.push(plan ? { id: 'loan', name: stop.loan, body: <Loan s={s} update={update} y={y} p={p} was={() => undefined} /> }
      : { id: 'years', name: stop.years, body: <YearsSection s={s} update={update} y={y} /> });
    steps.push({ id: 'figures', name: plan ? stop.business : stop.figures, body: <><Figures s={s} update={update} rows={rows} y={y} p={p} />
      {plan && <PastSection s={s} update={update} y={y} />}</> });
    steps.push({ id: 'target', name: stop.target, body: <TargetSection s={s} update={update} /> });
    if (plan) steps.push({ id: 'lender', name: stop.lender, body: <LenderSection s={s} update={update} y={y} p={p} /> });
  }
  return <Steps steps={steps} words={N.pro.steps} bar={bar} lead={lead} end={end} onStep={onStep} />;
}

const lineClass = (kind?: string) => kind === 'total' || kind === 'ratio'
  ? 'font-semibold text-ink' : 'text-ink';
/** The three lines the sum is about, cash available (A), debt service (B) and the DSCR, set on a light band. */
const keyLine = (l: Line) => l.id === 'available' || l.id === 'service' || l.id === 'dscr';

/**
 * The statement as the screen shows it (Rahul, 21-11-2026: "a more intuitive How it adds up … no repetitive
 * communication"): one sum read down, each subtotal from the lines above it. The section heads go (the subtotals
 * close each part); profit after tax is said once, not again where the cash part starts from it; and a line nil in
 * every year is left out, named once under the sum. Lines only chosen, never worked out: each figure is the engine's.
 * The downloaded statement keeps every line, as a CA lays it out.
 */
export function onScreen(st: StatementView): { lines: Line[]; nil: string[] } {
  const lines: Line[] = [], nil: string[] = [];
  const same = (a: Line, b: Line) => a.label.toLowerCase() === b.label.toLowerCase() && a.values.join('|') === b.values.join('|');
  for (const l of st.lines) {
    if (l.kind === 'head') continue;
    const last = lines[lines.length - 1];
    if (last && same(last, l)) continue;
    if (!l.kind && !l.id && l.n?.length && l.n.every((x) => x === 0) && (l.total?.n ?? 0) === 0) {
      const what = l.label.replace(/^(Less|Add): /, '').replace(/\s*\(.*\)$/, '');
      if (!nil.includes(what)) nil.push(what);
      continue;
    }
    lines.push(l);
  }
  return { lines, nil };
}

/** The DSCR statement, the same on every screen (Rahul's eighth review, point 1): one sum at a time, drawn, each year a turn
 * of the wheel away; a wide screen sets the bridge beside its lines and keeps the years side by side a tap away.
 * DSCR7, point 3: one year by year. The past years from the books come first, each marked actual and pro forma (D-POL-23:
 * the new loan's fullest twelve months added to its debt service); then the projected years and their Total. A swipe on
 * the card turns the wheel (point 4). `st` may be absent: the past years then read on their own (point 1). */
export function StatementTable({ st: whole, parts = {}, past }: { st?: StatementView; parts?: Record<string, string>; past?: PastView }) {
  const proj = whole ? { ...whole, lines: onScreen(whole).lines } : undefined, pst = past?.statement ? { ...past.statement, lines: onScreen(past.statement).lines } : undefined;
  const nil = [...new Set([...(whole ? onScreen(whole).nil : []), ...(past?.statement ? onScreen(past.statement).nil : [])])];
  const pf = past?.proForma, pastYears = pst?.years ?? [];
  const keys = [...pastYears, ...(proj?.years ?? []), ...(proj?.total ? ['total'] : [])];
  const [at, setAt] = useState<string | undefined>(undefined);
  const shown = at && keys.includes(at) ? at : proj?.total ? 'total' : keys[0];
  // The year swiped from (point 6): each bar on the card grows or shrinks from its width that year, the figures roll in
  // the way the swipe went.
  const moved = useRef({ now: shown, was: shown });
  if (moved.current.now !== shown) moved.current = { now: shown, was: moved.current.now };
  const was = moved.current.was, dir = keys.indexOf(shown) < keys.indexOf(was) ? 'back' : 'on';
  const swipe = useSwipe((by) => { const i = keys.indexOf(shown) + by; if (i >= 0 && i < keys.length) setAt(keys[i]); });
  if (!keys.length || (!proj && !pst)) return null;
  const sheetOf = (k: string) => (pastYears.includes(k) ? pst : proj);
  // A bar grows from where it stood only within one sheet; from a past year to a projected one it is drawn afresh.
  const nOf = (k: string, st: StatementView) => (l: Line) => (sheetOf(k) !== st ? undefined : k === 'total' ? l.total?.n : l.n?.[st.years.indexOf(k)]);
  const ratioOf = (st: StatementView | undefined, k: string) => { const l = st?.lines.find((x) => x.kind === 'ratio'); return k === 'total' ? l?.total?.text ?? '' : l?.values[st?.years.indexOf(k) ?? -1] ?? ''; };
  const tile = (k: string) => {
    if (!pastYears.includes(k)) return { r: ratioOf(proj, k), kind: k === 'total' ? undefined : W.yearKind.projected };
    const y = pf?.years[k];
    return y ? { r: y.proForma, kind: W.yearKind.proForma, sub: y.actual ? `${W.yearKind.actual} ${y.actual}` : undefined } : { r: ratioOf(pst, k), kind: W.yearKind.actual };
  };
  const P = W.proForma;
  // A sheet lying flat: only the answer's casts the shadow (UX8, D-UX-106).
  return <div data-testid="year-by-year" class="paper mt-8 rounded-card p-4 sm:p-6">
    <h3 class="font-semibold text-ink">{W.yearByYear}</h3>
    <p class={`mt-1 ${HINT}`}>{pst ? `${W.kindLead} ${W.sum}` : W.sum}</p>
    <div class="mt-3">
      {keys.length > 1 && <YearWheel keys={keys} shown={shown} pick={setAt} tile={tile} />}
      <div {...swipe}>
        {pst?.years.map((fy, i) => { const y = pf?.years[fy]; return <div key={fy} data-testid={`card-${fy}`} data-kind="past" data-card data-dir={dir} hidden={shown !== fy} class="mt-3">
          <p class={`mb-1 text-sm ${MUTED}`}>{[W.actualCard, !pst.counted[i] && 'Not counted', past?.parts[fy]].filter(Boolean).join(' · ')}</p>
          <YearCard st={pst} at={(l) => l.values[i] ?? ''} n={(l) => l.n?.[i]} was={nOf(was, pst)} />
          {y ? <div data-testid={`proforma-${fy}`} class="mt-4 rounded-card border border-line p-3 sm:p-4">
            <p class="text-sm font-semibold text-ink">{P.head}</p>
            <dl class="mt-2 grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1 text-sm tabular-nums">
              <dt class="text-ink-muted">{P.available}</dt><dd class="text-right text-ink">{y.available}</dd>
              <dt class="text-ink-muted">{P.service}</dt><dd class="text-right text-ink">{y.service}</dd>
              <dt class="text-ink-muted">{P.added}<span class={`block text-xs ${MUTED}`}>{pf && P.parts(pf.interest, pf.principal)}</span></dt><dd class="text-right text-ink">{pf?.yearly}</dd>
              <dt class="border-t border-line pt-1 font-medium text-ink">{P.with}</dt><dd class="border-t border-line pt-1 text-right font-medium text-ink">{y.serviceWith}</dd>
              <dt class="font-semibold text-ink">{P.dscr}</dt><dd data-line="proforma" class="figure text-right text-xl text-ink">{y.proForma}</dd>
            </dl>
            {y.actual && <p class={`mt-2 text-xs ${MUTED}`}>{P.actual(y.actual)}</p>}
          </div> : past?.proFormaNeeds && <p data-testid={`proforma-needs-${fy}`} class={`mt-3 ${HINT}`}>{past.proFormaNeeds}</p>}
        </div>; })}
        {proj?.years.map((fy, i) => <div key={fy} data-testid={`card-${fy}`} data-kind="projected" data-card data-dir={dir} hidden={shown !== fy} class="mt-3">
          <p class={`mb-1 text-sm ${MUTED}`}>{[pst && 'Projected', !proj.counted[i] && 'Not counted', parts[fy]].filter(Boolean).join(' · ')}</p>
          <YearCard st={proj} at={(l) => l.values[i] ?? ''} n={(l) => l.n?.[i]} was={nOf(was, proj)} />
        </div>)}
        {proj?.total && <div data-testid="card-total" data-card data-dir={dir} hidden={shown !== 'total'} class="mt-3">
          <p class={`mb-1 text-sm ${MUTED}`}>{proj.total.sub ? `All the ${proj.total.sub}` : W.allYears}</p>
          <YearCard st={proj} at={(l) => l.total?.text ?? ''} n={(l) => l.total?.n} was={nOf(was, proj)} />
        </div>}
      </div>
    </div>
    {/* The years side by side, as a project report sets them out: on a wide screen only, closed, for the reader who wants
        the whole grid; the drawn sum above is the same on every screen (Rahul's eighth review, point 1). */}
    <details data-testid="dscr-grid" class="group mt-4 max-sm:hidden">
      <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" class="text-ink-muted transition-transform group-open:rotate-90">›</span>{W.sideBySide}
      </summary>
      {pst && <Grid st={pst} parts={past?.parts ?? {}} pre="past-" pf={pf} />}
      {proj && <Grid st={proj} parts={parts} pre="" />}
    </details>
    {nil.length > 0 && <p data-testid="dscr-nil" class={`mt-3 ${HINT}`}>{W.nil(nil)}</p>}
  </div>;
}

/** One sheet's years side by side; the past years' sheet ends with its pro forma lines. */
function Grid({ st, parts, pre, pf }: { st: StatementView; parts: Record<string, string>; pre: string; pf?: ProFormaView }) {
  const extra = pf ? [{ label: W.proForma.added, v: (fy: string) => (pf.years[fy] ? pf.yearly : ''), id: 'proforma-added' },
    { label: W.proForma.with, v: (fy: string) => pf.years[fy]?.serviceWith ?? '', id: 'proforma-service' },
    { label: W.proForma.dscr, v: (fy: string) => pf.years[fy]?.proForma ?? '', id: 'proforma-dscr', ratio: true }] : [];
  return <div class="mt-2 overflow-x-auto">
    <table data-testid={`${pre}dscr-statement`} class="w-full border-collapse text-sm">
      <thead>
        <tr class="border-b border-line">
          <th scope="col" class="py-2 pr-3 text-left font-medium text-ink-muted"><span class="sr-only">Line</span>{pre && <span class="text-ink">{W.yearKind.actual} · {W.yearKind.proForma}</span>}</th>
          {st.years.map((fy, i) => <th key={fy} scope="col" class="px-2 py-2 text-right align-bottom font-medium text-ink-muted">
            {fy}{!st.counted[i] && <span class={`block text-xs font-normal ${MUTED}`}>not counted</span>}
            {parts[fy] && <span data-testid={`${pre}part-${fy}`} class={`block text-xs font-normal ${MUTED}`}>{parts[fy]}</span>}
          </th>)}
          {st.total && <th scope="col" class="px-2 py-2 text-right align-bottom font-semibold text-ink">
            Total{st.total.sub && <span class={`block text-xs font-normal ${MUTED}`}>{st.total.sub}</span>}
          </th>}
        </tr>
      </thead>
      <tbody>
        {st.lines.map((l, j) => <tr key={j} class={`border-b border-line ${l.kind ? 'border-t border-t-ink/25' : ''} ${keyLine(l) ? 'bg-ink/4' : ''}`}>
            <th scope="row" class={`py-1.5 pr-3 pl-1 text-left font-normal ${lineClass(l.kind)}`}>{l.label}</th>
            {l.values.map((v, i) => <td key={i} data-testid={l.id ? `${pre}${l.id}-${st.years[i]}` : undefined}
              class={`px-2 py-1.5 text-right tabular-nums ${!st.counted[i] && l.kind === 'ratio' ? `font-semibold ${MUTED}` : lineClass(l.kind)}`}>{v}</td>)}
            {st.total && <td data-testid={l.id ? `${pre}${l.id}-total` : undefined} class={`px-2 py-1.5 text-right font-semibold tabular-nums ${lineClass(l.kind)}`}>{l.total?.text ?? ''}</td>}
          </tr>)}
        {extra.map((x) => <tr key={x.id} class={`border-b border-line ${x.ratio ? 'bg-ink/4' : ''}`}>
          <th scope="row" class={`py-1.5 pr-3 pl-1 text-left ${x.ratio ? 'font-semibold text-ink' : 'font-normal text-ink'}`}>{x.label}</th>
          {st.years.map((fy) => <td key={fy} data-testid={`${x.id}-${fy}`} class={`px-2 py-1.5 text-right tabular-nums ${x.ratio ? 'font-semibold text-ink' : ''}`}>{x.v(fy)}</td>)}
        </tr>)}
      </tbody>
    </table>
  </div>;
}

/**
 * The years on a phone as a wheel (Rahul, 21-11-2026, point 6: "scroll with haptics for the year and the details
 * below change"): a strip of year tiles that snaps one to the middle; the tile in the middle is the year shown below,
 * with a short buzz as each one lands where the phone can (3 ms: a notch lighter than the 4 it was, Rahul's sixth review, point 5). Each tile carries its DSCR, so the strip reads at a glance.
 * A tap, or the arrow keys, brings a year to the middle too.
 */
type Tile = { r: string; kind?: string; sub?: string };
function YearWheel({ keys, shown, pick, tile }: { keys: string[]; shown: string; pick: (k: string) => void; tile: (k: string) => Tile }) {
  const strip = useRef<HTMLDivElement>(null), now = useRef(shown), aim = useRef<string | undefined>(undefined), until = useRef(0), centred = useRef(shown);
  now.current = shown;
  const centre = (k: string, smooth: boolean) => {
    const el = strip.current, tile = el?.querySelector<HTMLElement>(`[data-key="${k}"]`);
    if (!el || !tile) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: tile.offsetLeft + tile.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth && !still ? 'smooth' : 'auto' });
  };
  useEffect(() => { centre(shown, false); }, []);
  // A year picked from the card (a swipe on it, DSCR7 point 4) brings its tile to the middle, so the two stay in step.
  useEffect(() => {
    if (centred.current === shown) return;
    centred.current = shown; aim.current = shown; until.current = Date.now() + 900;
    centre(shown, true);
  }, [shown]);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let frame = 0;
    const land = () => {
      frame = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = now.current, gap = Infinity;
      el.querySelectorAll<HTMLElement>('[data-key]').forEach((t) => {
        const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid);
        if (d < gap) { gap = d; best = t.dataset.key ?? best; }
      });
      if (aim.current) { if (best !== aim.current && Date.now() < until.current) return; aim.current = undefined; }
      if (best !== now.current) { now.current = best; centred.current = best; pick(best); try { navigator.vibrate?.(3); } catch { /* no buzz here */ } }
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(land); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const go = (k: string) => {
    aim.current = k; centred.current = k;
    until.current = Date.now() + 900;
    pick(k);
    centre(k, true);
  };
  const step = (by: number) => { const i = keys.indexOf(shown) + by; if (i >= 0 && i < keys.length) go(keys[i]); };
  return <div class="relative">
    <span aria-hidden="true" class="absolute top-0 left-1/2 z-10 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-ink" />
    <div ref={strip} role="group" aria-label={W.showSum} data-testid="year-wheel"
      onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } }}
      class="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-[calc(50%-3.25rem)] pt-3 pb-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent)] [&::-webkit-scrollbar]:hidden">
      {keys.map((k) => {
        const on = shown === k, t = tile(k);
        return <button key={k} type="button" data-key={k} data-testid={`year-${k}`} data-kind={t.kind} aria-pressed={on} onClick={() => go(k)}
          class={`flex w-26 shrink-0 snap-center flex-col items-center rounded-card px-2 py-2 transition-colors ${on ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink'}`}>
          <span class={`text-xs tabular-nums ${on ? 'font-semibold' : ''}`}>{k === 'total' ? W.allYearsShort : k}</span>
          <span class={`figure mt-0.5 text-xl leading-none tabular-nums ${on ? '' : 'text-ink-muted'}`}>{t.r || '·'}</span>
          {t.kind && <span class={`mt-1 text-[0.6875rem] leading-tight ${on ? '' : 'text-ink-muted'}`}>{t.kind}</span>}
          {t.sub && <span class={`text-[0.6875rem] leading-tight tabular-nums ${on ? '' : 'text-ink-muted'}`}>{t.sub}</span>}
        </button>;
      })}
    </div>
    <p aria-hidden="true" class={`mt-1 text-center text-xs ${MUTED}`}><span class="pointer-fine:hidden">{W.swipe}</span><span class="hidden pointer-fine:inline">{W.pick}</span></p>
  </div>;
}

/**
 * One year of the sum on a phone, drawn as a bridge (Rahul's sixth review, 22-11-2026, point 5, card a): the profit as
 * a column, each bite off it and each piece added back as a step down or up from where the last one ended, the cash
 * available (A) a column from nought, and beside it the debt service (B) stacked from its parts; the DSCR large on top,
 * and under the bridge the lines of the sum as a receipt. As the wheel turns, each column grows or shrinks from where it
 * stood in the year left behind and each figure rolls in from the side the swipe came from (global.css, "Year card").
 * Only the engine's figures are shown, never one between; the columns' places alone are worked out here.
 */
/** True on a screen 1024 px and wider, kept up to date as the window changes. */
function useWide(): boolean {
  const q = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(q), on = () => setWide(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

function YearCard({ st, at, n, was }: { st: StatementView; at: (l: Line) => string; n: (l: Line) => number | undefined; was: (l: Line) => number | undefined }) {
  const ai = st.lines.findIndex((l) => l.id === 'available'), bi = st.lines.findIndex((l) => l.id === 'service');
  const A = st.lines[ai], B = st.lines[bi], ratio = st.lines.find((l) => l.kind === 'ratio');
  const before = ai > 0 ? st.lines.slice(0, ai).filter((l) => !l.kind) : [], dues = bi > ai ? st.lines.slice(ai + 1, bi).filter((l) => !l.kind) : [];
  // Like steps share a column, so a long statement still reads on a phone: every interest one bite, depreciation and
  // the other non-cash charges one, and what is added back after the tax one column (named for its line when it is one kind).
  const sign = (l: Line) => (/^Less: /.test(l.label) ? '− ' : /^Add: /.test(l.label) ? '+ ' : '');
  const name = (l: Line) => {
    const w = l.label.replace(/^(Less|Add): /, '').replace(/\s*\(.*\)$/, '');
    return /^profit before interest/i.test(w) ? 'Profit' : /interest/i.test(w) ? 'Interest' : /^tax/i.test(w) ? 'Tax'
      : /non-cash|depreciation/i.test(w) ? 'Non-cash' : /new asset/i.test(w) ? 'New asset' : w.charAt(0).toUpperCase() + w.slice(1);
  };
  const groups: { label: string; lines: Line[]; cut: boolean; back: boolean }[] = [];
  let cutSeen = false;
  for (const l of before) {
    const label = sign(l) + name(l), cut = sign(l) === '− ', back = cutSeen && sign(l) === '+ ', last = groups[groups.length - 1];
    cutSeen ||= cut;
    if (last && last.label === label) last.lines.push(l);
    else if (last && back && last.back) { last.lines.push(l); last.label = `+ ${W.cardBack}`; }
    else groups.push({ label, lines: [l], cut, back });
  }
  // Each column as the rupees it runs between: a plain line from nought, a "Less" down from where the last one ended,
  // an "Add" up from it; a loss takes a column below the line. The dues stack from nought.
  const cols = (f: (l: Line) => number | undefined) => {
    let run = 0;
    const steps = groups.map((g) => {
      const x = g.lines.reduce((a, l) => a + (f(l) ?? 0), 0), from = sign(g.lines[0]) ? run : 0;
      run = g.cut ? from - x : from + x;
      return { from, to: run, cut: g.cut };
    });
    let d = 0;
    const parts = dues.map((l) => { const from = d; d += f(l) ?? 0; return { from, to: d }; });
    const ends = [0, ...steps.flatMap((x) => [x.from, x.to]), A ? f(A) ?? 0 : 0, ...parts.map((x) => x.to)];
    return { steps, a: A ? f(A) ?? 0 : 0, parts, lo: Math.min(...ends), hi: Math.max(...ends, 1) };
  };
  const now = cols(n), then = cols((l) => was(l) ?? n(l));
  // A wide screen has the room (point 1 of the eighth review, "adapt it to the desktop"): a taller bridge beside its lines.
  const H = useWide() ? 240 : 150;
  const place = (from: number, to: number, c: { lo: number; hi: number }) => {
    const y = (v: number) => ((v - c.lo) / (c.hi - c.lo)) * H;
    return { b: `${y(Math.min(from, to))}px`, h: `${Math.abs(y(to) - y(from))}px` };
  };
  const bar = (key: string | number, x: { from: number; to: number }, x0: { from: number; to: number } | undefined, cls: string, i: number) => {
    const p = place(x.from, x.to, now), p0 = x0 ? place(x0.from, x0.to, then) : p;
    return <span key={key} data-vmorph class={`absolute inset-x-[3px] min-h-px ${cls}`} style={{ '--h': p.h, '--h0': p0.h, '--b': p.b, '--b0': p0.b, height: p.h, bottom: p.b, '--i': i }} />;
  };
  const col = (key: string, label: string, body: ComponentChildren, whole = false) => <div key={key} class="flex min-w-min flex-1 flex-col items-center">
    <div class="relative w-full" style={{ height: `${H}px` }}>{body}</div>
    <span class={`mt-1.5 w-full text-center text-[0.68rem] leading-tight break-words ${whole ? 'text-ink' : 'line-clamp-3 text-ink-muted'}`}>{label}</span>
  </div>;
  const roll = (t: string, i: number) => <span class="inline-flex overflow-hidden align-bottom"><span data-roll style={{ '--i': i }}>{t}</span></span>;
  const zero = `${((0 - now.lo) / (now.hi - now.lo)) * H}px`;
  const amounts = st.lines.filter((l) => l.kind !== 'ratio');
  return <div data-aura class="rounded-card border border-line bg-surface px-3 pt-3 pb-2 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-10 lg:px-6 lg:pt-5 lg:pb-4">
    <div>
    <div class="flex items-end justify-between gap-3 px-1">
      {A && B && <p class={`text-sm leading-snug ${MUTED}`}>{W.cardCash} <span class="text-ink tabular-nums">{roll(at(A), 1)}</span><br />{W.cardDue} <span class="text-ink tabular-nums">{roll(at(B), 2)}</span></p>}
      {ratio && <div class="ml-auto text-right">
        <span class={`block text-xs ${MUTED}`}>DSCR</span>
        <span data-line="dscr" class="figure block text-[2.5rem] leading-none text-ink">{roll(at(ratio), 0)}</span>
      </div>}
    </div>
    {A && B && <div aria-hidden="true" class="relative mt-4 flex items-start gap-0.5 px-0.5">
      <span class="absolute inset-x-0 h-px bg-ink/25" style={{ top: `calc(${H}px - ${zero})` }} />
      {now.steps.map((x, i) => col(`s${i}`, groups[i].label, bar(i, x, then.steps[i],
        `rounded-[3px] ${x.cut ? 'bg-[repeating-linear-gradient(135deg,var(--ink)_0_1.5px,transparent_1.5px_4px)] opacity-55' : i === 0 ? 'bg-ink/45' : 'bg-ink/30'}`, i)))}
      {col('A', W.cardCashCol, bar('A', { from: 0, to: now.a }, { from: 0, to: then.a }, 'rounded-[3px] bg-ink', now.steps.length), true)}
      {col('B', W.cardDueCol, now.parts.map((x, i) => bar(i, x, then.parts[i],
        `${i === 0 ? 'rounded-b-[3px] bg-marigold/60' : 'bg-marigold'} ${i === now.parts.length - 1 ? 'rounded-t-[3px]' : ''}`, now.steps.length + 1 + i)), true)}
    </div>}
    </div>
    <dl class="mt-3 text-sm lg:mt-0 lg:self-end">
      {amounts.map((l, j) => <div key={j} class={`flex items-baseline justify-between gap-3 py-1 ${l.kind ? 'border-t border-ink/15 font-semibold text-ink' : MUTED}`}>
        <dt class="min-w-0">{l.label}</dt>
        <dd data-line={l.id} class="whitespace-nowrap text-ink tabular-nums">{roll(at(l), j + 3)}</dd>
      </div>)}
    </dl>
  </div>;
}

export { Schedule };
