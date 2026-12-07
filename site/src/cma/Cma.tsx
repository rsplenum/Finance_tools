/**
 * CMA data (C1): the borrower's figures typed in, heads down and years across (three audited years, the estimate for the
 * year now running and the projection for the next), and the working-capital limit now. Then Forms I to VI and the
 * ratios as the engine works them out, provisional while anything is missing; what it assumes; and the downloads.
 * Or the audited years read from the statement's PDF, each figure ticked by the borrower (Read.tsx, D-UX-48), below the
 * years and reached from one link under the lead (UXR1's S9).
 * Whether the limit is fresh or a renewal sets a lender's levels, read as bars with "Make it viable" (Levels.tsx, MV4).
 * Promoters' loans as the owners' funds and the collateral sit under one closed "More options". Figures: engine/cma.ts and
 * engine/cma-plan.ts only, via model.ts and levers.ts.
 */
import { PartnersBoxes } from '../Partners';
import { useMemo, useState } from 'preact/hooks';
import { autofill, afterDraw, AnswerBar, BUTTON, CellInput, Choice, Counter, Dash, FILLED, focusBox, Folded, HINT, How, KeptLine, Ledger, Section, STATE, TextField, Tick, InAppNote, Verdict, answerRule, useKept, reach, useStart, StartLine, MoreOptions, LINK_BUTTON, goTo } from '../fields';
import { Downloads } from '../Downloads';
import { AnswersColumn, foldGrid, SeeAnswer, useFold, type AnswerGroup } from '../Fold';
import { boxSaid } from '../ids';
import { inr } from '../../../engine/util';
import { cmaDoc, docNeeds, docStatus, fileName } from './document';
import { ReadStatement } from './Read';
import { Levels } from './Levels';
import { W } from './words';
import { AmountBars } from '../worked/Example';
import { SideBySide, Y, YearByYear, type YearItem } from '../worked/YearByYear';
import { SHARED } from '../words';
import { BORROWERS } from '../../../engine/tax';
import { verdictWords, workWords } from '../verdict';
import { RatioYears } from '../worked/RatioYears';
import { fyLabels, type HeadId, type YearId } from '../../../engine/cma';
import type { Ahead } from '../../../engine/cma-ahead';
import { assumptionsFor, type CmaWay } from './choices';
import { CASE_CHOICES, COLLATERAL_HINT, applyCmaPlan, levelsOf, undoCmaPlan, type CmaChange, type CmaLevers, type LevelsView } from './levers';
import {
  ASSUMED_SET, HEADS, amountOf, columnsOf, emptyState, preview, startYearOf, statusText, subtotals, tidyAmount,
  type CmaFacts, type CmaPreview, type CmaState, type DscrView, type FundingYear, type ViewRow, type ViewTable,
} from './model';

type Update = (f: (s: CmaState) => CmaState) => void;
const MUTED = 'text-ink-muted';
const GROUP = 'pt-2 font-heading text-base font-semibold text-ink';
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

/** The forms whole. Under the CMA's front (NEW3, `Front.tsx`) it takes the page's state (`s`, `setS`) and leaves the
 * statement reader to the front (`inside`); alone, it keeps its own. */
