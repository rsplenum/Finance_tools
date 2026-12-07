/**
 * The estimate as one form (MODE4b; Rahul, ledger UX-24 and UX-26, the DSCR the pattern): four heads under the shared
 * rail from the first screen, the cost beside them. Simple shows the six questions as the only boxes; Professional shows
 * every assumption the estimate makes too, each a real box holding the engine's assumption from the first answer
 * (engine/data/architect.json, through `assumedSoFar`) until typed over, then "Yours" with Put it back. The pill turns the
 * view in place and never an answer. The plan is drawn under The rooms in both views (UX-26.3: never behind a menu).
 * Beside the form, the verdict and nothing else (UX-26.1): the cost and its rate, how much work and how good as columns to
 * switch, what can change the decision, and the two next steps. Below, the papers. Every figure is the engine's
 * (engine/architect.ts, through plan-model.ts); never "architect" on a screen (rule 21).
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import { MAIN, QUIET, Reading } from '../worked/parts';
import { chars } from '../worked/answer/Headline';
import { Sheet } from '../worked/Sheet';
import { afterDraw, AssumedList, BUTTON, Choice, FILLED, goTo, LINK_BUTTON, useKept } from '../fields';
import { still } from '../Paper';
import { Drawn } from './Drawn';
import { E } from './worked-words';
import { ExampleBand, ExampleHint, ExampleLink, ExampleScope, caseIn, entryOf, libraryOf, useExample } from '../LoadExample';
import { ESTIMATE_EXAMPLES } from './examples';
import { Compare, ExtentColumns, Flags, HomeBoxes, LevelColumns, Notes, PlanDownload, Question, Rooms, Sections, Stages, askedIn, assumedRows, toTyped, type AskId } from './PlanEstimate';
import { EMPTY_PLAN, builds, plainOf, withExtent, withLevel, type PlanState } from './plan-state';
import { previewOf, useWork } from './plan-work';
import { sharePlan } from './shared';
import type { BudgetView } from './budget-view';
import type { PlanView } from './plan-model';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { useProWay } from '../worked/ProFields';
import { FlowMark, type Flow } from '../worked/Flow';
import { Rail } from '../worked/Rail';
import { MoreLine, ProSlot, keepPlace, type More } from '../worked/Assumed';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import type { WorkKind } from '../../../engine/architect';

/** The cases to load (UX-8.5): the Pune flat first, then flats and houses of each size and level (examples.ts). */
const LIB = libraryOf(ESTIMATE_EXAMPLES);
const NEXT = FILLED.replace('sm:min-h-0', '');

type HeadId = 'work' | 'home' | 'finish' | 'rooms';
/** The heads in order: the level before the rooms, so the plan stands drawn when the reader reaches it. */
/** The columns' unit, said once over the first row (the headline may read in crore). */
const UNIT = <span class="font-normal text-ink-muted">₹ lakh</span>;
const HEADS: HeadId[] = ['work', 'home', 'finish', 'rooms'];
const LAST: HeadId = 'rooms';
/** The six questions under their heads: a new house or an extension asks its floors where others ask flat or house. */
const asksOf = (s: PlanState, h: HeadId): AskId[] =>
  h === 'work' ? ['work', 'city'] : h === 'home' ? [builds(s.kind) ? 'floors' : 'home', 'area', 'bhk'] : h === 'finish' ? ['level'] : [];
const given = (s: PlanState, id: AskId): boolean => {
  switch (id) {
    case 'work': return !!s.kind;
    case 'floors': return !!s.floors;
    case 'home': return !!s.home;
    case 'city': return !!s.city;
    case 'area': { const n = plainOf(s.area); return typeof n === 'number' && n > 0; }
    case 'bhk': return !!s.bhk;
    case 'level': return !!s.level;
  }
};
const headOf = (id: AskId): HeadId => (id === 'work' || id === 'city' ? 'work' : id === 'level' ? 'finish' : 'home');
const BOX: Record<AskId, string> = { work: 'fld-work', floors: 'fld-floors', home: 'fld-home', city: 'fld-city', area: 'fld-carpet', bhk: 'fld-bhk', level: 'fld-level' };

