/**
 * The estimate, made new (NEW4, docs/WORKED-PAGE.md §4 and §7): the same five parts as the DSCR. It opens empty on what
 * it answers and two ways in (EMPTY1): Simple asks the six questions one a screen (`worked/Ask.tsx`), then the reading
 * (the cost), the five levels to switch in place, the picture (where the money goes, each part in its craft and at its five
 * levels, EST3), the one next step (the estimate's files), Fit my
 * budget (the engine's whole options, engine/budget.ts, one tap to take and one to undo) and the answers as one sentence
 * of tappable figures. Professional is the full page of every room, item and rate (PlanEstimate), on the same answers.
 * Every figure is the engine's (engine/architect.ts, through plan-model.ts); never "architect" on a screen (rule 21).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Ask, type AskQuestion, type Still } from '../worked/Ask';
import { Taking } from '../worked/Still';
import { FactLine, MAIN, QUIET, Reading, type FactShown } from '../worked/parts';
import { chars } from '../worked/answer/Headline';
import { Sheet } from '../worked/Sheet';
import { goTo, useKept } from '../fields';
import { Drawn } from './Drawn';
import { inr } from '../../../engine/util';
import { E } from './worked-words';
import { ExampleBand, ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample, useExampleOn } from '../LoadExample';
import { ESTIMATE_EXAMPLES } from './examples';

/** The cases to load (UX-8.5): the Pune flat first, then flats and houses of each size and level (examples.ts). */
const LIB = libraryOf(ESTIMATE_EXAMPLES);
import { CompareTable, LevelColumns, PlanEstimate, PlanDownload, assumedRows } from './PlanEstimate';
import { CraftBar, CraftList, CraftWord, LevelMini } from './Craft';
import {
  BHK_CHOICES, CITY_CHOICES, EMPTY_PLAN, HOME_CHOICES, LEVEL_CHOICES, LEVEL_NAMES, PART_CHOICES, WORK_CHOICES, areaLabel, builds, floorsQuestion, plainOf, tooBig, AREA_BIG,
  withBhk, withKind, withLevel, withPart, type PlanState,
} from './plan-state';
import { previewOf, useWork } from './plan-work';
import type { BudgetView } from './budget-view';
import type { Bhk, Level, WorkKind } from '../../../engine/architect';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { ProFields, proFieldsAt, proFieldsOn, proId, useProWay, type ProField } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';

type Id = 'work' | 'floors' | 'home' | 'city' | 'area' | 'bhk' | 'level';
type View = { at: 'intro' } | { at: 'ask'; i: number; single?: boolean } | { at: 'report' } | { at: 'pro' };

/** The six questions in the order asked: a new house or an extension asks its floors where others ask flat or house. */
const walkOf = (s: PlanState): Id[] => ['work', builds(s.kind) ? 'floors' : 'home', 'city', 'area', 'bhk', 'level'];
const NOUN: Record<WorkKind, string> = { build: 'new house', extend: 'extension', renovate: 'renovation', interiors: 'interiors' };
const PART_NOUN: Record<string, string> = { kitchen: 'kitchen renovation', bathrooms: 'bathrooms renovation', paint: 'repainting' };
const nounOf = (s: PlanState) => (s.kind === 'renovate' && s.part ? PART_NOUN[s.part] ?? 'renovation' : s.kind ? NOUN[s.kind] : '');
/** "A Premium renovation", but "Premium interiors": interiors take no article, and are for a home, not of it. */
const what = (s: PlanState, level: string) => `${s.kind === 'interiors' && !s.part ? '' : 'A '}${level} ${nounOf(s)}`;
const unitWord = (s: PlanState) => (s.unit === 'sqm' ? 'sq m' : 'sq ft');
const cityName = (id?: string) => CITY_CHOICES.find((c) => c.value === id)?.label.replace(/ \(.*\)$/, '') ?? '';

