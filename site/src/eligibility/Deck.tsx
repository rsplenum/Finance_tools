/**
 * The eligibility's own controls on its answer (ELIG-BOOST): the postures that give different figures, the home loan's
 * vertical deck (`../answer/Rail.tsx`) under a line that says what each move does to the loan, the running loans by name to
 * tick closed, and one bar that carries the new loan with its Use and Reset. Every figure is the engine's
 * (`engine/elig-officer.ts`); this says them and works out none.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { ClosureRow, EligBest, EligRead } from '../../../engine/elig-officer';
import { closedOf, eligStep, maskOf, type EligSeatId } from '../../../engine/elig-seat';
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import { loanName } from '../../../engine/loan-name';
import { parseAmount } from '../../../engine/parse';
import { compactRs, inr, rs } from '../../../engine/util';
import DATA from '../../../engine/data/elig-officer.json';
import { Rail } from '../answer/Rail';
import { RailHint } from '../rail-drag';
import '../answer/sliders.css';
import { BUTTON, FILLED } from '../fields';
import { termWords } from '../term';
import { ratioName, share } from './glance';
import { SEAT_WORDS, andList, closing, full, headOf, said, type EligMoved } from './seat';
import type { StanceSeat } from './stances';
import './deck.css';

type RailId = Exclude<EligSeatId, 'close'>;
export interface RailDef { id: RailId; label: string; short: string; list: number[]; value: number; entered: number; text: string }

/** The most stops a rail holds, more than a finger can tell apart: a mistyped income of fifteen digits would ask for
 * billions and freeze the page. */
const MOST_STOPS = 500;
/** From `min` to `max` in steps, with the figure entered always among them; the step widens (2, 5, 10, 20 times) where the
 * run would hold more than `MOST_STOPS`. */
export function stops(min: number, max: number, step: number, ...also: number[]): number[] {
  for (let k = 0, first = step; (max - min) / step > MOST_STOPS; k++) step = first * [2, 5, 10][k % 3] * 10 ** Math.floor(k / 3);
  const out = new Set<number>(also);
  for (let k = Math.ceil(min / step - 1e-9); k * step <= max + 1e-9; k++) out.add(+(k * step).toFixed(4));
  return [...out].sort((a, b) => a - b);
}
const near = (list: number[], v: number) => list.reduce((best, x, k) => (Math.abs(x - v) < Math.abs(list[best] - v) ? k : best), 0);

/** Every lever this case has, in the order a borrower meets them: the home, the time, the rate, the share of income, who
 * else earns; then the loan asked for and the own money, when they were given. */
export function railsOf(i: EligInput, e: Eligibility, r: EligRead, a: EligMoved): RailDef[] {
  const at = full(i, e, {}), now = full(i, e, a), C = DATA.caps, earns = i.loan !== 'lrd' && i.loan !== 'pension', norm = r.norm - at.foir;
  const out: RailDef[] = [];
  const add = (id: RailId, list: number[], text = said(id, now[id], i)) => out.push({ id, label: headOf(id, i), short: SEAT_WORDS[id].short, list, value: now[id] ?? 0, entered: at[id] ?? 0, text });
  if (at.price !== undefined) { const s = eligStep(at.price) * 50; add('price', stops(at.price / 2, at.price * 1.5, s, at.price, now.price!)); }
  add('months', stops(12, Math.max(e.longest ?? at.months, at.months), 12, at.months, now.months, e.longest ?? at.months));
  add('rate', stops(Math.max(C.rateLeast, at.rate - C.rateDown), at.rate + C.rateUp, C.rateStep, at.rate, now.rate));
  add('foir', stops(-C.foirDown, C.foirUp, C.foirStep, at.foir, now.foir).filter((n) => norm + n > 0 && norm + n < 100), share(norm + now.foir));
  if (earns && i.applicants.length < C.partnerMost) add('partner', stops(0, Math.max(2 * (e.counted ?? 0), 1e5), C.partnerStep, now.partner), now.partner ? `${rs(now.partner)}/mo` : 'None');
  if (at.loan > 0) { const s = eligStep(at.loan) * 50; add('loan', stops(at.loan / 4, Math.max(at.price ?? 0, at.loan, r.eligible), s, at.loan, now.loan)); }
  if (at.own !== undefined && at.price !== undefined) { const s = eligStep(Math.max(at.own, at.price)) * 50; add('own', stops(0, at.price + (i.charges ?? 0), s, at.own, now.own!)); }
  return out;
}

