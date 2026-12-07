/**
 * The DSCR, end to end, as the reference for every tool (Rahul, 07-12-2026): ask in order of value, each answer deciding
 * what comes next; lay the case out as a lender's statement; give the verdict and the analysis; then let the reader
 * change one number and see what it does, in words. Figures are the engine's through `case.ts`; the page only lays them out.
 */
import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { rs } from '../../../engine/util.ts';
import { amountOf, numberOf } from '../../../site/src/dscr/model.ts';
import { NEW_CARD, type LoanCard } from '../../../site/src/dscr/worked.ts';
import {
  assumedAnswers, blankAnswers, cardOk, exampleAnswers, fieldOk, hasCc, hasTerm, isNew, light, stepDone, stepsOf, thisMonth, work,
  type Answers, type Field, type Light, type Step,
} from './case.ts';

const MONTH = thisMonth();
const ASSUMED = assumedAnswers(MONTH);
type Stage = 'ask' | 'case' | 'answer';

const WHO_TEXT: Record<string, string> = { proprietor: 'A proprietor', firm: 'A partnership firm or LLP', company: 'A company' };
const RUN_TEXT: Record<string, string> = { none: 'None', term: 'Term loans', cc: 'A cash credit or overdraft', both: 'Term loans and a limit' };
const WAY_TEXT: Record<string, string> = { emi: 'EMI', monthly: 'Equal principal, monthly', quarterly: 'Equal principal, quarterly' };
const HOL_TEXT: Record<string, string> = { paid: 'Paid each month', added: 'Added to the loan', lump: 'Paid in one sum at its end' };

const amt = (t: string) => { const n = amountOf(t); return n === undefined ? t : rs(n); };
const monthText = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  return y && mo ? new Date(y, mo - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : m;
};
const ratio = (x?: number) => (x === undefined || !Number.isFinite(x) ? '–' : x.toFixed(2));
const figureOf = (line?: string) => line?.match(/₹[\d,]+(\.\d+)?/)?.[0]?.replace(/\.\d+$/, '');
const unitOf = (f: Field) => (f.kind === 'pct' ? (f.key === 'growth' ? '% a year' : f.key === 'rate' ? '% a year' : '%') : f.kind === 'years' ? 'years' : f.kind === 'months' ? 'months' : f.key === 'drawings' ? 'a month' : '');
function shown(f: Field, t: string): string {
  if (!t.trim()) return f.key === 'taxPct' ? 'As the law sets it' : f.optional ? 'None' : '–';
  if (f.kind === 'amount') return amt(t);
  if (f.kind === 'month') return monthText(t);
  return `${t.trim()}${unitOf(f) ? (unitOf(f).startsWith('%') ? '' : ' ') + unitOf(f) : ''}`;
}

// ---------- Boxes ----------

function Box({ f, value, set, pro }: { f: Field; value: string; set: (v: string) => void; pro?: boolean }) {
  const id = `f-${f.key}`;
  const base = pro ? String((ASSUMED as Record<string, string>)[f.key] ?? '') : undefined;
  const assumed = pro && value === base;
  const bad = value.trim() !== '' && !fieldOk(f, value);
  const unit = unitOf(f);
  return (
    <div class={`box${assumed ? ' is-assumed' : ''}${bad ? ' is-bad' : ''}`}>
      <div class="box-head">
        <label for={id}>{f.label}</label>
        {pro && (assumed
          ? <span class="tag tag-assumed">Assumed</span>
          : <span class="tag tag-yours">Yours <button type="button" class="link" onClick={() => set(base ?? '')}>Put back</button></span>)}
      </div>
      <div class="input-row">
        {f.kind === 'amount' && <span class="affix">₹</span>}
        <input
          id={id} value={value} type={f.kind === 'month' ? 'month' : 'text'}
          inputMode={f.kind === 'month' || f.kind === 'text' ? undefined : 'decimal'} autoComplete="off" spellcheck={false}
          placeholder={f.kind === 'month' ? '' : f.optional ? 'None' : ''}
          onInput={(e) => set((e.target as HTMLInputElement).value)}
          aria-describedby={f.hint ? `${id}-hint` : undefined} aria-invalid={bad}
        />
        {unit && <span class="affix affix-end">{unit}</span>}
      </div>
      {f.hint && <p class="hint" id={`${id}-hint`}>{bad ? 'Type a figure, such as the example' : f.hint}</p>}
      {f.kind === 'amount' && value.trim() && !bad && <p class="readback">{amt(value)}</p>}
    </div>
  );
}

function Choices<T extends string>({ name, value, choices, pick, small }: { name: string; value?: T; choices: { id: T; label: string; sub?: string }[]; pick: (v: T) => void; small?: boolean }) {
  return (
    <div class={`choices${small ? ' choices-small' : ''}`} role="radiogroup" aria-label={name}>
      {choices.map((c) => (
        <button type="button" role="radio" aria-checked={value === c.id} class="choice" onClick={() => pick(c.id)}>
          <span class="choice-mark" aria-hidden="true" />
          <span class="choice-text"><span class="choice-label">{c.label}</span>{c.sub && <span class="choice-sub">{c.sub}</span>}</span>
        </button>
      ))}
    </div>
  );
}

