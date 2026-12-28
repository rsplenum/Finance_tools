/**
 * The two questions answered on cards, not in one box (Rahul, 21-11-2026, points 9, 11 and 14): each term loan already
 * running on its own card, as read off its statement, and the new loan's month drawn, holiday and repayment. Each loan is
 * drawn on a line of months (taken or drawn, the holiday hatched, the instalments, today) and said back as the engine
 * reads its terms, to check against the statement. Months are picked, never typed. Figures: the engine's, by way of worked.ts.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useCentred, useSwipe } from '../worked/swipe';
import { monthsFrom } from '../../../engine/loan';
import { rs } from '../../../engine/util';
import { MAIN, QUIET } from '../worked/parts';
import { keepYears } from '../fields';
import { senseAt, type Sense } from '../sense';
import { amountOf, loanRead, monthShort, yearsOf, type State } from './model';
import { termWords } from './rounds';
import {
  aheadLoss, aheadOf, aheadProblems, aheadRead, booksBase, booksOf, booksProblems, cardHoliday, cardProblems, cardRead, estimateFy, money, NEW_CARD, repaymentOf,
  repaymentProblems, SIZING_KEYS, sizingOf, sizingProblems, sizingYears, writeRepayment, writeYears, yearsAnswerOf, yearsProblems,
  type AheadAnswer, type AheadField, type BooksAnswer, type BooksField, type CardField, type LoanCard, type Repayment, type RepaymentAnswer, type SizingAnswer,
  type SizingField, type SizingKey, type YearsAnswer,
} from './worked';
import { inLakhs } from '../desk/inputs';
import { N } from './words';

const L = N.loans, R = N.repay;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BOX = 'min-h-12 w-full min-w-0 rounded-control border bg-field text-lg font-semibold text-ink num outline-none focus:border-focus focus:ring-2 focus:ring-focus';
const edge = (bad?: string) => (bad ? 'border-bad' : 'border-edge');
/** What a figure typed so far says at its box (EDGE2): wrong in red with the box, a check in amber that never blocks. */
const wrongOf = (bad: string | undefined, live?: Sense) => bad ?? (live?.level === 'wrong' ? live.text : undefined);
const Said = ({ id, bad, read, live }: { id: string; bad?: string; read?: string; live?: Sense }) => {
  const said = wrongOf(bad, live), check = !said && live?.level === 'check' ? live.text : undefined;
  return <p id={id} aria-live="polite" data-sense={!bad && live && (said || check) ? live.level : undefined}
    class={`min-h-5 text-sm text-pretty ${said ? 'font-medium text-bad' : check ? 'text-warn' : 'text-ink-muted'}`}>{said ?? check ?? read ?? ''}</p>;
};

/** A month picked as a month and a year, so nothing typed can be misread; empty until both are picked. */
function MonthPick({ id, label, value, from, to, bad, onChange }: { id: string; label: string; value: string; from: number; to: number; bad?: string; onChange: (v: string) => void }) {
  const [m, setM] = useState(value.slice(5, 7)), [y, setY] = useState(value.slice(0, 4));
  useEffect(() => { if (value) { setM(value.slice(5, 7)); setY(value.slice(0, 4)); } }, [value]);
  const set = (mm: string, yy: string) => { setM(mm); setY(yy); onChange(mm && yy ? `${yy}-${mm}` : ''); };
  const v = Number(value.slice(0, 4)) || 0, years: number[] = [];
  for (let k = Math.max(to, v); k >= Math.min(from, v || from); k--) years.push(k);
  const sel = `${BOX} ${edge(bad)} appearance-none px-3 text-base`;
  return <fieldset class="grid min-w-0 gap-1" aria-describedby={`${id}-said`}>
    <legend class="mb-1 text-sm font-medium text-ink">{label}</legend>
    <div class="grid grid-cols-[1fr_1.2fr] gap-2">
      <select id={`${id}-m`} data-testid={`${id}-m`} aria-label={`${label}, ${L.month}`} aria-invalid={!!bad} class={sel} value={m}
        onChange={(e) => set((e.currentTarget as HTMLSelectElement).value, y)}>
        <option value="">{L.month}</option>{MONTHS.map((n, i) => <option key={n} value={String(i + 1).padStart(2, '0')}>{n}</option>)}
      </select>
      <select id={`${id}-y`} data-testid={`${id}-y`} aria-label={`${label}, ${L.year}`} aria-invalid={!!bad} class={sel} value={y}
        onChange={(e) => set(m, (e.currentTarget as HTMLSelectElement).value)}>
        <option value="">{L.year}</option>{years.map((k) => <option key={k} value={String(k)}>{k}</option>)}
      </select>
    </div>
    <Said id={`${id}-said`} bad={bad} />
  </fieldset>;
}

