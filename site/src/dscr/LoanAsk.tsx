/**
 * The two questions answered on cards, not in one box (Rahul, 21-11-2026, points 9, 11 and 14): each term loan already
 * running on its own card, as read off its statement, and the new loan's month drawn, holiday and repayment. Each loan is
 * drawn on a line of months (taken or drawn, the holiday hatched, the instalments, today) and said back as the engine
 * reads its terms, to check against the statement. Months are picked, never typed. Figures: the engine's, by way of worked.ts.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { monthsFrom } from '../../../engine/loan';
import { rs } from '../../../engine/util';
import { MAIN, QUIET } from '../worked/parts';
import { amountOf, loanRead, monthShort, yearsOf, type State } from './model';
import {
  cardHoliday, cardProblems, cardRead, money, NEW_CARD, repaymentProblems, writeRepayment,
  type CardField, type LoanCard, type Repayment, type RepaymentAnswer,
} from './worked';
import { N } from './words';

const L = N.loans, R = N.repay;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BOX = 'min-h-12 w-full min-w-0 rounded-control border bg-field text-lg font-semibold text-ink tabular-nums outline-none focus:border-focus focus:ring-2 focus:ring-focus';
const edge = (bad?: string) => (bad ? 'border-bad' : 'border-edge');
const Said = ({ id, bad, read }: { id: string; bad?: string; read?: string }) =>
  <p id={id} aria-live="polite" class={`min-h-5 text-sm ${bad ? 'font-medium text-bad' : 'text-ink-muted'}`}>{bad ?? read ?? ''}</p>;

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
  return <div class="grid min-w-0 gap-1">
    <label for={id} class="text-sm font-medium text-ink">{label}</label>
    <div class="relative">
      <span aria-hidden="true" class={`pointer-events-none absolute inset-y-0 flex items-center text-lg text-ink-muted ${unit === '₹' ? 'left-3' : 'right-3'}`}>{unit}</span>
      <input id={id} data-testid={id} type="text" inputMode="decimal" autoComplete="off" value={value} aria-invalid={!!bad} aria-describedby={`${id}-said`}
        onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)} class={`${BOX} ${edge(bad)} ${unit === '₹' ? 'pr-3 pl-9' : 'pr-9 pl-3'}`} />
    </div>
    <Said id={`${id}-said`} bad={bad} read={read} />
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
    <div class="relative h-9 text-xs leading-tight text-ink-muted tabular-nums">
      <span class="absolute left-0"><b class="block font-medium text-ink">{names[0]}</b>{monthShort(start)}</span>
      {mid && <span class="absolute -translate-x-1/2 text-center" style={{ left: `${f}%` }}><b class="block font-medium text-ink">{names[1]}</b>{monthShort(first)}</span>}
      <span class="absolute right-0 text-right"><b class="block font-medium text-ink">{names[2]}</b>{monthShort(last)}</span>
    </div>
  </div>;
}

const read$ = (t: string) => { const n = amountOf(t); return n !== undefined && n > 0 ? money(n) : undefined; };

/** One running loan's card. Its problems show once Next has been tried. */
function Card({ i, c, now, tried, set, remove }: { i: number; c: LoanCard; now: string; tried: boolean; set: (p: Partial<LoanCard>) => void; remove: () => void }) {
  const problems = tried ? cardProblems(c, now) : [], bad = (f: CardField) => problems.find((p) => p.at === f)?.text;
  const read = cardRead(c, now), hol = cardHoliday(c), y = Number(now.slice(0, 4)), id = `loan-${i}`;
  const ordered = !!(c.taken && c.first && c.last) && monthsFrom(c.taken, c.first) >= 0 && monthsFrom(c.first, c.last) >= 0;
  return <section data-card={i} data-testid={id} aria-labelledby={`${id}-h`} class="grid gap-3 rounded-card border border-line bg-surface p-4">
    <div class="-my-1 flex items-center justify-between gap-3">
      <h2 id={`${id}-h`} class="text-lg font-semibold text-ink">{L.card(i + 1)}</h2>
      <button type="button" data-testid={`${id}-remove`} class={QUIET} onClick={remove}>{L.remove}</button>
    </div>
    <div class="grid grid-cols-[1.4fr_1fr] gap-3">
      <Figure id={`${id}-balance`} label={L.balance} unit="₹" value={c.balance} bad={bad('balance')} read={read$(c.balance)} onInput={(v) => set({ balance: v, asOf: undefined })} />
      <Figure id={`${id}-rate`} label={L.rate} unit="%" value={c.rate} bad={bad('rate')} onInput={(v) => set({ rate: v })} />
    </div>
    <Chips id={`${id}-repayment`} label={L.repayment} value={c.repayment} bad={bad('repayment')} onPick={(v) => set({ repayment: v })}
      options={(['emi', 'monthly', 'quarterly'] as const).map((k) => [k, L.ways[k]])} />
    <div class="grid gap-x-3 sm:grid-cols-3">
      <MonthPick id={`${id}-taken`} label={L.taken} value={c.taken} from={y - 30} to={y} bad={bad('taken')} onChange={(v) => set({ taken: v })} />
      <MonthPick id={`${id}-first`} label={L.first} value={c.first} from={y - 30} to={y + 3} bad={bad('first')} onChange={(v) => set({ first: v })} />
      <MonthPick id={`${id}-last`} label={L.last} value={c.last} from={y} to={y + 30} bad={bad('last')} onChange={(v) => set({ last: v })} />
    </div>
    {hol > 0 && <Chips id={`${id}-holiday`} label={L.holidayInterest} value={c.holidayInterest} bad={bad('holidayInterest')}
      onPick={(v) => set({ holidayInterest: v })} options={[['paid', L.paid], ['added', L.added]]} />}
    {bad('card') && <p class="text-sm font-medium text-bad">{bad('card')}</p>}
    {ordered && <Timeline start={c.taken} first={c.first} last={c.last} now={now} names={L.tl} />}
    {read && <div data-testid={`${id}-read`} class="grid gap-0.5 border-t border-line pt-3">
      <p class="text-base font-semibold text-ink">{read.style === 'emi' ? L.emi(rs(read.instalment), read.quarterly) : L.principal(rs(read.instalment), read.quarterly)}
        <span class="font-normal text-ink-muted"> · {L.left(read.left, read.total)}{hol ? ` · ${L.holiday(hol)}` : ''}</span></p>
      <p class="text-sm text-ink-muted">{L.check}</p>
    </div>}
  </section>;
}