function Cards({ cards, set }: { cards: LoanCard[]; set: (c: LoanCard[]) => void }) {
  const list = cards.length ? cards : [{ ...NEW_CARD }];
  const put = (i: number, patch: Partial<LoanCard>) => set(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const fields: { k: keyof LoanCard; f: Field }[] = [
    { k: 'amount', f: { key: 'amount', label: 'Amount taken', kind: 'amount' } },
    { k: 'rate', f: { key: 'rate', label: 'Interest rate', kind: 'pct' } },
    { k: 'taken', f: { key: 'disbursed', label: 'Taken in', kind: 'month' } },
    { k: 'tenure', f: { key: 'holiday', label: 'Term', kind: 'months' } },
  ];
  return (
    <div class="cards">
      {list.map((c, i) => (
        <fieldset class="card">
          <legend>Loan {i + 1}{list.length > 1 && <button type="button" class="link" onClick={() => set(list.filter((_, j) => j !== i))}>Remove</button>}</legend>
          <div class="grid-2">
            {fields.map(({ k, f }) => <Box f={{ ...f, key: `${f.key}` as keyof Answers, label: f.label }} value={String(c[k] ?? '')} set={(v) => put(i, { [k]: v })} />)}
          </div>
        </fieldset>
      ))}
      <button type="button" class="btn btn-quiet" onClick={() => set([...list, { ...NEW_CARD }])}>Add another loan</button>
    </div>
  );
}

// ---------- Stage 1: ask ----------

function Ask({ a, set, pro, at, go, done }: { a: Answers; set: (p: Partial<Answers>) => void; pro: boolean; at: number; go: (i: number) => void; done: () => void }) {
  const steps = stepsOf(a, pro, MONTH);
  const i = Math.min(at, steps.length - 1), st = steps[i];
  const ok = stepDone(st, a, pro);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [st.id]);
  const next = () => (i + 1 < steps.length ? go(i + 1) : done());
  const choose = (key: 'who' | 'books' | 'running', v: string) => {
    set({ [key]: v } as Partial<Answers>);
    const hasMore = pro && ((st.extra?.length ?? 0) > 0 || (st.extraChoose?.length ?? 0) > 0);
    if (!hasMore) setTimeout(() => { const s2 = stepsOf({ ...a, [key]: v }, pro, MONTH); i + 1 < s2.length ? go(i + 1) : done(); }, 160);
  };
  return (
    <section class="ask" aria-labelledby="q-title">
      <p class="q-count">Question {i + 1} of {steps.length}</p>
      <h1 id="q-title" tabIndex={-1} ref={head}>{st.title}</h1>
      <p class="q-why">{st.why}</p>
      <form class="q-body" onSubmit={(e) => { e.preventDefault(); if (ok) next(); }}>
        {st.choose && <Choices name={st.title} value={a[st.choose.key]} choices={st.choose.choices} pick={(v) => choose(st.choose!.key, v)} />}
        {st.fields && <div class={st.fields.length > 2 ? 'grid-3' : 'grid-2'}>{st.fields.map((f) => <Box f={f} value={String(a[f.key] ?? '')} set={(v) => set({ [f.key]: v } as Partial<Answers>)} />)}</div>}
        {st.cards && <Cards cards={a.loans} set={(loans) => set({ loans })} />}
        {pro && (st.extra?.length || st.extraChoose?.length) ? (
          <div class="pro-block">
            <p class="pro-note">Filled in with what we would assume. Change any you know.</p>
            {st.extra && st.extra.length > 0 && <div class="grid-2">{st.extra.map((f) => <Box f={f} pro value={String(a[f.key] ?? '')} set={(v) => set({ [f.key]: v } as Partial<Answers>)} />)}</div>}
            {st.extraChoose?.filter((c) => !c.when || c.when(a)).map((c) => (
              <div class="sub-choose"><p class="sub-label">{c.label}</p><Choices small name={c.label} value={a[c.key] as string} choices={c.choices} pick={(v) => set({ [c.key]: v } as Partial<Answers>)} /></div>
            ))}
          </div>
        ) : null}
        <div class="q-nav">
          {i > 0 ? <button type="button" class="btn btn-quiet" onClick={() => go(i - 1)}>Back</button> : <span />}
          {(!st.choose || pro) && <button type="submit" class="btn btn-main" disabled={!ok}>{i + 1 < steps.length ? 'Continue' : 'Lay out the case'}</button>}
        </div>
      </form>
    </section>
  );
}

