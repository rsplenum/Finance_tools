/**
 * The CMA's parts (C1, made one form in heads by MODE4c, ledger UX-24): the figures typed in, heads down and years across
 * (`Grid`: the three audited years under the books, the estimate for the year now running and the projection for the next
 * under the sales), the boxes Professional adds under each head, and the check: the verdict against a lender's levels
 * (Levels.tsx, MV4), the counter of what is left, how the gap is met, Forms I to VI and the ratios, what is assumed and the
 * downloads. The page that puts them in heads is `Front.tsx`. Figures: engine/cma.ts and engine/cma-plan.ts only, via
 * model.ts and levers.ts.
 */
import { TellUs } from '../worked/Stop';
import { PartnersBoxes } from '../Partners';
import { DuesBoxes } from '../Dues';
import { duesYears } from '../dues-in';
import { autofill, afterDraw, BUTTON, keepYears, CellInput, Choice, Counter, Dash, FILLED, focusBox, Folded, HINT, How, Ledger, Section, STATE, TextField, Tick, InAppNote, Verdict, answerRule, LINK_BUTTON, goTo } from '../fields';
import { Downloads } from '../Downloads';
import { isoDate } from '../download';
import { Stack, previewStackDoc } from '../worked/Stack';
import { boxSaid } from '../ids';
import { cmaDoc, docNeeds, docStatus, fileName } from './document';
import { Levels } from './Levels';
import { W } from './words';
import { SideBySide, Y, YearByYear, type YearItem } from '../worked/YearByYear';
import { fault, misread, SHARED } from '../words';
import { BORROWERS } from '../../../engine/tax';
import { CompanyRegime } from '../CompanyRegime';
import { ALL_ANSWERED, questionsLeft, verdictWords, workWords } from '../verdict';
import { RatioYears } from '../worked/RatioYears';
import { fyLabels, type HeadId, type YearId } from '../../../engine/cma';
import type { Ahead } from '../../../engine/cma-ahead';
import { assumptionsFor, type CmaWay } from './choices';
import { CASE_CHOICES, COLLATERAL_HINT, levelsOf, type CmaChange, type CmaLevers, type LevelsView } from './levers';
import { cellInto, type Left } from './heads';
import { rupees as rs } from '../money';
import { useRef } from 'preact/hooks';
import { useCentred, useSwipe } from '../worked/swipe';
import { LossesBoxes } from '../Losses';
import {
  ASSUMED_SET, HEADS, amountOf, columnsOf, startYearOf, subtotals, tidyAmount,
  type CmaFacts, type CmaPreview, type CmaState, type DscrView, type FundingYear, type ViewRow, type ViewTable,
} from './model';

export type Update = (f: (s: CmaState) => CmaState) => void;
/** What the plan used wrote over a box, said under it until undone or kept (MV4). */
export type Was = (field: string) => string | undefined;
const MUTED = 'text-ink-muted';
/** The year today's date falls in, April to March: the year now running unless the user picks another (PROJ1b). */
const today = startYearOf(new Date());
const KIND = { audited: 'audited', estimate: 'estimate', projection: 'projection' } as const;
/** FLOW1: a run of years of one kind named once, after its years: "2023-24, 2024-25, 2025-26, audited", never the kind each time. */
const firstOfKind = <T extends { kind: string }>(cols: T[], i: number) => i === 0 || cols[i - 1].kind !== cols[i].kind;
const yearsLine = (cols: { fy: string; kind: keyof typeof KIND }[]) => cols.filter((_, i) => firstOfKind(cols, i)).map((c) => {
  const run = cols.filter((x) => x.kind === c.kind);
  return `${run.map((x) => x.fy).join(', ')}, ${KIND[c.kind]}`;
}).join('; ');
const bad = (t: string) => !!t.trim() && amountOf(t) === undefined;
/** A figure of the books typed that the engine cannot read: kept as typed, flagged (D-UX-438). */
export const cellBad = bad;
/** The limit today as typed, when it cannot be taken: what is wrong and what to type, under its box and on its line in the review. */
export const existingProblem = (t: string): string | undefined => { const n = amountOf(t); return !t.trim() ? undefined : n === undefined ? misread.amount('today’s limit', '70,00,000 or 70 L') : n < 0 ? fault('Type today’s limit as 0 or more.') : undefined; };

/** The limit held today, from all banks: the one figure of the limit head Simple asks too. */
export function ExistingBox({ s, update, onNone }: { s: CmaState; update: Update; onNone?: () => void }) {
  const say = existingProblem(s.existingLimit);
  return <div class="mt-4 max-w-sm">
    <TextField id="fld-cma-existing" label={W.existing} hint={W.existingHint} unit="₹" inputMode="decimal" value={s.existingLimit}
      tidy={tidyAmount} invalid={!!say} said={say}
      onCommit={(existingLimit) => update((x) => ({ ...x, existingLimit }))} />
    {onNone && !s.existingLimit.trim() && <button type="button" data-testid="cma-none-existing" class={`${LINK_BUTTON} mt-1`} onClick={onNone}>None</button>}
  </div>;
}

/** Fresh or enhanced, or a renewal: it sets the lender's levels (MV4). Professional's, off Simple's path (rule 17). */
export function CaseBox({ s, update }: { s: CmaState; update: Update }) {
  return <Choice name="fld-cma-case" legend="The limit you ask for" options={CASE_CHOICES} value={s.loanCase || undefined} columns
    onChange={(loanCase) => update((x) => ({ ...x, loanCase }))} />;
}

