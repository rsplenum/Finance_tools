/** Concept B, Fill the Picture: the answer's picture comes first, in dotted outline. Each fact fills one block; a block
 * turns solid only when the engine gives its figure. Two bars on one scale: where the year's profit goes, and what the
 * loans take. Every figure and every block's size is the engine's (shared/engine.ts FIGURES). */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BORROWER_CHOICES, isGiven, missingOf, run, SAMPLE, TARGET, works, type FactId, type Facts, type Result, type Year } from '../shared/engine';
import { draftOf, groupTyped, KIND, MAX_YEARS, NONE_OK, parseFact, showFact } from '../shared/facts';
import { benchText, monthText, periodText, ratioText, rs } from '../shared/format';
import { emiLine, headline } from '../shared/words';
import { useTheme } from '../shared/theme';

type Sheet = 'borrower' | 'profit' | 'depreciation' | 'cc' | 'growth' | 'emi' | 'drawings' | 'loan';
const SHEET_FACTS: Record<Sheet, FactId[]> = { borrower: ['borrower'], profit: ['profit'], depreciation: ['depreciation'], cc: ['cc'], growth: ['growth'], emi: ['emi'], drawings: ['drawings'], loan: ['amount', 'rate', 'years'] };
const LABEL: Record<FactId, string> = {
  borrower: 'Who borrows?', profit: 'Profit this year before interest, tax and depreciation?', depreciation: 'Depreciation in this year’s books?',
  cc: 'Interest on cash credit or overdraft this year?', growth: 'Sales growth each year, in per cent?', emi: 'EMIs a month on loans already running?',
  drawings: 'Take-home a month for the owner?', amount: 'How much to borrow?', rate: 'Interest rate a year, in per cent?', years: 'Repaid over how many years?',
};
const SHORT: Record<FactId, string> = {
  borrower: 'who borrows', profit: 'profit', depreciation: 'depreciation', cc: 'cash credit interest', growth: 'sales growth', emi: 'EMIs now',
  drawings: 'take-home', amount: 'loan amount', rate: 'interest rate', years: 'years to repay',
};
const sheetOf = (id: FactId): Sheet => (id === 'amount' || id === 'rate' || id === 'years' ? 'loan' : id);

