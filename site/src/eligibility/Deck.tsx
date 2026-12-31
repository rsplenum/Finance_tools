/**
 * The eligibility's own controls on its answer (ELIG-BOOST): the postures that give different figures, the home loan's
 * vertical deck (`../answer/Rail.tsx`) under a line that says what each move does to the loan, the running loans by name to
 * tick closed, and one bar that carries the new loan with its Use and Reset. Every figure is the engine's
 * (`engine/elig-officer.ts`); this says them and works out none.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { ClosureRow, EligBest, EligRead } from '../../../engine/elig-officer';
import { closedOf, eligStep, maskOf, type EligSeatId } from '../../../engine/elig-seat';
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import { loanName } from '../../../engine/loan-name';
import { parseAmount } from '../../../engine/parse';
import { compactRs, inr, rs } from '../../../engine/util';
import DATA from '../../../engine/data/elig-officer.json';
import { Rail } from '../answer/Rail';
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
  // What decides the loan is said on its own card at rest; with no card to say it, here.
  const say = moved && d && a[d.id] !== undefined && Object.keys(a).length === 1 ? effectSaid(d, i, before, now) : moved && Math.abs(by) >= 1 ? changeSaid(by, now, i) : moved || (p.done && !p.seats.some((s) => s.id === 'balanced' && !s.same)) ? `Your loan is decided by ${setBy(now, i)}.` : undefined;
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
        {/* One place, one height: how to use the sliders until one is moved, then what the move did. */}
        <div class="ed-say" data-testid="elig-deck-say">{say ?? <><p class="rail-hint">Tap a slider, or hold its knob and drag.</p><p class="ed-idle">Move a slider or tick a loan to see how much you can borrow. Your answers change only when you tap “Use these changes”.</p></>}</div>
      </div>
      <div class={`ed-rails${held ? ' is-grab' : ''}`} style={{ '--n': rails.length }}>
        {rails.map((x, k) => <Rail key={x.id} testid={`elig-slider-${x.id}`} label={x.label} short={x.short} at={near(x.list, x.value)} max={x.list.length - 1} text={x.text} n={k + 1} of={rails.length}
            to={(n) => move(x.id, x.list[n])} touched={() => setLast(x.id)} on={held === x.id || (last === x.id && a[x.id] !== undefined)} held={held === x.id} grab={() => setHeld(x.id)} drop={() => setHeld(undefined)} pill={x.id === 'partner' || x.id === 'own' ? x.text : undefined}
            below={<span class="ed-at num" data-moved={a[x.id] !== undefined || undefined}>{shortOf(x)}</span>} />)}
      </div>
      {p.rows.length > 0 && <Closures i={i} rows={p.rows} shut={shut} onBalance={p.onBalance} set={(m) => { setLast(undefined); set({ ...a, close: m }); }} />}
    </div>
      {(moved || p.used) && <div class="ed-use" data-testid="elig-trial" data-on={moved || undefined}>
        <p>{moved ? <><span>New eligible loan</span><b class="num">{compactRs(now.loan)}{Math.abs(by) >= 1 && <span class={by > 0 ? 'text-good' : 'text-bad'}> {signed(by)}</span>}</b></> : 'These changes are now saved in your answers.'}</p>
        {moved && <div class="ed-buttons">
          <button type="button" data-testid="elig-plan-back" class={BUTTON} onClick={() => { setLast(undefined); p.onBack(); }}>Reset</button>
          <button type="button" data-testid="elig-plan-use" class={FILLED} onClick={() => { setLast(undefined); p.onUse(); }}>Use these changes</button>
        </div>}
      </div>}
  </div>;
}
/** The figure under a rail, short enough for seven rails on a phone. */
const shortOf = (d: RailDef) => (d.id === 'months' ? (d.value % 12 ? `${Math.floor(d.value / 12)}y ${d.value % 12}m` : `${d.value / 12} yrs`) : d.id === 'rate' ? `${d.value}%` : d.id === 'foir' ? d.text : d.id === 'partner' && !d.value ? 'None' : compactRs(d.value));

