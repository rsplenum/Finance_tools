/**
 * The estimate, made new (NEW4, docs/WORKED-PAGE.md §4 and §7): the same five parts as the DSCR. It opens empty on what
 * it answers and two ways in (EMPTY1): Simple asks the six questions one a screen (`worked/Ask.tsx`), then the reading
 * (the cost), the picture (where the money goes, section by section), the one next step (the estimate's files), Fit my
 * budget (the engine's whole options, engine/budget.ts, one tap to take and one to undo) and the answers as one sentence
 * of tappable figures. Professional is the full page of every room, item and rate (PlanEstimate), on the same answers.
 * Every figure is the engine's (engine/architect.ts, through plan-model.ts); never "architect" on a screen (rule 21).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Ask, type AskQuestion } from '../worked/Ask';
import { Example, AmountBars } from '../worked/Example';
import { FactLine, Fold, MAIN, QUIET, Reading, openFold, type FactShown } from '../worked/parts';
import { Sheet } from '../worked/Sheet';
import { useHomeCase, useKept } from '../fields';
import { inr } from '../../../engine/util';
import { E } from './worked-words';
import { ESTIMATE_HOME } from './home-case';
import { PlanEstimate, PlanDownload, type EstimateExample } from './PlanEstimate';
import {
  BHK_CHOICES, CITY_CHOICES, EMPTY_PLAN, HOME_CHOICES, LEVEL_CHOICES, LEVEL_NAMES, PART_CHOICES, WORK_CHOICES, areaLabel, builds, floorsQuestion, plainOf,
  withBhk, withKind, withLevel, withPart, type PlanState,
} from './plan-state';
import { previewOf, useWork } from './plan-work';
import type { BudgetView } from './budget-view';
import type { Bhk, Level, WorkKind } from '../../../engine/architect';

type Id = 'work' | 'floors' | 'home' | 'city' | 'area' | 'bhk' | 'level';
type View = { at: 'intro' } | { at: 'ask'; i: number; single?: boolean } | { at: 'report' } | { at: 'pro' };

/** The six questions in the order asked: a new house or an extension asks its floors where others ask flat or house. */
const walkOf = (s: PlanState): Id[] => ['work', builds(s.kind) ? 'floors' : 'home', 'city', 'area', 'bhk', 'level'];
const NOUN: Record<WorkKind, string> = { build: 'new house', extend: 'extension', renovate: 'renovation', interiors: 'interiors' };
const PART_NOUN: Record<string, string> = { kitchen: 'kitchen renovation', bathrooms: 'bathrooms renovation', paint: 'repainting' };
const nounOf = (s: PlanState) => (s.kind === 'renovate' && s.part ? PART_NOUN[s.part] ?? 'renovation' : s.kind ? NOUN[s.kind] : '');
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
function factsOf(s: PlanState, example: boolean): FactShown[] {
  const kind = example ? 'example' : 'ink';
  const f = (id: Id, text: string, before = '', after = ''): FactShown => ({ id, kind, text, before, after, spoken: `${text}${example ? ', the example’s' : ''}. Change` });
  const area = plainOf(s.area), areaText = typeof area === 'number' ? `${inr(area)} ${unitWord(s)}` : s.area;
  const floors = builds(s.kind) ? floorsQuestion(s.kind).options.find((o) => o.value === String(s.floors))?.label ?? '' : '';
  return [
    f('level', LEVEL_NAMES[(s.level ?? 1) - 1], 'A '),
    f('work', nounOf(s), ' '),
    f('bhk', BHK_CHOICES.find((b) => b.value === s.bhk)?.label ?? '', builds(s.kind) ? ', ' : ' of a '),
    builds(s.kind) ? f('floors', floors, ', ') : f('home', (s.home ?? '').toLowerCase(), ' '),
    f('area', areaText, builds(s.kind) ? ', ' : ' of ', builds(s.kind) ? ' built up,' : ''),
    f('city', cityName(s.city), ' in ', '.'),
  ];
}

let budgetLoad: Promise<typeof import('./budget-view')> | undefined;

