/**
 * The planning estimate (E1, E3, V1, L1): six questions, then the estimate worked out as an architect would, short by default
 * and deeper by tapping. The answer: the total and the level's range by its choices under it, the cost a sq ft with the
 * rates' line, the five levels (Compare and a new
 * house's stages closed under them), each section as one line with its amount, and the flags that can change the
 * decision, largest first. One tap away, each with its count: a section's switch, slider and items; the other things to
 * check; what the estimate assumes; the rooms (the bar of shares; rooms added or taken out; each one's size by a word or
 * typed, and its own level). Two taps: an item's drawer (the choices at the line's level, then each other level's and the
 * family's items at no level, each one tap away; brands, and how the line was worked out, with its sources). Then the
 * planning estimate to download; the bar at the bottom says what the
 * last change did. Figures: engine/architect.ts only, via plan-model.ts.
 */
import { questionsLeft } from '../verdict';
import type { PlanSheet } from '../doc/plan-sheet';
import { Fragment } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { autofill, afterDraw, answerRule, BAR_ARROW, BUTTON, Choice, Counter, docLink, FILLED, Folded, goTo, HINT, How, LABEL, Section, SelectField, SourceNote, STATE, TextField, Tick, SEE, seeOr, useAnswerPlace, InAppNote, useKept, KeptLine, useStart, StartLine, LINK_BUTTON, type AssumedRow } from '../fields';
import { ProSlot } from '../worked/Assumed';
import { CraftBar, LevelMini } from './Craft';
import { W } from './words';
import { Headline, chars } from '../worked/answer/Headline';
import { plain, SHARED, beyond, fault, misread } from '../words';
import { boxSaid } from '../ids';
import { BRAND_NOTICE } from '../site';
import { isoDate, save, type FileKind } from '../download';
import { Downloads, useFirm } from '../Downloads';
import { planHeld } from '../account/plan';
import { unmarked } from '../doc/firm';
import { Stack, previewStackDoc } from '../worked/Stack';
import { useExampleOn } from '../LoadExample';
import { sharePlan } from './shared';
import { billDoc, billFileName, planDoc, planDocNeeds, planDocStatus, planFileName } from './plan-document';
import {
  BHK_CHOICES, CITY_CHOICES, OTHER_CITY, EMPTY_PLAN, HOME_CHOICES, LEVEL_CHOICES, LEVEL_NAMES, RULE_HEIGHT, WORD_CHOICES, WORK_CHOICES, PART_CHOICES, areaLabel, builds, checkedLine, floorsQuestion, heightOf, plainOf, sideUnit,
  withItem, withKind, withPart, withLevel, withPlotReset, withPlotSide, withAttached, withBalcony, withExtra, withBathAdded, withBathTakenOut, withBedroomAdded, withBedroomTakenOut, withBhk, withRoomLevel, withRoomReset, withRoomSide, withRoomWord, withSection, withSewer, withSlider, withUnit, withHeight, withWidth, withWorkers, shedSaid, RULE_EAVE, HOLDS_CHOICES, RULE_STOREY, blockSaid, basementsHint, boxRules, withBasements, withHolds, withStoreys, withFloors, withLift, withSteel, withTake, steelOf, qtyText, withBlockOwn, type BlockOwnKey,
  type AreaUnit, type PlanFacts, type PlanState, groupKey, tooBig, mostFor, areaBig, levelChoices, areaSense, plotSense,
} from './plan-state';
import type { Misfit } from '../../../engine/estimate-links';
import { FloorGlyph, TierGlyph } from './glyphs';
import { Sketch } from './sketch';
import type { CompareCell, DrawerView, LineView, PlanPreview, PlanView, RoomView, RungView, SectionView, WhyView } from './plan-model';
import { previewOf, useWork, WORKING, type Work } from './plan-work';
import type { Bhk, ExtraKind, Level } from '../../../engine/architect';
import { IN_RUPEES } from '../money';

type Update = (f: (s: PlanState) => PlanState) => void;
// Tokens only (docs/DESIGN.md, Tokens); on paper they take the light page's values (global.css, `.paper`).
const MUTED = 'text-ink-muted';
const INK = 'text-ink';
/** A group set off by its fill, never a border all round (F3). */
const CARD = 'rounded-card border border-line bg-field px-4 py-3';
const CHIP = 'flex cursor-pointer items-center gap-2 rounded-full border border-edge bg-field px-3 py-1.5 text-ink has-checked:border-ink has-checked:outline has-checked:outline-ink';
const RADIO = 'size-4 shrink-0 text-base accent-ink';
/**
 * One of a room's four size buttons: a radio, so the arrow keys move along them and a screen reader names the group. Set
 * off by its fill, the chosen one by the accent's outline, as Choice is in the new look (F3).
 */
const SEG = 'flex min-h-11 cursor-pointer items-center justify-center rounded-control bg-surface px-1 py-1 text-center text-sm leading-tight text-ink has-checked:font-semibold has-checked:outline-2 has-checked:-outline-offset-2 has-checked:outline-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus';
/** A link inside a sentence keeps its line (F8). */
const LINK = 'text-link underline underline-offset-4';
/** A closed line's summary, standing alone: no line until hovered (F8); 24 px tall from global.css. */
const SUMMARY = 'cursor-pointer text-sm text-link underline-offset-4 hover:underline';
/**
 * The bar of shares' colours by kind: the four kinds of room in the reference palette's first four slots, in that order,
 * checked for colour-blind separation in light and dark; the passage and the inside walls in greys. Every part is also named
 * with its share in the list under the bar, so no colour is read alone. The colours are tokens (`--share-*`, global.css).
 */
const SHARE_COLOR: Record<string, string> = {
  living: 'bg-share-living', bedroom: 'bg-share-bedroom', kitchen: 'bg-share-kitchen', bath: 'bg-share-bath',
  pooja: 'bg-share-pooja', study: 'bg-share-study', utility: 'bg-share-utility', store: 'bg-share-store',
  passage: 'bg-share-passage', walls: 'bg-share-walls',
};

/** The typed quotation, the estimate's More options at the foot of the page (its own island): opened, and its first box in focus (UXR1's P12). */
/** The area as typed, when the engine cannot take it (D-UX-438): what is wrong and what to type; said under its box and on its line in the review. */
export const areaProblem = (t: string, kind?: string): string | undefined => plainOf(t, mostFor(kind)) === null ? (tooBig(t, mostFor(kind)) ? areaBig(kind) : misread.number('the area', '850')) : undefined;

export function toTyped(e: Event) {
  const d = document.getElementById('typed-path') as HTMLDetailsElement | null;
  if (!d) return;
  e.preventDefault();
  d.open = true;
  afterDraw(() => d.querySelector<HTMLElement>('summary')?.focus());
  d.scrollIntoView();
}

/** The question each of the engine's needs is answered in, by its first words (engine/architect.ts). */
const ASKED: [string, string][] = [['What the work', 'fld-work'], ['How many floors', 'fld-floors'], ['Flat or house', 'fld-home'], ['Which city', 'fld-city'],
  ['The built-up', 'fld-carpet'], ['The carpet', 'fld-carpet'], ['How many bedrooms', 'fld-bhk'], ['Which level', 'fld-level'],
  ['The shed', 'fld-carpet'], ['A shed floor', 'fld-carpet'], ['How many workers', 'fld-workers'], ['How many basements', 'fld-basements'], ['Basements from', 'fld-basements'], ['Workers from', 'fld-workers'], ['A height to the eaves', 'fld-height'], ['A width from', 'fld-width'],
  ['Car spaces from', 'fld-cars'], ['Columns from', 'fld-bay'], ['Stairs from', 'fld-stairs'], ['Glass from', 'fld-glass'], ['Common areas from', 'fld-commons'], ['Each side of the plot', 'fld-plot-l'], ['A plot of at least', 'fld-plot-l'],
  // The checks between answers (EDGE1, UX-49.1): each opens the box whose answer settles it, so no stop is a dead end.
  ['A larger built-up area', 'fld-carpet'], ['A built-up area of at least', 'fld-carpet'], ['Floors from', 'fld-floors'], ['What it holds', 'fld-holds'],
  ['A ceiling height', 'fld-height'], ['A floor-to-floor height', 'fld-height'], ['The lift', 'fld-lift'], ['Steel from', 'fld-steel'], ['One part with', 'fld-work'],
  ['Each side of a room', 'rooms'], ['A room', 'rooms'], ['Bathrooms from', 'rooms'], ['The balcony', 'rooms'], ['The added rooms', 'rooms']];
export const askedIn = (need: string) => ASKED.find(([w]) => need.startsWith(w))?.[1];

/** The six questions' ids, in the order the engine needs them. */
export type AskId = 'work' | 'floors' | 'home' | 'city' | 'area' | 'bhk' | 'level' | 'workers' | 'holds' | 'basements';

