/**
 * The eligibility as Rahul drew it in Claude Design (ELIG23 point 21, D-UX-449): his canvas's layout, parts, CSS and motion
 * (`canvas.css`, copied as drawn), wired to our engine. A rail of the walk on the left (the bending line, ELIG23 point 1),
 * one question in the middle, and on the right the case written down on a sheet of paper as it is typed, every figure on it
 * changed in place; after the last answer a rule, the findings, and the report's pages stacked behind the sheet. On a phone
 * the sheet is a strip pinned at the top, pulled down and pushed up. Nothing here works out a figure (rule 12): the boxes
 * are the engine's questions (`questions`), read and written through `ask.ts`; every figure shown is the engine's
 * (`typedPeriods`, `yearFigure`, `yearTotals`, `otherPeriod`, the answer's own).
 */
import './eligibility.css';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LOANS, PRESUMPTIVE, PROFIT, SIMPLE, STREAMS, incomeRule, simpleCounts, ticksFor, otherPeriod, typedPeriods, yearFigure, yearTotals, type CountedLine, type EligInput, type IncomeKind, type IncomeLine, type Question, type Step } from '../../../../engine/eligibility';
import { rs } from '../../../../engine/util';
import { Sheet as Dialog } from '../../worked/Sheet';
import { key, boxText, readAnswer, LOAN_TYPES, type Def } from '../../eligibility/ask';
import { Boxes, useBox, yearNames, type SheetProps } from '../../eligibility/Sheet';
import type { Stop, WizardProps } from '../../eligibility/Wizard';
import { keypad } from '../../fields';
import { hasCover, type CoverState, type View } from '../../eligibility/Report';
import type { CoverStyle } from '../../doc/cover-art';
import type { Doc } from '../../doc/doc';
import { sheetOfPart } from '../../Paper';
import { COVERS, PilePull, flyCover, isPhone, isStill, paintCovers, whenLettered, type CoverSays } from '../../ui/paper-shell';
import { Tune, type Tuning } from './Tune';
import type { SheetFindings } from '../../worked/LiveSheet';

/** The report's parts the page hands the walk (ELIG23 point 20): the paper with its cover, the cover's state, the downloads. */
export interface WalkReport { doc: Doc; c: CoverState; put: (f: (c: CoverState) => CoverState) => void; says: CoverSays; view: View; onView: (v: View) => void; downloads: ComponentChildren }

type Group = 'loan' | 'people' | 'property' | 'rate' | 'report';
const GROUP_OF: Record<string, Group> = { loan: 'loan', purpose: 'loan', mind: 'loan', who: 'people', running: 'people', letting: 'property', price: 'property', lease: 'property', property: 'property', newLoan: 'rate', ways: 'rate', answer: 'report' };
export const groupOf = (s: Stop): Group => (s.who ? 'people' : GROUP_OF[s.id] ?? 'loan');

/** The canvas's own words for an income, where it has them; else the engine's. */
const SAID: Partial<Record<IncomeKind, string>> = {
  salary: 'Salary', business: 'Proprietor net profit', remuneration: 'Partner’s remuneration', capital: 'Interest from firm', exempt: 'Exempt profit',
  director: 'Director’s salary', dividend: 'Dividend', interest: 'Interest income', profession: 'Professional fees', commission: 'Commission', rent: 'Rent',
  pension: 'Pension', huf: 'HUF income', bonus: 'Annual bonus',
};
const said = (k: IncomeKind) => SAID[k] ?? incomeRule(k).label;
/** The canvas's list first, in its order; then the engine's other kinds. */
const FIRST: IncomeKind[] = ['salary', 'bonus', 'business', 'remuneration', 'capital', 'exempt', 'director', 'dividend', 'interest', 'profession', 'commission', 'rent', 'pension', 'huf'];

/** The boxes the income grid draws itself: an income's figure a year, its depreciation, and the return's rows. */
type Row = 'figure' | 'dep' | 'tax' | 'other' | 'total';
const CELL: Partial<Record<Question['id'], [row: Row, y: 0 | 1 | 2]>> = {
  gross: ['figure', 0], profit: ['figure', 0], amount: ['figure', 0], pension: ['figure', 0], priorProfit: ['figure', 1], priorAmount: ['figure', 1], prior2Profit: ['figure', 2], prior2Amount: ['figure', 2],
  depreciation: ['dep', 0], priorDepreciation: ['dep', 1], prior2Depreciation: ['dep', 2],
  itrTax: ['tax', 0], itrTaxPrior: ['tax', 1], itrTaxPrior2: ['tax', 2], itrOther: ['other', 0], itrOtherPrior: ['other', 1], itrOtherPrior2: ['other', 2],
  itrTotal: ['total', 0], itrTotalPrior: ['total', 1], itrTotalPrior2: ['total', 2],
};
const PERSON: Question['id'][] = ['dob', 'name', 'does'];
/** The EMIs paid now, drawn as the EMI box and its rows (ELIG23 point 7). */
const EMI_ROW: Question['id'][] = ['loanEmi', 'loanEnds', 'loanType', 'loanShare'];

/** The canvas's screens of this case, in its order. Every question the engine asks sits in exactly one screen; `shows`
 * keeps Simple's (Expert's added boxes wait in Expert). Three questions are the walk's own, each written
 * where the engine reads it: the retirement age, and the loan in mind's EMI afforded (the amount and the years are the
 * engine's, moved up from the rate's screen). Each applicant's EMIs paid now sit on their income screen, under the
 * income tax, as on the canvas. */
export function canvasStops(steps: Step[], input: EligInput, many: number, shows?: (q: Question) => boolean): Stop[] {
  const out: Stop[] = [], see = (qs: Question[]) => (shows ? qs.filter(shows) : qs);
  const aim = input.loan !== 'nce' && input.loan !== 'lrd';
  // The amount and the tenure are the engine's last questions; the canvas asks them second, so they are asked here, written
  // where the engine reads them, and left off the rate's screen.
  const moved = aim ? steps.find((s) => s.id === 'newLoan')?.questions.filter((q) => q.id === 'wanted' || q.id === 'years') ?? [] : [];
  const mind: Question[] = [{ id: 'wanted', step: 'newLoan', answered: (input.wanted ?? 0) > 0, optional: true }, { id: 'years', step: 'newLoan', answered: (input.years ?? 0) > 0, optional: true }];
  const grids = new Set(input.loan === 'pension' ? [] : steps.filter((s) => s.id === 'applicant').map((s) => s.who!));
  const emis = (w: number) => see(steps.find((s) => s.id === 'running')?.questions.filter((q) => q.who === w) ?? []);
  for (const st of steps) {
    if (st.id === 'applicant') {
      const w = st.who!, a = input.applicants[w - 1], one = many <= 1, name = a?.name?.trim();
      const whose = one ? 'Your' : `${name || `Applicant ${w}`}’s`;
      if (input.loan === 'pension') { out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant', qs: see(st.questions), steps: ['applicant'] }); continue; }
      const retire: Question = { id: 'retireAge', step: 'applicant', who: w, answered: Boolean(a && ((a.retireAge ?? 0) > 0 || a.noRetire)), optional: true };
      out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant',
        qs: [...see(st.questions.filter((q) => PERSON.includes(q.id))), retire], steps: ['applicant'] });
      out.push({ id: `g${w}`, kind: 'grid', who: w, title: 'Income', ask: `${whose} income, year by year`, why: 'Figures before tax. Set each one to monthly or yearly.',
        qs: [...see(st.questions.filter((q) => !PERSON.includes(q.id))), ...emis(w)], steps: ['applicant', 'running'] });
      continue;
    }
    const id = st.id === 'letting' ? 'property' : st.id, last = out[out.length - 1];
    const qs = see(st.questions.filter((q) => !moved.includes(q) && !(st.id === 'running' && q.who !== undefined && grids.has(q.who))));
    if (last?.id === id) { last.qs.push(...qs); last.steps.push(st.id); continue; }
    const [title, ask, why] = TITLES[id]?.(input) ?? [st.id, st.id];
    if (qs.length || id === 'loan') out.push({ id, kind: 'boxes', title, ask, why, qs, steps: [st.id] });
    if (aim && (id === 'purpose' || (id === 'loan' && input.loan !== 'home' && input.loan !== undefined))) {
      const afford: Question = { id: 'afford', step: 'newLoan', answered: (input.afford ?? 0) > 0, optional: true };
      out.push({ id: 'mind', kind: 'boxes', title: 'In mind', ask: 'The loan you have in mind', why: 'All three can stay blank: the answer then shows the maximum loan and tenure.', qs: [...mind, afford], steps: ['newLoan'] });
    }
  }
  out.push({ id: 'answer', kind: 'answer', title: 'The report', ask: 'Your report', qs: [], steps: [] });
  return out;
}
const TITLES: Record<string, (i: EligInput) => [string, string, string?]> = {
  loan: () => ['Loan', 'The loan and its use'],
  purpose: () => ['The home', 'The kind of home'],
  who: () => ['Who applies', 'Applicants', 'Applying with someone lets their income count too.'],
  running: () => ['EMIs now', 'Existing EMIs', 'Each existing loan, with the month it ends.'],
  price: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : ['The purchase', 'The purchase']),
  lease: () => ['The lease', 'The lease'],
  property: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : i.loan === 'consumer' ? ['The purchase', 'The purchase'] : ['The property', 'The property']),
  newLoan: () => ['Interest, tenure', 'Interest and tenure'],
  ways: () => ['Repayment', 'Repayment options', 'Leave any of these blank: the report still shows each repayment option.'],
};