/** The year now running, today's unless changed (PROJ1b). */
export function YearBox({ s, update }: { s: CmaState; update: Update }) {
  return <Choice name="fld-cma-year" legend={W.year} value={String(s.startYear)} onChange={(y) => update((x) => ({ ...x, startYear: Number(y) }))}
    options={[today - 1, today, today + 1].map((y) => ({ value: String(y), label: fyLabels(y).est, hint: y === today ? W.yearToday : W.yearOther(fyLabels(y).a3) }))} />;
}

/** Who runs the business, for the tax in the years ahead; a firm's partners once it is said to be a firm (T13, LAW1b). */
export function TaxByBox({ s, update, was }: { s: CmaState; update: Update; was: Was }) {
  return <div>
    <Choice name="fld-cma-taxby" legend={SHARED.borrower} options={BORROWERS.map((b) => ({ value: b.id, label: b.label }))} value={s.taxBy || undefined}
      onChange={(taxBy) => update((x) => ({ ...x, taxBy }))} />
    <p class={HINT}>{was('fld-cma-taxby') ?? W.taxByHint}</p>
    <CompanyRegime id="fld-cma-regime" class="mt-4" company={s.taxBy === 'company'} value={s.companyRegime} onChange={(companyRegime) => update((x) => ({ ...x, companyRegime }))} />
    {s.taxBy === 'firm' && <PartnersBoxes id="fld-cma-partners" class="mt-4 max-w-xl" value={s.partners} onChange={(f) => update((x) => ({ ...x, partners: f(x.partners ?? {}) }))} />}
    {/* T6 (LAW1c): dues unpaid at the return's date, for every borrower: the books' year's paid in the years ahead. */}
    <DuesBoxes id="fld-cma-dues" class="mt-4 max-w-xl" years={duesYears([fyLabels(s.startYear).est, fyLabels(s.startYear).proj])} value={s.dues} onChange={(f) => update((x) => ({ ...x, dues: f(x.dues ?? {}) }))} />
  </div>;
}

/** TAX1's leftover: the losses the latest return carries into the estimate's year, each business loss with its year. */
export function LossesBox({ s, update }: { s: CmaState; update: Update }) {
  return <fieldset id="cma-losses" data-testid="cma-losses" class="max-w-xl">
    <legend class="text-ink">{W.lossesTitle}<span class={`block text-sm ${MUTED}`}>{W.lossesHint}</span></legend>
    <LossesBoxes value={s.losses} first={fyLabels(s.startYear).est} count={false} other={false} onChange={(set) => update((x) => ({ ...x, losses: set(x.losses ?? {}) }))} />
  </fieldset>;
}

/** The intangible assets in the books, taken off the net worth for TOL/TNW, for the years given. */
export function IntangiblesBox({ s, update, years }: { s: CmaState; update: Update; years: YearId[] }) {
  return <fieldset>
    <legend class="text-ink">{W.intangibles}<span class={`block text-sm ${MUTED}`}>{W.intangiblesHint}</span></legend>
    <div class="mt-2 grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
      {columnsOf(s.startYear).filter((c) => years.includes(c.id)).map((c) => <TextField key={c.id} id={`fld-cma-intangibles-${c.id}`} label={`${c.fy} (${KIND[c.kind]})`} unit="₹" inputMode="decimal"
        value={s.intangibles[c.id]} tidy={tidyAmount} invalid={bad(s.intangibles[c.id])} said={bad(s.intangibles[c.id]) ? misread.amount(`the intangible assets of ${c.fy}`, '5,00,000 or 5 L') : undefined}
        onCommit={(t) => update((x) => ({ ...x, intangibles: { ...x.intangibles, [c.id]: t } }))} />)}
    </div>
  </fieldset>;
}

/** Promoters' unsecured loans counted as the owners' funds, only when they stay in till the bank is repaid. */
export function QuasiBox({ s, update, was }: { s: CmaState; update: Update; was: Was }) {
  return <label class="flex items-start gap-2 text-ink">
    <input id="fld-cma-quasi" type="checkbox" class="mt-1" checked={s.quasi} onChange={(e) => { const quasi = (e.currentTarget as HTMLInputElement).checked; update((x) => ({ ...x, quasi })); }} />
    <span>Count unsecured loans from promoters as the owners’ funds<span class={`block text-sm ${MUTED}`}>{was('fld-cma-quasi') ?? 'Only when they stay in the business till the bank’s loan is repaid.'}</span></span>
  </label>;
}

/** The collateral's market value, for the security cover. */
export function CollateralBox({ s, update, was }: { s: CmaState; update: Update; was: Was }) {
  return <div class="max-w-sm">
    <TextField id="fld-cma-collateral" label="Collateral’s market value (0 if none)" hint={was('fld-cma-collateral') ?? COLLATERAL_HINT} unit="₹" inputMode="decimal" value={s.collateral}
      tidy={tidyAmount} invalid={bad(s.collateral)} said={bad(s.collateral) ? misread.amount('the collateral’s value', '50,00,000 or 50 L') : undefined}
      onCommit={(collateral) => update((x) => ({ ...x, collateral }))} />
  </div>;
}

/** The questions the verdict still waits on beyond the figures (RC-4): whether the limit is fresh or a renewal, and the
 * collateral while the security cover waits for it; "All questions answered" only once neither is open. */
