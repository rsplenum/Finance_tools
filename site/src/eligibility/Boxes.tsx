/**
 * The eligibility's boxes (DESK-ELIG): each of the engine's questions as a box, a card to pick or a row of a grid, read and
 * written through `ask.ts`. Nothing here works out a figure (rule 12): the figures shown are the engine's (`typedPeriods`,
 * `yearFigure`, `otherPeriod`, the counted month). The steps they sit on are `steps.ts`.
 */
import './boxes.css';
import { useRef, useState } from 'preact/hooks';
import { LOANS, PRESUMPTIVE, PROFIT, SIMPLE, STREAMS, incomeRule, otherPeriod, paidPct, simpleCounts, ticksFor, typedPeriods, yearFigure, type CountedLine, type EligInput, type Eligibility, type IncomeKind, type IncomeLine, type Question } from '../../../engine/eligibility';
import { fyLabel, lastFyEnd } from '../../../engine/eligibility-facts';
import { underRepo, REPO } from '../../../engine/repo-rate';
import SENSE from '../../../engine/data/sense.json';
import { loanName } from '../../../engine/loan-name';
import { rs } from '../../../engine/util';
import { INPUT, ONE_LEFT_SPANS, RadioCard, dateMask, keypad } from '../fields';
import { inLakhs } from '../desk';
import { senseAt } from '../sense';
import { MAIN, QUIET } from '../worked/parts';
import { LOAN_TYPES, boxText, key, readAnswer, removeBullet, removeLoan, type Def } from './ask';
import { boxId, boxOf, rowsOf, type Stop } from './steps';

export interface BoxProps {
  input: EligInput; e?: Eligibility; many: number; today: string;
  def: (q: Question) => Def;
  /** One box's answer; undefined clears it. */
  put: (q: Question, v: unknown) => void;
  /** A change to the lists: an applicant, an income, a loan or a lump sum added, removed or ticked. */
  edit: (fn: (I: EligInput) => void) => void;
}
const RUPEE = 'pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted';
const toward = (per?: string) => (per === 'per month' ? 'month' : per === 'per year' ? 'year' : undefined);
const counted = (line?: CountedLine, l?: IncomeLine) => (l?.kind === 'cash' ? 'Never counts' : line?.out === 'unticked' || line?.out === 'notHome' || line?.out === 'not3' ? 'Does not count' : undefined);
/** The three years of the grid, latest first, from the profit year: "FY 2025-26". */
export function yearNames(input: EligInput, today: string): string[] {
  const books = input.profitYear ?? lastFyEnd(today);
  return books === undefined ? ['Latest year', 'The year before', 'Two years before'] : [0, 1, 2].map((n) => `FY ${fyLabel(books - n)}`);
}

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
/** The EMIs paid now, drawn as the EMI box and its rows (ELIG23 point 7). */
const EMI_ROW: Question['id'][] = ['loanType', 'loanEmi', 'loanEnds', 'loanBalance', 'loanOpened', 'loanShare'];

/** What is typed in a box is kept as soon as it reads; a slip is said on leaving it. */
export function useBox(q: Question, d: Def, today: string, put: BoxProps['put']) {
  const [t, setT] = useState<string>();
  const [bad, setBad] = useState<string>();
  const v = d.get(), value = t ?? boxText(d, v);
  // EDGE2 (UX-49.2): an impossible or absurd figure said as it is typed, with the likely slip (`site/src/sense.ts`).
  const live = d.type === 'money' || d.type === 'num' ? senseAt(boxOf(q), value) : undefined;
  const said = bad ?? (live?.level === 'wrong' ? live.text : undefined);
  return {
    v, bad: said, // The box's own limit ("At most 30 years. If you meant 99 months…") on a figure the sense also finds absurd is that sense, said once.
    sense: live && (bad ? 'wrong' as const : live.level), check: !said && live?.level === 'check' ? live.text : undefined, value,
    onInput: (ev: Event) => {
      const el = ev.target as HTMLInputElement, raw = el.value;
      // A date or a month takes its dashes as the digits come (EL-10 point 1, EL-28 point 5; held by tests/date-mask.test.ts).
      const s = d.type === 'date' || d.type === 'month' ? dateMask(raw, t ?? boxText(d, v), d.type) : raw;
      if (s !== raw) el.value = s;
      setT(s); setBad(undefined);
      if (!s.trim()) return put(q, undefined);
      const r = readAnswer(d, s, today);
      // A figure past its most is never kept as the last one that read (300 typed leaves no 30 behind), and says so now.
      if (!r.problem) put(q, r.v); else if (r.now) { put(q, undefined); setBad(r.problem); }
    },
    onBlur: () => { if (t === undefined) return; const r = t.trim() ? readAnswer(d, t, today) : {}; if (r.problem) setBad(r.problem); else setT(undefined); },
  };
}