/** What decides the loan, in the words the page uses for it. */
export function setBy(b: EligBest, i: EligInput): string {
  return b.binds === 'property' ? (i.loan === 'vehicle' || i.loan === 'consumer' ? 'the price and the bank’s LTV limit' : 'the property value and the LTV limit') : b.binds === 'age' ? 'your income and the tenure your age allows' : `your income and the bank’s ${ratioName(i)} limit`;
}
const signed = (n: number) => `${n > 0 ? '+' : '−'}${compactRs(Math.abs(n))}`;

const changeSaid = (by: number, now: EligBest, i: EligInput) => `Your eligible loan goes ${by > 0 ? 'up' : 'down'} by ${compactRs(Math.abs(by))}. It is decided by ${setBy(now, i)}.`;

/** What the lever last moved did to the loan: from the figure entered to the one it stands on. */
function effectSaid(d: RailDef, i: EligInput, before: EligBest, now: EligBest): string {
  if (d.id === 'loan' || d.id === 'own') return `The most you can borrow stays at ${compactRs(now.loan)}. Only the money you still need to arrange changes.`;
  const by = now.loan - before.loan;
  return Math.abs(by) < 1 ? `This does not change your loan. It is decided by ${setBy(now, i)}.` : changeSaid(by, now, i);
}

export interface BoardProps {
  i: EligInput; e: Eligibility; r: EligRead; a: EligMoved; set: (a: EligMoved) => void;
  /** The most the case allows as entered, and at the levers. */
  before: EligBest; now: EligBest; run: { e: Eligibility };
  rows: ClosureRow[];
  seats: StanceSeat[]; done: boolean; note?: string; picked?: StanceSeat['id']; onPick: (s: StanceSeat) => void;
  moved: boolean; onUse: () => void; onBack: () => void; used: boolean;
  /** The ways to cover a shortfall, between the postures and the sliders they set. */
  bridges?: ComponentChildren;
  /** Keeps a running loan's outstanding balance, typed in its row; undefined clears it. */
  onBalance?: (k: number, balance: number | undefined) => void;
}

export function Board(p: BoardProps) {
  const { i, e, r, a, set, before, now, moved } = p, rails = railsOf(i, e, r, a);
  const [held, setHeld] = useState<RailId>(), [last, setLast] = useState<RailId>(), shut = full(i, e, a).close;
  const by = now.loan - before.loan, d = rails.find((x) => x.id === last);
  const say = moved && d && a[d.id] !== undefined && Object.keys(a).length === 1 ? effectSaid(d, i, before, now) : moved && Math.abs(by) >= 1 ? changeSaid(by, now, i) : `Your loan is decided by ${setBy(now, i)}.`;
  const move = (id: RailId, v: number) => { setLast(id); set({ ...a, [id]: v }); };
  const bar = (id: string, name: string, v: number, most: number) => <div class="ed-bar" data-testid={`elig-deck-${id}`} data-full={v >= most - 0.05 ? '' : undefined}>
    <span>{name}</span><i aria-hidden="true"><b style={{ width: `${Math.min(100, most ? (v / most) * 100 : 0)}%` }} /></i><span class="num">{share(v)} <span class="ed-of">of {share(most)}</span></span></div>;
  return <div class="ed-all">
    <Postures {...p} />
    {p.bridges}
    <div class="ed ans-sl hs" data-testid="elig-dock" role="group" aria-label="Try other figures">
      <div class="ed-strip">
        <div class="ed-figs" aria-live="polite" aria-atomic="true" data-testid="elig-deck-result">
          <p><span>{moved ? 'New eligible loan' : 'Eligible loan'}</span><b class="num" data-testid="elig-deck-loan">{rs(now.loan)}</b></p>
          <p><span>{now.stepped ? 'First EMI' : 'Monthly EMI'}</span><b class="num" data-testid="elig-deck-emi">{rs(Math.round(now.emi))}</b></p>
          <p><span>Change</span><b class={`num ${by >= 1 ? 'text-good' : by <= -1 ? 'text-bad' : ''}`} data-testid="elig-deck-by">{Math.abs(by) >= 1 ? signed(by) : 'Nil'}</b></p>
        </div>
        <div class="ed-bars">
          {bar('foir', ratioName(i), now.foir, now.norm)}
          {now.ltv !== undefined && now.ltvMost !== undefined && bar('ltv', 'LTV', now.ltv, now.ltvMost)}
        </div>
        <p class="ed-say" data-testid="elig-deck-say">{say}</p>
      </div>
      <RailHint />
      <div class={`ed-rails${held ? ' is-grab' : ''}`} style={{ '--n': rails.length }}>
        {rails.map((x, k) => <Rail key={x.id} testid={`elig-slider-${x.id}`} label={x.label} short={x.short} at={near(x.list, x.value)} max={x.list.length - 1} text={x.text} n={k + 1} of={rails.length}
            to={(n) => move(x.id, x.list[n])} touched={() => setLast(x.id)} on={held === x.id || (last === x.id && a[x.id] !== undefined)} held={held === x.id} grab={() => setHeld(x.id)} drop={() => setHeld(undefined)} pill={x.id === 'partner' || x.id === 'own' ? x.text : undefined}
            below={<span class="ed-at num" data-moved={a[x.id] !== undefined || undefined}>{shortOf(x)}</span>} />)}
      </div>
      {p.rows.length > 0 && <Closures i={i} rows={p.rows} shut={shut} onBalance={p.onBalance} set={(m) => { setLast(undefined); set({ ...a, close: m }); }} />}
    </div>
      <div class="ed-use" data-testid="elig-trial" data-on={moved || undefined}>
        <p>{moved ? <><span>New eligible loan</span><b class="num">{compactRs(now.loan)}{Math.abs(by) >= 1 && <span class={by > 0 ? 'text-good' : 'text-bad'}> {signed(by)}</span>}</b></> : p.used ? 'These changes are now saved in your answers.' : 'Move a slider or tick a loan to see how much you can borrow. Your answers change only when you tap “Use these changes”.'}</p>
        {moved && <div class="ed-buttons">
          <button type="button" data-testid="elig-plan-back" class={BUTTON} onClick={() => { setLast(undefined); p.onBack(); }}>Reset</button>
          <button type="button" data-testid="elig-plan-use" class={FILLED} onClick={() => { setLast(undefined); p.onUse(); }}>Use these changes</button>
        </div>}
      </div>
  </div>;
}
/** The figure under a rail, short enough for seven rails on a phone. */
const shortOf = (d: RailDef) => (d.id === 'months' ? (d.value % 12 ? `${Math.floor(d.value / 12)}y ${d.value % 12}m` : `${d.value / 12} yrs`) : d.id === 'rate' ? `${d.value}%` : d.id === 'foir' ? d.text : d.id === 'partner' && !d.value ? 'None' : compactRs(d.value));

