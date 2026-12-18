/**
 * The eligibility as Rahul's canvas draws it (ELIG22, D-UX-449): a rail of the walk's parts on the left, one screen in the
 * middle, and the case written on a sheet of paper on the right, every line of it a tap back to where it was typed. The
 * order is the canvas's: the loan, the loan in mind, who applies, each one's income year by year, the property, the rate
 * and tenure, the report. Nothing here works out a figure (rule 12): the boxes are the engine's questions (`questions`),
 * read and written through `ask.ts`, and every figure on the sheet is the engine's (`typedPeriods`, `yearFigure`,
 * `yearTotals`, the answer's own).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { LOANS, PRESUMPTIVE, PROFIT, SIMPLE, STREAMS, incomeRule, loanRule, ticksFor, typedPeriods, yearFigure, yearTotals, type CountedLine, type EligInput, type IncomeKind, type IncomeLine, type Question, type Step } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';
import { Sheet as Dialog } from '../worked/Sheet';
import { MAIN, QUIET } from '../worked/parts';
import { CellInput, ONE_LEFT_SPANS, RadioCard, STEP_HEAD } from '../fields';
import { key, shown, boxText, readAnswer } from './ask';
import { ADD, Boxes, QUIET_LINK, yearNames, type SheetProps } from './Sheet';
import { railEntries, type Stop, type WizardProps } from './Wizard';
import { StepBar } from '../worked/StepBar';
import { CoverChoice, ReportPile, type CoverState, type View } from './Report';
import type { CoverStyle } from '../doc/cover-art';
import type { Doc } from '../doc/doc';
import type { SheetFindings } from '../worked/LiveSheet';

/** The report's parts the page hands the walk (ELIG23 point 20): the paper with its cover, the cover's state, the downloads. */
export interface WalkReport { doc: Doc; c: CoverState; put: (f: (c: CoverState) => CoverState) => void; thumb: (s: CoverStyle) => Doc | undefined; view: View; onView: (v: View) => void; downloads: ComponentChildren }

/** At a glance, the report's first page in the pile: the engine's verdict, its bars and its figures, at a reading size. */
function GlancePage({ f }: { f: SheetFindings }) {
  const v = f.verdict, tone = v?.tone === 'bad' ? 'text-bad' : v?.tone === 'warn' ? 'text-warn' : 'text-good';
  return <div data-testid="elig-glance" class="flex min-h-full flex-col gap-4 font-paper">
    {v && <div><p class="italic text-paper-muted">{v.ask}</p>
      <p class="text-[2.5rem] font-medium leading-tight tracking-[-0.02em] tabular-nums">{v.most?.value}</p>
      <p class={`mt-1 text-lg font-semibold ${tone}`}>{v.word}</p>
      {v.most?.label && <p class="mt-1 text-sm text-paper-muted text-pretty">{v.most.label}</p>}</div>}
    {f.glance && <div class="border-y border-on-paper/30 py-3">{f.glance}</div>}
    {v?.stops && <ul class="grid gap-1 text-sm text-pretty">{v.stops.map((x) => <li key={x}>{x}</li>)}</ul>}
    {v?.note && <p class="text-sm text-paper-muted text-pretty">{v.note}</p>}
    {f.kpis?.some((k) => k.value) && <dl class="grid">{f.kpis.filter((k) => k.value).map((k) => <div key={k.id} class="flex justify-between gap-4 py-1"><dt class="text-paper-muted">{k.label}</dt><dd class="font-semibold tabular-nums">{k.value}</dd></div>)}</dl>}
  </div>;
}

type Group = 'loan' | 'people' | 'property' | 'rate' | 'report';
const GROUPS: [Group, string][] = [['loan', 'The loan'], ['people', 'Applicants'], ['property', 'The property'], ['rate', 'Interest and tenure'], ['report', 'Your report']];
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

/** The boxes the income grid draws itself: an income's figure a year, its depreciation, and the tax and income of the return. */
const CELL: Partial<Record<Question['id'], [row: 'figure' | 'dep' | 'tax' | 'total', y: 0 | 1 | 2]>> = {
  gross: ['figure', 0], profit: ['figure', 0], amount: ['figure', 0], pension: ['figure', 0], priorProfit: ['figure', 1], priorAmount: ['figure', 1], prior2Profit: ['figure', 2], prior2Amount: ['figure', 2],
  depreciation: ['dep', 0], priorDepreciation: ['dep', 1], prior2Depreciation: ['dep', 2],
  itrTax: ['tax', 0], itrTaxPrior: ['tax', 1], itrTaxPrior2: ['tax', 2], itrTotal: ['total', 0], itrTotalPrior: ['total', 1], itrTotalPrior2: ['total', 2],
};
const PERSON: Question['id'][] = ['dob', 'name', 'does'];