/** One question: its words, its box or its cards, and under it what the box needs said. A rupee box says its amount in lakh
 * or crore, a monthly or yearly one the other period too. */
export function Ask({ p, q, quiet }: { p: BoxProps; q: Question; quiet?: boolean }) {
  const d = p.def(q), b = useBox(q, d, p.today, p.put), id = boxOf(q), v = b.v;
  // "Vehicle loan 1: type" under its own head "Vehicle loan 1" is "Type".
  const head = q.loan !== undefined ? `${loanName(p.input.loans, q.loan)}: ` : '', own = head && d.short.startsWith(head) ? d.short.slice(head.length) : q.bullet !== undefined ? d.short.replace(/^Lump sum \d+: /, '') : d.short, short = own.charAt(0).toUpperCase() + own.slice(1);
  if (d.type === 'choice') return <fieldset id={id} data-cell={key(q)} data-box="choice" data-optional={q.optional || undefined} aria-labelledby={`${id}-l`} class="@container min-w-0">
    <span id={`${id}-l`} class={quiet ? 'sr-only' : 'mb-2 block text-base text-ink'}>{short}</span>
    <div class={`grid gap-2 ${ONE_LEFT_SPANS}`}>{(q.id === 'loan' ? LOANS.map((l) => ({ v: l.id as unknown, label: l.label, hint: l.say })) : d.options ?? []).map((o, i) =>
      <RadioCard key={String(o.v)} id={`${id}-${i}`} name={id} v={String(o.v)} checked={v === o.v} label={o.label} hint={o.hint} onPick={() => p.put(q, o.v)} onClear={q.optional ? () => p.put(q, undefined) : undefined} />)}</div>
    {v === undefined && q.optional && d.skip && <p data-testid="cell-said" class="mt-2 text-sm text-ink-muted text-pretty">Left blank: {d.skip.charAt(0).toLowerCase() + d.skip.slice(1)}</p>}
  </fieldset>;
  const money = d.type === 'money', num = money || d.type === 'num', per = d.per ?? d.unit, n = typeof v === 'number' ? v : undefined;
  const lakhs = money && n !== undefined && n >= 100000 ? inLakhs(n) : undefined;
  const other = money && n && toward(d.per) ? otherPeriod(n, toward(d.per)!) : undefined;
  const read = [lakhs, other ? `${other >= 100000 ? inLakhs(Math.round(other)) : rs(Math.round(other))} ${d.per === 'per month' ? 'per year' : 'per month'}` : undefined].filter(Boolean).join(', or ');
  const ph = d.type === 'date' ? 'dd-mm-yyyy' : d.type === 'month' ? 'mm-yyyy' : d.hint && d.hint.length < 16 ? d.hint : q.optional ? (d.skip && d.skip.length < 16 ? d.skip : 'Optional') : '';
  const long = v === undefined && d.hint && !(d.hint.length < 16) ? d.hint : undefined;
  // The soft floor (RATE-FLOOR): a rate under the repo rate is asked about, never refused.
  const low = q.id === 'rate' && n !== undefined && n < REPO.pct && n >= SENSE.monthRate.below && !b.bad && !b.check ? underRepo('The rate', n) : undefined;
  return <div data-cell={key(q)} data-box={d.type} data-per={d.per} data-optional={q.optional || undefined}>
    <label for={id} class="block text-base text-ink">{short}{per && <span class="text-ink-muted"> (<span data-testid="cell-per">{per}</span>)</span>}</label>
    <div class={`relative mt-1.5 ${d.type === 'text' ? 'max-w-md' : d.type === 'num' ? 'max-w-36' : 'max-w-64'}`}>{money && <span aria-hidden="true" class={RUPEE}>₹</span>}
      <input id={id} type="text" autoComplete="off" inputMode={d.type === 'text' ? undefined : keypad(undefined, num ? 'decimal' : 'numeric')} aria-label={d.label} placeholder={ph}
        class={`${INPUT} ${num ? 'num' : ''} ${money ? 'pl-7' : ''} ${b.bad ? 'border-bad' : 'border-edge'}`} aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} /></div>
    {!b.bad && read && <p data-testid="cell-read" class="num mt-1 text-sm text-ink-muted">{read}</p>}
    {b.bad && <p data-testid="cell-said" data-sense={b.sense} role="alert" class="mt-1 text-sm font-medium text-bad text-pretty">{b.bad}</p>}
    {b.check && <p data-testid="cell-check" data-sense="check" aria-live="polite" class="mt-1 text-sm text-warn text-pretty">{b.check}</p>}
    {low && <p data-testid="cell-check" data-sense="check" aria-live="polite" class="mt-1 text-sm text-warn text-pretty">{low.text}</p>}
    {!b.bad && long && <p data-testid="cell-hint" class="mt-1 text-sm text-ink-muted text-pretty">{long}</p>}
    {!b.bad && d.said && <p data-testid="cell-note" class="mt-1 text-sm text-ink-muted text-pretty">{d.said}</p>}
    {!b.bad && v === undefined && d.blank && <p data-testid="cell-blank" class="mt-1 text-sm text-ink-muted text-pretty">{d.blank}</p>}
  </div>;
}