/** One of the six questions as its box on the form (A3, MODE4b): the same box in both views, under its head. */
export function Question({ id, s, update, toLevel, quiet }: { id: AskId; s: PlanState; update: Update; toLevel: (l: Level) => void;
  /** The step's heading asks this question already (FLOW3): its legend is said to a screen reader only. */
  quiet?: boolean }) {
  switch (id) {
    case 'work': return <div data-question>
      <Choice name="fld-work" legend="What is the work?" quiet={quiet} options={WORK_CHOICES} value={s.part ? undefined : s.kind} columns onChange={(k) => update((x) => withKind(x, k))} />
      {/* One part of a renovation on its own, a quiet row under the four kinds: the same question, so one name (D-UX-276). */}
      <fieldset id="fld-part" class="mt-3 min-w-0">
        <legend class={`text-sm ${MUTED}`}>Or just one part</legend>
        <div class="mt-1.5 flex flex-wrap gap-2">
          {PART_CHOICES.map((c) => <label key={c.value} for={`fld-work-${c.value}`} class={CHIP}>
            <input type="radio" id={`fld-work-${c.value}`} name="fld-work" value={c.value} checked={s.part === c.value} onChange={() => update((x) => withPart(x, c.value))} class={RADIO} />
            {c.label}
          </label>)}
        </div>
      </fieldset>
    </div>;
    case 'floors': if (s.kind === 'commercial') {
      const bad = blockSaid(s).floors;
      return <div data-question class="mt-6 max-w-xs"><TextField id="fld-floors" label="How many floors above the ground?" inputMode="numeric" value={s.storeys ?? ''} placeholder="like 4"
        hint="The ground floor counts as one; basements come next." invalid={!!bad} said={bad} onCommit={(t) => update((x) => withStoreys(x, t))} /></div>;
    }
    return <div data-question><Choice name="fld-floors" legend={floorsQuestion(s.kind).legend} options={floorsQuestion(s.kind).options} value={s.floors ? String(s.floors) : undefined} columns onChange={(f) => update((x) => withFloors(x, Number(f)))} /></div>;
    case 'home': return <div data-question><Choice name="fld-home" legend="Flat or house?" options={HOME_CHOICES} value={s.home} columns onChange={(home) => update((x) => ({ ...x, home }))} /></div>;
    // The six cities and another place as tiles of their own step (FLOW3, the STEP1 demo), never a list to open.
    case 'city': return <div data-question><Choice name="fld-city" legend="Which city?" quiet={quiet} columns value={s.city}
      options={CITY_CHOICES.map((c) => (c.value === OTHER_CITY ? { value: c.value, label: 'Another place', hint: 'The six cities’ average' } : c))}
      onChange={(city) => update((x) => ({ ...x, city }))} /></div>;
    case 'area': {
      const badArea = areaProblem(s.area, s.kind) ?? (s.kind === 'factory' ? shedSaid(s).area : s.kind === 'commercial' ? blockSaid(s).area : undefined);
      return <div data-question class="mt-6">
        <label for="fld-carpet" class={LABEL}>How big? {areaLabel(s.kind)}</label>
        <div class="mt-1 flex flex-wrap items-start gap-3">
          <TextField id="fld-carpet" class="w-40 [&>label]:sr-only" label={s.kind === 'factory' ? 'Floor area' : builds(s.kind) || s.kind === 'commercial' ? 'Built-up area' : 'Carpet area'} inputMode="decimal" value={s.area} placeholder={s.kind === 'factory' || s.kind === 'commercial' ? 'like 20000' : s.kind === 'build' ? 'like 2000' : s.kind === 'extend' ? 'like 1000' : 'like 850'}
            invalid={!!badArea} said={badArea} sense={areaSense(s)} onCommit={(area) => update((x) => ({ ...x, area }))} />
          <fieldset class="mt-2 flex gap-2">
            <legend class="sr-only">Unit of the area</legend>
            {(['sqft', 'sqm'] as AreaUnit[]).map((u) => <label key={u} for={`fld-carpetUnit-${u}`} class={CHIP}>
              <input type="radio" id={`fld-carpetUnit-${u}`} name="fld-carpetUnit" checked={s.unit === u} onChange={() => update((x) => withUnit(x, u))} class={RADIO} />
              {u === 'sqft' ? 'sq ft' : 'sq m'}
            </label>)}
          </fieldset>
        </div>
      </div>;
    }
    case 'workers': {
      const bad = shedSaid(s).workers;
      return <div data-question class="mt-6 max-w-xs"><TextField id="fld-workers" label="How many people will work in the shed?" inputMode="numeric" value={s.workers ?? ''} placeholder="like 60"
        invalid={!!bad} said={bad} onCommit={(t) => update((x) => withWorkers(x, t))} /></div>;
    }
    case 'basements': {
      const bad = blockSaid(s).basements;
      return <div data-question class="mt-6 max-w-xs"><TextField id="fld-basements" label="How many basements?" inputMode="numeric" value={s.basements ?? ''} placeholder="like 0"
        hint={basementsHint(s)} invalid={!!bad} said={bad} onCommit={(t) => update((x) => withBasements(x, t))} /></div>;
    }
    case 'holds': return <div data-question class="mt-6"><Choice name="fld-holds" legend="What will it hold?" options={HOLDS_CHOICES} value={s.holds} columns onChange={(h) => update((x) => withHolds(x, h))} /></div>;
    case 'bhk': return <div data-question class="mt-6"><fieldset id="fld-bhk" class="min-w-0">
      <legend class={LABEL}>How many bedrooms?</legend>
      <div class="mt-2 flex flex-wrap gap-2">
        {BHK_CHOICES.map((b) => <label key={b.value} for={`fld-bhk-${b.value}`} class={CHIP}>
          <input type="radio" id={`fld-bhk-${b.value}`} name="fld-bhk" checked={s.bhk === b.value} onChange={() => update((x) => withBhk(x, b.value as Bhk))} class={RADIO} />
          {b.label}
        </label>)}
      </div>
    </fieldset></div>;
    case 'level': return <div data-question><Choice name="fld-level" legend="Which level?" quiet={quiet} options={levelChoices(s.kind)} value={s.level ? String(s.level) : undefined} columns
      onChange={(l) => toLevel(Number(l) as Level)} /></div>;
  }
}

/** The five levels as boxes (O2), each with the floor its run lays in the main room drawn to one scale (Rahul, 09-12-2026:
 *  the solid blocks became pictures of what the level is), its name and total; each box is the button that switches the package. */
export function LevelColumns({ strip, pick }: { strip: PlanView['strip']; pick: (l: Level) => void }) {
  const inside = (x: PlanView['strip'][number]) => <>
    <span class="block overflow-hidden rounded-sm"><FloorGlyph name={x.floor} current={x.current} /></span>
    <span class={`mt-1 block text-balance text-xs leading-tight sm:text-[13px] lg:text-xs xl:text-[13px] ${x.current ? 'font-semibold' : ''} ${INK}`}>{x.name}</span>
    <span class={`block truncate text-xs leading-tight num sm:text-[13px] ${MUTED}`}>{x.total}<span class="sr-only"> (₹{x.full}){x.floor ? `, floors like ${x.floor}` : ''}</span></span>
  </>;
  {/* Edged, never filled: the chosen level takes an edge in ink (UX7: the accent is for links alone) (principle 6; F4 asks a filled control to be a pill).
      The five totals read as a chart's labels: 12 px on a phone, where "Standard" at 14 px overflows its fifth of 360 px; never under 12 (WS2). */}
  return <div role="group" aria-label="The total at each level; choose one to switch the package" class="-mx-1 mt-4 grid grid-cols-5 gap-0.5 sm:mx-0 sm:gap-1">
      {strip.map((x) => <button key={x.level} type="button" data-testid={`pl-strip-${x.level}`} aria-pressed={x.current} onClick={() => pick(x.level)}
        title={x.floor ?? undefined} class={`min-h-11 min-w-0 overflow-hidden rounded-control px-1 pb-1 text-center ${x.current ? 'border-2 border-ink pt-1' : 'border border-edge pt-1.25'}`}>{inside(x)}</button>)}
    </div>;
}


/**
 * How much work, beside how good (ledger UX-26.2): each tier of the kind as a box with its room drawn from the sections it
 * takes in, what it adds to the tier before in ink (Rahul, 09-12-2026: the solid blocks became pictures), its name and total;
 * each box is the button that takes the tier. None for one part of a renovation, which is its own extent.
 */
