/**
 * The estimate on the officer's desk (DESK-EST): what the shared kit (site/src/desk/) is given for this tool. Its officer
 * asks about a figure outside the usual rules and never stops the estimate, since a construction cost has no benchmark to
 * meet. At a glance is drawn from the case itself, the total and its rate over the drawn plan, so the rooms being sized
 * show beside their boxes. Every figure is the engine's, through plan-model.ts.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Misfit } from '../../../engine/estimate-links';
import { isoDate } from '../download';
import { Downloads, useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import { FilesRow } from '../desk/Files';
import type { Assumption, NotePart, OfficerAsked } from '../desk/contract';
import { useWorn, type PadDoc } from '../desk/worn';
import type { Doc } from '../doc/doc';
import { LINK_BUTTON, SourceOf, type AssumedRow } from '../fields';
import type { ReviewLine } from '../worked/Review';
import { assumedPicture, BD, Drawn, ShedDrawnBlock, type PlanHeld } from './Drawn';
import { planDrawing, NARROW, type DrawnView } from './drawing';
import { ESTIMATE_EXAMPLES } from './examples';
import { knownLayout } from './example-plans';
import type { PlanSheet } from '../doc/plan-sheet';
import { planDoc, planFileName } from './plan-document';
import type { PlanPreview, PlanView } from './plan-model';
import type { PlanState } from './plan-state';
import { previewOf, type Work } from './plan-work';
import { Sketch } from './sketch';
import { E } from './worked-words';

// ---- Case notes: what was answered, and what a credit officer may ask ----

/** A figure outside the usual rules, by the box it is typed in: its name on the phone's bar, and what the officer asks. */
const ASKS: Record<Misfit['field'], { box: string; brief: string; question: string }> = {
  height: { box: 'fld-height', brief: 'Ceiling height to check', question: 'Is this the height on the approved building plan?' },
  lift: { box: 'fld-lift', brief: 'Lift to check', question: 'Does the approved building plan show a lift?' },
  steel: { box: 'fld-steel', brief: 'Steel to check', question: 'Is this the structural engineer’s figure?' },
  plot: { box: 'fld-plot-l', brief: 'Plot size to check', question: 'Will you build more floors, or is the plot larger?' },
};
/** The officer's questions, all on the home's step, where each of these figures is typed. */
export const officerQueries = (misfits: Misfit[], take: (m: Misfit) => void): OfficerAsked[] => misfits.map((m) => {
  const a = ASKS[m.field];
  return { id: `misfit-${m.field}`, step: 'home', box: a.box, tone: 'ask', brief: a.brief, says: m.why, question: a.question, fixes: [{ label: m.takeText, go: () => take(m) }] };
});

/** One step's part of the notes: its answers, its empty boxes, and the officer's questions on it. */
export const notePart = (p: { id: string; name: string; left: number; lines: ReviewLine[]; wanted: { key: string; label: string; go: () => void; inline?: ReviewLine['inline'] }[]; asks?: OfficerAsked[]; total?: NotePart['total'] }): NotePart => ({
  id: p.id, name: p.name, steps: [p.id], left: p.left, added: [],
  lines: p.lines.map((l) => ({ ...l, asks: [], ...(p.id === 'rooms' || l.counted ? { told: true } : {}) })),
  blanks: p.wanted.map((w) => ({ ...w, wanted: true })),
  loose: p.asks ?? [], ...(p.total ? { total: p.total } : {}),
});

// ---- At a glance: the total, its rate, and the home it is for ----

/** The estimate at a glance, from the first step it can be worked out at: the cost and its rate first, then the home drawn. The
 * cost is said once on a screen: a phone's sheet has it at its head, and the last step has it beside this tab (UX-137.3). */