function questionOf(s: PlanState, id: Id): AskQuestion {
  const q = (k: keyof typeof E.q, value: string, rest: Partial<AskQuestion> = {}): AskQuestion => ({ id, question: E.q[k][0], hint: E.q[k][1], value, ...rest });
  switch (id) {
    case 'work': return q('work', s.part ? `part:${s.part}` : s.kind ?? '', {
      choices: [...WORK_CHOICES.map((c) => ({ value: c.value, label: c.label })), ...PART_CHOICES.map((c) => ({ value: `part:${c.value}`, label: `Only the ${c.label.toLowerCase()}` }))],
    });
    case 'floors': {
      const f = floorsQuestion(s.kind);
      return q(s.kind === 'extend' ? 'added' : 'floors', s.floors ? String(s.floors) : '', { choices: f.options.map((o) => ({ value: o.value, label: o.label })) });
    }
    case 'home': return q('home', s.home ?? '', { choices: HOME_CHOICES.map((c) => ({ value: c.value, label: c.label })) });
    case 'city': return q('city', s.city ?? '', { choices: CITY_CHOICES });
    case 'area': return { id, question: E.q.area[0], hint: areaLabel(s.kind), value: s.area, unit: unitWord(s), inputMode: 'decimal' };
    case 'bhk': return q('bhk', s.bhk ?? '', { choices: BHK_CHOICES });
    case 'level': return q('level', s.level ? String(s.level) : '', { choices: LEVEL_CHOICES.map((c) => ({ value: c.value, label: `${c.label}: ${c.hint.split(':')[0].toLowerCase()}` })) });
  }
}

function answerOf(s: PlanState, id: Id, t: string): PlanState {
  switch (id) {
    case 'work': return t.startsWith('part:') ? withPart(s, t.slice(5) as never) : s.kind === t && !s.part ? s : withKind(s, t as WorkKind);
    case 'floors': return { ...s, floors: Number(t) };
    case 'home': return { ...s, home: t as PlanState['home'] };
    case 'city': return { ...s, city: t };
    case 'area': return { ...s, area: t };
    case 'bhk': return s.bhk === t ? s : withBhk(s, t as Bhk);
    case 'level': return s.level === Number(t) ? s : withLevel(s, Number(t) as Level);
  }
}

/** The answers as one sentence, each figure a button that asks its question again. */
function factsOf(s: PlanState): FactShown[] {
  const f = (id: Id, text: string, before = '', after = ''): FactShown => ({ id, kind: 'ink', text, before, after, spoken: `${text}. Change` });
  const area = plainOf(s.area), areaText = typeof area === 'number' ? `${inr(area)} ${unitWord(s)}` : s.area;
  const floors = builds(s.kind) ? floorsQuestion(s.kind).options.find((o) => o.value === String(s.floors))?.label ?? '' : '';
  return [
    f('level', LEVEL_NAMES[(s.level ?? 1) - 1], s.kind === 'interiors' && !s.part ? '' : 'A '),
    f('work', nounOf(s), ' '),
    f('bhk', BHK_CHOICES.find((b) => b.value === s.bhk)?.label ?? '', builds(s.kind) ? ', ' : s.kind === 'interiors' && !s.part ? ' for a ' : ' of a '),
    builds(s.kind) ? f('floors', floors, ', ') : f('home', (s.home ?? '').toLowerCase(), ' '),
    f('area', areaText, builds(s.kind) ? ', ' : ' of ', builds(s.kind) ? ' built up,' : ''),
    f('city', cityName(s.city), ' in ', '.'),
  ];
}

let budgetLoad: Promise<typeof import('./budget-view')> | undefined;