/** The canvas's screens of this case, in its order. Every question the engine asks sits in exactly one screen; `shows`
 * keeps Simple's (Professional's added boxes wait in Professional). Three questions are the walk's own, each written
 * where the engine reads it: the retirement age, and the loan in mind's EMI afforded (the amount and the years are the
 * engine's, moved up from the rate's screen). */
export function canvasStops(steps: Step[], input: EligInput, many: number, shows?: (q: Question) => boolean): Stop[] {
  const out: Stop[] = [], see = (qs: Question[]) => (shows ? qs.filter(shows) : qs);
  const aim = input.loan !== 'nce' && input.loan !== 'lrd';
  // The amount and the tenure are the engine's last questions; the canvas asks them second, so they are asked here, written
  // where the engine reads them, and left off the rate's screen.
  const moved = aim ? steps.find((s) => s.id === 'newLoan')?.questions.filter((q) => q.id === 'wanted' || q.id === 'years') ?? [] : [];
  const mind: Question[] = [{ id: 'wanted', step: 'newLoan', answered: (input.wanted ?? 0) > 0, optional: true }, { id: 'years', step: 'newLoan', answered: (input.years ?? 0) > 0, optional: true }];
  for (const st of steps) {
    if (st.id === 'applicant') {
      const w = st.who!, a = input.applicants[w - 1], one = many <= 1, name = a?.name?.trim();
      const whose = one ? 'Your' : `${name || `Applicant ${w}`}’s`;
      if (input.loan === 'pension') { out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant', qs: see(st.questions), steps: ['applicant'] }); continue; }
      const retire: Question = { id: 'retireAge', step: 'applicant', who: w, answered: Boolean(a && ((a.retireAge ?? 0) > 0 || a.noRetire)), optional: true };
      out.push({ id: `p${w}`, kind: 'person', who: w, title: name || (one ? 'You' : `Applicant ${w}`), ask: w > 1 ? 'The co-applicant' : 'The applicant',
        qs: [...see(st.questions.filter((q) => PERSON.includes(q.id))), retire], steps: ['applicant'] });
      out.push({ id: `g${w}`, kind: 'grid', who: w, title: 'Income', ask: `${whose} income, year by year`, why: 'Figures before tax. Set each one to monthly or yearly.',
        qs: see(st.questions.filter((q) => !PERSON.includes(q.id))), steps: ['applicant'] });
      continue;
    }
    const id = st.id === 'letting' ? 'property' : st.id, last = out[out.length - 1];
    const qs = see(st.questions.filter((q) => !moved.includes(q)));
    if (last?.id === id) { last.qs.push(...qs); last.steps.push(st.id); continue; }
    const [title, ask, why] = TITLES[id]?.(input) ?? [st.id, st.id];
    if (qs.length || id === 'loan') out.push({ id, kind: 'boxes', title, ask, why, qs, steps: [st.id] });
    if (aim && (id === 'purpose' || (id === 'loan' && input.loan !== 'home' && input.loan !== undefined))) {
      const afford: Question = { id: 'afford', step: 'newLoan', answered: (input.afford ?? 0) > 0, optional: true };
      out.push({ id: 'mind', kind: 'boxes', title: 'In mind', ask: 'The loan you have in mind', why: 'All three can stay blank: the answer then shows the largest loan and the longest tenure.', qs: [...mind, afford], steps: ['newLoan'] });
    }
  }
  out.push({ id: 'answer', kind: 'answer', title: 'The report', ask: 'Your report', qs: [], steps: [] });
  return out;
}
const TITLES: Record<string, (i: EligInput) => [string, string, string?]> = {
  loan: () => ['Loan', 'The loan and its use'],
  purpose: () => ['The home', 'The kind of home'],
  who: () => ['Who applies', 'Applicants', 'Applying with someone lets their income count too.'],
  running: () => ['EMIs now', 'EMIs paid now', 'Each loan running today, with the month it ends.'],
  price: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : ['The purchase', 'The purchase']),
  lease: () => ['The lease', 'The lease'],
  property: (i) => (i.loan === 'vehicle' ? ['The vehicle', 'The vehicle'] : i.loan === 'consumer' ? ['The purchase', 'The purchase'] : ['The property', 'The property']),
  newLoan: () => ['Interest, tenure', 'Interest and tenure'],
  ways: () => ['Ways to repay', 'Ways to repay', 'Leave any of these blank: the report still shows each way to repay.'],
};

const leftAt = (s: Stop) => [...s.qs, ...(s.also ?? [])].filter((q) => !q.optional && !q.answered).length;
const counted = (line?: CountedLine, l?: IncomeLine) => (l?.kind === 'cash' ? 'Never counts' : line?.out === 'unticked' || line?.out === 'notHome' || line?.out === 'not3' ? 'Does not count' : !line || line.out ? undefined : `Counts ${rs(Math.round(line.counted))} a month`);