export function Glance({ v, last, said, rows, held, act }: { v: PlanView; last: boolean; said: string; rows: AssumedRow[]; held: PlanHeld; act: { height: () => void; plot: () => void } }) {
  const change = (id: 'height' | 'plot') => <button type="button" data-testid={`est-drawn-${id}-change`} class={LINK_BUTTON} onClick={act[id]}>{E.changeIt}</button>;
  return <div data-testid="est-glance" class="min-w-0">
    <div data-testid="est-cost" class={last ? 'hidden' : 'max-lg:hidden'}>
      <h3 class="text-sm text-ink-muted">{E.asked}</h3>
      <p class="mt-0.5 text-2xl font-semibold tracking-tight text-ink num"><span class="font-normal text-ink-muted">{E.about}</span> <span data-fig>{v.headline}</span></p>
      <p class="mt-1 text-sm text-ink-muted text-pretty">{said}. {E.perSqft(v.perSqft, v.perName.toLowerCase())}</p>
    </div>
    {(v.drawn || v.shedDrawn || v.blockDrawn) && <div class={last ? undefined : 'lg:mt-5 lg:border-t lg:border-line lg:pt-4 lg:[--over-plan:9.75rem]'}>
      {v.drawn && <Drawn v={v.drawn} rows={rows} testid="est-drawn" part={v.partWhat} held={held} act={{ height: change('height'), ...(v.plot ? { plot: change('plot') } : {}) }} />}
      {v.shedDrawn && <ShedDrawnBlock v={v.shedDrawn} testid="est-shed-drawn" />}
      {v.blockDrawn && <ShedDrawnBlock v={v.blockDrawn} words={BD} testid="est-block-drawn" />}
    </div>}
  </div>;
}

// ---- Assumptions: a value and a reason a row, the whole of it and its source on a tap ----

/** The estimate's assumptions as the notepad's rows. `box` opens the box or the step that changes one, where the case has it. */
export const padAssumed = (rows: AssumedRow[], drawn: DrawnView | undefined, box: (what: string) => (() => void) | undefined): Assumption[] => rows.map((r) => {
  const go = box(r.what), picture = drawn && assumedPicture(drawn, r.what);
  return { id: r.id, what: r.what, shown: r.value, brief: r.reason, reason: r.reason, why: r.why ?? r.own ?? '', ...(go ? { go } : {}),
    more: <>{picture}<SourceOf r={r} /></> };
});

// ---- The report: the download's own pages ----

/** The estimate as its PDF prints it, a moment after the typing stops; undefined until there is a cost. */
export function useEstimatePaper(s: PlanState, p: PlanPreview, plan: PlanSheet | undefined, o: { example: boolean; wait: number }): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<Doc>(), ready = !!p.view;
  useEffect(() => {
    if (!ready) { setMade(undefined); return; }
    const t = setTimeout(() => { const d = planDoc(s, p, isoDate(new Date()), plan), m = d && o.example ? markExample(d, E.sampleOf) : d; setMade(m && firm ? { ...m, firm } : m); }, o.wait);
    return () => clearTimeout(t);
  }, [s, p, plan, ready, o.example, firm, o.wait]);
  const worn = useWorn(made, undefined, 'none');
  return ready ? worn : undefined;
}
export const EstimateFiles = ({ s, p, plan, total }: { s: PlanState; p: PlanPreview; plan?: PlanSheet; total?: number }) =>
  <FilesRow pre="est" total={total}>{(format) => <Downloads pre="pl" one={format} doc={(today) => planDoc(s, p, today, plan)} name={(kind) => planFileName(s, p, kind)} />}</FilesRow>;

// ---- Before the first answer ----

const SAMPLE = ESTIMATE_EXAMPLES[0];
/** What the estimate builds, before anything is answered: one example's rooms to scale and their cost, and a way to open it. */
export function FirstOpen({ work, onTry }: { work: Work | undefined | null; onTry: () => void }) {
  const shown = useMemo(() => {
    const v = previewOf(SAMPLE.make(), work).view, home = v?.drawn?.plan.home, l = home && knownLayout(JSON.stringify(home));
    return v?.drawn && home && l ? { v, plan: planDrawing(l, home, new Set(v.drawn.plan.on), v.drawn.plan.ft, NARROW + 50, 0, [], 380, true) } : undefined;
  }, [work]);
  return <figure data-drawn data-testid="pad-first" class="pt-2">
    <figcaption class="text-base font-medium text-ink text-pretty">{E.first.title}</figcaption>
    <div class="relative mt-4 min-h-72 max-w-[24rem]">{shown && <Sketch d={shown.plan} id="est-first-plan" class="block" />}</div>
    {shown && <p class="mt-4 text-sm text-ink-muted text-pretty">{E.first.says(shown.v.headline)}</p>}
    <button type="button" data-testid="pad-first-try" class={`mt-6 ${LINK_BUTTON}`} onClick={onTry}>{E.first.go}</button>
  </figure>;
}

/** What the notepad says it knows while the cost waits for the rest. */
export const knownOf = (xs: [id: string, label: string, value: string | undefined][]) => xs.map(([id, label, value]) => ({ id, label, ...(value ? { value } : {}) }));
