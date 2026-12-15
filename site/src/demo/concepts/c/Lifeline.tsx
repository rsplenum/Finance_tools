/** Concept C, The Lifeline: three cards of facts, and one line a year for the life of the loan. Each line is as long as
 * that year's cover; the lenders' mark stands at the same place in every row, so a short year shows as a red gap. Drag
 * the end of the line down to repay over more years. Every figure is the engine's (shared/engine.ts FIGURES); the UI
 * only places them. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BORROWER_CHOICES, factsNeeded, isGiven, missingOf, run, SAMPLE, TARGET, works, type BorrowerId, type FactId, type Facts, type Result } from '../shared/engine';
import { draftOf, groupTyped, KIND, MAX_YEARS, NONE_OK, parseFact, showFact } from '../shared/facts';
import { benchText, monthText, periodText, ratioText, rs } from '../shared/format';
import { emiLine, findings, headline } from '../shared/words';
import { useTheme } from '../shared/theme';

type CardId = 'business' | 'ahead' | 'loan';
const CARDS: { id: CardId; title: string; facts: FactId[] }[] = [
  { id: 'business', title: 'The business this year', facts: ['borrower', 'profit', 'depreciation', 'cc', 'drawings'] },
  { id: 'ahead', title: 'From here on', facts: ['growth', 'emi'] },
  { id: 'loan', title: 'The loan', facts: ['amount', 'rate', 'years'] },
];
const ASK: Record<FactId, string> = {
  borrower: 'Who borrows?', profit: 'Profit this year before interest, tax and depreciation?', depreciation: 'Depreciation in this year’s books?',
  cc: 'Interest on cash credit or overdraft this year?', drawings: 'Take-home a month for the owner?', growth: 'Sales growth each year, in per cent?',
  emi: 'EMIs a month on loans already running?', amount: 'How much to borrow?', rate: 'Interest rate a year, in per cent?', years: 'Repaid over how many years?',
};
const NAME: Record<FactId, string> = {
  borrower: 'Who borrows', profit: 'Profit before interest, tax and depreciation', depreciation: 'Depreciation', cc: 'Cash credit interest',
  drawings: 'Take-home a month', growth: 'Sales growth a year', emi: 'EMIs a month now', amount: 'Amount', rate: 'Interest rate', years: 'Repaid over',
};
const UNIT: Partial<Record<FactId, string>> = { growth: '% a year', rate: '% a year', years: 'years' };
const ROW_PX = 48;
const LOW = TARGET.minimum as number, AVG = TARGET.average as number;
/** Where a cover sits on the line: the lenders' mark for the weakest year stands at the middle of every row. */
const at = (x: number) => `${Math.max(0, Math.min(x / (2 * LOW), 1)) * 100}%`;

