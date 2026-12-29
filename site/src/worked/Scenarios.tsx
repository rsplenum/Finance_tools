/**
 * Scenarios side by side (SUBS4; docs/rows/SUBS1.md feature 5, Rahul's "scenario modelling"), one part for every tool: up
 * to four ways to take the loan, each a few levers over the answers as typed, worked again in full by the tool's engine.
 * On top the one ladder of "If things go worse" (`Cases`): the case as typed and each scenario, its lowest year against the
 * benchmark, the one falling short in the warning colour. Under it a card a scenario with only what the ladder does not
 * say: what it changed (as typed, struck, then the scenario's), the instalment and the interest over the loan; its name opens
 * the sheet, to change it or take it out. Four columns on a desktop; on a phone a deck that swipes (docs/TWINS.md "Year strips that swipe"). Change opens
 * one sheet (`Sheet`), its reading live under the boxes, so the effect shows before it is kept. Every figure is the
 * engine's, handed in as words by the tool (`ScenariosView`).
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Mark } from '../dscr/Pictures';
import { focusBox, keypad } from '../fields';
import { Cases, type CaseLine } from './Cases';
import { MAIN, QUIET } from './parts';
import { Sheet } from './Sheet';
import { useCentred, useSwipe } from './swipe';
import { ID_SAID, idIn } from '../ids';
import { NAME_MOST, SCENARIOS_MOST, SIGNED_LEVERS, dropScenario, nameKept, newScenario, putScenario, scenarioName, type LeverBad, type LeverKey, type ScenarioText, type ScenarioView, type ScenariosView } from './scenarios';
import { rateWords } from '../rates';

export const SC = {
  title: 'Scenarios',
  lead: `Try the loan another way, up to ${SCENARIOS_MOST} side by side, each recalculated in full. Your answers stay as typed.`,
  add: 'Add a scenario',
  change: 'Change',
  remove: 'Remove',
  done: 'Done',
  name: 'Name',
  now: (t: string) => `As typed: ${t}`,
  meets: 'Meets',
  misses: 'Falls short',
  /** The card's verdict, naming what misses (O20's review of d7c1cd9: "Falls short" alone, when only assets to loan missed). */
  missesWhat: (what?: string) => (what ? `Falls short: ${what}` : 'Falls short'),
  needs: 'To read it:',
  fix: 'Needs a fix',
  /** The line on the bars for a scenario with a box to fix: which, so the row reads alone. */
  fixLine: (labels: string[]) => `Needs a fix${labels.length ? `: ${labels.join(', ')}` : ''}`,
  fixRead: (labels: string[]) => `Fix ${labels.join(' and ')} to read it.`,
  instalment: 'Instalment',
  interest: 'Total interest',
  typedWas: (t: string) => `as typed ${t}`,
  said: (v: ScenarioView) => `average ${v.average}${v.without ? ` without ${v.without}` : ''}${v.lowest?.fy ? `, lowest in ${v.lowest.fy}` : ''}${v.misses ? `; misses: ${v.misses}` : ''}`,
  key: (level: string) => `The line: ${level} for the lowest year. The large figure is each one's lowest year. A case marked ✕ falls short.`,
  full: `Four is the most side by side: remove one to add another.`,
  // A need said in a sentence of its own (the engine's check withholding the figures) is read as it is, never "this..".
  reading: (v: ScenarioView) => (v.needs.length ? (v.needs.every((n) => /\.$/.test(n)) ? v.needs.join(' ') : `${'To read it:'} ${v.needs.join('; ')}.`) : v.lowest
    ? `Lowest ${v.lowest.text}${v.lowest.fy ? ` in ${v.lowest.fy}` : ''}, average ${v.average}${v.without ? ` without ${v.without}` : ''}: ${v.meets ? 'meets the benchmark' : v.dscrMeets && v.misses ? `the DSCR meets the benchmark; misses: ${v.misses}` : `falls short of the benchmark${v.misses ? `; misses: ${v.misses}` : ''}`}.` : ''),
};