export function CmaCalculator(o: { s?: CmaState; setS?: (s: CmaState | ((x: CmaState) => CmaState)) => void; inside?: boolean; pencil?: (y: YearId, h: HeadId) => boolean;
  /** FLOW1: the Simple's first choice and the years ahead it carried, so what is assumed says this case's own words. */
  way?: CmaWay | ''; ahead?: Pick<Ahead, 'losses' | 'taxBy' | 'partners'> } = {}) {
  const blank = () => emptyState(startYearOf(new Date()));
  const [own, setOwn] = useState<CmaState>(blank);
  const s = o.s ?? own, setS = o.setS ?? setOwn;
  useKept(o.s ? 'cma-inside' : 'cma', own, setOwn, blank());
  const update: Update = (f) => setS(f);
  const p = useMemo(() => preview(s), [s]);
  // "Use this plan" (MV4): the fields it wrote, each marked with what it was, until undone or kept.
  const [used, setUsed] = useState<CmaChange[]>([]);
  // Where the box is narrow (a phone, the sheet, the rail), one year's card a form at a time (UXR6, UXR1's S20).
  const [year, setYear] = useState<YearId>('a1');
  const yearOf = (id: string) => columnsOf(s.startYear).find((c) => id.startsWith(`fld-cma-${c.id}-`))?.id;
  const use = (l: CmaLevers) => { const a = applyCmaPlan(s, l); setS(a.s); setUsed(a.changes);
    const y = a.changes.map((c) => yearOf(c.field)).find(Boolean); if (y) setYear(y); };
  const undo = () => { setS((x) => undoCmaPlan(x, used)); setUsed([]); };
  // Clear all on a 131-field page, with an undo until the next figure is typed (review finding 7).
  const c = useStart('cma', s, setS, blank, () => setUsed([]));
  const was = (field: string) => { const c = used.find((u) => u.field === field); return c ? `Changed by the plan; it was ${c.was || 'empty'}.` : undefined; };
  // The answer beside the questions from 1024 px (UX8, D-UX-106); the forms, what is assumed and the downloads under both.
  // Folded on "See the answer" (UXR5, LOOP1d): the answers to a rail beside the result, or a sheet on a phone.
  const ready = !!p.view && !p.blocked && !p.needs.length, f = useFold(ready, 'result-h');
  // Nothing before the first question but the intro and the start line (UXR5): the years' line heads Form II.
  const top = <>
    <Section id="limit" title="The limit">
      <div class="mt-4 max-w-sm">
        <TextField id="fld-cma-existing" label={W.existing} hint={W.existingHint} unit="₹" inputMode="decimal" value={s.existingLimit}
          tidy={tidyAmount} invalid={bad(s.existingLimit)} said={bad(s.existingLimit) ? 'Not understood. Type 70,00,000 or 70 L.' : undefined}
          onCommit={(existingLimit) => update((x) => ({ ...x, existingLimit }))} />
      </div>
      <Choice name="fld-cma-case" legend="The limit you ask for" options={CASE_CHOICES} value={s.loanCase || undefined} columns
        onChange={(loanCase) => update((x) => ({ ...x, loanCase }))} />
    </Section>
  </>;
  // The five years across from a box 52rem wide (UX9, review finding 3), so in the rail or the sheet each year is a card.
  // A link to a box in a year not shown (goTo, the needs' list) asks for it here first.
  const reveal = { onreveal: (e: Event) => { const y = yearOf((e.target as HTMLElement).id); if (y) setYear(y); } };
  const figures = <div id="cma-figures" class="@container" {...reveal}>
    <Grid form="II" title="Profit and loss (Form II)" s={s} update={update} was={was} year={year} pick={setYear} pencil={o.pencil} />
    <Grid form="III" title="Balance sheet (Form III)" s={s} update={update} was={was} year={year} pick={setYear} pencil={o.pencil} />
    <MoreOptions id={o.inside ? 'cma-more' : undefined} what={W.more}>
      <div class="pt-2">
        <h3 class={GROUP}>{W.moreYear}</h3>
        <Choice name="fld-cma-year" legend={W.year} value={String(s.startYear)} onChange={(y) => update((x) => ({ ...x, startYear: Number(y) }))}
          options={[today - 1, today, today + 1].map((y) => ({ value: String(y), label: fyLabels(y).est, hint: y === today ? W.yearToday : W.yearOther(fyLabels(y).a3) }))} />
        <h3 class={`${GROUP} mt-6`}>{W.moreBusiness}</h3>
        <fieldset class="mt-2">
          <legend class="text-ink">{W.intangibles}<span class={`block text-sm ${MUTED}`}>{W.intangiblesHint}</span></legend>
          <div class="mt-2 grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
            {columnsOf(s.startYear).map((c) => <TextField key={c.id} id={`fld-cma-intangibles-${c.id}`} label={`${c.fy} (${KIND[c.kind]})`} unit="₹" inputMode="decimal"
              value={s.intangibles[c.id]} tidy={tidyAmount} invalid={bad(s.intangibles[c.id])} said={bad(s.intangibles[c.id]) ? 'Not understood. Type 5,00,000 or 5 L.' : undefined}
              onCommit={(t) => update((x) => ({ ...x, intangibles: { ...x.intangibles, [c.id]: t } }))} />)}
          </div>
        </fieldset>
        <div class="mt-6">
          <Choice name="fld-cma-taxby" legend={SHARED.borrower} options={BORROWERS.map((b) => ({ value: b.id, label: b.label }))} value={s.taxBy || undefined}
            onChange={(taxBy) => update((x) => ({ ...x, taxBy }))} />
          <p class={HINT}>{was('fld-cma-taxby') ?? W.taxByHint}</p>
          {/* T13 (LAW1b): a firm’s partners, only once the business is said to be a firm. */}
          {s.taxBy === 'firm' && <PartnersBoxes id="fld-cma-partners" class="mt-4 max-w-xl" value={s.partners} onChange={(f) => update((x) => ({ ...x, partners: f(x.partners ?? {}) }))} />}
        </div>
        <label class="mt-6 flex items-start gap-2 text-ink">
          <input id="fld-cma-quasi" type="checkbox" class="mt-1" checked={s.quasi} onChange={(e) => { const quasi = (e.currentTarget as HTMLInputElement).checked; update((x) => ({ ...x, quasi })); }} />
          <span>Count unsecured loans from promoters as the owners’ funds<span class={`block text-sm ${MUTED}`}>{was('fld-cma-quasi') ?? 'Only when they stay in the business till the bank’s loan is repaid.'}</span></span>
        </label>
        <div class="mt-4 max-w-sm">
          <TextField id="fld-cma-collateral" label="Collateral’s market value (0 if none)" hint={was('fld-cma-collateral') ?? COLLATERAL_HINT} unit="₹" inputMode="decimal" value={s.collateral}
            tidy={tidyAmount} invalid={bad(s.collateral)} said={bad(s.collateral) ? 'Not understood. Type 50,00,000 or 50 L.' : undefined}
            onCommit={(collateral) => update((x) => ({ ...x, collateral }))} />
        </div>
      </div>
    </MoreOptions>
    <SeeAnswer pre="cma" onSee={ready && !f.fold ? f.see : undefined} />
    {!o.inside && <ReadStatement s={s} update={update} />}
  </div>;
  return <div class={foldGrid(f, 'lg:grid lg:grid-cols-tool-grid lg:grid-rows-[auto_1fr_auto_auto] lg:gap-x-10')}>
    <AnswersColumn f={f} pre="cma" groups={() => railOf(s)} rows={2} unfolded={top} start={o.inside ? undefined : <StartLine c={c}>
      <a href="#read" data-testid="cma-to-read" class={LINK_BUTTON} onClick={goTo('read')}>Read your audited statement</a></StartLine>}>{top}{figures}</AnswersColumn>
    <Result s={s} p={p} update={update} use={use} used={used} undo={undo} keep={() => setUsed([])} fold={f.fold} />
    {/* BAL1: unfolded, how the gap is met and what to look at sit beside the long answer, never an empty half under the limit. */}
    {!f.fold && p.view && <div class="lg:col-start-1 lg:row-start-2 lg:self-start"><Lead v={p.view} /></div>}
    {f.fold ? null : <div class="lg:col-span-2 lg:row-start-3">{figures}</div>}
    <div class={f.fold ? 'lg:col-start-2 lg:row-start-2' : 'lg:col-span-2 lg:row-start-4'}>
    {p.view && <Forms p={p} wide={f.wide} lead={f.fold} />}
    <How><p>{SHARED.twice}</p><p>{W.bars}</p><Ledger inside id="assumed" testid="cma-assumed" rows={assumptionsFor(o.way).map((a) => {
      // The rows changed under More options open it at their box.
      const box = ({ quasi: 'fld-cma-quasi', years: 'fld-cma-year', tnw: 'fld-cma-intangibles-a3' } as Record<string, string>)[a.id];
      return { ...a, own: SHARED.ownSet(ASSUMED_SET), ...(box ? { to: box, go: (e: Event) => { e.preventDefault();
        reach(o.inside ? 'cma-more' : 'more-options', (d) => { (d as HTMLDetailsElement).open = true; focusBox(document.getElementById(box)); }); } } : {}) };
    })} /></How>
    <Download s={s} p={p} update={update} way={o.way} ahead={!!o.pencil && (['est', 'proj'] as YearId[]).some((y) => HEADS.some((h) => o.pencil?.(y, h.id))) && (o.ahead ?? true)} />
    </div>
    {/* The limit and its status on every screen of the forms (review finding 4), as the DSCR's answer bar, from load. */}
    <AnswerBar to="result" testid="cma-answer-bar" text={barText(p, s)} onSee={ready && !f.fold ? f.see : undefined} />
  </div>;
}