export function ExtentColumns({ tiers, pick }: { tiers: PlanView['extent']; pick: (id: string) => void; top?: number }) {
  return <div role="group" aria-label="The total for each extent of work; choose one to take it" class="-mx-1 mt-2 grid gap-0.5 sm:mx-0 sm:gap-1" style={{ gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))` }}>
    {tiers.map((x) => <button key={x.id} type="button" data-testid={`pl-extent-${x.id}`} aria-pressed={x.current} title={x.means} onClick={() => pick(x.id)}
      class={`min-h-11 min-w-0 overflow-hidden rounded-control px-1 pb-1 text-center ${x.current ? 'border-2 border-ink pt-1' : 'border border-edge pt-1.25'}`}>
      <TierGlyph on={x.on} adds={x.adds} current={x.current} />
      <span class={`mt-1 block text-balance text-xs leading-tight sm:text-[13px] lg:text-xs xl:text-[13px] ${x.current ? 'font-semibold' : ''} ${INK}`}>{x.name}</span>
      <span class={`block truncate text-xs leading-tight num sm:text-[13px] ${MUTED}`}>{x.total}<span class="sr-only"> (₹{x.full}): {x.means}</span></span>
    </button>)}
  </div>;
}

/**
 * The parts of the work people ask for alone (ledger UX-27): a row each, its name and what it takes in, a bar of its total
 * on the four tiers' scale and the total, the part taken in ink; each row is the button that takes it. Closed under its
 * line until asked, open while a part is the one taken.
 */
export function ExtentParts({ tiers, pick, top, title }: { tiers: PlanView['extent']; pick: (id: string) => void; top: number; title: string }) {
  const taken = tiers.some((x) => x.current);
  return <details data-testid="est-extent-just" class="group mt-3" open={taken || undefined}>
    <summary class="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">{CHEVRON}{title}
      <span class={`font-normal num ${MUTED}`}>{tiers.length}</span></summary>
    <div role="group" aria-label="The total for a part of the work alone; choose one to take it" class="mt-1 grid gap-1">
      {tiers.map((x) => <button key={x.id} type="button" data-testid={`pl-extent-${x.id}`} aria-pressed={x.current} onClick={() => pick(x.id)}
        class={`grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-control px-2.5 py-2 text-left ${x.current ? 'border-2 border-ink' : 'border border-edge'}`}>
        <span class={`min-w-0 text-sm leading-tight ${INK} ${x.current ? 'font-semibold' : ''}`}>{x.name}<span class={`mt-0.5 block text-xs font-normal ${MUTED}`}>{x.means}</span></span>
        <span class={`text-sm num ${x.current ? `font-semibold ${INK}` : MUTED}`}>{x.total}<span class="sr-only"> (₹{x.full})</span></span>
        <span aria-hidden="true" class="col-span-2 block h-1.5 rounded-full bg-ink/8">
          <span class={`block h-full rounded-full ${x.current ? 'bg-ink' : 'bg-ink/30'}`} style={{ width: `${Math.max(1, (x.n / Math.max(1, top)) * 100).toFixed(1)}%` }} /></span>
      </button>)}
    </div>
  </details>;
}

/** A chevron for a line that opens, turned down when open; drawn, so it adds no word to the page. */
const CHEVRON = <svg aria-hidden="true" viewBox="0 0 20 20" class="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-90">
  <path fill="currentColor" d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.6 10 7.3 5.7a1 1 0 0 1 0-1.4z" />
</svg>;

/**
 * The sections (V1): one line each with its count of items and its amount, the largest in the package first and those
 * off last, so a slider moves no line. A tap opens the section: its switch, its slider and its items, each with Change
 * for its drawer. The items, and the section's Why? (T1), are drawn only while the section is open.
 */
export function Sections({ s, v, update }: { s: PlanState; v: PlanView; update: Update }) {
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);
  // The open drawer, and its other levels opened or closed by a tap: the brand notice follows what they show (D-BIZ-05).
  const [groups, setGroups] = useState<Record<string, boolean>>({});
  const setGroup = (k: string, o: boolean) => setGroups((m) => (m[k] === o ? m : { ...m, [k]: o }));
  const w = useWork() as Work;
  const d = useMemo(() => (open ? w.drawerView(s, v, open) : undefined), [open, s, v]);
  const width = new Map(v.bar.map((b) => [b.id, b.width]));
  const list = [...v.sections.filter((x) => x.on).sort((a, b) => b.pkg - a.pkg), ...v.sections.filter((x) => !x.on)];
  return <Section id="pl-sections" title="By section">
    {/* A table's figures in full rupees, the unit in the column's head (UX8, review finding 4); over the amounts, clear of the chevron. */}
    <p class={`mt-4 pr-7 text-right text-sm ${MUTED}`}>{IN_RUPEES}</p>
    <ul data-testid="pl-bar" class="divide-y divide-line">
      {list.map((x, i) => {
        // The section's own level, named on its line only when it differs from the package.
        const own = x.on && x.slider && (x.mixed > 0 || (x.level !== null && x.level !== s.level));
        // The sections turned off follow under one head, said once (REP1: "Off" stood on five rows of fifteen).
        const head = !x.on && (i === 0 || list[i - 1].on);
        return <Fragment key={x.id}>{head && <li data-testid="pl-off-head" class={`list-none pt-3 pb-1 text-sm font-medium ${MUTED}`}>Off, not in this estimate</li>}<li>
          <details id={`pl-card-${x.id}`} data-testid={`pl-card-${x.id}`} class="group"
            onToggle={(ev) => { const o = (ev.currentTarget as HTMLDetailsElement).open; setOpened((m) => (m[x.id] === o ? m : { ...m, [x.id]: o })); }}>
            <summary data-testid={`pl-bar-${x.id}`} class="flex cursor-pointer list-none items-center gap-2 rounded-control px-1 py-2 hover:bg-surface [&::-webkit-details-marker]:hidden">
              <span class="min-w-0 flex-1">
                <span class={`flex items-baseline justify-between gap-3 text-sm ${INK}`}>
                  <span class="min-w-0">{x.name}{x.on && x.lines.length > 0 && <> <span class={`ml-1 text-sm ${MUTED}`}>{list.findIndex((y) => y.on && y.lines.length > 0) === i ? `${x.lines.length} item${x.lines.length === 1 ? '' : 's'}` : <>{x.lines.length}<span class="sr-only"> item{x.lines.length === 1 ? '' : 's'}</span></>}</span></>}
                    {own && <> <span data-testid={`pl-own-${x.id}`} class={`ml-1 text-sm ${MUTED}`}>{x.mixed ? x.mixedText : x.levelName}</span></>}</span>
                  <span data-testid={`pl-amount-${x.id}`} class={`shrink-0 num ${x.on && x.n !== 0 ? '' : MUTED}`}>{!x.on ? <span class="sr-only">Off</span> : x.n === 0 ? 'Nothing at this level' : x.amount}</span>
                </span>
                {x.on && x.n > 0 && <CraftBar id={x.id} width={width.get(x.id) ?? 1} class="mt-1 h-1.5" />}
              </span>
              {CHEVRON}
            </summary>
            <div class="mb-3 rounded-card border border-line bg-field px-4 py-3">
              <div class="flex items-center justify-between gap-3">
                <p class={`min-w-0 text-sm ${MUTED}`}>{x.on ? x.where : 'Not in this estimate'}</p>
                <label for={`fld-on-${x.id}`} class={`flex shrink-0 items-center gap-2 text-sm ${INK}`}>
                  <input type="checkbox" role="switch" id={`fld-on-${x.id}`} checked={x.on} onChange={(e) => update((st) => withSection(st, x.id, (e.currentTarget as HTMLInputElement).checked))}
                    class="size-5 text-base accent-ink" />
                  <span><span class="sr-only">{x.name}: </span>{x.on ? 'On' : 'Off'}</span>
                </label>
              </div>
              {x.on && <>
                {x.slider ? <Slider s={s} x={x} update={update} /> : <p class={`mt-1 text-sm ${MUTED}`}>The same at every level</p>}
                {x.over && <p data-testid={`pl-over-${x.id}`} class={`mt-2 text-sm num ${MUTED}`}>{x.over.text}</p>}
                {x.lines.length === 0 && <p data-testid={`pl-spec-${x.id}`} class={`mt-2 text-sm ${INK}`}>Nothing at this level</p>}
              </>}
              {opened[x.id] && x.why && <Why id={`pl-why-section-${x.id}`} about={x.name} title="Where to spend, where to save" w={x.why} />}
              {x.on && opened[x.id] && x.lines.length > 0 && <ol data-testid={`pl-items-${x.id}`} class="mt-2 divide-y divide-line">
                {x.lines.map((l, j) => <Item key={l.key} s={s} l={l} above={x.lines[j - 1]} section={x.name} open={open === l.key} d={open === l.key ? d : undefined} groups={groups} setGroup={setGroup} toggle={() => setOpen((k) => (k === l.key ? null : l.key))} update={update} />)}
              </ol>}
              {/* The brand notice where a brand shows in the section, in the items' own type (D-BIZ-03): a line's item names one, or the open drawer shows one (D-BIZ-05). Closed with the answer, so V1's count is unchanged. */}
              {x.on && opened[x.id] && x.lines.length > 0 && (x.brands || (!!d && w.drawerBrands(x.lines.find((l) => l.key === d.key), d, groups))) && <p data-testid={`pl-brand-notice-${x.id}`} class={`mt-2 text-sm ${INK}`}>{BRAND_NOTICE}</p>}
            </div>
          </details>
        </li></Fragment>;
      })}
    </ul>
    {/* The ruled total (POL3): the sections on, adding to it, and it the headline's figure in whole rupees. */}
    <p data-testid="pl-sections-total" class={`flex justify-between gap-3 border-t-2 border-ink px-1 pr-8 pt-2 font-semibold num ${INK}`}><span>Total</span><span>{v.sectionsTotal}</span></p>
    {v.split && <p data-testid="pl-split" class={`mt-3 text-sm ${INK}`}>{v.split.map((x, i) => <Fragment key={x.label}>{i ? ' · ' : ''}{x.label} <span class="whitespace-nowrap">₹{x.amount}</span></Fragment>)}</p>}
  </Section>;
}

/**
 * What the cost is made of, on the cost page in both modes (POL7, UX-32 §6): each section on with its amount and a bar of
 * its share, largest first, ruled to the headline's total; the sections off said once under it. It reads the engine's
 * figures only; to change a section, Professional's finish has the switches and sliders (`Sections`).
 */
export function SectionLedger({ v }: { v: PlanView }) {
  const width = new Map(v.bar.map((b) => [b.id, b.width]));
  const on = v.sections.filter((x) => x.on && x.n > 0).sort((a, b) => b.pkg - a.pkg), off = v.sections.filter((x) => !x.on);
  return <div data-testid="est-ledger" class="mt-6">
    <h3 class={`flex justify-between gap-3 text-sm font-semibold ${INK}`}>What it is made of<span class={`font-normal ${MUTED}`}>{IN_RUPEES}</span></h3>
    <ul class="mt-1 divide-y divide-line">
      {on.map((x) => <li key={x.id} data-testid={`est-ledger-${x.id}`} class="py-1.5">
        <span class={`flex items-baseline justify-between gap-3 text-sm ${INK}`}><span class="min-w-0">{x.name}</span><span class="shrink-0 num">{x.amount}</span></span>
        <CraftBar id={x.id} width={width.get(x.id) ?? 1} class="mt-1 h-1.5" />
      </li>)}
    </ul>
    <p data-testid="est-ledger-total" class={`flex justify-between gap-3 border-t-2 border-ink pt-1.5 text-sm font-semibold num ${INK}`}><span>Total</span><span>{v.sectionsTotal}</span></p>
    {off.length > 0 && <p data-testid="est-ledger-off" class={`mt-2 text-sm ${MUTED}`}>Not in this estimate: {off.map((x) => x.name).join(', ')}</p>}
  </div>;
}

/** Five stops, snapping; the package's stop marked. Moving it sets every item of the section to that level. */
function Slider({ s, x, update }: { s: PlanState; x: SectionView; update: Update }) {
  const level = (x.level ?? s.level ?? 2) as Level;
  return <div class="mt-2">
    <label for={`fld-slider-${x.id}`} class={`text-sm ${INK}`}>
      Level: <span data-testid={`pl-level-${x.id}`} class="font-medium">{x.mixed ? x.mixedText : x.levelName}</span>
      {!x.mixed && level === s.level && <span class={MUTED}> (the package)</span>}
    </label>
    <input type="range" id={`fld-slider-${x.id}`} min={1} max={5} step={1} value={level} aria-valuetext={x.mixed ? `Mixed, around ${x.levelName}` : x.levelName}
      onInput={(e) => update((st) => withSlider(st, x.id, Number((e.currentTarget as HTMLInputElement).value) as Level, x.lines.map((l) => l.key)))}
      class="mt-1 block w-full text-base accent-ink" />
    <div aria-hidden="true" class="mt-0.5 grid grid-cols-5 text-center text-xs leading-tight">
      {LEVEL_NAMES.map((n, i) => <span key={n} class={i + 1 === s.level ? `font-semibold underline underline-offset-2 ${INK}` : MUTED}>{n}</span>)}
    </div>
  </div>;
}

/** One line of a section, and its drawer when opened. The whole line is the button, a chevron its sign (RC-5): a Change
 * button on every line said one thing ten times. The room's name only where it is not the section's. */
function Item({ s, l, above, section, open, d, groups, setGroup, toggle, update }: { s: PlanState; l: LineView; above?: LineView; section: string; open: boolean; d?: DrawerView; groups: Record<string, boolean>; setGroup: (k: string, o: boolean) => void; toggle: () => void; update: Update }) {
  // Say it once (REP1): an item the same as the line above is the ditto mark, a unit the same as above is not said again.
  const sameItem = above?.item === l.item, sameUnit = above?.unit === l.unit;
  return <li data-testid={`pl-line-${l.key}`} class="py-1">
    <button type="button" data-testid={`pl-open-${l.key}`} aria-expanded={open} onClick={toggle}
      class="-mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 rounded-control px-2 py-1 text-left hover:bg-ink/5">
      <span class="min-w-0">
        <span class={`block text-sm ${INK}`}><span class="sr-only">{open ? 'Close' : 'Change'}: </span>{l.room !== section && <span class={MUTED}>{l.room}: </span>}{sameItem ? <><span aria-hidden="true" title={l.item}>″</span><span class="sr-only">{l.item}</span></> : l.item}{l.chosen ? ' (your choice)' : ''}</span>
        <span data-line-figures class={`block text-sm num ${MUTED}`}>{l.qty}{sameUnit ? <span class="sr-only"> {l.unit}</span> : ` ${l.unit}`} × <span class="whitespace-nowrap">₹{l.rate}</span> = <span class={`whitespace-nowrap font-medium ${INK}`}>₹{l.amount}</span></span>
      </span>
      <svg aria-hidden="true" viewBox="0 0 20 20" class={`size-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-90' : ''}`}>
        <path fill="currentColor" d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.6 10 7.3 5.7a1 1 0 0 1 0-1.4z" />
      </svg>
    </button>
    {l.why && <Why mark id={`pl-why-${l.key}`} about={`${l.room}, ${l.name.toLowerCase()}`} w={l.why} />}
    {open && d && <Drawer s={s} l={l} d={d} groups={groups} setGroup={setGroup} update={update} />}
  </li>;
}