/** A scenario's line on the ladder; one with a box to fix keeps its place, with no bar and what to fix (O17's walk). */
export function lineOf(v: ScenarioView, own: boolean, labels: (b: LeverBad[]) => string[]): CaseLine | undefined {
  if (v.bad?.length || (v.needs.length && !own)) return { testid: `scenario-line-${v.id}`, label: v.name, said: SC.fixLine(labels(v.bad ?? [])), n: NaN, text: '', short: false, own, pending: true };
  if (!v.lowest || v.needs.length) return undefined;
  // The bar, the figure and the mark are the lowest year's, against its own line (O20's rule, review of d7c1cd9): red with
  // ✕ only when the lowest year misses; a case missing only something else (the average, the report's assets to loan)
  // keeps its bar and figure in ink, with the ✕ and the line under its name in the warning colour saying what it misses (O22).
  const short = v.lowMeets === false, other = v.meets === false && !short;
  return {
    testid: `scenario-line-${v.id}`, label: v.name, said: SC.said(v), n: v.lowest.n, text: v.lowest.text, short, own, ...(other ? { saidShort: true } : {}),
    ...(v.meets !== undefined ? { ...(other ? {} : { meets: v.meets }), verdict: v.meets ? 'meets' as const : 'misses' as const } : {}),
  };
}