/** The answers as typed, for the rail (UXR5): the limit, each year's net sales and whether its balance sheet balances
 * (the same check as under Form III), and the two more options. */
function railOf(s: CmaState): AnswerGroup[] {
  const cols = columnsOf(s.startYear), typed = (t: string) => (t.trim() ? `₹${t.trim()}` : '—');
  const balance = (c: (typeof cols)[number]) => { const t = subtotals(s, c.id);
    if (t.blocked || t.assets === undefined || t.differs === undefined) return '—';
    return t.differs ? `Differs by ${rs(Math.abs(t.differs))}` : `Balances at ${rs(t.assets)}`; };
  return [
    { title: 'The limit', rows: [['Limit you have today', typed(s.existingLimit)], ['The limit you ask for', CASE_CHOICES.find((c) => c.value === s.loanCase)?.label ?? '—']] },
    { title: 'Net sales', rows: cols.map((c, i) => [firstOfKind(cols, i) ? `${c.fy} (${KIND[c.kind]})` : c.fy, typed(s.figures[c.id].sales)]) },
    { title: 'Balance sheet', rows: cols.map((c) => [c.fy, balance(c)]) },
    { title: 'More options', rows: [['The year now running', `${cols.find((c) => c.kind === 'estimate')?.fy ?? '—'}${s.startYear === today ? ', today’s' : ''}`],
      ['Promoters’ loans as the owners’ funds', s.quasi ? 'Yes' : 'No'], [W.taxByRow, BORROWERS.find((b) => b.id === s.taxBy)?.label ?? W.taxByNone], ['Collateral’s market value', typed(s.collateral)]] },
  ];
}