/** One answer picked from a few, as chips. */
function Chips<T extends string>({ id, label, value, options, bad, onPick }: { id: string; label: string; value?: T; options: [T, string][]; bad?: string; onPick: (v: T) => void }) {
  return <div class="grid gap-1.5">
    <p id={`${id}-l`} class="text-sm font-medium text-ink">{label}</p>
    <div role="radiogroup" aria-labelledby={`${id}-l`} aria-describedby={`${id}-said`} class="flex flex-wrap gap-2">
      {options.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={value === v} data-testid={`${id}-${v}`} onClick={() => onPick(v)}
        class={`min-h-11 rounded-full border px-4 text-base ${value === v ? 'border-ink bg-ink font-semibold text-canvas' : `${bad ? 'border-bad' : 'border-edge'} bg-field text-ink hover:bg-ink/6`}`}>{t}</button>)}
    </div>
    {bad && <Said id={`${id}-said`} bad={bad} />}
  </div>;
}

/** A figure in a box: rupees before it or a unit after; what it reads as, or what is wrong, under it. */
function Figure({ id, label, value, unit, bad, read, onInput }: { id: string; label: string; value: string; unit: '₹' | '%'; bad?: string; read?: string; onInput: (v: string) => void }) {
  const live = senseAt(id, value, undefined, unit), wrong = wrongOf(bad, live);
  return <div class="grid min-w-0 gap-1">
    <label for={id} class="text-sm font-medium text-ink">{label}</label>
    <div class="relative">
      <span aria-hidden="true" class={`pointer-events-none absolute inset-y-0 flex items-center text-lg text-ink-muted ${unit === '₹' ? 'left-3' : 'right-3'}`}>{unit}</span>
      <input id={id} data-testid={id} type="text" autoComplete="off" value={value} aria-invalid={!!wrong} aria-describedby={`${id}-said`}
        onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)} class={`${BOX} ${edge(wrong)} ${unit === '₹' ? 'pr-3 pl-9' : 'pr-9 pl-3'}`} />
    </div>
    <Said id={`${id}-said`} bad={bad} read={read} live={live} />
  </div>;
}

/**
 * A loan on a line of months: the dot when it is taken or drawn, the holiday hatched, the instalments from the first to
 * the last (those paid in grey, those left marked), and today. The words beside it say the same for a screen reader.
 */
function Timeline({ start, first, last, now, names }: { start: string; first: string; last: string; now?: string; names: readonly [string, string, string] }) {
  const span = Math.max(1, monthsFrom(start, last)), x = (m: string) => Math.min(100, Math.max(0, (monthsFrom(start, m) / span) * 100));
  const f = x(first), on = now !== undefined && monthsFrom(start, now) >= 0 && monthsFrom(now, last) >= 0, t = on ? x(now!) : f;
  const hatch = { backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)' };
  const mid = f > 22 && f < 78;
  return <div aria-hidden="true" data-testid="timeline" class="grid gap-1.5 pt-6 text-ink">
    <div class="relative mx-1.5 h-4">
      {f > 0 && <span class="absolute inset-y-0 left-0 opacity-45" style={{ width: `${f}%`, ...hatch }} />}
      {t > f && <span class="absolute inset-y-0 bg-ink/25" style={{ left: `${f}%`, width: `${t - f}%` }} />}
      <span class="ask-mark absolute inset-y-0 rounded-r-[3px]" style={{ left: `${t}%`, right: 0 }} />
      <span class="absolute top-1/2 left-0 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-canvas" />
      {on && <span class="absolute -top-6 -bottom-1 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${t}%` }}>
        <span class={`absolute top-0 text-xs font-semibold whitespace-nowrap ${t > 75 ? 'right-1.5' : 'left-1.5'}`}>{L.today}</span></span>}
    </div>
    <div class="relative h-9 text-xs leading-tight text-ink-muted num">
      <span class="absolute left-0"><b class="block font-medium text-ink">{names[0]}</b>{monthShort(start)}</span>
      {mid && <span class="absolute -translate-x-1/2 text-center" style={{ left: `${f}%` }}><b class="block font-medium text-ink">{names[1]}</b>{monthShort(first)}</span>}
      <span class="absolute right-0 text-right"><b class="block font-medium text-ink">{names[2]}</b>{monthShort(last)}</span>
    </div>
  </div>;
}