/** Each column of a form spans its heads and its subtotals (11 + 2 and 14 + 3), so the rows line up across the years; the
 * years' line is the strip above them. */
const SPAN = { II: '@min-[36rem]:row-span-13', III: '@min-[36rem]:row-span-17' } as const;
const SUBTOTALS = { II: ['Gross profit', 'Net profit'], III: ['Total liabilities', 'Total assets', 'Balance sheet'] } as const;
/** How sure a year's figures are, drawn on its head (UX9, review finding 3): audited solid, the estimate dashed, the
 * projection dashed and lighter, as the answer's rule is solid once final (docs/archive/DESIGN-SITE.md). */
const SURE = { audited: 'border-ink', estimate: 'border-dashed border-ink', projection: 'border-dashed border-ink-muted' } as const;

/** The figures of one form, the full width from 1024 px, heads down and years across (UX9, review finding 3); below, a
 * card a year, each cell named by its row (review finding 13; docs/DESIGN.md, Table). One set of fields serves both, a
 * year at a time down its column, so Tab follows the eye at every width (F19); the cells keep `px-2` and `min-w-28`, so
 * a typed figure is never cut (finding 1). Under each year its subtotals from the engine, "—" until their figures are in,
 * and once the balance sheet's are, whether it balances. */
export function Grid({ form, title, s, update, was, year: asked, pick, pencil, years, sfx = '' }: { form: 'II' | 'III'; title: string; s: CmaState; update: Update; was: Was; year: YearId; pick: (y: YearId) => void; pencil?: (y: YearId, h: HeadId) => boolean;
  /** The years this grid holds (MODE4c): the audited ones under the books, the estimate and projection under the sales. */
  years: YearId[];
  /** Said after the grid's own ids and test ids, so two grids on one page never share one (`-ahead` for the years ahead). */
  sfx?: string }) {
  const cols = columnsOf(s.startYear).filter((c) => years.includes(c.id)), heads = HEADS.filter((h) => h.form === form);
  const year = cols.some((c) => c.id === asked) ? asked : cols[cols.length - 1].id, n = `--years:${cols.length}`;
  // "Next year" under the balance sheet: that year's first box, the years' buttons in view above it.
  const next = cols[cols.findIndex((c) => c.id === year) + 1];
  const onNext = (y: YearId) => { pick(y); afterDraw(() => { document.querySelector(`[data-testid="cma-year-pick${sfx}"]`)?.scrollIntoView({ block: 'start' });
    focusBox(document.getElementById(`fld-cma-${y}-${HEADS[0].id}`), { preventScroll: true }); }); };
  const hint = (h: (typeof heads)[number]) => 'hint' in h && h.hint ? <span class={`block text-xs ${MUTED}`}>{h.hint}</span> : null;
  const sums = cols.map((c) => subtotals(s, c.id)), blocked = sums.find((t) => t.blocked)?.blocked;
  const ROW = 'mt-2 flex items-center justify-between gap-3 @min-[36rem]:mt-0 @min-[36rem]:border-b @min-[36rem]:border-line @min-[36rem]:py-1';
  // Where the head is wide enough the years' heads are one strip above the rows (UX9b); each year's group is named for a
  // screen reader, and narrower each card carries its own head. The strip no longer sticks: the rail of heads holds that
  // place under the top bar (MODE4c), and two pinned strips would cover each other.
  const head = (c: (typeof cols)[number]) => <><span aria-hidden="true" class={`absolute inset-x-0 top-0 border-t-2 ${SURE[c.kind]}`} />{c.fy}</>;
  return <Section sub id={`form-${form}${sfx}`} title={title}>
    {form === 'II' && !sfx && <>
      {/* Where one year shows at a time its buttons name the years, so the line does not (UXR6). */}
      <p data-testid="cma-years" class={`mt-2 ${HINT}`}>
        <span class="@max-[36rem]:hidden">Years: {yearsLine(cols)}. </span>{W.typing}
      </p>
    </>}
    {/* The years' buttons head both forms, so the balance sheet changes year where it is (the owner, 01-11-2026). */}
    <div role="group" aria-label="The year shown" data-testid={`cma-year-pick${form === 'II' ? '' : '-III'}${sfx}`} style={`grid-template-columns:repeat(${cols.length},minmax(0,1fr))`} class="mt-4 grid gap-1 @min-[36rem]:hidden">
      {cols.map((c) => <button key={c.id} type="button" aria-current={c.id === year ? 'true' : undefined} data-testid={form === 'II' ? `cma-year-${c.id}` : `cma-year-III-${c.id}`} onClick={() => pick(c.id)}
        class={`flex min-h-11 flex-col items-center justify-center rounded-full px-0.5 text-sm font-medium whitespace-nowrap num ${c.id === year ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'}`}>
        {c.fy}<span aria-hidden="true" class={`mt-1 w-8 border-t-2 ${SURE[c.kind]}`} /><span class="sr-only">, {KIND[c.kind]}</span></button>)}
    </div>
    <div aria-hidden="true" data-years-strip data-testid={`cma-years-${form}${sfx}`} style={n} class="mt-3 hidden text-sm @min-[36rem]:grid @min-[36rem]:grid-cols-years @min-[36rem]:gap-x-3">
      <p class="flex items-end border-b border-line py-2 pr-3 font-medium text-ink-muted">₹</p>
      {cols.map((c) => <p key={c.id} class="relative flex flex-col items-end justify-end border-b border-line pt-2 pb-2 font-medium whitespace-nowrap text-ink-muted">
        {head(c)}<span class={`text-xs font-normal ${MUTED}`}>{KIND[c.kind]}</span></p>)}
    </div>
    <div data-years-grid data-testid={`cma-input-${form}${sfx}`} style={n} class="mt-3 space-y-3 text-sm @min-[36rem]:mt-0 @min-[36rem]:grid @min-[36rem]:grid-flow-col @min-[36rem]:grid-cols-years @min-[36rem]:gap-x-3 @min-[36rem]:space-y-0">
      <div class={`@max-[36rem]:hidden @min-[36rem]:grid @min-[36rem]:grid-rows-subgrid ${SPAN[form]}`}>
        {heads.map((h) => <p key={h.id} class="flex flex-col justify-center border-b border-line py-1.5 pr-3 text-ink">{h.label}{hint(h)}</p>)}
        {SUBTOTALS[form].map((l, i) => <p key={l} class={`flex items-center py-1.5 pr-3 font-semibold text-ink ${i ? '' : 'border-t border-t-ink/25'} border-b border-line`}>{l}</p>)}
      </div>
      {cols.map((c, k) => { const t = sums[k], d = t.differs;
        const fig = (n: number | undefined, what: string) => n === undefined || t.blocked ? <Dash what={`${what}, ${c.fy}`} />
          : <span class={c.kind === 'projection' ? MUTED : 'text-ink'}>{rs(n)}</span>;
        const cells = form === 'II' ? [fig(t.grossProfit, 'Gross profit'), fig(t.netProfit, 'Net profit')]
          : [fig(t.liabilities, 'Total liabilities'), fig(t.assets, 'Total assets'), d === undefined || t.blocked ? <Dash what={`Whether the balance sheet balances, ${c.fy}`} />
            : !d ? <span data-testid={`cma-balance-${c.id}`} class={`${STATE} justify-end text-ink`}><Tick />Balances</span>
            : <span data-testid={`cma-balance-${c.id}`} class={`${STATE} justify-end text-warn`}>Differs by {rs(Math.abs(d))}</span>];
        return <div key={c.id} role="group" aria-label={`${c.fy}, ${KIND[c.kind]}`} data-testid={`cma-input-${form}-${c.id}`}
          class={`rounded-card bg-surface p-3 ${c.id === year ? '' : '@max-[36rem]:hidden'} @min-[36rem]:grid @min-[36rem]:grid-rows-subgrid ${SPAN[form]} @min-[36rem]:rounded-none @min-[36rem]:bg-transparent @min-[36rem]:p-0`}>
          <p class="relative pt-2 font-medium text-ink @min-[36rem]:hidden">{head(c)}<span class={`ml-2 text-xs font-normal ${MUTED}`}>{KIND[c.kind]}</span></p>
          {heads.map((h) => { const id = `fld-cma-${c.id}-${h.id}`, v = s.figures[c.id][h.id]; return <div key={h.id} class={ROW}>
            <label for={id} class="text-ink @min-[36rem]:hidden">{h.label}{hint(h)}</label>
            <div class="w-36 shrink-0 @min-[36rem]:w-full">
              <CellInput id={id} name={`${h.label}, ${c.fy}`} value={v} decimal tidy={tidyAmount} invalid={bad(v)} changed={was(id)} pencil={pencil?.(c.id, h.id)}
                onCommit={(t) => update((x) => cellInto(x, c.id, h.id, t))} />
            </div>
          </div>; })}
          {cells.map((x, i) => <div key={i} data-testid={`cma-sum-${form}-${c.id}-${i}`} class={`${ROW} py-1 num ${i ? '' : 'border-t border-t-ink/25 pt-2 @min-[36rem]:pt-1'}`}>
            <span class="font-semibold text-ink @min-[36rem]:hidden">{SUBTOTALS[form][i]}</span><span class="text-right font-semibold @min-[36rem]:w-full @min-[36rem]:px-2">{x}</span>
          </div>)}
        </div>; })}
    </div>
    {blocked && <><p class="mt-2 text-sm text-bad">{blocked}</p><TellUs class="mt-1 text-sm text-ink" /></>}
    {form === 'III' && next && <p class="mt-2 @min-[36rem]:hidden"><button type="button" data-testid={`cma-next-year${sfx}`} class={LINK_BUTTON} onClick={() => onNext(next.id)}>Next year: {next.fy}</button></p>}
  </Section>;
}