/** The questions the verdict still waits on beyond the figures (RC-4): whether the limit is fresh or a renewal, and the
 * collateral while the security cover waits for it; "All questions answered" only once neither is open. */
const waitsOn = (l?: LevelsView) => [
  ...(l?.ask ? [{ to: 'fld-cma-case', what: 'Whether the limit is fresh or enhanced, or a renewal' }] : []),
  ...(l?.checks?.some((k) => k.id === 'securityCover' && k.verdict === 'wait') ? [{ to: 'fld-cma-collateral', what: 'Collateral’s market value (0 if none)' }] : []),
];
/** The way to a question the verdict waits on: the collateral sits under More options, opened first. */
const waitGo = (q: { to: string; what: string }) => q.to !== 'fld-cma-collateral' ? q : { ...q, onClick: (e: Event) => { e.preventDefault();
  reach(document.getElementById('cma-more') ? 'cma-more' : 'more-options', (d) => { (d as HTMLDetailsElement).open = true; focusBox(document.getElementById(q.to)); }); } };

/** The answer bar's words (D-UX-84), as the report's: the limit, whether it meets a lender's levels, the status; never
 * "All questions answered" alone under a miss (UX5b critic, finding 1); the verdict in plain words (OR3). */
function barText(p: CmaPreview, s: CmaState) {
  if (!p.view) return statusText(p);
  const l = levelsOf(s), c = l?.checks;
  const said = c && workWords(c.filter((k) => k.verdict === 'misses').length, l?.waiting ?? 0);
  return [`Limit ${p.view.key[0]?.value}`, said, statusText(p, waitsOn(l).length)].filter(Boolean).join(' · ');
}

/** Each column of a form spans its heads and its subtotals (11 + 2 and 14 + 3), so the rows line up across the years; the
 * years' line is the strip above them. */
const SPAN = { II: '@min-[52rem]:row-span-13', III: '@min-[52rem]:row-span-17' } as const;
const SUBTOTALS = { II: ['Gross profit', 'Net profit'], III: ['Total liabilities', 'Total assets', 'Balance sheet'] } as const;
/** How sure a year's figures are, drawn on its head (UX9, review finding 3): audited solid, the estimate dashed, the
 * projection dashed and lighter, as the answer's rule is solid once final (docs/archive/DESIGN-SITE.md). */
const SURE = { audited: 'border-ink', estimate: 'border-dashed border-ink', projection: 'border-dashed border-ink-muted' } as const;
const rs = (n: number) => `₹${inr(n, Number.isInteger(n) ? 0 : 2)}`;

/** The figures of one form, the full width from 1024 px, heads down and years across (UX9, review finding 3); below, a
 * card a year, each cell named by its row (review finding 13; docs/DESIGN.md, Table). One set of fields serves both, a
 * year at a time down its column, so Tab follows the eye at every width (F19); the cells keep `px-2` and `min-w-28`, so
 * a typed figure is never cut (finding 1). Under each year its subtotals from the engine, "—" until their figures are in,
 * and once the balance sheet's are, whether it balances. */