const read$ = (t: string) => { const n = amountOf(t); return n !== undefined && n > 0 ? inLakhs(n) : undefined; };

/** Whole months, with a step down and up: the holiday, on a card or for the new loan. */
function Stepper({ id, label, value, bad, less, more, unit, onChange }: { id: string; label: string; value: string; bad?: string; less: string; more: string; unit: string; onChange: (v: string) => void }) {
  const h = Number(value) || 0, step = (d: number) => onChange(String(Math.max(0, h + d))), live = senseAt(id, value), wrong = wrongOf(bad, live);
  const round = 'inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-edge bg-field text-2xl text-ink hover:bg-ink/6 disabled:opacity-40';
  return <div class="grid min-w-0 gap-1">
    <label for={id} class="text-sm font-medium text-ink">{label}</label>
    <div class="flex items-center gap-2">
      <button type="button" data-testid={`${id}-less`} aria-label={less} disabled={h <= 0} onClick={() => step(-1)} class={round}>−</button>
      <input id={id} data-testid={id} type="text" inputMode="numeric" autoComplete="off" value={value} placeholder="0" aria-invalid={!!wrong} aria-describedby={`${id}-said`}
        onInput={(e) => onChange((e.currentTarget as HTMLInputElement).value)} class={`${BOX} ${edge(wrong)} w-20 px-3 text-center`} />
      <button type="button" data-testid={`${id}-more`} aria-label={more} onClick={() => step(1)} class={round}>+</button>
      <span class="text-base text-ink-muted">{unit}</span>
    </div>
    <Said id={`${id}-said`} bad={bad} live={live} />
  </div>;
}

/** Whole months typed in a box: the tenure of a running loan. */
function Months({ id, label, value, bad, onInput }: { id: string; label: string; value: string; bad?: string; onInput: (v: string) => void }) {
  const live = senseAt(id, value), wrong = wrongOf(bad, live);
  return <div class="grid min-w-0 gap-1">
    <label for={id} class="text-sm font-medium text-ink">{label}</label>
    <div class="relative">
      <input id={id} data-testid={id} type="text" inputMode="numeric" autoComplete="off" value={value} aria-invalid={!!wrong} aria-describedby={`${id}-said`}
        onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)} class={`${BOX} ${edge(wrong)} pr-20 pl-3`} />
      <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-ink-muted">{L.months}</span>
    </div>
    <Said id={`${id}-said`} bad={bad} live={live} />
  </div>;
}

/** One running loan's card, at its minimum (point 13): amount, rate, month taken, tenure and holiday; the engine works
 * out the instalments and the balance today. Its problems show once Next has been tried. */