/** The term loans already running: none, or a card for each. */
export function LoansAsk({ cards: given, now, label, onDone }: { cards: LoanCard[]; now: string; label: string; onDone: (cards: LoanCard[]) => void }) {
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
        <button type="button" data-testid="ask-next" class={MAIN} onClick={done}>{label}</button>
        <button type="button" data-testid="loans-add" class={QUIET} onClick={add}>{L.addAnother}</button>
      </> : <>
        <button type="button" data-testid="loans-add" class={MAIN} onClick={add}>{L.add}</button>
        <button type="button" data-testid="ask-none" class={QUIET} onClick={() => onDone([])}>{L.none}</button>
      </>}
    </div>
  </div>;
}

/** The new loan: the month drawn, how it is repaid, the holiday and its interest; drawn on its line of months as the engine lays it. */
export function RepayAsk({ s, now, mine, label, onDone }: { s: State; now: string; mine: boolean; label: string; onDone: (a: RepaymentAnswer) => void }) {
  const [a, setA] = useState<RepaymentAnswer>(() => {
    const was = { disbursed: s.loan.disbursed, holiday: s.loan.moratoriumMonths, repayment: s.loan.repayment, holidayInterest: s.loan.holidayInterest };
    // Asked afresh, how it is repaid is picked, not taken from the example; the month starts at this one.
    return { disbursed: /^\d{4}-\d{2}$/.test(was.disbursed) ? was.disbursed : now, holiday: was.holiday || '0', ...(mine && was.repayment ? { repayment: was.repayment } : {}), ...(mine && was.holidayInterest ? { holidayInterest: was.holidayInterest } : {}) };
  });
  const [tried, setTried] = useState(false);
  const problems = repaymentProblems(s, a), bad = (f: keyof RepaymentAnswer) => (tried ? problems.find((p) => p.at === f)?.text : undefined);
  const h = Number(a.holiday) || 0, y = Number(now.slice(0, 4));
  const ways: [Repayment, string][] = (['emi', 'monthly', 'quarterly', ...(s.loan.repayment === 'stepped' ? ['stepped'] as const : [])] as Repayment[]).map((k) => [k, R.ways[k]]);
  const laid = problems.length ? undefined : yearsOf(writeRepayment(s, a));
  const step = (d: number) => setA({ ...a, holiday: String(Math.max(0, h + d)) });
  const done = () => { if (problems.length) { setTried(true); return; } onDone(a); };
  return <div data-testid="repay" class="grid gap-4">
    <div class="grid gap-3 rounded-card border border-line bg-surface p-4">
      <MonthPick id="repay-drawn" label={R.drawn} value={a.disbursed} from={y - 1} to={y + 5} bad={bad('disbursed')} onChange={(v) => setA({ ...a, disbursed: v })} />
      <Chips id="repay-how" label={R.how} value={a.repayment} options={ways} bad={bad('repayment')} onPick={(v) => setA({ ...a, repayment: v })} />
      <div class="grid gap-1">
        <label for="repay-holiday" class="text-sm font-medium text-ink">{R.holiday}</label>
        <div class="flex items-center gap-2">
          <button type="button" data-testid="repay-less" aria-label={R.less} disabled={h <= 0} onClick={() => step(-1)}
            class="inline-flex size-12 items-center justify-center rounded-full border border-edge bg-field text-2xl text-ink hover:bg-ink/6 disabled:opacity-40">−</button>
          <input id="repay-holiday" data-testid="repay-holiday" type="text" inputMode="numeric" autoComplete="off" value={a.holiday} aria-invalid={!!bad('holiday')} aria-describedby="repay-holiday-said"
            onInput={(e) => setA({ ...a, holiday: (e.currentTarget as HTMLInputElement).value })} class={`${BOX} ${edge(bad('holiday'))} w-20 px-3 text-center`} />
          <button type="button" data-testid="repay-more" aria-label={R.more} onClick={() => step(1)}
            class="inline-flex size-12 items-center justify-center rounded-full border border-edge bg-field text-2xl text-ink hover:bg-ink/6">+</button>
          <span class="text-base text-ink-muted">{R.months}</span>
        </div>
        <Said id="repay-holiday-said" bad={bad('holiday')} />
      </div>
      {h > 0 && <Chips id="repay-interest" label={R.holidayInterest} value={a.holidayInterest} bad={bad('holidayInterest')}
        onPick={(v) => setA({ ...a, holidayInterest: v })} options={[['paid', R.paid], ['added', R.added]]} />}
      {laid?.firstInstalment && laid.lastInstalment && <>
        <Timeline start={a.disbursed} first={laid.firstInstalment} last={laid.lastInstalment} names={R.tl} />
        <p data-testid="repay-read" class="border-t border-line pt-3 text-base text-ink">{loanRead(laid)}</p>
      </>}
    </div>
    <div><button type="button" data-testid="ask-next" class={MAIN} onClick={done}>{label}</button></div>
  </div>;
}