/** The questions of a step, one under the other; a running loan's or a lump sum's under a head of its own, with its Remove. */
export function Asks({ p, qs }: { p: BoxProps; qs: Question[] }) {
  const groups: { id?: 'loan' | 'bullet'; n?: number; qs: Question[] }[] = [];
  for (const q of qs) {
    const id = q.bullet !== undefined ? 'bullet' as const : q.loan !== undefined ? 'loan' as const : undefined, n = q.bullet ?? q.loan, last = groups[groups.length - 1];
    if (last && last.id === id && last.n === n) last.qs.push(q); else groups.push({ id, n, qs: [q] });
  }
  return <div class="grid gap-5">{groups.map((g, j) => { const list = g.qs.map((q) => <Ask key={key(q)} p={p} q={q} />);
    if (!g.id) return <div key={j} class="grid gap-5">{list}</div>;
    const name = g.id === 'loan' ? loanName(p.input.loans, g.n!) : `Lump sum ${g.n! + 1}`;
    return <div key={`${g.id}${g.n}`} data-testid={`sheet-${g.id}`} class="grid gap-5 border-t border-line pt-4">
      <div class="flex items-center justify-between gap-3"><h3 class="text-sub font-semibold text-ink">{name}</h3>
        <button type="button" data-testid={`sheet-remove-${g.id}`} class={QUIET} aria-label={`Remove ${name}`} onClick={() => p.edit((I) => { if (g.id === 'loan') removeLoan(I, [], g.n!); else removeBullet(I, [], g.n!); })}>Remove</button></div>
      {list}</div>; })}</div>;
}

/** A box of the grid or of an EMI's row: the engine's question, read and written as its card would (`ask.ts`). */
function Cellbox({ p, q, cls, aria, ph }: { p: BoxProps; q?: Question; cls: string; aria: string; ph?: string }) {
  if (!q) return <span class={cls} aria-hidden="true" style={{ textAlign: 'right', paddingRight: '10px', color: 'var(--ink-muted)' }}>–</span>;
  return <Cellin p={p} q={q} cls={cls} aria={aria} ph={ph} />;
}
function Cellin({ p, q, cls, aria, ph }: { p: BoxProps; q: Question; cls: string; aria: string; ph?: string }) {
  const d = p.def(q), b = useBox(q, d, p.today, p.put);
  return <span class={cls} data-cell={key(q)} data-box={d.type} data-optional={q.optional || undefined} style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
    <input id={boxOf(q)} type="text" autocomplete="off" inputMode={keypad(undefined, d.type === 'month' ? 'numeric' : 'decimal')} aria-label={aria} placeholder={ph ?? ''}
      aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} />
    {b.bad && <span data-testid="cell-said" data-sense={b.sense} role="alert" class="text-warn" style={{ fontSize: '12.5px', lineHeight: 1.3, paddingTop: '2px' }}>{b.bad}</span>}
    {b.check && <span data-testid="cell-check" data-sense="check" aria-live="polite" class="text-warn" style={{ fontSize: '12.5px', lineHeight: 1.3, paddingTop: '2px' }}>{b.check}</span>}
  </span>;
}