function Card({ i, c, now, tried, set, remove }: { i: number; c: LoanCard; now: string; tried: boolean; set: (p: Partial<LoanCard>) => void; remove: () => void }) {
  const problems = tried ? cardProblems(c, now) : [], bad = (f: CardField) => problems.find((p) => p.at === f)?.text;
  const read = cardRead(c, now), hol = cardHoliday(c), y = Number(now.slice(0, 4)), id = `loan-${i}`;
  const [other, setOther] = useState(!!c.repayment);
  return <section data-card={i} data-testid={id} aria-labelledby={`${id}-h`} class="grid gap-3 rounded-card border border-line bg-field px-4 py-3">
    <div class="-my-1 flex items-center justify-between gap-3">
      <h2 id={`${id}-h`} class="text-sub font-semibold text-ink">{L.card(i + 1)}</h2>
      <button type="button" data-testid={`${id}-remove`} class={QUIET} onClick={remove}>{L.remove}</button>
    </div>
    <div class="grid grid-cols-[1.4fr_1fr] gap-3">
      <Figure id={`${id}-amount`} label={L.amount} unit="₹" value={c.amount} bad={bad('amount')} read={read$(c.amount)} onInput={(v) => set({ amount: v })} />
      <Figure id={`${id}-rate`} label={L.rate} unit="%" value={c.rate} bad={bad('rate')} onInput={(v) => set({ rate: v })} />
    </div>
    <MonthPick id={`${id}-taken`} label={L.taken} value={c.taken} from={y - 30} to={y} bad={bad('taken')} onChange={(v) => set({ taken: v })} />
    <div class="grid gap-3 sm:grid-cols-2">
      <Months id={`${id}-tenure`} label={L.tenure} value={c.tenure} bad={bad('tenure')} onInput={(v) => set({ tenure: v })} />
      <Stepper id={`${id}-holiday`} label={L.holiday} value={c.holiday} bad={bad('holiday')} less={R.less} more={R.more} unit={L.months} onChange={(v) => set({ holiday: v })} />
    </div>
    {hol > 0 && <Chips id={`${id}-interest`} label={L.holidayInterest} value={c.holidayInterest} bad={bad('holidayInterest')}
      onPick={(v) => set({ holidayInterest: v })} options={[['paid', L.paid], ['added', L.added]]} />}
    {other
      ? <Chips id={`${id}-repayment`} label={L.repayment} value={c.repayment ?? 'emi'} bad={bad('repayment')} onPick={(v) => set({ repayment: v })}
        options={(['emi', 'monthly', 'quarterly'] as const).map((k) => [k, L.ways[k]])} />
      : <p class="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">{L.assumed}
        <button type="button" data-testid={`${id}-other`} class="inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12" onClick={() => setOther(true)}>{L.other}</button></p>}
    {bad('card') && <p class="text-sm font-medium text-bad">{bad('card')}</p>}
    {read && <>
      <Timeline start={c.taken} first={read.first} last={read.last} now={now} names={L.tl} />
      <div data-testid={`${id}-read`} class="grid gap-0.5 border-t border-line pt-3">
        <p class="text-base font-semibold text-ink">{read.style === 'emi' ? L.emi(rs(read.instalment), read.quarterly) : L.principal(rs(read.instalment), read.quarterly)}
          <span class="font-normal text-ink-muted"> · {L.left(read.left, read.total)} · {L.balance(rs(read.balance))}</span></p>
        <p class="text-sm text-ink-muted">{L.check}</p>
      </div>
    </>}
  </section>;
}
/** The term loans already running: none, or a card for each. */
export function LoansAsk({ cards: given, now, label, onDone, tid = 'ask-next', bare = false }: { cards: LoanCard[]; now: string; label: string; tid?: string; bare?: boolean; onDone: (cards: LoanCard[]) => void }) {
  const [cards, setCards] = useState<LoanCard[]>(given), [keys, setKeys] = useState(() => given.map((_, i) => i)), [tried, setTried] = useState(false);
  const root = useRef<HTMLDivElement>(null), next = useRef(given.length);
  const set = (i: number, patch: Partial<LoanCard>) => setCards((cs) => cs.map((c, k) => (k === i ? { ...c, ...patch } : c)));
  const add = () => {
    setCards((cs) => [...cs, { ...NEW_CARD }]); setKeys((ks) => [...ks, next.current++]); setTried(false);
    requestAnimationFrame(() => root.current?.querySelector('[data-card]:last-of-type')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };
  const remove = (i: number) => { setCards((cs) => cs.filter((_, k) => k !== i)); setKeys((ks) => ks.filter((_, k) => k !== i)); };
  const done = () => {
    const bad = cards.findIndex((c) => cardProblems(c, now).length);
    if (bad < 0) { onDone(cards); return; }
    setTried(true);
    requestAnimationFrame(() => root.current?.querySelector(`[data-card="${bad}"] [aria-invalid="true"], [data-card="${bad}"] .text-bad`)?.scrollIntoView({ block: 'center' }));
  };
  return <div ref={root} data-testid="loans" class="grid gap-4">
    {cards.map((c, i) => <Card key={keys[i]} i={i} c={c} now={now} tried={tried} set={(p) => set(i, p)} remove={() => remove(i)} />)}
    <div class="flex flex-wrap items-center gap-3">
      {cards.length ? <>
        <button type="button" data-testid={tid} data-save hidden={bare} class={MAIN} onClick={done}>{label}</button>
        <button type="button" data-testid="loans-add" class={QUIET} onClick={add}>{L.addAnother}</button>
      </> : <>
        <button type="button" data-testid="loans-add" class={MAIN} onClick={add}>{L.add}</button>
        <button type="button" data-testid="ask-none" class={QUIET} onClick={() => onDone([])}>{L.none}</button>
      </>}
    </div>
  </div>;
}

/** Over how many years, the holiday inside them and its interest (point 12): the holiday asked here, in Simple mode too. */
export function YearsAsk({ s, now, mine, label, onDone, tid = 'ask-next', bare = false }: { s: State; now: string; mine: boolean; label: string; tid?: string; bare?: boolean; onDone: (a: YearsAnswer) => void }) {
  const [a, setA] = useState<YearsAnswer>(() => yearsAnswerOf(s, mine)), [tried, setTried] = useState(false);
  const problems = yearsProblems(a), bad = (f: keyof YearsAnswer) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const h = Number(a.holiday) || 0, n = Number(a.years), yLive = senseAt('years-in', a.years), yWrong = wrongOf(bad('years'), yLive);
  const drawn = /^\d{4}-\d{2}$/.test(s.loan.disbursed) ? s.loan.disbursed : now;
  const laid = problems.length ? undefined : yearsOf(writeYears({ ...s, loan: { ...s.loan, disbursed: drawn } }, a));
  const done = () => { if (problems.length) { setTried(true); return; } onDone(a); };
  return <div data-testid="years" class="grid gap-4">
    <div class="grid gap-3 rounded-card border border-line bg-field px-4 py-3">
      <div class="grid min-w-0 gap-1">
        <label for="years-in" class="text-sm font-medium text-ink">{R.years}</label>
        <input id="years-in" data-testid="years-in" type="text" inputMode="decimal" autoComplete="off" value={a.years} aria-invalid={!!yWrong} aria-describedby="years-in-said"
          onInput={(e) => setA({ ...a, years: (e.currentTarget as HTMLInputElement).value })} class={`${BOX} ${edge(yWrong)} max-w-40 px-3`} />
        <Said id="years-in-said" bad={bad('years')} live={yLive} read={n > 0 ? R.yearsRead(termWords(Math.round(n * 12))) : undefined} />
      </div>
      <Stepper id="repay-holiday" label={R.holiday} value={a.holiday} bad={bad('holiday')} less={R.less} more={R.more} unit={R.months} onChange={(v) => setA({ ...a, holiday: v })} />
      {h > 0 && <Chips id="repay-interest" label={R.holidayInterest} value={a.holidayInterest} bad={bad('holidayInterest')}
        onPick={(v) => setA({ ...a, holidayInterest: v })} options={[['paid', R.paid], ['added', R.added]]} />}
      {laid?.firstInstalment && laid.lastInstalment && <>
        <Timeline start={drawn} first={laid.firstInstalment} last={laid.lastInstalment} names={R.tl} />
        <p data-testid="years-read" class="border-t border-line pt-3 text-base text-ink">{keepYears(loanRead(laid))}</p>
      </>}
    </div>
    <div hidden={bare}><button type="button" data-testid={tid} data-save class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}

/** The new loan: the month drawn and how it is repaid; drawn on its line of months as the engine lays it. */
export function RepayAsk({ s, now, mine, label, onDone, tid = 'ask-next', bare = false }: { s: State; now: string; mine: boolean; label: string; tid?: string; bare?: boolean; onDone: (a: RepaymentAnswer) => void }) {
  const [a, setA] = useState<RepaymentAnswer>(() => {
    const was = repaymentOf(s);
    // Asked afresh, how it is repaid is picked, not taken from the example; the month starts at this one.
    return { disbursed: was.disbursed || now, ...(mine && was.repayment ? { repayment: was.repayment } : {}) };
  });
  const [tried, setTried] = useState(false);
  const problems = repaymentProblems(a), bad = (f: keyof RepaymentAnswer) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const y = Number(now.slice(0, 4));
  const ways: [Repayment, string][] = (['emi', 'monthly', 'quarterly', ...(s.loan.repayment === 'stepped' ? ['stepped'] as const : [])] as Repayment[]).map((k) => [k, R.ways[k]]);
  const laid = problems.length ? undefined : yearsOf(writeRepayment(s, a));
  const done = () => { if (problems.length) { setTried(true); return; } onDone(a); };
  return <div data-testid="repay" class="grid gap-4">
    <div class="grid gap-3 rounded-card border border-line bg-field px-4 py-3">
      <MonthPick id="repay-drawn" label={R.drawn} value={a.disbursed} from={y - 1} to={y + 5} bad={bad('disbursed')} onChange={(v) => setA({ ...a, disbursed: v })} />
      <Chips id="repay-how" label={R.how} value={a.repayment} options={ways} bad={bad('repayment')} onPick={(v) => setA({ ...a, repayment: v })} />
      {laid?.firstInstalment && laid.lastInstalment && <>
        <Timeline start={a.disbursed} first={laid.firstInstalment} last={laid.lastInstalment} names={R.tl} />
        <p data-testid="repay-read" class="border-t border-line pt-3 text-base text-ink">{keepYears(loanRead(laid))}</p>
      </>}
    </div>
    <div hidden={bare}><button type="button" data-testid={tid} data-save class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}

/** Size the loan on the last three audited years (point 8): Yes or No; with Yes, each year's five lines, then the security. */
export function SizeAsk({ s, mine, label, onDone, tid = 'ask-next', bare = false }: { s: State; mine: boolean; label: string; tid?: string; bare?: boolean; onDone: (a: SizingAnswer) => void }) {
  const [a, setA] = useState<SizingAnswer>(() => sizingOf(s, mine)), [tried, setTried] = useState(false);
  const problems = sizingProblems(a), bad = (f: SizingField) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const S = N.size;
  const done = () => {
    if (!problems.length) { onDone(a); return; }
    setTried(true);
    requestAnimationFrame(() => document.querySelector('[data-testid="size"] [aria-invalid="true"]')?.scrollIntoView({ block: 'center', inline: 'center' }));
  };
  // Two ways as two small pictures (point 8: "the user instantly knows the answer yes or no"): the years ahead alone, or
  // the three audited years too, with this loan's EMI in each and the security beside them.
  const way = (on: boolean) => <button type="button" role="radio" aria-checked={a.on === on} data-testid={`size-${on ? 'yes' : 'no'}`}
    onClick={() => setA({ ...a, on })}
    class={`grid grid-cols-[4.5rem_1fr] items-center gap-3 rounded-card border p-3 text-left ${a.on === on ? 'border-ink bg-field ring-1 ring-ink' : 'border-line bg-field hover:border-ink/40'}`}>
    <svg aria-hidden="true" viewBox="0 0 72 44" class="h-11 w-[4.5rem]">
      {[0, 1, 2].map((i) => <rect key={`p${i}`} x={4 + i * 10} y={on ? 26 - i * 4 : 30} width="7" height={on ? 14 + i * 4 : 10} rx="1.5" class={on ? 'fill-ink' : 'fill-ink/12'} />)}
      <line x1="36" y1="4" x2="36" y2="42" class="stroke-ink-muted" stroke-width="1" stroke-dasharray="2 2" />
      {[0, 1, 2].map((i) => <rect key={`f${i}`} x={40 + i * 10} y={22 - i * 5} width="7" height={18 + i * 5} rx="1.5" class={on ? 'fill-ink/35' : 'fill-ink'} />)}
      {on && <path d="M60 4l8 3v5c0 4-3.5 6.5-8 8-4.5-1.5-8-4-8-8V7z" class="fill-marigold" />}
    </svg>
    <span><span class="block text-base font-semibold text-ink">{on ? S.ways.books : S.ways.ahead}</span>
      <span class="mt-0.5 block text-sm text-ink-muted">{on ? S.ways.booksLine : S.ways.aheadLine}</span></span>
  </button>;
  return <div data-testid="size" class="grid gap-4">
    <div role="radiogroup" aria-label={N.ask.q.sizing} aria-invalid={bad('on') ? 'true' : undefined} class="grid gap-2 sm:grid-cols-2">{way(false)}{way(true)}</div>
    {bad('on') && <p class="text-sm text-bad">{bad('on')}</p>}
    {a.on && <section data-testid="size-security" aria-labelledby="size-security-h" class="grid gap-3 rounded-card border border-line bg-field px-4 py-3">
      <h2 id="size-security-h" class="text-sub font-semibold text-ink">{S.security}</h2>
      <div class="grid grid-cols-[1.4fr_1fr] gap-3">
        <Figure id="size-value" label={S.value} unit="₹" value={a.value} bad={bad('value')} read={read$(a.value)} onInput={(v) => setA({ ...a, value: v })} />
        <Figure id="size-ltv" label={S.ltv} unit="%" value={a.ltvPct} bad={bad('ltvPct')} onInput={(v) => setA({ ...a, ltvPct: v })} />
      </div>
    </section>}
    <div hidden={bare}><button type="button" data-testid={tid} data-save class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}

/**
 * The audited accounts (REV7): the latest year's six lines, and the two years before when the loan is sized on them, one
 * card a year in a deck. Under the latest year the engine's base figures, worked from those lines as they are typed: the
 * profit before interest, depreciation and tax, the depreciation and the working-capital interest, never asked again.
 */
export function BooksAsk({ s, label, onDone, tid = 'ask-next', bare = false, keys }: { s: State; label: string; tid?: string; bare?: boolean;
  /** FLOW3: of the six lines, the ones this step asks; the others are kept as the case holds them. */
  keys?: readonly SizingKey[]; onDone: (a: BooksAnswer) => void }) {
  const [kept, setA] = useState<BooksAnswer>(() => booksOf(s)), [tried, setTried] = useState(false);
  const fys = sizingYears(s), S = N.size, many = fys.length > 1;
  // MODE4: the card stays open while the loan is sized on the books or not, so its years follow that choice, one or three,
  // each kept as typed; a year the answer has not yet met starts from the books kept, else empty.
  const a: BooksAnswer = !fys.length || kept.years.length === fys.length ? kept : { years: fys.map((_, i) => kept.years[i] ?? booksOf(s).years[i]) };
  // A step of the books asks some of the lines: the rest come from the case as it stands, so the two steps never undo each other.
  const shown: readonly SizingKey[] = keys ?? SIZING_KEYS, now = booksOf(s);
  const whole: BooksAnswer = keys ? { years: a.years.map((y, i) => { const o = { ...(now.years[i] ?? y) }; for (const k of keys) o[k] = y[k]; return o; }) } : a;
  const problems = booksProblems(whole).filter((p) => shown.includes(p.at.split('-')[0] as SizingKey)), bad = (f: BooksField) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const line = (i: number, k: SizingKey, v: string) => setA({ years: a.years.map((y, j) => (j === i ? { ...y, [k]: v } : y)) });
  const signed = (t: string) => { const n = amountOf(t); return n !== undefined && n !== 0 ? `${n < 0 ? '−' : ''}${inLakhs(Math.abs(n))}` : undefined; };
  const done = () => {
    // A step keeps what is typed and names the empty boxes; a figure not read stops it (walk-and-space, repeat 2).
    if (keys) { setTried(true); if (!problems.some((p) => p.text !== N.size.need.line)) onDone(whole); return; }
    if (!problems.length) { onDone(a); return; }
    setTried(true);
    requestAnimationFrame(() => document.querySelector('[data-testid="books"] [aria-invalid="true"]')?.scrollIntoView({ block: 'center', inline: 'center' }));
  };
  const deck = useRef<HTMLDivElement>(null);
  // DSCR7, point 4: the pills follow the deck as it is swiped, and a tap on a pill swipes the deck to its card.
  const [centred, pick] = useCentred(deck, fys.length);
  const toCard = (i: number) => {
    const el = deck.current, c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c) return;
    // A deck that fits whole has nothing to scroll: the pill picks its card and the first box takes the focus.
    if (el.scrollWidth <= el.clientWidth + 2) { pick(i); c.querySelector<HTMLInputElement>('input')?.focus(); return; }
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? 'auto' : 'smooth' });
  };
  const swipe = useSwipe((by) => toCard(Math.min(fys.length - 1, Math.max(0, centred + by))), true);
  const full = (i: number) => shown.every((k) => a.years[i][k].trim() !== '');
  const base = booksBase(whole, fys[0] ?? ''), withBase = !keys || keys.includes('principalTL');
  // The step of profit and tax holds its own cards beside the loans' step: its ids start "pl", so none is said twice on the page.
  const p = withBase ? 'size' : 'pl';
  const card = (fy: string, i: number) => <section key={fy} id={`${p}-${i}`} data-testid={`${p}-${i}`} aria-labelledby={`${p}-${i}-h`}
    class={`grid content-start gap-3 rounded-card border border-line bg-field px-4 py-3 ${many ? 'w-[85%] max-w-sm shrink-0 snap-center' : ''}`}>
    <h2 id={`${p}-${i}-h`} class="flex items-baseline justify-between gap-2 text-sub font-semibold text-ink">{S.year(fy, i === 0)}{many && <span class="text-sm font-normal text-ink-muted">{i + 1} / {fys.length}</span>}</h2>
    {/* A step of three lines stands them in one row where there is room; the six of the whole card, two by three. */}
    <div class={`grid gap-x-3 gap-y-2 ${shown.length === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
      {shown.map((k) => <Figure key={k} id={`size-${i}-${k}`} label={S.lines[k]} unit="₹" value={a.years[i][k]} bad={bad(`${k}-${i}`)}
        read={signed(a.years[i][k])} onInput={(v) => line(i, k, v)} />)}
    </div>
    {i === 0 && withBase && <div data-testid="books-base" aria-live="polite" class="grid gap-1 rounded-card border border-line bg-field px-4 py-3 text-sm">
      <p class="font-medium text-ink">{S.base(fy)}</p>
      <dl class="grid gap-1">{([[S.pbdit, base?.pbdit], [S.lines.depreciation, base?.depreciation], [S.wc, base?.interestOther]] as const).map(([t, v]) =>
        <div key={t} class="flex items-baseline justify-between gap-3"><dt class="text-ink-muted">{t}</dt><dd class="figure num shrink-0 whitespace-nowrap text-ink">{v ?? '—'}</dd></div>)}</dl>
    </div>}
  </section>;
  return <div data-testid="books" class="grid gap-4">
    <p class="text-sm text-ink-muted">{many ? S.lead : S.leadOne}</p>
    {many ? <>
      <div role="tablist" aria-label={S.deck} class="flex gap-2">
        {fys.map((fy, i) => <button key={fy} type="button" role="tab" data-testid={`${p}-tab-${i}`} aria-selected={centred === i} aria-controls={`${p}-${i}`} onClick={() => toCard(i)}
          class={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm num ${full(i) ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink'} ${centred === i ? 'ring-2 ring-ink ring-offset-2 ring-offset-canvas' : ''}`}>
          {full(i) && <span aria-hidden="true">✓</span>}{fy}</button>)}
      </div>
      <div ref={deck} data-testid={`${p}-deck`} data-at={centred} {...swipe} class="relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none]">
        {fys.map(card)}
      </div>
    </> : fys.map(card)}
    <div hidden={bare}><button type="button" data-testid={tid} data-save class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}