/**
 * A line's or a section's Why? (T1, D-UX-34): closed until tapped, never in the answer. The notes, each under its label, then
 * their sources, linked, and whether they are still as reported. No amount: the line's figures are the engine's.
 */
function Why({ id, about, title, w, mark }: { id: string; about: string; title?: string; w: WhyView; mark?: boolean }) {
  // A line's is the mark alone (REP1: "Why?" stood on five lines of six); the section's, once, keeps its word.
  return <details data-testid={id} class="mt-1 text-sm">
    <summary title={mark ? 'Why?' : undefined} class={`inline-flex min-h-6 cursor-pointer items-center gap-1 text-link underline-offset-4 hover:underline ${mark ? 'min-w-6 justify-center' : ''}`}>
      <span aria-hidden="true">ⓘ</span>{mark ? <span class="sr-only">Why? {about}</span> : <> Why?<span class="sr-only"> {about}</span></>}
    </summary>
    <div class={`mt-1 space-y-1 ${INK}`}>
      {title && <p class="font-medium">{title}</p>}
      {w.items.map((x, i) => <p key={i}><span class="font-medium">{x.label}:</span> {x.text}</p>)}
      <p class={MUTED}>{w.sources.length
        ? <>Sources: {w.sources.map((x, i) => [i ? '; ' : '', x.url
          ? <a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer" class={LINK}>{x.what}</a> : x.what])}
          {w.own ? '; and our own rule' : ''}.{w.reported ? ' Needs review: as reported, not confirmed.' : ` Verified at ${w.sources.length === 1 ? 'its page' : 'their pages'}.`}</>
        : 'Our own rule, with its reason given.'}</p>
    </div>
  </details>;
}

/**
 * The item drawer (A8, L1): the choices at the line's level first, under the level's name with their count; each other level's
 * and the family's items at no level one tap away, open when they hold the line's item; brands as chips; how the line was
 * worked out.
 */
function Drawer({ s, l, d, groups, setGroup, update }: { s: PlanState; l: LineView; d: DrawerView; groups: Record<string, boolean>; setGroup: (k: string, o: boolean) => void; update: Update }) {
  const name = `fld-item-${l.key}`;
  const choose = (x: RungView, brand?: string) => update((st) => withItem(st, l.key, x.id, brand, `${l.room}, ${l.name.toLowerCase()}: ${x.name}`));
  const rung = (x: RungView, i: string) => <li key={x.id} class="py-2">
    <label for={`${name}-${i}`} class={`flex items-start gap-3 ${x.usable ? 'cursor-pointer' : 'opacity-70'}`}>
      <input type="radio" id={`${name}-${i}`} name={name} checked={x.current} disabled={!x.usable} onChange={() => { if (!x.current) choose(x); }} class={`mt-1 ${RADIO}`} />
      <span class="min-w-0">
        <span class={`block text-sm ${INK}`}>{x.name} · <span class="num">{x.rate}</span>{x.mark && <span class={MUTED}> ({x.mark})</span>}</span>
        <span class={`block text-sm ${MUTED}`}>{x.spec}</span>
      </span>
    </label>
    {x.brands.length > 0 && x.usable && <div class="mt-1 ml-7 flex flex-wrap gap-1.5">
      {x.brands.map((b) => {
        const on = x.current && l.brand === b;
        return <button key={b} type="button" data-testid={`pl-brand-${b}`} aria-pressed={on} onClick={() => choose(x, on ? undefined : b)}
          class={`rounded-full text-sm ${INK} ${on ? 'border-2 border-ink px-2.75 py-0.75 font-medium' : 'border border-edge px-3 py-1'}`}>{b}</button>;
      })}
    </div>}
  </li>;
  return <div data-testid="pl-drawer" class="mt-2 rounded-control bg-field p-3">
    <p class={`text-sm ${INK}`}><span class="font-medium">{l.name}</span> · {l.kind}{l.brands ? ` · ${l.brands}` : ''}</p>
    <fieldset class="mt-1 min-w-0">
      <legend class="sr-only">The item for {l.room.toLowerCase()}, {l.name.toLowerCase()}</legend>
      {d.groups.map((g, gi) => {
        const list = <ol class="divide-y divide-line">{g.choices.map((x, i) => rung(x, `${gi}-${i}`))}</ol>;
        return gi === 0
          ? <div key={g.title} data-testid={`pl-choices-${g.level ?? 'other'}`}><p class={`mt-1 text-sm font-medium ${INK}`}>{g.title}</p>{list}</div>
          : <details key={g.title} data-testid={`pl-choices-${g.level ?? 'other'}`} class="mt-1" open={groups[groupKey(d.key, g)] ?? g.open} onToggle={(ev) => setGroup(groupKey(d.key, g), (ev.currentTarget as HTMLDetailsElement).open)}>
            <summary class={SUMMARY}>{g.title}</summary>{list}
          </details>;
      })}
    </fieldset>
    {l.chosen && <button type="button" data-testid="pl-item-reset" class={`mt-2 ${BUTTON}`} onClick={() => update((st) => withItem(st, l.key, null, undefined, `${l.room}, ${l.name.toLowerCase()}: back to the level’s item`))}>Back to the level’s item</button>}
    <details class="mt-2" open>
      <summary class={`cursor-pointer text-sm font-medium ${INK}`}>How we worked this out</summary>
      <ul data-testid="pl-how" class={`mt-1 list-disc space-y-0.5 pl-5 text-sm ${INK}`}>
        <li>Quantity: {d.how.quantity}</li>
        <li>Rate: {d.how.rate.join('; ')}</li>
        <li>Amount: {d.how.amount}</li>
      </ul>
      {l.sources.length > 0 && <p class={`mt-1 text-sm ${MUTED}`}>Sources: {l.sources.map((x, i) => [i ? '; ' : '', x.url
        ? <a key={x.id} href={x.url} target="_blank" rel="noopener noreferrer" class={LINK}>{x.what}</a> : x.what])}. {checkedLine(l)}</p>}
      {l.note && <p class={`mt-1 text-sm ${MUTED}`}>{l.note}</p>}
    </details>
  </div>;
}

/**
 * Compare (A8; O2: a table of 65 figures became a picture; E-3 point 4). Each section that changes with the level is a
 * row: its five package amounts as five small columns on the section's own scale, so its dearest level is always the
 * tallest and a Bespoke pick sits at the end; the estimate's own level in ink, the least and the most in words. Rows run
 * from the widest span, so where the level matters most reads first; the sections the same at every level share one
 * line. Every figure is in the table one tap below.
 */
type CompareRow = PlanView['compare']['rows'][number];
export function CompareBody({ v }: { v: PlanView }) {
  const moves = (r: CompareRow) => { const ns = r.cells.map((c) => c.n); return Math.max(...ns) - Math.min(...ns); };
  const rows = v.compare.rows.filter((r) => moves(r) >= 1).sort((a, b) => moves(b) - moves(a));
  const same = v.compare.rows.filter((r) => moves(r) < 1);
  return <div class="@container mt-2">
      <p class={`text-sm ${MUTED}`}>{COMPARE_HEAD}</p>
      {/* A picture of the table below, so hidden from screen readers, which read the table. */}
      <ul aria-hidden="true" data-testid="pl-compare-picture" data-settle data-grow class="mt-2 grid gap-x-10 @min-[44rem]:grid-cols-2">
        {rows.map((r) => {
          const ns = r.cells.map((c) => c.n), lo = Math.min(...ns), hi = Math.max(...ns), mine = r.cells.find((c) => c.mine);
          return <li key={r.id} class="flex items-end justify-between gap-3 border-b border-line py-2">
            <span class={`min-w-0 text-sm ${INK}`}>{r.name}{r.yours && <span class={`ml-1.5 ${MUTED}`}>{r.yours}</span>}
              <span class={`block text-xs num ${MUTED}`}>{lakhOf(r.cells, lo)} to {lakhOf(r.cells, hi)}</span></span>
            <span class="flex shrink-0 items-end gap-3">
              <LevelMini cells={r.cells} />
              <span class={`w-12 text-right text-sm font-semibold num ${INK}`}>{mine?.text}</span>
            </span>
          </li>;
        })}
      </ul>
      {same.length > 0 && <p data-testid="pl-compare-same" class={`mt-2 text-sm ${INK}`}><span class={MUTED}>The same at every level:</span> {same.map((r, i) => <Fragment key={r.id}>{i ? ' · ' : ''}{r.name} <span class="whitespace-nowrap num">{r.cells[0].text}</span></Fragment>)}</p>}
      <CompareTable v={v} />
    </div>;
}

/** The head over a row of five columns: what they are, in a line. */
export const COMPARE_HEAD = 'Each part at the five levels, Basic to Bespoke, in ₹ lakh; yours in ink';

/** Every figure at every level, as a table: the one "More" under the five levels (E-3 point 3). */
export function CompareTable({ v, id, summary = 'Every figure at every level, as a table' }: { v: PlanView; id?: string; summary?: string }) {
  const cell = (c: CompareCell, name: string, i: number) => <td key={i} aria-label={`${name}, ${LEVEL_NAMES[i]}: ₹${c.full}${c.mine ? ', your level' : ''}`}
    class={`px-1 py-1 text-right ${c.mine ? 'rounded-control bg-surface font-semibold' : ''}`}>{c.text}</td>;
  return <details id={id} class="mt-3">
        <summary class={SUMMARY}>{summary}</summary>
        <div class="mt-2 overflow-x-auto">
          <table class={`w-full text-sm num ${INK}`}>
            <caption class={`text-left text-sm ${MUTED}`}>Each section at each level as a package, in ₹ lakh; yours marked.</caption>
            <thead><tr class={MUTED}><th scope="col" class="py-1 pr-1 text-left font-normal">Section</th>{LEVEL_NAMES.map((n) => <th key={n} scope="col" class="px-1 py-1 text-right font-normal">{n}</th>)}</tr></thead>
            <tbody class="divide-y divide-line">
              {v.compare.rows.map((r) => <tr key={r.id} data-testid={`pl-compare-${r.id}`}>
                <th scope="row" class="py-1 pr-1 text-left font-normal">{r.name}{r.yours && <span class={`block text-sm ${MUTED}`}>{r.yours}</span>}</th>
                {r.cells.map((c, i) => cell(c, r.name, i))}
              </tr>)}
              <tr data-testid="pl-compare-total" class="font-semibold">
                <th scope="row" class="py-1 pr-1 text-left">Total{v.compare.yours && <span class={`block text-sm font-normal ${MUTED}`}>{v.compare.yours}</span>}</th>
                {v.compare.totals.map((c, i) => cell(c, 'Total', i))}
              </tr>
            </tbody>
          </table>
        </div>
      </details>;
}

export function Compare({ v }: { v: PlanView }) {
  return <details data-testid="pl-compare" class="mt-3">
    <summary class={SUMMARY}>{W.compare}</summary>
    <CompareBody v={v} />
  </details>;
}
/** The text of the cell holding n (the engine's own lakh figure, never one worked here). */
const lakhOf = (cells: CompareCell[], n: number) => cells.find((c) => c.n === n)?.text ?? '';

/**
 * A new house's stages for a construction loan (E5), or an extension's (E5b), as the money goes out (O2): a bar a stage on
 * one scale of the whole, the stages before it pale and its own in ink, so the bars climb to the total; its amount, its
 * share and the share by its end beside it, and what it covers.
 */
export function Stages({ v }: { v: PlanView }) {
  const st = v.stages ?? [];
  let before = 0;
  return <details data-testid="pl-stages" class="mt-2">
    <summary class={SUMMARY}>Stages for {v.loan === 'extension' ? 'an extension' : 'a construction'} loan</summary>
    <div class="@container mt-2">
      <p class={`text-sm ${MUTED}`}>The structure split by published shares; the rest from the estimate's own items.</p>
      <ol class="mt-2 divide-y divide-line border-y border-line">
        {st.map((x) => {
          const from = before; before += x.part;
          return <li key={x.id} data-testid={`pl-stage-${x.id}`} class="grid gap-x-6 gap-y-1 py-2.5 @min-[40rem]:grid-cols-[16rem_1fr]">
            <p class={`flex items-baseline justify-between gap-3 text-sm ${INK}`}><span data-cell class="font-medium">{x.name}</span>
              <span class="shrink-0 num @min-[40rem]:hidden">₹{x.amount}</span></p>
            <div class="@min-[40rem]:col-start-2 @min-[40rem]:row-span-2 @min-[40rem]:row-start-1 @min-[40rem]:self-center">
              <p class={`hidden items-baseline justify-between gap-3 text-sm num @min-[40rem]:flex ${INK}`}><span>₹<span data-cell>{x.amount}</span></span>
                <span class={MUTED}><span data-cell>{x.share}</span>, <span data-cell>{x.upTo}</span> by its end</span></p>
              <span aria-hidden="true" class="relative mt-1 block h-2 overflow-hidden rounded-full bg-line/60">
                <span class="absolute inset-y-0 left-0 bg-ink/20" style={{ width: `${(from * 100).toFixed(2)}%` }} />
                <span class="absolute inset-y-0 bg-ink" style={{ left: `${(from * 100).toFixed(2)}%`, width: `${(x.part * 100).toFixed(2)}%` }} />
              </span>
              <p class={`mt-1 text-xs num @min-[40rem]:hidden ${MUTED}`}>{x.share} of the total, {x.upTo} by its end</p>
            </div>
            <p class={`text-sm ${MUTED}`}>{x.what}</p>
          </li>;
        })}
      </ol>
      <p data-testid="pl-stages-total" class={`mt-2 flex justify-between text-sm font-semibold num ${INK}`}><span>Total</span><span>₹{v.total}</span></p>
    </div>
  </details>;
}

/** How the carpet area is shared (R1): a bar of the rooms, the passage and the inside walls, and the same as a table, a row each. */
function Shares({ v }: { v: PlanView }) {
  return <figure data-testid="pl-shares" class="mt-3">
    <figcaption class={`text-sm font-medium ${INK}`}>How your carpet area is shared</figcaption>
    <div aria-hidden="true" class="mt-1.5 flex h-4 w-full gap-0.5 overflow-hidden rounded bg-surface">
      {v.shares.map((x) => <span key={x.id} class={`h-full shrink-0 ${SHARE_COLOR[x.kind]}`} style={{ width: `calc(${x.width.toFixed(3)}% - 2px)` }} />)}
    </div>
    <table class="mt-2 w-full max-w-sm border-collapse text-sm"><tbody>
      {v.shares.map((x, k) => <tr key={x.id} data-testid={`pl-share-${x.id}`} class={k ? 'border-t border-line' : ''}>
        <th scope="row" class={`py-1 text-left font-normal ${INK}`}><span aria-hidden="true" class={`mr-2 inline-block size-2.5 rounded-sm ${SHARE_COLOR[x.kind]}`} />{x.name}</th>
        <td class={`py-1 pl-4 text-right num ${INK}`}>{x.share}</td>
      </tr>)}
    </tbody></table>
  </figure>;
}

/**
 * The rooms (A8, R1, R2, R2b): how the carpet area is shared; a bedroom, a bathroom, the balcony, a pooja room, a study, a utility or a store room added or taken out, a bathroom
 * attached to a bedroom; each room's size by four buttons (Compact, Medium, Above medium, Spacious) or typed, and its own
 * level. Closed until opened: not on the default path.
 */
/** How the rooms are sized, in a sentence: the whole home's share of the carpet area, or a part's own rooms only (FLOW1). */
const roomsLead = (s: PlanState) => s.part === 'kitchen'
  ? 'The kitchen is sized as in a home of your carpet area and bedrooms. Pick a size for it, or type its own.'
  : s.part === 'bathrooms'
    ? 'Each bathroom is sized as in a home of your carpet area and bedrooms. Pick a size for one, or type its own.'
    : 'The rooms share the carpet area: a room made larger takes its extra from the others, and a size you type moves no other room. To make them all larger, change the area.';
export function Rooms({ s, v, update, simple }: { s: PlanState; v: PlanView; update: Update;
  /** Simple's rooms (FLOW3, the STEP1 demo): each room with its planned size, to take out or add; the sizes, the levels and
   * the attached bathrooms are Professional's. */
  simple?: boolean }) {
  const unit = sideUnit(s.unit);
  const levels = [{ value: '', label: 'As the sections' }, ...LEVEL_CHOICES.map((l) => ({ value: l.value, label: l.label }))];
  // Each field is named by its room for a screen reader; on screen the room's name is the heading above.
  const named = (r: RoomView, what: string) => <><span class="sr-only">{r.name}, </span>{what}</>;
  const side = (r: RoomView, which: 'l' | 'b') => <TextField id={`fld-room-${r.id}-${which}`} class="w-24" label={named(r, `${which === 'l' ? 'Length' : 'Breadth'}, ${unit}`)} inputMode="decimal"
    value={r[which]} placeholder={r.planned[which]} invalid={!!r.bad} onCommit={(t) => update((x) => withRoomSide(x, r.id, which, t, r.name))} />;
  // Add a room, in both views: one row of the rooms the plan can take.
  const adds = (v.add.bedroom || v.add.bath || v.add.balcony || v.add.extras.length > 0) && <div data-testid="pl-room-add" class="mt-2 flex flex-wrap gap-2">
        {v.add.bedroom && <button type="button" data-testid="pl-room-add-bedroom" class={BUTTON} onClick={() => update(withBedroomAdded)}>+ Bedroom</button>}
        {v.add.bath && <button type="button" data-testid="pl-room-add-bath" class={BUTTON} onClick={() => update(withBathAdded)}>+ Bathroom</button>}
        {v.add.balcony && <button type="button" data-testid="pl-room-add-balcony" class={BUTTON} onClick={() => update((x) => withBalcony(x, true))}>+ Balcony</button>}
        {v.add.extras.map((x) => <button key={x.kind} type="button" data-testid={`pl-room-add-${x.kind}`} class={BUTTON} onClick={() => update((y) => withExtra(y, x.kind, true))}>+ {x.name}</button>)}
      </div>;
  // Simple: a row a room, its area, and a × to take it out; one cue for the list, never a button's words on every row.
  if (simple) return <div id="pl-rooms" data-testid="pl-rooms">
    {v.rooms.some((r) => r.out) && <p class={`text-sm ${MUTED}`}>Tap × to take out a room you do not have. Undo brings it back.</p>}
    <ul class="mt-2 divide-y divide-line">
      {v.rooms.map((r) => <li key={r.id} data-testid={`pl-room-${r.id}`} class="flex min-h-12 items-center gap-3 py-1">
        <span class={`min-w-0 flex-1 ${INK}`}>{r.name}</span>
        <span data-testid={`pl-room-size-${r.id}`} class={`text-sm num ${MUTED}`}>{r.area}</span>
        {r.out ? <button type="button" data-testid={`pl-room-out-${r.id}`} aria-label={`Take out ${r.name}`} title={`Take out ${r.name}`}
          class="grid size-11 shrink-0 place-items-center rounded-full text-lg text-ink-muted hover:bg-ink/6 hover:text-ink"
          onClick={() => update((x) => (r.id.startsWith('bedroom-') ? withBedroomTakenOut(x, r.id, r.name) : r.id.startsWith('bath-') ? withBathTakenOut(x, r.id, r.name) : r.id === 'balcony' ? withBalcony(x, false) : withExtra(x, r.id as ExtraKind, false)))}>
          <span aria-hidden="true">×</span></button> : <span class="size-11 shrink-0" />}
      </li>)}
    </ul>
    {adds}
  </div>;
  return <div id="pl-rooms" data-testid="pl-rooms">
      {!simple && <p class={`text-sm ${MUTED}`}>{roomsLead(s)}</p>}
      {!simple && v.shares.length > 0 && <Shares v={v} />}
      {v.roomsNote && <p data-testid="pl-rooms-note" class="mt-3 text-sm text-warn">{v.roomsNote}</p>}
      <ul class="mt-2 divide-y divide-line">
        {v.rooms.map((r) => <li key={r.id} data-testid={`pl-room-${r.id}`} class="py-3">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 class={`font-medium ${INK}`}>{r.name}</h3>
            <p data-testid={`pl-room-size-${r.id}`} class={`text-sm num ${MUTED}`}>{r.size}, {r.area}{r.typed ? ', your size' : ''}{r.level ? `, ${LEVEL_NAMES[r.level - 1]}` : ''}</p>
          </div>
          {!simple && r.word && <fieldset data-testid={`pl-room-words-${r.id}`} class="mt-2 min-w-0">
            <legend class="sr-only">{r.name}, size{r.typed ? ': your size for now' : ''}</legend>
            <div class="grid grid-cols-4 gap-1">
              {WORD_CHOICES.map((w) => <label key={w.value} for={`fld-roomword-${r.id}-${w.value}`} class={SEG}>
                <input type="radio" class="sr-only" id={`fld-roomword-${r.id}-${w.value}`} name={`fld-roomword-${r.id}`} value={w.value}
                  checked={!r.typed && r.word === w.value} onChange={() => update((x) => withRoomWord(x, r.id, w.value, r.name))} />
                {w.label}
              </label>)}
            </div>
          </fieldset>}
          {r.below && <p data-testid={`pl-room-below-${r.id}`} class="mt-1 text-sm text-warn">{r.below}</p>}
          {(simple ? r.out : r.bedroom || r.out) && <div class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            {r.bedroom && !simple ? <label for={`fld-attached-${r.id}`} class={`flex min-h-11 cursor-pointer items-center gap-2 text-sm ${INK}`}>
              <input type="checkbox" id={`fld-attached-${r.id}`} checked={r.attached} class={RADIO}
                onChange={(ev) => update((x) => withAttached(x, r.id, (ev.currentTarget as HTMLInputElement).checked, r.name))} />
              <span><span class="sr-only">{r.name}: </span>Attached bathroom</span>
            </label> : <span />}
            {r.out && <button type="button" data-testid={`pl-room-out-${r.id}`} class={BUTTON} aria-label={`Take out ${r.name}`}
              onClick={() => update((x) => (r.id.startsWith('bedroom-') ? withBedroomTakenOut(x, r.id, r.name) : r.id.startsWith('bath-') ? withBathTakenOut(x, r.id, r.name) : r.id === 'balcony' ? withBalcony(x, false) : withExtra(x, r.id as ExtraKind, false)))}>× Take out</button>}
          </div>}
          {/* A size typed and a level of the room's own, behind one line (R1): open when either is set. */}
          {!simple && <details data-testid={`pl-room-more-${r.id}`} class="mt-2" open={r.typed || !!r.bad || r.level !== null}>
            <summary class={SUMMARY}><span class="sr-only">{r.name}: </span>Your own size or level</summary>
            <div class="mt-1 flex flex-wrap items-end gap-x-3 gap-y-2">
              {side(r, 'l')}{side(r, 'b')}
              <SelectField id={`fld-roomlevel-${r.id}`} class="w-40" label={named(r, 'Level')} value={r.level ? String(r.level) : ''} options={levels}
                onChange={(lv) => update((x) => withRoomLevel(x, r.id, lv ? (Number(lv) as Level) : null, r.name))} />
              {r.typed && <button type="button" data-testid={`pl-room-reset-${r.id}`} class={BUTTON} onClick={() => update((x) => withRoomReset(x, r.id, r.name))}>Planned size</button>}
            </div>
            {r.bad && <p data-testid={`pl-room-bad-${r.id}`} class="mt-1 text-sm text-bad">{r.bad} Until then the planned size is used.</p>}
          </details>}
        </li>)}
      </ul>
      {adds}
  </div>;
}

/**
 * What the estimate assumes, each with its reason (D-UX-08, D-UX-18), behind one line with its count (V1, the owner's
 * answer of 03-10-2026); the ceiling height, a new house's plot and its sewer can be changed here.
 */
/** The estimate's assumptions as rows read at a glance (NEW4): Simple's and Professional's alike. */
export const assumedRows = (v: PlanView): AssumedRow[] => v.assumed.map((a, i) => ({
  id: String(i), what: a.what, value: a.brief, full: a.shown, reason: a.reason, why: beyond(a.why, a.reason) || undefined, own: a.own,
  sources: a.sources.map((x) => ({ what: x.what, ...(x.url ? { url: x.url } : {}) })),
}));

/**
 * Professional's boxes under The home (MODE4b): the ceiling height from the first answer, and a new house's plot and sewer,
 * each a real box holding the estimate's assumption until typed over, then "Yours" with "Put it back". The plot waits for
 * the outline it is drawn round (the area and the floors): nothing missing is defaulted. Each is drawn in The rooms' plan.
 */
export function HomeBoxes({ s, v, update, why }: { s: PlanState; v?: PlanView; update: Update; why: (what: string) => string | undefined }) {
  const bad = heightOf(s.height) === null, unit = sideUnit(s.unit), box = boxRules(s), plot = box.plot, rule = box.house, block = box.block, steelBad = steelOf(s.steel) === null, shed = shedSaid(s), blk = blockSaid(s);
  const plotSide = (which: 'l' | 'b') => plot && <TextField id={`fld-plot-${which}`} class="w-28" label={`Plot ${which === 'l' ? 'length' : 'width'}, ${unit}`} inputMode="decimal"
    value={plot[which]} placeholder={plot.planned[which]} invalid={!!plot.bad} sense={plotSense(s.unit)} onCommit={(t) => update((x) => withPlotSide(x, which, t))} />;
  const ownBox = (k: BlockOwnKey, label: string, mode: 'numeric' | 'decimal', rule: string, row: string) => <div class="max-w-xs"><TextField id={`fld-${k}`} pro label={label} inputMode={mode}
    value={s.own?.[k] ?? ''} byDefault={rule} keepBlank invalid={!!blk[k]} hint={why(row)} said={blk[k]} onCommit={(t) => update((x) => withBlockOwn(x, k, t))} /></div>;
  const blockSide = (which: 'l' | 'b') => block && <TextField id={`fld-plot-${which}`} class="w-28" label={`Plot ${which === 'l' ? 'length' : 'width'}, ${unit}`} inputMode="decimal"
    value={block.plot[which]} placeholder={block.plot.planned[which]} invalid={!!blk.plot} sense={plotSense(s.unit)} onCommit={(t) => update((x) => withPlotSide(x, which, t))} />;
  return <>
    {s.kind === 'factory' && <div class="mt-8 flex flex-wrap items-start gap-x-6 gap-y-8">
      <div class="max-w-xs"><TextField id="fld-height" pro label="Height to the eaves, in metres" inputMode="decimal" value={s.height} byDefault={String(RULE_EAVE)} keepBlank invalid={!!shed.height}
        hint={why('Height to the eaves')} said={shed.height} onCommit={(t) => update((x) => withHeight(x, t))} /></div>
      <div class="max-w-xs"><TextField id="fld-width" pro label="Width of the shed, in metres" inputMode="decimal" value={s.width ?? ''} byDefault={v?.shed?.w ?? ''} keepBlank invalid={!!shed.width}
        hint={why('Shed')} said={shed.width} onCommit={(t) => update((x) => withWidth(x, t))} /></div>
    </div>}
    {/* The building's assumptions in Professional (EST10, EST10b): each shows the rule's figure as Assumed until typed over, then Yours with Put it back. */}
    {s.kind === 'commercial' && <div class="mt-8 flex flex-wrap items-start gap-x-6 gap-y-8">
      <div class="max-w-xs"><TextField id="fld-height" pro label="Floor to floor, in metres" inputMode="decimal" value={s.height} byDefault={String(RULE_STOREY)} keepBlank invalid={!!blk.height}
        hint={why('Floor to floor')} said={blk.height} onCommit={(t) => update((x) => withHeight(x, t))} /></div>
      {block && ownBox('cars', 'Car spaces', 'numeric', String(block.ruleCars), 'Parking')}
      {block && ownBox('bay', 'Columns apart, in metres', 'decimal', block.bay, 'Frame')}
      {block && ownBox('stairs', 'Stairs', 'numeric', String(block.stairs), 'Stairs')}
      {block && ownBox('glass', 'Glass, % of the outer walls', 'decimal', block.glass, 'Façade')}
      {block && ownBox('commons', 'Common areas, % of the floor area', 'decimal', block.commons, 'Common areas')}
    </div>}
    {s.kind === 'commercial' && block && <div class="mt-8"><ProSlot id="pl-lift" mine={s.lift !== undefined} reason={why('Lifts')} onBack={() => update((x) => withLift(x, undefined))}>
      <label for="fld-lift" class="flex min-h-6 items-center gap-2 text-base text-ink">
        <input type="checkbox" id="fld-lift" checked={s.lift ?? block.lift} onChange={(e) => update((x) => withLift(x, (e.currentTarget as HTMLInputElement).checked))} class="h-4 w-4 accent-ink" />
        Lifts
      </label>
    </ProSlot></div>}
    {s.kind === 'commercial' && block && (!v || v.assumed.some((a) => a.what === 'Plot')) && <div class="mt-8"><ProSlot id="pl-plot" mine={block.plot.own} reason={why('Plot')} onBack={() => update(withPlotReset)}>
      <h3 class="text-base font-semibold text-ink">The plot</h3>
      <div class="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">{blockSide('l')}{blockSide('b')}</div>
      {blk.plot && <p data-testid="pl-plot-bad" class="mt-1 text-sm text-bad">{blk.plot}</p>}
    </ProSlot></div>}
    {s.kind !== 'factory' && s.kind !== 'commercial' && <div class="mt-8 max-w-xs"><TextField id="fld-height" pro label="Ceiling height, in metres" inputMode="decimal" value={s.height} byDefault={String(RULE_HEIGHT)} keepBlank invalid={bad}
      hint={why('Ceiling height')} said={bad ? fault(`Type the ceiling height in metres, from 2 to 6, for example 3. Until then the estimate uses ${RULE_HEIGHT} m.`) : undefined} onCommit={(t) => update((x) => withHeight(x, t))} /></div>}
    {s.kind === 'build' && plot && <div class="mt-8"><ProSlot id="pl-plot" mine={plot.own} reason={why('The plot')} onBack={() => update(withPlotReset)}>
      <h3 class="text-base font-semibold text-ink">The plot</h3>
      <div class="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">{plotSide('l')}{plotSide('b')}</div>
      {plot.bad && <p data-testid="pl-plot-bad" class="mt-1 text-sm text-bad">{plot.bad} Until then the planned plot is used.</p>}
      
    </ProSlot></div>}
    {/* The structure's two linked figures (UX-39.2): the lift, in or out, and the steel a sq ft; each the rule's for its floors until changed. */}
    {s.kind === 'build' && rule && <div class="mt-8"><ProSlot id="pl-lift" mine={s.lift !== undefined} reason={why('Lift') ?? rule.liftWhy} onBack={() => update((x) => withLift(x, undefined))}>
      <label for="fld-lift" class="flex min-h-6 items-center gap-2 text-base text-ink">
        <input type="checkbox" id="fld-lift" checked={s.lift ?? rule.lift} onChange={(e) => update((x) => withLift(x, (e.currentTarget as HTMLInputElement).checked))} class="h-4 w-4 accent-ink" />
        A lift
      </label>
      
    </ProSlot></div>}
    {s.kind === 'build' && rule && <div class="mt-8 max-w-xs"><TextField id="fld-steel" pro label="Steel, in kg a sq ft" inputMode="decimal" value={s.steel ?? ''} byDefault={rule.steel} keepBlank invalid={steelBad}
      hint={`${why('Structure') ?? ''} ${rule.band} kg fits these floors.`.trim()} said={steelBad ? fault(`Type the steel in kg a sq ft, from 1 to 10, for example 4. Until then the estimate uses ${rule.steel} kg.`) : undefined}
      onCommit={(t) => update((x) => withSteel(x, t))} /></div>}
    {s.kind === 'build' && <div class="mt-8"><ProSlot id="pl-sewer" mine={s.sewer} reason={why('Water')} onBack={() => update((x) => withSewer(x, false))}>
      <label for="fld-sewer" class="flex min-h-6 items-center gap-2 text-base text-ink">
        <input type="checkbox" id="fld-sewer" checked={s.sewer} onChange={(e) => update((x) => withSewer(x, (e.currentTarget as HTMLInputElement).checked))} class="h-4 w-4 accent-ink" />
        The city's sewer reaches my plot
      </label>
    </ProSlot></div>}
  </>;
}

/**
 * A figure of the reader's that the rest of the case no longer fits (UX-39.3): why, the values that fit and one tap that puts
 * one in. Shown on the field it is about in Professional, and in Simple under the home's questions (`Misfits`).
 */
export function MisfitNote({ m, update }: { m: PlanView['misfits'][number] | Misfit; update: Update }) {
  const d = 'drawn' in m ? m.drawn : undefined;
  return <div role="status" data-testid={`pl-misfit-${m.field}`} class="mt-1 text-sm">
    <p class="max-w-prose text-pretty text-ink-muted">{m.why}</p>
    {/* Drawn to scale as typed, beside the same house with the usual figure (MODE1c, ledger UX-39.7): one scale for both. */}
    {d && <div data-testid={`pl-misfit-${m.field}-drawn`} class={`mt-3 grid gap-x-6 gap-y-4 ${d.usual ? 'sm:grid-cols-2' : ''}`}>
      <figure class="min-w-0"><figcaption class="text-xs font-medium text-ink">{d.words.typed}</figcaption>
        <Sketch d={d.typed} id={`pl-misfit-${m.field}-typed`} class="mt-1 block" /></figure>
      {d.usual && <figure class="min-w-0"><figcaption class="text-xs text-ink-muted">{d.words.usual}</figcaption>
        <Sketch d={d.usual} id={`pl-misfit-${m.field}-usual`} class="mt-1 block" /></figure>}
    </div>}
    <button type="button" data-testid={`pl-misfit-${m.field}-take`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => update((x) => withTake(x, m.take))}>{m.takeText}</button>
  </div>;
}
/** The reader's figures that no longer fit (UX-39.3), each with its fix: Simple's list under the home's questions, and in
 *  both ways all of them together on the estimate's page (Rahul, 09-12-2026), with one tap to take every fix. */
export function Misfits({ v, update, testid = 'pl-misfits', all = false }: { v?: PlanView; update: Update; testid?: string; all?: boolean }) {
  if (!v?.misfits.length) return null;
  const n = v.misfits.length;
  return <div data-testid={testid} class="mt-8 max-w-[44rem]">
    <h3 class="text-base font-semibold text-ink">{n === 1 ? 'One of your figures is outside the usual rules' : `${n} of your figures are outside the usual rules`}</h3>
    <p class="mt-1 text-sm text-ink-muted">The estimate uses them as you typed them. Your city’s bye-laws and whoever draws the plan decide; take the usual figure if you wish.</p>
    {v.misfits.map((m) => <div key={m.field}><p class="mt-3 text-sm font-medium text-ink">{m.what}</p><MisfitNote m={m} update={update} /></div>)}
    {all && n > 1 && <button type="button" data-testid={`${testid}-all`} class={`mt-4 ${LINK_BUTTON}`} onClick={() => update((x) => v.misfits.reduce((y, m) => withTake(y, m.take), x))}>Take all {n} usual figures</button>}
  </div>;
}

/** What can change the decision (V1), largest first: the verdict's one list to check; the rest are Professional's. */
export function Flags({ v }: { v: PlanView }) {
  return v.flags.length > 0 ? <ul data-testid="pl-flags" class="mt-4 list-disc space-y-1 border-l-2 border-ink-muted py-1 pl-8 text-sm text-ink">
    {v.flags.map((f) => <li key={f}>{f}</li>)}
  </ul> : null;
}
/** The other things to check, Professional's, under The finish. */
export function Notes({ v }: { v: PlanView }) {
  return v.notes.length > 0 ? <details data-testid="pl-notes" class="mt-6">
    <summary class={SUMMARY}>Other things to check ({v.notes.length})</summary>
    <ul class={`mt-2 list-disc space-y-1 pl-5 text-sm ${INK}`}>{v.notes.map((f) => <li key={f}>{f}</li>)}</ul>
  </details> : null;
}

/** The document's own facts, asked once, then the planning estimate as a PDF, an Excel copy and a Word copy. */
/** The estimate's missing facts, each a link to its box (UXR7, as on the CMA and the report). */
const DOC_LINK = docLink([['The owner', 'fld-pl-owner'], ['The property', 'fld-pl-property'], ['The lender', 'fld-pl-lender'],
  ['Prepared by', 'fld-pl-preparedBy']]);
/** `plan`: the rooms as drawn, for the papers' plan annex (PLAN1). */
export function PlanDownload({ s, p, update, bare, plan }: { s: PlanState; p: PlanPreview; update: Update; bare?: boolean; plan?: PlanSheet }) {
  const f = s.doc, set = (patch: Partial<PlanFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  const own = planDocNeeds(f), firm = useFirm();
  const bill = (kind: FileKind) => {
    // A plan held here: no "Made with Arthaganit" on the bill either (D-BIZ-40).
    const now = new Date(), b = billDoc(s, p, isoDate(now)), d = b && planHeld() ? unmarked(b) : b;
    save(firm && d ? { ...d, firm } : d, kind, billFileName(s, kind), now);
  };
  const field = (id: keyof PlanFacts, label: string, hint?: string) =>
    <TextField id={`fld-pl-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])} onCommit={(t) => set({ [id]: t })} />;
  const body = <>
    <p class={`mt-2 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      {field('owner', W.owner)}
      {field('property', W.property)}
      {field('lender', W.lender, SHARED.lender)}
      {field('preparedBy', W.preparedBy, W.preparedByHint)}
    </div>
    <div class="mt-6">
      <p data-testid="pl-doc-status" class={`${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!own.length && <Tick />}{planDocStatus(s, p)}</p>
      {own.length > 0 && <ul data-testid="pl-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink">{own.map(DOC_LINK)}</ul>}
      <Stack
        doc={previewStackDoc(planDoc(s, p, isoDate(new Date()), plan), {
          kicker: 'Construction estimate',
          title: f.owner?.trim() || 'Cost Estimate',
          sub: f.property?.trim() || undefined,
          facts: [
            ['Owner', f.owner ?? ''],
            ['Property', f.property ?? ''],
            ['Lender', f.lender ?? ''],
          ],
        })}
        pages={[]}
        only={3}
        tid="est-stack"
      >
        <Downloads pre="pl" cards doc={(today) => planDoc(s, p, today, plan)} name={(kind) => planFileName(s, p, kind)} />
        <InAppNote id="pl-in-app" />
      </Stack>
    </div>
    <div class="mt-6">
      <p class={HINT}>{W.bill}</p>
      <div class="mt-3 flex w-fit flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
        <button type="button" data-testid="pl-bill-pdf" class={BUTTON} onClick={() => bill('pdf')}>Bill as PDF</button>
        <button type="button" data-testid="pl-bill-xlsx" class={BUTTON} onClick={() => bill('xlsx')}>Bill as Excel</button>
        <button type="button" data-testid="pl-bill-docx" class={BUTTON} onClick={() => bill('docx')}>Bill as Word</button>
      </div>
    </div>
  </>;
  return bare ? <div id="pl-download">{body}</div> : <Section id="pl-download" title="Download the planning estimate">{body}</Section>;
}