const leftAt = (s: Stop) => [...s.qs, ...(s.also ?? [])].filter((q) => !q.optional && !q.answered).length;
const counted = (line?: CountedLine, l?: IncomeLine) => (l?.kind === 'cash' ? 'Never counts' : line?.out === 'unticked' || line?.out === 'notHome' || line?.out === 'not3' ? 'Does not count' : undefined);
const toward = (per?: string) => (per === 'a month' ? 'month' : per === 'a year' ? 'year' : undefined);

/** The canvas's field: its name, the box with ₹ before and the period after, and under it what the box needs said. */
function Fld({ p, q }: { p: SheetProps; q: Question }) {
  const d = p.def(q), b = useBox(q, d, p.today, p.put), id = `cell-${key(q).replace(/[^a-z0-9]+/gi, '-')}`;
  const money = d.type === 'money', num = money || d.type === 'num', v = b.v;
  const other = money && typeof v === 'number' && v > 0 && toward(d.per) ? `${rs(Math.round(otherPeriod(v, toward(d.per)!)))} ${d.per === 'a month' ? 'a year' : 'a month'}` : undefined;
  const ph = d.type === 'date' ? 'dd-mm-yyyy' : d.type === 'month' ? 'mm-yyyy' : q.optional ? (d.skip && d.skip.length < 16 ? d.skip : 'Optional') : d.hint && d.hint.length < 16 ? d.hint : '';
  const long = v === undefined && d.hint && !(d.hint.length < 16) ? d.hint : undefined;
  return <label data-cell={key(q)} data-box={d.type} data-per={d.per} data-optional={q.optional || undefined} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    <span class="lab">{p.said === key(q) ? <span class="sr-only">{d.short}</span> : d.short}</span>
    <span class="fld" data-bad={b.bad ? '' : undefined}>{money && <span style={{ color: 'var(--mut)' }}>₹</span>}
      <input id={id} type="text" autocomplete="off" inputMode={d.type === 'text' ? undefined : keypad(undefined, num ? 'decimal' : 'numeric')} aria-label={d.label} placeholder={ph}
        aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} />
      {(d.per || d.unit) && <span data-testid="cell-per" style={{ color: 'var(--mut)', whiteSpace: 'nowrap' }}>{d.per ?? d.unit}</span>}</span>
    {other && <span class="hint">{other}</span>}
    {b.bad && <span data-testid="cell-said" data-sense={b.sense} role="alert" class="hint warn" style={{ fontWeight: 500 }}>{b.bad}</span>}
    {b.check && <span data-testid="cell-check" data-sense="check" aria-live="polite" class="hint warn">{b.check}</span>}
    {!b.bad && long && <span data-testid="cell-hint" class="hint">{long}</span>}
    {!b.bad && d.said && <span data-testid="cell-note" class="hint">{d.said}</span>}
    {!b.bad && v === undefined && d.blank && <span data-testid="cell-blank" class="hint">{d.blank}</span>}
  </label>;
}

/** The canvas's choice: a button an option, the picked one ringed. An optional pick taps off again. */
function Opts({ p, q, quiet }: { p: SheetProps; q: Question; quiet?: boolean }) {
  const d = p.def(q), v = d.get(), id = `cell-${key(q).replace(/[^a-z0-9]+/gi, '-')}`;
  return <div data-cell={key(q)} data-box="choice" data-optional={q.optional || undefined} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <span id={`${id}-l`} class={quiet ? 'sr-only' : 'lab'}>{d.short}</span>
    <div role="group" aria-labelledby={`${id}-l`} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>{(d.options ?? []).map((o) =>
      <button key={String(o.v)} type="button" class="opt" data-v={String(o.v)} aria-pressed={v === o.v} onClick={() => p.put(q, v === o.v && q.optional ? undefined : o.v)}>
        <span class="dot" /><span>{o.label}{o.hint && <small>{o.hint}</small>}</span></button>)}</div>
    {v === undefined && q.optional && d.skip && <span data-testid="cell-said" class="hint">Left blank: {d.skip.charAt(0).toLowerCase() + d.skip.slice(1)}</span>}
  </div>;
}

/** One question the canvas's way; a kind it has no part for (a list of incomes) keeps the shared box. */
function Ask({ p, q }: { p: SheetProps; q: Question }) {
  const d = p.def(q);
  if (d.type === 'choice') return <Opts p={p} q={q} quiet={p.said === key(q)} />;
  if (d.type === 'money' || d.type === 'num' || d.type === 'date' || d.type === 'month' || d.type === 'text') return <Fld p={p} q={q} />;
  return <Boxes p={p} qs={[q]} />;
}
const Asks = ({ p, qs }: { p: SheetProps; qs: Question[] }) => <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>{qs.map((q) => <Ask key={key(q)} p={p} q={q} />)}</div>;

/** A box of the grid or of an EMI's row: the engine's question, read and written as its card would (`ask.ts`). */
function Cellbox({ p, q, cls, aria, ph }: { p: SheetProps; q?: Question; cls: string; aria: string; ph?: string }) {
  if (!q) return <span class={cls} aria-hidden="true" style={{ textAlign: 'right', paddingRight: '10px', color: 'var(--mut)' }}>–</span>;
  return <Cellin p={p} q={q} cls={cls} aria={aria} ph={ph} />;
}
function Cellin({ p, q, cls, aria, ph }: { p: SheetProps; q: Question; cls: string; aria: string; ph?: string }) {
  const d = p.def(q), b = useBox(q, d, p.today, p.put);
  return <span class={cls} data-cell={key(q)} data-box={d.type} data-optional={q.optional || undefined} style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
    <input id={`cell-${key(q).replace(/[^a-z0-9]+/gi, '-')}`} type="text" autocomplete="off" inputMode={keypad(undefined, d.type === 'month' ? 'numeric' : 'decimal')} aria-label={aria} placeholder={ph ?? ''}
      aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} />
    {b.bad && <span data-testid="cell-said" data-sense={b.sense} role="alert" class="warn" style={{ fontSize: '12.5px', lineHeight: 1.3, paddingTop: '2px' }}>{b.bad}</span>}
    {b.check && <span data-testid="cell-check" data-sense="check" aria-live="polite" class="warn" style={{ fontSize: '12.5px', lineHeight: 1.3, paddingTop: '2px' }}>{b.check}</span>}
  </span>;
}

/** Monthly or yearly, on a row of the grid: the canvas's small switch beside the row's name, smaller than the name (ELIG23 point 2). */
function Per({ label, per, onPick }: { label: string; per: 'month' | 'year'; onPick: (x: 'month' | 'year') => void }) {
  return <span role="group" aria-label={`${label} typed as`} class="per">{(['month', 'year'] as const).map((x) =>
    <button key={x} type="button" data-testid="grid-per" aria-pressed={per === x} aria-label={`${label} ${x === 'month' ? 'a month' : 'a year'}`} onClick={() => onPick(x)}>{x === 'month' ? 'Monthly' : 'Yearly'}</button>)}</span>;
}

/** The first question: each loan by its name and what it is for, home first (D-UX-449 point 9). */
function Loans({ p, q }: { p: SheetProps; q: Question }) {
  const v = p.def(q).get();
  return <div data-cell={key(q)} data-box="choice" role="group" aria-labelledby="walk-h" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>{LOANS.map((l) =>
    <button key={l.id} type="button" class="opt" data-v={l.id} aria-pressed={v === l.id} onClick={() => p.put(q, l.id)}><span class="dot" /><span>{l.label}<small>{l.say}</small></span></button>)}</div>;
}

/** Each applicant's EMIs paid now (ELIG23 point 7): one box, the EMIs typed with + between them (a + button, as a phone's
 * number pad has none), and a row an EMI under it with its EMI, end, type and share, the box and the rows one list. */