function Grid({ form, title, s, update, was, year, pick, pencil }: { form: 'II' | 'III'; title: string; s: CmaState; update: Update; was: (field: string) => string | undefined; year: YearId; pick: (y: YearId) => void; pencil?: (y: YearId, h: HeadId) => boolean }) {
  const cols = columnsOf(s.startYear), heads = HEADS.filter((h) => h.form === form);
  // "Next year" under the balance sheet: that year's first box, the years' buttons in view above it.
  const next = cols[cols.findIndex((c) => c.id === year) + 1];
  const onNext = (y: YearId) => { pick(y); afterDraw(() => { document.querySelector('[data-testid="cma-year-pick"]')?.scrollIntoView({ block: 'start' });
    focusBox(document.getElementById(`fld-cma-${y}-${HEADS[0].id}`), { preventScroll: true }); }); };
  const hint = (h: (typeof heads)[number]) => 'hint' in h && h.hint ? <span class={`block text-xs ${MUTED}`}>{h.hint}</span> : null;
  const sums = cols.map((c) => subtotals(s, c.id)), blocked = sums.find((t) => t.blocked)?.blocked;
  const ROW = 'mt-2 flex items-center justify-between gap-3 @min-[52rem]:mt-0 @min-[52rem]:border-b @min-[52rem]:border-line @min-[52rem]:py-1';
  // From 1024 px the years' heads are one strip that stays under the top bar while the form is in view, so the eighteen
  // rows of Form III keep their years (UX9b, the UX9 critic); each year's group is named for a screen reader, and below
  // 1024 px each card carries its own head.
  const head = (c: (typeof cols)[number]) => <><span aria-hidden="true" class={`absolute inset-x-0 top-0 border-t-2 ${SURE[c.kind]}`} />{c.fy}</>;
  return <Section id={`form-${form}`} title={title}>
    {form === 'II' && <>
      {/* Where one year shows at a time its buttons name the years, so the line does not (UXR6). */}
      <p data-testid="cma-years" class={`mt-2 ${HINT}`}>
        <span class="@max-[52rem]:hidden">Years: {yearsLine(cols)}. </span>{W.typing}
      </p>
      <KeptLine />
    </>}
    {/* The years' buttons head both forms, so the balance sheet changes year where it is (the owner, 01-11-2026). */}
    <div role="group" aria-label="The year shown" data-testid={form === 'II' ? 'cma-year-pick' : 'cma-year-pick-III'} class="mt-4 grid grid-cols-5 gap-1 @min-[52rem]:hidden">
      {cols.map((c) => <button key={c.id} type="button" aria-current={c.id === year ? 'true' : undefined} data-testid={form === 'II' ? `cma-year-${c.id}` : `cma-year-III-${c.id}`} onClick={() => pick(c.id)}
        class={`flex min-h-11 flex-col items-center justify-center rounded-full px-0.5 text-sm font-medium whitespace-nowrap tabular-nums ${c.id === year ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'}`}>
        {c.fy}<span aria-hidden="true" class={`mt-1 w-8 border-t-2 ${SURE[c.kind]}`} /><span class="sr-only">, {KIND[c.kind]}</span></button>)}
    </div>
    <div aria-hidden="true" data-years-strip data-under-bar data-testid={`cma-years-${form}`} class="sticky z-10 mt-3 hidden bg-canvas text-sm @min-[52rem]:grid @min-[52rem]:grid-cols-years @min-[52rem]:gap-x-3">
      <p class="flex items-end border-b border-line py-2 pr-3 font-medium text-ink-muted">₹</p>
      {cols.map((c) => <p key={c.id} class="relative flex flex-col items-end justify-end border-b border-line pt-2 pb-2 font-medium whitespace-nowrap text-ink-muted">
        {head(c)}<span class={`text-xs font-normal ${MUTED}`}>{KIND[c.kind]}</span></p>)}
    </div>
    <div data-years-grid data-testid={`cma-input-${form}`} class="mt-3 space-y-3 text-sm @min-[52rem]:mt-0 @min-[52rem]:grid @min-[52rem]:grid-flow-col @min-[52rem]:grid-cols-years @min-[52rem]:gap-x-3 @min-[52rem]:space-y-0">
      <div class={`@max-[52rem]:hidden @min-[52rem]:grid @min-[52rem]:grid-rows-subgrid ${SPAN[form]}`}>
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
          class={`rounded-card bg-surface p-3 ${c.id === year ? '' : '@max-[52rem]:hidden'} @min-[52rem]:grid @min-[52rem]:grid-rows-subgrid ${SPAN[form]} @min-[52rem]:rounded-none @min-[52rem]:bg-transparent @min-[52rem]:p-0`}>
          <p class="relative pt-2 font-medium text-ink @min-[52rem]:hidden">{head(c)}<span class={`ml-2 text-xs font-normal ${MUTED}`}>{KIND[c.kind]}</span></p>
          {heads.map((h) => { const id = `fld-cma-${c.id}-${h.id}`, v = s.figures[c.id][h.id]; return <div key={h.id} class={ROW}>
            <label for={id} class="text-ink @min-[52rem]:hidden">{h.label}{hint(h)}</label>
            <div class="w-36 shrink-0 @min-[52rem]:w-full">
              <CellInput id={id} name={`${h.label}, ${c.fy}`} value={v} decimal tidy={tidyAmount} invalid={bad(v)} changed={was(id)} pencil={pencil?.(c.id, h.id)}
                onCommit={(t) => update((x) => ({ ...x, figures: { ...x.figures, [c.id]: { ...x.figures[c.id], [h.id]: t } } }))} />
            </div>
          </div>; })}
          {cells.map((x, i) => <div key={i} data-testid={`cma-sum-${form}-${c.id}-${i}`} class={`${ROW} py-1 tabular-nums ${i ? '' : 'border-t border-t-ink/25 pt-2 @min-[52rem]:pt-1'}`}>
            <span class="font-semibold text-ink @min-[52rem]:hidden">{SUBTOTALS[form][i]}</span><span class="text-right font-semibold @min-[52rem]:w-full @min-[52rem]:px-2">{x}</span>
          </div>)}
        </div>; })}
    </div>
    {blocked && <p class="mt-2 text-sm text-bad">{blocked}</p>}
    {form === 'III' && next && <p class="mt-2 @min-[52rem]:hidden"><button type="button" data-testid="cma-next-year" class={LINK_BUTTON} onClick={() => onNext(next.id)}>Next year: {next.fy}</button></p>}
  </Section>;
}