const NOUN: Record<WorkKind, string> = { build: 'new house', extend: 'extension', renovate: 'renovation', interiors: 'interiors' };
const PART_NOUN: Record<string, string> = { kitchen: 'kitchen renovation', bathrooms: 'bathrooms renovation', paint: 'repainting' };
const nounOf = (s: PlanState) => (s.kind === 'renovate' && s.part ? PART_NOUN[s.part] ?? 'renovation' : s.kind ? NOUN[s.kind] : '');
/** "A Premium renovation", but "Premium interiors": interiors take no article. */
const what = (s: PlanState, level: string) => `${s.kind === 'interiors' && !s.part ? '' : 'A '}${level} ${nounOf(s)}`;

/** What each head holds beyond Simple's questions, by the engine's assumption it holds: as assumed, or the reader's. */
const MORE: Record<HeadId, string[]> = { work: [], home: ['Ceiling height', 'The plot', 'Water'], finish: ['Sections'], rooms: ['Rooms'] };

let budgetLoad: Promise<typeof import('./budget-view')> | undefined;

export function EstimateWorked() {
  const [own, setOwn] = useState<PlanState>(EMPTY_PLAN);
  const [head, setHead] = useState<HeadId>('work');
  const [past, setPast] = useState<PlanState[]>([]);
  const [cleared, setCleared] = useState<{ s: PlanState }>();
  const [budget, setBudget] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // The worked example (EXAMPLE1): loaded on a tap, a case of its own the page reads and changes while it is loaded; the
  // owner's own answers and their kept draft wait untouched, and Clear puts the page back as it was, undo alike.
  // Loaded, every answer is in: it opens on the last head with the cost in view (UX-29.2, as the DSCR goes to its answer);
  // Clear puts back the head the reader was on.
  const ex = useExample<PlanState, { past: PlanState[]; cleared?: { s: PlanState }; head: HeadId }>(own, setOwn, {
    make: (id) => entryOf(ESTIMATE_EXAMPLES, id).make(),
    snap: () => ({ past, cleared, head }),
    restore: (x) => { setPast(x.past); setCleared(x.cleared); setHead(x.head); },
    enter: () => { setPast([]); setCleared(undefined); setHead(LAST); toVerdict(); },
    blank: (x) => JSON.stringify(x) === JSON.stringify(EMPTY_PLAN),
    home: () => { setPast([]); setCleared(undefined); setHead('work'); },
  });
  const s = ex.s, setS = ex.set;
  useKept('plan', own, setOwn, EMPTY_PLAN);
  const [pro, setPro] = useProWay('estimate');
  const work = useWork(), p = useMemo(() => previewOf(s, work), [s, work]), v = p.view;
  // A worked example is never offered to the typed quotation as the owner's plan.
  if (!ex.on) sharePlan(s, { first: p.needs.map(askedIn).find(Boolean), left: p.needs.length });

  // Every change is one step Undo takes back, Professional's edits too (they come as updaters, one or more a tap).
  const latest = useRef(s); latest.current = s;
  const record = (f: (x: PlanState) => PlanState) => {
    const prev = latest.current, next = f(prev);
    if (next === prev || JSON.stringify({ ...next, change: null }) === JSON.stringify({ ...prev, change: null })) return;
    latest.current = next; setPast((x) => [...x.slice(-19), prev]); setS(next);
  };
  const change = (next: PlanState) => record(() => next);
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setS(last); };
  const startOver = () => { setCleared({ s }); setPast([]); setS(EMPTY_PLAN); setHead('work'); };

  // The heads: one open at a time; the rail, Back and Next, and a missing answer's chip open a head.
  const goHead = (id: HeadId) => {
    setHead(id);
    afterDraw(() => {
      const line = root.current?.querySelector('[data-steps]');
      if (line && line.getBoundingClientRect().top < 0) line.scrollIntoView();
      document.getElementById(`step-${id}-h`)?.focus({ preventScroll: true });
    });
  };
  // The papers are the last head's, at the end of the form (UX-29.1): the verdict's Download opens that head first.
  const toPapers = () => { setHead(LAST); afterDraw(() => goTo('est-download')(new Event('click'))); };
  const toVerdict = () => afterDraw(() => root.current?.querySelector('.ans-side')?.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }));
  const goAsk = (id: AskId) => { setHead(headOf(id)); afterDraw(() => goTo(BOX[id])(new Event('click'))); };
  // The view turned in place (UX-24.5): what is in sight stays where it is.
  const toWay = (on: boolean) => keepPlace(root.current, () => setPro(on));

  const missing = HEADS.flatMap((h) => asksOf(s, h)).filter((id) => !given(s, id));
  const flow: Flow = { tool: 'estimate', at: v ? 'answer' : 'form', way: pro ? 'pro' : 'simple', left: p.needs.length };
  const why = (w: string) => (v?.assumed.find((a) => a.what === w) ?? p.early?.find((a) => a.what === w))?.reason;
  const moreOf = (h: HeadId): More => {
    const names = MORE[h].filter((w) => (v ? v.assumed : p.early ?? []).some((a) => a.what === w));
    const some = (o: object) => Object.keys(o).length > 0;
    const mine = (w: string) => (w === 'Ceiling height' ? !!s.height.trim() : w === 'The plot' ? !!v?.plot?.own : w === 'Water' ? s.sewer
      : w === 'Sections' ? some(s.sections) || some(s.sliders) || some(s.items)
      : some(s.rooms) || some(s.roomLevels) || some(s.roomWords) || !!s.baths || s.balcony === false || !!s.extras?.length);
    const yours = names.filter(mine).length;
    return { assumed: names.length - yours, yours, optional: 0 };
  };

  // Professional's box for how much work (UX-26.2): the kind's usual tier until another is taken.
  const tiers = v?.extent ?? [], usual = tiers[2], tier = tiers.find((x) => x.current);
  const extentBox = v && usual && <div class="mt-8"><ProSlot id="pl-extent" mine={tier?.id !== usual.id} reason={E.extentWhy} onBack={() => change(withExtent(s, usual.id))}>
    <Choice name="fld-extent" legend={E.extentAsk} options={tiers.map((x) => ({ value: x.id, label: x.name, hint: x.means }))} value={tier?.id}
      onChange={(id) => change(withExtent(s, id))} />
  </ProSlot></div>;

  const boxes = (h: HeadId) => asksOf(s, h).map((id) => <div key={id}>
    <Question id={id} s={s} update={record} toLevel={(l) => change(withLevel(s, l))} />
    {ex.on && <ExampleHint id={id} class="mt-1" />}
  </div>);
  const section = (h: HeadId) => <section key={h} data-step={h} hidden={head !== h} aria-labelledby={`step-${h}-h`} class="@container">
    <h2 id={`step-${h}-h`} tabIndex={-1} class="text-lg font-semibold text-ink outline-none new:text-title new:font-medium">{E.heads[h]}</h2>
    <MoreLine pre={`est-${h}`} more={moreOf(h)} pro={pro} onTurn={() => toWay(!pro)} />
    {boxes(h)}
    {h === 'home' && pro && <HomeBoxes s={s} v={v} update={record} why={why} />}
    {h === 'finish' && pro && v && <>
      {extentBox}
      <Sections s={s} v={v} update={record} />
      <Compare v={v} />
      {v.stages && <Stages v={v} />}
      <Notes v={v} />
      <p data-testid="pl-rates" class="mt-6 text-sm text-ink-muted">{v.ratesLine}</p>
    </>}
    {h === 'rooms' && (v ? <>
      <Drawn v={v.drawn} rows={assumedRows(v)} testid="est-drawn" part={v.partWhat} />
      {pro && <div class="mt-10"><Rooms s={s} v={v} update={record} /></div>}
    </> : <div data-testid="est-early" class="mt-4">
      <p class="text-base text-ink-muted">{E.planLater}</p>
      {p.early && p.early.length > 0 && <>
        <h3 class="mt-6 text-base font-semibold text-ink">{E.early}</h3>
        <AssumedList rows={p.early.map((a, i) => ({ id: String(i), what: a.what, value: a.brief, reason: a.reason }))} row="est-early-" />
      </>}
    </div>)}
  </section>;
  const at = HEADS.indexOf(head), prev = HEADS[at - 1], ahead = HEADS[at + 1];
  const leftIn = (h: HeadId) => asksOf(s, h).filter((id) => !given(s, id)).length;

  // The verdict (UX-26.1): the cost and its rate; how much work and how good, each a column to take; what can change the
  // decision; the papers and Fit my budget. Before the six answers, what is still needed, each a chip to its box.
  const side = v ? <div data-testid="est-verdict">
    <Reading q={E.asked} state="carries" pencil={false} text={<>{E.reading(what(s, v.level), '')[0]}<b data-testid="reading-total" style={chars(v.headline)}>{v.headline}</b></>}
      banker={E.perSqft(v.perSqft, v.perName.toLowerCase())} />
    {v.extent.length > 0 && <div data-testid="est-extent" class="mt-6"><h3 class="flex justify-between gap-3 text-sm font-semibold text-ink">{E.extent}{UNIT}</h3><ExtentColumns tiers={v.extent} pick={(id) => change(withExtent(s, id))} /></div>}
    <div data-testid="est-levels" class="mt-5"><h3 class="flex justify-between gap-3 text-sm font-semibold text-ink">{E.levels}{v.extent.length ? null : UNIT}</h3><LevelColumns strip={v.strip} pick={(l) => change(withLevel(s, l))} /></div>
    <Flags v={v} />
    <div class="mt-6 flex flex-wrap items-center gap-2">
      <button type="button" data-testid="to-download" class={MAIN} onClick={toPapers}>{E.download}</button>
      <button type="button" data-testid="budget" class={QUIET} onClick={() => setBudget(true)}>{E.budget}</button>
    </div>
  </div> : <div data-testid="est-verdict">
    <Reading q={E.asked} state="wait" pencil={false} text={p.blocked ?? (p.working || !missing.length ? E.wait : questionsLeft(missing.length))} />
    {!p.blocked && missing.length > 0 && <div class="mt-3">
      <p class="text-sm text-ink-muted">{E.still}</p>
      <ul class="mt-1.5 flex flex-wrap gap-2">{missing.map((id) => <li key={id}>
        <button type="button" data-testid={`est-need-${id}`} class="min-h-11 rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => goAsk(id)}>{E.named[id]}</button>
      </li>)}</ul>
    </div>}
  </div>;

  return <ExampleScope c={caseIn(LIB, ex.id)} on={ex.on}><div ref={root} data-testid="report" data-across data-mode={pro ? 'pro' : 'simple'} data-example={ex.on || undefined} class="pb-6">
    <FlowMark f={flow} />
    {ex.on && <ExampleBand key="example" onClear={ex.clear} lib={LIB} onLoad={ex.load} />}
    <ModeRow><ModeSwitch ways={[['simple', E.simple], ['pro', E.pro]]} at={pro ? 'pro' : 'simple'} label={E.modes} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    <h1 id="est-title" tabIndex={-1} class="mt-1 text-section text-ink outline-none">{E.title}</h1>
    <p data-testid="intro-lead" class="mt-2 max-w-prose text-sm text-ink-muted text-pretty">{E.lead}</p>
    <p data-testid="kept-line" class="mt-1 max-w-prose text-sm text-ink-muted text-pretty">{E.kept}</p>
    {!ex.on && <ExampleLink lib={LIB} onLoad={ex.load} class="mt-4" />}
    {cleared && <p role="status" class="mt-4 flex flex-wrap items-center gap-x-2 text-base text-ink-muted">{E.overDone}
      <button type="button" data-testid="pl-clear-undo" class={`${QUIET} -ml-1`} onClick={() => { setS(cleared.s); setCleared(undefined); }}>{E.undo}</button></p>}
    {(past.length > 0 || (!ex.on && JSON.stringify(s) !== JSON.stringify(EMPTY_PLAN))) && <nav aria-label="Your answers" class="mt-2 -ml-3 flex flex-wrap items-center">
      {past.length > 0 && <button type="button" data-testid="undo" class={QUIET} onClick={undo}>{E.undo}</button>}
      {!ex.on && <button type="button" data-testid="pl-clear" class={QUIET} onClick={startOver}>{E.over}</button>}
    </nav>}
    <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12">
      <div class="min-w-0">
        <p data-testid="est-left" aria-live="polite" class="mt-5 text-sm font-medium text-ink">{missing.length ? questionsLeft(missing.length) : ALL_ANSWERED}</p>
        <Rail heads={HEADS.map((h) => ({ id: h, name: E.short[h], left: leftIn(h), done: h === 'rooms' ? !!v : !leftIn(h) }))}
          at={at} onGo={(i) => goHead(HEADS[i])} label={E.form.rail} tid={(id) => `est-head-${id}`} words={{ step: E.form.step, done: E.form.done, left: E.form.left }} />
        <div id="six-questions" class="mt-6">{HEADS.map(section)}</div>
        <div class="mt-10 flex items-center gap-2">
          {prev && <button type="button" data-testid="est-back" class={BUTTON} onClick={() => goHead(prev)}>{E.form.back}</button>}
          {ahead ? <button type="button" data-testid="est-next" class={`ml-auto ${NEXT}`} onClick={() => goHead(ahead)}>{E.form.next}<span class="max-sm:sr-only">: {E.short[ahead]}</span></button>
            : <button type="button" data-testid="est-next" class={`ml-auto ${NEXT}`} onClick={goTo('est-download')}>{E.form.papers}</button>}
        </div>
        {/* What changed (A8): the last change and what it did to the cost, at the foot of the form while it is in sight, so a
            change deep in a head shows its effect beside it on a phone; said aloud as it comes, and undone in one tap. */}
        {v && <div class={`sticky bottom-0 z-10 -mx-4 mt-6 flex items-center gap-2 border-t border-line bg-canvas px-4 py-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 ${v.change ? '' : 'sr-only'}`}>
          <p data-testid="pl-what-changed" aria-live="polite" class="min-w-0 flex-1 line-clamp-2 text-sm text-ink">{v.change && <>
            <span class="font-medium">{v.change.text}</span>{v.change.items && <span class="text-ink-muted"> · {v.change.items}</span>}
          </>}</p>
          {v.change && past.length > 0 && <button type="button" data-testid="pl-change-undo" class={`shrink-0 ${BUTTON}`} onClick={undo}>{E.undo}</button>}
        </div>}
      </div>
      <div data-under-bar class="ans-side mt-12 scroll-mt-14 [--under-gap:1rem] lg:sticky lg:mt-0 lg:max-h-[calc(100svh-var(--bar-h,4.25rem)-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">{side}</div>
    </div>
    {v && head === LAST && <section id="est-download" aria-labelledby="est-download-h" class="mt-14 border-t border-line pt-6">
      <h2 id="est-download-h" class="font-heading text-xl font-semibold text-ink">{E.downloadTitle}</h2>
      <PlanDownload s={s} p={p} update={record} bare />
      <p class="mt-6"><a href="#typed-path" data-testid="pl-to-typed" class={LINK_BUTTON} onClick={toTyped}>{E.typed}</a></p>
    </section>}
    {budget && v && <Budget s={s} onClose={() => setBudget(false)} change={change} />}
  </div></ExampleScope>;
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

export type { PlanView };
