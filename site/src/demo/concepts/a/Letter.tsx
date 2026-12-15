/** Concept A, The Letter: the case is one short letter with a blank for every fact. Tap a blank to fill it; when the
 * last one is in, the engine writes the closing paragraph. Drag the loan's figures, or use the sliders under the
 * closing, and the closing rewrites itself. Every figure in the closing is the engine's (shared/engine.ts FIGURES). */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BORROWER_CHOICES, factsNeeded, isGiven, missingOf, run, SAMPLE, TARGET, works, type FactId, type Facts, type Result } from '../shared/engine';
import { draftOf, groupTyped, KIND, MAX_YEARS, NONE_OK, parseFact, showFact } from '../shared/facts';
import { benchText, monthText, periodText, ratioText, rs } from '../shared/format';
import { emiLine, findings, headline } from '../shared/words';
import { useTheme } from '../shared/theme';

type Slot = FactId | 'name';
const EMPTY: Record<Slot, string> = {
  name: 'the business', borrower: 'kind of borrower', profit: 'profit', depreciation: 'depreciation', cc: 'cash credit interest', growth: 'growth',
  emi: 'EMIs', drawings: 'take-home', amount: 'amount', rate: 'rate', years: 'years',
};
const ASK: Record<Slot, string> = {
  name: 'What is the business called?',
  borrower: 'Who borrows?',
  profit: 'How much did the business make this year before interest, tax and depreciation?',
  depreciation: 'How much depreciation do the books charge this year?',
  cc: 'How much interest does it pay this year on cash credit or an overdraft?',
  growth: 'By how much do sales grow each year?',
  emi: 'How much does it pay each month on loans already running?',
  drawings: 'How much does the owner take home each month?',
  amount: 'How much does it want to borrow?',
  rate: 'At what interest rate a year?',
  years: 'Over how many years will it repay?',
};
const HELP: Partial<Record<Slot, string>> = {
  name: 'It heads the report. You can leave it blank.',
  profit: 'From this year’s profit and loss account, in rupees: 12,00,000 or 12 lakh.',
  depreciation: 'The figure in the profit and loss account.',
  growth: 'In per cent. Type 0 if sales stay level.',
  emi: 'Add up the EMIs of every running loan.',
  rate: 'As the lender quotes it, in per cent.',
  years: `In years, up to ${MAX_YEARS}.`,
};
const NAMES: Partial<Record<FactId, string>> = { borrower: 'who borrows', cc: 'cash credit interest', emi: 'EMIs now', drawings: 'take-home', years: 'years' };