function Emis({ p, w, qs }: { p: SheetProps; w: number; qs: Question[] }) {
  const I = p.input, mine = (I.loans ?? []).map((l, k) => ({ l, k })).filter(({ l }) => (l.who && l.who >= 1 ? l.who : 1) === w);
  const box = qs.find((q) => q.id === 'emis'), field = useRef<HTMLInputElement>(null);
  const [t, setT] = useState<string>(), [bad, setBad] = useState<string>();
  const qOf = (id: Question['id'], k: number) => qs.find((q) => q.id === id && q.loan === k) ?? { id, step: 'running', who: w, loan: k, answered: false, optional: true } as Question;
  const emiDef = (k: number) => p.def(qOf('loanEmi', k));
  const text = I.applicants[w - 1]?.noLoans ? '0' : mine.filter(({ l }) => typeof l.emi === 'number').map(({ k }) => { const d = emiDef(k); return boxText(d, d.get()); }).join(' + ');
  const commit = (raw: string) => {
    const parts = raw.split('+').map((s) => s.trim()).filter(Boolean);
    const nums: number[] = [];
    for (const s of parts) { const r = readAnswer(emiDef(mine[0]?.k ?? 0), s, p.today); if (r.problem || typeof r.v !== 'number') { setBad(`“${s}”: ${r.problem ?? 'type a figure'}`); return; } nums.push(r.v); }
    setBad(undefined); setT(undefined);
    p.edit((X) => {
      while (X.applicants.length < w) X.applicants.push({ incomes: [], noRetire: true });
      const a = X.applicants[w - 1], loans = (X.loans ??= []);
      const at = loans.map((l, k) => ({ l, k })).filter(({ l }) => (l.who && l.who >= 1 ? l.who : 1) === w);
      const none = nums.length > 0 && nums.every((n) => n === 0), keep = none ? [] : nums.filter((n) => n > 0);
      if (none) a.noLoans = true; else delete a.noLoans;
      if (!parts.length) delete a.noLoans;
      keep.forEach((n, j) => { if (at[j]) at[j].l.emi = n; else loans.push({ who: w, emi: n }); });
      for (const { k } of at.slice(keep.length).reverse()) loans.splice(k, 1);
    });
  };
  const n = mine.length;
  return <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
    <label data-cell={box ? key(box) : undefined} data-box="emis" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <span class="lab">EMIs paid now, a month</span>
      <span class="fld" style={{ paddingRight: '5px' }} data-bad={bad ? '' : undefined}><span style={{ color: 'var(--mut)' }}>₹</span>
        <input ref={field} data-testid="walk-emis" type="text" autocomplete="off" inputMode={keypad(undefined, 'decimal')} aria-label="EMIs paid now, a month, each with a + between" placeholder="0 if none"
          value={t ?? text} onInput={(ev) => { setT((ev.target as HTMLInputElement).value); setBad(undefined); }} onBlur={() => t !== undefined && commit(t)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' && t !== undefined) commit(t); }} aria-invalid={bad ? true : undefined} />
        <button type="button" class="plus" aria-label="Add another EMI" onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => { const s = (t ?? text).replace(/\s*\+?\s*$/, ''); setT(s ? `${s} + ` : ''); field.current?.focus(); }}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M7 1.5v11M1.5 7h11" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button></span>
      <span aria-live="polite" class={bad ? 'hint warn' : 'hint'}>{bad ?? (n > 1 ? `${n} EMIs, a row each below` : n === 1 ? 'End date, type and share go in the row below. Tap + to add another.' : 'Each EMI with a + between: 18,500 + 6,200')}</span>
    </label>
    {n > 0 && <div data-testid="walk-emi-rows" class="em">
      <span class="yh r hd">EMI</span><span class="yh r hd">End date</span><span class="yh hd">Loan type</span><span class="yh r hd">Share</span><span class="hd" />
      {mine.map(({ k }, j) => {
        const type = p.def(qOf('loanType', k)), tv = type.get(), name = `EMI ${j + 1}`;
        return <span key={k} data-testid="walk-emi-row" style={{ display: 'contents' }}>
          <Cellbox p={p} q={qOf('loanEmi', k)} cls="c-emi" aria={`${name}, a month`} ph="₹" />
          <Cellbox p={p} q={qOf('loanEnds', k)} cls="c-end" aria={`${name}, the month of its last EMI`} ph="mm-yyyy" />
          <select class="c-type" data-cell={key(qOf('loanType', k))} aria-label={`${name}, loan type`} value={tv === undefined ? '' : String(tv)}
            onChange={(ev) => { const s = (ev.target as HTMLSelectElement).value; p.put(qOf('loanType', k), s || undefined); }}>
            <option value="">Type</option>{LOAN_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}</select>
          <Cellbox p={p} q={qOf('loanShare', k)} cls="c-share" aria={`${name}, your share of it, percent`} ph="100%" />
          <button type="button" class="x" data-testid="walk-emi-remove" aria-label={`Remove ${name}`} onClick={() => p.edit((X) => { X.loans!.splice(k, 1); })}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M1.5 1.5 10.5 10.5M10.5 1.5 1.5 10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg></button>
        </span>;
      })}
    </div>}
    {n > 0 && <span class="hint">Share: the part of an EMI this applicant pays. Left blank, all of it.</span>}
    {(() => { const rest = qs.filter((q) => q.loan !== undefined && !EMI_ROW.includes(q.id)); return rest.length ? <Asks p={p} qs={rest} /> : null; })()}
  </div>;
}

/** An applicant's incomes as the canvas's grid: a row an income, a column a year (the last two optional), each row monthly
 * or yearly; the income tax and the other deductions under them, each with its own switch; the EMIs paid now under those. */
