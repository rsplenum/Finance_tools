/**
 * The eligibility page (ELIG3, the prototype of EL-7 ported; ELIG1 and ELIG2 before it): one question at a time, as the
 * engine's map asks them (`questions`), each answer folded into one block of answers where a tap on its line changes it in
 * place; beside it (below on a phone) the answer as it grows: the largest loan and what holds it, the room tier by tier,
 * each way to repay, the rate moved, what counts and for how long, what we assumed. Every figure is the engine's
 * (`engine/eligibility.ts`), worked twice (`eligibility-check.ts`); the page words them and adds nothing. It opens empty.
 */
import { useMemo, useState } from 'preact/hooks';
import { rs } from '../../../engine/util';
import { inScale, scaleOf } from '../money';
import { castWithTotal } from '../../../engine/cast';
import { IN_RUPEES, whole } from '../money';
import { todayIso } from '../../../engine/review';
import { ELIG_DATA, PENSION_KEEP, PENSION_LOAN, PENSION_TAX, RUNNING_END, TIERS, LRD_SHARE, RETIRE_SHARE, OLD_PENSION, LAST_PAY, atRate, fyLabel, questions, waysFor, wayRows, type CountedLine, type EligInput, type Eligibility, type Question, type Step, type Way, type WayFact, type WayId } from '../../../engine/eligibility';
import { checkAtRate, checkedEligibility } from '../../../engine/eligibility-check';
import { readBack } from '../amount';
import { Resume } from '../worked/Resume';
import { AnswerBar, AssumedList, BUTTON, LINK_BUTTON, SourceNote, StartLine, afterDraw, useFitsScreen, useHeld, useKept, useStart, yearsIn, type AssumedRow } from '../fields';
import { AnswersSheet, useWide, type AnswerGroup } from '../Fold';
import { MEASURE } from '../worked/Desk';
import { Downloads } from '../Downloads';
import { ExampleBand, ExampleLink, ExampleScope, caseIn, useExample, type ExampleLibrary } from '../LoadExample';
import { ClientBand, ClientLink, useClientFor } from '../clients/ForClient';
import type { Client } from '../clients/client';
import { questionsLeft } from '../verdict';
import { Ask, type AskQuestion, type AskWords } from '../worked/Ask';
import { StepsLeft, nowLine } from '../worked/Still';
import { QUIET } from '../worked/parts';
import { Headline, chars } from '../worked/answer/Headline';
import { Outline } from '../worked/Outline';
import { AmountBars } from '../worked/Example';
import { D, applicantsOf, boxText, dateWords, flowOf, key, readAnswer, pctWords, removable, removeBullet, removeLine, removeLoan, shown, stepName, type Def } from './ask';
import { eligibilityDoc } from './document';
import { Streams, type StreamsValue } from './Streams';
import { WantedTiersCards, WayList, WayPicture, emiWords, mapLine, rowName } from './Ways';
import { MISSING, NO_INCOME_LINE, NOTHING_LINE, PER, booksYear, commuteNote, itrNote, profitNote, rentNote, W, WAY_HOW, WAY_NAME, lineWhy, loanName, noRoomLine, noTenureLine, pct, span, whose, working, endsLine, bulletNotes, repayPlan } from './words';

type In = Omit<EligInput, 'today'> & { today?: string };
interface S { I: In; skipped: string[] }
const blank = (): S => ({ I: { applicants: [] }, skipped: [] });
const BLANK = JSON.stringify(blank());

/** The worked cases (fictional, model-worked; ELIG2's trial cases), on the date they were worked. */
const TODAY = '2026-11-28';
const SAMPLES: Record<string, () => In> = {
  tiers: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: true, applicants: [
    { dob: '1976-11-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } },
    { dob: '1966-11-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } }],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000, stepPct: 5 }),
  salaried: () => ({ loan: 'home', purpose: 'resale', today: TODAY, joint: false, applicants: [{ dob: '1991-05-10', retireAge: 60,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }] }], anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5 }),
  pension: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1970-05-15', retireAge: 60,
    incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 150000, deductions: 30000, hasVariable: false, hasBonus: false }, { kind: 'oldPension', verifiable: true, continuous: true, pensionBy: 'pay', amount: 100000, commute: true, commutePct: 40 }, { kind: 'future', amount: 20000000 }] }],
  anyRunning: false, home: 'own-live', letting: true, letValue: 20000000, asset: { value: 20000000, marginPct: 20 }, ratePct: 8.5 }),
  books: () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: false, applicants: [{ dob: '1986-06-15',
    incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } }], anyRunning: true,
  loans: [{ emi: 21248, ends: '2029-04', pays: 'all', inBooks: true, amount: 1000000, balance: 545324, opened: '2024-04' }], letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5 }),
  lease: () => ({ loan: 'lrd', today: TODAY, applicants: [], lease: { rent: 500000, taxes: 600000, monthsLeft: 120 }, asset: { value: 600000000, marginPct: 40 }, ratePct: 9.5 }),
  nce: () => ({ loan: 'nce', today: TODAY, applicants: [], noCost: { price: 60000, months: 6, card: true, fee: 199 }, ratePct: 15 }),
};
/** The cases to pick from (UX-8.5): home loans first, by who borrows; then the other loans. Figures as SAMPLES types them. */
const CASES: ExampleLibrary = [
  { id: 'tiers', group: 'Home loans', name: 'two applicants, a home of ₹5 crore', line: 'Two applicants of 50 and 60 buying a home of ₹5 crore: the loan in tiers as the elder retires', hints: {} },
  { id: 'salaried', group: 'Home loans', name: 'a salaried buyer', line: 'A salaried buyer of a resale flat of ₹80 lakh', hints: {} },
  { id: 'pension', group: 'Home loans', name: 'a government employee near retirement', line: 'A government employee near retirement, with a pension to come, buying a home of ₹2 crore', hints: {} },
  { id: 'books', group: 'Home loans', name: 'a business with a running loan', line: 'A business owner with a loan running, buying a home of ₹5 crore', hints: {} },
  { id: 'lease', group: 'Other loans', name: 'a lease rental', line: 'A loan against the rent of a let property of ₹60 crore', hints: {} },
  { id: 'nce', group: 'Other loans', name: 'a no-cost EMI', line: 'A no-cost EMI on a ₹60,000 purchase over 6 months: what it really costs', hints: {} },
];
/** A case as loaded: each optional question it leaves blank taken as skipped, so the flow ends where the case does. */
function caseOf(id: string): S {
  const I = SAMPLES[id]();
  const skipped = questions(I as EligInput).flatMap((s) => s.questions).filter((q) => q.optional && !q.answered).map(key);
  return { I, skipped };
}