export default function Letter() {
  const [mode, flip] = useTheme();
  const [typed, setTyped] = useState<Facts>({});
  const [tune, setTune] = useState<{ amount?: number; years?: number }>({});
  const [name, setName] = useState('');
  const [open, setOpen] = useState<Slot | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const now: Facts = { ...typed, ...tune };
  const result = useMemo(() => { const r = run(now); return 'needs' in r ? undefined : r; }, [JSON.stringify(now)]);
  const missing = missingOf(typed);

  useEffect(() => { if (open && open !== 'borrower') input.current?.focus(); }, [open]);

  const begin = (s: Slot) => {
    setOpen(s); setError('');
    setDraft(s === 'name' ? name : draftOf(now, s));
  };
  const nextAfter = (s: Slot, f: Facts): Slot | null => {
    const order: Slot[] = ['name', ...factsNeeded(f)];
    const rest = order.slice(order.indexOf(s) + 1).filter((x) => x !== 'name' && !isGiven(f, x as FactId));
    return (rest[0] ?? missingOf(f)[0] ?? null) as Slot | null;
  };
  const commit = (s: Slot, value?: number | string) => {
    if (s === 'name') { setName(String(value ?? draft).trim()); const n = nextAfter('name', typed); n ? begin(n) : setOpen(null); return; }
    let v: number | string;
    if (value !== undefined) v = value;
    else { const p = parseFact(s, draft); if ('error' in p) { setError(p.error); return; } v = p.value; }
    const f = { ...typed, [s]: v } as Facts;
    if (s === 'borrower' && v !== 'proprietor') delete f.drawings;
    setTyped(f);
    if (s === 'amount' || s === 'years') setTune(({ [s]: _, ...t }) => t);
    const n = nextAfter(s, f);
    n ? begin(n) : setOpen(null);
  };
  const sample = () => { setTyped(SAMPLE.facts); setName(SAMPLE.name); setTune({}); setOpen(null); };
  const clear = () => { setTyped({}); setName(''); setTune({}); setOpen(null); };

  /** A blank in the letter: the borrower's figure in ballpoint, or the fact's name while it is missing. */
  const blank = (s: Slot, drag?: 'amount' | 'years') => {
    if (open === s) {
      if (s === 'borrower') return <span class="blank is-open" aria-hidden="true">{showFact(typed, 'borrower') || EMPTY.borrower}</span>;
      return (
        <span class="blank is-open">
          <input ref={input} id="letter-input" class="blank-input" value={draft} aria-label={ASK[s]} aria-describedby="letter-note"
            inputMode={s === 'name' ? 'text' : 'decimal'} autoComplete="off" spellcheck={false}
            style={{ width: `${Math.max(draft.length, EMPTY[s].length * 0.8, 3) + 1.5}ch` }}
            onInput={(e) => { const t = (e.target as HTMLInputElement).value; setDraft(s !== 'name' && KIND[s as FactId] === 'amount' ? groupTyped(t) : t); setError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(s); } if (e.key === 'Escape') setOpen(null); }} />
        </span>
      );
    }
    const given = s === 'name' ? !!name : isGiven(now, s);
    const text = s === 'name' ? (name || EMPTY.name) : given ? showFact(now, s) : EMPTY[s];
    return <Blank text={text} given={given} slot={s} onOpen={() => begin(s)} drag={drag && result ? { kind: drag, onDrag: (v) => setTune((t) => ({ ...t, [drag]: v })), base: now[drag] as number } : undefined} label={s === 'name' ? ASK.name : ASK[s]} />;
  };

  const note = (where: 'p1' | 'p2' | 'p3') => {
    if (!open) return null;
    const at: Record<Slot, 'p1' | 'p2' | 'p3'> = { name: 'p1', borrower: 'p1', profit: 'p1', depreciation: 'p1', cc: 'p1', growth: 'p1', emi: 'p2', drawings: 'p2', amount: 'p3', rate: 'p3', years: 'p3' };
    if (at[open] !== where) return null;
    return (
      <div class="note" id="letter-note" role="group" aria-label={ASK[open]}>
        <p class="note-ask">{ASK[open]}</p>
        {HELP[open] && <p class="note-help">{HELP[open]}</p>}
        {error && <p class="note-error" role="alert">{error}</p>}
        <div class="note-row">
          {open === 'borrower'
            ? BORROWER_CHOICES.map((c) => <button type="button" class={`pill${typed.borrower === c.id ? ' is-on' : ''}`} onClick={() => commit('borrower', c.id)}>{c.label}</button>)
            : <>
                {NONE_OK.has(open as FactId) && <button type="button" class="pill" onClick={() => commit(open, 0)}>None</button>}
                <button type="button" class="pill is-main" onClick={() => commit(open)}>{open === 'name' && !draft.trim() ? 'Skip' : 'Write it in'}</button>
              </>}
          <button type="button" class="pill is-quiet" onClick={() => setOpen(null)}>Close</button>
        </div>
      </div>
    );
  };

  const proprietor = typed.borrower === 'proprietor';
  return (
    <div class="desk">
      <header class="top">
        <a class="mark" href="/demo/">Arthaganit</a>
        <div class="top-actions">
          <button type="button" class="link" onClick={sample}>Sample case</button>
          {(missing.length < factsNeeded(typed).length || name) && <button type="button" class="link" onClick={clear}>Start again</button>}
          <button type="button" class="link theme" onClick={flip} aria-label={mode === 'dark' ? 'Use the light theme' : 'Use the dark theme'}>{mode === 'dark' ? 'Light' : 'Dark'}</button>
        </div>
      </header>
      <main class="sheet-wrap">
        <article class="sheet" aria-labelledby="subject">
          <h1 id="subject" class="subject">Can the business repay a new loan?</h1>
          <p class="lede">Tap each blank and write in your figure. The answer writes itself at the end.</p>

          <p class="letter">
            {blank('name')} borrows as a {blank('borrower')}. This year it made {blank('profit')} before interest, tax and depreciation.
            Its books charge {blank('depreciation')} of depreciation and {blank('cc')} of cash credit interest. Its sales grow {blank('growth')} a year.
          </p>
          {note('p1')}
          <p class="letter">
            It already pays {blank('emi')} a month on running loans{proprietor ? <>, and the owner takes home {blank('drawings')} a month</> : null}.
          </p>
          {note('p2')}
          <p class="letter">
            It asks for {blank('amount', 'amount')} at {blank('rate')} a year, repaid over <span class="nowrap">{blank('years', 'years')}.</span>
          </p>
          {note('p3')}

          {missing.length > 0 && (
            <p class="still">
              <span>Still blank:</span>{' '}
              {missing.map((m, i) => <><button type="button" class="still-link" onClick={() => begin(m)}>{NAMES[m] ?? EMPTY[m]}</button>{i < missing.length - 1 ? ', ' : '.'} </>)}
            </p>
          )}

          {result && <Closing r={result} now={now} typed={typed} tune={tune} setTune={setTune} name={name} />}
        </article>
        {result && <Margin r={result} />}
      </main>
    </div>
  );
}