function Grid({ p, s }: { p: SheetProps; s: Stop }) {
  const w = s.who!, a = p.input.applicants[w - 1] ?? { incomes: [] }, simple = !!p.input.simple;
  const names = yearNames(p.input, p.today).slice(0, 3), typed = typedPeriods(p.input).applicants[w - 1];
  const of = (row: Row, y: number, line?: number) => s.qs.find((q) => q.line === line && CELL[q.id]?.[0] === row && CELL[q.id]?.[1] === y);
  const add = (kind: IncomeKind) => { p.edit((I) => {
    while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true });
    I.applicants[w - 1].incomes.push({ kind, ...(kind === 'salary' ? { hasVariable: false, hasBonus: false } : {}) });
  }); };
  const lines = a.incomes.map((l, k) => ({ l, k })).filter(({ l }) => l.kind !== 'addback' && l.kind !== 'future' && l.kind !== 'lease');
  const kinds = [...FIRST, ...STREAMS.groups.flatMap((g) => g.kinds).filter((k) => !FIRST.includes(k))].filter((k) => !(simple && (k === 'variable' || k === 'oldPension')));
  const others = s.qs.filter((q) => q.line === undefined && q.loan === undefined && !CELL[q.id] && q.id !== 'streams' && q.id !== 'emis');
  const hasPrior = lines.some(({ l }) => !SIMPLE.latestOnly.includes(l.kind) && yearFigure(l, 1) !== undefined);
  const otherOf = (v: number | undefined, per: 'month' | 'year') => (typeof v === 'number' && v > 0 ? `${rs(Math.round(otherPeriod(v, per)))} ${per === 'month' ? 'a year' : 'a month'}` : '');
  // ELIG23 point 5, said again 18-12-2026: every income shows all three years, the two before marked optional inside the
  // box. The engine asks an earlier year only once the year after it is filled; a box it has not asked yet is drawn
  // here as the same optional question, written where the engine reads it.
  const STEP = s.qs[0]?.step ?? 'applicant';
  const yearly = (l?: IncomeLine) => !!l && l.kind !== 'cash' && l.kind !== 'oldPension' && incomeRule(l.kind).period !== 'value' && (!simple || simpleCounts(l.kind));
  const before = (row: Row, y: 1 | 2, line?: number): Question | undefined => {
    const l = line === undefined ? undefined : a.incomes[line], profit = !!l && PROFIT.kinds.includes(l.kind);
    const id: Question['id'] | undefined = row === 'figure' ? (yearly(l) ? (profit ? (y === 1 ? 'priorProfit' : 'prior2Profit') : (y === 1 ? 'priorAmount' : 'prior2Amount')) : undefined)
      : row === 'dep' ? (y === 1 ? 'priorDepreciation' : 'prior2Depreciation')
      : row === 'tax' ? (y === 1 ? 'itrTaxPrior' : 'itrTaxPrior2') : row === 'other' ? (y === 1 ? 'itrOtherPrior' : 'itrOtherPrior2') : (y === 1 ? 'itrTotalPrior' : 'itrTotalPrior2');
    return id && { id, step: STEP, who: w, ...(l ? { line, kind: l.kind } : {}), answered: false, optional: true } as Question;
  };
  const cells = (row: Row, label: string, per: string, line?: number) => names.map((y, i) => {
    const q = of(row, i, line) ?? (i ? before(row, i as 1 | 2, line) : undefined);
    return <Cellbox key={i} p={p} q={q} cls={`y${i}`} aria={`${label}${per}, ${y}`} ph={i ? (q?.optional ? 'Optional' : '') : '₹'} />;
  });
  const X = <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M1.5 1.5 10.5 10.5M10.5 1.5 1.5 10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>;
  const itrRow = (row: 'tax' | 'other' | 'total', label: string, tid: string) => {
    if (!(of(row, 0) || of(row, 1) || of(row, 2))) return null;
    const field = row === 'other' ? 'otherPer' : 'itrPer', per = (row === 'other' ? a.otherPer ?? a.itrPer : a.itrPer) ?? 'year';
    const first = row === 'tax' ? a.itr?.tax : row === 'other' ? a.itr?.other : a.itr?.total;
    return <span data-testid={tid} style={{ display: 'contents' }}>
      <span class="lb" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}><span class="lbn"><span style={{ fontSize: '15px', fontWeight: 500 }}>{label}</span>
        {row === 'total' ? <span style={{ fontSize: '13px', color: 'var(--mut)' }}>{per === 'month' ? 'A month' : 'A year'}</span>
          : <Per label={label} per={per} onPick={(x) => p.edit((I) => { const m = I.applicants[w - 1]; if (row === 'tax') { if (x === 'year') delete m.itrPer; else m.itrPer = x; } else m.otherPer = x; void field; })} />}</span>
        <span style={{ fontSize: '13px', color: 'var(--mut)' }}>{row === 'total' ? '' : otherOf(first, per)}</span></span>
      <span class="x" />{cells(row, label, per === 'month' ? ' a month' : '')}</span>;
  };
  return <div data-testid="walk-grid" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
    {lines.length > 0 && <div class="ig">
      <span class="hd0" />{names.map((y, i) => <span key={y} class="yh">{y}<small>{i === 0 ? 'latest' : '\u00a0'}</small></span>)}<span class="hd9" />
      {lines.map(({ l, k }) => {
        const label = said(l.kind), rule = incomeRule(l.kind), own = rule.period === 'month' ? 'month' : 'year', per = l.per ?? own;
        const line = p.e?.lines.find((x) => x.who === w && x.line === k), status = counted(line, l);
        const q0 = of('figure', 0, k), v0 = q0 ? p.def(q0).get() : undefined, shown = rule.period === 'value' ? '' : otherOf(typeof v0 === 'number' ? v0 : undefined, per);
        const extra = s.qs.filter((q) => q.line === k && !CELL[q.id]);
        const dep = PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind) && [0, 1, 2].some((y) => of('dep', y, k));
        return <span key={k} data-testid="walk-income" data-kind={l.kind} style={{ display: 'contents' }}>
          <span class="lb" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}><span class="lbn"><span style={{ fontSize: '15px', fontWeight: 500 }}>{label}</span>
            {rule.period !== 'value' && l.kind !== 'cash' && <Per label={label} per={per} onPick={(x) => p.edit((I) => { const m = I.applicants[w - 1].incomes[k]; if (x === own) delete m.per; else m.per = x; })} />}</span>
            <span data-testid="grid-yearly" style={{ fontSize: '13px', color: status ? 'var(--warn)' : 'var(--mut)' }}>{status ?? shown}</span></span>
          <button type="button" class="x" data-testid="walk-remove-income" aria-label={`Remove ${label}`} onClick={() => p.edit((I) => { I.applicants[w - 1].incomes.splice(k, 1); })}>{X}</button>
          {cells('figure', label, per === 'month' ? ' a month' : '', k)}
          {dep && <><span class="lb" style={{ paddingLeft: '12px', fontSize: '14px', color: 'var(--mut)' }}>Depreciation</span><span class="x" />{cells('dep', `${label} depreciation`, '', k)}</>}
          {extra.length > 0 && <span class="sub" style={{ padding: '4px 0 8px' }}><Asks p={p} qs={extra} /></span>}
          {!simple && ticksFor(l.kind) && <span class="sub" data-testid="grid-ticks" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', margin: '-4px 0 4px' }}>
            {(['verifiable', 'continuous'] as const).map((f) => <label key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '44px', fontSize: '14px', color: 'var(--mut)' }}>
              <input type="checkbox" checked={l[f] === true} style={{ width: '18px', height: '18px', accentColor: 'var(--pri)' }} aria-label={`${label}: ${f}`}
                onChange={(ev) => { const on = (ev.target as HTMLInputElement).checked; p.edit((I) => { const m = I.applicants[w - 1].incomes[k]; if (on) m[f] = true; else delete m[f]; }); }} />
              {f === 'verifiable' ? 'Verifiable' : 'Continuous'}</label>)}</span>}
        </span>;
      })}
      {itrRow('tax', 'Income tax', 'grid-tax')}
      {itrRow('other', 'Other deductions', 'grid-other')}
      {itrRow('total', 'Total income in the return', 'grid-total')}
    </div>}
    {of('other', 0) && <span class="hint">Other deductions: NPS, provident fund, professional tax. Left blank: none.</span>}
    <div><span class="addin" style={lines.length ? { background: 'var(--chip)' } : { background: 'var(--pri)', color: 'var(--onpri)' }}>{lines.length ? 'Add another income' : 'Add an income'}
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 14 14" style={{ marginLeft: '10px' }}><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      <select data-testid="grid-add" value="" aria-label={lines.length ? 'Add another income' : 'Add an income'} onChange={(ev) => { const v = (ev.target as HTMLSelectElement).value as IncomeKind; if (v) add(v); (ev.target as HTMLSelectElement).value = ''; }}>
        <option value="">Choose an income</option>{kinds.map((k) => <option key={k} value={k}>{said(k)}</option>)}</select></span></div>
    {!simple && lines.some(({ l }) => ticksFor(l.kind)) && <span data-testid="grid-ticks-note" class="hint">Verifiable: a document proves it. Continuous: it came in each of the last three years and goes on. Both are optional; a tick adds a line to the report, and the income counts the same without it.</span>}
    {simple && lines.length > 0 && <span data-testid="grid-years-note" class="hint">
      Apart from salary and rent, banks usually take the average of two years. {hasPrior ? `Where ${names[1]} is filled, we take the average.` : `With only ${names[0]} filled, we use that year.`}</span>}
    {others.length > 0 && <Asks p={p} qs={others} />}
    <Emis p={p} w={w} qs={s.qs.filter((q) => q.id === 'emis' || q.loan !== undefined)} />
    {lines.length > 0 && p.e && p.e.counted !== undefined && <Room p={p} />}
  </div>;
}

/** The canvas's panel under the incomes: the engine's month as it stands, what is kept aside and what is left for an EMI. */
function Room({ p }: { p: SheetProps }) {
  const e = p.e!;
  return <div class="box in" aria-live="polite">
    <div class="row"><span>In-hand income a month</span><span style={{ fontWeight: 600 }}>{rs(e.counted!)}</span></div>
    {e.keep !== undefined && <div class="row"><span>Take-home kept aside</span><span style={{ fontWeight: 600 }}>{rs(e.keep)}</span></div>}
    {(e.running ?? 0) > 0 && <div class="row"><span>Existing EMIs</span><span style={{ fontWeight: 600 }}>{rs(e.running!)}</span></div>}
    {e.room !== undefined && <div class="row" style={{ paddingTop: '6px', borderTop: '1px solid var(--line)', fontWeight: 600 }}><span>Left for a new EMI</span><span>{rs(e.room)}</span></div>}
  </div>;
}

/** A figure on the sheet, changed where it is written: no box, no underline, the colour of an edit on hover and focus. */
function ShIn({ p, q, label }: { p: SheetProps; q: Question; label: string }) {
  const d = p.def(q), b = useBox(q, d, p.today, p.put);
  return <input class="w" style={{ textAlign: 'right', color: b.bad ? 'var(--bad)' : undefined }} aria-label={label} title={b.bad} value={b.value} onInput={b.onInput} onBlur={b.onBlur}
    inputMode={d.type === 'text' ? undefined : keypad(undefined, 'decimal')} autocomplete="off" aria-invalid={b.bad ? true : undefined} />;
}
function ShSel({ p, q, label }: { p: SheetProps; q: Question; label: string }) {
  const d = p.def(q), v = d.get();
  return <select class="w" aria-label={label} value={v === undefined ? '' : String(v)} onChange={(ev) => { const s = (ev.target as HTMLSelectElement).value, o = d.options?.find((x) => String(x.v) === s); p.put(q, o ? o.v : undefined); }}>
    {v === undefined && <option value="">–</option>}{(d.options ?? []).map((o) => <option key={String(o.v)} value={String(o.v)}>{o.label}</option>)}</select>;
}
function Kv({ p, q, d, mt }: { p: SheetProps; q: Question; d: Def; mt?: number }) {
  const edit = d.type === 'choice' ? <ShSel p={p} q={q} label={d.short} /> : d.type === 'money' || d.type === 'num' || d.type === 'date' || d.type === 'month' || d.type === 'text'
      ? d.unit && d.get() !== undefined ? <span style={{ flex: 1, display: 'flex', gap: '4px', minWidth: 0 }}><ShIn p={p} q={q} label={d.short} /><span class="w" style={{ flex: 'none' }}>{d.unit}</span></span> : <ShIn p={p} q={q} label={d.short} />
    : <span class="w" style={{ flex: 1, textAlign: 'right', whiteSpace: 'nowrap' }}>{d.fold ? d.fold(d.get()) : boxText(d, d.get())}</span>;
  return <label style={{ display: 'flex', gap: '14px', marginTop: mt ? `${mt}px` : 0 }}><span class="mut w" style={{ flex: 'none' }}>{d.short}</span>{edit}</label>;
}