/** The running loans by name, each ticked closed or not (UX-114), and the one place a closure is offered (UX-115): a row a loan, its
 * outstanding balance typed in the row, what closing it adds to the loan, and what is left of that after the balance is paid. */
function Closures({ i, rows, shut, set, onBalance }: { i: EligInput; rows: ClosureRow[]; shut: number; set: (mask: number) => void; onBalance?: BoardProps['onBalance'] }) {
  const on = closedOf(shut), cash = shut ? closing(i, shut) : undefined, soon = rows.filter((c) => c.soon), some = rows.some((c) => !c.soon && c.extra >= 1);
  return <fieldset class="ed-loans" data-crore={rows.some((c) => (c.balance ?? 0) >= 1e7) || undefined} id="elig-closures" data-testid="elig-closures">
    <legend>Close a running loan first</legend>
    {some && <p class="ed-lead">{closingLead(rows)}</p>}
    {some && <p class="ed-loan ed-loan-head" aria-hidden="true"><span>Loan and its EMI</span><span>{onBalance && 'Outstanding balance'}</span><span>Extra loan</span></p>}
    {rows.map((c) => <div key={c.k} class="ed-loan" data-on={c.closed || undefined}>
      <label><input type="checkbox" data-testid={`elig-close-${c.k}`} checked={c.closed} disabled={c.soon} onChange={() => set(maskOf(c.closed ? on.filter((k) => k !== c.k) : [...on, c.k]))} />
        <span class="ed-name">{c.name}<small class="num">{rs(c.emi)}/mo</small></span></label>
      {c.soon ? <span class="ed-left">{c.left === undefined ? 'Ends within 12 months' : `${c.left} EMI${c.left === 1 ? '' : 's'} left`}</span>
        : onBalance && (c.extra >= 1 || c.balance !== undefined) ? <Balance c={c} keep={onBalance} /> : <span />}
      <span class="ed-gain num"><b data-nil={c.soon || c.extra < 1 || undefined}>{c.soon ? 'Not counted' : c.extra >= 1 ? `+${compactRs(c.extra)}` : 'No extra loan'}</b>
        {!c.soon && c.extra >= 1 && c.net !== undefined && <small data-net={c.net > 0 ? undefined : ''}>Net {Math.abs(c.net) < 1 ? 'nil' : signed(c.net)}</small>}</span>
      {c.soon && soon.length === 1 && <p>{soonSaid([])}</p>}
      {closureSaid(c) && <p>{closureSaid(c).replace(/ (L|Cr)\b/g, '\u00a0$1')}</p>}
    </div>)}
    {soon.length > 1 && <p class="ed-lead">{soonSaid(soon.map((c) => c.name))}</p>}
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
  return <div class="ed-bal"><span class="ed-box"><i aria-hidden="true">₹</i><input id={id} data-testid={id} type="text" autocomplete="off" inputMode="decimal" aria-label={`Outstanding balance, ${c.name}`} aria-invalid={bad || undefined}
    value={t ?? (c.balance === undefined ? '' : inr(c.balance))} onInput={(ev) => { setT((ev.target as HTMLInputElement).value); setBad(false); }} onBlur={leave} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); leave(); } }} /></span>
    {bad && <span role="alert" class="text-warn">Type an amount, like 2,40,000 or 2.4 L.</span>}</div>;
}
/** Why closing a loan helps, and what "Net" is where a row shows one. */
export const closingLead = (rows: ClosureRow[]): string => `After you close a loan, banks no longer deduct its EMI, so you can borrow more.${rows.some((c) => !c.soon && c.extra >= 1 && c.net !== undefined) ? ' “Net” is that increase less the balance you pay to close the loan.' : ''}`;
/** Why the loans about to end are not worth closing, said once for all of them. */
export const soonSaid = (names: string[]): string => `An EMI that ends within 12 months stops soon after the new loan starts, so banks usually do not deduct it. Closing ${names.length ? andList(names) : 'that loan'} therefore does not increase your loan.`;
/** What a loan's row cannot say in figures: why closing it adds nothing or costs more than it adds. Nothing where the figures say it all. */
export function closureSaid(c: ClosureRow): string {
  if (c.soon) return '';
  if (c.extra < 1) return c.capped ? 'Closing it does not increase your new loan, because the property’s value limits the new loan, not your income.' : 'Closing it does not increase your eligible loan.';
  const cap = c.capped ? ' The increase stops at the property’s LTV limit, because banks lend only a part of the property’s value.' : '';
  if (c.balance === undefined || c.net! >= 1) return cap.trim();
  if (c.net! > -1) return `The extra loan only equals what you pay to close it, so you have no more in hand than before.${cap}`;
  return `Closing it costs more than the extra loan you get, so it is better to keep it running.${cap}`;
}