/** A blank: tap to write in it; the loan's amount and years can also be dragged sideways once the answer is in. */
function Blank({ text, given, slot, onOpen, drag, label }: { text: string; given: boolean; slot: Slot; onOpen: () => void; label: string; drag?: { kind: 'amount' | 'years'; base: number; onDrag: (v: number) => void } }) {
  const start = useRef<{ x: number; base: number; moved: boolean } | null>(null);
  const down = (e: JSX.TargetedPointerEvent<HTMLButtonElement>) => { if (!drag) return; start.current = { x: e.clientX, base: drag.base, moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const move = (e: JSX.TargetedPointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s || !drag) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 8 && !s.moved) return;
    s.moved = true;
    if (drag.kind === 'amount') drag.onDrag(Math.max(100000, Math.round((s.base * (1 + dx / 300)) / 10000) * 10000));
    else drag.onDrag(Math.min(MAX_YEARS, Math.max(1, Math.round(s.base + dx / 28))));
  };
  const dragged = useRef(false);
  const up = () => { const s = start.current; start.current = null; if (s?.moved) dragged.current = true; };
  const click = () => { if (dragged.current) { dragged.current = false; return; } onOpen(); };
  return (
    <button type="button" class={`blank${given ? ' is-given' : ' is-empty'}${drag ? ' is-drag' : ''}`} data-slot={slot}
      aria-label={given ? `${text}. ${label} Change` : `${text}, blank. ${label} Fill it in`}
      onPointerDown={drag ? down : undefined} onPointerMove={drag ? move : undefined} onPointerUp={drag ? up : undefined}
      onClick={click}>
      {text}
    </button>
  );
}