export function EstimateWorked() {
  const [own, setOwn] = useState<PlanState>(EMPTY_PLAN);
  const [view, setView] = useState<View>({ at: 'intro' });
  const [past, setPast] = useState<PlanState[]>([]);
  const [cleared, setCleared] = useState<{ s: PlanState }>();
  // The worked example (EXAMPLE1): loaded on a tap, a case of its own the page reads and changes while it is loaded; the
  // owner's own answers and their kept draft wait untouched, and Clear puts the page back as it was, view and undo alike.
  const ex = useExample<PlanState, { view: View; past: PlanState[]; cleared?: { s: PlanState } }>(own, setOwn, {
    make: (id) => entryOf(ESTIMATE_EXAMPLES, id).make(),
    snap: () => ({ view, past, cleared }),
    restore: (v) => { setView(v.view); setPast(v.past); setCleared(v.cleared); },
    enter: () => { setView({ at: 'report' }); setPast([]); setCleared(undefined); },
    blank: (x) => JSON.stringify(x) === JSON.stringify(EMPTY_PLAN),
    home: () => { setView({ at: 'intro' }); setPast([]); setCleared(undefined); },
  });
  const s = ex.s, setS = ex.set;
  useKept('plan', own, setOwn, EMPTY_PLAN);
  // One walk for both ways (MODE1, ledger UX-20.4): Professional asks the same questions, each with what is assumed so far under it.
  const [pro, setPro] = useProWay('estimate'), proBook = useRef(new Map<string, number>());
  const work = useWork(), p = useMemo(() => previewOf(s, work), [s, work]), v = p.view;
  // A draft kept for the tab, whole: it opens on its reading, never on the questions again.
  const woke = useRef(false);
  useEffect(() => {
    if (woke.current || view.at !== 'intro' || ex.on) return;
    // Whole, on its reading; partly answered, on the full page where every answer shows in its box.
    if (JSON.stringify(s) !== JSON.stringify(EMPTY_PLAN)) { woke.current = true; setView({ at: p.needs.length ? 'pro' : 'report' }); }
  }, [s, p.needs.length]);
  // Every change is one step Undo takes back, Professional's edits too (they come as updaters, one or more a tap).
  const latest = useRef(s); latest.current = s;
  const record = (f: (x: PlanState) => PlanState) => {
    const prev = latest.current, next = f(prev);
    if (next === prev) return;
    latest.current = next; setPast((x) => [...x.slice(-19), prev]); setS(next);
  };
  const change = (next: PlanState) => record(() => next);
  const walk = walkOf(s);
  /** The first question not yet answered, in the order asked; -1 when all six are. */
  const gapOf = (x: PlanState) => walkOf(x).findIndex((id) => questionOf(x, id).value === '');

  // A new screen starts at its top, its heading taking the focus so a screen reader starts there too (as on the DSCR).
  const heading = useRef<HTMLHeadingElement>(null), first = useRef(true);
  // At commit, not after the frame: Preact runs useEffect after the next frame, by which time the browser has dropped the
  // focus from the last step's button to the page (WCAG 2.4.3; the site check caught the gap under load).
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    scrollTo({ top: 0 });
    if (view.at !== 'ask') heading.current?.focus({ preventScroll: true });
  }, [view]);

  // Where the reader stands, for the flow's rules (`worked/Flow.tsx`, FLOW2).
  const flow: Flow = { tool: 'estimate', at: view.at === 'intro' ? 'door' : view.at === 'ask' ? (view.single ? 'edit' : 'ask') : view.at === 'pro' ? 'form' : 'answer', way: view.at === 'pro' || (view.at === 'ask' && !view.single && pro) ? 'pro' : 'simple',
    left: Math.max(p.needs.length, view.at === 'pro' ? 0 : walk.filter((x) => questionOf(s, x).value === '').length) };
  const WAYS = [['report', E.simple], ['pro', E.pro]] as const;

  if (view.at === 'ask') {
    const id = walk[Math.min(view.i, walk.length - 1)];
    const back = () => (view.single ? setView({ at: 'report' }) : view.i === 0 ? setView({ at: 'intro' }) : setView({ at: 'ask', i: view.i - 1 }));
    const onAnswer = (t: string) => {
      const next = answerOf(s, id, t);
      change(next);
      // A change of work can bring a new question (a new house asks its floors): it is asked next, alone as it was asked.
      const left = walkOf(next), gap = gapOf(next);
      if (view.single) setView(gap < 0 ? { at: 'report' } : { at: 'ask', i: gap, single: true });
      else if (view.i < left.length - 1) setView({ at: 'ask', i: view.i + 1 });
      else if (gap >= 0) setView({ at: 'ask', i: gap });
      else { setPast([]); setView({ at: pro ? 'pro' : 'report' }); }
    };
    // The Professional fields (MODE1): what the estimate assumes from the answers so far, each shown once, where it first holds.
    const proAll: ProField[] = (v?.assumed ?? []).map((a) => ({ id: proId(a.what), what: a.what, shown: a.brief, reason: a.reason }));
    const proRows = pro && !view.single ? proFieldsAt(proBook.current, proAll, () => 0, view.i) : { own: [], carried: [] };
    const q = questionOf(s, id), hint = ex.on ? caseIn(LIB, ex.id).hints[id] : undefined;
    // The still screen (UX1b): the answers so far under the card, each a tap back to its question; beside them on a
    // desktop, the cost once the engine has it, else what it still waits on.
    const shown = (x: Id) => { const a = questionOf(s, x); return a.choices?.find((c) => c.value === a.value)?.label ?? (a.unit ? `${a.value} ${a.unit}` : a.value); };
    const still: Still = {
      names: walk.map((x) => E.named[x] ?? x),
      answers: walk.filter((x) => x !== id && questionOf(s, x).value !== '').map((x) => ({ title: E.named[x] ?? x, rows: [[E.named[x] ?? x, shown(x), x]] })),
      onRow: (x) => setView({ at: 'ask', i: walk.indexOf(x as Id) }),
      aside: <Taking pre="est" head={E.taking} waits={v ? undefined : E.takingWaits} needs={v ? undefined : walk.filter((x) => questionOf(s, x).value === '').map((x) => ({ label: E.named[x] ?? x, id: x }))}
        go={(x) => setView({ at: 'ask', i: walk.indexOf(x as Id) })}>
        {v ? <Reading state="carries" pencil={false} text={<>{`${E.reading(what(s, v.level), '')[0]}`}<span class="whitespace-nowrap">{v.headline}</span></>} /> : undefined}</Taking>,
      over: { label: E.over, go: () => { setCleared({ s }); setPast([]); setS(EMPTY_PLAN); setView({ at: 'intro' }); } },
    };
    // In the worked example, each question says where its answer comes from in the owner's papers (EXAMPLE1).
    return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><FlowMark f={flow} />{ex.on && <ExampleBand onClear={ex.clear} lib={LIB} onLoad={ex.load} />}<Ask q={hint ? { ...q, hint } : q}
      mode={{ ways: WAYS, at: pro ? 'pro' : 'report', label: E.modes, onPick: (at) => { if (at === 'pro') proFieldsOn(proBook.current, proAll, () => 0, view.i); setPro(at === 'pro'); } }}
      pro={pro && !view.single ? <ProFields key={id} pre="pro" fields={proRows.own} carried={proRows.carried} none={v ? undefined : E.proLater} all={ex.on ? undefined : () => setView({ at: 'pro' })} /> : undefined} at={view.i + 1} of={walk.length} single={view.single} words={E.ask} onBack={back} still={ex.on ? undefined : still}
      problem={(t) => (id === 'area' ? (typeof plainOf(t) === 'number' && (plainOf(t) as number) > 0 ? undefined : tooBig(t) ? AREA_BIG : E.areaBad) : t ? undefined : ' ')}
      reads={(t) => { const n = plainOf(t); return id === 'area' && typeof n === 'number' && t.replace(/[\s,]/g, '') !== String(n) ? `${inr(n)} ${unitWord(s)}` : undefined; }}
      onAnswer={onAnswer} /></ExampleScope>;
  }

  const begin = (pro: boolean) => {
    setCleared(undefined);
    // An answer missing opens its question, in either way; all six given open the reading, or in Professional every field.
    const gap = gapOf(s);
    setView(gap < 0 && (pro || !p.needs.length) ? { at: pro ? 'pro' : 'report' } : { at: 'ask', i: Math.max(0, gap) });
  };
  const startOver = () => { setCleared({ s }); setPast([]); setS(EMPTY_PLAN); setView({ at: 'intro' }); };
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setS(last); };
  const way = 'flex min-h-12 w-full flex-col items-start rounded-card px-5 py-4 text-left';

  if (view.at === 'intro') {
    return <section data-testid="intro" aria-labelledby="est-title" class="relative isolate pb-16 pt-6 sm:py-10"><FlowMark f={flow} />
      <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-x-16">
        <div class="flex min-h-[56svh] flex-col justify-center sm:min-h-0">
          <h1 id="est-title" ref={heading} tabIndex={-1} data-settle data-whole class="max-w-[14ch] text-hero text-ink text-balance outline-none">{E.title}</h1>
          <p data-testid="intro-lead" class="mt-5 max-w-[34rem] text-lg text-ink-muted text-pretty sm:text-xl">{E.lead}</p>
          <p data-testid="kept-line" class="mt-2 max-w-prose text-sm text-pretty text-ink-muted">{E.kept}</p>
          <div role="group" aria-label="How to start" class="mt-9 grid max-w-[44rem] gap-3 sm:grid-cols-2">
            <button type="button" data-testid="start" class={`${way} bg-ink text-canvas hover:bg-ink/85`} onClick={() => { setPro(false); begin(false); }}>
              <span class="text-lg font-semibold">{E.simple}</span><span class="mt-0.5 text-base">{E.simpleLine(6)}</span></button>
            <button type="button" data-testid="start-pro" class={`${way} border border-line bg-surface text-ink hover:bg-ink/6`} onClick={() => { setPro(true); begin(true); }}>
              <span class="text-lg font-semibold">{E.pro}</span><span class="mt-0.5 text-base text-ink-muted">{E.proLine}</span></button>
          </div>
          {!ex.on && <ExampleLink lib={LIB} onLoad={ex.load} class="mt-6" />}
          {cleared && <p role="status" class="mt-6 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{E.overDone}
            <button type="button" data-testid="pl-clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setS(cleared.s); setCleared(undefined); setView({ at: gapOf(cleared.s) < 0 ? 'report' : 'pro' }); }}>{E.undo}</button></p>}
        </div>
        {/* Beside the title on a desktop, under the ways in on a phone: what it prices, each part in its craft, no figure (EMPTY1). */}
        <div class="mt-12 lg:mt-0"><CraftList label={E.crafts} /></div>
      </div>
    </section>;
  }

  const bar = <div>
    <FlowMark f={flow} /><ModeRow><ModeSwitch ways={WAYS} at={view.at === 'pro' ? 'pro' : 'report'} label={E.modes}
      onPick={(at) => { setPro(at === 'pro'); if (at === 'report' && p.needs.length) begin(false); else setView({ at }); }} /></ModeRow>
    <h1 id="est-title" ref={heading} tabIndex={-1} class="font-heading text-base font-semibold text-ink outline-none">{E.title}</h1>
  </div>;
  const nav = <nav aria-label="Your answers" class="mt-1 -ml-3 flex flex-wrap items-center">
    {past.length > 0 && <button type="button" data-testid="undo" class={QUIET} onClick={undo}>{E.undo}</button>}
    {!ex.on && <button type="button" data-testid="pl-clear" class={QUIET} onClick={startOver}>{E.over}</button>}
  </nav>;
  const band = ex.on && <ExampleBand key="example" onClear={ex.clear} lib={LIB} onLoad={ex.load} />;

  if (view.at === 'pro') {
    return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div data-testid="pro">{band}{bar}{nav}<div class="mt-6"><PlanEstimate state={s} onState={record} /></div></div></ExampleScope>;
  }

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div data-testid="report">
    {band}{bar}{nav}
    {!v ? <div class="mt-8"><p data-testid="reading-wait" role="status" class="text-lg text-ink-muted">{p.needs.length ? E.needs(p.needs) : p.blocked ?? E.wait}</p>
      {p.needs.length > 0 && <button type="button" data-testid="answer-next" class={`${MAIN} mt-4`} onClick={() => begin(false)}>{E.answerNext}</button>}</div> : <Report s={s} v={v} p={p}
      ask={(id) => setView({ at: 'ask', i: Math.max(0, walkOf(s).indexOf(id as Id)), single: true })} change={change} toPro={() => setView({ at: 'pro' })} />}
  </div></ExampleScope>;
}