export function Scenarios({ list, view, onChange, head = 'h2', quiet }: {
  list: ScenarioText[];
  /** The tool's reading of a list of scenarios: the case as typed and each one; undefined until the case has a verdict. */
  view: (list: ScenarioText[]) => ScenariosView | undefined;
  onChange: (next: ScenarioText[]) => void;
  head?: 'h2' | 'h3' | 'h4';
  /** Beside a page's one main button (the answer's next step): the way in is a quiet one. */
  quiet?: boolean;
}) {
  const v = useMemo(() => view(list), [list, view]);
  const [open, setOpen] = useState<ScenarioText>();
  const deck = useRef<HTMLDivElement>(null);
  const [centred] = useCentred(deck, list.length + 1);
  const toCard = (i: number) => {
    const el = deck.current, c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c || el.scrollWidth <= el.clientWidth + 2) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? 'auto' : 'smooth' });
  };
  const swipe = useSwipe((by) => toCard(Math.max(0, Math.min(list.length, centred + by))), true);
  if (!v) return null;
  // A card's title one level under the list's own only where the list sits under a group (the report's Try it, POL7).
  const H = head, big = head === 'h2', C = head === 'h4' ? 'h5' : 'h3';
  const labels = (b: LeverBad[]) => b.map((x) => v.levers.find((l) => l.key === x.key)?.label ?? x.key);
  const lines = [lineOf(v.typed, true, labels), ...v.rows.map((r) => lineOf(r, false, labels))].filter((x): x is CaseLine => !!x);
  const card = (r: ScenarioView) => {
    const sc = list.find((x) => x.id === r.id)!, fix = !!r.bad?.length || r.needs.length > 0;
    return <article key={r.id} data-testid={`scenario-${r.id}`} aria-labelledby={`scenario-${r.id}-h`} data-verdict={r.meets === undefined ? undefined : r.meets ? 'meets' : 'misses'}
      class="grid w-[85%] max-w-sm min-w-0 shrink-0 snap-center grid-cols-1 content-start gap-3 rounded-card border border-line bg-field p-4 lg:w-auto lg:max-w-none">
      <C id={`scenario-${r.id}-h`} class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sub font-semibold text-ink">
        {/* The name opens the sheet, where it is changed or taken out (REP1: "Change" and "Remove" stood on every card). */}
        <button type="button" data-testid={`scenario-change-${r.id}`} onClick={() => setOpen(sc)} class="min-h-6 min-w-0 cursor-pointer text-left underline decoration-line underline-offset-4 hover:decoration-current"><span class="line-clamp-2 break-words" title={r.name}>{r.name}</span><span class="sr-only">: {SC.change} or {SC.remove.toLowerCase()}</span></button>
        {fix && <span data-testid={`scenario-${r.id}-fix`} class="shrink-0 text-sm font-medium text-bad">{SC.fix}</span>}
        {/* The verdict names what misses; past the room it takes its own line under the name and wraps there. */}
        {r.meets !== undefined && <span data-testid={`scenario-${r.id}-verdict`} class={`flex min-w-0 items-start gap-1 text-sm font-medium ${r.meets ? 'text-good' : 'text-bad'}`}><span class="mt-0.5 flex"><Mark ok={r.meets} small /></span><span class="min-w-0">{r.meets ? SC.meets : SC.missesWhat(r.misses)}</span></span>}
      </C>
      {r.changes.length > 0 && <dl class="grid gap-1.5 text-base">{r.changes.map((c) => <div key={c.key} data-testid={`scenario-${r.id}-${c.key}`} class="flex flex-wrap items-baseline justify-between gap-x-3">
        <dt class="text-ink-muted">{c.label}</dt>
        {/* Each value whole, the new one wrapping under the old past the card's room (O20's review of d7c1cd9: "₹25,00,000"
            and "₹1,00,00,00,00,000" ran past the card's edge at 1440); a value wider than the card breaks as a last resort. */}
        <dd class="ml-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-1 text-right num [overflow-wrap:anywhere]">{c.was && <><span class="text-ink-muted line-through">{c.was}</span><span aria-hidden="true" class="text-ink-muted">→</span><span class="sr-only"> to </span></>}<span class="font-semibold text-ink">{c.now}</span></dd>
      </div>)}</dl>}
      {fix ? <ul data-testid={`scenario-${r.id}-needs`} class="grid gap-1 text-sm text-ink">
          {(r.bad ?? []).map((b) => <li key={b.key}><span class="font-medium">{labels([b])[0]}</span>: {b.said.replace(/^The /, 'the ')}</li>)}
          {r.needs.map((n) => <li key={n}>{rateWords(n)}</li>)}</ul>
        : r.instalment && <dl class="grid gap-1 border-t border-line/60 pt-3 text-sm">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3"><dt class="text-ink-muted">{SC.instalment}</dt><dd data-testid={`scenario-${r.id}-instalment`} class="ml-auto text-right num text-ink">{r.instalment}
            {v.typed.instalment && v.typed.instalment !== r.instalment && <span class="block text-xs text-ink-muted">{SC.typedWas(v.typed.instalment)}</span>}</dd></div>
          {r.interest && <div class="flex flex-wrap items-baseline justify-between gap-x-3"><dt class="text-ink-muted">{SC.interest}</dt><dd data-testid={`scenario-${r.id}-interest`} class="ml-auto text-right num text-ink">{r.interest}
            {v.typed.interest && v.typed.interest !== r.interest && <span class="block text-xs text-ink-muted">{SC.typedWas(v.typed.interest)}</span>}</dd></div>}
        </dl>}
    </article>;
  };
  return <section data-testid="scenarios" aria-labelledby="scenarios-title" class={big ? 'mt-16 sm:mt-20' : 'mt-8'}>
    <H id="scenarios-title" data-settle data-whole class={big ? 'text-title text-ink' : head === 'h4' ? 'text-sub text-ink' : 'text-base font-semibold text-ink'}>{SC.title}</H>
    <p class="mt-2 max-w-2xl text-base text-ink-muted">{SC.lead}</p>
    {v.rows.length > 0 && <Cases testid="scenario-ladder" large={big} level={v.level} lines={lines} keyText={v.levelText ? SC.key(v.levelText) : undefined} />}
    {v.rows.length > 0 && <div ref={deck} data-testid="scenario-deck" data-at={centred} {...swipe}
      class="relative -mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {v.rows.map(card)}
    </div>}
    {list.length < SCENARIOS_MOST
      ? <button type="button" data-testid="scenario-add" class={quiet ? `${QUIET}` : `${MAIN} mt-4`} onClick={() => setOpen(newScenario(list))}>{SC.add}</button>
      : <p class="mt-4 text-sm text-ink-muted">{SC.full}</p>}
    {open && <Edit key={open.id} sc={open} list={list} view={view} v={v} onClose={(kept) => {
      setOpen(undefined);
      if (kept) onChange(putScenario(list, kept));
    }} onRemove={() => { setOpen(undefined); onChange(dropScenario(list, open.id)); }} />}
  </section>;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** One scenario in a sheet: its name and each lever, the case as typed beside each box, and its reading as it is typed. */