const PENSION_TAX_WHY = PENSION_TAX.why;
/** The pension's tax rate assumed (Rahul, 03-12-2026: "say right then and there that we are assuming x rate"): the engine's rate on the first pension whose rate is not typed. */
const taxWords = (e: Eligibility) => { const p = e.lines.find((l) => l.pension && l.pension.taxPct === undefined)?.pension; return p ? `${pctWords(p.ratePct)}%, the slabs` : undefined; };
const NEED: Record<WayFact, string> = { stepPct: 'Give the rise a year', downPct: 'Give the fall a year', balloonPct: 'Give the share paid at the end', lump: 'Give the sum you will have' };
const OUT: Record<NonNullable<CountedLine['out']>, string> = {
  taxes: 'Give the municipal taxes for it to count', home: 'Say whether you own the home you live in', notHome: 'You do not live in a home you own',
  build: 'Give the month of possession', deductions: 'Give the deductions', itr: 'Give the tax in the last ITR', all3: 'Say whether it came in each of the last three years', not3: 'Not in each of the last three years: it does not count',
  profit: 'The profit it is added back to counts nothing', cash: 'Cash income never counts', retire: 'Give the retirement age', commute: 'Say whether part is commuted', pensionBy: 'Say how the pension is given',
  ticks: 'Say whether it is verifiable and continuous', unticked: 'Not ticked both verifiable and continuous: it does not count', interestPaid: 'Give the interest paid on money borrowed',
};
const H3 = 'font-display text-lg font-semibold text-ink text-balance';
const sign = (n: number, f: (n: number) => string) => `${n >= 0 ? '+' : '−'}${f(Math.abs(n))}`;