/** The case written down as it is typed (the canvas's scroll sheet): each answer in the borrower's words with its figure
 * editable in place; an applicant's incomes as a table a year from the engine (each row a tap to its box); after the last
 * answer a rule and the findings. */
function Ledger({ p, stops, onGo, end }: { p: SheetProps; stops: Stop[]; onGo: (id: string, k?: string) => void; end?: ComponentChildren }) {
  const names = yearNames(p.input, p.today).slice(0, 3), typed = typedPeriods(p.input);
  const out: ComponentChildren[] = [];
  const has = (q: Question) => { const v = p.def(q).get(); return v !== undefined && !(Array.isArray(v) && !v.length); };
  for (const s of stops) {
    if (s.kind === 'answer') continue;
    if (s.kind === 'grid') {
      const w = s.who!, a = p.input.applicants[w - 1], ta = typed.applicants[w - 1];
      if (a?.incomes.length && ta) {
        const tot = yearTotals(ta), itr = [ta.itr, ta.itrPrior, ta.itrPrior2], ys = ([0, 1, 2] as const).filter((y) => y < names.length && (y === 0 || ta.incomes.some((l) => yearFigure(l, y) !== undefined)));
        const cols = `minmax(0, 1fr) repeat(${ys.length}, var(--c))`, fig = (v?: number) => (v === undefined ? '' : rs(v).replace('₹', ''));
        // A figure typed a year is changed where it is written, through the engine's own question for that box; one typed a
        // month is shown here by the year (the engine's), so its row stays a tap to its box.
        const boxOf = (k: number, y: number) => { const l = a.incomes[k]; return l && (l.per ?? (incomeRule(l.kind).period === 'month' ? 'month' : 'year')) === 'year' ? s.qs.find((q) => q.line === k && CELL[q.id]?.[0] === 'figure' && CELL[q.id]?.[1] === y) : undefined; };
        const row = (k: string, label: string, vals: (number | undefined)[], go: () => void, sum?: boolean, line?: number) => <div key={k} class="tb" style={{ fontWeight: sum ? 600 : 400, gridTemplateColumns: cols }}>
          <button type="button" class={`go w ${sum ? '' : 'mut'}`} style={{ whiteSpace: 'nowrap', textAlign: 'left' }} onClick={go}>{label}</button>
          {ys.map((y) => { const q = line === undefined || vals[y] === undefined ? undefined : boxOf(line, y); return q ? <ShIn key={y} p={p} q={q} label={`${label}, ${names[y]}`} />
            : <span key={y} class="w" style={{ textAlign: 'right', animationDelay: `${y * 60}ms` }}>{fig(vals[y])}</span>; })}</div>;
        out.push(<div key={s.id} style={{ marginTop: '6px' }}><span class="rule" style={{ height: '1.5px' }} />
          <div class="tb" style={{ fontSize: '13px', gridTemplateColumns: cols }}><span class="w" style={{ fontStyle: 'italic' }}>Income a year, ₹</span>{ys.map((i) => <span key={i} class="w" style={{ textAlign: 'right', animationDelay: `${i * 60}ms` }}>{names[i].replace(/^FY /, '')}</span>)}</div><span class="rule" />
          {ta.incomes.map((l, k) => (l.kind === 'cash' || incomeRule(l.kind).period === 'value' ? null : row(`i${k}`, said(l.kind), [0, 1, 2].map((y) => yearFigure(l, y as 0 | 1 | 2)), () => onGo(s.id), false, k)))}
          <span class="rule" />{row('t', 'Total', tot, () => onGo(s.id), true)}
          {itr.some((y) => y?.tax !== undefined) && row('tax', 'Income tax', itr.map((y) => y?.tax), () => onGo(s.id))}
          {itr.some((y) => y?.other !== undefined) && row('oth', 'Other deductions', itr.map((y) => y?.other), () => onGo(s.id))}
          <span class="rule" style={{ marginTop: '2px' }} /></div>);
      }
      const emi = s.qs.find((q) => q.id === 'emis');
      if (emi && has(emi)) { const d = p.def(emi); out.push(<label key={`${s.id}-emi`} style={{ display: 'flex', gap: '14px', marginTop: '6px' }}><span class="mut w" style={{ flex: 'none' }}>EMIs paid now, a month</span>
        <button type="button" class="go w" style={{ flex: 1, textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} onClick={() => onGo(s.id, key(emi))}>{d.fold!(d.get())}</button></label>); }
      continue;
    }
    const qs = s.qs.filter((q) => q.id !== 'streams' && has(q));
    if (s.kind === 'person') {
      const nameQ = qs.find((q) => q.id === 'name');
      const a = p.input.applicants[s.who! - 1];
      out.push(<div key={s.id} style={{ paddingTop: out.length ? '14px' : 0 }}>
        {nameQ ? <ShIn p={p} q={nameQ} label="Applicant’s name" /> : <span class="w" style={{ display: 'block', fontSize: '17px', fontWeight: 600 }}>{a?.name?.trim() || s.title}</span>}
        {qs.filter((q) => q.id !== 'name').map((q) => <Kv key={key(q)} p={p} q={q} d={p.def(q)} />)}</div>);
      continue;
    }
    qs.forEach((q, i) => out.push(<Kv key={key(q)} p={p} q={q} d={p.def(q)} mt={i === 0 && out.length ? 8 : 0} />));
  }
  return <div data-testid="elig-ledger">
    {out.length ? out : <span class="mut" style={{ fontStyle: 'italic' }}>Your answers are written here.</span>}
    {end}
  </div>;
}

/** The phone's strip: the sheet's last lines in view at the top, pulled down to read it all (the shell's `PilePull`). */
const STRIP = 150;

/** At a glance, the report's page in the pile as the canvas draws it: the most you can borrow, the verdict, the engine's
 * bars and figures, and where a month's income goes. */
function GlancePage({ f, p }: { f: SheetFindings; p: SheetProps }) {
  const v = f.verdict, col = v?.tone === 'bad' ? 'var(--bad)' : v?.tone === 'warn' ? 'var(--warn)' : 'var(--good)', e = p.e;
  const whole = e?.counted && e.counted > 0 ? e.counted : 0, pct = (n?: number) => `${whole && n ? Math.max(0, Math.min(100, (n / whole) * 100)) : 0}%`;
  const keys = whole ? [['var(--b2)', 'Take-home kept aside', e!.keep], ['var(--b3)', 'Existing EMIs', e!.running], ['var(--b1)', 'Left for a new EMI', e!.room]].filter(([, , n]) => (n as number | undefined) && (n as number) > 0) as [string, string, number][] : [];
  return <div data-testid="elig-glance" style={{ display: 'contents' }}>
    {v && <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}><span class="mut" style={{ fontStyle: 'italic' }}>{v.ask}</span>
      <span data-testid="elig-glance-most" style={{ fontSize: '46px', lineHeight: 1.1, fontWeight: 500, letterSpacing: '-0.02em' }}>{v.most?.value}</span>
      <span style={{ paddingTop: '6px', fontSize: '17px', fontWeight: 600, color: col }}>{v.word}</span>
      {v.most?.label && <span class="mut" style={{ fontSize: '13.5px' }}>{v.most.label}</span>}</div>}
    {f.glance && <div style={{ padding: '16px 0', borderTop: '1.5px solid var(--ink)', borderBottom: '1px solid var(--pline)' }}>{f.glance}</div>}
    {v?.stops && <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>{v.stops.map((x) => <span key={x}>{x}</span>)}</div>}
    {!keys.length && f.kpis?.some((k) => k.value) && <div style={{ display: 'flex', flexDirection: 'column' }}>{f.kpis.filter((k) => k.value).map((k) => <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '4px 0' }}><span class="mut">{k.label}</span><span style={{ fontWeight: 600 }}>{k.value}</span></div>)}</div>}
    {v?.note && <span class="mut" style={{ fontSize: '13.5px' }}>{v.note}</span>}
    {keys.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between' }}><span class="mut" style={{ fontStyle: 'italic' }}>Where the income counted a month goes</span><span style={{ fontWeight: 600 }}>{rs(whole)}</span></span>
      <div style={{ height: '14px', display: 'flex', gap: '2px' }}>{keys.map(([c, t, n]) => <span key={t} style={{ width: pct(n), background: c }} />)}<span style={{ flex: 1, background: 'var(--b0)' }} /></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2px 12px', fontSize: '13.5px' }}>{keys.map(([c, t, n]) => <span key={t} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '9px', height: '9px', background: c }} />{t} <b style={{ fontWeight: 600 }}>{rs(n)}</b></span>)}</div>
    </div>}
  </div>;
}