/** The postures that give different figures, a row a posture on a phone under one head, a card each where there is room; the ones
 * that would repeat a figure are named in the line under them, with the reason. The loans a posture closes are named in the
 * checklist alone (UX-115). On a phone only the posture in hand says its reason, and it keeps saying it while a slider moves. */
function Postures({ i, before, seats, done, note, picked, onPick }: BoardProps) {
  const show = seats.filter((s) => !s.same), [last, setLast] = useState<StanceSeat['id']>('balanced'), said = picked ?? last;
  useEffect(() => { if (picked) setLast(picked); }, [picked]);
  if (done && !show.length) return note ? <p class="ed-note" data-testid="elig-stances-note">{note}</p> : null;
  const ratio = ratioName(i);
  return <div class="ed-postures" data-testid="elig-stances" aria-busy={!done || undefined}>
    <h4>{show.length > 1 || !done ? `Loan amount at different ${ratio} levels` : `Loan amount at the usual ${ratio} limit`}</h4>
    <div class="ed-cards" data-n={done ? show.length : 3}>
      {show.length > 0 && <p class="ed-head" aria-hidden="true"><span>Eligible loan</span><span>{show.some((s) => s.stepped) ? 'First EMI' : 'EMI'}/mo</span><span>{ratio}</span></p>}
      {show.map((s) => { const shut = s.actions.filter((x) => x.id === 'close').length, more = s.actions.filter((x) => x.id === 'months');
        return <button key={s.id} type="button" data-testid={`elig-stance-${s.id}`} class="ed-card" aria-pressed={picked === s.id} data-said={said === s.id || undefined} onClick={() => onPick(s)}>
          <span class="ed-label"><span>{s.label}{shut > 0 && <small>{`closes ${shut} loan${shut === 1 ? '' : 's'}`}</small>}</span></span>
          <span class="ed-sum"><b class="num">{rs(Math.round(s.loan))}</b>{s.extra !== 0 && <small class={`num ${s.extra > 0 ? 'text-good' : 'text-ink-muted'}`}>{signed(s.extra)}</small>}</span>
          <span class="num ed-emi"><i>{s.stepped ? 'First EMI ' : 'EMI '}</i>{rs(Math.round(s.emi))}<i>/mo</i></span>
          <span class="num ed-foir"><i>{ratio} </i>{share(s.foir)}</span>
          <span class="ed-why">{whySaid(s, shut, i, before)}</span>
          {more.length > 0 && <span class="ed-more">{more.map((x, n) => <span key={n}>{`Extend the tenure to ${termWords(x.to!)}`} <span class="num">+{compactRs(x.extra)}</span></span>)}</span>}
        </button>; })}
      {!done && !seats.length && <p class="ed-wait">Working out your options…</p>}
    </div>
    {done && note && <p class="ed-note" data-testid="elig-stances-note">{note}</p>}
  </div>;
}
/** A posture's reason: the usual one says what decides it, and one that closes loans says where they are listed. */
const whySaid = (s: StanceSeat, shut: number, i: EligInput, before: EligBest): string =>
  s.id === 'balanced' ? `The most a bank would normally sanction, decided by ${setBy(before, i)}.`
    : shut ? 'The most a bank could sanction if you close the loans ticked in the checklist below. A loan is ticked only if closing it increases your eligible loan by more than its balance.' : s.says;