/** Monthly or yearly, on a row of the grid: the canvas's small switch beside the row's name, smaller than the name (ELIG23 point 2). */
function Per({ label, per, onPick }: { label: string; per: 'month' | 'year'; onPick: (x: 'month' | 'year') => void }) {
  return <span role="group" aria-label={`${label} typed as`} class="elig-per">{(['month', 'year'] as const).map((x) =>
    <button key={x} type="button" data-testid="grid-per" aria-pressed={per === x} aria-label={`${label} ${x === 'month' ? 'per month' : 'per year'}`} onClick={() => onPick(x)}>{x === 'month' ? 'Monthly' : 'Yearly'}</button>)}</span>;
}

/** The applicant's share of an EMI: "I pay 100%" as it stands, changed only when someone else pays part of it (UX-114). */
function ShareCell({ p, q, name, says }: { p: BoxProps; q: Question; name: string; says: string }) {
  const d = p.def(q), v = d.get() as number | undefined, [t, setT] = useState<string>(), [bad, setBad] = useState<string>();
  const leave = () => {
    if (t === undefined) return;
    if (!t.trim()) { setT(undefined); setBad(undefined); return p.put(q, undefined); }
    const r = readAnswer(d, t, p.today);
    if (r.problem) return setBad(r.problem);
    setT(undefined); setBad(undefined); p.put(q, r.v === 100 ? undefined : r.v);
  };
  return <span class="ec" data-cell={key(q)} data-optional="true"><span class="ec-l" aria-hidden="true">Share of this EMI</span>
    <span class="ec-pay" data-bad={bad ? '' : undefined}><span aria-hidden="true">{says}</span><input id={boxOf(q)} data-testid="walk-emi-share" type="text" autocomplete="off" inputMode="decimal" aria-label={`Share of this EMI, ${name}, percent`} aria-invalid={bad ? true : undefined}
      value={t ?? String(v ?? 100)} onFocus={(ev) => (ev.target as HTMLInputElement).select()} onInput={(ev) => { setT((ev.target as HTMLInputElement).value); setBad(undefined); }} onBlur={leave} onKeyDown={(ev) => { if (ev.key === 'Enter') leave(); }} /><span aria-hidden="true">%</span></span>
    {bad && <span role="alert" class="text-warn" style={{ fontSize: '12.5px', lineHeight: 1.3 }}>{bad}</span>}</span>;
}

/** Each applicant's EMIs paid now (ELIG23 point 7): one box, the EMIs typed with + between them (a + button, as a phone's
 * number pad has none), and under it each loan with its six cells, all in view (UX-114). The box and the loans are one list. */