/** What goes on the cover and the three covers (the middle column at the report): the fields, and each cover drawn small
 * on its own canvas by the shell (`paintCovers`); a tap sends it to the page. */
const FIELDS: [keyof CoverState['details'], string, string][] = [['name', 'Name', 'name'], ['address', 'Address', 'street-address'], ['bank', 'Bank and branch', 'organization'], ['by', 'Prepared by', 'off']];
function CoverPick({ r, onPick }: { r: WalkReport; onPick: (id: CoverStyle, from: HTMLElement) => void }) {
  return <>
    <div data-testid="elig-cover-details" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <h3 class="h">What goes on the cover</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>{FIELDS.map(([k, label, auto]) =>
        <label key={k} style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '15px', fontWeight: 500 }}>{label}
          <input type="text" class="cover-in" data-testid={`elig-cover-${k}`} autocomplete={auto} value={r.c.details[k] ?? ''} onInput={(ev) => { const v = (ev.target as HTMLInputElement).value; r.put((x) => ({ ...x, details: { ...x.details, [k]: v } })); }} /></label>)}</div>
    </div>
    <div data-testid="elig-cover-pick" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <h3 id="elig-cover-pick-h" class="h">Choose a cover</h3>
      <div role="group" aria-labelledby="elig-cover-pick-h" class="thumbs">{COVERS.map((s) =>
        <button key={s.id} type="button" data-testid={`elig-cover-style-${s.id}`} aria-pressed={r.c.style === s.id} aria-label={`${s.label} cover`} onClick={(ev) => onPick(s.id, ev.currentTarget)}>
          <canvas data-thumb={s.id} aria-hidden="true" /></button>)}</div>
    </div>
  </>;
}