/** The closing paragraph the engine writes, its picture, and the loan's sliders. */
function Closing({ r, now, typed, tune, setTune, name }: { r: Result; now: Facts; typed: Facts; tune: { amount?: number; years?: number }; setTune: (t: { amount?: number; years?: number }) => void; name: string }) {
  const ok = works(r);
  const lo = r.lowest, t = TARGET.minimum as number;
  const top = lo ? Math.max(lo.available, lo.service * t) : 1;
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / top) * 100))}%`;
  const typedAmount = typed.amount as number, typedYears = typed.years as number;
  const amountMax = Math.max(typedAmount * 2, r.fitAmount ?? 0);
  const tuned = tune.amount !== undefined || tune.years !== undefined;
  return (
    <section class={`closing${ok ? ' is-ok' : ' is-short'}`} aria-labelledby="closing-head" aria-live="polite">
      <h2 id="closing-head" class="closing-head">{headline(r)}.</h2>
      {findings(r, now).map((s) => <p class="closing-p">{s}</p>)}
      {lo && (
        <figure class="strip" aria-label={`FY ${lo.fy}: cash ${rs(lo.available)} against payments ${rs(lo.service)}`}>
          <div class="strip-row">
            <span class="strip-bar is-cash" style={{ width: pct(lo.available) }} />
            {lo.available < lo.service * t && <span class="strip-gap" style={{ left: pct(lo.available), width: `calc(${pct(lo.service * t)} - ${pct(lo.available)})` }} />}
          </div>
          <div class="strip-row">
            <span class="strip-bar is-pay" style={{ width: pct(lo.service) }} />
            <span class="strip-need" style={{ left: pct(lo.service * t) }} />
          </div>
          <figcaption class="strip-key">
            <span><i class="key is-cash" />Cash for the loans, FY {lo.fy}</span>
            <span><i class="key is-pay" />Loan payments</span>
            <span><i class="key is-need" />{benchText(t)} times the payments</span>
          </figcaption>
        </figure>
      )}
      <p class="closing-p small">{emiLine(r, monthText)}. Interest over the loan {rs(r.totalInterest)}.</p>

      <div class="tune" role="group" aria-labelledby="tune-head">
        <h3 id="tune-head" class="tune-head">Adjust the loan</h3>
        <p class="tune-help">Drag the amount or the years in the letter, or use these.</p>
        <Slider id="amt" label="Amount" min={100000} max={amountMax} step={10000} value={now.amount as number} show={rs(now.amount)}
          notch={r.fitAmount} notchText={r.fitAmount !== undefined ? `Works up to ${rs(r.fitAmount)}` : undefined} onChange={(v) => setTune({ ...tune, amount: v })} />
        <Slider id="yrs" label="Years" min={1} max={MAX_YEARS} step={1} value={now.years as number} show={periodText(Math.round((now.years as number) * 12))}
          notch={r.fitMonths !== undefined ? r.fitMonths / 12 : undefined} notchText={r.fitMonths !== undefined ? `Works from ${periodText(r.fitMonths)}` : undefined} onChange={(v) => setTune({ ...tune, years: v })} />
        <div class="tune-row">
          {!ok && r.fitAmount !== undefined && <button type="button" class="pill" onClick={() => setTune({ ...tune, amount: r.fitAmount })}>Borrow {rs(r.fitAmount)}</button>}
          {!ok && r.fitMonths !== undefined && <button type="button" class="pill" onClick={() => setTune({ ...tune, years: (r.fitMonths as number) / 12 })}>Repay over {periodText(r.fitMonths)}</button>}
          {tuned && <button type="button" class="pill is-quiet" onClick={() => setTune({})}>Back to {rs(typedAmount)} over {periodText(Math.round(typedYears * 12))}</button>}
        </div>
      </div>

      <Download r={r} now={now} typed={typed} name={name} />
    </section>
  );
}

function Slider({ id, label, min, max, step, value, show, notch, notchText, onChange }: { id: string; label: string; min: number; max: number; step: number; value: number; show: string; notch?: number; notchText?: string; onChange: (v: number) => void }) {
  const at = notch !== undefined ? ((notch - min) / (max - min)) * 100 : undefined;
  return (
    <div class="slider">
      <label class="slider-label" for={`s-${id}`}><span>{label}</span><b>{show}</b></label>
      <div class="slider-track">
        <input id={`s-${id}`} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show}
          onInput={(e) => onChange(Number((e.target as HTMLInputElement).value))} />
        {at !== undefined && at >= 0 && at <= 100 && <span class="slider-notch" style={{ left: `${at}%` }} aria-hidden="true" />}
      </div>
      {notchText && <p class="slider-note">{notchText}</p>}
    </div>
  );
}

/** Every year, in the margin on a wide screen and under the letter on a phone. */
function Margin({ r }: { r: Result }) {
  const t = TARGET.minimum as number;
  return (
    <aside class="margin" aria-labelledby="margin-head">
      <h2 id="margin-head" class="margin-head">Every year</h2>
      <ol class="years">
        {r.years.map((y) => (
          <li class={`year${y.short ? ' is-short' : ''}${y.lowest ? ' is-low' : ''}`}>
            <span>FY {y.fy}</span><b>{y.dscr === undefined ? '' : ratioText(y.dscr, t)}</b>
          </li>
        ))}
      </ol>
      <p class="margin-note">Times the cash covers the loan payments. Lenders look for {benchText(t)} each year.</p>
    </aside>
  );
}

function Download({ r, now, typed, name }: { r: Result; now: Facts; typed: Facts; name: string }) {
  const go = async () => { const { downloadReport } = await import('../shared/report'); downloadReport('letter', r, now, typed, name); };
  return (
    <div class="sign">
      <button type="button" class="send" onClick={go}>Download for the bank</button>
      <p class="sign-note">A PDF of this letter, the loan year by year, and the basis of every figure.</p>
    </div>
  );
}
