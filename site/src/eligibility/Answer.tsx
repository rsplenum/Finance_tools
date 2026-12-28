/**
 * The eligibility's answer step under the cockpit: the loan wanted in its plans, how the loan is repaid and each other way
 * to repay it. Until the case stands (a box still open), and for the loans with no cockpit (a no-cost EMI), it says the
 * figure so far, what limits it and what is still needed. Every figure is the engine's; it words them and adds nothing.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { castWithTotal } from '../../../engine/cast';
import { PENSION_KEEP, TAKE_HOME, TIERS, askedPlans, atRate, fyLabel, waysFor, wayRows, type EligInput, type Eligibility, type Question, type WayFact, type WayId } from '../../../engine/eligibility';
import { checkAtRate, type checkedEligibility } from '../../../engine/eligibility-check';
import { rs } from '../../../engine/util';
import { BUTTON, LINK, LINK_BUTTON } from '../fields';
import { IN_RUPEES, inScale, scaleOf, whole as inWhole } from '../money';
import { rangeFill } from '../range';
import { AmountBars } from '../worked/Example';
import { Outline } from '../worked/Outline';
import { Stop, TellUs } from '../worked/Stop';
import { Headline, chars } from '../worked/answer/Headline';
import { STOP } from '../worked/stop-words';
import { AskedPlansTable, WayList, WayPicture, emiWords, mapLine, rowName } from './Ways';
import { ELIG_STUCK, NO_INCOME_LINE, WAY_HOW, WAY_NAME, bulletNotes, endsLine, loanName, missingShown, noRoomLine, noTenureLine, nothingLine, pct, repayPlan, span, tierTurn } from './words';

const NEED: Record<WayFact, string> = { stepPct: 'Enter the rise a year', downPct: 'Enter the fall a year', balloonPct: 'Enter the share paid at the end', lump: 'Enter the sum you will have' };
// EL-29 (Rahul, 08-12-2026: proportions, spacing and panels from one system, Vercel's, in our own fonts and colours): a block
// of the answer is titled at 20/28 px and set off by one hairline and 32 px above and below, never a box in a box.
const H3 = 'font-display text-xl leading-7 font-semibold text-ink text-balance';
const SEC = 'mt-8 border-t border-line pt-8';
const sign = (n: number, f: (n: number) => string) => `${n >= 0 ? '+' : '−'}${f(Math.abs(n))}`;

/** What is paid a month, period by period, each EMI a bar to one scale (EL-22, Rahul: "Find another intuitive to display
 * this barrage of text"): the engine's EMIs and months as they are; the bar's length only draws the EMI. */
function EmiSteps({ steps }: { steps: { emi: number; months: number }[] }) {
  const top = Math.max(...steps.map((s) => s.emi));
  return <table data-testid="elig-emi-steps" class="mt-4 w-full text-sm">
    <thead><tr class="text-ink-muted"><th scope="col" class="pb-1 text-left font-normal">EMI a month</th><th scope="col" class="w-full"><span class="sr-only">Drawn to one scale</span></th><th scope="col" class="pb-1 text-right font-normal">For</th></tr></thead>
    <tbody>{steps.map((s, k) => <tr key={k}>
      <td class="py-1 pr-3 text-right font-semibold num text-ink">{rs(s.emi)}</td>
      <td class="w-full py-1" aria-hidden="true"><span class="block h-1.5 rounded-full bg-ink/40" style={{ width: `${Math.max(2, (s.emi / top) * 100)}%` }} /></td>
      <td class="whitespace-nowrap py-1 pl-3 text-right text-ink-muted">{span(s.months)}</td>
    </tr>)}</tbody>
  </table>;
}

/** EL-28 points 2 and 3 (Rahul, 08-12-2026: "include the calculation of FOIR or ask for how much the bank wants to reserve
 * for take home pay"): the first month an EMI falls, from the income counted to what is left, each figure the engine's;
 * the take-home said with its rule, the FOIR it comes to, and the box to give the lender's own. */