export function EstimateWorked({ example }: { example?: EstimateExample }) {
  const [s, setS] = useState<PlanState>(EMPTY_PLAN);
  const [view, setView] = useState<View>({ at: 'intro' });
  const [past, setPast] = useState<PlanState[]>([]);
  const [cleared, setCleared] = useState<{ s: PlanState; example: boolean }>();
  const [isExample, setExample] = useState(false);
  const home = useHomeCase((x: PlanState) => { setS(x); setExample(true); setView({ at: 'report' }); }, () => ESTIMATE_HOME);
  useKept('plan', s, setS, EMPTY_PLAN);
  const work = useWork(), p = useMemo(() => previewOf(s, work), [s, work]), v = p.view;
  // A draft kept for the tab, whole: it opens on its reading, never on the questions again.
  const woke = useRef(false);
  useEffect(() => {
    if (woke.current || view.at !== 'intro' || home) return;
    // Whole, on its reading; partly answered, on the full page where every answer shows in its box.
    if (JSON.stringify(s) !== JSON.stringify(EMPTY_PLAN)) { woke.current = true; setView({ at: p.needs.length ? 'pro' : 'report' }); }
  }, [s, p.needs.length]);
  const change = (next: PlanState) => { if (next === s) return; setPast((x) => [...x.slice(-19), s]); setS(next); setExample(false); };
  const walk = walkOf(s);

  if (view.at === 'ask') {
    const id = walk[Math.min(view.i, walk.length - 1)];
    const back = () => (view.single ? setView({ at: 'report' }) : view.i === 0 ? setView({ at: 'intro' }) : setView({ at: 'ask', i: view.i - 1 }));
    const onAnswer = (t: string) => {
      const next = answerOf(s, id, t);
      change(next);
      const left = walkOf(next);
      if (view.single) setView({ at: 'report' }); else if (view.i >= left.length - 1) { setPast([]); setView({ at: 'report' }); } else setView({ at: 'ask', i: view.i + 1 });
    };
    return <Ask q={questionOf(s, id)} at={view.i + 1} of={walk.length} single={view.single} words={E.ask} onBack={back}
      problem={(t) => (id === 'area' ? (typeof plainOf(t) === 'number' && (plainOf(t) as number) > 0 ? undefined : E.areaBad) : t ? undefined : ' ')}
      reads={(t) => { const n = plainOf(t); return id === 'area' && typeof n === 'number' && t.replace(/[\s,]/g, '') !== String(n) ? `${inr(n)} ${unitWord(s)}` : undefined; }}
      onAnswer={onAnswer} />;
  }

  const begin = (pro: boolean) => {
    setCleared(undefined);
    if (pro) { setView({ at: 'pro' }); return; }
    // An answer missing opens its question; all six given open the reading.
    const first = walk.findIndex((id) => questionOf(s, id).value === '');
    setView(first < 0 && !p.needs.length ? { at: 'report' } : { at: 'ask', i: Math.max(0, first) });
  };
  const seeExample = () => { setPast((x) => [...x, s]); setS(ESTIMATE_HOME); setExample(true); setView({ at: 'report' }); };
  const startOver = () => { setCleared({ s, example: isExample }); setPast([]); setS(EMPTY_PLAN); setExample(false); setView({ at: 'intro' }); };
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setS(last); };
  const way = 'flex min-h-12 w-full flex-col items-start rounded-card px-5 py-4 text-left';

  if (view.at === 'intro') {
    return <section data-testid="intro" aria-labelledby="est-title" class="relative isolate pb-16 pt-6 sm:py-10">
      <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-x-16">
        <div class="flex min-h-[56svh] flex-col justify-center sm:min-h-0">
          <h1 id="est-title" data-settle data-whole class="max-w-[14ch] text-hero text-ink text-balance">{E.title}</h1>
          <p data-testid="intro-lead" class="mt-5 max-w-[34rem] text-lg text-ink-muted text-pretty sm:text-xl">{E.lead}</p>
          <div role="group" aria-label="How to start" class="mt-9 grid max-w-[44rem] gap-3 sm:grid-cols-2">
            <button type="button" data-testid="start" class={`${way} bg-ink text-canvas hover:bg-ink/85`} onClick={() => begin(false)}>
              <span class="text-lg font-semibold">{E.simple}</span><span class="mt-0.5 text-base">{E.simpleLine(6)}</span></button>
            <button type="button" data-testid="start-pro" class={`${way} border border-line bg-surface text-ink hover:bg-ink/6`} onClick={() => begin(true)}>
              <span class="text-lg font-semibold">{E.pro}</span><span class="mt-0.5 text-base text-ink-muted">{E.proLine}</span></button>
          </div>
          {cleared && <p role="status" class="mt-6 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{E.overDone}
            <button type="button" data-testid="pl-clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setS(cleared.s); setExample(cleared.example); setCleared(undefined); setView({ at: 'report' }); }}>{E.undo}</button></p>}
        </div>
        {example && <Example id="pl" kind={E.exampleKind} title={example.title} action={E.example} onSee={seeExample} testid="pl-example" class="mt-12 lg:mt-0">
          <AmountBars unit="₹ lakh" grow rows={example.strip.map((x) => ({ key: String(x.level), label: x.name, n: x.n, text: x.total, main: x.current }))} />
          <p class="mt-3 text-sm text-ink-muted">{example.line}</p>
        </Example>}
      </div>
      <p data-testid="kept-line" class="mt-10 text-sm text-ink-muted">{E.kept}</p>
    </section>;
  }

  const bar = <div class="flex flex-wrap items-center justify-between gap-2">
    <div role="tablist" aria-label="How to see it" class="inline-flex rounded-full bg-ink/6 p-1">
      {(['report', 'pro'] as const).map((at) => <button key={at} type="button" role="tab" aria-selected={view.at === at} data-testid={`mode-${at}`}
        class={`min-h-10 rounded-full px-4 text-base ${view.at === at ? 'bg-canvas font-semibold text-ink shadow-sm' : 'text-ink-muted'}`}
        onClick={() => (at === 'report' && p.needs.length ? begin(false) : setView({ at }))}>{at === 'report' ? E.simple : E.pro}</button>)}
    </div>
    <div class="flex items-center">
      {past.length > 0 && <button type="button" data-testid="undo" class={QUIET} onClick={undo}>{E.undo}</button>}
      <button type="button" data-testid="pl-clear" class={QUIET} onClick={startOver}>{E.over}</button>
    </div>
  </div>;

  if (view.at === 'pro') {
    return <div data-testid="pro">{bar}<div class="mt-6"><PlanEstimate state={s} onState={(f) => { setExample(false); setS(f); }} /></div></div>;
  }

  return <div data-testid="report">
    {bar}
    {isExample && <p data-testid="example-case" class="mt-4 text-base text-ink-muted"><span class="mr-1.5 inline-flex items-center rounded-full bg-warn-tint px-2 py-0.5 text-sm font-semibold text-warn">{E.example1}</span>{home ? <span data-testid="home-case">{E.exampleMark}</span> : E.exampleMark}</p>}
    {!v ? <p data-testid="reading-wait" role="status" class="mt-8 text-lg text-ink-muted">{p.blocked ?? E.wait}</p> : <Report s={s} v={v} p={p} isExample={isExample}
      ask={(id) => setView({ at: 'ask', i: Math.max(0, walkOf(s).indexOf(id as Id)), single: true })} change={change} toPro={() => setView({ at: 'pro' })}
      yours={() => { setExample(false); setView({ at: 'ask', i: 0 }); }} />}
  </div>;
}