/** One of the forms, its years across; it scrolls sideways inside itself on a phone. */
export function FormTable({ t, wide }: { t: ViewTable; wide: boolean }) {
  // A sheet lying flat: only the answer's casts the shadow (UX8, D-UX-106).
  // Forms I and V open from 1024 px; on a phone all six closed, so the download is near the answer (UXR6, S20).
  return <details open={wide && (t.id === 'form1' || t.id === 'form5')} class="paper mt-4 rounded-card">
    <summary class="flex min-h-11 cursor-pointer items-center px-4 py-2 font-medium text-ink">{t.title}</summary>
    {t.columns.length > 1 && <FormCards t={t} />}
    <div class={`overflow-x-auto px-4 pb-4${t.columns.length > 1 ? ' max-sm:hidden' : ''}`} tabIndex={0} role="region" aria-label={t.title}><FormGrid t={t} /></div>
  </details>;
}

/**
 * Below 640 px a form is a card a year, latest first, swiped sideways (POL3, UX-32 §5): eight-digit figures never sit
 * 10 px apart, and the year a reader looks for first is the one on screen. The unit is said once, in the card's head.
 */
function FormCards({ t }: { t: ViewTable }) {
  const order = t.columns.map((c, k) => ({ c, k })).reverse();
  // The shared swipe (twins row swipe): a finger and a trackpad scroll the deck natively, a mouse drag steps a year.
  const deck = useRef<HTMLOListElement>(null);
  const [centred] = useCentred(deck, order.length);
  const toCard = (i: number) => {
    const el = deck.current, c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c || el.scrollWidth <= el.clientWidth + 2) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: c.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft), behavior: still ? 'auto' : 'smooth' });
  };
  const swipe = useSwipe((by) => toCard(Math.max(0, Math.min(order.length - 1, centred + by))), true);
  // The list scrolls and snaps; it takes focus, so a keyboard can move it too (axe: scrollable-region-focusable).
  return <div role="region" aria-label={`${t.title}, a card a year, latest first`} class="pb-4 sm:hidden">
  <ol ref={deck} {...swipe} tabIndex={0} data-testid={`cma-${t.id}-cards`} data-at={centred} class="relative flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 focus-visible:outline-2 focus-visible:outline-focus">
    {order.map(({ c, k }) => <li key={c} data-year={c} class="w-[85%] shrink-0 snap-start rounded-card border border-line bg-field px-4 py-3">
      <p class="flex items-baseline justify-between gap-3 border-b border-ink pb-1.5"><span class="font-semibold text-ink">{c}</span><span class="text-xs text-ink-muted">{t.first}</span></p>
      <dl class="text-sm">
        {t.rows.map((r, i) => r.kind === 'head'
          ? <dt key={i} class="pt-3 pb-0.5 text-xs font-semibold text-ink-muted">{r.label}</dt>
          : <div key={i} class={`flex items-baseline justify-between gap-3 py-1 ${r.kind ? 'border-t border-ink/25 font-semibold' : ''}`}>
            <dt class="text-ink">{r.label}</dt><dd class="shrink-0 num text-ink">{r.values[k]}</dd></div>)}
      </dl>
    </li>)}
  </ol></div>;
}