/** The first question: each loan by its name and what it is for, home first (D-UX-449 point 9). */
function Loans({ p, q }: { p: SheetProps; q: Question }) {
  const d = p.def(q), v = d.get(), name = `walk-${key(q)}`;
  return <fieldset data-cell={key(q)} data-box="choice" aria-labelledby="walk-h" class="min-w-0 @container"><div class={`grid gap-2 ${ONE_LEFT_SPANS}`}>{LOANS.map((l) =>
    <RadioCard key={l.id} id={`${name}-${l.id}`} name={name} v={l.id} checked={v === l.id} label={l.label} hint={l.say} onPick={() => p.put(q, l.id)} />)}</div></fieldset>;
}

/** One box of the grid: the engine's question, read and written as its card would (`ask.ts`). */
function Cell({ p, q, label }: { p: SheetProps; q?: Question; label: string }) {
  const [wrong, setWrong] = useState<string>();
  if (!q) return <span aria-hidden="true" class="flex min-h-11 items-center px-2 text-ink-muted">–</span>;
  const d = p.def(q), id = `cell-${key(q).replace(/[^a-z0-9]+/gi, '-')}`;
  return <span data-cell={key(q)} class="block min-w-0 [&_input]:min-h-11 [&_input]:w-full [&_input]:rounded-control [&_input]:border [&_input]:border-edge [&_input]:bg-field [&_input]:px-3 [&_input]:text-right [&_input]:tabular-nums">
    <CellInput id={id} name={label} value={boxText(d, d.get())} decimal invalid={!!wrong} wrong={wrong}
      onCommit={(raw) => { if (!raw.trim()) { setWrong(undefined); p.put(q, undefined); return; } const r = readAnswer(d, raw, p.today); setWrong(r.problem); if (!r.problem) p.put(q, r.v); }} />
  </span>;
}