type Preview = ReturnType<typeof previewOf>;
type PlanView = NonNullable<Preview['view']>;

function Report({ s, v, p, isExample, ask, change, toPro, yours }: {
  s: PlanState; v: PlanView; p: Preview; isExample: boolean; ask: (id: string) => void; change: (s: PlanState) => void; toPro: () => void; yours: () => void;
}) {
  const [budget, setBudget] = useState(false);
  const rows = [...v.bar].sort((a, b) => b.n - a.n).map((b) => ({ key: b.id, label: b.name, n: b.n, text: inr(b.n / 1e5, 2) }));
  return <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-x-16">
    <div>
      <div class="mt-6">
        <Reading state="carries" pencil={isExample} text={<>{`${E.reading(`A ${v.level} ${nounOf(s)}`, '')[0]}`}<span data-testid="reading-total" class="whitespace-nowrap">{v.headline}</span></>}
          banker={E.perSqft(v.perSqft, v.perName.toLowerCase())} />
        <p data-testid="est-rates" class="mt-1 text-sm text-ink-muted">{v.ratesLine}</p>
      </div>
      <figure data-testid="est-picture" class="mt-8">
        <figcaption class="mb-3 flex items-baseline justify-between gap-3"><span class="font-heading text-lg font-semibold text-ink">{E.picture}</span></figcaption>
        <AmountBars unit="₹ lakh" rows={rows} />
      </figure>
    </div>
    <div class="mt-8 lg:mt-6">
      <div class="flex flex-wrap items-center gap-2">
        {isExample
          ? <button type="button" data-testid="yours" class={MAIN} onClick={yours}>{E.yours}</button>
          : <button type="button" data-testid="to-download" class={MAIN} onClick={() => openFold('est-download')}>{E.download}</button>}
        <button type="button" data-testid="budget" class={QUIET} onClick={() => setBudget(true)}>{E.budget}</button>
      </div>
      <div class="mt-8"><FactLine facts={factsOf(s, isExample)} label={E.facts} onTap={ask} /></div>
      <div class="mt-2 -ml-3"><button type="button" data-testid="to-pro" class={QUIET} onClick={toPro}>{E.every}</button></div>
    </div>
    <div class="mt-10 lg:col-span-2">
      <Fold id="est-assumed" title={E.assumed} sub={E.assumedSub}>
        <ul class="space-y-3">{v.assumed.map((a) => <li key={a.what} class="text-base text-ink"><span class="font-semibold">{a.what}:</span> {a.shown}
          <span class="block text-sm text-ink-muted">{a.why}</span></li>)}</ul>
      </Fold>
      <Fold id="est-download" title={E.download}><PlanDownload s={s} p={p} update={(f) => change(f(s))} bare /></Fold>
    </div>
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