function MonthWalk({ e, loan, onTakeHome }: { e: Eligibility; loan?: string; onTakeHome?: () => void }) {
  const s = e.split!;
  const kept = s.keepBy === 'own' ? 'As you set it'
    : s.keepBy === 'pct' ? `${TAKE_HOME.pct}% of the income counted, under ${rs(TAKE_HOME.upToYear)} a year`
    : s.keepBy === 'most' ? `Maximum take-home kept, for income over ${rs(TAKE_HOME.upToYear)} a year`
    : s.keepBy === 'pension' ? PENSION_KEEP.shown : 'Share of the rent kept back';
  const rows: [string, number, string, string?][] = [
    ['In-hand income', s.income, 'bg-ink/10'],
    [loan === 'lrd' ? 'Less the rent kept back' : 'Less your take-home', s.keep, 'bg-ink/25', kept],
    ...(s.running > 0 ? [['Less existing EMIs', s.running, 'bg-ink/45'] as [string, number, string]] : []),
    ['Less the new EMI', s.emi, 'bg-marigold'],
    ['Left over', s.left, 'bg-transparent border border-edge'],
  ];
  return <section data-testid="elig-month" class={SEC} aria-labelledby="elig-month-h">
    <h3 id="elig-month-h" class={H3}>Your monthly income after this loan</h3>
    <dl class="mt-3 grid max-w-md grid-cols-[1fr_auto] gap-x-6 text-sm">
      {rows.map(([t, n, tone, note], k) => <div key={t} class={`col-span-2 grid grid-cols-subgrid py-1.5 ${k ? 'border-t border-line' : ''}`}>
        <dt class="text-ink"><span aria-hidden="true" class={`mr-2 inline-block size-2.5 rounded-sm align-middle ${tone}`} />{t}{note && <span class="block pl-[1.125rem] text-ink-muted text-pretty">{note}</span>}</dt>
        <dd class={`text-right num ${k === 0 ? 'font-semibold text-ink' : 'text-ink'}`}>{k && k < rows.length - 1 ? '− ' : ''}{rs(n)}</dd></div>)}
    </dl>
    {e.foir !== undefined && <p data-testid="elig-foir" class="mt-3 max-w-prose text-ink text-pretty">FOIR <b class="font-semibold num">{pct(e.foir, 2)}</b>: the EMIs, running and new, take this share of the income counted.</p>}
    {e.foir !== undefined && onTakeHome && <button type="button" data-testid="elig-take-home" class={`mt-3 ${LINK_BUTTON}`} onClick={onTakeHome}>Change the take-home</button>}
  </section>;
}

/** Under the limits' bars, wherever they stand. */
const LIMITS_UNIT = 'Each is one limit on the loan. The lowest sets the maximum loan.';

export interface AnswerProps {
  input: EligInput; e?: ReturnType<typeof checkedEligibility>; many: number; all: Question[];
  /** The case stands and its cockpit is above: the figure, its limits and what a rate does are said there and in the notepad. */
  whole: boolean;
  /** Boxes still to fill, and the first of them. */
  open: number; first?: Question;
  openQ: (q: Question) => void; goTerms: () => void; edit: (fn: (I: EligInput) => void) => void;
}