/** One of the forms, its years across; it scrolls sideways inside itself on a phone. */
export function FormTable({ t, wide }: { t: ViewTable; wide: boolean }) {
  // A sheet lying flat: only the answer's casts the shadow (UX8, D-UX-106).
  // Forms I and V open from 1024 px; on a phone all six closed, so the download is near the answer (UXR6, S20).
  return <details open={wide && (t.id === 'form1' || t.id === 'form5')} class="paper mt-4 rounded-card">
    <summary class="flex min-h-11 cursor-pointer items-center px-4 py-2 font-medium text-ink">{t.title}</summary>
    <div class="overflow-x-auto px-4 pb-4" tabIndex={0} role="region" aria-label={t.title}><FormGrid t={t} /></div>
  </details>;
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
          {r.values.map((x, k) => <td key={k} class={`px-2 py-1.5 text-right whitespace-nowrap tabular-nums ${r.kind ? 'font-semibold' : ''} text-ink`}>{x}</td>)}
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

function Result({ s, p, update, use, used, undo, keep, fold }: { s: CmaState; p: CmaPreview; update: Update; use: (l: CmaLevers) => void; used: CmaChange[]; undo: () => void; keep: () => void; fold: boolean }) {
  const v = p.view, last = columnsOf(s.startYear).at(-1)?.fy ?? '';
  const outline = [`Limit by the turnover method, ${last}`, 'Limit you have today', `Current ratio, ${last}`];
  const now = amountOf(s.existingLimit);
  // The verdict is the card's first line (UXR6, UXR1's S17), so at 1280 px it is above the fold; the levels under it.
  const lv = v && !p.blocked ? levelsOf(s) : undefined, checks = lv?.checks;
  const count = (k: string) => checks?.filter((c) => c.verdict === k).length ?? 0, waits = waitsOn(lv);
  // RC-4: the gap the red verdict is about, in rupees: the bank borrowing planned above the limit by the turnover method,
  // the engine’s own figure (`Cma.over`, rule 12), never worked out on the page.
  const lim = v?.limits.find((l) => l.key === 'limit'), plan = v?.limits.find((l) => l.key === 'proposed'), gap = lim && plan ? v?.over : undefined;
  return <div class={fold ? 'lg:col-start-2 lg:row-start-1' : 'lg:col-start-2 lg:row-start-1 lg:row-span-2'}><section id="result" aria-labelledby="result-h" class={fold ? 'mt-4' : 'answer-panel mt-10 lg:mt-4'}>
    <h2 id="result-h" tabIndex={-1} class="sr-only">The CMA data</h2>
    <div class="paper shadow-paper rounded-card p-4 sm:p-6">
      {lv?.checks && <Verdict q={W.asked} id={lv.misses ? 'cma-misses' : 'cma-verdict'} work={workWords(count('misses'), lv.waiting ?? 0)} rule={answerRule(!p.needs.length)}
        text={lv.misses ? `${gap ? `The bank borrowing planned, ${plan!.text}, is ${gap} more than the limit by the turnover method, ${lim!.text}. ` : ''}${lv.misses}` : `${verdictWords('benchmark', lv.counted ?? lv.checks.length, 0, lv.waiting ?? 0)}${lv.benchmarks ? ', as you changed them' : ''}.`} />}
      {/* The way forward beside the red verdict (RC-2): Make it viable opens and comes to the top of the screen. */}
      {lv?.misses && <button type="button" data-testid="cma-to-viable" class={`mt-3 ${FILLED}`} onClick={toViable}>Make it viable</button>}
      <Counter id="cma-status" result={p.blocked ? 'blocked' : p.needs.length || waits.length ? 'provisional' : 'ready'} text={statusText(p, waits.length)} rule={!checks} answer={!checks} plain={!!checks} class={checks ? 'mt-2' : ''}
        go={p.needs.length ? needGo(p.needs[0], s) : waits.length ? waitGo(waits[0]) : undefined}>
        {/* What is missing as chips, not a list of sentences (O2b, show-dont-tell "a count and chips"); the count is the line above. */}
        {p.needs.length > 0 && <ul data-testid="cma-needs" aria-label="Still needed" class="mt-2 flex flex-wrap gap-2">
          {p.needs.slice(0, 8).map((n) => <li key={n} title={n} class={CHIP}><span aria-hidden="true">{chipOf(n)}</span><span class="sr-only">{n}</span></li>)}{p.needs.length > 8 && <li class={CHIP}>and {p.needs.length - 8} more</li>}</ul>}
      </Counter>
      {p.blocked && <p class="mt-2 text-sm text-bad">{p.blocked}</p>}
      {/* Worked out: the limit against the borrowing planned and today's, on one scale (O2b), then the current ratio. */}
      {v && !p.blocked ? <div class="mt-4">
        <AmountBars unit={v.key[0]?.note ? `The limit is ${v.key[0].note}.` : ''} rows={v.limits.map((l, i) => ({ ...l, testid: i === 0 ? 'cma-key-0' : l.key === 'today' ? 'cma-key-1' : undefined }))} />
        <p class="mt-4 flex items-baseline justify-between gap-3"><span class={`text-sm ${MUTED}`}>{v.key[2]?.label}</span>
          <span data-testid="cma-key-2" class="figure text-xl text-ink">{v.key[2]?.value}</span></p>
      </div>
      : <dl class="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {/* Folded, from 1024 px the rail beside gives today's limit: it is not said twice (D-UX-237). */}
        {(v?.key ?? outline.map((label) => ({ label, value: undefined, note: undefined }))).map((k, i) => <div key={k.label} class={fold && i === 1 ? 'lg:hidden' : undefined}>
          <dt class={`text-sm ${MUTED}`}>{k.label}</dt>
          <dd data-testid={`cma-key-${i}`} class="figure text-2xl text-ink">{k.value ?? (i === 1 && now !== undefined ? `₹${s.existingLimit}`
            : <Dash what={k.label} to={i === 1 ? 'fld-cma-existing' : 'cma-figures'} />)}</dd>
          {k.note && <dd class={`text-sm ${MUTED}`}>{k.note}</dd>}
        </div>)}
      </dl>}
      {v && !p.blocked && <p class="mt-3"><a href="#download" data-testid="cma-to-download" class="inline-flex min-h-11 items-center font-medium text-link">Go to the download</a></p>}
    </div>
    {used.length > 0 && <div data-testid="cma-used" role="status" class="mt-3 rounded-control border-l-4 border-ink bg-surface p-3">
      <p class="font-medium text-ink">The plan is used: these figures above changed.</p>
      <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink tabular-nums">{used.map((c) => <li key={c.key}>{c.label}: {c.was || 'none'} → {c.now}</li>)}</ul>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" data-testid="cma-undo" class={BUTTON} onClick={undo}>Undo</button>
        <button type="button" data-testid="cma-keep" class={BUTTON} onClick={keep}>Keep these</button>
      </div>
    </div>}
    {v && !p.blocked && <Levels s={s} update={update} use={use} />}
  </section></div>;
}

/** A need as a chip: the year without its kind, the count without "the first …", a bracket left off; the full words stay for screen readers and on hover. */
const chipOf = (n: string) => n.replace(/ \((?:audited|estimate|projection)\)/, '').replace(/, the first .*$/, '').replace(/ \([^()]*\)$/, '');
const CHIP = 'inline-flex min-h-9 items-center rounded-full border border-dashed border-edge px-3.5 text-sm text-ink';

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
  const cols = margin ? 'grid-cols-4 sm:grid-cols-[7rem_repeat(4,minmax(0,1fr))]' : 'grid-cols-3 sm:grid-cols-[7rem_repeat(3,minmax(0,1fr))]';
  const say = (w: string) => <span class="sr-only">{w} </span>;
  return <figure data-testid="cma-funding" class="m-0 mt-10 max-w-3xl">
    <h3 class="text-title text-ink">How the working-capital gap is met</h3>
    <p class={`mt-1 max-w-prose text-sm ${MUTED}`}>The gap is the current assets less the current liabilities other than the bank. You meet part of it, the net working capital; the bank lends the rest. In rupees.</p>
    <div role="presentation" aria-hidden="true" data-testid="cma-funding-head" class={`mt-3 grid ${cols} items-end gap-x-3 border-b border-line pb-1.5 text-xs font-medium ${MUTED}`}>
      <span class="hidden sm:block">Year</span>
      <span class="text-right">Gap</span>
      <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block size-2.5 shrink-0 rounded-sm bg-ink" />Yours</span>
      <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block size-2.5 shrink-0 rounded-sm bg-ink/25" />The bank’s</span>
      {margin && <span class="inline-flex items-center justify-end gap-1.5 text-right"><span class="inline-block h-3 w-0.5 shrink-0 bg-marigold" />The {pct}% margin</span>}
    </div>
    <ol class="mt-2 space-y-3">
      {years.map((y) => {
        const old = y.kind === 'audited', own = Math.max(0, y.nwc);
        return <li key={y.year}>
          <p class={`grid ${cols} items-baseline gap-x-3 text-sm tabular-nums`}>
            <span class={`col-span-full sm:col-span-1 ${old ? MUTED : 'font-medium text-ink'}`}>{y.year}</span>
            <span class="figure whitespace-nowrap text-right text-ink">{say('Gap')}{y.texts.gap}</span>
            <span class={`whitespace-nowrap text-right ${MUTED}`}>{say('Yours')}{y.texts.nwc}</span>
            <span class={`whitespace-nowrap text-right ${MUTED}`}>{say('The bank’s')}{y.texts.bank}</span>
            {margin && <span class={`whitespace-nowrap text-right ${y.short ? 'text-warn' : MUTED}`}>{y.texts.margin ? <>{say(`The ${pct}% margin`)}{y.texts.margin}<span class="block text-xs">{y.short ? 'short' : 'met'}</span></> : ''}</span>}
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
function Lead({ v }: { v: NonNullable<CmaPreview['view']> }) {
  return <>
    <Funding years={v.funding} pct={v.marginPct} />
    {v.flags.length > 0 && <div class="mt-8">
      <h3 class="text-title text-ink">To look at</h3>
      <ul data-testid="cma-flags" class="mt-1 max-w-prose list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{v.flags.map((f) => <li key={f}>{f}</li>)}</ul>
    </div>}
  </>;
}

/** The forms under the answer, full width from 1024 px: Forms I to VI and the ratios, after the lead when it is not beside the answer. */
function Forms({ p, wide, lead }: { p: CmaPreview; wide: boolean; lead: boolean }) {
  const v = p.view;
  if (!v) return null;
  return <section id="cma-forms" aria-label="Forms I to VI">
    {lead && <Lead v={v} />}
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
function Download({ s, p, update, ahead, way }: { s: CmaState; p: CmaPreview; update: Update; ahead?: boolean | Pick<Ahead, 'losses' | 'taxBy' | 'partners'>; way?: CmaWay | '' }) {
  const f = s.doc, set = (patch: Partial<CmaFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  const own = docNeeds(f), ready = !!p.view && !p.blocked;
  const field = (id: keyof CmaFacts, label: string, hint?: string) =>
    <TextField id={`fld-cma-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id] ?? ''} said={boxSaid(f[id] ?? '')} invalid={!!boxSaid(f[id] ?? '')} onCommit={(t) => set({ [id]: t })} />;
  // Before the forms show figures the section is one line (UX8, review finding 9).
  if (!ready) return <Folded id="download" title="Download the CMA data"><span data-testid="cma-doc-wait">{p.blocked
    ? 'No document while the two computations disagree.' : SHARED.wait}</span></Folded>;
  return <Section id="download" title="Download the CMA data">
    <p class={`mt-2 ${HINT}`}>{SHARED.files}</p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {field('name', W.name)}
      {field('lender', W.lender, SHARED.lender)}
      {field('preparedBy', W.preparedBy, SHARED.preparedBy)}
    </div>
    {ready
      ? <div class="mt-5">
        <p data-testid="cma-doc-status" class={`${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!own.length && <Tick />}{docStatus(s, p)}</p>
        {own.length > 0 && <ul data-testid="cma-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">{own.map(docItem)}</ul>}
        <Downloads pre="cma" doc={(today) => cmaDoc(s, p, today, ahead, way)} name={(kind) => fileName(s, p, kind)} />
        <InAppNote id="cma-in-app" />
      </div>
      : null}
  </Section>;
}

/** Where the first need is typed: an intangible asset or a partners’ box under More options (PROJ1b, LAW1b), the rest in the figures. */
function needGo(n: string, s: CmaState) {
  const c = /intangible/.test(n) ? columnsOf(s.startYear).find((k) => n.startsWith(k.fy)) : undefined;
  const partner = n.startsWith('The interest to partners') ? 'interest' : n.startsWith('The rate of interest to partners') ? 'rate' : n.startsWith('The partners’') ? 'pay' : undefined;
  if (!c && !partner) return { to: 'cma-figures', what: n };
  const id = c ? `fld-cma-intangibles-${c.id}` : `fld-cma-partners-${partner}`;
  return { to: id, what: n, onClick: (e: Event) => { e.preventDefault();
    reach(document.getElementById('cma-more') ? 'cma-more' : 'more-options', (d) => { (d as HTMLDetailsElement).open = true; focusBox(document.getElementById(id)); }); } };
}