function Emis({ p, w, qs }: { p: BoxProps; w: number; qs: Question[] }) {
  const I = p.input, mine = (I.loans ?? []).map((l, k) => ({ l, k })).filter(({ l }) => (l.who && l.who >= 1 ? l.who : 1) === w);
  const box = qs.find((q) => q.id === 'emis'), field = useRef<HTMLInputElement>(null);
  const [t, setT] = useState<string>(), [bad, setBad] = useState<string>();
  const qOf = (id: Question['id'], k: number) => qs.find((q) => q.id === id && q.loan === k) ?? { id, step: 'running', who: w, loan: k, answered: false, optional: true } as Question;
  const emiDef = (k: number) => p.def(qOf('loanEmi', k));
  const text = I.applicants[w - 1]?.noLoans || (I.anyRunning === false && !!I.applicants[w - 1]) ? '0' : mine.filter(({ l }) => typeof l.emi === 'number').map(({ k }) => { const d = emiDef(k); return boxText(d, d.get()); }).join(' + ');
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
  return <div class="grid gap-3">
    <label data-cell={box ? key(box) : undefined} data-box="emis" class="grid gap-1.5">
      <span class="text-base text-ink">Existing EMIs per month</span>
      <span class="flex max-w-md items-center gap-2"><span class="relative min-w-0 flex-1"><span aria-hidden="true" class={RUPEE}>₹</span>
        <input ref={field} id={box ? boxOf(box) : `cell-emis-${w}`} class={`${INPUT} num pl-7 ${bad ? 'border-bad' : 'border-edge'}`} data-testid="walk-emis" type="text" autocomplete="off" inputMode={keypad(undefined, 'decimal')} aria-label="Existing EMIs per month, each with a + between" placeholder="0 if none"
          value={t ?? text} onInput={(ev) => { setT((ev.target as HTMLInputElement).value); setBad(undefined); }} onBlur={() => t !== undefined && commit(t)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' && t !== undefined) commit(t); }} aria-invalid={bad ? true : undefined} /></span>
        <button type="button" class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ink/6 text-ink hover:bg-ink/12" aria-label="Add another EMI" onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => { const s = (t ?? text).replace(/\s*\+?\s*$/, ''); setT(s ? `${s} + ` : ''); field.current?.focus(); }}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M7 1.5v11M1.5 7h11" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button></span>
      <span aria-live="polite" class={`text-sm text-pretty ${bad ? 'text-warn' : 'text-ink-muted'}`}>{bad ?? (n > 1 ? `${n} EMIs. Fill in each loan’s details below.` : n === 1 ? 'Fill in the loan’s details below. Tap + to add another EMI.' : 'Each EMI with a + between: 18,500 + 6,200')}</span>
    </label>
    {n > 0 && <div data-testid="walk-emi-rows" class="elig-emis">
      {mine.map(({ l, k }) => {
        const tv = l.type, name = loanName(I.loans, k), box = (id: Question['id'], label: string, ph: string) => <span class="ec"><span class="ec-l" aria-hidden="true">{label}</span><Cellbox p={p} q={qOf(id, k)} cls="ec-b" aria={`${label}, ${name}`} ph={ph} /></span>;
        return <div key={k} data-testid="walk-emi-row" role="group" aria-label={name} class="elig-emi">
          <p class="ec-h"><b>{name}</b>
          <button type="button" class="x" data-testid="walk-emi-remove" aria-label={`Remove ${name}`} onClick={() => p.edit((X) => { X.loans!.splice(k, 1); })}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M1.5 1.5 10.5 10.5M10.5 1.5 1.5 10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg></button></p>
          <span class="ec"><span class="ec-l" aria-hidden="true">Loan type</span><select data-cell={key(qOf('loanType', k))} aria-label={`Loan type, ${name}`} value={tv === undefined ? '' : String(tv)}
            onChange={(ev) => { const s = (ev.target as HTMLSelectElement).value; p.put(qOf('loanType', k), s || undefined); }}>
            <option value="">Choose</option>{LOAN_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}</select></span>
          {box('loanEmi', 'EMI per month', '₹')}
          {box('loanEnds', 'Last EMI in', 'mm-yyyy')}
          {box('loanBalance', 'Outstanding balance', '₹')}
          {box('loanOpened', 'Opened in', 'mm-yyyy')}
          <ShareCell p={p} q={qOf('loanShare', k)} name={name} says={p.many > 1 ? 'Pays' : 'I pay'} />
        </div>;
      })}
    </div>}
    {n > 0 && <p class="text-sm text-ink-muted text-pretty">The outstanding balance shows whether closing a loan is worth it. Change your share from 100% only if someone else pays part of the EMI.</p>}
    {(() => { const rest = qs.filter((q) => q.loan !== undefined && !EMI_ROW.includes(q.id)); return rest.length ? <Asks p={p} qs={rest} /> : null; })()}
  </div>;
}

/** An applicant's incomes as the canvas's grid: a row an income, a column a year (the last two optional), each row monthly
 * or yearly; the income tax and the other deductions under them, each with its own switch; the EMIs paid now under those. */
function Grid({ p, s }: { p: BoxProps; s: Stop }) {
  const w = s.who!, a = p.input.applicants[w - 1] ?? { incomes: [] }, simple = !!p.input.simple;
  const names = yearNames(p.input, p.today).slice(0, 3), typed = typedPeriods(p.input).applicants[w - 1];
  const of = (row: Row, y: number, line?: number) => s.qs.find((q) => q.line === line && CELL[q.id]?.[0] === row && CELL[q.id]?.[1] === y);
  const add = (kind: IncomeKind) => { p.edit((I) => {
    while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true });
    I.applicants[w - 1].incomes.push({ kind, ...(kind === 'salary' ? { hasVariable: false, hasBonus: false } : {}) });
  }); };
  const lines = rowsOf(a.incomes);
  const kinds = [...FIRST, ...STREAMS.groups.flatMap((g) => g.kinds).filter((k) => !FIRST.includes(k))].filter((k) => !(simple && (k === 'variable' || k === 'oldPension')));
  const others = s.qs.filter((q) => q.line === undefined && q.loan === undefined && !CELL[q.id] && q.id !== 'streams' && q.id !== 'emis' && q.id !== 'plInterest'), inProfit = s.qs.filter((q) => q.id === 'plInterest');
  const hasPrior = lines.some(({ l }) => !SIMPLE.latestOnly.includes(l.kind) && yearFigure(l, 1) !== undefined);
  const otherOf = (v: number | undefined, per: 'month' | 'year') => (typeof v === 'number' && v > 0 ? `${rs(Math.round(otherPeriod(v, per)))} ${per === 'month' ? 'per year' : 'per month'}` : '');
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
    const per = (row === 'other' ? a.otherPer ?? a.itrPer : a.itrPer) ?? 'year';
    const first = row === 'tax' ? a.itr?.tax : row === 'other' ? a.itr?.other : a.itr?.total;
    return <span data-testid={tid} style={{ display: 'contents' }}>
      <span class="lb"><span class="lbn"><span class="text-base font-medium text-ink">{label}</span>
        {row === 'total' ? <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>{per === 'month' ? 'Per month' : 'Per year'}</span>
          : <Per label={label} per={per} onPick={(x) => p.edit((I) => { const m = I.applicants[w - 1]; if (row === 'tax') { if (x === 'year') delete m.itrPer; else m.itrPer = x; } else m.otherPer = x; })} />}</span>
        <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>{row === 'total' ? '' : otherOf(first, per)}</span></span>
      <span class="x" />{cells(row, label, per === 'month' ? ' per month' : '')}</span>;
  };
  return <div data-testid="walk-grid" class="grid gap-5">
    {lines.length > 0 && <div class="elig-years">
      <span class="hd0" />{names.map((y, i) => <span key={y} class="yh">{y}<small>{i === 0 ? 'latest' : '\u00a0'}</small></span>)}<span class="hd9" />
      {lines.map(({ l, k }) => {
        const label = said(l.kind), rule = incomeRule(l.kind), own = rule.period === 'month' ? 'month' : 'year', per = l.per ?? own;
        const line = p.e?.lines.find((x) => x.who === w && x.line === k), status = counted(line, l);
        const q0 = of('figure', 0, k), v0 = q0 ? p.def(q0).get() : undefined, shown = rule.period === 'value' ? '' : otherOf(typeof v0 === 'number' ? v0 : undefined, per);
        const extra = s.qs.filter((q) => q.line === k && !CELL[q.id]);
        const dep = PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind) && [0, 1, 2].some((y) => of('dep', y, k));
        return <span key={k} data-testid="walk-income" data-kind={l.kind} style={{ display: 'contents' }}>
          <span class="lb"><span class="lbn"><span class="text-base font-medium text-ink">{label}</span>
            {rule.period !== 'value' && l.kind !== 'cash' && <Per label={label} per={per} onPick={(x) => p.edit((I) => { const m = I.applicants[w - 1].incomes[k]; if (x === own) delete m.per; else m.per = x; })} />}</span>
            <span data-testid="grid-yearly" style={{ fontSize: '13px', color: status ? 'var(--warn)' : 'var(--ink-muted)' }}>{status ?? shown}</span></span>
          <button type="button" class="x" data-testid="walk-remove-income" aria-label={`Remove ${label}`} onClick={() => p.edit((I) => { I.applicants[w - 1].incomes.splice(k, 1); })}>{X}</button>
          {cells('figure', label, per === 'month' ? ' per month' : '', k)}
          {dep && <><span class="lb" style={{ paddingLeft: '12px', fontSize: '14px', color: 'var(--ink-muted)' }}>Depreciation</span><span class="x" />{cells('dep', `${label} depreciation`, '', k)}</>}
          {extra.length > 0 && <span class="sub" style={{ padding: '4px 0 8px' }}><Asks p={p} qs={extra} /></span>}
          {!simple && ticksFor(l.kind) && <span class="sub" data-testid="grid-ticks" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', margin: '-4px 0 4px' }}>
            {(['verifiable', 'continuous'] as const).map((f) => <label key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '44px', fontSize: '14px', color: 'var(--ink-muted)' }}>
              <input type="checkbox" checked={l[f] === true} style={{ width: '18px', height: '18px', accentColor: 'var(--ink)' }} aria-label={`${label}: ${f}`}
                onChange={(ev) => { const on = (ev.target as HTMLInputElement).checked; p.edit((I) => { const m = I.applicants[w - 1].incomes[k]; if (on) m[f] = true; else delete m[f]; }); }} />
              {f === 'verifiable' ? 'Verifiable' : 'Continuous'}</label>)}</span>}
        </span>;
      })}
      {itrRow('tax', 'Income tax', 'grid-tax')}
      {itrRow('other', 'Other deductions', 'grid-other')}
      {itrRow('total', 'Total income in the return', 'grid-total')}
    </div>}
    {of('other', 0) && <span class="text-sm text-ink-muted text-pretty">Other deductions: NPS, provident fund, professional tax. Left blank: none.</span>}
    <div><span class={`relative ${lines.length ? QUIET : MAIN} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus`}>{lines.length ? 'Add another income' : 'Add an income'}
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 14 14" style={{ marginLeft: '10px' }}><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      <select data-testid="grid-add" id={boxId(`streams-${w}`)} value="" class="absolute inset-0 w-full cursor-pointer opacity-0" aria-label={lines.length ? 'Add another income' : 'Add an income'} onChange={(ev) => { const v = (ev.target as HTMLSelectElement).value as IncomeKind; if (v) add(v); (ev.target as HTMLSelectElement).value = ''; }}>
        <option value="">Choose an income</option>{kinds.map((k) => <option key={k} value={k}>{said(k)}</option>)}</select></span></div>
    {!simple && lines.some(({ l }) => ticksFor(l.kind)) && <span data-testid="grid-ticks-note" class="text-sm text-ink-muted text-pretty">Verifiable: a document proves it. Continuous: it came in each of the last three years and goes on. Both are optional; a tick adds a line to the report, and the income counts the same without it.</span>}
    {simple && lines.length > 0 && <span data-testid="grid-years-note" class="text-sm text-ink-muted text-pretty">
      Apart from salary and rent, banks usually take the average of two years. {hasPrior ? `Where ${names[1]} is filled, we take the average.` : `With only ${names[0]} filled, we use that year.`}</span>}
    {simple && lines.some(({ l }) => paidPct(l.kind) !== 100) && <span data-testid="grid-bonus-note" class="text-sm text-ink-muted text-pretty">
      Banks usually count {paidPct('bonus')}% of a bonus or variable pay, because it can fall. Earlier years are optional: fill them and we take the average.</span>}
    {others.length > 0 && <Asks p={p} qs={others} />}
    <Emis p={p} w={w} qs={s.qs.filter((q) => q.id === 'emis' || q.loan !== undefined)} />
    {inProfit.length > 0 && <Asks p={p} qs={inProfit} />}
    {lines.length > 0 && p.e && !!p.e.counted && <Room p={p} />}
  </div>;
}