/** The running loans by name, each ticked closed or not, with its outstanding balance typed in its row (UX-114): what closing it adds to
 * the loan, and what is left of that after the balance is paid. */
function Closures({ i, rows, shut, set, onBalance }: { i: EligInput; rows: ClosureRow[]; shut: number; set: (mask: number) => void; onBalance?: BoardProps['onBalance'] }) {
  const on = closedOf(shut), cash = shut ? closing(i, shut) : undefined;
  return <fieldset class="ed-loans" data-testid="elig-closures">
    <legend>Close a running loan first</legend>
    {rows.some((c) => !c.soon && c.extra >= 1) && <p class="ed-lead">When a loan is closed, its EMI is no longer deducted from your income, so you can borrow more. Enter the outstanding balance to see if it is worth closing.</p>}
    {rows.map((c) => <div key={c.k} class="ed-loan" data-on={c.closed || undefined}>
      <label><input type="checkbox" data-testid={`elig-close-${c.k}`} checked={c.closed} disabled={c.soon} onChange={() => set(maskOf(c.closed ? on.filter((k) => k !== c.k) : [...on, c.k]))} />
        <span class="ed-name">{c.name} <span class="num">({rs(c.emi)}/mo)</span></span>
        <b class="num" data-nil={c.soon || c.extra < 1 || undefined}>{c.soon ? 'Not counted' : c.extra >= 1 ? `+${compactRs(c.extra)} loan` : 'No extra loan'}</b></label>
      {!c.soon && onBalance && (c.extra >= 1 || c.balance !== undefined) && <Balance c={c} keep={onBalance} />}
      {closureSaid(c) && <p>{closureSaid(c).replace(/ (L|Cr)\b/g, '\u00a0$1')}</p>}
    </div>)}
    {on.length > 0 && <p class="ed-cash" data-testid="elig-clear">{`Before you apply, you need ${cash === undefined ? 'enough cash' : `${rs(cash)} in cash`} to close ${andList(on.map((k) => loanName(i.loans, k)))}.`}</p>}
  </fieldset>;
}
/** A running loan's outstanding balance, typed in its own row; kept on leaving the box, or on Enter. */
function Balance({ c, keep }: { c: ClosureRow; keep: NonNullable<BoardProps['onBalance']> }) {
  const [t, setT] = useState<string>(), [bad, setBad] = useState(false), id = `elig-balance-${c.k}`;
  const leave = () => {
    if (t === undefined) return;
    const n = t.trim() ? parseAmount(t) : undefined;
    if (t.trim() && (n === undefined || !(n >= 0))) return setBad(true);
    setBad(false); setT(undefined); keep(c.k, n === undefined ? undefined : Math.round(n));
  };
  return <div class="ed-bal"><label for={id}>Outstanding balance</label><span class="ed-box"><i aria-hidden="true">₹</i><input id={id} data-testid={id} type="text" autocomplete="off" inputMode="decimal" aria-label={`Outstanding balance, ${c.name}`} aria-invalid={bad || undefined}
    value={t ?? (c.balance === undefined ? '' : inr(c.balance))} onInput={(ev) => { setT((ev.target as HTMLInputElement).value); setBad(false); }} onBlur={leave} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); leave(); } }} /></span>
    {bad && <span role="alert" class="text-warn">Type an amount, like 2,40,000 or 2.4 L.</span>}</div>;
}
/** One loan's cost and benefit in a sentence, the engine's figures. */
export function closureSaid(c: ClosureRow): string {
  if (c.soon) return `Only ${c.left === undefined ? '12 or fewer' : c.left} EMI${c.left === 1 ? ' is' : 's are'} left. Banks usually do not deduct the EMI of a loan that ends within 12 months, so closing it early does not increase your new loan.`;
  if (c.extra < 1) return c.capped ? 'Closing it does not increase your loan, because the LTV limit on the property already decides the amount.' : 'Closing it does not increase your eligible loan.';
  const cap = c.capped ? ' The LTV limit on the property does not allow more than this.' : '';
  if (c.balance === undefined) return cap.trim();
  if (c.net! > 0) return `You pay ${compactRs(c.balance)} to close it and can borrow ${compactRs(c.extra)} more, so you have ${compactRs(c.net!)} extra for your purchase.${cap}`;
  if (c.net! > -1) return `You pay ${compactRs(c.balance)} to close it and can borrow only the same amount more, so you gain nothing.${cap}`;
  return `You pay ${compactRs(c.balance)} to close it but can borrow only ${compactRs(c.extra)} more, so it is better to keep it running.${cap}`;
}