/**
 * The years ahead (REV7), always asked of a business with audited accounts: this year's estimate, the later years growing
 * at the rate it implies over the audited year (a stated assumption), or the growth a year itself. A loss in the audited
 * year leaves nothing to grow from, so only the growth is offered.
 */
export function AheadAsk({ s, mine, label, onDone, tid = 'ask-next', bare = false }: { s: State; mine: boolean; label: string; tid?: string; bare?: boolean; onDone: (a: AheadAnswer) => void }) {
  const loss = aheadLoss(s);
  const [a, setA] = useState<AheadAnswer>(() => { const x = aheadOf(s, mine); return loss && x.by === 'estimate' ? { ...x, by: undefined } : x; });
  const [tried, setTried] = useState(false);
  const problems = aheadProblems(s, a), bad = (f: AheadField) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const A = N.ahead, fy = estimateFy(s) ?? '', latest = s.latestFy ?? '', base = amountOf(s.cells.pbdit?.[0]);
  const done = () => { if (!problems.length) onDone(a); else setTried(true); };
  const way = (by: 'estimate' | 'growth') => <button type="button" role="radio" aria-checked={a.by === by} data-testid={`ahead-${by}`}
    onClick={() => setA({ ...a, by })}
    class={`grid gap-0.5 rounded-card border p-3 text-left ${a.by === by ? 'border-ink bg-field ring-1 ring-ink' : 'border-line bg-field hover:border-ink/40'}`}>
    <span class="block text-base font-semibold text-ink">{by === 'estimate' ? A.estimate(fy) : A.growth}</span>
    <span class="block text-sm text-ink-muted">{by === 'estimate' ? A.estimateLine : A.growthLine}</span>
  </button>;
  return <div data-testid="ahead" class="grid gap-4">
    {base !== undefined && <p class="text-sm text-ink-muted">{A.base(latest, `${base < 0 ? '−' : ''}${money(Math.abs(base))}`)}</p>}
    <div role="radiogroup" aria-label={N.ask.q.ahead} class="grid gap-2 sm:grid-cols-2">{!loss && way('estimate')}{way('growth')}</div>
    {bad('by') && <p class="text-sm text-bad">{bad('by')}</p>}
    {a.by === 'estimate' && <Figure id="ahead-estimate-in" label={A.box(fy)} unit="₹" value={a.estimate} bad={bad('estimate')}
      read={aheadRead(s, a) ?? read$(a.estimate)} onInput={(v) => setA({ ...a, estimate: v })} />}
    {a.by === 'growth' && <Figure id="ahead-growth-in" label={A.rate} unit="%" value={a.growth} bad={bad('growth')} onInput={(v) => setA({ ...a, growth: v })} />}
    <div hidden={bare}><button type="button" data-testid={tid} data-save class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}