export function Walk({ p, stops, cur, untouched, onGo, back, figure, top, title, modes, above, under, answer, pop, onPop, findings, report, tuning: t }: WizardProps & { report?: WalkReport; modes?: ComponentChildren; tuning: Tuning }) {
  const at = stops.indexOf(cur), next = stops[at + 1], prev = stops[at - 1], n = leftAt(cur);
  const head = useRef<HTMLHeadingElement>(null), was = useRef(cur.id);
  const [warned, setWarned] = useState<string>();
  const atEnd = cur.kind === 'answer';
  // At the report the middle column is one of three: the tuning, the loan that misses (one button), or the finishing.
  const tune = atEnd && t.on, short = atEnd && !!report && t.short && !tune;
  const [full, setFull] = useState(false);
  const root = useRef<HTMLDivElement>(null), side = useRef<HTMLElement>(null), win = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), grab = useRef<HTMLButtonElement>(null), dim = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
  // The strip is the phone's, while the questions or the tuning hold the screen; at the report the page stands whole.
  const strip = !atEnd || tune, now = useRef({ strip }); now.current.strip = strip;
  const [pulled, setPulled] = useState(false);
  const pile = useMemo(() => new PilePull(() => ({ win: win.current, inner: inner.current, grab: grab.current, dim: dim.current, page: page.current }),
    { strip: STRIP, phone: isPhone, on: () => now.current.strip && isPhone(), whole: () => false, rest: setPulled }), []);
  useLayoutEffect(() => { pile.lay(); });
  useEffect(() => { pile.bind(); const lay = () => pile.lay(); window.addEventListener('resize', lay); return () => { pile.unbind(); window.removeEventListener('resize', lay); }; }, []);
  useEffect(() => { if (!strip) { pile.p = 0; setPulled(false); } }, [strip]);
  const toPage = () => side.current?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' });
  // A phone's tuning opens just under the pinned sheet, and closes onto the whole page.
  const tuned = useRef(tune);
  useEffect(() => {
    if (tuned.current === tune) return;
    tuned.current = tune;
    if (!isPhone() || !atEnd) return;
    if (!tune) { toPage(); return; }
    const el = root.current?.querySelector<HTMLElement>('[data-testid="elig-tune"]'), pinned = root.current?.querySelector<HTMLElement>('.mf-side.pin');
    if (el) window.scrollBy({ top: el.getBoundingClientRect().top - ((pinned?.getBoundingClientRect().height ?? 0) + 12), behavior: isStill() ? 'auto' : 'smooth' });
  }, [tune]);
  const open = [...cur.qs, ...(cur.also ?? [])].filter((q) => !q.optional && !q.answered);
  const toBox = (q: Question) => { const el = document.querySelector<HTMLElement>(`[data-cell="${key(q)}"] input, [data-cell="${key(q)}"] select, [data-cell="${key(q)}"] button, input[data-cell="${key(q)}"], select[data-cell="${key(q)}"]`); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (was.current === cur.id) return;
    was.current = cur.id;
    setWarned(undefined);
    // The step's question stays where the reader is: on a phone just under the pinned sheet, on a desktop at the top of
    // the window, and only when it is out of view.
    const h = head.current?.closest<HTMLElement>('[data-testid="walk-step"]');
    // On a phone the report is the page itself, above the column: arriving at it shows the page, not what is under it.
    if (cur.kind === 'answer' && isPhone()) toPage();
    else if (h) {
      const phone = isPhone(), pinned = phone ? root.current?.querySelector<HTMLElement>('.mf-side.pin') : null;
      const under = (pinned ? pinned.getBoundingClientRect().height : 0) + 12, y = h.getBoundingClientRect().top;
      if (y < under || y > innerHeight * 0.6) window.scrollBy({ top: y - under, behavior: phone && !isStill() ? 'smooth' : 'auto' });
    }
    head.current?.focus({ preventScroll: true });
  }, [cur.id]);
  // The canvas's `low`: on a desktop the sheet keeps its newest line in view as the answers come, and its foot (the
  // verdict) in view as the tuning opens.
  const lines = stops.reduce((sum, s) => sum + s.qs.filter((q) => q.answered).length, 0);
  useEffect(() => { const w = win.current; if (w && !isPhone() && (!atEnd || tune)) w.scrollTo({ top: w.scrollHeight, behavior: isStill() ? 'auto' : 'smooth' }); }, [lines, atEnd, tune]);
  const go = (id: string, k?: string, keep = false) => onGo(id, k, keep);
  const seen = (id: string, k?: string) => go(id, k, true);
  const addApplicant = () => { const w = p.input.applicants.length + 1; p.edit((I) => { I.joint = true; while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true }); }); go(`p${w}`); };
  const tiled: SheetProps = { ...p, tiles: true };
  const railName = (s: Stop) => s.kind === 'grid' ? `${p.input.applicants[s.who! - 1]?.name?.trim() || (p.many > 1 ? `Applicant ${s.who}` : 'Your')}${p.many > 1 || p.input.applicants[s.who! - 1]?.name?.trim() ? '’s' : ''} income` : s.title;
  const stuck = next?.kind === 'answer' && n > 0 && !figure;

  const bodyOf = (s: Stop) => {
    const a = s.who ? p.input.applicants[s.who - 1] : undefined;
    if (s.kind === 'grid') return <Grid p={p} s={s} />;
    if (s.kind === 'person') return <>
      <Asks p={tiled} qs={s.qs} />
      {p.many > 1 && <button type="button" data-testid="sheet-remove-applicant" class="pill soft" style={{ alignSelf: 'flex-start', marginTop: '18px' }}
        onClick={() => p.edit((I) => { I.applicants.splice(s.who! - 1, 1); if (I.applicants.length < 2) { I.joint = false; if (!I.applicants.length) I.applicants.push({ incomes: [], noRetire: true }); } })}>Remove {a?.name?.trim() || `applicant ${s.who}`}</button>}
    </>;
    return <>
      {s.id === 'loan' ? <><Loans p={p} q={s.qs[0]} />{s.qs.length > 1 && <div style={{ marginTop: '18px' }}><Asks p={tiled} qs={s.qs.slice(1)} /></div>}</> : <Asks p={tiled} qs={s.qs} />}
      {s.id === 'property' && p.e?.rentNeedsHome && <span data-testid="walk-rent-home" class="hint" style={{ display: 'block', marginTop: '18px' }}>Banks usually count the rent only with proof that you own at least one home you live in, in your name.</span>}
      {s.id === 'property' && p.e?.cap && <div data-testid="walk-cap" class="box" style={{ marginTop: '18px' }}>
        <span style={{ fontWeight: 600 }}>The most a lender can lend on it: {rs(p.e.cap.amount)}</span>
        <span class="hint">{p.e.cap.sets === 'rbi' && p.e.cap.rbi ? `RBI’s ${p.e.cap.rbi.pct}% of ${rs(p.e.cap.cost)}. Stamp duty and registration come on top.` : `${100 - p.e.cap.marginPct}% of ${rs(p.e.cap.cost)}, after the bank’s margin`}</span></div>}
      {s.id === 'running' && p.input.anyRunning && <button type="button" data-testid="elig-add-loan" class="pill line" style={{ marginTop: '18px' }} onClick={() => p.edit((I) => { (I.loans ??= []).push({}); })}>Add another loan</button>}
      {s.id === 'ways' && p.input.anyBullets && <button type="button" data-testid="elig-add-bullet" class="pill line" style={{ marginTop: '18px' }} onClick={() => p.edit((I) => { (I.bullets ??= []).push({}); })}>Add a lump sum</button>}
    </>;
  };
  const ps = pop && atEnd ? stops.find((z) => z.id === pop.id && z.kind !== 'answer') : undefined;
  const popOpen = ps ? [...ps.qs, ...(ps.also ?? [])].filter((q) => !q.optional && !q.answered) : [];
  const verdict = findings?.verdict;
  const vcol = verdict?.tone === 'bad' ? 'var(--bad)' : verdict?.tone === 'warn' ? 'var(--warn)' : 'var(--good)';
  // After the last answer, a rule and the findings in brief at the foot of the sheet (the canvas's `lineOn`); before it,
  // the figure so far, marked with what it leaves out, so the strip on a phone always shows where the case stands.
  const end = verdict ? <div style={{ paddingTop: '14px', lineHeight: 1.35 }}><span class="rule" style={{ height: '1.5px' }} />
    <div class="in" aria-live="polite" style={{ animationDelay: '.35s', display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '12px' }}>
      <span data-testid="walk-findings" style={{ fontSize: '18px', fontWeight: 600, color: vcol, transition: 'color .3s' }}>{verdict.word}</span>
      {verdict.most && <span style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}><span class="mut">{verdict.ask}</span><span data-testid="walk-most" style={{ fontSize: '16px', fontWeight: 600 }}>{verdict.most.value}</span></span>}
      {findings?.glance}
    </div></div>
    : figure ? <div data-testid="walk-glance" style={{ paddingTop: '14px' }}><span class="rule" /><label style={{ display: 'flex', gap: '14px', paddingTop: '6px' }}><span class="mut w" style={{ flex: 'none', fontStyle: 'italic' }}>{figure.label}</span><span class="w" style={{ flex: 1, textAlign: 'right', fontWeight: 600 }}>{figure.text}</span></label></div> : undefined;

  // The cover on the page is the shell's drawing, on a canvas: the one tapped, or the plain one where only the cover's
  // words are given. A tapped thumbnail flies to the page in grains (`flyCover`) and the page turns to it as it lands.
  const coverId: CoverStyle | undefined = report && hasCover(report.c) ? report.c.style ?? 'minimal' : undefined;
  const air = useRef<HTMLCanvasElement>(null), sheet = useRef<HTMLCanvasElement>(null), from = useRef<HTMLElement>();
  const [fly, setFly] = useState<CoverStyle>(), flying = useRef(false);
  const wipe = () => { const a = air.current; if (a) { a.width = 0; a.height = 0; } };
  const saying = report ? JSON.stringify(report.says) : '';
  const paint = () => { if (root.current && report && !flying.current) paintCovers(root.current, report.says, { canvas: sheet.current, id: coverId ?? null }); };
  const painter = useRef(paint); painter.current = paint;
  useEffect(() => { paint(); }, [saying, coverId, fly, atEnd, tune, short]);
  useEffect(() => { const again = () => painter.current(); whenLettered(again); window.addEventListener('resize', again); return () => window.removeEventListener('resize', again); }, []);
  useEffect(() => {
    if (!fly || !report) return;
    const R = root.current, pg = page.current, out = sheet.current, a = air.current, f = from.current;
    const land = () => { flying.current = false; wipe(); setFly(undefined); report.onView('cover'); };
    if (!R || !pg || !out || !a || !f) { land(); return; }
    if (isPhone()) side.current?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' });
    const stop = flyCover({ root: R, from: f, page: pg, out, air: a, id: fly, says: report.says, still: isStill(), land });
    return () => { stop(); wipe(); };
  }, [fly]);
  const pickCover = (id: CoverStyle, el: HTMLElement) => {
    if (!report) return;
    // The cover in use, tapped again, comes off (the live tool's own); any other flies to the page.
    if (report.c.style === id) { flying.current = false; setFly(undefined); report.put((x) => ({ ...x, style: undefined })); return; }
    from.current = el; flying.current = true; report.put((x) => ({ ...x, style: id })); setFly(id);
  };

  // The report's pages in the canvas's pile: in the report's order, those before the open one slid off to the left.
  const order: View[] = ['cover', 'toc', 'glance', 'info'];
  const views = order.filter((v) => v !== 'cover' || coverId);
  const openAt = order.indexOf(!atEnd || tune || !report ? 'info' : report.view === 'cover' && !coverId ? 'glance' : report.view);
  const place = (v: View) => { const on = v === 'cover' ? !!coverId && (order.indexOf(v) >= openAt || (!!fly && !tune)) : order.indexOf(v) >= openAt; return { visibility: on ? 'visible' as const : 'hidden' as const, transform: on ? 'translate3d(0, 0, 0)' : 'translate3d(-102%, 0, 0)' }; };
  const shown = (v: View, name: string) => (order[openAt] === v ? { role: 'region' as const, 'aria-label': name, tabIndex: 0 } : { inert: true, 'aria-hidden': true as const });
  const up = atEnd && !tune;
  const docAt = report ? sheetOfPart(report.doc) : undefined;
  const toc = report ? report.doc.parts.map((x) => ({ name: x.name === 'Cover' ? 'Cover' : x.name === 'Eligibility' ? 'At a glance' : x.name === 'Asked' ? 'Your details' : x.name, page: (docAt!.get(x.name) ?? 0) + 1,
    go: ({ Cover: 'cover', Eligibility: 'glance', Asked: 'info', Income: 'info' } as Record<string, View>)[x.name] })) : [];
  const label: Record<View, string> = { cover: 'Cover', toc: 'Contents', glance: 'At a glance', info: 'Your details' };
  const toPick = () => root.current?.querySelector('[data-testid="elig-cover-details"]')?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' });

  return <div ref={root} data-testid="elig-walk" data-step-now={cur.id} class="mf">
    <div class="mf-grid">
      {/* The walk's parts down the rail: each screen, the one in hand marked, done ones ticked; a tap opens any. */}
      <nav class="mf-rail" aria-label="Steps of the loan eligibility"><ol>{stops.map((s, i) => { const done = s.kind !== 'answer' && i < at && leftAt(s) === 0;
        return <li key={s.id} data-done={done ? '' : undefined}><button type="button" data-testid={`elig-bar-${s.id}`} aria-current={i === at ? 'step' : undefined} onClick={() => seen(s.id)}>
          <span>{railName(s)}</span>{done && <span aria-hidden="true" class="tick">✓</span>}</button></li>; })}</ol></nav>

      <div id="walk-top" style={{ minWidth: 0, minHeight: '560px' }}>
        <div class="top">{title}{top}</div>
        {modes && <div class="modes" data-mode-row>{modes}</div>}
        {above && <div style={{ marginBottom: '28px' }}>{above}</div>}
        {ps && onPop && <Dialog title={ps.title} testid="walk-pop" onClose={() => onPop()}>
          <p class="text-pretty text-ink-muted">{ps.ask}</p>
          <div data-stop={ps.id} class="mf" style={{ marginTop: '16px' }}>{bodyOf(ps)}</div>
          {popOpen.length > 0 && warned === `pop-${ps.id}` && <div data-testid="walk-left" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '24px' }}>
            <span class="warn" style={{ fontSize: '15px' }}>{popOpen.length === 1 ? 'One box is still empty:' : `${popOpen.length} boxes are still empty:`}</span>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{popOpen.map((q) => <button key={key(q)} type="button" data-testid="walk-left-box" class="chipb" onClick={() => toBox(q)}>{p.def(q).short}</button>)}</span>
          </div>}
          <p style={{ margin: '24px 0 0' }}><button type="button" data-testid="walk-pop-done" class="pill" onClick={() => { if (popOpen.length && warned !== `pop-${ps.id}`) setWarned(`pop-${ps.id}`); else { setWarned(undefined); onPop(); } }}>{popOpen.length && warned === `pop-${ps.id}` ? 'Done anyway' : 'Done'}</button></p>
        </Dialog>}

        <section data-testid="walk-step" data-stop={cur.id} aria-labelledby="walk-h" class="ask-col" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h2 id="walk-h" ref={head} tabIndex={-1} class={atEnd ? 'sr-only' : 'ask'}>{cur.ask}</h2>
            {cur.why && <span style={{ fontSize: '15px', color: 'var(--mut)' }}>{cur.why}</span>}
          </div>
          {!atEnd && <>
            <div>{bodyOf(cur)}</div>
            {n > 0 && !untouched && (warned === cur.id || stuck)
              ? <div data-testid="walk-left" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span class="warn" style={{ fontSize: '15px' }}>{stuck ? 'Fill these to see the report:' : open.length === 1 ? 'One box is still empty:' : `${open.length} boxes are still empty:`}</span>
                <span style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{open.map((q) => <button key={key(q)} type="button" data-testid="walk-left-box" class="chipb" onClick={() => toBox(q)}>{p.def(q).short}</button>)}</span>
                {!stuck && <span class="hint">You can carry on and come back: until then the report is provisional.</span>}
              </div>
              : <span data-testid="walk-left" aria-live="polite" style={{ minHeight: '22px', fontSize: '15px', color: 'var(--mut)' }}>{n > 0 && !untouched ? `${n} still to fill here.` : ''}</span>}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
              {back && back !== cur ? <button type="button" data-testid="walk-done" class="pill" onClick={() => { if (open.length && warned !== cur.id) setWarned(cur.id); else go(back.id); }}>{warned === cur.id && open.length ? 'Done anyway' : 'Done'}</button>
                : next && !stuck && <button type="button" data-testid="walk-next" class="pill" onClick={() => { if (open.length && warned !== cur.id && !untouched) setWarned(cur.id); else go(next.id); }}>{warned === cur.id && open.length ? 'Carry on anyway' : next.kind === 'answer' ? 'See the report' : 'Continue'}</button>}
              {cur.kind === 'grid' && p.input.applicants.length < 4 && <button type="button" data-testid="walk-add-applicant" class="pill line" onClick={addApplicant}>Add applicant</button>}
              {back && back !== cur ? <span class="hint">Takes you back to “{back.title}”.</span> : prev && <button type="button" data-testid="walk-back" class="pill soft" onClick={() => go(prev.id)}>Back</button>}
            </div>
            {lines > 1 && <span style={{ paddingTop: '6px', fontSize: '14px', color: 'var(--mut)' }}>To change an answer, tap it on the report.</span>}
          </>}
          {atEnd && <div class="in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            {tune ? <Tune t={t} answer={answer} />
              : !report ? <div class="in">{answer}</div>
              : <>
                {/* A loan that misses says so with its one fix; a loan that fits offers the tuning. Either way the whole
                    answer is one tap away and the cover stays, as on the live tool. */}
                {short ? <div class="mf-desk" data-testid="elig-short" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '14px' }}>
                  <h3 class="h" style={{ fontSize: '23px', lineHeight: 1.25 }}>This loan needs a change</h3>
                  <button type="button" data-testid="elig-tuning" class="pill" onClick={t.start}>Make it fit</button>
                </div>
                : <button type="button" data-testid="elig-tuning" class="fine" onClick={t.start}>
                  <span style={{ fontWeight: 600 }}>{verdict?.tone === 'bad' ? 'Make it fit' : 'Fine tuning'}</span><span style={{ flex: 1, fontSize: '15px', color: 'var(--mut)' }}>{verdict?.tone === 'bad' ? 'This loan needs a change' : 'Try another loan'}</span>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                </button>}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <button type="button" data-testid="elig-answer-fold" class="fine" aria-expanded={full} onClick={() => setFull((f) => !f)}>
                    <span style={{ fontWeight: 600 }}>The answer in full</span><span style={{ flex: 1, fontSize: '15px', color: 'var(--mut)' }}>Limits, EMIs, repayment options</span>
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" style={{ transform: full ? 'rotate(180deg)' : undefined, transition: 'transform .3s' }}><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  </button>
                  {full && <div class="in">{answer}</div>}
                </div>
                <CoverPick r={report} onPick={pickCover} />
              </>}
            {prev && !tune && <button type="button" data-testid="walk-back" class="pill soft" style={{ alignSelf: 'flex-start' }} onClick={() => go(prev.id)}>Back</button>}
          </div>}
        </section>
        {under}
      </div>

      {/* The case on its sheet: the scroll sheet beside the screen; on a phone a strip pinned at the top, pulled down to read. */}
      <aside ref={side} aria-label="Your answers" class={`mf-side ${strip ? 'pin strip' : ''}`}>
        <div ref={dim} class="mf-phone" onClick={() => pile.settle(0)} aria-hidden="true" style={{ position: 'fixed', inset: 0, background: '#060912', opacity: 0, pointerEvents: 'none' }} />
        <div ref={page} data-testid="elig-pile" class="mf-page" style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
          {[3, 2, 1].map((k, i) => <div key={k} aria-hidden="true" class="sheet turn" style={{ zIndex: 1, background: 'var(--stack)', pointerEvents: 'none', opacity: up ? 1 : 0, visibility: up ? 'visible' : 'hidden',
            transform: up ? `translate3d(${k * 4}px, ${k * 4}px, 0)` : `translate3d(${k * 4}px, 40px, 0)`, transitionDelay: `${up ? i * 50 : 0}ms` }} />)}
          <div ref={win} data-testid="elig-page-info" class="sheet mf-win glide" style={{ zIndex: 2 }} {...(atEnd && report && !tune ? shown('info', 'Your details') : { role: 'region' as const, 'aria-label': 'Your answers', tabIndex: 0 })}>
            <div ref={inner} class="sh"><Ledger p={p} stops={stops} onGo={seen} end={end} /></div>
          </div>
          <button ref={grab} type="button" class="mf-phone grab" data-testid="elig-grab" onClick={() => pile.settle(pile.p > 0 ? 0 : 1e6)} aria-label={pulled ? 'Close the report' : 'Open the report'} aria-expanded={pulled}
            style={{ position: 'absolute', left: '1px', right: '1px', top: 0, zIndex: 3, width: 'calc(100% - 2px)', height: '22px', padding: 0, border: 0, borderBottom: '1px solid var(--sline)', background: 'var(--paper)', touchAction: 'none', visibility: strip ? 'visible' : 'hidden' }}>
            <span style={{ display: 'block', width: '40px', height: '4px', margin: '7px auto 0', borderRadius: '9px', background: 'var(--edge)' }} /></button>
          {report && <>
            <div data-testid="elig-page-glance" class="sheet turn mf-inner mf-glance" style={{ zIndex: 5, ...place('glance') }} {...shown('glance', 'At a glance')}>{findings && <GlancePage f={findings} p={p} />}</div>
            <div data-testid="elig-page-toc" class="sheet turn mf-inner" style={{ zIndex: 6, ...place('toc') }} {...shown('toc', 'Contents')}>
              <span style={{ fontSize: '28px', lineHeight: 1.2, fontWeight: 500, letterSpacing: '-0.01em', paddingBottom: '22px' }}>Contents</span>
              {toc.map((r, i) => <button key={r.name} type="button" disabled={!r.go} onClick={() => r.go && report.onView(r.go)} style={{ display: 'grid', gridTemplateColumns: '26px minmax(0, 1fr) auto', alignItems: 'baseline', gap: '8px', width: '100%', minHeight: '46px', padding: '10px 0', border: 0,
                borderTop: i ? '1px solid var(--pline)' : '1.5px solid var(--ink)', background: 'none', textAlign: 'left', fontSize: '16px', lineHeight: 1.5, cursor: r.go ? 'pointer' : 'default' }}>
                <span class="mut">{i + 1}</span><span style={{ fontWeight: r.go ? 600 : 400 }}>{r.name}</span><span class="mut" style={{ fontSize: '14px' }}>{r.page}</span></button>)}
            </div>
            <canvas ref={sheet} data-testid="elig-page-cover" data-cover={coverId} class="turn cover-page" style={{ zIndex: 7, ...place('cover') }}
              {...(order[openAt] === 'cover' ? { role: 'img' as const, 'aria-label': `The cover: ${[report.says.name, report.says.title, report.says.loan].filter(Boolean).join(', ')}` } : { 'aria-hidden': true as const })} />
          </>}
        </div>
        {short && <button type="button" data-testid="elig-tuning-phone" class="mf-phone in pill big" onClick={t.start}>Make it fit</button>}
        {atEnd && report && !tune && <div class="in" data-testid="elig-report" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', maxWidth: '100%' }}>
          <div role="group" aria-label="Show a page" class="views">{views.map((v) => <button key={v} type="button" data-testid={`elig-view-${v}`} aria-pressed={order[openAt] === v} onClick={() => report.onView(v)}>{label[v]}</button>)}</div>
          {!report.c.style && <button type="button" data-testid="elig-to-cover" class="mf-phone pill line" onClick={toPick}>Choose a cover</button>}
          <div style={{ maxWidth: '100%' }}>{report.downloads}</div>
        </div>}
      </aside>
    </div>
    <canvas ref={air} class="air" aria-hidden="true" />
  </div>;
}