export function EligibilityTool() {
  const [own, setOwn] = useState<S>(blank);
  // Kept as one string: the input's shape grows with each answer, so the kept draft is the whole state written out.
  const kept = useMemo(() => ({ draft: JSON.stringify(own) === BLANK ? '' : JSON.stringify(own) }), [own]);
  // Kept answers wait on the Carry on card (MODE2): the walk opens on its first question until the reader picks them up.
  const held = useHeld();
  // The answer beside the questions pins only while it fits one screen (UX-32 B1).
  const [side, pinned] = useFitsScreen<HTMLDivElement>();
  useKept('eligibility', kept, (d) => setOwn(d.draft ? (JSON.parse(d.draft) as S) : blank()), { draft: '' }, undefined, held);
  const [editing, setEditing] = useState<string>();
  const [take, setTake] = useState(false);
  const [rate, setRate] = useState<number>();
  const view = () => { setEditing(undefined); setTake(false); setRate(undefined); };
  const x = useExample(own, setOwn, { make: (id) => caseOf(id || 'tiers'), snap: () => null, restore: view, enter: view });
  const s = x.s, set = x.set;
  const c = useStart('elig', own, setOwn, blank, view);
  // For a client (SUBS2): a proprietor's latest year from the card as the business income; for a firm's partner or a
  // company's director, their own income from it (SUBS2b), never the firm's or the company's profit.
  const cf = useClientFor<S>('eligibility', own, setOwn,
    () => import('../clients/map-eligibility').then((m) => Object.assign((cl: Client, x: S, who?: string) => ({ ...x, I: m.toEligibility(cl, x.I, who) }),
      { gave: (cl: Client, x: S, who?: string) => m.gaveWay(cl, x.I, who) })), blank, undefined, held);
  const today = useMemo(() => todayIso(), []);

  const input = useMemo(() => ({ ...s.I, today: s.I.today ?? today }) as EligInput, [s.I, today]);
  const steps = useMemo(() => questions(input), [input]);
  const e = useMemo(() => { try { return checkedEligibility(input); } catch { return undefined; } }, [input]);
  // The answers read from a copy: a question's reading may lay out the place its answer goes.
  const look = useMemo(() => structuredClone(input), [input]);
  const def = (q: Question) => D(q, look, input.today!);
  const F = flowOf(steps, s.skipped, editing), wide = useWide();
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
    if (was) { setTake(false); afterDraw(() => focusRow(k)); }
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
  /** The focus back on the answer that opened a question: its chip or its line, whichever shows. */
  const focusRow = (k: string) => [...document.querySelectorAll<HTMLElement>(`[data-row="${CSS.escape(k)}"]`)].find((x) => x.offsetParent !== null)?.focus({ preventScroll: true });
  /** Back from a card in the flow: the answer before it opens in its place, to change. */
  const before = (q: Question) => { const k = key(q), at = F.all.findIndex((z) => key(z) === k); return F.all.slice(0, Math.max(at, 0)).reverse().find((z) => z.answered || s.skipped.includes(key(z))); };
  const remove = (q: Question) => {
    set((p) => { const I = structuredClone(p.I) as EligInput; return { I, skipped: q.bullet !== undefined ? removeBullet(I, p.skipped, q.bullet) : q.loan !== undefined ? removeLoan(I, p.skipped, q.loan) : removeLine(I, p.skipped, q.who!, q.line!) }; });
    setEditing(undefined); setTake(true);
  };
  /** A way picked from the answer (ELIG8, EL-14 point 2): it becomes the answer in place; the focus stays on the list. */
  const pickWay = (r: { pick: number | WayId }) => set((p) => {
    const I = structuredClone(p.I) as In; I.repay = r.pick;
    const q = F.all.find((z) => z.id === 'repay'), k = q && key(q);
    return { I, skipped: k ? p.skipped.filter((z) => z !== k) : p.skipped };
  });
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
    const onBack = editingIt ? () => { setEditing(undefined); setTake(false); afterDraw(() => focusRow(k)); }
      : prev ? () => openRow(key(prev)) : undefined;
    // The streams (ELIG10): every income picked on one card, each with its ticks and the age it lasts to.
    if (d.type === 'streams') {
      const a = look.applicants[(q.who ?? 1) - 1] ?? { incomes: [] };
      const v = (d.get() as StreamsValue | undefined) ?? { incomes: a.incomes, retireAge: a.retireAge };
      return <Ask key={k} inline top take={take} q={aq} at={1} of={2} words={words} single={editingIt} problem={() => undefined} reads={() => undefined} onAnswer={() => undefined} onBack={onBack}
        body={(label) => <Streams id={aq.id} value={v} label={label} onDone={(x) => commit(q, x, false)} back={onBack && { label: words.back, go: onBack }} />} />;
    }
    return <Ask key={k} inline top take={take} q={aq} at={1} of={2} words={words} single={editingIt}
      problem={(t) => (empty(t) ? undefined : readAnswer(d, t, input.today!).problem)}
      reads={(t) => {
        if (d.type === 'money') return readAnswer(d, t, input.today!).v === 0 ? undefined : readBack(t) || undefined;
        if (d.type === 'date' || d.type === 'month') { const v = readAnswer(d, t, input.today!).v; return typeof v === 'string' ? dateWords(v) : undefined; }
        return undefined;
      }}
      onAnswer={(t) => (empty(t) ? commit(q, undefined, true) : commit(q, readAnswer(d, t, input.today!).v, false))}
      onBack={onBack}
      extra={(q.bullet !== undefined || q.loan !== undefined || removable(input, q)) && <button type="button" data-testid="elig-remove" class={QUIET} onClick={() => remove(q)}>{q.bullet !== undefined ? 'Remove this lump sum' : q.loan !== undefined ? 'Remove this loan' : 'Remove this income'}</button>} />;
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
    // ELIG10: another income opens the streams card in place, every stream picked there.
    const other = st.id === 'applicant' ? st.questions.find((q) => q.id === 'streams' && q.answered) : undefined;
    if (other) return addLink('elig-add-income', many > 1 ? `Add another income for applicant ${st.who}` : 'Add another income', () => openRow(key(other)));
    if (st.id === 'running' && input.anyRunning && st.questions.every((q) => q.answered || s.skipped.includes(key(q)))) return addLink('elig-add-loan', 'Add another running loan', () => { set((p) => { const I = structuredClone(p.I) as EligInput; (I.loans ??= []).push({}); return { ...p, I }; }); setTake(true); });
    if (st.id === 'ways' && input.anyBullets && st.questions.filter((q) => q.bullet !== undefined).every((q) => q.answered || s.skipped.includes(key(q))))
      return addLink('elig-add-bullet', 'Add another lump sum', () => { set((p) => { const I = structuredClone(p.I) as EligInput; (I.bullets ??= []).push({}); return { ...p, I }; }); setTake(true); });
    return undefined;
  };
  const walk0 = F.all.some((q) => !q.answered && !s.skipped.includes(key(q))) && !!F.cur;
  const leftOut = walk0 ? [] : F.all.filter((q) => !q.answered && s.skipped.includes(key(q)));
  // The answers so far, a group a step: a money figure's period said once in the group's head where most share it.
  const groups: AnswerGroup[] = steps.flatMap((st) => {
    // A question left out is not an answer: it stays out of the chips while the questions run and after (POL4b), one link
    // under them bringing the first back once all are in (UX-32 §4, POL4).
    const qs = st.questions.filter((q) => q.answered || (editing === key(q) && s.skipped.includes(key(q))));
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
  // UX-22 (Rahul's pages 4 and 5): while questions are left, the card keeps its place and the answers ride above it as a
  // strip of chips, a tap reopening that question in the card's place; once all are in, the questions give way to the
  // answers, each changed in place (a sheet on a phone), the verdict beside them on a desktop and under them on a phone.
  const done = F.all.length - open.length, walk = open.length > 0 && !!F.cur, asking = walk;
  // A chip names its answer, and whose it is where there are two or more applicants.
  const chipRows = groups.flatMap((g) => { const who = many > 1 ? /^Applicant \d+/.exec(g.title)?.[0] : undefined; return g.rows.map(([k, v, id, kind]) => ({ k: who ? `${who}: ${k}` : k, v, id: id!, kind })); });
  const feet = groups.flatMap((g) => (g.foot ? [<span key={g.title}>{g.foot}</span>] : []));

  // The answer.
  const main = e?.main ? e.ways[e.main] : undefined;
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
      <Outline shape="limit" says="The largest loan and what holds it, the room for the EMI tier by tier, and each way to repay." /></div>;
    if (!e) return <p class="text-ink-muted">Keep going: the answer shows once there is enough.</p>;
    if (!e.check.ok) return <p data-testid="elig-withheld" class="text-bad text-pretty">The figures did not agree when worked out twice, so the loan is not shown.</p>;
    if (e.dscr) return <div data-testid="elig-dscr"><p class="text-sm text-ink-muted">A business’s loan</p>
      <p class="mt-2 font-display text-xl text-ink text-balance">A loan for a business is sized by what the business earns against what it repays: its DSCR.</p>
      <a href="/dscr/" class={`mt-3 ${LINK_BUTTON}`}>Work out the DSCR</a></div>;
    if (input.loan === 'nce') return noCost(e);
    if (!main) return <div data-testid="elig-notyet">
      <p class="text-sm text-ink-muted">The answer</p>
      <p data-testid={e.noRoom ? 'elig-noroom' : e.noTenure ? 'elig-notenure' : e.nothingCounts ? 'elig-nothing' : e.noIncome ? 'elig-noincome' : undefined} class="mt-2 text-ink text-pretty">
        {e.noRoom ? noRoomLine(e) : e.noTenure ? noTenureLine(e) : e.nothingCounts ? NOTHING_LINE : e.noIncome ? NO_INCOME_LINE : 'It shows once an income, its facts and the rate are in. Still to give:'}</p>
      {chips}
      {e.lines.length > 0 && <><h3 class={`mt-7 ${H3}`}>What counts so far</h3>{counts(e.horizon?.months ?? 360)}</>}
    </div>;
    const cap = e.cap, N = Math.max(e.horizon?.months ?? 0, main.months, 1);
    const rows = wayRows(e), mainRow = rows.find((x) => x.main);
    const limits = [
      { key: 'income', label: 'What your income carries', n: e.limit === 'property' ? e.carries ?? main.largest : main.largest, main: e.limit !== 'property', testid: 'elig-limit-income' },
      ...(cap ? [{ key: 'cap', label: `What the property allows: ${cap.sets === 'rbi' ? `RBI’s ${cap.rbi!.pct}% of ${rs(cap.cost)}` : `${100 - cap.marginPct}% of ${rs(cap.cost)}`}`, n: cap.amount, main: e.limit === 'property', testid: 'elig-limit-cap' }] : []),
      ...(e.wanted ? [{ key: 'wanted', label: 'What you want', n: e.wanted.amount, testid: 'elig-limit-wanted' }] : []),
    ].map((b) => ({ ...b, text: rs(b.n) }));
    const ways = waysFor(input.loan).filter((id) => e.ways[id] || e.needs[id]);
    const asks = (id: string) => F.all.some((q) => q.id === id);
    const other = e.wanted && !e.wanted.fits ? rows.find((x) => !x.main && x.way.largest >= e.wanted!.amount) : undefined;
    const needs = ways.filter((id) => !e.ways[id] && e.needs[id]);
    const gap = !e.wanted || e.wanted.fits ? [] : [
      ...(other ? [{ id: 'way', label: `${rowName(other)}: ${rs(other.way.largest)}`, go: () => pickWay(other) }] : []),
      ...(e.horizon?.sets === 'asked' && asks('years') ? [{ id: 'years', label: 'A longer tenure', go: () => openQ('years') }] : []),
      ...(many < 4 && asks('joint') ? [{ id: 'joint', label: 'Another applicant’s income', go: () => openQ('joint') }] : []),
      ...(input.anyRunning && asks('anyRunning') ? [{ id: 'running', label: 'A running loan closed first', go: () => openQ('anyRunning') }] : []),
      ...(asks('wanted') ? [{ id: 'wanted', label: 'A smaller loan in mind', go: () => openQ('wanted') }] : []),
    ];
    const assumed: AssumedRow[] = e.assumed.map((id) => id === 'retireShare'
      ? { id, what: 'Repaid at retirement', value: `${e.ways.retire?.retire?.sharePct ?? RETIRE_SHARE.value}% of the balance`, reason: 'The share a lender asks from the retirement benefits; the EMI is then reset on the rest.', own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('retirePct'); } }
      : id === 'lastPay'
      ? { id, what: 'The pension', value: `${OLD_PENSION.sharePct}% of today’s basic + DA`, reason: 'No pay or DA rise to retirement, so it errs low.', why: LAST_PAY.why, own: 'Our rule: what is known today.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'amount' && z.kind === 'oldPension'); if (q) openRow(key(q)); } }
      : id === 'runningEnd'
      ? { id, what: 'A running loan’s end, not given', value: RUNNING_END.brief, reason: 'Its EMI comes off the room every month, so it errs low; the tiers as it ends are not available.', why: RUNNING_END.why, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'loanEnds' && !z.answered); if (q) openRow(key(q)); } }
      : id === 'pensionTax'
      ? { id, what: 'The tax on the pension', value: taxWords(e) ?? 'taxed alone, new regime', reason: input.loan === 'pension' ? 'As salary, less the standard deduction, at an individual’s slabs, as the only income taxed.' : 'As salary, less the standard deduction, at an individual’s slabs, as the only income taxed: future rent counts at 60%, which allows for its own tax.', why: PENSION_TAX_WHY, own: 'Our rule.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); const q = F.all.find((z) => z.id === 'pensionTaxPct') ?? F.all.find((z) => z.id === 'commute'); if (q) openRow(key(q)); } }
      : id === 'pensionKeep'
      ? { id, what: 'What you keep to live on', value: `${rs(e.pension?.keep ?? 0)} a month`, reason: PENSION_KEEP.shown, why: PENSION_LOAN.keep, own: 'Rahul’s rule for the pension loan (D-POL-55).', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('takeHome'); } }
      : id === 'lrdShare'
      ? { id, what: 'The EMI’s share of the rent', value: `${e.lease!.sharePct}% of the net rent`, reason: 'The usual share when the lender has not said its own.', why: LRD_SHARE.why, own: 'Lender practice, not a regulation.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('leaseShare'); } }
      : { id, what: 'The year of the profit', value: fyLabel(e.profitYear!), reason: 'A running loan’s interest is added back for the last financial year ended.', own: 'Our reading, until you say another year.', to: 'elig-flow', go: (ev: Event) => { ev.preventDefault(); openQ('profitYear'); } });
    return <>
      {/* In the DSCR's headline type (UX-19.4): what it is, muted, then the loan as the large word. */}
      <Headline level={3} answered q={<>{e.provisional && <span data-testid="elig-provisional" class="mr-2 rounded-full bg-warn-tint px-2 py-0.5 text-[0.8em] font-medium text-warn">Provisional</span>}The largest {loan}</>}>
        <b data-fig data-testid="elig-largest" class="tabular-nums" style={chars(rs(main.largest))}>{rs(main.largest)}</b></Headline>
      <p data-testid="elig-largest-line" class="mt-3 text-ink-muted text-pretty">{inScale(main.largest, scaleOf(main.largest))} · {mainRow ? rowName(mainRow) : WAY_NAME[main.id]}, EMI {emiWords(main)} · {span(main.instalments)} at {input.ratePct}%{e.hold ? `, after ${span(e.hold)} to possession` : ''}</p>
      {e.provisional && <><p class="mt-3 text-sm text-ink-muted">It leaves out:</p>{chips}</>}

      <div class="mt-7"><AmountBars unit="Each limit on one scale; the lowest holds the loan." rows={limits} /></div>
      <p data-testid="elig-say" class="mt-4 text-ink text-pretty">
        {e.limit === 'property' ? 'The property’s limit holds the loan; your income alone would carry more.' : cap ? 'Your income holds the loan; the property would allow more.' : 'Your income holds the loan.'}
        {e.wanted && (e.wanted.fits ? ` The ${rs(e.wanted.amount)} you want fits, at an EMI of ${rs(e.wanted.emi)}.`
          : ` The ${rs(e.wanted.amount)} you want needs an EMI of ${rs(e.wanted.emi)}: ${rs(e.wanted.incomeNeeded)} a month of income counted, ${rs(e.wanted.more)} more than now.${e.wanted.overCap ? ' It is over the property’s limit too.' : ''}`)}
</p>
      {/* Short of the loan wanted, the ways forward beside it (RC-2): another way that carries it, then the questions
          whose answers can close the gap, each opening its card. */}
      {gap.length > 0 && <div data-testid="elig-gap" class="mt-3">
        <p class="text-sm font-medium text-ink">What could carry the {rs(e.wanted!.amount)}</p>
        <ul class="mt-2 flex flex-wrap gap-2">{gap.map((g) => <li key={g.id}><button type="button" data-testid={`elig-gap-${g.id}`} class={BUTTON} onClick={g.go}>{g.label}</button></li>)}</ul>
      </div>}
      {/* The loan wanted in the tiers, the schedule's presets (UX-22.10): the lowest first EMI and the least interest. */}
      {e.wanted?.fits && e.wanted.aims && <WantedTiersCards amount={e.wanted.amount} aims={e.wanted.aims} months={e.wanted.months} h3={H3} />}


      {/* A with B's cost line (ELIG8, EL-14): one list, a tap makes the way the answer; the headline, the picture and the
          paper follow. Then D, the map, where there are three ways or more. */}

      {/* C (ELIG8, EL-14): the answer's way drawn large, what it pays a month against the room, and against one EMI. */}
      <section class="mt-7" aria-labelledby="elig-room-h">
        <h3 id="elig-room-h" tabIndex={-1} class={H3}>How you repay it<span class="font-sans text-base font-normal text-ink-muted"> · {mainRow ? rowName(mainRow) : WAY_NAME[main.id]}</span></h3>
        {main.retire && <p data-testid="elig-retire-line" class="mt-1 text-sm text-ink text-pretty">At retirement, month {main.retire.month}: {rs(main.retire.prepaid)} of the {rs(main.retire.balance)} left is repaid{main.retire.lump > 0 ? `: ${rs(main.retire.fromBenefits)} from the retirement benefits and ${rs(main.retire.lump)}, the commuted pension’s lump sum` : ' from the retirement benefits'}{input.benefits ? (main.retire.byBenefits ? ', all they allow' : '') : ', so check they cover it'}; then {rs(main.tiers[1].first)} a month from the pension.</p>}
        {bulletNotes(main, e).map((t) => <p key={t} data-testid="elig-bullets-note" class="mt-1 text-sm text-bad text-pretty">{t}.</p>)}
        <div class="mt-4">{mainRow && <WayPicture r={mainRow} rows={rows} plan={repayPlan(main, e, many)} />}</div>
      </section>
      {(rows.length > 1 || needs.length > 0) && <section class="mt-9" aria-labelledby="elig-ways-h">
        <h3 id="elig-ways-h" class={H3}>Each way to repay</h3>
        <p class="mt-1 text-sm text-ink-muted text-pretty">Each drawn on one time scale against the most your income allows. Tap one to make it the answer{input.repay === undefined && e.counts ? `; till then, tiers when they add ${TIERS.mainFromPct}% or more` : ''}.</p>
        {rows.length > 1 && <WayList rows={rows} onPick={pickWay} note={(x) => (x.id === 'ends' && e.ends ? endsLine(e) : undefined)} />}
        {needs.length > 0 && <ul class="mt-3 grid gap-2 sm:grid-cols-2">{needs.map((id) => { const need = e.needs[id]; return <li key={id} data-way={id}><button type="button" data-testid="elig-way-need" onClick={() => need && openQ(need)}
          class="h-full w-full rounded-card border border-dashed border-edge bg-field px-3 py-2.5 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
          <span class="block font-medium text-ink">{WAY_NAME[id]}</span>
          <span class="mt-1 block text-sm text-ink-muted text-pretty">{WAY_HOW[id]}.</span>
          <span class="mt-1 block text-sm font-medium text-link underline underline-offset-4">{need ? NEED[need] : ''}</span></button></li>; })}</ul>}
        {/* The loan against its interest was drawn three ways, bars, cards and a scatter (UX-32 §4, POL4): the list above
            draws each way; its one line of what to weigh stays, the scatter goes. */}
        {rows.length > 2 && <p data-testid="elig-map-line" class="mt-3 text-sm text-ink text-pretty">{mapLine(rows)}</p>}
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
              {/* At the rate given the figure is the answer's, said once above (UX-32 §4, POL4): the card names it and
                  shows a figure of its own once the rate moves. */}
              {r === r0 ? <p data-testid="elig-rate-given" class="text-ink text-pretty">At {r.toFixed(2)}%, the answer above. Move the rate to see the loan change.</p> : <>
              <p class="text-sm text-ink-muted">The largest {loan} at {r.toFixed(2)}%</p>
              <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><span data-testid="elig-rate-largest" class="text-[2rem] leading-none font-semibold tabular-nums text-ink">{rs(at.largest)}</span>
                <span data-testid="elig-rate-change" class="font-medium tabular-nums text-ink-muted">{sign(at.change, rs)}</span></p>
              {at.limit === 'property' && <p class="mt-1 text-sm text-ink-muted">The property’s limit holds it.</p>}</>}
              <dl class="mt-4 grid grid-cols-2 gap-x-4 text-sm">
                <div><dt class="text-ink-muted">EMI</dt><dd data-testid="elig-rate-emi" class="font-medium tabular-nums text-ink">{at.at.ways[at.way] ? emiWords(at.at.ways[at.way]!) : rs(at.first)}</dd></div>
                <div><dt class="text-ink-muted">Interest in all</dt><dd data-testid="elig-rate-interest" class="font-medium tabular-nums text-ink">{inScale(at.interest, scaleOf(main.largest))}{r !== r0 && <span class="block font-normal text-ink-muted">{sign(at.interestChange, (n) => inScale(n, scaleOf(n)))}</span>}</dd></div>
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
      <p data-testid="elig-nce-emi" class="mt-1 text-figure leading-none text-ink tabular-nums">{rs(n.emi)}<span class="text-base text-ink-muted"> a month</span></p>
      <p class="mt-3 text-ink-muted">For {n.months} months · it costs you <b class="font-medium text-ink">{rs(n.cost)}</b> more than the price</p>
      <div aria-hidden="true" class="mt-5 flex h-4 overflow-hidden rounded-full bg-ink/6">
        <span class="bg-ink/30" style={{ width: `${(n.price / tot) * 100}%` }} /><span class="bg-warn" style={{ width: `${((n.gst ?? 0) / tot) * 100}%` }} /><span class="bg-ink" style={{ width: `${((n.fee ?? 0) / tot) * 100}%` }} /></div>
      <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
        <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-ink/30" />Price {rs(n.price)}</span>
        {n.card && <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-warn" />GST on the interest {rs(n.gst)}</span>}
        <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-full bg-ink" />Fee {rs(n.fee)}</span></p>
      <p class="mt-4 text-ink text-pretty">The seller takes {rs(n.discount)} off the price to pay the lender’s interest, so the loan is {rs(n.loan)}. {n.card ? `On a credit card, GST of ${n.gstPct}% falls on each month’s interest.` : 'Not on a card: no GST on the interest.'} With the fee, it costs {pct(n.ratePct!, 2)} a year.</p>
      {n.rows && <><h3 class={`mt-7 ${H3}`}>Each month</h3>
        {(() => {
          // Whole rupees, the unit once in the head, and a ruled total (POL3): each column cast (engine/cast.ts), so the months add to it.
          const rows = n.rows!, i = castWithTotal(rows.map((x) => x.interest)), g = castWithTotal(rows.map((x) => x.gst)), pd = castWithTotal(rows.map((x) => x.paid));
          const td = 'py-1.5 text-right tabular-nums';
          return <table data-testid="elig-nce-rows" class="mt-2 w-full text-sm"><caption class="pb-1 text-right text-xs text-ink-muted">{IN_RUPEES}</caption><thead><tr class="text-left text-ink-muted"><th class="py-1 font-normal">Month</th><th class="py-1 text-right font-normal">Interest</th><th class="py-1 text-right font-normal">GST</th><th class="py-1 text-right font-normal">Paid</th></tr></thead>
            <tbody>{rows.map((x, k) => <tr key={x.k} class="border-t border-line"><td class="py-1.5">{x.k}</td><td class={td}>{whole(i.parts[k])}</td><td class={td}>{whole(g.parts[k])}</td><td class={td}>{whole(pd.parts[k])}</td></tr>)}</tbody>
            <tfoot><tr data-testid="elig-nce-total" class="border-t-2 border-ink font-semibold text-ink"><th scope="row" class="py-1.5 text-left">In all</th><td class={td}>{whole(i.total)}</td><td class={td}>{whole(g.total)}</td><td class={td}>{whole(pd.total)}</td></tr></tfoot></table>;
        })()}</>}
    </div>;
  }

  const untouched = JSON.stringify(own) === BLANK;
  const ready = !!(e?.check.ok && (main || (input.loan === 'nce' && e.noCost?.cost !== undefined)));
  return <ExampleScope c={caseIn(CASES, x.id)} on={x.on}>
    {x.on ? <ExampleBand onClear={x.clear} lib={CASES} onLoad={x.load} /> : <ClientBand f={cf} />}
    {/* The desk (POL5, worked/Desk.tsx): while questions are left, the card in the left seven twelfths and the answer
        taking shape in the right five, pinned while it fits one screen; once all are in, the answers and the answer on one
        measure, the answers a card of chips at every width (POL4b, UX-32 §4: "one pattern at both widths"). */}
    <div class={`grid gap-10 lg:grid-cols-12 lg:gap-x-16 ${walk ? '' : MEASURE}`}>
      <header class="lg:col-span-12 lg:max-w-3xl">
        <p data-testid="tool-kind" class="caps text-ink-muted">{W.kind}</p>
        <h1 class="mt-3 text-balance text-page text-ink">{W.title}</h1>
        <p data-tool-intro class="mt-4 max-w-prose text-pretty text-ink-muted">{W.lead}</p>
        {!x.on && <StartLine c={c}><ClientLink f={cf} /></StartLine>}
        {!x.on && <Resume held={held} />}
        {!x.on && untouched && !held.on && <>
          <ExampleLink lib={CASES} class="mt-6" onLoad={x.load} />
        </>}
      </header>

      {/* The still screen (ELIG8): the question card first, where it stays; the answers under it, the newest first, so
          an answer never pushes the card down; the steps left one line with a bar that fills, never chips that rewrap. */}
      <div id="elig-flow" data-testid="elig-flow" class={`min-w-0 scroll-mt-24 ${walk ? 'lg:col-span-7' : 'lg:col-span-12'} ${asking ? 'lg:min-h-[calc(100svh-var(--bar-h,4.25rem))]' : ''}`}>
        {walk && <>
          {chipRows.length > 0 && <Chips rows={chipRows} open={editing} onRow={openRow} class="mb-4" />}
          <StepsLeft pre="elig" title={gatePending ? 'Steps left' : questionsLeft(open.length)} done={done} left={open.length}
            now={left.length > 0 ? nowLine(stepName(left[0], many), left.length - 1, 'step') : undefined} />
          <div class="mt-4">{card(F.cur!, !!F.editing)}</div>
          {feet.length > 0 && <div data-testid="elig-feet" class="mt-3 flex flex-wrap gap-x-5">{feet}</div>}
        </>}
        {!walk && groups.length > 0 && <>
          {/* The answers as one card of chips above the verdict, at every width; a tap opens its question in a sheet on a
              phone, and in the chips' own place on a desktop, the answer under it following. */}
          <Chips rows={chipRows} open={editing} onRow={openRow} wrap few={6} />
          {wide && F.editing && <div data-testid="elig-open" class="mt-4 max-w-3xl">{card(F.editing, true)}</div>}
          {feet.length > 0 && <div class="mt-2 flex flex-wrap gap-x-5">{feet}</div>}
          {leftOut.length > 0 && !editing && <button type="button" data-testid="elig-left-out" data-rows={leftOut.map((q) => `${key(q)}:${q.optional ? 'optional' : 'asked'}`).join(' ')} onClick={() => openRow(key(leftOut[0]))}
            class="mt-2 min-h-11 text-sm text-link underline underline-offset-4 lg:mt-3">{leftOut.length === 1 ? `Left out: ${def(leftOut[0]).short.toLowerCase()}. Add it` : `${leftOut.length} left out. Add one`}</button>}
          {!wide && <AnswersSheet pre="elig" open={!!F.editing} onClose={() => { const k = editing; setEditing(undefined); setTake(false); if (k) afterDraw(() => focusRow(k)); }}>
            {F.editing && <div class="mt-3">{card(F.editing, true)}</div>}
          </AnswersSheet>}
        </>}
        {bar && <AnswerBar to="elig-answer" testid="elig-bar" text={bar} />}
      </div>

      {/* On a desktop the answer stays in view beside the questions while it fits one screen (ELIG8, UX-32 B1); taller,
          it flows with the page and the answer bar carries its line, never a scroll of its own that nothing announces. */}
      <div ref={side} data-under-bar data-pinned={walk && pinned ? '' : undefined} class={`min-w-0 [--under-gap:1.5rem] lg:self-start ${walk ? 'lg:col-span-5' : 'lg:col-span-12'} ${walk && pinned ? 'lg:sticky' : ''}`}>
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
              <span class="block text-ink-muted text-pretty">{yearsIn(lineWhy(l, booksYear(input)))}</span></td><td class="py-1.5 text-right tabular-nums">{rs(l.counted)}</td></tr>)}</tbody>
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