/** A form's rows under its columns. */
function FormGrid({ t }: { t: ViewTable }) {
  const cols = t.columns.length + 1;
  return <table data-testid={`cma-${t.id}`} class="w-full border-collapse text-sm">
    <thead><tr class="border-b border-line">
      <th scope="col" class="py-2 pr-3 text-left font-medium text-ink-muted">{t.first}</th>
      {t.columns.map((c) => <th key={c} scope="col" class="px-2 py-2 text-right font-medium whitespace-nowrap text-ink-muted">{c}</th>)}
    </tr></thead>
    <tbody>
      {t.rows.map((r, i) => r.kind === 'head'
        ? <tr key={i}><th colSpan={cols} scope="colgroup" class="pt-3 pb-1 text-left text-xs font-semibold tracking-wide text-ink-muted uppercase">{r.label}</th></tr>
        : <tr key={i} class={`border-b border-line ${r.kind ? 'border-t border-t-ink/25' : ''}`}>
          <th scope="row" class={`min-w-48 py-1.5 pr-3 text-left ${r.kind ? 'font-semibold' : 'font-normal'} text-ink`}>{r.label}</th>
          {r.values.map((x, k) => <td key={k} class={`px-2 py-1.5 text-right whitespace-nowrap num ${r.kind ? 'font-semibold' : ''} text-ink`}>{x}</td>)}
        </tr>)}
    </tbody>
  </table>;
}

/**
 * The DSCR year by year, the strip the DSCR and the project report draw (TWIN3): each year's cash available (A) against
 * its debt service (B) on a card, a turn of the wheel to the next year; it opens on the projection. The years side by side
 * on a wide screen, a tap away. Every figure is the engine's (engine/cma.ts), as the view model words it.
 */
export function DscrYears({ t }: { t: DscrView }) {
  const dscr = t.rows.find((r) => r.kind === 'ratio');
  const items: YearItem<ViewRow>[] = t.keys.map((y, k) => ({
    key: y.key, lines: t.rows, at: (l) => l.values[k] ?? '', n: (l) => l.n?.[k],
    // FLOW1: the kind is the card's own head ("2025-26 (audited)") and the wide view's column, said once, never on every tile.
    tile: { r: dscr?.values[k] ?? '', name: y.fy }, head: t.columns[k],
  }));
  return <YearByYear pre="cma-dscr-" title={t.title} sub={<>{W.dscr.sub} {Y.sum}</>} items={items} start="proj">
    <SideBySide label={t.title}><FormGrid t={t} /></SideBySide>
  </YearByYear>;
}

/**
 * The answer, pinned beside the figures from 1024 px (UX8, D-UX-106) and there from load: one counter of what is still
 * needed, opening to the list; the limit, the limit now and the current ratio with "—" until known, never 0 (review
 * finding 2); then the plan used and the lender's levels.
 */
/** To "Make it viable" from the verdict: opened if closed, its plan at the top of the screen with the focus. */
const toViable = () => {
  const b = document.getElementById('cma-viable');
  if (!b) return;
  if (b.getAttribute('aria-expanded') !== 'true') b.click();
  afterDraw(() => {
    const t = document.querySelector<HTMLElement>('[data-testid="cma-plan"], [data-testid="cma-viable-box"]') ?? b;
    t.scrollIntoView({ block: 'start' });
    t.focus({ preventScroll: true });
  }, 2);
};