type Preview = ReturnType<typeof previewOf>;
type PlanView = NonNullable<Preview['view']>;

function Report({ s, v, p, ask, change, toPro }: {
  s: PlanState; v: PlanView; p: Preview; ask: (id: string) => void; change: (s: PlanState) => void; toPro: () => void;
}) {
  const [budget, setBudget] = useState(false), example = !!useExampleOn();
  const cells = new Map(v.compare.rows.map((r) => [r.id, r.cells]));
  const rows = [...v.bar].sort((a, b) => b.n - a.n);
  return <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-x-16">
    <div class="min-w-0">
      <div class="mt-6">
        {/* In the DSCR's headline type (UX-19.4): the question muted, the work in words, the total its large word. */}
        <Reading q={E.asked} state="carries" pencil={false} text={<>{`${E.reading(what(s, v.level), '')[0]}`}<b data-testid="reading-total" style={chars(v.headline)}>{v.headline}</b></>}
          banker={E.perSqft(v.perSqft, v.perName.toLowerCase())} />
        <p data-testid="est-rates" class="mt-1 text-sm text-ink-muted">{v.ratesLine}</p>
      </div>
      {/* The five levels, open: each total on one scale, a tap switches the level here, Undo in the bar above (E-3 point 3). */}
      <div data-testid="est-levels" class="mt-6 max-w-xl lg:max-w-none"><LevelColumns strip={v.strip} pick={(l) => change(withLevel(s, l))} />
        <p class="mt-1 text-sm text-ink-muted">{E.levels}</p></div>
      {/* Each part in its craft, its bar in its material, and beside it its five levels on its own scale (E-3 points 2 and 4). */}
      <figure data-testid="est-picture" class="mt-10">
        <figcaption class="mb-1 flex items-baseline justify-between gap-3"><span class="font-heading text-xl font-semibold text-ink">{E.picture}</span><span class="text-sm text-ink-muted">{E.pictureUnit}</span></figcaption>
        <p class="text-sm text-ink-muted">{E.pictureSub}</p>
        <ul class="mt-2 divide-y divide-line">
          {rows.map((b, i) => {
            const c = cells.get(b.id);
            return <li key={b.id} data-testid={`est-part-${b.id}`} data-settle data-grow style={{ '--i': i }} class="flex items-end gap-4 py-3">
              <span class="min-w-0 flex-1">
                <span class="flex items-baseline justify-between gap-3">
                  <CraftWord id={b.id} name={b.name} class="font-heading text-lg leading-tight font-semibold text-ink" />
                  <span class="shrink-0 text-lg font-semibold text-ink tabular-nums">{inr(b.n / 1e5, 2)}</span>
                </span>
                <CraftBar id={b.id} width={b.width} class="mt-2 h-3" />
              </span>
              {c && <LevelMini cells={c} class="h-9" />}
              {c && <span class="sr-only">{c.map((x, k) => `${LEVEL_NAMES[k]} ${x.text}${x.mine ? ', yours' : ''}`).join('; ')}</span>}
            </li>;
          })}
        </ul>
        <CompareTable v={v} id="est-compare" summary={E.table} />
      </figure>
    </div>
    {/* The actions and the answers, beside the picture on a desktop and staying in view as it scrolls. */}
    <div class="mt-10 lg:mt-6"><div class="lg:sticky lg:top-24">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" data-testid="to-download" class={MAIN} onClick={goTo('est-download')}>{E.download}</button>
        <button type="button" data-testid="budget" class={QUIET} onClick={() => setBudget(true)}>{E.budget}</button>
      </div>
      <div class="mt-8"><FactLine facts={factsOf(s)} label={E.facts} onTap={ask} /></div>
      {/* In the worked example, where each answer comes from (EXAMPLE1); nothing otherwise. */}
      {example && <ul data-testid="est-example-hints" class="mt-2 space-y-1">{walkOf(s).map((id) => <li key={id}><ExampleHint id={id} /></li>)}</ul>}
      <div class="mt-2 -ml-3"><button type="button" data-testid="to-pro" class={QUIET} onClick={toPro}>{E.every}</button></div>
    </div></div>
    <section id="est-assumed" aria-labelledby="est-assumed-h" class="mt-14 border-t border-line pt-6 lg:col-span-2">
      <h2 id="est-assumed-h" class="font-heading text-xl font-semibold text-ink">{E.assumed}</h2>
      <p class="text-sm text-ink-muted">{E.assumedSub}</p>
      <Drawn v={v.drawn} rows={assumedRows(v)} testid="est-drawn" part={v.partWhat} />
    </section>
    <section id="est-download" aria-labelledby="est-download-h" class="mt-14 border-t border-line pt-6 lg:col-span-2">
      <h2 id="est-download-h" class="font-heading text-xl font-semibold text-ink">{E.downloadTitle}</h2>
      <PlanDownload s={s} p={p} update={(f) => change(f(s))} bare />
    </section>
    {budget && <Budget s={s} onClose={() => setBudget(false)} change={change} />}
  </div>;
}