function Edit({ sc, list, view, v, onClose, onRemove }: {
  sc: ScenarioText; list: ScenarioText[]; view: (list: ScenarioText[]) => ScenariosView | undefined; v: ScenariosView;
  onClose: (kept?: ScenarioText) => void; onRemove: () => void;
}) {
  const [d, setD] = useState(sc), first = useRef<HTMLInputElement>(null);
  const known = list.some((x) => x.id === sc.id), at = known ? list.findIndex((x) => x.id === sc.id) : list.length;
  // The name box refuses an ID number as every box of words does (IDS1, D-BIZ-39 point 7): said under it, never the
  // sheet's title, the card or the ladder, and dropped as it is kept. The English-letters check is the papers'; scenarios
  // are on the page only.
  const nameSaid = idIn(d.name) ? ID_SAID : undefined;
  useLayoutEffect(() => { focusBox(first.current); }, []);
  const read = useMemo(() => view(putScenario(list, d))?.rows.find((r) => r.id === d.id), [d, list, view]);
  const set = v.levers.some((l) => (d[l.key] ?? '').trim());
  // A box that cannot be read is marked once left, or on Done, or at once on a scenario kept with one; never while it
  // is first typed in, so a minus on its way to −10 is not called wrong (O17's walk, smooth-flow).
  const [left, setLeft] = useState<LeverKey[]>([]), [tried, setTried] = useState(() => !!v.rows.find((r) => r.id === sc.id)?.bad?.length);
  const badOf = (k: LeverKey) => read?.bad?.find((b) => b.key === k);
  const marked = (read?.bad ?? []).filter((b) => tried || left.includes(b.key));
  const saidOf = (k: LeverKey) => marked.find((b) => b.key === k);
  // Closing keeps what was typed: a new scenario only once one lever is set; an old one always; one with a box to fix is
  // kept marked on its card.
  const close = () => onClose(set || known ? { ...d, name: nameKept(d.name, sc, at) } : undefined);
  // Done waits for every box to read: it marks them and goes to the first.
  const done = () => {
    const b = read?.bad?.[0];
    if (!b) return close();
    setTried(true);
    // Once its words are under it, the first box to fix comes into view and takes the focus (O20's walk, 30-11-2026: the
    // sheet stayed at Done, the box out of sight, at 390×520 and 390×844).
    requestAnimationFrame(() => {
      const el = document.getElementById(`fld-sc-${b.key}`) as HTMLInputElement | null;
      const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      el?.closest('div')?.parentElement?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
      focusBox(el, { preventScroll: true });
    });
  };
  // A press on Done or Remove keeps the focus in the box being typed in: leaving it would mark it, the words under it
  // would push the button down between press and release, and the click would land beside it (the report at 390×844:
  // Done refused, the first press did nothing). Done then marks and moves the focus itself.
  const keep = (e: MouseEvent) => { const a = document.activeElement; if (a instanceof HTMLInputElement && a.id.startsWith('fld-sc-')) e.preventDefault(); };
  const fixLabels = marked.map((b) => v.levers.find((l) => l.key === b.key)?.label ?? b.key);
  const reading = !set || !read ? '' : read.bad?.length ? (fixLabels.length ? SC.fixRead(fixLabels) : '') : SC.reading(read);
  return <Sheet title={scenarioName(d, at)} onClose={close} testid="scenario-sheet">
    <div class="grid gap-4">
      {v.levers.map((l, i) => <div key={l.key}>
        <label for={`fld-sc-${l.key}`} class="block text-base font-medium text-ink">{l.label}</label>
        <p id={`fld-sc-${l.key}-hint`} class="text-sm text-ink-muted">{l.hint}{l.now ? `. ${SC.now(l.now)}` : ''}</p>
        <div class="relative mt-1">
          {l.unit === '₹' && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-lg text-ink-muted">₹</span>}
          <input id={`fld-sc-${l.key}`} data-testid={`sc-in-${l.key}`} ref={i === 0 ? first : undefined} type="text" inputMode={keypad(l.unit, SIGNED_LEVERS.includes(l.key) ? 'text' : 'decimal')} autoComplete="off"
            value={d[l.key] ?? ''} aria-invalid={saidOf(l.key) ? true : undefined} aria-describedby={`fld-sc-${l.key}-hint${saidOf(l.key) ? ` fld-sc-${l.key}-said` : ''}`}
            onInput={(e) => setD({ ...d, [l.key]: (e.currentTarget as HTMLInputElement).value })}
            onBlur={() => { if (!left.includes(l.key) && (d[l.key] ?? '').trim()) setLeft([...left, l.key]); }}
            class={`min-h-12 w-full rounded-control border ${saidOf(l.key) ? 'border-bad' : 'border-edge'} bg-field ${l.unit === '₹' ? 'pl-8' : 'pl-3'} ${l.unit && l.unit !== '₹' ? 'pr-20' : 'pr-3'} text-lg text-ink num outline-none focus:border-focus focus:ring-2 focus:ring-focus`} />
          {l.unit && l.unit !== '₹' && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-base text-ink-muted">{l.unit}</span>}
        </div>
        {saidOf(l.key) && <p id={`fld-sc-${l.key}-said`} data-testid={`fld-sc-${l.key}-said`} class="mt-1 text-sm text-bad">{cap(saidOf(l.key)!.said)}{/[.!?]$/.test(saidOf(l.key)!.said) ? '' : '.'}</p>}
      </div>)}
      <div>
        <label for="fld-sc-name" class="block text-base font-medium text-ink">{SC.name}</label>
        <input id="fld-sc-name" data-testid="sc-in-name" type="text" autoComplete="off" maxLength={NAME_MOST} value={d.name} onInput={(e) => setD({ ...d, name: (e.currentTarget as HTMLInputElement).value })}
          aria-invalid={nameSaid ? true : undefined} aria-describedby={nameSaid ? 'fld-sc-name-said' : undefined}
          class={`mt-1 min-h-12 w-full rounded-control border ${nameSaid ? 'border-bad' : 'border-edge'} bg-field px-3 text-lg text-ink outline-none focus:border-focus focus:ring-2 focus:ring-focus`} />
        {nameSaid && <p id="fld-sc-name-said" data-testid="fld-sc-name-said" aria-live="polite" class="mt-1 text-sm break-words text-bad">{nameSaid}</p>}
      </div>
      <p data-testid="scenario-reading" aria-live="polite" class={`min-h-6 text-base ${read?.needs.length || read?.bad?.length ? 'text-bad' : read?.meets === false ? 'font-medium text-bad' : 'font-medium text-ink'}`}>
        {reading}</p>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" data-testid="scenario-done" class={MAIN} onMouseDown={keep} onClick={done}>{SC.done}</button>
        {known && <button type="button" data-testid="scenario-sheet-remove" class={QUIET} onMouseDown={keep} onClick={onRemove}>{SC.remove}</button>}
      </div>
    </div>
  </Sheet>;
}