export function Result({ s, p, update, use, used, undo, keep, left, go, said = [], stopped }: { s: CmaState; p: CmaPreview; update: Update; use: (l: CmaLevers) => void; used: CmaChange[]; undo: () => void; keep: () => void;
  /** What is still to answer, every head's (MODE4c): the counter's count and its chips, each opening its box. */
  left: Left[]; go: (to?: string) => void;
  /** The reading above says the engine's reason (EDGE1): the count and the block are not said again. */
  stopped?: boolean;
  /** What the reading above already says (CUT1, say it once): the limit and today's, in its bars; this card then leaves them out. */
  said?: ('limit' | 'today')[] }) {
  const v = p.view, last = columnsOf(s.startYear).at(-1)?.fy ?? '';
  const outline = [`Limit by the turnover method, ${last}`, 'Limit you have today', `Current ratio, ${last}`];
  const now = amountOf(s.existingLimit);
  // The verdict is the card's first line (UXR6, UXR1's S17), so at 1280 px it is above the fold; the levels under it.
  const lv = v && !p.blocked ? levelsOf(s) : undefined, checks = lv?.checks;
  const count = (k: string) => checks?.filter((c) => c.verdict === k).length ?? 0;
  const to = (n: Left) => ({ to: n.to ?? 'step-figures-h', what: n.what, onClick: (e: Event) => { e.preventDefault(); go(n.to); } });
  // RC-4: the gap the red verdict is about, in rupees: the bank borrowing planned above the limit by the turnover method,
  // the engine’s own figure (`Cma.over`, rule 12), never worked out on the page.
  const lim = v?.limits.find((l) => l.key === 'limit'), plan = v?.limits.find((l) => l.key === 'proposed'), gap = lim && plan ? v?.over : undefined;
  return <section id="result" aria-labelledby="result-h" class="max-w-3xl">
    <h2 id="result-h" tabIndex={-1} class="sr-only">The CMA data</h2>
    <div class="paper shadow-paper rounded-card p-4 sm:p-6">
      {lv?.checks && <Verdict second q={W.asked} id={lv.misses ? 'cma-misses' : 'cma-verdict'} work={workWords(count('misses'), lv.waiting ?? 0)} rule={answerRule(!p.needs.length)}
        text={lv.misses ? `${gap ? `The bank borrowing planned is ${gap} more than the limit. ` : ''}${lv.misses}` : `${verdictWords('benchmark', lv.counted ?? lv.checks.length, 0, lv.waiting ?? 0)}${lv.benchmarks ? ', as you changed them' : ''}.`} />}
      {/* The way forward beside the red verdict (RC-2): Make it viable opens and comes to the top of the screen. */}
      {lv?.misses && <button type="button" data-testid="cma-to-viable" class={`mt-3 ${FILLED}`} onClick={toViable}>Make it viable</button>}
      {/* All answered and the answer above: the step bar says so once (CUT1); the card says only what is still to do. */}
      {!stopped && (!said.length || p.blocked || left.length > 0) && <Counter id="cma-status" result={p.blocked ? 'blocked' : left.length ? 'provisional' : 'ready'} text={p.blocked ? 'No figures' : left.length ? questionsLeft(left.length) : ALL_ANSWERED}
        rule={!checks} answer={!checks} plain={!!checks} class={checks ? 'mt-2' : ''} go={left.length ? to(left[0]) : undefined}>
        {/* What is missing as chips, not a list of sentences (O2b, show-dont-tell "a count and chips"); the count is the line above. */}
        {left.length > 0 && <ul data-testid="cma-needs" aria-label="Still needed" class="mt-2 flex flex-wrap gap-2">
          {left.slice(0, 8).map((n) => <li key={n.what}><a href={`#${to(n).to}`} title={n.what} class={CHIP} onClick={to(n).onClick}><span aria-hidden="true">{chipOf(n.what)}</span><span class="sr-only">{n.what}</span></a></li>)}
          {left.length > 8 && <li class={CHIP}>and {left.length - 8} more</li>}</ul>}
      </Counter>}
      {p.blocked && !stopped && <><p class="mt-2 text-sm text-bad">{p.blocked}</p><TellUs class="mt-1 text-sm text-ink" /></>}
      {/* Worked out: the limit against the borrowing planned and today's, on one scale (O2b), then the current ratio. */}
      <dl class="mt-4 grid gap-3 sm:grid-cols-3">
        {/* Folded, from 1024 px the rail beside gives today's limit: it is not said twice (D-UX-237). */}
        {(v?.key ?? outline.map((label) => ({ label, value: undefined, note: undefined }))).map((k, i) => (i === 0 && said.includes('limit')) || (i === 1 && said.includes('today')) ? null : <div key={k.label}>
          <dt class={`text-sm ${MUTED}`}>{keepYears(k.label)}</dt>
          <dd data-testid={`cma-key-${i}`} class="figure text-2xl text-ink">{k.value ?? (i === 1 && now !== undefined ? `₹${s.existingLimit}`
            : i !== 1 && left.length ? <Dash what={k.label} to={to(left[0]).to} go={to(left[0]).onClick} /> : <Dash what={k.label} to={i === 1 ? 'fld-cma-existing' : 'step-figures-h'} />)}</dd>
          {k.note && <dd class={`text-sm ${MUTED}`}>{k.note}</dd>}
        </div>)}
      </dl>
      {v && !p.blocked && <p class="mt-3"><a href="#download" data-testid="cma-to-download" class="inline-flex min-h-11 items-center font-medium text-link">Go to the download</a></p>}
    </div>
    {used.length > 0 && <div data-testid="cma-used" role="status" class="mt-3 border-l-2 border-ink py-1 pl-4">
      <p class="font-medium text-ink">The plan is used: these figures above changed.</p>
      <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink num">{used.map((c) => <li key={c.key}>{c.label}: {c.was || 'none'} → {c.now}</li>)}</ul>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" data-testid="cma-undo" class={BUTTON} onClick={undo}>Undo</button>
        <button type="button" data-testid="cma-keep" class={BUTTON} onClick={keep}>Keep these</button>
      </div>
    </div>}
    {v && !p.blocked && <Levels s={s} update={update} use={use} />}
  </section>;
}