/** Fit my budget: the amount, then the engine's whole options, each taken in one tap and undone in one. */
function Budget({ s, onClose, change }: { s: PlanState; onClose: () => void; change: (s: PlanState) => void }) {
  const [t, setT] = useState(''), [said, setSaid] = useState<string>(), [b, setB] = useState<BudgetView>(), [taken, setTaken] = useState<{ before: PlanState; way: string }>();
  const see = async () => {
    const m = await (budgetLoad ??= import('./budget-view'));
    if (m.budgetOf(t) === undefined) { setSaid(E.budgetBad); return; }
    setSaid(undefined); setB(m.budgetView(s, t));
  };
  return <Sheet title={E.budgetSheet} onClose={onClose} testid="budget-sheet">
    <label for="fld-budget" class="block text-base font-medium text-ink">{E.budgetAsk}</label>
    <p class="text-sm text-ink-muted">{E.budgetHint}</p>
    <div class="mt-2 flex flex-wrap items-center gap-2">
      <div class="relative"><span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xl text-ink-muted">₹</span>
        <input id="fld-budget" data-testid="budget-in" type="text" inputMode="decimal" autoComplete="off" value={t} aria-invalid={!!said} aria-describedby="budget-said"
          onInput={(e) => { setT((e.currentTarget as HTMLInputElement).value); setSaid(undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void see(); } }}
          class="min-h-12 w-48 rounded-control border border-edge bg-field pl-9 pr-3 text-xl font-semibold text-ink tabular-nums outline-none focus:border-focus focus:ring-2 focus:ring-focus" /></div>
      <button type="button" data-testid="budget-see" class={MAIN} onClick={() => void see()}>{E.budgetSee}</button>
    </div>
    <p id="budget-said" aria-live="polite" class={`mt-1 min-h-6 text-base ${said ? 'font-medium text-bad' : 'text-ink-muted'}`}>{said ?? (b ? b.line : '')}</p>
    {b && b.ways.length > 0 && <ul data-testid="budget-ways" class="mt-3 space-y-3">{b.ways.map((w) => {
      const on = taken?.way === w.way;
      return <li key={w.way} data-testid={`budget-way-${w.way}`} class="rounded-card bg-surface p-4">
        <p class="text-lg font-semibold text-ink">{w.title}</p>
        <p class="mt-0.5 text-sm text-ink-muted">{w.why}</p>
        <p class="mt-2 text-base text-ink tabular-nums"><span class="text-ink-muted line-through">{w.was}</span> → <span class="font-semibold">{w.becomes}</span></p>
        <button type="button" data-testid={`budget-take-${w.way}`} class={`${QUIET} -ml-3 mt-1`} disabled={!!taken && !on}
          onClick={() => { if (on) { change(taken!.before); setTaken(undefined); } else { setTaken({ before: s, way: w.way }); change(w.apply(s)); } }}>{on ? E.taken : E.take}</button>
      </li>;
    })}</ul>}
  </Sheet>;
}