/** The case so far, beside the question: each answer in a ledger line, and what is still assumed. */
function SoFar({ a, pro, assumed }: { a: Answers; pro: boolean; assumed: { what: string; brief: string }[] }) {
  const rows: [string, string][] = [];
  if (a.amount) rows.push(['Loan', amt(a.amount)]);
  if (a.rate) rows.push(['Rate', `${a.rate}% a year`]);
  if (a.years) rows.push(['Term', `${a.years} years`]);
  if (a.who) rows.push(['Borrower', WHO_TEXT[a.who]]);
  if (a.books) rows.push(['Books', isNew(a) ? 'A new business' : `Audited to FY ${a.books}`]);
  if (a.running) rows.push(['Loans running', RUN_TEXT[a.running]]);
  if (isNew(a) && a.profit) rows.push(['Profit before interest', amt(a.profit)]);
  if (!isNew(a) && a.pbt) rows.push(['Profit before tax', amt(a.pbt)]);
  if (a.growth) rows.push(['Growth', `${a.growth}% a year`]);
  const left = assumed.length;
  return (
    <aside class="sofar" aria-label="Your case so far">
      <h2>Your case so far</h2>
      {rows.length ? (
        <table class="ledger"><tbody>{rows.map(([k, v]) => <tr><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
      ) : <p class="empty">Each answer lands here, in order.</p>}
      {left > 0 && (
        <>
          <h3>Assumed until you say otherwise</h3>
          <table class="ledger ledger-assumed"><tbody>{assumed.slice(0, 5).map((x) => <tr><th scope="row">{x.what}</th><td>{x.brief}</td></tr>)}</tbody></table>
          {left > 5 && <p class="more">{left - 5} more on the next page{pro ? '' : '; Professional asks them'}</p>}
        </>
      )}
    </aside>
  );
}

// ---------- Stage 2: the case, laid out ----------

function Edit({ f, value, save, cls }: { f: Field; value: string; save: (v: string) => void; cls?: string }) {
  const [open, setOpen] = useState(false), [t, setT] = useState(value);
  const ok = fieldOk(f, t);
  if (!open) return (
    <td class={`num ${cls ?? ''}`}><span class="val">{shown(f, value)}</span><button type="button" class="change" onClick={() => { setT(value); setOpen(true); }} aria-label={`Change ${f.label}`}>Change</button></td>
  );
  return (
    <td class="num editing">
      <form class="inline" onSubmit={(e) => { e.preventDefault(); if (ok) { save(t); setOpen(false); } }}>
        <input autoFocus value={t} type={f.kind === 'month' ? 'month' : 'text'} inputMode="decimal" aria-label={f.label} aria-invalid={!ok}
          onInput={(e) => setT((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} />
        <button class="btn btn-small" disabled={!ok}>Save</button>
      </form>
    </td>
  );
}

function Table({ title, note, children, wide }: { title: string; note?: string; children: preact.ComponentChildren; wide?: boolean }) {
  return (
    <section class={`sheet${wide ? ' sheet-wide' : ''}`}>
      <header class="sheet-head"><h2>{title}</h2>{note && <p>{note}</p>}</header>
      {children}
    </section>
  );
}

function CaseView({ a, set, w, toAnswer, back }: { a: Answers; set: (p: Partial<Answers>) => void; w: ReturnType<typeof work>; toAnswer: () => void; back: () => void }) {
  const { p } = w;
  const F = (key: keyof Answers, label: string, kind: Field['kind'], optional?: boolean): Field => ({ key, label, kind, optional });
  const row = (f: Field, pro?: boolean) => {
    const v = String(a[f.key] ?? ''), assumed = pro && v === String((ASSUMED as Record<string, string>)[f.key] ?? '');
    return (
      <tr class={assumed ? 'is-assumed' : ''}>
        <th scope="row">{f.label}{assumed && <span class="tag tag-assumed">Assumed</span>}</th>
        <Edit f={f} value={v} save={(x) => set({ [f.key]: x } as Partial<Answers>)} />
      </tr>
    );
  };
  const past = p.past?.statement;
  const pastLine = (id: string) => past?.lines.find((l) => l.id === id);
  const hol = numberOf(a.holiday) ?? 0;
  return (
    <div class="case">
      <header class="stage-head">
        <h1>Your case</h1>
        <p class="lede">{WHO_TEXT[a.who ?? '']}, {isNew(a) ? 'a new business' : `audited to FY ${a.books}`}, asking {amt(a.amount)} over {a.years} years at {a.rate}%. Check each line; change any in place.</p>
      </header>
      <div class="sheets">
        <Table title="The loan">
          <table class="kv"><tbody>
            {row(F('amount', 'Amount', 'amount'))}
            {row(F('rate', 'Interest rate', 'pct'))}
            {row(F('years', 'Term', 'years'))}
            {row(F('holiday', 'Repayment holiday', 'months'), true)}
            {hol > 0 && <tr><th scope="row">Interest in the holiday</th><td class="num"><span class="val">{HOL_TEXT[a.holidayInterest ?? ''] ?? 'Not yet given'}</span></td></tr>}
            <tr class={a.way === ASSUMED.way ? 'is-assumed' : ''}><th scope="row">Repaid by{a.way === ASSUMED.way && <span class="tag tag-assumed">Assumed</span>}</th><td class="num"><span class="val">{WAY_TEXT[a.way]}</span></td></tr>
            {row(F('disbursed', 'First drawn', 'month'), true)}
          </tbody>
          <tbody class="derived">
            <tr><th scope="row">{p.loanLine?.instalment.startsWith('EMI') ? 'EMI' : 'First instalment'}</th><td class="num"><span class="val strong">{figureOf(p.loanLine?.instalment) ?? '–'}</span></td></tr>
            <tr><th scope="row">Interest over the loan</th><td class="num"><span class="val strong">{p.loanLine?.totalInterest ?? '–'}</span></td></tr>
          </tbody></table>
        </Table>

        <Table title={isNew(a) ? 'This year, from the plan' : `From the books, FY ${a.books}`} note={isNew(a) ? undefined : 'As the audited profit and loss shows them'}>
          <table class="kv"><tbody>
            {isNew(a) ? (
              <>
                {row(F('profit', 'Profit before interest, depreciation and tax', 'amount'))}
                {row(F('depreciation', 'Depreciation', 'amount', true))}
                {hasCc(a) && row(F('interestOther', 'Interest on the limit', 'amount'))}
              </>
            ) : (
              <>
                {row(F('pbt', 'Profit before tax', 'amount'))}
                {row(F('tax', 'Tax', 'amount'))}
                {row(F('depreciation', 'Depreciation', 'amount'))}
                {hasTerm(a) && row(F('interestTL', 'Interest on term loans', 'amount'))}
                {hasTerm(a) && row(F('principalTL', 'Term-loan principal repaid', 'amount'))}
                {hasCc(a) && row(F('interestOther', 'Interest on the limit', 'amount'))}
              </>
            )}
            {row(F('growth', 'Profit grows a year', 'pct'))}
          </tbody>
          {past && (
            <tbody class="derived">
              <tr><th scope="row">Profit before interest, depreciation and tax</th><td class="num"><span class="val strong">₹{pastLine('pbdit')?.values[0]}</span></td></tr>
              <tr><th scope="row">Cash available for debt service</th><td class="num"><span class="val strong">₹{pastLine('available')?.values[0]}</span></td></tr>
              <tr><th scope="row">DSCR that year</th><td class="num"><span class="val strong">{pastLine('dscr')?.values[0]}</span></td></tr>
            </tbody>
          )}</table>
        </Table>

        <Table title="The borrower">
          <table class="kv"><tbody>
            <tr><th scope="row">Who borrows</th><td class="num"><span class="val">{WHO_TEXT[a.who ?? '']}</span></td></tr>
            <tr><th scope="row">Books</th><td class="num"><span class="val">{isNew(a) ? 'A new business' : `Audited to FY ${a.books}`}</span></td></tr>
            {row(F('taxPct', 'Tax rate', 'pct', true), true)}
            {a.who === 'proprietor' && row(F('drawings', 'Taken home a month', 'amount', true), true)}
          </tbody></table>
        </Table>

        <Table title="Loans running">
          {hasTerm(a) && a.loans.some(cardOk) ? (
            <div class="scroll">
              <table class="grid"><thead><tr><th>Loan</th><th class="num">Amount</th><th class="num">Rate</th><th class="num">Taken</th><th class="num">Term</th></tr></thead>
                <tbody>{a.loans.filter(cardOk).map((c, i) => (
                  <tr><th scope="row">Term loan {i + 1}</th><td class="num">{amt(c.amount)}</td><td class="num">{c.rate}%</td><td class="num">{monthText(c.taken)}</td><td class="num">{c.tenure} months</td></tr>
                ))}</tbody></table>
            </div>
          ) : <p class="nil">{hasCc(a) ? 'No term loans. The limit’s interest is in the books above.' : 'None. Nothing is repaid today.'}</p>}
        </Table>

        <Table title="What we assumed" note="Each holds until you change it in Professional" wide>
          <div class="scroll">
            <table class="grid assumptions"><thead><tr><th>What</th><th>Taken as</th><th class="why-col">Why</th></tr></thead>
              <tbody>{p.assumed.map((x) => <tr><th scope="row">{x.what}</th><td class="taken">{x.brief ?? x.shown}</td><td class="why-col">{x.reason ?? x.why}</td></tr>)}</tbody></table>
          </div>
        </Table>
      </div>
      <div class="stage-nav">
        <button type="button" class="btn btn-quiet" onClick={back}>Back to the questions</button>
        <button type="button" class="btn btn-main" disabled={!!(p.needs.length || p.blocked)} onClick={toAnswer}>See the answer</button>
      </div>
      {(p.needs.length > 0 || p.blocked) && <p class="needs" role="status">{p.blocked ?? `Still needed: ${p.needs.join('; ')}`}</p>}
    </div>
  );
}

// ---------- Stage 3: the answer, the analysis, the play ----------

const SHORT: Record<string, string> = {
  'Add: other non-cash charges (amortisation, amounts written off)': 'Add: other non-cash charges',
};

function Statement({ w }: { w: ReturnType<typeof work> }) {
  const st = w.p.statement!, part = w.p.partYears ?? {}, low = w.p.lowestYear;
  const lines = st.lines.filter((l) => l.kind || !l.n || l.n.some((x) => Math.abs(x ?? 0) > 0.5));
  const target = w.p.verdict?.rows?.find((r) => r.id === 'minimum')?.target;
  return (
    <div class="scroll statement-wrap" tabIndex={0} aria-label="The DSCR statement, year by year">
      <table class="statement">
        <thead><tr>
          <th scope="col" class="lbl">Financial year</th>
          {st.years.map((y) => <th scope="col" class={`num${y === low ? ' is-low' : ''}`}>{y}{part[y] && <sup>p</sup>}</th>)}
          <th scope="col" class="num tot">Whole loan</th>
        </tr></thead>
        <tbody>{lines.map((l) => {
          if (l.kind === 'head') return <tr class="r-head"><th scope="rowgroup" colSpan={st.years.length + 2}>{l.label}</th></tr>;
          const cls = l.kind === 'total' ? 'r-total' : l.kind === 'ratio' ? 'r-ratio' : '';
          return (
            <tr class={cls}>
              <th scope="row" class="lbl">{SHORT[l.label] ?? l.label}</th>
              {l.values.map((v, i) => {
                const short = l.kind === 'ratio' && target !== undefined && l.n && (l.n[i] ?? 0) < target;
                return <td class={`num${st.years[i] === low ? ' is-low' : ''}${short ? ' is-short' : ''}`}>{v}</td>;
              })}
              <td class="num tot">{l.total?.text ?? ''}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

function YearBars({ w }: { w: ReturnType<typeof work> }) {
  const st = w.p.statement!, A = st.lines.find((l) => l.id === 'available'), B = st.lines.find((l) => l.id === 'service');
  if (!A?.n || !B?.n) return null;
  const an = A.n.map((x) => x ?? 0), bn = B.n.map((x) => x ?? 0), top = Math.max(...an, ...bn, 1);
  const marks = w.p.marks ?? [];
  return (
    <div class="bars" role="table" aria-label="Cash available against debt service, each year">
      <div class="bars-key" aria-hidden="true"><span><i class="k-a" />Cash available</span><span><i class="k-b" />Debt service</span><span class="k-r">DSCR</span></div>
      {st.years.map((y, i) => {
        const m = marks.find((x) => x.fy === y);
        return (
          <div class={`bar-row${y === w.p.lowestYear ? ' is-low' : ''}`} role="row">
            <span class="bar-fy" role="rowheader">{y}{w.p.partYears?.[y] && <sup>p</sup>}</span>
            <span class="bar-pair" role="cell">
              <span class="bar bar-a" style={{ width: `${(an[i] / top) * 100}%` }}><span class="sr">Cash available ₹{A.values[i]}</span></span>
              <span class="bar bar-b" style={{ width: `${(bn[i] / top) * 100}%` }}><span class="sr">Debt service ₹{B.values[i]}</span></span>
            </span>
            <span class={`bar-r${m && !m.meets ? ' is-short' : ''}`} role="cell">{m?.dscr ?? ''}</span>
          </div>
        );
      })}
    </div>
  );
}

type LeverId = 'amount' | 'rate' | 'years' | 'growth' | 'profit';
interface Lever { id: LeverId; label: string; min: number; max: number; step: number; base: number; show: (v: number) => string; apply: (a: Answers, v: number) => Answers; why: string; pct?: boolean }

function leversOf(a: Answers): Lever[] {
  const amount = amountOf(a.amount) ?? 0, rate = numberOf(a.rate) ?? 0, years = numberOf(a.years) ?? 1, growth = numberOf(a.growth) ?? 0;
  const lakh = 1e5, amtStep = amount >= 1e7 ? 5 * lakh : amount >= 1e6 ? lakh : 10000;
  return [
    { id: 'profit', label: 'Profit, every year', min: -50, max: 50, step: 5, base: 0, pct: true, show: (v) => (v === 0 ? 'As entered' : `${v > 0 ? '+' : '−'}${Math.abs(v)}%`), apply: (x) => x, why: 'Every year’s profit moves by the same share; the tax moves with it, so the cash moves a little less.' },
    { id: 'rate', label: 'Interest rate', min: Math.max(0.5, Math.round((rate - 4) * 4) / 4), max: Math.round((rate + 6) * 4) / 4, step: 0.25, base: rate, show: (v) => `${v.toFixed(2).replace(/\.?0+$/, '')}% a year`, apply: (x, v) => ({ ...x, rate: String(v) }), why: 'A higher rate puts more interest in every instalment, so more of each year’s cash goes to the lender.' },
    { id: 'amount', label: 'Loan amount', min: Math.max(amtStep, Math.round(amount * 0.25 / amtStep) * amtStep), max: Math.round(amount * 2 / amtStep) * amtStep, step: amtStep, base: amount, show: (v) => rs(v), apply: (x, v) => ({ ...x, amount: String(v) }), why: 'Every instalment moves with the loan; what the business earns does not.' },
    { id: 'years', label: 'Term', min: 1, max: Math.min(30, Math.max(years + 8, 10)), step: 1, base: years, show: (v) => `${v} ${v === 1 ? 'year' : 'years'}`, apply: (x, v) => ({ ...x, years: String(v) }), why: 'A longer term spreads the same loan over more instalments, so each year repays less, though more interest is paid in all.' },
    { id: 'growth', label: 'Profit growth', min: -10, max: Math.max(30, growth + 10), step: 1, base: growth, show: (v) => `${v}% a year`, apply: (x, v) => ({ ...x, growth: String(v) }), why: 'Growth lifts each later year more than the one before; the first year moves least.' },
  ];
}

function Play({ a, set, w }: { a: Answers; set: (p: Partial<Answers>) => void; w: ReturnType<typeof work> }) {
  const levers = useMemo(() => leversOf(a), [a]);
  const [id, setId] = useState<LeverId>('rate');
  const lv = levers.find((l) => l.id === id)!;
  const [v, setV] = useState(lv.base);
  useEffect(() => setV(lv.base), [id, lv.base]);
  const before = useMemo(() => light(a, MONTH), [a]);
  const after = useMemo(() => (lv.pct ? light(a, MONTH, v || undefined) : light(lv.apply(a, v), MONTH)), [a, id, v]);
  const changed = v !== lv.base;
  const target = w.p.verdict?.rows?.find((r) => r.id === 'minimum')?.targetText ?? a.targetMinimum;
  const avgTarget = w.p.verdict?.rows?.find((r) => r.id === 'average')?.targetText ?? a.targetAverage;
  return (
    <div class="play">
      <div class="play-levers" role="radiogroup" aria-label="The number to change">
        {levers.map((l) => (
          <button type="button" role="radio" aria-checked={l.id === id} class="lever" onClick={() => setId(l.id)}>
            <span>{l.label}</span><span class="lever-now">{l.show(l.base)}</span>
          </button>
        ))}
      </div>
      <div class="play-main">
        <div class="slider">
          <div class="slider-head">
            <label for="lever">{lv.label}</label>
            <output for="lever" class={changed ? 'is-changed' : ''}>{lv.show(v)}</output>
          </div>
          <input id="lever" type="range" min={lv.min} max={lv.max} step={lv.step} value={v} onInput={(e) => setV(Number((e.target as HTMLInputElement).value))}
            style={{ '--at': `${((v - lv.min) / (lv.max - lv.min)) * 100}%`, '--base': `${((lv.base - lv.min) / (lv.max - lv.min)) * 100}%` } as Record<string, string>} />
          <div class="slider-ends"><span>{lv.show(lv.min)}</span><span>As entered: {lv.show(lv.base)}</span><span>{lv.show(lv.max)}</span></div>
        </div>
        <table class="grid compare">
          <thead><tr><th>Reading</th><th class="num">As entered</th><th class="num">With the change</th></tr></thead>
          <tbody>
            <tr><th scope="row">{before.emi?.startsWith('EMI') ? 'EMI' : 'First instalment'}</th><td class="num">{figureOf(before.emi) ?? '–'}</td><td class="num strong">{after.needs ? '–' : figureOf(after.emi)}</td></tr>
            <tr><th scope="row">Average DSCR <span class="bench">needs {avgTarget}</span></th><td class="num">{ratio(before.average)}</td><td class={`num strong${after.average !== undefined && after.average < Number(avgTarget) ? ' is-short' : ''}`}>{after.needs ? '–' : ratio(after.average)}</td></tr>
            <tr><th scope="row">Lowest year <span class="bench">needs {target}</span></th><td class="num">{ratio(before.lowest)}</td><td class={`num strong${after.lowest !== undefined && after.lowest < Number(target) ? ' is-short' : ''}`}>{after.needs ? '–' : ratio(after.lowest)}</td></tr>
            <tr class="r-verdict"><th scope="row">Verdict</th><td class="num">{before.meets ? 'Meets' : 'Falls short'}</td><td class={`num strong ${after.meets ? 'is-ok' : 'is-short'}`}>{after.needs ? '–' : after.meets ? 'Meets' : 'Falls short'}</td></tr>
          </tbody>
        </table>
        <div class="explain" aria-live="polite">
          <p>{changed ? explain(lv, v, before, after, target) : `Move the slider to see what ${lv.label.toLowerCase()} does to the answer.`}</p>
          <p class="why">{lv.why}</p>
        </div>
        <div class="play-actions">
          <button type="button" class="btn btn-quiet" disabled={!changed} onClick={() => setV(lv.base)}>Reset</button>
          {!lv.pct && <button type="button" class="btn btn-main" disabled={!changed || after.needs} onClick={() => set(Object.fromEntries(Object.entries(lv.apply(a, v)).filter(([k, x]) => (a as unknown as Record<string, unknown>)[k] !== x)) as Partial<Answers>)}>Keep this change</button>}
        </div>
      </div>
    </div>
  );
}

/** One plain explanation of the change, every figure in it the engine's reading before and after. */
function explain(lv: Lever, v: number, b: Light, c: Light, target: string): string {
  if (c.needs) return 'The engine cannot work this out on these terms; try a value nearer the one entered.';
  const lead = {
    profit: `With every year’s profit ${v > 0 ? 'up' : 'down'} ${Math.abs(v)}%`,
    rate: `At ${lv.show(v)} instead of ${lv.show(lv.base)}`,
    amount: `Borrowing ${lv.show(v)} instead of ${lv.show(lv.base)}`,
    years: `Over ${lv.show(v)} instead of ${lv.show(lv.base)}`,
    growth: `With profit growing ${lv.show(v)} instead of ${lv.show(lv.base)}`,
  }[lv.id];
  const eb = figureOf(b.emi), ec = figureOf(c.emi);
  const emi = eb === ec ? `the instalment stays ${ec}` : `the ${b.emi?.startsWith('EMI') ? 'EMI' : 'first instalment'} is ${ec} instead of ${eb}`;
  const sameYear = b.lowestFy === c.lowestFy;
  const low = `The lowest year${sameYear ? `, FY ${c.lowestFy},` : ` becomes FY ${c.lowestFy}, which`} covers its debt service ${ratio(c.lowest)} times${sameYear ? `, ${c.lowest === b.lowest ? 'as' : (c.lowest ?? 0) < (b.lowest ?? 0) ? 'down from' : 'up from'} ${ratio(b.lowest)}` : ` (FY ${b.lowestFy} was ${ratio(b.lowest)})`}; lenders look for ${target}.`;
  const end = b.meets && !c.meets ? 'That falls short of the lender’s benchmarks.' : !b.meets && c.meets ? 'That now meets the lender’s benchmarks.' : c.meets ? 'It still meets both benchmarks.' : 'It still falls short.';
  return `${lead}, ${emi}. ${low} ${end}`;
}

/** What moves the lowest year most: each number nudged both ways on the engine, drawn about the reading as entered. */
function Swings({ a, w }: { a: Answers; w: ReturnType<typeof work> }) {
  const base = useMemo(() => light(a, MONTH), [a]);
  const rows = useMemo(() => {
    const amount = amountOf(a.amount) ?? 0, rate = numberOf(a.rate) ?? 0, years = numberOf(a.years) ?? 1, g = numberOf(a.growth) ?? 0;
    const sw: { label: string; lo: string; hi: string; l: Light; h: Light }[] = [
      { label: 'Profit, every year', lo: '10% less', hi: '10% more', l: light(a, MONTH, -10), h: light(a, MONTH, 10) },
      { label: 'Interest rate', lo: `${rate - 1}%`, hi: `${rate + 1}%`, l: light({ ...a, rate: String(rate + 1) }, MONTH), h: light({ ...a, rate: String(Math.max(0.25, rate - 1)) }, MONTH) },
      { label: 'Loan amount', lo: '20% more', hi: '20% less', l: light({ ...a, amount: String(Math.round(amount * 1.2)) }, MONTH), h: light({ ...a, amount: String(Math.round(amount * 0.8)) }, MONTH) },
      { label: 'Term', lo: `${Math.max(1, years - 2)} years`, hi: `${years + 2} years`, l: light({ ...a, years: String(Math.max(1, years - 2)) }, MONTH), h: light({ ...a, years: String(years + 2) }, MONTH) },
      { label: 'Profit growth', lo: `${g - 3}% a year`, hi: `${g + 3}% a year`, l: light({ ...a, growth: String(g - 3) }, MONTH), h: light({ ...a, growth: String(g + 3) }, MONTH) },
    ];
    // The rate's low reading is at the higher rate; keep the label with its reading.
    sw[1].lo = `${rate + 1}%`; sw[1].hi = `${Math.max(0.25, rate - 1)}%`;
    return sw.filter((r) => r.l.lowest !== undefined && r.h.lowest !== undefined).sort((x, y) => Math.abs(y.h.lowest! - y.l.lowest!) - Math.abs(x.h.lowest! - x.l.lowest!));
  }, [a]);
  if (!rows.length || base.lowest === undefined) return null;
  const target = Number(w.p.verdict?.rows?.find((r) => r.id === 'minimum')?.target ?? a.targetMinimum);
  const vals = rows.flatMap((r) => [r.l.lowest!, r.h.lowest!]).concat(base.lowest, target);
  const lo = Math.min(...vals) * 0.92, hi = Math.max(...vals) * 1.04;
  const x = (n: number) => `${((n - lo) / (hi - lo)) * 100}%`;
  return (
    <div class="swings">
      <h3>{rows[0].label} moves the answer most</h3>
      <p class="sub">The lowest year’s DSCR as each number is nudged both ways, the others held as entered.</p>
      <div class="swing-scale" aria-hidden="true">
        <span class="mark mark-base" style={{ left: x(base.lowest) }}><b>{ratio(base.lowest)}</b> as entered</span>
        <span class="mark mark-target" style={{ left: x(target) }}><b>{ratio(target)}</b> lender</span>
      </div>
      <div class="swing-rows">
        {rows.map((r) => {
          const a1 = Math.min(r.l.lowest!, r.h.lowest!), b1 = Math.max(r.l.lowest!, r.h.lowest!);
          return (
            <div class="swing">
              <span class="swing-label">{r.label}</span>
              <span class="swing-track">
                <span class="swing-base" style={{ left: x(base.lowest!) }} />
                <span class="swing-target" style={{ left: x(target) }} />
                <span class="swing-bar" style={{ left: x(a1), width: `calc(${x(b1)} - ${x(a1)})` }} />
                <span class="swing-end swing-lo" style={{ left: x(r.l.lowest!) }}>{ratio(r.l.lowest)}<small>{r.lo}</small></span>
                <span class="swing-end swing-hi" style={{ left: x(r.h.lowest!) }}>{ratio(r.h.lowest)}<small>{r.hi}</small></span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Room({ w }: { w: ReturnType<typeof work> }) {
  const b = w.p.reach?.breaks, L = w.p.largest, f = w.p.fewest;
  const rows: [string, string, string][] = [];
  if (L?.most !== undefined) rows.push(['Largest loan on these terms', rs(L.most), L.limit ? `Set by ${L.limit}` : '']);
  if (f?.fewest !== undefined) rows.push(['Shortest term that works', `${f.fewest} instalments`, f.now ? `${f.now} as entered` : '']);
  if (b?.pbdit) rows.push([b.pbdit.way === 'fall' ? 'Profit can fall before the lowest year misses' : 'Profit must rise for the lowest year to meet it', b.pbdit.pct ?? b.pbdit.by, b.pbdit.pct ? b.pbdit.by : '']);
  if (b?.rate && !b.short) rows.push(['Rate can rise by', 'beyond' in b.rate ? `over ${b.rate.beyond.replace(/ points?$/, '')}` : b.rate.points.replace(/ points?$/, ''), 'percentage points, before the lowest year misses']);
  if (b?.headroom) rows.push([b.short ? 'Cash short of the benchmark' : 'Cash to spare over the benchmark', b.headroom, `In the lowest year, FY\u00a0${b.fy}, at ${b.bench}`]);
  if (b?.depreciation && 'nil' in b.depreciation) rows.push(['Lowest year, if depreciation were nil', b.depreciation.nil, `FY ${b.depreciation.fy}`]);
  else if (b?.depreciation && 'pct' in b.depreciation) rows.push(['Depreciation can fall before it misses', b.depreciation.pct, b.depreciation.by]);
  if (!rows.length) return null;
  return (
    <table class="grid room"><thead><tr><th>Measure</th><th class="num">Room</th><th class="note-col">Note</th></tr></thead>
      <tbody>{rows.map(([k, v, n]) => <tr><th scope="row">{k}</th><td class="num strong">{v}</td><td class="note-col">{n}</td></tr>)}</tbody></table>
  );
}

function AnswerView({ a, set, w, toCase }: { a: Answers; set: (p: Partial<Answers>) => void; w: ReturnType<typeof work>; toCase: () => void }) {
  const { p, reading } = w;
  if (!p.statement || !p.verdict) return <div class="stage-head"><h1>Not yet</h1><p class="lede">{reading.text}</p><button class="btn btn-main" onClick={toCase}>Back to your case</button></div>;
  const ok = p.verdict.meets, hero = reading.hero;
  const rowOf = (id: string) => p.verdict!.rows?.find((r) => r.id === id);
  const min = rowOf('minimum'), avg = rowOf('average');
  return (
    <div class="answer">
      <section class="verdict" aria-labelledby="v-title">
        <div class="verdict-main">
          <p class={`verdict-head ${ok ? 'is-ok' : 'is-short'}`}><svg viewBox="0 0 20 20" aria-hidden="true">{ok ? <path d="M4 10.5l4 4 8-9" /> : <path d="M5 5l10 10M15 5L5 15" />}</svg>{p.verdict.head ?? (ok ? 'Meets the benchmarks' : 'Falls short')}</p>
          <h1 id="v-title" class="verdict-line">{hero ? <>{hero.who} {hero.lead}</> : reading.text}</h1>
          {hero && <p class="bottom-line"><span>{hero.figure}</span></p>}
          {hero?.tail && <p class="verdict-tail">{hero.tail}</p>}
        </div>
        <table class="keyfig"><tbody>
          <tr><th scope="row">Average DSCR</th><td class={`num big${avg && !avg.ok ? ' is-short' : ''}`}>{p.average}</td><td class="bench-cell">lender asks {avg?.targetText}</td></tr>
          <tr><th scope="row">Lowest year</th><td class={`num big${min && !min.ok ? ' is-short' : ''}`}>{p.lowest}</td><td class="bench-cell">FY {p.lowestYear}, asks {min?.targetText}</td></tr>
          <tr><th scope="row">{p.loanLine?.instalment.startsWith('EMI') ? 'EMI' : 'First instalment'}</th><td class="num big">{figureOf(p.loanLine?.instalment)}</td><td class="bench-cell">{/quarter/.test(p.loanLine?.instalment ?? '') ? 'a quarter' : 'a month'}</td></tr>
          <tr><th scope="row">Interest over the loan</th><td class="num big">{p.loanLine?.totalInterest}</td><td class="bench-cell">{a.years} years</td></tr>
        </tbody></table>
      </section>

      <section class="block">
        <header class="block-head"><h2>Year by year</h2><p>Cash the business has for the loan, against what it must repay that year.</p></header>
        <YearBars w={w} />
        {Object.keys(p.partYears ?? {}).length > 0 && <p class="foot"><sup>p</sup> A part year: {Object.entries(p.partYears!).map(([y, t]) => `FY ${y}, ${t.replace(/^part year, /, '')}`).join('; ')}.</p>}
      </section>

      <section class="block">
        <header class="block-head"><h2>How much room there is</h2><p>How far the case can move before the lowest year misses {min?.targetText}.</p></header>
        <div class="analysis">
          <Room w={w} />
          <Swings a={a} w={w} />
        </div>
      </section>

      <section class="block block-play">
        <header class="block-head"><h2>Try a change</h2><p>Pick one number and move it. The engine works the case again; the words say what changed and why.</p></header>
        <Play a={a} set={set} w={w} />
      </section>

      <section class="block">
        <header class="block-head"><h2>The statement</h2><p>Every figure above comes from these lines. Amounts in rupees; financial years April to March.</p></header>
        <Statement w={w} />
        <p class="foot">Rests on {p.assumed.length} assumptions, each listed on <button type="button" class="link" onClick={toCase}>your case</button>. {p.cashLine?.text}</p>
      </section>
    </div>
  );
}

// ---------- The page ----------

function App() {
  const EXAMPLE = typeof location !== 'undefined' && location.hash.startsWith('#example');
  const [a, setA] = useState<Answers>(() => (EXAMPLE ? exampleAnswers(MONTH) : blankAnswers(MONTH)));
  const [pro, setPro] = useState(false);
  const [stage, setStage] = useState<Stage>(() => (EXAMPLE ? (location.hash === '#example-case' ? 'case' : 'answer') : 'ask'));
  const [at, setAt] = useState(0);
  const [settled, setSettled] = useState(a);
  useEffect(() => { const t = setTimeout(() => setSettled(a), stage === 'ask' ? 250 : 0); return () => clearTimeout(t); }, [a, stage]);
  const w = useMemo(() => work(settled, MONTH), [settled]);
  const set = (patch: Partial<Answers>) => setA((x) => ({ ...x, ...patch }));
  const to = (s: Stage) => { setStage(s); window.scrollTo({ top: 0 }); };
  const steps = stepsOf(a, pro, MONTH);
  const allDone = steps.every((s) => stepDone(s, a, pro));
  const canAnswer = allDone && !w.p.needs.length && !w.p.blocked;
  const assumedList = w.p.assumed.map((x) => ({ what: x.what, brief: x.brief ?? x.shown }));
  const STAGES: { id: Stage; label: string; open: boolean }[] = [
    { id: 'ask', label: 'Questions', open: true }, { id: 'case', label: 'Your case', open: allDone }, { id: 'answer', label: 'The answer', open: canAnswer },
  ];
  return (
    <>
      <header class="top">
        <div class="top-in">
          <p class="brand"><b>Arthaganit</b><span>Will the business repay the loan?</span></p>
          <ol class="stages">
            {STAGES.map((s, i) => (
              <li><button type="button" aria-current={stage === s.id ? 'step' : undefined} disabled={!s.open} onClick={() => to(s.id)}><span class="n">{i + 1}</span>{s.label}</button></li>
            ))}
          </ol>
          <div class="mode" role="group" aria-label="How much to ask">
            <button type="button" aria-pressed={!pro} onClick={() => setPro(false)}>Simple</button>
            <button type="button" aria-pressed={pro} onClick={() => setPro(true)}>Professional</button>
          </div>
        </div>
      </header>
      <main class="page">
        {stage === 'ask' && (
          <div class="ask-layout">
            <div>
              <Ask a={a} set={set} pro={pro} at={at} go={setAt} done={() => to('case')} />
              {!a.amount && at === 0 && <p class="example">Or <button type="button" class="link" onClick={() => { setA(exampleAnswers(MONTH)); setAt(0); to('case'); }}>open a worked example</button>: Kiran Precision Works, a machine loan. A made-up case.</p>}
            </div>
            <SoFar a={a} pro={pro} assumed={assumedList} />
          </div>
        )}
        {stage === 'case' && <CaseView a={a} set={set} w={w} back={() => to('ask')} toAnswer={() => to('answer')} />}
        {stage === 'answer' && <AnswerView a={a} set={set} w={w} toCase={() => to('case')} />}
      </main>
      <footer class="foot-page"><p>Every figure here is worked out by Arthaganit’s engine from what you typed. Nothing leaves this page.</p></footer>
    </>
  );
}

render(<App />, document.getElementById('app')!);