/** A need as a chip: the year without its kind, the count without "the first …", a bracket left off; the full words stay for screen readers and on hover. */
const chipOf = (n: string) => n.replace(/ \((?:audited|estimate|projection)\)/, '').replace(/, the first .*$/, '').replace(/ \([^()]*\)$/, '');
const CHIP = 'inline-flex min-h-11 items-center rounded-full border border-dashed border-edge px-3.5 text-sm text-ink hover:bg-ink/6';

/**
 * How each year's working-capital gap is met, before the forms (O2b, show-dont-tell: a picture before a table): a bar a
 * year, the borrower's own part (the net working capital) in ink and the bank's borrowing after it, the gap at the end;
 * on the turnover years, a marigold tick where the margin the borrower should bring reaches, so a short margin shows as
 * ink that stops before the tick. Audited years are muted. Every figure is the engine's; only the lengths are drawn here.
 */
export function Funding({ years, pct }: { years: FundingYear[]; pct: number }) {
  if (!years.length) return null;
  const top = Math.max(1, ...years.map((y) => Math.max(y.gap, y.bank + Math.max(0, y.nwc), y.margin ?? 0)));
  const at = (n: number) => `${((Math.max(0, n) / top) * 100).toFixed(2)}%`;
  const margin = years.some((y) => y.margin !== undefined);
  // FLOW1 (Rahul, 28-11-2026): the words every row shares said once, in a header the bare figures line up under, at 390
  // and 1440 px (as the DSCR's schedule). The header is for the eye; each figure carries its own words for a screen reader.
  const row = margin ? 'grid-cols-2 sm:grid-cols-[7rem_repeat(4,minmax(0,1fr))]' : 'grid-cols-2 sm:grid-cols-[7rem_repeat(3,minmax(0,1fr))]';
  // Below 640 px the head stands in two lines, two figures to a row (POL3), the rows' figures under it; each figure says
  // its own word to a screen reader only (REP1: "Gap", "Yours" and "The bank’s" stood on every row of the phone's list).
  const say = (w: string) => <span class="sr-only">{w} </span>;
  return <figure data-testid="cma-funding" class="m-0 mt-10 max-w-3xl">
    <h3 class="text-sub text-ink">How the working-capital gap is met</h3>
    <p class={`mt-1 max-w-prose text-sm ${MUTED}`}>The gap is the current assets less the current liabilities other than the bank. You meet part of it, the net working capital; the bank lends the rest. In rupees.</p>
    <div role="presentation" aria-hidden="true" data-testid="cma-funding-head" class={`mt-3 grid ${row} items-end gap-x-3 gap-y-1 border-b border-line pb-1.5 text-xs font-medium ${MUTED}`}>
      <span class="hidden sm:block">Year</span>
      <span class="text-right">Gap</span>
      <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block size-2.5 shrink-0 rounded-sm bg-ink" />Yours</span>
      <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block size-2.5 shrink-0 rounded-sm bg-ink/25" />The bank’s</span>
      {margin && <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block h-3 w-0.5 shrink-0 bg-marigold" />The {pct}% margin</span>}
    </div>
    <ol class="mt-2 flex flex-col-reverse gap-3 sm:flex-col">
      {years.map((y) => {
        const old = y.kind === 'audited', own = Math.max(0, y.nwc);
        return <li key={y.year}>
          <p class={`grid ${row} items-baseline gap-x-3 gap-y-1 text-sm num`}>
            <span class={`col-span-full sm:col-span-1 ${old ? MUTED : 'font-medium text-ink'}`}>{y.year}</span>
            <span class="figure whitespace-nowrap text-right text-ink">{say('Gap')}{y.texts.gap}</span>
            <span class={`whitespace-nowrap text-right ${MUTED}`}>{say('Yours')}{y.texts.nwc}</span>
            <span class={`whitespace-nowrap text-right ${MUTED}`}>{say('The bank’s')}{y.texts.bank}</span>
            {margin && <span class={`whitespace-nowrap text-right ${y.short ? 'text-warn' : MUTED}`}>{y.texts.margin ? <>{say(`The ${pct}% margin`)}{y.texts.margin}{y.short ? <span class="block text-xs">short</span> : <span class="sr-only"> met</span>}</> : ''}</span>}
          </p>
          <div aria-hidden="true" class={`relative mt-1 h-3 rounded-full bg-ink/6${old ? ' opacity-60' : ''}`}>
            <div class="absolute inset-y-0 left-0 rounded-l-full bg-ink" style={{ width: at(own) }} />
            <div class="absolute inset-y-0 rounded-r-full bg-ink/25" style={{ left: at(own), width: at(y.bank) }} />
            {y.margin !== undefined && <div class="absolute -inset-y-1 w-0.5 bg-marigold" style={{ left: at(y.margin) }} />}
          </div>
        </li>;
      })}
    </ol>
  </figure>;
}

/** How the working-capital gap is met, then what to look at: under the answer when folded, beside it when not (BAL1). */
export function Lead({ v }: { v: NonNullable<CmaPreview['view']> }) {
  return <>
    <Funding years={v.funding} pct={v.marginPct} />
    {v.flags.length > 0 && <div class="mt-8">
      <h3 class="text-sub text-ink">To look at</h3>
      <ul data-testid="cma-flags" class="mt-1 max-w-prose list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{v.flags.map((f) => <li key={f}>{f}</li>)}</ul>
    </div>}
  </>;
}

/** The forms under the answer, full width from 1024 px: Forms I to VI and the ratios, after the lead when it is not beside the answer. */
export function Forms({ p, wide }: { p: CmaPreview; wide: boolean }) {
  const v = p.view;
  if (!v) return null;
  return <section id="cma-forms" aria-label="Forms I to VI">
    <RatioYears rows={v.ratios} id="cma-ratio-years" wait={v.ratiosWait} testid="cma-ratio-years" title="Every ratio, year by year"
      lede="How the business stands each year, audited and ahead: what it owes against what it owns, what it earns and how fast its money turns." />
    {v.tables.map((t) => <FormTable key={t.id} t={t} wide={wide} />)}
    {v.dscr && <DscrYears t={v.dscr} />}
  </section>;
}

/** A fact the document still needs, a link to its box, as on the report (D-UX-216; the owner, 01-11-2026). */
const DOC_BOXES: [string, keyof CmaFacts][] = [['The business’s name', 'name'], ['The lender', 'lender'], ['Prepared by', 'preparedBy']];
const docItem = (n: string) => {
  const to = `fld-cma-${DOC_BOXES.find(([w]) => n.startsWith(w))?.[1] ?? 'name'}`;
  return <li key={n}><a href={`#${to}`} onClick={goTo(to)} class="inline-flex min-h-6 items-center text-link">{n}</a></li>;
};
export function Download({ s, p, update, ahead, way }: { s: CmaState; p: CmaPreview; update: Update; ahead?: boolean | Pick<Ahead, 'losses' | 'taxBy' | 'partners' | 'duesGiven'>; way?: CmaWay | '' }) {
  const f = s.doc, set = (patch: Partial<CmaFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  const own = docNeeds(f), ready = !!p.view && !p.blocked;
  const field = (id: keyof CmaFacts, label: string, hint?: string) =>
    <TextField id={`fld-cma-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id] ?? ''} said={boxSaid(f[id] ?? '')} invalid={!!boxSaid(f[id] ?? '')} onCommit={(t) => set({ [id]: t })} />;
  // Before the forms show figures the section is one line (UX8, review finding 9).
  if (!ready) return <Folded id="download" title="Download the CMA data"><span data-testid="cma-doc-wait">{p.blocked
    ? 'No document while the two ways of working this out do not agree.' : SHARED.wait}</span></Folded>;
  return <Section id="download" title="Download the CMA data">
    <p class={`mt-2 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {field('name', W.name)}
      {field('lender', W.lender, SHARED.lender)}
      {field('preparedBy', W.preparedBy, SHARED.preparedBy)}
    </div>
    {ready
      ? <div class="mt-6">
        <p data-testid="cma-doc-status" class={`${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!own.length && <Tick />}{docStatus(s, p)}</p>
        {own.length > 0 && <ul data-testid="cma-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(docItem)}</ul>}
        <Stack
          doc={previewStackDoc(cmaDoc(s, p, isoDate(new Date()), ahead, way), {
            kicker: 'CMA Data',
            title: f.name?.trim() || 'CMA Data Report',
            sub: way === 'none' ? 'New / no audited books' : 'Credit Monitoring Arrangement',
            facts: [
              ['Business', f.name ?? ''],
              ['Lender', f.lender ?? ''],
              ['Prepared by', f.preparedBy ?? ''],
            ],
          })}
          pages={[]}
          only={3}
          tid="cma-stack"
        >
          <Downloads pre="cma" cards doc={(today) => cmaDoc(s, p, today, ahead, way)} name={(kind) => fileName(s, p, kind)} />
          <InAppNote id="cma-in-app" />
        </Stack>
      </div>
      : null}
  </Section>;
}


/** How it is worked out, and what is assumed: a row the reader can change opens its box under its head (MODE4c). */
export function CmaHow({ way, go }: { way?: CmaWay | ''; go: (to: string) => void }) {
  return <How><p>{SHARED.twice}</p><p>{W.bars}</p><Ledger inside id="assumed" testid="cma-assumed" rows={assumptionsFor(way).map((a) => {
    const box = ({ quasi: 'fld-cma-quasi', years: 'fld-cma-year', tnw: 'fld-cma-intangibles-a3' } as Record<string, string>)[a.id];
    return { ...a, own: SHARED.ownSet(ASSUMED_SET), ...(box ? { to: box, go: (e: Event) => { e.preventDefault(); go(box); } } : {}) };
  })} /></How>;
}