export function Answer({ input, e, many, all, whole, open, first: firstOpen, openQ: openBox, goTerms, edit }: AnswerProps) {
  const [rate, setRate] = useState<number>();
  const loan = loanName(input.loan), main = e?.main ? e.ways[e.main] : undefined, prov = !!e && (e.provisional || open > 0);
  const openQ = (id: string) => { const q = all.find((z) => z.id === id); if (q) openBox(q); }, goOpen = () => { if (firstOpen) openBox(firstOpen); };
  /** A way picked (ELIG8, EL-14 point 2): it becomes the answer in place; the focus stays on the list. */
  const pickWay = (r: { pick: number | WayId }) => edit((I) => { I.repay = r.pick; });
  const r0 = input.ratePct, r = rate !== undefined && r0 !== undefined && Math.abs(rate - r0) <= 3.0001 ? rate : r0;
  const at = !whole && e && main && r !== undefined ? atRate(input, e, r) : undefined, atOk = !!(at && e && checkAtRate(input, e, at).ok);
  // The loan asked, its plans judged, and the one that what matters most picks (Rahul, 08-12-2026: the answer follows it).
  const plans = e ? askedPlans(e, input.matters) : undefined, pick = plans && plans.plans.length > 1 && input.matters && input.matters !== 'loan' ? plans.pick : undefined;
  const chips = (e?.missing.length ?? 0) > 0 && <ul data-testid="elig-missing" class="mt-3 flex flex-wrap gap-2">
    {e!.missing.map((m) => <li key={m} class="rounded-full border border-edge bg-field px-3 py-1 text-sm text-ink">{missingShown(m, input.loan)}</li>)}</ul>;
  // The engine stopped with no question left open (EDGE1, UX-49.1): said where the loan would show, with the box most likely to settle it.
  const stuck = () => <Stop testid="elig-stop" q="Loan eligibility" blocked={ELIG_STUCK} contact={false}
    fixes={[{ label: STOP.change(firstOpen ? 'the next answer' : 'the new loan'), go: (ev) => { ev.preventDefault(); (firstOpen ? goOpen : goTerms)(); } }]} />;
  if (!input.loan) return <div data-testid="elig-empty"><p class="text-sm text-ink-muted">The answer</p>
    <p class="mt-2 font-display text-xl text-ink text-balance">Pick a loan: the answer appears here as you type.</p>
    <Outline shape="limit" says="The maximum loan and what limits it, the surplus for the EMI tier by tier, and each repayment option." /></div>;
  if (!e) return firstOpen ? <p class="text-ink-muted">Keep going: the answer shows once there is enough.</p> : stuck();
  // EL-28 point 1: never a dead end. The check failing is ours, not the borrower's: said so, with what they can do now.
  if (!e.check.ok) return <div data-testid="elig-withheld"><p class="text-sm text-ink-muted">The answer</p>
    <p class="mt-2 font-display text-xl text-ink text-balance">We calculate every figure twice, and this time the two did not agree.</p>
    <p class="mt-2 max-w-prose text-pretty text-ink-muted">So no loan figure is shown rather than a wrong one. Your answers are all kept. Check the tenure and the rate in “The new loan”: a common mistake is entering months as years.</p>
    <button type="button" class={`mt-4 ${BUTTON}`} onClick={goTerms}>Check the new loan</button></div>;
  if (e.dscr) return <div data-testid="elig-dscr"><p class="text-sm text-ink-muted">A business’s loan</p>
    <p class="mt-2 font-display text-xl text-ink text-balance">A loan for a business is sized by what the business earns against what it repays: its DSCR.</p>
    <a href="/dscr/" class={`mt-3 ${LINK}`}>Calculate the DSCR</a></div>;
  if (input.loan === 'nce') return <NoCost e={e} chips={chips} />;
  if (!main && !chips && !e.noRoom && !e.noTenure && !e.nothingCounts && !e.noIncome) return stuck();
  if (!main) return <div data-testid="elig-notyet">
    <p class="text-sm text-ink-muted">The answer</p>
    <p data-testid={e.noRoom ? 'elig-noroom' : e.noTenure ? 'elig-notenure' : e.nothingCounts ? 'elig-nothing' : e.noIncome ? 'elig-noincome' : undefined} class="mt-2 text-ink text-pretty">
      {e.noRoom ? noRoomLine(e, 'page') : e.noTenure ? noTenureLine(e) : e.nothingCounts ? nothingLine(e, 'page') : e.noIncome ? NO_INCOME_LINE : 'It shows once an income, its details and the rate are entered. Still needed:'}</p>
    {chips}
  </div>;
  // What counts is drawn over the loan's own months (EL-29): an income lasting past the last EMI counts every month, never "to month 311" of a 300-month loan.
  const cap = e.cap;
  const rows = wayRows(e), mainRow = rows.find((x) => x.main);
  const limits = [
    { key: 'income', label: 'Loan your income supports', n: e.limit === 'property' ? e.carries ?? main.largest : main.largest, main: e.limit !== 'property', testid: 'elig-limit-income' },
    ...(cap ? [{ key: 'cap', label: `Limit from the property: ${cap.sets === 'rbi' ? `RBI’s ${cap.rbi!.pct}% of ${rs(cap.cost)}` : `${100 - cap.marginPct}% of ${rs(cap.cost)}`}`, n: cap.amount, main: e.limit === 'property', testid: 'elig-limit-cap' }] : []),
    ...(e.wanted ? [{ key: 'wanted', label: 'Loan required', n: e.wanted.amount, testid: 'elig-limit-wanted' }] : []),
  ].map((b) => ({ ...b, text: rs(b.n) }));
  const ways = waysFor(input.loan).filter((id) => e.ways[id] || e.needs[id]);
  const asks = (id: string) => all.some((q) => q.id === id);
  const other = e.wanted && !e.wanted.fits ? rows.find((x) => !x.main && x.way.largest >= e.wanted!.amount) : undefined;
  const needs = ways.filter((id) => !e.ways[id] && e.needs[id]);
  const gap = whole || !e.wanted || e.wanted.fits ? [] : [
    ...(other ? [{ id: 'way', label: `${rowName(other)}: ${rs(other.way.largest)}`, go: () => pickWay(other) }] : []),
    ...(e.horizon?.sets === 'asked' && asks('years') ? [{ id: 'years', label: 'A longer tenure', go: () => openQ('years') }] : []),
    ...(many < 4 && asks('joint') ? [{ id: 'joint', label: 'Another applicant’s income', go: () => openQ('joint') }] : []),
    ...(input.anyRunning && asks('anyRunning') ? [{ id: 'running', label: 'A running loan closed first', go: () => openQ('anyRunning') }] : []),
    ...(asks('wanted') ? [{ id: 'wanted', label: 'A smaller loan in mind', go: () => openQ('wanted') }] : []),
  ];
  // A way in steps, each step one EMI (tiers, or part repaid at retirement: the ways `emiWords` reads step by step):
  // drawn as bars (EL-22); any other way says its first and last EMI.
  const stepped = main.tiers.length > 1 && (!!main.retire || main.id === 'tiered' || main.id === 'ends');
  return <>
    {/* In the DSCR's headline type (UX-19.4): what it is, muted, then the loan as the large word. */}
    {pick && !whole ? <>
      <Headline level={3} answered q={<>{prov && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 text-[0.8em] font-medium text-warn">Provisional</span>}The {loan} you want, {input.matters === 'interest' ? 'at the least interest' : 'at the lowest first EMI'}</>}>
        <b data-fig data-testid="elig-asked" class="num" style={chars(rs(e.wanted!.amount))}>{rs(e.wanted!.amount)}</b></Headline>
      {/* EL-22 (Rahul: "this barrage of text"): what is paid, period by period, as bars; then two facts, each named. */}
      <EmiSteps steps={pick.tiers ? pick.tiers.map((t) => ({ emi: t.emi, months: t.to - t.from + 1 })) : [{ emi: pick.first, months: pick.months }]} />
      <dl data-testid="elig-asked-line" class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt class="text-ink-muted">Interest rate</dt><dd class="text-right num text-ink">{input.ratePct}%</dd>
        <dt class="text-ink-muted">Total interest</dt><dd class="text-right num text-ink">{rs(pick.interest)}</dd>
      </dl>
      {pick.most && <p data-testid="elig-asked-most" class="mt-1 text-right text-sm font-medium text-warn">This plan costs the most interest.</p>}
      {/* COPY2 (P0-05): where the property caps the loan, the capped figure is the property's, and the income's own is said beside it. */}
      <p class="mt-3 text-sm text-ink-muted">{e.limit === 'property'
        ? <>The property allows up to <b data-testid="elig-largest" class="font-semibold num text-ink">{rs(main.largest)}</b>; your income supports up to <span class="num">{rs(e.carries ?? main.largest)}</span>.</>
        : <>Your income supports up to <b data-testid="elig-largest" class="font-semibold num text-ink">{rs(main.largest)}</b>.</>}</p>
    </> : whole ? null : <Headline level={3} answered q={<>{prov && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 text-[0.8em] font-medium text-warn">Provisional</span>}Maximum {loan}</>}>
      <b data-fig data-testid="elig-largest" class="num" style={chars(rs(main.largest))}>{rs(main.largest)}</b></Headline>}
    {/* EL-28 point 15: one line under the figure; the steps are drawn once, under "How you repay it". */}
    {!pick && !whole && <p data-testid="elig-largest-line" class="mt-3 text-ink-muted text-pretty">
      {(() => { const at = `at ${input.ratePct}% interest`, hold = e.hold ? `, repaid after ${span(e.hold)} to possession` : '';
        return stepped ? `First EMI ${rs(main.tiers[0].first)} a month ${at}, over ${span(main.instalments)}${hold}; ${main.retire ? 'it changes at retirement, once part of the loan is repaid' : tierTurn(main)}.`
          : main.first === main.last ? `An EMI of ${rs(main.first)} a month ${at}, for ${span(main.instalments)}${hold}.` : `An EMI of ${rs(main.first)} a month at first and ${rs(main.last)} at the end, ${at}, over ${span(main.instalments)}${hold}.`; })()}</p>}
    {e.provisional && <><p class="mt-3 text-sm text-ink-muted">It leaves out:</p>{chips}</>}
    {open > 0 && <p class="mt-3 text-sm text-ink-muted">So far: <button type="button" data-testid="elig-open" class={LINK} onClick={goOpen}>{open === 1 ? '1 box' : `${open} boxes`} still to fill</button></p>}

    {!whole && <><div class="mt-8"><AmountBars short unit={LIMITS_UNIT} rows={limits} /></div>
    <p data-testid="elig-say" class="mt-4 text-ink text-pretty">
      {e.limit === 'property' ? 'The limit is the property: your income alone would support more.' : cap ? 'The limit is your income: the property would allow more.' : 'The limit is your income.'}
      {e.wanted && (e.wanted.fits ? (pick ? ` The ${rs(e.wanted.amount)} you want fits.` : ` The ${rs(e.wanted.amount)} you want fits, at an EMI of ${rs(e.wanted.emi)}.`)
        : ` The ${rs(e.wanted.amount)} you want needs an EMI of ${rs(e.wanted.emi)}: ${rs(e.wanted.incomeNeeded)} a month of income counted, ${rs(e.wanted.more)} more than now.${e.wanted.overCap ? ' It is over the property’s limit too.' : ''}`)}
</p></>}
    {/* Short of the loan wanted with a figure still provisional: the questions whose answers can close the gap. */}
    {gap.length > 0 && <div data-testid="elig-gap" class="mt-6"><p class="text-sm font-medium text-ink">Ways to reach {rs(e.wanted!.amount)}</p>
      <ul class="mt-2 flex flex-wrap gap-2">{gap.map((g) => <li key={g.id}><button type="button" data-testid={`elig-gap-${g.id}`} class={BUTTON} onClick={g.go}>{g.label}</button></li>)}</ul></div>}
    {/* The loan wanted in the tiers, the schedule's presets (UX-22.10): the lowest first EMI and the least interest. */}
    {plans && plans.plans.length > 1 && <AskedPlansTable amount={e.wanted!.amount} plans={plans.plans} pick={plans.pick} matters={input.matters} onMatters={(m) => edit((I) => { I.matters = m; })} h3={H3} />}


    {!whole && e.split && <MonthWalk e={e} loan={input.loan} onTakeHome={asks('takeHome') ? () => openQ('takeHome') : undefined} />}

    {/* A with B's cost line (ELIG8, EL-14): one list, a tap makes the way the answer; the headline, the picture and the
        paper follow. Then D, the map, where there are three ways or more. */}

    {/* C (ELIG8, EL-14): the answer's way drawn large, what it pays a month against the room, and against one EMI. */}
    <section class={SEC} aria-labelledby="elig-room-h">
      <h3 id="elig-room-h" tabIndex={-1} class={H3}>{pick ? 'Repayment of the maximum loan' : 'Repayment of the eligible loan'}<span class="font-sans text-base font-normal text-ink-muted"> · {mainRow ? rowName(mainRow) : WAY_NAME[main.id]}</span></h3>
      {main.retire && <p data-testid="elig-retire-line" class="mt-1 text-sm text-ink text-pretty">At retirement, month {main.retire.month}, {rs(main.retire.balance)} is left. Repaid then: {rs(main.retire.prepaid)}{main.retire.lump > 0 ? ` = ${rs(main.retire.fromBenefits)} from the retirement benefits + ${rs(main.retire.lump)}, the commuted pension’s lump sum` : ' from the retirement benefits'}{input.benefits ? (main.retire.byBenefits ? ', all they allow' : '') : ', so check they cover it'}; then {rs(main.tiers[1].first)} a month from the pension.</p>}
      {bulletNotes(main, e).map((t) => <p key={t} data-testid="elig-bullets-note" class="mt-1 text-sm text-bad text-pretty">{t}.</p>)}
      <div class="mt-4">{mainRow && <WayPicture r={mainRow} rows={rows} plan={repayPlan(main, e, many, 'page')} />}</div>
    </section>
    {(rows.length > 1 || needs.length > 0) && <section class={SEC} aria-labelledby="elig-ways-h">
      <h3 id="elig-ways-h" class={H3}>Repayment options</h3>
      <p class="mt-1 text-sm text-ink-muted text-pretty">Tap one to use it{input.repay === undefined && e.counts ? `; till then, tiers when they add ${TIERS.mainFromPct}% or more` : ''}.</p>
      {rows.length > 1 && <WayList rows={rows} onPick={pickWay} note={(x) => (x.id === 'ends' && e.ends ? endsLine(e) : undefined)} />}
      {needs.length > 0 && <ul class="mt-3 grid gap-2 sm:grid-cols-2">{needs.map((id) => { const need = e.needs[id]; return <li key={id} data-way={id}><button type="button" data-testid="elig-way-need" onClick={() => need && openQ(need)}
        class="flex h-full w-full flex-col items-start justify-start rounded-card border border-dashed border-line bg-field px-4 py-3 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
        <span class="block font-medium text-ink">{WAY_NAME[id]}</span>
        <span class="mt-1 block text-sm text-ink-muted text-pretty">{WAY_HOW[id]}.</span>
        <span class="mt-2 block text-sm font-medium text-link"><span aria-hidden="true">+ </span>{need ? NEED[need] : ''}</span></button></li>; })}</ul>}
      {/* The loan against its interest was drawn three ways, bars, cards and a scatter (UX-32 §4, POL4): the list above
          draws each way; its one line of what to weigh stays, the scatter goes. */}
      {rows.length > 2 && <p data-testid="elig-map-line" class="mt-3 text-sm text-ink text-pretty">{mapLine(rows)}</p>}
    </section>}

    {!whole && r0 !== undefined && r !== undefined && <section data-testid="elig-rate-card" class={SEC} aria-labelledby="elig-rate-h">
      <h3 id="elig-rate-h" class={H3}>Maximum {loan} if the rate moves</h3>
      <div class="mt-3 flex items-baseline justify-between gap-3">
        <label for="elig-rate" class="text-ink">Rate of interest</label>
        <output for="elig-rate" data-testid="elig-rate-value" class="text-lg font-semibold num text-ink">{r.toFixed(2)}%</output>
      </div>
      <input id="elig-rate" data-testid="elig-rate" type="range" min={Math.max(0, r0 - 3)} max={r0 + 3} step="0.05" value={r} style={rangeFill(r, Math.max(0, r0 - 3), r0 + 3)}
        aria-valuetext={`${r.toFixed(2)}% a year${r === r0 ? ', the rate given' : ''}`} onInput={(ev) => setRate(Math.round(Number(ev.currentTarget.value) * 100) / 100)}
        class="mt-2 h-11 w-full cursor-pointer accent-[var(--ink)] [--range:var(--ink)]" />
      <p aria-hidden="true" class="flex justify-between text-sm text-ink-muted num"><span>{Math.max(0, r0 - 3).toFixed(2)}%</span><span>{r0.toFixed(2)}% given</span><span>{(r0 + 3).toFixed(2)}%</span></p>
      <div data-testid="elig-rate-out" aria-live="polite" class="mt-4">
        {!at ? <p class="text-ink-muted">No loan at this rate.</p>
          : !atOk ? <><p data-testid="elig-rate-withheld" class="text-bad">Not shown: the two independent calculations do not agree at this rate.</p><TellUs class="mt-1 text-sm text-ink" /></>
          : <>
            {/* At the rate given the figure is the answer's, said once above (UX-32 §4, POL4): the card names it and
                shows a figure of its own once the rate moves. */}
            {r === r0 ? <p data-testid="elig-rate-given" class="text-ink-muted text-pretty">Move the rate to see the maximum loan change.</p> : <>
            <p class="text-sm text-ink-muted">Maximum {loan} at {r.toFixed(2)}%</p>
            <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><span data-testid="elig-rate-largest" class="text-[2rem] leading-none font-semibold num text-ink">{rs(at.largest)}</span>
              <span data-testid="elig-rate-change" class="font-medium num text-ink-muted">{sign(at.change, rs)}</span></p>
            {at.limit === 'property' && <p class="mt-1 text-sm text-ink-muted">The property is the limit.</p>}
            {/* At the rate given, its EMI and interest are the answer's, said above (EL-29): shown only once the rate moves. */}
            <dl class="mt-4 grid grid-cols-2 gap-x-4 text-sm">
              <div><dt class="text-ink-muted">EMI</dt><dd data-testid="elig-rate-emi" class="font-medium num text-ink">{at.at.ways[at.way] ? emiWords(at.at.ways[at.way]!) : rs(at.first)}</dd></div>
              <div><dt class="text-ink-muted">Total interest</dt><dd data-testid="elig-rate-interest" class="font-medium num text-ink">{inScale(at.interest, scaleOf(main.largest))}{r !== r0 && <span class="block font-normal text-ink-muted">{sign(at.interestChange, (n) => inScale(n, scaleOf(n)))}</span>}</dd></div>
            </dl></>}
          </>}
      </div>
    </section>}

      {e.loans?.some((l) => l.interest) && <p data-testid="elig-loans-note" class="mt-8 max-w-prose text-sm text-ink-muted text-pretty">
        {e.loans.filter((l) => l.interest).map((l) => `Running loan ${l.k + 1}: ${rs(Math.round(l.interest!.added))} of interest in ${fyLabel(l.interest!.fyEnd)} added back to the profit; its EMI of ${rs(l.counted)} comes off the room for ${l.monthsLeft} more months.`).join(' ')}</p>}

  </>;
}

function NoCost({ e, chips }: { e: Eligibility; chips?: ComponentChildren }) {
  const n = e.noCost;
  if (!n || n.cost === undefined) return <div data-testid="elig-nce"><p class="text-sm text-ink-muted">No-cost EMI</p>
    <p class="mt-2 font-display text-xl text-ink text-balance">{n ? `${rs(n.emi)} a month for ${n.months} months. Its real cost shows once the rest is in.` : 'The real cost shows once the price and the months are entered.'}</p>{chips}</div>;
  return <div data-testid="elig-nce">
    <p class="text-sm text-ink-muted">No-cost EMI</p>
    <p data-testid="elig-nce-emi" class="mt-1 text-figure leading-none text-ink num">{rs(n.emi)}<span class="text-base text-ink-muted"> a month</span></p>
    <p class="mt-3 text-ink-muted">For {n.months} months · it costs you <b class="font-medium text-ink">{rs(n.cost)}</b> more than the price</p>
    <p class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
      <span>Price {rs(n.price)}</span>
      {n.card && <span>GST on the interest {rs(n.gst)}</span>}
      <span>Fee {rs(n.fee)}</span></p>
    <p class="mt-4 text-ink text-pretty">Loan = price {rs(n.price)} − {rs(n.discount)} the seller takes off to pay the lender’s interest = {rs(n.loan)}. {n.card ? `On a credit card, GST of ${n.gstPct}% falls on each month’s interest.` : 'Not on a card: no GST on the interest.'} With the fee, it costs {pct(n.ratePct!, 2)} a year.</p>
    {n.rows && <><h3 class={`mt-8 ${H3}`}>Each month</h3>
      {(() => {
        // Whole rupees, the unit once in the head, and a ruled total (POL3): each column cast (engine/cast.ts), so the months add to it.
        const rows = n.rows!, i = castWithTotal(rows.map((x) => x.interest)), g = castWithTotal(rows.map((x) => x.gst)), pd = castWithTotal(rows.map((x) => x.paid));
        const td = 'py-1.5 text-right num';
        return <table data-testid="elig-nce-rows" class="mt-2 w-full text-sm"><caption class="pb-1 text-right text-xs text-ink-muted">{IN_RUPEES}</caption><thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Month</th><th class="py-1 text-right font-normal">Interest</th><th class="py-1 text-right font-normal">GST</th><th class="py-1 text-right font-normal">Paid</th></tr></thead>
          <tbody>{rows.map((x, k) => <tr key={x.k} class="border-t border-line"><td class="py-1.5">{x.k}</td><td class={td}>{inWhole(i.parts[k])}</td><td class={td}>{inWhole(g.parts[k])}</td><td class={td}>{inWhole(pd.parts[k])}</td></tr>)}</tbody>
          <tfoot><tr data-testid="elig-nce-total" class="border-t-2 border-ink font-semibold text-ink"><th scope="row" class="py-1.5 text-left">Total</th><td class={td}>{inWhole(i.total)}</td><td class={td}>{inWhole(g.total)}</td><td class={td}>{inWhole(pd.total)}</td></tr></tfoot></table>;
      })()}</>}
  </div>;
}