/** The canvas's panel under the incomes: the engine's month as it stands, what is kept aside and what is left for an EMI. */
function Room({ p }: { p: BoxProps }) {
  const e = p.e!;
  return <div class="num grid gap-1.5 rounded-card bg-surface p-4 text-base text-ink" aria-live="polite">
    <div class="flex items-baseline justify-between gap-4"><span>Monthly in-hand income</span><span class="font-semibold">{rs(e.counted!)}</span></div>
    {e.keep !== undefined && <div class="flex items-baseline justify-between gap-4"><span>Take-home kept aside</span><span class="font-semibold">{rs(e.keep)}</span></div>}
    {(e.running ?? 0) > 0 && <div class="flex items-baseline justify-between gap-4"><span>Existing EMIs</span><span class="font-semibold">{rs(e.running!)}</span></div>}
    {e.room !== undefined && <div class="flex items-baseline justify-between gap-4 border-t border-line pt-1.5 font-semibold"><span>Left for a new EMI</span><span>{e.room < 0 ? `−${rs(-e.room)}` : rs(e.room)}</span></div>}
  </div>;
}


/** A step's own boxes, with the lists that can grow and shrink on it. */
export function StepBody({ p, s, onGo }: { p: BoxProps; s: Stop; onGo: (id: string) => void }) {
  const I = p.input, w = s.who ?? 1, add = (n: number) => { p.edit((X) => { X.joint = true; while (X.applicants.length < n) X.applicants.push({ incomes: [], noRetire: true }); }); onGo(`p${n}`); };
  if (s.kind === 'grid') return <><Grid p={p} s={s} />
    {p.many < 4 && s.who === p.many && <div class="mt-5"><button type="button" data-testid="walk-add-applicant" class={QUIET} onClick={() => add(p.many + 1)}>Add {p.many > 1 ? 'another' : 'a'} co-applicant</button></div>}</>;
  if (s.kind === 'person') return <><Asks p={p} qs={s.qs} />
    {p.many > 1 && <div class="mt-5"><button type="button" data-testid="sheet-remove-applicant" class={QUIET} onClick={() => { p.edit((X) => { X.applicants.splice(w - 1, 1); if (X.applicants.length < 2) X.joint = false; if (!X.applicants.length) X.applicants.push({ incomes: [] });
      // An EMI follows its applicant: one of the applicant removed goes too, and those after move up a place.
      X.loans = (X.loans ?? []).filter((l) => (l.who ?? 1) !== w).map((l) => ((l.who ?? 1) > w ? { ...l, who: l.who! - 1 } : l)); }); onGo(`p${Math.max(1, w - 1)}`); }}>Remove this applicant</button></div>}</>;
  const cap = s.id === 'property' ? p.e?.cap : undefined, whose = [...new Set(s.qs.filter((q) => q.id === 'emis').map((q) => q.who ?? 1))];
  // An applicant's EMIs in one box and their rows, wherever they are asked.
  const inEmis = (q: Question) => whose.length > 0 && (q.id === 'emis' || EMI_ROW.includes(q.id));
  return <><Asks p={p} qs={s.qs.filter((q) => !inEmis(q))} />
    {whose.map((x) => <div key={x} class="mt-5"><Emis p={p} w={x} qs={s.qs.filter((q) => inEmis(q) && (q.who ?? 1) === x)} /></div>)}
    {s.id === 'running' && I.anyRunning && <div class="mt-5"><button type="button" data-testid="elig-add-loan" class={QUIET} onClick={() => p.edit((X) => { (X.loans ??= []).push({}); })}>Add another loan</button></div>}
    {s.id === 'ways' && I.anyBullets && <div class="mt-5"><button type="button" data-testid="elig-add-bullet" class={QUIET} onClick={() => p.edit((X) => { (X.bullets ??= []).push({}); })}>Add a lump sum</button></div>}
    {s.id === 'property' && p.e?.rentNeedsHome && <p data-testid="walk-rent-home" class="mt-4 text-sm text-ink-muted text-pretty">Banks usually count the rent only with proof that you own at least one home you live in, in your name.</p>}
    {cap && <div data-testid="walk-cap" class="num mt-5 rounded-card bg-surface p-4">
      <p class="font-semibold text-ink">A bank can lend up to {rs(cap.amount)} on this property</p>
      <p class="mt-0.5 text-sm text-ink-muted">{cap.sets === 'rbi' && cap.rbi ? `RBI’s ${cap.rbi.pct}% of ${rs(cap.cost)}. You also pay the stamp duty and registration yourself.` : `${100 - cap.marginPct}% of ${rs(cap.cost)}, after the bank’s margin`}</p></div>}</>;
}