export default function Lifeline() {
  const [mode, flip] = useTheme();
  const [typed, setTyped] = useState<Facts>({});
  const [tune, setTune] = useState<{ amount?: number; years?: number }>({});
  const [edit, setEdit] = useState<FactId | null>(null);
  const now: Facts = { ...typed, ...tune };
  const result = useMemo(() => { const r = run(now); return 'needs' in r ? undefined : r; }, [JSON.stringify(now)]);
  const asTyped = useMemo(() => { const r = run(typed); return 'needs' in r ? undefined : r; }, [JSON.stringify(typed)]);
  const needed = factsNeeded(typed), missing = missingOf(typed);

  const save = (id: FactId, value: number | BorrowerId | undefined) => {
    const next: Facts = { ...typed, [id]: value };
    if (id === 'borrower' && value !== 'proprietor') delete next.drawings;
    setTyped(next); setTune({});
    const order = CARDS.flatMap((c) => c.facts), still = missingOf(next);
    const after = order.slice(order.indexOf(id) + 1).find((x) => still.includes(x)) ?? order.find((x) => still.includes(x));
    setEdit(after ?? null);
  };
  const sample = () => { setTyped(SAMPLE.facts); setTune({}); setEdit(null); };
  const clear = () => { setTyped({}); setTune({}); setEdit(null); };

  return (
    <div class="life">
      <header class="top">
        <a class="brand" href="/demo/">Arthaganit</a>
        <div class="top-actions">
          <button type="button" class="quiet" onClick={sample}>Sample case</button>
          {Object.keys(typed).length > 0 && <button type="button" class="quiet" onClick={clear}>Start again</button>}
          <button type="button" class="quiet" onClick={flip} aria-label={mode === 'dark' ? 'Light theme' : 'Dark theme'}>{mode === 'dark' ? 'Light' : 'Dark'}</button>
        </div>
      </header>
      <main class="frame">
        <section class="cards" aria-labelledby="c-facts">
          <h1 id="c-facts" class="lead">Can the business repay this loan?</h1>
          <p class="lead-sub">Fill the three cards. Each year of the loan then gets one line.</p>
          {CARDS.map((c) => {
            const shown = c.facts.filter((id) => needed.includes(id));
            const left = shown.filter((id) => !isGiven(typed, id));
            const open = shown.some((id) => isGiven(typed, id)) || shown.includes(edit as FactId);
            return (
              <article key={c.id} class={`card${left.length === 0 ? ' is-done' : ''}${open ? ' is-open' : ''}`} aria-labelledby={`card-${c.id}`}>
                <div class="card-head">
                  <h2 id={`card-${c.id}`} class="card-h">{c.title}</h2>
                  <span class="card-count">{left.length === 0 ? 'Filled' : `${left.length} to fill`}</span>
                </div>
                {!open ? (
                  <button type="button" class="card-back" onClick={() => setEdit(left[0])}>
                    <span>{shown.map((id) => NAME[id]).join(', ')}</span>
                    <b>Turn over and fill</b>
                  </button>
                ) : (
                  <ul class="rows">
                    {shown.map((id) => (
                      <li key={id} class="row">
                        {edit === id ? <Editor id={id} facts={typed} onSave={save} onClose={() => setEdit(null)} /> : (
                          <button type="button" class={`row-btn${isGiven(typed, id) ? ' is-given' : ''}`} onClick={() => setEdit(id)}>
                            <span class="row-n">{NAME[id]}</span>
                            <span class="row-v">{isGiven(typed, id) ? showFact(typed, id) : 'Add'}</span>
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </section>
        <section class="lines" aria-labelledby="c-lines">
          {result ? <Answer r={result} typed={typed} now={now} asTyped={asTyped} tune={tune} setTune={setTune} />
            : <Waiting missing={missing} onFill={(id) => setEdit(id)} />}
        </section>
      </main>
    </div>
  );
}

function Editor({ id, facts, onSave, onClose }: { id: FactId; facts: Facts; onSave: (id: FactId, v: number | BorrowerId | undefined) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(draftOf(facts, id));
  const [error, setError] = useState('');
  const box = useRef<HTMLInputElement>(null), first = useRef<HTMLButtonElement>(null);
  useEffect(() => { (box.current ?? first.current)?.focus(); }, [id]);
  const done = () => { const p = parseFact(id, draft); if ('error' in p) setError(p.error); else onSave(id, p.value); };
  if (KIND[id] === 'choice') {
    return (
      <fieldset class="ed">
        <legend class="ed-q">{ASK[id]}</legend>
        <div class="ed-choices">
          {BORROWER_CHOICES.map((b, i) => (
            <button type="button" key={b.id} ref={i === 0 ? first : undefined} class={`pick${facts.borrower === b.id ? ' is-on' : ''}`} aria-pressed={facts.borrower === b.id} onClick={() => onSave('borrower', b.id)}>{b.label}</button>
          ))}
        </div>
        <button type="button" class="quiet" onClick={onClose}>Close</button>
      </fieldset>
    );
  }
  const errId = `c-err-${id}`;
  return (
    <form class="ed" onSubmit={(e) => { e.preventDefault(); done(); }}>
      <label class="ed-q" for={`c-in-${id}`}>{ASK[id]}</label>
      <div class="ed-line">
        {KIND[id] === 'amount' && <span class="ed-unit" aria-hidden="true">₹</span>}
        <input id={`c-in-${id}`} ref={box} class="ed-in" inputMode="decimal" autoComplete="off" value={draft}
          aria-invalid={!!error} aria-describedby={error ? errId : undefined}
          onInput={(e) => { setDraft(groupTyped((e.target as HTMLInputElement).value)); setError(''); }} />
        {UNIT[id] && <span class="ed-unit">{UNIT[id]}</span>}
      </div>
      {error && <p id={errId} class="ed-err">{error}</p>}
      <div class="ed-actions">
        <button type="submit" class="solid-btn">Save</button>
        {NONE_OK.has(id) && <button type="button" class="quiet is-line" onClick={() => onSave(id, 0)}>None</button>}
        <button type="button" class="quiet" onClick={onClose}>Close</button>
      </div>
    </form>
  );
}

function Waiting({ missing, onFill }: { missing: FactId[]; onFill: (id: FactId) => void }) {
  return (
    <div class="wait">
      <h2 id="c-lines" class="ans">One line for each year of the loan</h2>
      <div class="scale is-empty" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} class="yr"><span class="yr-fy" /><span class="track"><span class="need" style={{ left: at(LOW) }} /></span><span class="yr-x" /></div>
        ))}
      </div>
      <p class="wait-note">The lines draw once these are in: {missing.map((id, i) => (
        <span key={id}>{i > 0 && ', '}<button type="button" class="link" onClick={() => onFill(id)}>{/^.[a-z]/.test(NAME[id]) ? NAME[id][0].toLowerCase() + NAME[id].slice(1) : NAME[id]}</button></span>
      ))}.</p>
    </div>
  );
}

function Answer({ r, typed, now, asTyped, tune, setTune }: { r: Result; typed: Facts; now: Facts; asTyped?: Result; tune: { amount?: number; years?: number }; setTune: (t: { amount?: number; years?: number }) => void }) {
  const ok = works(r), changed = tune.amount !== undefined || tune.years !== undefined;
  const before = new Map((asTyped?.years ?? []).map((y) => [y.fy, y.dscr]));
  const [name, setName] = useState('');
  const go = async () => { const { downloadReport } = await import('../shared/report'); downloadReport('lifeline', r, now, typed, name); };
  const said = findings(r, now);
  return (
    <div>
      <h2 id="c-lines" class={`ans${ok ? ' is-ok' : ' is-short'}`}>{headline(r)}</h2>
      {!ok && r.shortLowest !== undefined && r.lowest && <p class="ans-short">{rs(r.shortLowest)} short in FY {r.lowest.fy}</p>}
      <p class="ans-line">{emiLine(r, monthText)}.</p>

      <div class="scale">
        <div class="axis" aria-hidden="true">
          <span class="axis-fy" />
          <span class="axis-track">
            <span class="axis-l is-one" style={{ left: at(1) }}>1.00</span>
            <span class="axis-l" style={{ left: at(LOW) }}>{benchText(LOW)} lenders</span>
          </span>
          <span />
        </div>
        <div role="list" aria-label="Cover of the loan payments, year by year">
        {r.years.map((y) => {
          const was = before.get(y.fy), fresh = changed && asTyped && !before.has(y.fy);
          return (
            <div key={y.fy} role="listitem" class={`yr${y.short ? ' is-short' : ''}${y.lowest ? ' is-low' : ''}`}>
              <span class="yr-fy">{y.fy}{fresh && <span class="yr-new">added</span>}</span>
              <span class="track" aria-hidden="true">
                <span class="one" style={{ left: at(1) }} />
                <span class="fill" style={{ width: at(y.dscr ?? 0) }} />
                {y.short && <span class="gap" style={{ left: at(y.dscr ?? 0), width: `calc(${at(LOW)} - ${at(y.dscr ?? 0)})` }} />}
                {changed && was !== undefined && <span class="ghost" style={{ left: at(was) }} title="As typed" />}
                <span class="need" style={{ left: at(LOW) }} />
              </span>
              <span class="yr-x">{y.dscr !== undefined ? ratioText(y.dscr, LOW) : 'none'}</span>
              <span class="sr-only">{y.short ? `, below ${benchText(LOW)}` : ''}{y.lowest ? ', the weakest year' : ''}</span>
            </div>
          );
        })}
        </div>
        <End r={r} now={now} setYears={(years) => setTune({ ...tune, years })} />
        {r.average !== undefined && (
          <div class={`yr is-avg${r.meetsAverage ? '' : ' is-short'}`}>
            <span class="yr-fy">Average</span>
            <span class="track" aria-hidden="true">
              <span class="fill" style={{ width: at(r.average) }} />
              {!r.meetsAverage && <span class="gap" style={{ left: at(r.average), width: `calc(${at(AVG)} - ${at(r.average)})` }} />}
              <span class="need" style={{ left: at(AVG) }}><span class="need-l">{benchText(AVG)}</span></span>
            </span>
            <span class="yr-x">{ratioText(r.average, AVG)}</span>
            <span class="sr-only">{`, lenders look for ${benchText(AVG)} on average`}</span>
          </div>
        )}
      </div>

      <div class="said">{said.map((s) => <p key={s}>{s}</p>)}</div>

      <div class="tools">
        <div class="tool">
          <h3 class="tool-h">Change the loan</h3>
          <label class="tool-l" for="c-amount">Amount <b>{rs(now.amount)}</b></label>
          <input id="c-amount" class="range" type="range" min={50000} max={Math.max((typed.amount ?? 0) * 2, r.fitAmount ?? 0)} step={50000}
            value={now.amount} aria-valuetext={rs(now.amount)} onInput={(e) => setTune({ ...tune, amount: Number((e.target as HTMLInputElement).value) })} />
          <div class="fits">
            {r.fitAmount !== undefined && <button type="button" class="fit" onClick={() => setTune({ ...tune, amount: r.fitAmount })}>Most it can borrow over {periodText(r.loan.instalments)}: <b>{rs(r.fitAmount)}</b></button>}
            {r.fitMonths !== undefined && <button type="button" class="fit" onClick={() => setTune({ ...tune, years: (r.fitMonths as number) / 12 })}>Shortest period for {rs(now.amount)}: <b>{periodText(r.fitMonths)}</b></button>}
          </div>
          {changed && <p class="was">You typed {rs(typed.amount)} over {periodText(Math.round((typed.years ?? 0) * 12))}. <button type="button" class="link" onClick={() => setTune({})}>Undo</button></p>}
        </div>
        <div class="tool">
          <h3 class="tool-h">Report for the bank</h3>
          <label class="tool-l" for="c-name">Business name for the report</label>
          <input id="c-name" class="ed-in is-wide" value={name} autoComplete="organization" onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          <button type="button" class="solid-btn is-wide" onClick={go}>Download for the bank</button>
        </div>
      </div>
    </div>
  );
}

/** The end of the line: drag it down or up, or use the arrow keys, to repay over more or fewer years. */
function End({ r, now, setYears }: { r: Result; now: Facts; setYears: (y: number) => void }) {
  const months = r.loan.instalments, years = Math.round((now.years ?? 0) * 12) / 12;
  const drag = useRef<{ y: number; from: number } | null>(null);
  const set = (y: number) => setYears(Math.max(1, Math.min(MAX_YEARS, Math.round(y))));
  return (
    <div class="end-row">
      <div role="slider" tabIndex={0} class="end" aria-label="Repaid over" aria-valuemin={1} aria-valuemax={MAX_YEARS}
        aria-valuenow={Math.round(years)} aria-valuetext={periodText(months)}
        onKeyDown={(e) => {
          const k = e.key, step = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 0;
          if (step) { e.preventDefault(); set(Math.round(years) + step); }
          if (k === 'Home') { e.preventDefault(); set(1); }
          if (k === 'End') { e.preventDefault(); set(MAX_YEARS); }
        }}
        onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { y: e.clientY, from: Math.round(years) }; }}
        onPointerMove={(e) => { const d = drag.current; if (d) set(d.from + (e.clientY - d.y) / ROW_PX); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <span class="grip" aria-hidden="true" />
        <span class="end-t">Repaid over <b>{periodText(months)}</b>. Drag down for more years.</span>
      </div>
    </div>
  );
}