/** The answers given, as chips: what each is and what was said, a tap reopening it. Newest first while the questions run,
 * so the one just given is always the first in view; one line that scrolls sideways on a phone, or a wrapped card. */
function Chips({ rows, open, onRow, wrap, newest = !wrap, few, class: cls = '' }: { rows: { k: string; v: string; id: string; kind?: string }[]; open?: string; onRow: (id: string) => void; wrap?: boolean; newest?: boolean; few?: number; class?: string }) {
  // `few`: a card that shows that many and opens to the rest, so the verdict under or beside it stays near the top.
  const [all, setAll] = useState(false);
  const order = newest ? [...rows].reverse() : rows, cut = few !== undefined && !all && order.length > few + 1;
  const list = cut ? order.slice(0, few) : order;
  return <nav data-testid="elig-chips" aria-label="Your answers" class={cls}>
    <p class="text-sm text-ink-muted">Your answers: tap one to change it</p>
    <ul class={`mt-1.5 flex gap-2 ${wrap ? 'flex-wrap' : '-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8'}`}>
      {list.map((r) => <li key={r.id} class="shrink-0">
        <button type="button" data-testid="elig-chip" data-row={r.id} data-kind={r.kind} aria-pressed={r.id === open}
          onClick={() => onRow(r.id)}
          class="min-h-11 max-w-[18rem] rounded-2xl border border-edge bg-field px-3.5 py-2 text-left text-sm hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent">
          <span class="text-ink-muted">{yearsIn(r.k)}</span> <span class="font-medium tabular-nums text-ink">{yearsIn(r.v)}</span>
        </button></li>)}
      {cut && <li><button type="button" data-testid="elig-chips-all" class={`min-h-11 ${LINK_BUTTON}`} onClick={() => setAll(true)}>All {order.length} answers</button></li>}
    </ul>
  </nav>;
}
