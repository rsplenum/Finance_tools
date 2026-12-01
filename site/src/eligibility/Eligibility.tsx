/**
 * The eligibility page (ELIG3, the prototype of EL-7 ported; ELIG1 and ELIG2 before it): one question at a time, as the
 * engine's map asks them (`questions`), each answer folded into one block of answers where a tap on its line changes it in
 * place; beside it (below on a phone) the answer as it grows: the largest loan and what holds it, the room tier by tier,
 * each way to repay, the rate moved, what counts and for how long, what we assumed. Every figure is the engine's
 * (`engine/eligibility.ts`), worked twice (`eligibility-check.ts`); the page words them and adds nothing. It opens empty.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import { lakhCrore, rs } from '../../../engine/util';
import { todayIso } from '../../../engine/review';
import { ELIG_DATA, PENSION_TAX, TIERS, LRD_SHARE, RETIRE_SHARE, OLD_PENSION, LAST_PAY, atRate, fyLabel, questions, waysFor, type CountedLine, type EligInput, type Eligibility, type Question, type Step, type Way, type WayFact, type WayId } from '../../../engine/eligibility';
import { checkAtRate, checkedEligibility } from '../../../engine/eligibility-check';
import { readBack } from '../amount';
import { AnswerBar, AssumedList, BUTTON, LINK_BUTTON, SourceNote, StartLine, afterDraw, useKept, useStart, type AssumedRow } from '../fields';
import { AnswersRail, type AnswerGroup } from '../Fold';
import { Downloads } from '../Downloads';
import { ExampleBand, ExampleLink, ExampleScope, useExample, type ExampleCase } from '../LoadExample';
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import type { Client } from '../clients/client';
import { questionsLeft } from '../verdict';
import { Ask, type AskQuestion, type AskWords } from '../worked/Ask';
import { QUIET } from '../worked/parts';
import { AmountBars } from '../worked/Example';
import { YearChart, type YearRow } from '../worked/YearChart';
import { D, REPAY_COUNT, applicantsOf, boxText, dateWords, flowOf, key, readAnswer, removable, removeLine, removeLoan, shown, stepName, type Def } from './ask';
import { eligibilityDoc } from './document';
import { MISSING, NOTHING_LINE, PER, booksYear, interestWords, commuteNote, itrNote, profitNote, rentNote, W, WAY_HOW, WAY_NAME, lineWhy, loanName, noRoomLine, noTenureLine, pct, span, whose, working, endsLine, tiersHere } from './words';

type In = Omit<EligInput, 'today'> & { today?: string };
interface S { I: In; skipped: string[] }
const blank = (): S => ({ I: { applicants: [] }, skipped: [] });
const BLANK = JSON.stringify(blank());

/** The worked cases (fictional, model-worked; ELIG2's trial cases), on the date they were worked. */
const TODAY = '2026-11-28';
const SAMPLES: Record<string, () => In> = {
  tiers: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: true, applicants: [
    { dob: '1976-11-01', profile: 'business', hasOther: false, incomes: [{ kind: 'business', amount: 1200000, depreciation: 0, all3: true, hasPrior: false }], itr: { tax: 0 } },
    { dob: '1966-11-01', profile: 'professional', hasMore: false, hasOther: false, incomes: [{ kind: 'profession', amount: 900000, depreciation: 0, all3: true, hasPrior: false }], itr: { tax: 0 } }],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000, stepPct: 5 }),
  salaried: () => ({ loan: 'home', purpose: 'resale', today: TODAY, joint: false, applicants: [{ dob: '1991-05-10', profile: 'salaried', retireAge: 60, hasOther: false,
    incomes: [{ kind: 'salary', amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }] }], anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5 }),
  pension: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1970-05-15', profile: 'salaried', retireAge: 60, hasOther: true,
    incomes: [{ kind: 'salary', amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', amount: 100000, commute: true, commutePct: 40 }, { kind: 'future', amount: 20000000 }] }],
  anyRunning: false, home: 'own-live', letting: true, letValue: 20000000, asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5 }),
  books: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1986-06-15', profile: 'business', hasOther: false,
    incomes: [{ kind: 'business', amount: 1200000, depreciation: 0, all3: true, hasPrior: false }], itr: { tax: 0 } }], anyRunning: true,
  loans: [{ emi: 21248, ends: '2029-04', pays: 'all', inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' }], letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 }),
  lease: () => ({ loan: 'lrd', today: TODAY, applicants: [], lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, ratePct: 9.5 }),
  nce: () => ({ loan: 'nce', today: TODAY, applicants: [], noCost: { price: 60000, months: 6, card: true, fee: 199 }, ratePct: 15 }),
};
const CASES: Record<string, ExampleCase & { tap: string }> = {
  tiers: { name: 'two applicants, a home of ₹5 crore', tap: 'Two applicants', line: 'Two applicants of 50 and 60 buying a home of ₹5 crore: the loan in tiers as the elder retires', hints: {} },
  salaried: { name: 'a salaried buyer', tap: 'A salaried buyer', line: '', hints: {} },
  pension: { name: 'a government employee near retirement', tap: 'Retiring on a pension', line: '', hints: {} },
  books: { name: 'a business with a running loan', tap: 'A business with a running loan', line: '', hints: {} },
  lease: { name: 'a lease rental', tap: 'A lease rental', line: '', hints: {} },
  nce: { name: 'a no-cost EMI', tap: 'A no-cost EMI', line: '', hints: {} },
};
/** A case as loaded: each optional question it leaves blank taken as skipped, so the flow ends where the case does. */
function caseOf(id: string): S {
  const I = SAMPLES[id]();
  const skipped = questions(I as EligInput).flatMap((s) => s.questions).filter((q) => q.optional && !q.answered).map(key);
  return { I, skipped };
}

const PENSION_TAX_WHY = PENSION_TAX.why;
const NEED: Record<WayFact, string> = { stepPct: 'Give the rise a year', downPct: 'Give the fall a year', balloonPct: 'Give the share paid at the end', lump: 'Give the sum you will have' };
const OUT: Record<NonNullable<CountedLine['out']>, string> = {
  taxes: 'Give the municipal taxes for it to count', home: 'Say whether you own the home you live in', notHome: 'You do not live in a home you own',
  build: 'Give the month of possession', deductions: 'Give the deductions', itr: 'Give the tax in the last ITR', all3: 'Say whether it came in each of the last three years', not3: 'Not in each of the last three years: it does not count',
  profit: 'The profit it is added back to counts nothing', cash: 'Cash income never counts', retire: 'Give the retirement age', commute: 'Say whether part is commuted',
};
const emiText = (w: Way) => (w.retire ? `${rs(w.first)}, then ${rs(w.tiers[1].first)}` : w.last === w.first || w.id === 'emi' || w.id === 'balloon' || w.id === 'bullet' ? rs(w.first) : `${rs(w.first)} to ${rs(w.last)}`);
const H3 = 'font-display text-lg font-semibold text-ink text-balance';
const sign = (n: number, f: (n: number) => string) => `${n >= 0 ? '+' : '−'}${f(Math.abs(n))}`;

export function EligibilityTool() {
  const [own, setOwn] = useState<S>(blank);
  // Kept as one string: the input's shape grows with each answer, so the kept draft is the whole state written out.
  const kept = useMemo(() => ({ draft: JSON.stringify(own) === BLANK ? '' : JSON.stringify(own) }), [own]);
  useKept('eligibility', kept, (d) => setOwn(d.draft ? (JSON.parse(d.draft) as S) : blank()), { draft: '' });
  const [editing, setEditing] = useState<string>();
  const [take, setTake] = useState(false);
  const [way, setWay] = useState<WayId>();
  const [rate, setRate] = useState<number>();
  const [sid, setSid] = useState('tiers');
  const pick = useRef('tiers');
  const view = () => { setEditing(undefined); setTake(false); setWay(undefined); setRate(undefined); };
  const x = useExample(own, setOwn, { make: () => caseOf(pick.current), snap: () => null, restore: view, enter: view });
  const s = x.s, set = x.set;
  const c = useStart('elig', own, setOwn, blank, view);
  // For a client (SUBS2): a proprietor's latest year from the card as the business income; for a firm's partner or a
  // company's director, their own income from it (SUBS2b), never the firm's or the company's profit.
  const cf = useClientFor<S>('eligibility', own, setOwn,
    () => import('../clients/map-eligibility').then((m) => Object.assign((cl: Client, x: S, who?: string) => ({ ...x, I: m.toEligibility(cl, x.I, who) }),
      { gave: (cl: Client, x: S, who?: string) => m.gaveWay(cl, x.I, who) })), blank);
  const today = useMemo(() => todayIso(), []);

  const input = useMemo(() => ({ ...s.I, today: s.I.today ?? today }) as EligInput, [s.I, today]);
  const steps = useMemo(() => questions(input), [input]);
  const e = useMemo(() => { try { return checkedEligibility(input); } catch { return undefined; } }, [input]);
  // The answers read from a copy: a question's reading may lay out the place its answer goes.
  const look = useMemo(() => structuredClone(input), [input]);
  const def = (q: Question) => D(q, look, input.today!);
  const F = flowOf(steps, s.skipped, editing);
  const many = applicantsOf(input), loan = loanName(input.loan);

  const commit = (q: Question, v: unknown, skip: boolean) => {
    const k = key(q), was = editing;
    set((p) => {
      const I = structuredClone(p.I) as EligInput;
      D(q, I, input.today!).set(skip ? undefined : v);
      return { I, skipped: skip ? [...p.skipped.filter((z) => z !== k), k] : p.skipped.filter((z) => z !== k) };
    });
    setEditing(undefined);
    // A change in place hands the focus back to its line; the flow's answer moves it on to the next card.
    if (was) { setTake(false); afterDraw(() => document.querySelector<HTMLElement>(`[data-testid="elig-row"][data-row="${CSS.escape(k)}"]`)?.focus({ preventScroll: true })); }
    else {
      setTake(true);
      // The last card answered leaves no card to take the focus: it lands on the answer (WCAG 2.4.3, RC1).
      afterDraw(() => {
        if (document.querySelector('[data-testid="elig-flow"] [data-testid="ask"]')) return;
        const head = document.getElementById('elig-answer-head');
        head?.focus({ preventScroll: true });
        head?.closest('section')?.scrollIntoView({ block: 'start' });
      }, 2);
    }
  };
  const openRow = (k: string) => { setEditing(k); setTake(true); };
  /** Back from a card in the flow: the answer before it opens in its place, to change. */
  const before = (q: Question) => { const k = key(q), at = F.all.findIndex((z) => key(z) === k); return F.all.slice(0, Math.max(at, 0)).reverse().find((z) => z.answered || s.skipped.includes(key(z))); };
  const remove = (q: Question) => {
    set((p) => { const I = structuredClone(p.I) as EligInput; return { I, skipped: q.loan !== undefined ? removeLoan(I, p.skipped, q.loan) : removeLine(I, p.skipped, q.who!, q.line!) }; });
    setEditing(undefined); setTake(true);
  };
  const openQ = (id: string) => { const q = F.all.find((z) => z.id === id); if (q) openRow(key(q)); };

  /** One question's card: in the flow, or in its line's place while it is changed. */
  const card = (q: Question, editingIt: boolean) => {
    const d = def(q), k = key(q), prev = editingIt ? undefined : before(q);
    const aq: AskQuestion = {
      id: k.replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, ''), question: d.label, hint: d.hint ?? '', value: boxText(d, d.get()),
      unit: d.type === 'money' ? '₹' : d.unit === '% a year' ? '%' : d.unit, inputMode: d.type === 'money' || d.type === 'num' ? 'decimal' : 'text',
      choices: d.type === 'choice' ? d.options!.map((o) => ({ value: String(o.v), label: o.label, hint: o.hint })) : undefined,
      placeholder: d.type === 'date' ? 'dd-mm-yyyy' : d.type === 'month' ? 'mm-yyyy' : undefined, none: !!d.skip,
      mask: d.type === 'date' || d.type === 'month' ? d.type : undefined, figure: d.type === 'money',
    };
    const words: AskWords = { next: 'Next', done: 'Done', last: 'Next', back: editingIt ? 'Keep it as it was' : 'Back', none: d.skip ? `Skip: ${d.skip}` : 'Skip', step: () => { const st = steps.find((z) => z.questions.some((y) => key(y) === k)); return st ? stepName(st, many) : ''; }, reads: (t) => t };
    const empty = (t: string) => !t.trim() && !!d.skip;
    return <Ask key={k} inline top take={take} q={aq} at={1} of={2} words={words} single={editingIt}
      problem={(t) => (empty(t) ? undefined : readAnswer(d, t, input.today!).problem)}
      reads={(t) => {
        if (d.type === 'money') return readBack(t) || undefined;
        if (d.type === 'date' || d.type === 'month') { const v = readAnswer(d, t, input.today!).v; return typeof v === 'string' ? dateWords(v) : undefined; }
        return undefined;
      }}
      onAnswer={(t) => (empty(t) ? commit(q, undefined, true) : commit(q, readAnswer(d, t, input.today!).v, false))}
      onBack={editingIt ? () => { setEditing(undefined); setTake(false); afterDraw(() => document.querySelector<HTMLElement>(`[data-testid="elig-row"][data-row="${CSS.escape(k)}"]`)?.focus({ preventScroll: true })); }
        : prev ? () => openRow(key(prev)) : undefined}
      extra={(q.loan !== undefined || removable(input, q)) && <button type="button" data-testid="elig-remove" class={QUIET} onClick={() => remove(q)}>{q.loan !== undefined ? 'Remove this loan' : 'Remove this income'}</button>} />;
  };

  // What adds to a step once its answers are in (EL-13 point 4, Rahul 01-12-2026: "There is no way to add another applicant
  // or another income of an applicant after having finished"): an applicant to who repays, an income to an applicant, a
  // loan to the running loans; each opens its first question in the flow, or the card that adds it in place.
  const addApplicant = () => {
    set((p) => { const I = structuredClone(p.I) as EligInput; const k = applicantsOf(I); I.joint = true; while (I.applicants.length < k) I.applicants.push({ incomes: [] }); I.applicants = I.applicants.slice(0, k); I.applicants.push({ incomes: [] }); return { ...p, I }; });
    setEditing(undefined); setTake(true);
  };
  const addLink = (testid: string, label: string, go: () => void) => <button type="button" data-testid={testid} class={`min-h-11 ${LINK_BUTTON}`} onClick={go}>{label}</button>;
  const foot = (st: Step) => {
    if (editing) return undefined;
    if (st.id === 'who' && many < 4 && st.questions.some((q) => q.id === 'joint' && q.answered)) return addLink('elig-add-applicant', 'Add an applicant', addApplicant);
    const other = st.id === 'applicant' ? st.questions.find((q) => q.id === 'hasOther' && (q.answered || s.skipped.includes(key(q)))) : undefined;
    if (other) return addLink('elig-add-income', many > 1 ? `Add another income for applicant ${st.who}` : 'Add another income', () => openRow(key(other)));
    if (st.id === 'running' && input.anyRunning && st.questions.every((q) => q.answered || s.skipped.includes(key(q)))) return addLink('elig-add-loan', 'Add another running loan', () => { set((p) => { const I = structuredClone(p.I) as EligInput; (I.loans ??= []).push({}); return { ...p, I }; }); setTake(true); });
    return undefined;
  };
  // The answers so far, a group a step: a money figure's period said once in the group's head where most share it.
  const groups: AnswerGroup[] = steps.flatMap((st) => {
    const qs = st.questions.filter((q) => q.answered || s.skipped.includes(key(q)));
    if (!qs.length) return [];
    const ds = qs.map((q) => [q, def(q)] as const);
    const pers = ds.filter(([q, d]) => q.answered && d.type === 'money' && d.per).map(([, d]) => d.per!);
    const top = [...new Set(pers)].map((p) => [p, pers.filter((z) => z === p).length] as const).sort((a, b) => b[1] - a[1])[0];
    const once = top && top[1] >= 2 ? top[0] : undefined;
    return [{
      title: stepName(st, many),
      foot: foot(st),
      note: once ? `Amounts ${once}${pers.some((p) => p !== once) ? ', unless said' : ''}` : undefined,
      rows: ds.map(([q, d]): [string, string, string, string] => [d.short,
        !q.answered ? d.skip ?? 'Skipped' : shown(d, d.get(), d.per !== once), key(q), q.optional ? 'optional' : 'asked']),
    }];
  });
  const stepDone = (st: (typeof steps)[number]) => st.questions.every((q) => q.answered || s.skipped.includes(key(q)));
  const left = steps.filter((st) => !stepDone(st));
  const open = F.all.filter((q) => !q.answered && !s.skipped.includes(key(q)));
  const gatePending = open.some((q) => def(q).gate);

  // The answer.
  const main = e?.main ? e.ways[e.main] : undefined;
  const w = (way && e?.ways[way]) || main;
  const r0 = input.ratePct, r = rate !== undefined && r0 !== undefined && Math.abs(rate - r0) <= 3.0001 ? rate : r0;
  const at = e && main && r !== undefined ? atRate(input, e, r) : undefined;
  const atOk = !!(at && e && checkAtRate(input, e, at).ok);
  const bar = !e ? '' : input.loan === 'nce' ? (e.noCost ? `No-cost EMI ${rs(e.noCost.emi)} a month` : '') : main ? `${e.provisional ? 'So far, the' : 'The'} largest ${loan} ${rs(main.largest)}` : '';
  const chips = (e?.missing.length ?? 0) > 0 && <ul data-testid="elig-missing" class="mt-3 flex flex-wrap gap-2">
    {e!.missing.map((m) => <li key={m} class="rounded-full border border-edge bg-field px-3 py-1 text-sm text-ink">{MISSING[m]}</li>)}</ul>;

  const counts = (N: number) => {
    const lines = e!.lines.filter((l) => l.counted > 0 || l.out);
    if (!lines.length) return null;
    return <div data-testid="elig-gantt" class="mt-3">
      <p aria-hidden="true" class="flex justify-between gap-3 border-b border-line pb-1 text-sm text-ink-muted"><span>Income</span><span>Counted a month</span></p>
      <ul>{lines.map((l, k) => {
        const on = l.counted > 0, to = l.to === undefined ? N : Math.min(l.to, N), from = l.from || 1;
        return <li key={k} class="border-b border-line py-2.5">
          <p class="flex items-baseline justify-between gap-3"><span class="min-w-0 text-ink">{l.label}{many > 1 && <span class="text-sm text-ink-muted"> · applicant {l.who}</span>}<span class="sr-only">, counted a month: </span></span>
            <span class={`tabular-nums ${on ? 'font-medium text-ink' : 'text-ink-muted'}`}>{on ? rs(l.counted) : 'Nothing'}</span></p>
          <div aria-hidden="true" class="relative mt-1.5 h-2 rounded-full bg-ink/6">{on && <span class="absolute inset-y-0 rounded-full bg-ink/70" style={{ left: `${((from - 1) / N) * 100}%`, width: `${Math.max(1, ((to - from + 1) / N) * 100)}%` }} />}</div>
          <p class="mt-1 text-sm text-ink-muted text-pretty">{on ? (l.to !== undefined ? `Months ${from} to ${l.to}${l.exitAge ? `, to age ${l.exitAge}` : ''}` : from > 1 ? `From month ${from}` : 'Every month') : OUT[l.out!] ?? l.why}{on && commuteNote(l)}{on && rentNote(l)}{on && itrNote(l)}{on && profitNote(l)}</p>
        </li>;
      })}</ul>
    </div>;
  };

  const answer = (() => {
    if (!input.loan) return <div data-testid="elig-empty"><p class="text-sm text-ink-muted">The answer</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">Pick a loan: the answer draws itself here as you go.</p>
      <p class="mt-2 text-ink-muted text-pretty">The largest loan and what holds it, the room for the EMI tier by tier, and each way to repay.</p></div>;
    if (!e) return <p class="text-ink-muted">Keep going: the answer shows once there is enough.</p>;
    if (!e.check.ok) return <p data-testid="elig-withheld" class="text-bad text-pretty">The figures did not agree when worked out twice, so the loan is not shown.</p>;
    if (e.dscr) return <div data-testid="elig-dscr"><p class="text-sm text-ink-muted">A business’s loan</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">A loan for a business is sized by what the business earns against what it repays: its DSCR.</p>
      <a href="/dscr/" class={`mt-3 ${LINK_BUTTON}`}>Work out the DSCR</a></div>;
    if (input.loan === 'nce') return noCost(e);
    if (!main) return <div data-testid="elig-notyet">
      <p class="text-sm text-ink-muted">The answer</p>
      <p data-testid={e.noRoom ? 'elig-noroom' : e.noTenure ? 'elig-notenure' : e.nothingCounts ? 'elig-nothing' : undefined} class="mt-2 text-ink text-pretty">
        {e.noRoom ? noRoomLine(e) : e.noTenure ? noTenureLine(e) : e.nothingCounts ? NOTHING_LINE : 'It shows once an income, its facts and the rate are in. Still to give:'}</p>
      {chips}
      {e.lines.length > 0 && <><h3 class={`mt-7 ${H3}`}>What counts so far</h3>{counts(e.horizon?.months ?? 360)}</>}
    </div>;
    const cap = e.cap, N = Math.max(e.horizon?.months ?? 0, w!.months, 1);
    const repayQ = F.all.find((z) => z.id === 'repay'), w0 = e.ways.tiered;
    const opts = [
      ...(e.counts ?? []).map((c) => ({ key: String(c.count), v: c.count as number | 'ends', id: (c.count === 1 ? 'emi' : 'tiered') as WayId, count: c.count, label: REPAY_COUNT[c.count], largest: c.largest, interest: c.interest, more: c.more !== undefined ? `${rs(c.more)} more than one EMI` : c.count === 1 ? 'The same EMI each month' : '' })),
      ...(e.ways.ends && e.ends ? [{ key: 'ends', v: 'ends' as const, id: 'ends' as WayId, count: e.ways.ends.tiers.length, label: `Tiers that also step up as a running loan ends${e.ends.recommended ? ', recommended' : ''}`, largest: e.ways.ends.largest, interest: e.ways.ends.interest, more: `${rs(e.ends.more)} more than ${e.ends.against === 'tiered' ? `${e.ways.tiered!.tiers.length} tiers` : 'one EMI'}` }] : []),
    ];
    const top = Math.max(1, ...opts.map((o) => o.largest));
    const limits = [
      { key: 'income', label: 'What your income carries', n: e.limit === 'property' ? e.carries ?? main.largest : main.largest, main: e.limit !== 'property', testid: 'elig-limit-income' },
      ...(cap ? [{ key: 'cap', label: `What the property allows: ${cap.sets === 'rbi' ? `RBI’s ${cap.rbi!.pct}% of ${rs(cap.cost)}` : `${100 - cap.marginPct}% of ${rs(cap.cost)}`}`, n: cap.amount, main: e.limit === 'property', testid: 'elig-limit-cap' }] : []),
      ...(e.wanted ? [{ key: 'wanted', label: 'What you want', n: e.wanted.amount, testid: 'elig-limit-wanted' }] : []),
    ].map((b) => ({ ...b, text: rs(b.n) }));
    const tierRows: YearRow[] = w!.tiers.map((t, k) => ({
      key: String(k + 1), label: `Months ${t.from} to ${t.to}`, note: `${span(t.months)} · ${whose(t.who, many)}`, cash: t.room, due: t.first,
      cashText: rs(t.room), dueText: t.last === t.first ? rs(t.first) : `${rs(t.first)} to ${rs(t.last)}`,
      spoken: `Months ${t.from} to ${t.to}, ${span(t.months)}, from ${whose(t.who, many)}: room ${rs(t.room)} a month, the EMI ${t.last === t.first ? rs(t.first) : `${rs(t.first)} falling to ${rs(t.last)}`}`,
    }));
    const ways = waysFor(input.loan).filter((id) => e.ways[id] || e.needs[id]);
    const asks = (id: string) => F.all.some((q) => q.id === id);
    const other = e.wanted && !e.wanted.fits ? ways.find((id) => id !== main.id && (e.ways[id]?.largest ?? 0) >= e.wanted!.amount) : undefined;
    const gap = !e.wanted || e.wanted.fits ? [] : [
      ...(other ? [{ id: 'way', label: `${WAY_NAME[other]}: ${rs(e.ways[other]!.largest)}`, go: () => { setWay(other); afterDraw(() => document.getElementById('elig-room-h')?.scrollIntoView({ block: 'start' })); } }] : []),
      ...(e.horizon?.sets === 'asked' && asks('years') ? [{ id: 'years', label: 'A longer tenure', go: () => openQ('years') }] : []),
      ...(many < 4 && asks('joint') ? [{ id: 'joint', label: 'Another applicant’s income', go: () => openQ('joint') }] : []),
      ...(input.anyRunning && asks('anyRunning') ? [{ id: 'running', label: 'A running loan closed first', go: () => openQ('anyRunning') }] : []),
      ...(asks('wanted') ? [{ id: 'wanted', label: 'A smaller loan in mind', go: () => openQ('wanted') }] : []),
    ];
    const assumed: AssumedRow[] = e.assumed.map((id) => id === 'retireShare'
      ? { id, what: 'Repaid at retirement', value: `${e.ways.retire?.retire?.sharePct ?? RETIRE_SHARE.value}% of the balance`, reason: 'The share a lender asks from the retirement benefits; the EMI is then reset on the rest.', own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('retirePct'); } }
      : id === 'lastPay'
      ? { id, what: 'The pension', value: `${OLD_PENSION.sharePct}% of today’s basic + DA`, reason: 'No pay or DA rise to retirement, so it errs low.', why: LAST_PAY.why, own: 'Our rule: what is known today.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'amount' && z.kind === 'oldPension'); if (q) openRow(key(q)); } }
      : id === 'pensionTax'
      ? { id, what: 'The tax on the pension', value: 'taxed alone, new regime', reason: 'As salary, less the standard deduction, at an individual’s slabs, as the only income taxed: future rent counts at 60%, which allows for its own tax.', why: PENSION_TAX_WHY, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'commute'); if (q) openRow(key(q)); } }
      : id === 'lrdShare'
      ? { id, what: 'The EMI’s share of the rent', value: `${e.lease!.sharePct}% of the net rent`, reason: 'The usual share when the lender has not said its own.', why: LRD_SHARE.why, own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('leaseShare'); } }
      : { id, what: 'The year of the profit', value: fyLabel(e.profitYear!), reason: 'A running loan’s interest is added back for the last financial year ended.', own: 'Our reading, until you say another year.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('profitYear'); } });
    return <>
      <p class="text-sm text-ink-muted">{e.provisional && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 font-medium text-warn">Provisional</span>}The largest {loan}</p>
      <p data-testid="elig-largest" class="mt-1 text-hero leading-none text-ink tabular-nums">{rs(main.largest)}</p>
      <p data-testid="elig-largest-line" class="mt-3 text-ink-muted text-pretty">{lakhCrore(main.largest)} · {WAY_NAME[main.id]}, EMI {emiText(main)} · {span(main.instalments)} at {input.ratePct}%{e.hold ? `, after ${span(e.hold)} to possession` : ''}</p>
      {e.provisional && <><p class="mt-3 text-sm text-ink-muted">It leaves out:</p>{chips}</>}

      <div class="mt-7"><AmountBars unit="Each limit on one scale; the lowest holds the loan." rows={limits} /></div>
      <p data-testid="elig-say" class="mt-4 text-ink text-pretty">
        {e.limit === 'property' ? 'The property’s limit holds the loan; your income alone would carry more.' : cap ? 'Your income holds the loan; the property would allow more.' : 'Your income holds the loan.'}
        {e.wanted && (e.wanted.fits ? ` The ${rs(e.wanted.amount)} you want fits, at an EMI of ${rs(e.wanted.emi)}.`
          : ` The ${rs(e.wanted.amount)} you want needs an EMI of ${rs(e.wanted.emi)}: ${rs(e.wanted.incomeNeeded)} a month of income counted, ${rs(e.wanted.more)} more than now.${e.wanted.overCap ? ' It is over the property’s limit too.' : ''}`)}
        {e.more && e.ways.emi && e.main !== 'retire' && !repayQ ? ` Tiers by exit age carry ${rs(e.more)} more than one EMI’s ${rs(e.ways.emi.largest)}, ${pct(e.morePct!)}, for ${interestWords(e.moreInterest!)} over the loan.` : ''}</p>
      {/* One EMI or tiers, and how many (EL-13, Rahul 01-12-2026: "Calculate and present options with loan amount in all
          three tiers and interest cost"): each option's loan on one scale, what it adds and its interest; a tap picks it,
          and the paper follows the pick. */}
      {repayQ && opts.length > 1 && <section data-testid="elig-repay" class="mt-7" aria-labelledby="elig-repay-h">
        <h3 id="elig-repay-h" class={H3}>One EMI or tiers</h3>
        <p class="mt-1 text-sm text-ink-muted text-pretty">Each tier starts as an applicant’s income stops. Tap one for the answer and the paper{input.repay === undefined ? `; till then, tiers when they add ${TIERS.mainFromPct}% or more` : ''}.</p>
        <ul class="mt-3 grid gap-2">{opts.map((o) => {
          const on = o.id === e.main && (o.id !== 'tiered' || o.count === w0?.tiers.length);
          return <li key={o.key}><button type="button" data-testid="elig-repay-opt" data-count={o.v} aria-pressed={on} onClick={() => commit(repayQ, o.v, false)}
            class={`w-full rounded-card border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-focus ${on ? 'border-ink bg-surface ring-1 ring-ink' : 'border-edge bg-field hover:bg-ink/6'}`}>
            <span class="flex items-baseline justify-between gap-3"><span class="font-medium text-ink">{o.label}{on && <span class="ml-1.5 text-sm font-normal text-ink-muted">· the answer</span>}</span>
              <span class="font-semibold tabular-nums text-ink"><span class="sr-only">, largest loan </span>{rs(o.largest)}</span></span>
            <span aria-hidden="true" class="mt-1.5 block h-2 rounded-full bg-ink/6"><span class={`block h-full rounded-full ${on ? 'bg-ink' : 'bg-ink/30'}`} style={{ width: `${Math.max(2, (o.largest / top) * 100).toFixed(1)}%` }} /></span>
            <span class="mt-1 flex justify-between gap-3 text-sm tabular-nums text-ink-muted"><span>{o.more}</span><span class="shrink-0 text-right"><span class="sr-only">, </span>interest <span class="whitespace-nowrap">{lakhCrore(o.interest)}</span></span></span>
          </button></li>;
        })}</ul>
      </section>}
      {e.ends && e.ways.ends && <p data-testid="elig-ends-line" class="mt-2 text-sm text-ink text-pretty">{endsLine(e)}{w!.id !== 'ends' && <> <button type="button" data-testid="elig-ends-see" class={LINK_BUTTON} onClick={() => { setWay('ends'); afterDraw(() => document.getElementById('elig-room-h')?.scrollIntoView({ block: 'start' })); }}>See its tiers</button></>}</p>}
      {/* Short of the loan wanted, the ways forward beside it (RC-2): another way that carries it, then the questions
          whose answers can close the gap, each opening its card. */}
      {gap.length > 0 && <div data-testid="elig-gap" class="mt-3">
        <p class="text-sm font-medium text-ink">What could carry the {rs(e.wanted!.amount)}</p>
        <ul class="mt-2 flex flex-wrap gap-2">{gap.map((g) => <li key={g.id}><button type="button" data-testid={`elig-gap-${g.id}`} class={BUTTON} onClick={g.go}>{g.label}</button></li>)}</ul>
      </div>}

      <section class="mt-9" aria-labelledby="elig-room-h">
        <h3 id="elig-room-h" class={H3}>The room for the EMI, {w!.tiers.length > 1 ? 'tier by tier' : 'month by month'}<span class="font-sans text-base font-normal text-ink-muted"> · {WAY_NAME[w!.id]}</span></h3>
        {w!.retire && <p data-testid="elig-retire-line" class="mt-1 text-sm text-ink text-pretty">At retirement, month {w!.retire.month}: {rs(w!.retire.prepaid)} of the {rs(w!.retire.balance)} left is repaid{w!.retire.lump > 0 ? `: ${rs(w!.retire.fromBenefits)} from the retirement benefits and ${rs(w!.retire.lump)}, the commuted pension’s lump sum` : ' from the retirement benefits'}{input.benefits ? (w!.retire.byBenefits ? ', all they allow' : '') : ', so check they cover it'}; then {rs(w!.tiers[1].first)} a month from the pension.</p>}
        {(w!.id === 'tiered' || w!.id === 'ends') && <p data-testid="elig-tiers-line" class="mt-1 text-sm text-ink-muted">{tiersHere(w!)}</p>}
        <div class="mt-4"><YearChart noRatio testid="elig-tiers" rows={tierRows} names={{ cash: 'Room for the EMI', due: 'The EMI', mark: () => '', unit: 'Rupees a month' }} /></div>
        {e.hold > 0 && <p class="mt-2 text-sm text-ink-muted">Months 1 to {e.hold}, to possession: no instalment, the interest {w!.schedule.added > 0 ? 'added to the loan' : 'paid each month'}.</p>}
      </section>

      {ways.length > 1 && <section class="mt-9" aria-labelledby="elig-ways-h">
        <h3 id="elig-ways-h" class={H3}>Each way to repay</h3>
        <p class="mt-1 text-sm text-ink-muted">Tap a way to see its room above.</p>
        <div aria-hidden="true" class="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line px-3 pb-1 text-sm text-ink-muted">
          <span>Way</span><span class="text-right">Largest loan</span><span>EMI, first to last</span><span class="text-right">Interest in all</span></div>
        <ul data-testid="elig-ways" class="mt-2 grid gap-2">
          {ways.map((id) => {
            const v = e.ways[id], need = e.needs[id];
            if (!v) return <li key={id} data-way={id}><button type="button" data-testid="elig-way-need" onClick={() => need && openQ(need)}
              class="h-full w-full rounded-card border border-dashed border-edge bg-field px-3 py-2.5 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
              <span class="block font-medium text-ink">{WAY_NAME[id]}</span>
              <span class="mt-1 block text-sm text-ink-muted text-pretty">{WAY_HOW[id]}.</span>
              <span class="mt-1 block text-sm font-medium text-link underline underline-offset-4">{need ? NEED[need] : ''}</span></button></li>;
            const on = id === w!.id;
            return <li key={id} data-way={id} data-main={id === e.main || undefined}><button type="button" aria-pressed={on} onClick={() => setWay(id)}
              class={`grid h-full w-full grid-cols-[minmax(0,1fr)_auto] content-start gap-x-4 rounded-card border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-focus ${on ? 'border-ink bg-surface ring-1 ring-ink' : 'border-edge bg-field hover:bg-ink/6'}`}>
              <span class="font-medium text-ink">{WAY_NAME[id]}{id === e.main && <span class="ml-1.5 text-sm font-normal text-ink-muted">· the answer</span>}</span>
              <span class="text-right font-semibold tabular-nums text-ink"><span class="sr-only">, largest loan </span>{rs(v.largest)}</span>
              <span class="text-sm tabular-nums text-ink-muted"><span class="sr-only">, EMI </span>{emiText(v)}, {span(v.instalments)}</span>
              <span class="text-right text-sm tabular-nums text-ink-muted"><span class="sr-only">, interest in all </span>{lakhCrore(v.interest)}</span>
              {(v.balloon || v.lump) && <span class="col-span-2 text-sm text-ink">{v.balloon ? `${rs(v.balloon)} with the last EMI` : `${rs(v.lump)} repaid at the end`}</span>}
              {v.retire && <span class="col-span-2 text-sm text-ink">{rs(v.retire.prepaid)} repaid at retirement from the benefits</span>}
              <span class="col-span-2 mt-1 text-sm text-ink-muted text-pretty">{WAY_HOW[id]}.</span>
            </button></li>;
          })}
        </ul>
      </section>}

      {r0 !== undefined && r !== undefined && <section data-testid="elig-rate-card" class="mt-9 rounded-card border border-edge bg-field p-4 sm:p-5" aria-labelledby="elig-rate-h">
        <h3 id="elig-rate-h" class={H3}>The largest {loan} if the rate moves</h3>
        <div class="mt-3 flex items-baseline justify-between gap-3">
          <label for="elig-rate" class="text-ink">Rate of interest</label>
          <output for="elig-rate" data-testid="elig-rate-value" class="text-lg font-semibold tabular-nums text-ink">{r.toFixed(2)}%</output>
        </div>
        <input id="elig-rate" data-testid="elig-rate" type="range" min={Math.max(0, r0 - 3)} max={r0 + 3} step="0.05" value={r}
          aria-valuetext={`${r.toFixed(2)}% a year${r === r0 ? ', the rate given' : ''}`} onInput={(ev) => setRate(Math.round(Number(ev.currentTarget.value) * 100) / 100)}
          class="mt-2 h-11 w-full cursor-pointer accent-[var(--ink)]" />
        <p aria-hidden="true" class="flex justify-between text-sm text-ink-muted tabular-nums"><span>{Math.max(0, r0 - 3).toFixed(2)}%</span><span>{r0.toFixed(2)}% given</span><span>{(r0 + 3).toFixed(2)}%</span></p>
        <div data-testid="elig-rate-out" aria-live="polite" class="mt-4">
          {!at ? <p class="text-ink-muted">No loan at this rate.</p>
            : !atOk ? <p data-testid="elig-rate-withheld" class="text-bad">Withheld: the two computations disagree at this rate.</p>
            : <>
              <p class="text-sm text-ink-muted">The largest {loan} at {r.toFixed(2)}%</p>
              <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><span data-testid="elig-rate-largest" class="text-[2rem] leading-none font-semibold tabular-nums text-ink">{rs(at.largest)}</span>
                <span data-testid="elig-rate-change" class="font-medium tabular-nums text-ink-muted">{r === r0 ? 'at the rate given' : sign(at.change, rs)}</span></p>
              {at.limit === 'property' && <p class="mt-1 text-sm text-ink-muted">The property’s limit holds it.</p>}
              <dl class="mt-4 grid grid-cols-2 gap-x-4 text-sm">
                <div><dt class="text-ink-muted">EMI</dt><dd data-testid="elig-rate-emi" class="font-medium tabular-nums text-ink">{at.at.ways[at.way] ? emiText(at.at.ways[at.way]!) : rs(at.first)}</dd></div>
                <div><dt class="text-ink-muted">Interest in all</dt><dd data-testid="elig-rate-interest" class="font-medium tabular-nums text-ink">{lakhCrore(at.interest)}{r !== r0 && <span class="block font-normal text-ink-muted">{sign(at.interestChange, (n) => lakhCrore(n, { about: false }))}</span>}</dd></div>
              </dl>
            </>}
        </div>
      </section>}

      <section class="mt-9" aria-labelledby="elig-counts-h">
        <h3 id="elig-counts-h" class={H3}>What counts, and for how long</h3>
        {counts(N)}
        {e.loans?.some((l) => l.interest) && <p data-testid="elig-loans-note" class="mt-3 text-sm text-ink-muted text-pretty">
          {e.loans.filter((l) => l.interest).map((l) => `Running loan ${l.k + 1}: ${rs(Math.round(l.interest!.added))} of interest in ${fyLabel(l.interest!.fyEnd)} added back to the profit; its EMI of ${rs(l.counted)} comes off the room for ${l.monthsLeft} more months.`).join(' ')}</p>}
      </section>

      {assumed.length > 0 && <section class="mt-9" aria-labelledby="elig-assumed-h">
        <h3 id="elig-assumed-h" class={H3}>What we assumed</h3>
        <AssumedList class="mt-2" rows={assumed} row="elig-assumed-" tapValue />
      </section>}
    </>;
  })();

  function noCost(e: Eligibility) {
    const n = e.noCost;
    if (!n || n.cost === undefined) return <div data-testid="elig-nce"><p class="text-sm text-ink-muted">No-cost EMI</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">{n ? `${rs(n.emi)} a month for ${n.months} months. Its real cost shows once the rest is in.` : 'It shows once the price and the months are in.'}</p>{chips}</div>;
    const tot = n.price + n.cost;
    return <div data-testid="elig-nce">
      <p class="text-sm text-ink-muted">No-cost EMI</p>
      <p data-testid="elig-nce-emi" class="mt-1 text-hero leading-none text-ink tabular-nums">{rs(n.emi)}<span class="text-base text-ink-muted"> a month</span></p>
      <p class="mt-3 text-ink-muted">For {n.months} months · it costs you <b class="font-medium text-ink">{rs(n.cost)}</b> more than the price</p>
      <div aria-hidden="true" class="mt-5 flex h-4 overflow-hidden rounded-full bg-ink/6">
        <span class="bg-ink/30" style={{ width: `${(n.price / tot) * 100}%` }} /><span class="bg-warn" style={{ width: `${((n.gst ?? 0) / tot) * 100}%` }} /><span class="bg-ink" style={{ width: `${((n.fee ?? 0) / tot) * 100}%` }} /></div>
      <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
        <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-ink/30" />Price {rs(n.price)}</span>
        {n.card && <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-warn" />GST on the interest {rs(n.gst)}</span>}
        <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-ink" />Fee {rs(n.fee)}</span></p>
      <p class="mt-4 text-ink text-pretty">The seller takes {rs(n.discount)} off the price to pay the lender’s interest, so the loan is {rs(n.loan)}. {n.card ? `On a credit card, GST of ${n.gstPct}% falls on each month’s interest.` : 'Not on a card: no GST on the interest.'} With the fee, it costs {pct(n.ratePct!, 2)} a year.</p>
      {n.rows && <><h3 class={`mt-7 ${H3}`}>Each month</h3>
        <table data-testid="elig-nce-rows" class="mt-2 w-full text-sm"><thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Month</th><th class="py-1 text-right font-normal">Interest</th><th class="py-1 text-right font-normal">GST</th><th class="py-1 text-right font-normal">Paid</th></tr></thead>
          <tbody>{n.rows.map((x) => <tr key={x.k} class="border-t border-line"><td class="py-1.5">{x.k}</td><td class="py-1.5 text-right tabular-nums">{rs(x.interest, 2)}</td><td class="py-1.5 text-right tabular-nums">{rs(x.gst, 2)}</td><td class="py-1.5 text-right tabular-nums">{rs(x.paid, 2)}</td></tr>)}</tbody></table></>}
    </div>;
  }

  const untouched = JSON.stringify(own) === BLANK;
  const ready = !!(e?.check.ok && (main || (input.loan === 'nce' && e.noCost?.cost !== undefined)));
  return <ExampleScope c={CASES[sid]} on={x.on}>
    {x.on ? <ExampleBand onClear={x.clear} /> : <ClientBand f={cf} />}
    <div class="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-14">
      <header class="lg:col-span-2 lg:max-w-3xl">
        <p data-testid="tool-kind" class="caps text-ink-muted">{W.kind}</p>
        <h1 class="mt-3 text-balance text-hero text-ink">{W.title}</h1>
        <p class="mt-4 max-w-prose text-pretty text-ink-muted">{W.lead}</p>
        {!x.on && <StartLine c={c}><ClientLink f={cf} /></StartLine>}
        {!x.on && untouched && <>
          <ExampleLink c={CASES.tiers} class="mt-6" onLoad={() => { pick.current = 'tiers'; setSid('tiers'); x.load(); }} />
          {/* The four other cases fold into one closed line (RC-6): open, they put the first question below a 360 px screen. */}
          <details data-testid="elig-cases" class="mt-1 text-sm text-ink-muted"><summary class="inline-flex min-h-11 cursor-pointer items-center text-link underline-offset-4 hover:underline">Or another case</summary>
          <p class="flex flex-wrap items-center gap-x-4">
            {(['salaried', 'pension', 'books', 'lease', 'nce'] as const).map((id) => <button key={id} type="button" data-testid={`elig-case-${id}`} class={LINK_BUTTON}
              onClick={() => { pick.current = id; setSid(id); x.load(); }}>{CASES[id].tap}</button>)}</p></details>
        </>}
      </header>

      <div id="elig-flow" data-testid="elig-flow" class="min-w-0 scroll-mt-24">
        {groups.length > 0 && <AnswersRail pre="elig" class="text-base" groups={groups} onRow={openRow} open={editing} cue="Tap an answer to change it."
          openNode={F.editing && card(F.editing, true)} />}
        {!editing && F.cur && <>
          <div data-testid="elig-left" class={`${groups.length ? 'mt-6' : ''} flex flex-wrap items-center gap-2 text-sm`}>
            <span class="font-medium text-ink">{gatePending ? 'Steps left' : questionsLeft(open.length)}</span>
            {left.map((st) => <span key={st.id + (st.who ?? '')} data-testid="elig-left-step" class="rounded-full border border-edge px-2.5 py-0.5 text-ink-muted">{stepName(st, many)}</span>)}
          </div>
          <div class="mt-3">{card(F.cur, false)}</div>
        </>}
        {bar && <AnswerBar to="elig-answer" testid="elig-bar" text={bar} />}
      </div>

      <div class="min-w-0">
        <section id="elig-answer" data-testid="elig-answer" class="scroll-mt-24 rounded-panel bg-surface p-5 sm:p-7">
          <h2 id="elig-answer-head" tabIndex={-1} class="sr-only">The answer</h2>
          {/* RC-6: only the answer's one line is spoken as it changes, never the whole section on each keystroke. */}
          <p data-testid="elig-spoken" aria-live="polite" class="sr-only">{bar}</p>
          {answer}
        </section>
        {ready && main && e && <details id="how" class="mt-6">
          <summary class="flex min-h-11 cursor-pointer items-center font-medium text-ink">How this is worked out</summary>
          <h3 class="mt-3 text-sm font-medium text-ink">Each income, and what a lender counts</h3>
          <table data-testid="elig-lines" class="mt-2 w-full text-sm">
            <thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Income</th><th class="py-1 text-right font-normal">Counted a month</th></tr></thead>
            <tbody>{e.lines.map((l, k) => <tr key={k} class="border-t border-line align-top"><td class="py-1.5 pr-3">
              {many > 1 && <span class="text-ink-muted">Applicant {l.who}: </span>}{l.label}, {rs(l.amount)} {PER[l.period]}
              <span class="block text-ink-muted text-pretty">{lineWhy(l, booksYear(input))}</span></td><td class="py-1.5 text-right tabular-nums">{rs(l.counted)}</td></tr>)}</tbody>
          </table>
          <ol data-testid="elig-working" class="mt-5 list-decimal space-y-2 pl-5 text-sm text-pretty">{working(input, e, loan).map((t, k) => <li key={k}>{t}</li>)}</ol>
          <SourceNote what="Where these norms come from" reviewBy={ELIG_DATA.reviewBy}>{ELIG_DATA.status} Source: {ELIG_DATA.source}, as of {ELIG_DATA.date.split('-').reverse().join('-')}.</SourceNote>
        </details>}
        {ready && main && e && <section class="mt-6" data-testid="elig-downloads">
          <h2 class="font-medium text-ink">Take it to the lender</h2>
          <Downloads pre="elig" cards doc={(t) => eligibilityDoc(input, e, t)} name={(k) => `${loan.replace(/\s+/g, '-')}-eligibility.${k}`} />
        </section>}
      </div>
    </div>
  </ExampleScope>;
}