/** The postures that give different figures, each with the exact steps behind it; the ones that would repeat a figure are
 * named in the line under them, with the reason. */
function Postures({ i, before, seats, done, note, picked, onPick }: BoardProps) {
  const show = seats.filter((s) => !s.same);
  if (done && !show.length) return note ? <p class="ed-note" data-testid="elig-stances-note">{note}</p> : null;
  return <div class="ed-postures" data-testid="elig-stances" aria-busy={!done || undefined}>
    <h4>{show.length > 1 || !done ? `Loan amount at different ${ratioName(i)} levels` : `Loan amount at the usual ${ratioName(i)} limit`}</h4>
    <div class="ed-cards" data-n={done ? show.length : 3}>
      {(done ? show : seats.length ? seats.filter((s) => !s.same) : []).map((s) => <button key={s.id} type="button" data-testid={`elig-stance-${s.id}`} class="ed-card" aria-pressed={picked === s.id} onClick={() => onPick(s)}>
        <span class="ed-label"><span>{s.label}</span><b class="num">{rs(Math.round(s.loan))}</b></span>
        <span class="num ed-emi"><span>{s.stepped ? 'First EMI' : 'EMI'} {rs(Math.round(s.emi))}/mo, {ratioName(i)} {share(s.foir)}</span>{s.extra !== 0 && <span class={s.extra > 0 ? 'text-good' : 'text-ink-muted'}>{signed(s.extra)}</span>}</span>
        <span class="ed-why">{s.says}</span>
        {s.actions.length > 0 && <ul>{s.actions.map((x, n) => <li key={n}>{x.id === 'months' ? `Extend the tenure to ${termWords(x.to!)}` : `Close ${loanName(i.loans, x.k!)}${x.balance !== undefined ? ` for ${compactRs(x.balance)}` : ' (balance not entered)'}`} <span class="num">+{compactRs(x.extra)}</span></li>)}</ul>}
      </button>)}
      {!done && !seats.length && <p class="ed-wait">Working out your options…</p>}
    </div>
    {done && note && <p class="ed-note" data-testid="elig-stances-note">{note}</p>}
  </div>;
}