export default function Picture() {
  const [mode, flip] = useTheme();
  const [typed, setTyped] = useState<Facts>({});
  const [tune, setTune] = useState<{ amount?: number; years?: number }>({});
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const now: Facts = { ...typed, ...tune };
  const result = useMemo(() => { const r = run(now); return 'needs' in r ? undefined : r; }, [JSON.stringify(now)]);
  const missing = missingOf(typed);
  const year = result ? (result.years.find((y) => y.fy === pick) ?? result.years.find((y) => y.lowest) ?? result.years[0]) : undefined;

  const save = (f: Facts) => {
    const next = { ...typed, ...f };
    if (next.borrower && next.borrower !== 'proprietor') delete next.drawings;
    setTyped(next); setTune({}); setSheet(null);
  };
  const sample = () => { setTyped(SAMPLE.facts); setTune({}); setPick(null); setSheet(null); };
  const proprietor = typed.borrower === 'proprietor';

  return (
    <div class="board">
      <header class="bar">
        <a class="brand" href="/demo/">Arthaganit</a>
        <div class="bar-actions">
          <button type="button" class="ghost" onClick={sample}>Sample case</button>
          {Object.keys(typed).length > 0 && <button type="button" class="ghost" onClick={() => { setTyped({}); setTune({}); setPick(null); }}>Clear</button>}
          <button type="button" class="ghost" onClick={flip} aria-label={mode === 'dark' ? 'Use the light theme' : 'Use the dark theme'}>{mode === 'dark' ? 'Light' : 'Dark'}</button>
        </div>
      </header>
      <main class="stage">
        <h1 class="title">Can the business repay this loan?</h1>
        <p class="sub">{result ? 'Tap any block to change it.' : 'Tap a dotted block to fill it. The picture turns solid as the engine works it out.'}</p>

        <div class="facts-row">
          <Chip label="Who borrows" value={showFact(typed, 'borrower')} onOpen={() => setSheet('borrower')} />
          <Chip label="Sales grow" value={typed.growth !== undefined ? `${typed.growth}% a year` : ''} onOpen={() => setSheet('growth')} />
          <Chip label="Depreciation" value={typed.depreciation !== undefined ? showFact(typed, 'depreciation') : ''} onOpen={() => setSheet('depreciation')} />
        </div>

        {result && year && <Verdict r={result} y={year} />}

        <section class="picture" aria-label="The picture of this year">
          {result && year ? <Solid r={result} y={year} open={setSheet} /> : <Dotted f={typed} proprietor={proprietor} open={setSheet} />}
          {result && (
            <div class="rail" role="group" aria-label="Year shown">
              {result.years.map((y) => (
                <button type="button" class={`tick${y.short ? ' is-short' : ''}${y.fy === year?.fy ? ' is-on' : ''}`} aria-pressed={y.fy === year?.fy} onClick={() => setPick(y.fy)}>
                  <span class="tick-fy">{y.fy}</span>
                  <span class="tick-x">{y.dscr === undefined ? '' : ratioText(y.dscr, TARGET.minimum)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {missing.length > 0 && (
          <p class="todo"><b>Still to fill:</b> {missing.map((m, i) => <><button type="button" class="todo-link" onClick={() => setSheet(sheetOf(m))}>{SHORT[m]}</button>{i < missing.length - 1 ? ', ' : ''}</>)}</p>
        )}

        {result && (
          <div class="below">
            <Adjust r={result} now={now} typed={typed} tune={tune} setTune={setTune} />
            <Download r={result} now={now} typed={typed} />
          </div>
        )}
      </main>
      {sheet && <Sheet which={sheet} f={now} onSave={save} onClose={() => setSheet(null)} />}
    </div>
  );
}

function Chip({ label, value, onOpen }: { label: string; value: string; onOpen: () => void }) {
  return (
    <button type="button" class={`chip${value ? ' is-given' : ''}`} onClick={onOpen}>
      <span class="chip-l">{label}</span><span class="chip-v">{value || 'Tap to fill'}</span>
    </button>
  );
}

/** Before the engine can answer: the picture's outline, one dotted block a fact, the worked blocks greyed with what they wait for. */
function Dotted({ f, proprietor, open }: { f: Facts; proprietor: boolean; open: (s: Sheet) => void }) {
  const box = (s: Sheet, id: FactId, name: string, grow: number) => (
    <button type="button" class={`blk is-dot${isGiven(f, id) ? ' is-typed' : ''}`} style={{ flexGrow: grow }} onClick={() => open(s)}>
      <span class="blk-n">{name}</span><span class="blk-v">{isGiven(f, id) ? showFact(f, id) : 'Tap to fill'}</span>
    </button>
  );
  const wait = (name: string, needs: string, grow: number) => <div class="blk is-wait" style={{ flexGrow: grow }}><span class="blk-n">{name}</span><span class="blk-v">{needs}</span></div>;
  return (
    <>
      <h2 class="lane-h">Where this year’s profit goes</h2>
      <div class="lane is-outline">
        {box('profit', 'profit', 'Profit before interest, tax and depreciation', 1)}
      </div>
      <div class="lane-parts">
        {wait('Cash left for the loans', 'Worked out by the engine', 3)}
        {proprietor ? box('drawings', 'drawings', 'Take-home a month', 2) : null}
        {wait('Tax', 'Worked once who borrows and depreciation are in', 2)}
        {box('cc', 'cc', 'Cash credit interest', 2)}
      </div>
      <h2 class="lane-h">What the loans take each year</h2>
      <div class="lane-parts">
        <button type="button" class={`blk is-dot${isGiven(f, 'amount') ? ' is-typed' : ''}`} style={{ flexGrow: 4 }} onClick={() => open('loan')}>
          <span class="blk-n">The new loan</span>
          <span class="blk-v">{['amount', 'rate', 'years'].map((k) => (isGiven(f, k as FactId) ? showFact(f, k as FactId) : `${SHORT[k as FactId]} to fill`)).join(', ')}</span>
        </button>
        {box('emi', 'emi', 'EMIs a month now', 2)}
      </div>
    </>
  );
}

/** The engine's picture of one year: both bars on one scale, the lender's mark, the gap hatched. */
function Solid({ r, y, open }: { r: Result; y: Year; open: (s: Sheet) => void }) {
  const t = TARGET.minimum as number, take = Math.abs(y.drawings ?? 0), need = y.service * t;
  const top = Math.max((y.pbdit ?? 0), need, y.service);
  const w = (v: number) => `${(Math.max(v, 0) / top) * 100}%`;
  const cash = Math.max(y.available, 0);
  const part = (cls: string, v: number, name: string, figure: string, s?: Sheet) => ({ cls, v, name, figure, s });
  const top1 = [
    part('is-cash', cash, 'Cash left for the loans', rs(y.available)),
    ...(take ? [part('is-take', take, 'Take-home', rs(take), 'drawings' as Sheet)] : []),
    part('is-tax', y.tax ?? 0, 'Tax', rs(y.tax)),
    part('is-cc', y.cc ?? 0, 'Cash credit interest', rs(y.cc), 'cc' as Sheet),
  ];
  const top2 = [
    part('is-int', y.newInterest ?? 0, 'New loan: interest', rs(y.newInterest), 'loan' as Sheet),
    part('is-prin', y.newPrincipal ?? 0, 'New loan: repaid', rs(y.newPrincipal), 'loan' as Sheet),
    part('is-emi', y.emisNow ?? 0, 'EMIs now', rs(y.emisNow), 'emi' as Sheet),
  ];
  const seg = (p: ReturnType<typeof part>) => p.s
    ? <button type="button" class={`seg ${p.cls}`} style={{ width: w(p.v) }} onClick={() => open(p.s as Sheet)} aria-label={`${p.name} ${p.figure}. Change`} />
    : <span class={`seg ${p.cls}`} style={{ width: w(p.v) }} aria-hidden="true" />;
  const key = (p: ReturnType<typeof part>) => (
    <li class="key-item">
      <i class={`sw ${p.cls}`} aria-hidden="true" /><span class="key-n">{p.name}</span><b class="key-v">{p.figure}</b>
      {p.s && <button type="button" class="key-edit" onClick={() => open(p.s as Sheet)} aria-label={`Change ${p.name.toLowerCase()}`}>Change</button>}
    </li>
  );
  return (
    <div class="solid">
      <div class="lane-head"><h2 class="lane-h">Where FY {y.fy}’s profit goes</h2><span class="lane-total">{rs(y.pbdit)}</span></div>
      <div class="track">
        <div class="lane is-solid">{top1.filter((p) => p.v > 0).map(seg)}</div>
        {y.available < need && <span class="gap" style={{ left: w(cash), width: `calc(${w(need)} - ${w(cash)})` }} aria-hidden="true" />}
        <span class="mark" style={{ left: w(need) }} aria-hidden="true" />
      </div>
      <ul class="keys">{top1.map(key)}</ul>

      <div class="lane-head"><h2 class="lane-h">What the loans take in FY {y.fy}</h2><span class="lane-total">{rs(y.service)}</span></div>
      <div class="track">
        <div class="lane is-solid">{top2.filter((p) => p.v > 0).map(seg)}<span class="seg is-room" style={{ width: `calc(${w(need)} - ${w(y.service)})` }} aria-hidden="true" /></div>
        <span class="mark" style={{ left: w(need) }} aria-hidden="true"><span class="mark-l">{benchText(t)}×</span></span>
      </div>
      <ul class="keys">{top2.map(key)}<li class="key-item"><i class="sw is-markkey" aria-hidden="true" /><span class="key-n">Lenders look for {benchText(t)} times the payments</span></li></ul>
      <p class="sr-only">{`FY ${y.fy}: cash left for the loans ${rs(y.available)} against loan payments ${rs(y.service)}.`}</p>
    </div>
  );
}

function Verdict({ r, y }: { r: Result; y: Year }) {
  const ok = works(r), t = TARGET.minimum as number;
  return (
    <section class={`verdict${ok ? ' is-ok' : ' is-short'}`} aria-live="polite">
      <p class="v-big">{ok ? headline(r) : r.shortLowest !== undefined && r.lowest ? `Short ${rs(r.shortLowest)} in FY ${r.lowest.fy}` : headline(r)}</p>
      <p class="v-line">
        {y.dscr !== undefined && <>In FY {y.fy} the cash covers the loan payments <b>{ratioText(y.dscr, t)}</b> times; lenders look for {benchText(t)}. </>}
        {r.average !== undefined && <>On average over the loan: <b>{ratioText(r.average, TARGET.average)}</b> against {benchText(TARGET.average as number)}.</>}
      </p>
    </section>
  );
}

function Adjust({ r, now, typed, tune, setTune }: { r: Result; now: Facts; typed: Facts; tune: { amount?: number; years?: number }; setTune: (t: { amount?: number; years?: number }) => void }) {
  const ok = works(r), amount = now.amount as number, years = now.years as number;
  const tuned = tune.amount !== undefined || tune.years !== undefined;
  return (
    <section class="panel" aria-labelledby="adj-h">
      <h2 id="adj-h" class="panel-h">Change the new loan</h2>
      <div class="step">
        <span class="step-l">Amount</span>
        <button type="button" class="round" aria-label="Borrow 1 lakh less" disabled={amount <= 100000} onClick={() => setTune({ ...tune, amount: Math.max(100000, amount - 100000) })}>−</button>
        <b class="step-v">{rs(amount)}</b>
        <button type="button" class="round" aria-label="Borrow 1 lakh more" onClick={() => setTune({ ...tune, amount: amount + 100000 })}>+</button>
      </div>
      <div class="step">
        <span class="step-l">Repaid over</span>
        <button type="button" class="round" aria-label="One year less" disabled={years <= 1} onClick={() => setTune({ ...tune, years: Math.max(1, Math.ceil(years) - 1) })}>−</button>
        <b class="step-v">{periodText(Math.round(years * 12))}</b>
        <button type="button" class="round" aria-label="One year more" disabled={years >= MAX_YEARS} onClick={() => setTune({ ...tune, years: Math.min(MAX_YEARS, Math.floor(years) + 1) })}>+</button>
      </div>
      {!ok && (
        <div class="fits">
          {r.fitAmount !== undefined && <button type="button" class="fit" onClick={() => setTune({ ...tune, amount: r.fitAmount })}><span>Borrow the most that works</span><b>{rs(r.fitAmount)}</b></button>}
          {r.fitMonths !== undefined && <button type="button" class="fit" onClick={() => setTune({ ...tune, years: (r.fitMonths as number) / 12 })}><span>Repay over the shortest period that works</span><b>{periodText(r.fitMonths)}</b></button>}
        </div>
      )}
      {tuned && <button type="button" class="ghost undo" onClick={() => setTune({})}>Back to {rs(typed.amount)} over {periodText(Math.round((typed.years as number) * 12))}</button>}
      <p class="panel-note">{emiLine(r, monthText)}.</p>
    </section>
  );
}

function Download({ r, now, typed }: { r: Result; now: Facts; typed: Facts }) {
  const [name, setName] = useState('');
  const go = async () => { const { downloadReport } = await import('../shared/report'); downloadReport('picture', r, now, typed, name); };
  return (
    <section class="panel is-report" aria-labelledby="dl-h">
      <h2 id="dl-h" class="panel-h">Report for the bank</h2>
      <p class="panel-note">This picture, every year, the repayment schedule and the basis, as a PDF.</p>
      <label class="field-l" for="b-name">Business name for the report</label>
      <input id="b-name" class="field" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} autoComplete="organization" />
      <button type="button" class="go" onClick={go}>Download for the bank</button>
    </section>
  );
}

/** One fact, or the loan's three, in a sheet: the question, one line of help, the box, and None where none is an answer. */
function Sheet({ which, f, onSave, onClose }: { which: Sheet; f: Facts; onSave: (f: Facts) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ids = SHEET_FACTS[which];
  const [drafts, setDrafts] = useState<Record<string, string>>(() => Object.fromEntries(ids.map((id) => [id, draftOf(f, id)])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.open && d.close(); }, []);
  const submit = (none?: FactId) => {
    const out: Facts = {}, errs: Record<string, string> = {};
    for (const id of ids) {
      if (id === none) { (out as Record<string, number>)[id] = 0; continue; }
      const p = parseFact(id, drafts[id] ?? '');
      if ('error' in p) errs[id] = p.error; else (out as Record<string, number>)[id] = p.value;
    }
    setErrors(errs);
    if (!Object.keys(errs).length) onSave(out);
  };
  const title = which === 'loan' ? 'The new loan' : LABEL[ids[0]];
  return (
    <dialog ref={ref} class="sheet" aria-labelledby="sheet-h" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <form method="dialog" class="sheet-in" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <h2 id="sheet-h" class="sheet-h">{title}</h2>
        {which === 'borrower' ? (
          <div class="choices">
            {BORROWER_CHOICES.map((c) => <button type="button" class={`choice${f.borrower === c.id ? ' is-on' : ''}`} onClick={() => onSave({ borrower: c.id })}>{c.label}</button>)}
          </div>
        ) : ids.map((id, i) => (
          <div class="ask">
            {which === 'loan' && <label class="ask-l" for={`f-${id}`}>{LABEL[id]}</label>}
            <div class="ask-row">
              <input id={`f-${id}`} class="field is-big" value={drafts[id]} inputMode="decimal" autoComplete="off" autoFocus={i === 0}
                aria-label={which === 'loan' ? undefined : LABEL[id]} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `e-${id}` : undefined}
                onInput={(e) => { const v = (e.target as HTMLInputElement).value; setDrafts((d) => ({ ...d, [id]: KIND[id] === 'amount' ? groupTyped(v) : v })); }} />
              <span class="unit">{KIND[id] === 'pct' ? '%' : KIND[id] === 'years' ? 'years' : id === 'emi' || id === 'drawings' ? 'a month' : ''}</span>
            </div>
            {errors[id] && <p class="err" id={`e-${id}`} role="alert">{errors[id]}</p>}
          </div>
        ))}
        {which !== 'borrower' && (
          <div class="sheet-actions">
            <button type="submit" class="go">Fill it in</button>
            {ids.length === 1 && NONE_OK.has(ids[0]) && <button type="button" class="ghost is-line" onClick={() => submit(ids[0])}>None</button>}
            <button type="button" class="ghost" onClick={onClose}>Cancel</button>
          </div>
        )}
        {which === 'borrower' && <div class="sheet-actions"><button type="button" class="ghost" onClick={onClose}>Cancel</button></div>}
      </form>
    </dialog>
  );
}