/** Monthly or yearly, for a row of the grid: smaller than the row's name (ELIG23 point 2), on every income and the return's rows. */
function Per({ label, per, onPick }: { label: string; per: 'month' | 'year'; onPick: (x: 'month' | 'year') => void }) {
  return <div role="group" aria-label={`${label}: monthly or yearly`} class="mt-1 inline-flex rounded-full bg-ink/6 p-0.5 text-[0.8125rem] leading-none">
    {(['month', 'year'] as const).map((x) => <button key={x} type="button" data-testid="grid-per" aria-pressed={per === x} class={`h-[1.625rem] min-w-[1.5rem] rounded-full px-2.5 ${per === x ? 'bg-field font-medium text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}
      onClick={() => onPick(x)}>{x === 'month' ? 'Monthly' : 'Yearly'}</button>)}
  </div>;
}

/** An applicant's incomes as the canvas's grid: a row an income, a column a year (two in Simple, three in Professional,
 * D-UX-449 point 1), each row monthly or yearly, the return's tax under them; the boxes an income asks beyond its figures
 * under its row. */
function Grid({ p, s, onAdd }: { p: SheetProps; s: Stop; onAdd: () => void }) {
  const w = s.who!, a = p.input.applicants[w - 1] ?? { incomes: [] }, simple = !!p.input.simple, n = 3;
  const names = yearNames(p.input, p.today).slice(0, n), typed = typedPeriods(p.input).applicants[w - 1];
  const at = (id: Question['id'], line?: number) => s.qs.find((q) => q.id === id && q.line === line);
  const of = (row: 'figure' | 'dep' | 'tax' | 'total', y: number, line?: number) => s.qs.find((q) => q.line === line && CELL[q.id]?.[0] === row && CELL[q.id]?.[1] === y);
  const add = (kind: IncomeKind) => { p.edit((I) => {
    while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true });
    // Both ticks start off: a tick is the borrower's word (rule 14).
    I.applicants[w - 1].incomes.push({ kind, ...(ticksFor(kind) ? { verifiable: false, continuous: false } : {}), ...(kind === 'salary' ? { hasVariable: false, hasBonus: false } : {}) });
  }); };
  const lines = a.incomes.map((l, k) => ({ l, k })).filter(({ l }) => l.kind !== 'addback' && l.kind !== 'future' && l.kind !== 'lease');
  const cols = `minmax(9.5rem,1.4fr) repeat(${n}, minmax(6.5rem,1fr)) 2.75rem`;
  const rowCls = 'grid items-start gap-x-2 gap-y-1 @max-[34rem]:grid-cols-2 @min-[34rem]:[grid-template-columns:var(--cols)]';
  const yearLabel = (y: number) => <span class="text-xs text-ink-muted @min-[34rem]:sr-only">{names[y]}</span>;
  const others = s.qs.filter((q) => q.line === undefined && !CELL[q.id] && q.id !== 'streams');
  const hasPrior = lines.some(({ l }) => !SIMPLE.latestOnly.includes(l.kind) && yearFigure(l, 1) !== undefined);
  const kinds = [...FIRST, ...STREAMS.groups.flatMap((g) => g.kinds).filter((k) => !FIRST.includes(k))].filter((k) => !(simple && (k === 'variable' || k === 'oldPension')));
  const yearRow = (label: string, row: 'tax' | 'total', tid: string) => <div data-testid={tid} class={rowCls} style={{ gridTemplateColumns: undefined }}>
    <span class="col-span-2 self-center text-base font-medium text-ink @min-[34rem]:col-span-1">{label}</span>
    {names.map((_, y) => <label key={y} class="block min-w-0">{yearLabel(y)}<Cell p={p} q={of(row, y)} label={`${label}, ${names[y]}`} /></label>)}
  </div>;
  return <div data-testid="walk-grid" class="@container">
    <div class="grid gap-y-3" style={{ '--cols': cols } as Record<string, string>}>
      <div aria-hidden="true" class={`${rowCls} @max-[34rem]:hidden`}>
        <span />{names.map((y, i) => <span key={y} class="px-1 text-sm text-ink-muted"><span class="font-medium text-ink">{y}</span> {i === 0 ? 'latest' : 'optional'}</span>)}
      </div>
      {lines.map(({ l, k }) => {
        const label = said(l.kind), rule = incomeRule(l.kind), per = l.per ?? (rule.period === 'month' ? 'month' : 'year'), line = p.e?.lines.find((x) => x.who === w && x.line === k);
        const yearly = rule.period !== 'value' && per === 'month' ? yearFigure(typed?.incomes[k] ?? l, 0) : undefined;
        const extra = s.qs.filter((q) => q.line === k && !CELL[q.id]);
        const status = counted(line, l);
        return <div key={k} data-testid="walk-income" data-kind={l.kind} class="border-t border-line pt-3">
          <div class={rowCls}>
            <div class="min-w-0">
              <p class="text-base font-medium text-ink">{label}</p>
              {rule.period !== 'value' && l.kind !== 'cash' && <Per label={label} per={per} onPick={(x) => p.edit((I) => { const m = I.applicants[w - 1].incomes[k]; if (x === (rule.period === 'month' ? 'month' : 'year')) delete m.per; else m.per = x; })} />}
              {yearly !== undefined && <p data-testid="grid-yearly" class="mt-1 text-sm text-ink-muted">{rs(yearly)} a year</p>}
              {status && <p class="mt-1 text-sm text-good">{status}</p>}
              {!simple && ticksFor(l.kind) && <div class="mt-1 flex flex-wrap gap-x-4">{(['verifiable', 'continuous'] as const).map((f) => <label key={f} class="inline-flex min-h-11 items-center gap-2 text-base text-ink">
            <input type="checkbox" data-testid={`stream-${f}`} class="size-5 accent-ink" checked={Boolean(l[f])} onChange={(ev) => p.edit((I) => { I.applicants[w - 1].incomes[k][f] = (ev.target as HTMLInputElement).checked; })} />
            {f === 'verifiable' ? 'Verifiable' : 'Continuous'}</label>)}</div>}
            </div>
            {names.map((_, y) => <label key={y} class="block min-w-0">{yearLabel(y)}<Cell p={p} q={of('figure', y, k)} label={`${label}, ${names[y]}`} /></label>)}
            <button type="button" data-testid="walk-remove-income" aria-label={`Remove ${label}`} class="inline-flex size-11 items-center justify-center justify-self-end rounded-full text-ink-muted hover:bg-ink/6 hover:text-ink @max-[34rem]:row-start-1 @max-[34rem]:col-start-2"
              onClick={() => p.edit((I) => { I.applicants[w - 1].incomes.splice(k, 1); })}>
              <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
          </div>
          {PROFIT.kinds.includes(l.kind) && !PRESUMPTIVE.includes(l.kind) && [0, 1, 2].some((y) => of('dep', y, k)) && <div class={`mt-2 ${rowCls}`}>
            <span class="col-span-2 self-center pl-3 text-sm text-ink-muted @min-[34rem]:col-span-1">Depreciation</span>
            {names.map((_, y) => <label key={y} class="block min-w-0">{yearLabel(y)}<Cell p={p} q={of('dep', y, k)} label={`${label} depreciation, ${names[y]}`} /></label>)}
          </div>}
          {extra.length > 0 && <div class="mt-2 max-w-[36rem]"><Boxes p={p} qs={extra} /></div>}
          {simple && l.kind === 'salary' && !a.incomes.some((x) => x.kind === 'bonus') && <button type="button" data-testid="grid-add-bonus" class={`mt-2 ${QUIET_LINK}`} onClick={() => add('bonus')}><span aria-hidden="true">+</span>&nbsp;Annual bonus</button>}
        </div>;
      })}
      {(of('tax', 0) || of('tax', 1) || of('tax', 2)) && <div class="border-t border-line pt-3">{yearRow('Income tax', 'tax', 'grid-tax')}</div>}
      {(of('total', 0) || of('total', 1) || of('total', 2)) && yearRow('Total income in the return', 'total', 'grid-total')}
    </div>
    <label class="mt-4 inline-flex min-h-11 items-center gap-2 text-base text-ink">
      <span class="sr-only">Add another income</span>
      <select data-testid="grid-add" class={`${ADD} bg-transparent pr-8`} value="" onChange={(ev) => { const v = (ev.target as HTMLSelectElement).value as IncomeKind; if (v) add(v); (ev.target as HTMLSelectElement).value = ''; }}>
        <option value="">{lines.length ? '+ Add another income' : '+ Add an income'}</option>
        {kinds.map((k) => <option key={k} value={k}>{said(k)}</option>)}
      </select>
    </label>
    {lines.length === 0 && at('streams') && <p class="mt-1 text-sm text-ink-muted">Start with the income that is largest.</p>}
    {simple && lines.length > 0 && <p data-testid="grid-years-note" class="mt-4 max-w-prose text-sm text-ink-muted text-pretty">
      Apart from salary and rent, banks usually take the average of two years. {hasPrior ? `Where ${names[1]} is filled, we take the average.` : `With only ${names[0]} filled, we use that year.`}</p>}
    {others.length > 0 && <div class="mt-4 max-w-[36rem]"><Boxes p={p} qs={others} /></div>}
    <p class="mt-4"><button type="button" data-testid="walk-add-applicant" class={QUIET_LINK} onClick={onAdd} disabled={p.input.applicants.length >= 4}><span aria-hidden="true">+</span>&nbsp;Add applicant</button></p>
  </div>;
}

/** The case on paper (the canvas's right pane): each answer in the borrower's words, the incomes a year from the engine,
 * every line a tap to the screen it came from. */
function Ledger({ p, stops, at, onGo, head }: { p: SheetProps; stops: Stop[]; at: Stop; onGo: (id: string, k?: string) => void; head?: ComponentChildren }) {
  const simple = !!p.input.simple, n = simple ? 2 : 3, names = yearNames(p.input, p.today).slice(0, n), typed = typedPeriods(p.input);
  const line = (k: string, label: string, text: string, go: () => void) => <li key={k}><button type="button" class="grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 rounded-sm px-1 py-1 text-left hover:bg-ink/6" onClick={go}>
    <span class="text-paper-muted">{label}</span><span class="text-right tabular-nums [overflow-wrap:anywhere]">{text}</span></button></li>;
  const blocks: ComponentChildren[] = [];
  for (const s of stops) {
    if (s.kind === 'answer') continue;
    if (s.kind === 'grid') {
      const a = p.input.applicants[s.who! - 1], ta = typed.applicants[s.who! - 1];
      if (!a?.incomes.length || !ta) continue;
      const tot = yearTotals(ta), tax = [a.itr?.tax, a.itrPrior?.tax, a.itrPrior2?.tax];
      const cell = (v?: number) => <td class="py-0.5 pl-2 text-right tabular-nums">{v === undefined ? '' : rs(v)}</td>;
      blocks.push(<div key={s.id} class="mt-2"><button type="button" class="w-full rounded-sm px-1 text-left hover:bg-ink/6" onClick={() => onGo(s.id)}>
        <table class="w-full text-sm"><caption class="py-1 text-left text-paper-muted">Income a year</caption>
          <thead><tr><th scope="col" class="sr-only">Income</th>{names.map((y) => <th key={y} scope="col" class="whitespace-nowrap pl-2 text-right font-normal text-paper-muted">{y}</th>)}</tr></thead>
          <tbody>{ta.incomes.map((l, k) => l.kind === 'cash' || incomeRule(l.kind).period === 'value' ? null : <tr key={k}><th scope="row" class="py-0.5 text-left font-normal">{said(l.kind)}</th>{names.map((_, y) => cell(yearFigure(l, y as 0 | 1 | 2)))}</tr>)}
            <tr class="border-t border-on-paper/30 font-semibold"><th scope="row" class="py-0.5 text-left">Total</th>{names.map((_, y) => cell(tot[y]))}</tr>
            {tax.slice(0, n).some((t) => t !== undefined) && <tr><th scope="row" class="py-0.5 text-left font-normal">Income tax</th>{names.map((_, y) => cell(tax[y]))}</tr>}</tbody>
        </table></button></div>);
      continue;
    }
    const entries = railEntries(s, p).filter((x) => !x.head && x.text);
    if (s.kind === 'person') {
      const a = p.input.applicants[s.who! - 1];
      const retire = a && !((a.retireAge ?? 0) > 0) && a.noRetire ? [{ k: `${s.id}|retire`, label: 'Retirement age', text: 'None, so 75' }] : [];
      const all = [...entries.filter((x) => !(x.label === 'Retires at' && !((a?.retireAge ?? 0) > 0))), ...retire];
      if (!all.length && !a?.name) continue;
      blocks.push(<div key={s.id} class="mt-4"><p class="px-1 text-base font-semibold">{a?.name?.trim() || s.title}</p><ul>{all.filter((x) => x.label !== 'Name').map((x) => line(x.k, x.label, x.text, () => onGo(s.id, x.k)))}</ul></div>);
      continue;
    }
    if (!entries.length) continue;
    blocks.push(<ul key={s.id} class={s.id === 'loan' ? '' : 'mt-2'}>{entries.map((x) => line(x.k, x.label || s.title, x.text, () => onGo(s.id, x.k)))}</ul>);
  }
  return <div data-testid="elig-ledger" class="relative font-paper text-base text-on-paper">
    {head}
    {blocks.length ? blocks : <p class="px-1 text-paper-muted">Your answers are written here as you give them. Tap one to change it.</p>}
    {at.kind !== 'answer' && blocks.length > 0 && <p class="mt-4 px-1 text-sm text-paper-muted">To change an answer, tap it on the sheet.</p>}
  </div>;
}

/** The limit the property sets, as the engine works it (`e.cap`). */
function PropertyCap({ p }: { p: SheetProps }) {
  const c = p.e?.cap;
  if (!c) return null;
  return <div data-testid="walk-cap" class="mt-6 max-w-[36rem] rounded-control border border-line px-4 py-3">
    <p class="text-sm text-ink-muted">The most a lender can lend on it</p>
    <p class="mt-1 text-lg font-semibold tabular-nums text-ink">{rs(c.amount)}</p>
    <p class="mt-1 text-sm text-ink-muted text-pretty">{c.sets === 'rbi' && c.rbi ? `RBI’s ${c.rbi.pct}% of ${rs(c.cost)}` : `${100 - c.marginPct}% of ${rs(c.cost)}, after the bank’s margin`}</p>
  </div>;
}

export function Walk({ p, stops, cur, untouched, onGo, back, figure, top, title, above, under, answer, pop, onPop, findings, report }: WizardProps & { report?: WalkReport }) {
  const at = stops.indexOf(cur), next = stops[at + 1], prev = stops[at - 1], n = leftAt(cur);
  const head = useRef<HTMLHeadingElement>(null), was = useRef(cur.id);
  const [warned, setWarned] = useState<string>();
  const [wide, setWide] = useState(false), [openSheet, setOpenSheet] = useState(false);
  useEffect(() => { const m = matchMedia('(min-width: 54rem)'), f = () => setWide(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const open = [...cur.qs, ...(cur.also ?? [])].filter((q) => !q.optional && !q.answered);
  const toBox = (q: Question) => { const el = document.querySelector<HTMLElement>(`[data-cell="${key(q)}"] input, [data-cell="${key(q)}"] select, [data-cell="${key(q)}"] button`); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (was.current === cur.id) return;
    was.current = cur.id;
    setWarned(undefined);
    const host = document.getElementById('walk');
    if (host) { if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' }); }
    else document.getElementById('walk-top')?.scrollIntoView({ block: 'start' });
    head.current?.focus({ preventScroll: true });
  }, [cur.id]);
  const go = (id: string, k?: string, keep = false) => onGo(id, k, keep);
  const seen = (id: string, k?: string) => go(id, k, true);
  const addApplicant = () => { const w = p.input.applicants.length + 1; p.edit((I) => { I.joint = true; while (I.applicants.length < w) I.applicants.push({ incomes: [], noRetire: true }); }); go(`p${w}`); };
  const tiled: SheetProps = { ...p, tiles: true };
  const pile = () => report && <ReportPile doc={report.doc} c={report.c} view={report.view} onView={report.onView}
    glance={findings ? <GlancePage f={findings} /> : null}
    info={<Ledger p={p} stops={stops} at={cur} onGo={seen} />}>{report.downloads}</ReportPile>;
  const railName = (s: Stop) => s.kind === 'grid' ? `${p.input.applicants[s.who! - 1]?.name?.trim() || (p.many > 1 ? `Applicant ${s.who}` : 'Your')}${p.many > 1 || p.input.applicants[s.who! - 1]?.name?.trim() ? '’s' : ''} income` : s.title;
  const stuck = next?.kind === 'answer' && n > 0 && !figure;

  const bodyOf = (s: Stop) => {
    const a = s.who ? p.input.applicants[s.who - 1] : undefined;
    if (s.kind === 'answer') return report ? <>
      {!wide && pile()}
      <details data-testid="elig-tuning" open={findings?.verdict?.tone === 'bad'} class="group mt-6">
        <summary class={`${MAIN} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>Fine tuning: try another loan</summary>
        <div class="mt-6">{answer}</div>
      </details>
      <CoverChoice c={report.c} put={report.put} thumb={report.thumb} />
    </> : answer;
    if (s.kind === 'grid') return <Grid p={p} s={s} onAdd={addApplicant} />;
    if (s.kind === 'person') return <>
      <Boxes p={tiled} qs={s.qs} />
      {p.many > 1 && <p class="mt-4"><button type="button" data-testid="sheet-remove-applicant" class={QUIET_LINK}
        onClick={() => p.edit((I) => { I.applicants.splice(s.who! - 1, 1); if (I.applicants.length < 2) { I.joint = false; if (!I.applicants.length) I.applicants.push({ incomes: [], noRetire: true }); } })}>Remove {a?.name?.trim() || `applicant ${s.who}`}</button></p>}
    </>;
    return <>
      {s.id === 'loan' ? <><Loans p={p} q={s.qs[0]} />{s.qs.length > 1 && <div class="mt-4"><Boxes p={tiled} qs={s.qs.slice(1)} /></div>}</> : <Boxes p={tiled} qs={s.qs} />}
      {s.id === 'property' && <PropertyCap p={p} />}
      {s.id === 'running' && p.input.anyRunning && <button type="button" data-testid="elig-add-loan" class={`mt-4 ${ADD}`} onClick={() => p.edit((I) => { (I.loans ??= []).push({}); })}><span aria-hidden="true">+</span> Add a running loan</button>}
      {s.id === 'ways' && p.input.anyBullets && <button type="button" data-testid="elig-add-bullet" class={`mt-4 ${ADD}`} onClick={() => p.edit((I) => { (I.bullets ??= []).push({}); })}><span aria-hidden="true">+</span> Add a lump sum</button>}
    </>;
  };
  const ps = pop && cur.kind === 'answer' ? stops.find((z) => z.id === pop.id && z.kind !== 'answer') : undefined;
  const popOpen = ps ? [...ps.qs, ...(ps.also ?? [])].filter((q) => !q.optional && !q.answered) : [];
  const atEnd = cur.kind === 'answer', g = groupOf(cur), gi = GROUPS.findIndex(([id]) => id === g);
    const verdict = atEnd ? findings?.verdict : undefined;
  const glance = verdict?.most ? { label: verdict.ask, text: verdict.most.value } : figure ? { label: figure.label, text: figure.text } : undefined;
  const sheetHead = verdict ? <div class="mb-4 border-b border-on-paper/30 px-1 pb-3"><p class="text-paper-muted">{verdict.ask}</p><p class="text-2xl font-semibold tabular-nums">{verdict.most?.value}</p><p class="text-sm">{verdict.word}</p></div>
    : figure ? <div class="mb-4 border-b border-on-paper/30 px-1 pb-3"><p class="text-paper-muted">{figure.label}</p><p class="text-xl font-semibold tabular-nums">{figure.text}</p></div> : undefined;

  return <div data-testid="elig-walk" data-step-now={cur.id} class="mx-auto grid max-w-[82rem] gap-x-10 gap-y-6 px-4 pb-16 sm:px-6 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] min-[54rem]:gap-x-8 min-[70rem]:grid-cols-[8.5rem_minmax(0,1fr)_30rem] min-[70rem]:gap-x-10 lg:px-8">
    {/* The walk's parts on the bending rail (ELIG23 point 1): each screen, the one in hand marked, done ones ticked; a tap opens any. */}
    <div data-slide="left" class="hidden min-[70rem]:block">
      <StepBar label="Steps of the loan eligibility" tid={(id) => `elig-bar-${id}`} at={at} onGo={(i) => seen(stops[i].id)}
        steps={stops.map((s, i) => ({ id: s.id, name: railName(s), done: s.kind !== 'answer' && i < at && leftAt(s) === 0 }))} />
    </div>

    <div id="walk-top" data-slide="below" class="min-w-0 scroll-mt-24">
      {title}
      {top && <div data-mode-row class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-2 sm:flex-nowrap sm:gap-x-3">{top}</div>}
      {above}
      {/* At a glance on a phone (ELIG23 point 13): pinned under the top bar all the way down, the figure so far and the step, one tap to the sheet. */}
      <div data-testid="walk-glance" class="sticky top-[var(--pin,4rem)] z-10 -mx-4 mt-2 flex items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 min-[54rem]:hidden">
        <div class="min-w-0">
          {glance ? <p class="truncate text-base font-semibold tabular-nums text-ink"><span class="sr-only">{glance.label}: </span>{glance.text}</p> : null}
          <p data-testid="walk-where" class="truncate text-sm text-ink-muted">{GROUPS[gi]?.[1]}: step {at + 1} of {stops.length}</p>
        </div>
        <button type="button" data-testid="walk-answers" class="inline-flex min-h-11 shrink-0 items-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/10" onClick={() => setOpenSheet(true)}>Your answers</button></div>
      {openSheet && !wide && <Dialog title="Your answers" testid="walk-answers-sheet" onClose={() => setOpenSheet(false)}><div class="rounded-[6px] bg-paper px-4 py-4"><Ledger p={p} stops={stops} at={cur} onGo={(id, k) => { setOpenSheet(false); seen(id, k); }} head={sheetHead} /></div></Dialog>}
      {ps && onPop && <Dialog title={ps.title} testid="walk-pop" onClose={() => onPop()}>
        <p class="text-pretty text-ink-muted">{ps.ask}</p>
        <div data-stop={ps.id} class="mt-4">{bodyOf(ps)}</div>
        {popOpen.length > 0 && warned === `pop-${ps.id}` && <div data-testid="walk-left" role="alert" class="mt-6 rounded-control border border-warn/40 bg-warn-tint px-4 py-3">
          <p class="text-sm font-semibold text-ink">{popOpen.length === 1 ? 'One box is still empty:' : `${popOpen.length} boxes are still empty:`}</p>
          <ul class="mt-1.5 flex flex-wrap gap-2">{popOpen.map((q) => <li key={key(q)}><button type="button" data-testid="walk-left-box" class="inline-flex min-h-9 items-center rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => toBox(q)}>{p.def(q).short}</button></li>)}</ul>
        </div>}
        <p class="mt-6"><button type="button" data-testid="walk-pop-done" class={MAIN} onClick={() => { if (popOpen.length && warned !== `pop-${ps.id}`) setWarned(`pop-${ps.id}`); else { setWarned(undefined); onPop(); } }}>{popOpen.length && warned === `pop-${ps.id}` ? 'Done anyway' : 'Done'}</button></p>
      </Dialog>}
      <section data-testid="walk-step" data-stop={cur.id} aria-labelledby="walk-h" class={`mt-4 ${atEnd ? '' : 'max-w-[46rem]'}`}>
        <h2 id="walk-h" ref={head} tabIndex={-1} class={atEnd ? 'sr-only' : STEP_HEAD}>{cur.ask}</h2>
        {cur.why && <p class="mt-2 max-w-prose text-pretty text-ink-muted">{cur.why}</p>}
        <div class={atEnd ? 'mt-3' : 'mt-6'}>{bodyOf(cur)}</div>
        {!atEnd && <div class="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          {back && back !== cur ? <button type="button" data-testid="walk-done" class={MAIN} onClick={() => { if (open.length && warned !== cur.id) setWarned(cur.id); else go(back.id); }}>{warned === cur.id && open.length ? 'Done anyway' : 'Done'}</button>
            : next && !stuck && <button type="button" data-testid="walk-next" class={MAIN} onClick={() => { if (open.length && warned !== cur.id && !untouched) setWarned(cur.id); else go(next.id); }}>{warned === cur.id && open.length ? 'Carry on anyway' : next.kind === 'answer' ? 'See the report' : 'Continue'}</button>}
          {back && back !== cur ? <span class="text-sm text-ink-muted">Takes you back to “{back.title}”.</span> : prev && <button type="button" data-testid="walk-back" class={QUIET} onClick={() => go(prev.id)}>Back</button>}
          {n > 0 && !untouched && (warned === cur.id || stuck
            ? <div data-testid="walk-left" role="alert" class="order-first basis-full rounded-control border border-warn/40 bg-warn-tint px-4 py-3">
              <p class="text-sm font-semibold text-ink">{stuck ? 'Fill these to see the report:' : open.length === 1 ? 'One box is still empty:' : `${open.length} boxes are still empty:`}</p>
              <ul class="mt-1.5 flex flex-wrap gap-2">{open.map((q) => <li key={key(q)}><button type="button" data-testid="walk-left-box" class="inline-flex min-h-9 items-center rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => toBox(q)}>{p.def(q).short}</button></li>)}</ul>
              {!stuck && <p class="mt-2 text-sm text-ink-muted text-pretty">You can carry on and come back: until then the report is provisional.</p>}
            </div>
            : <p data-testid="walk-left" class="basis-full text-sm text-ink-muted text-pretty">{n} still to fill here.</p>)}
        </div>}
        {atEnd && prev && <p class="mt-6"><button type="button" data-testid="walk-back" class={QUIET} onClick={() => go(prev.id)}>Back</button></p>}
      </section>
      {under}
    </div>

    {/* The case on paper: beside the screen from 1024 px; on a phone it opens as a sheet from the bar under the title. */}
    <aside data-slide="right" aria-label="Your answers" class="hidden min-w-0 min-[54rem]:block">
      <div class={atEnd && report && wide ? '' : 'sticky top-24'}>
        {atEnd && report && wide ? <div class="mt-2 overflow-x-clip pb-4 pr-4">{pile()}</div>
        : <div class="mt-2 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[6px] bg-paper px-5 py-5 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_8px_24px_-12px_rgb(0_0_0/0.25)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Ledger p={p} stops={stops} at={cur} onGo={seen} head={sheetHead} />
        </div>}
      </div>
    </aside>
  </div>;
}
