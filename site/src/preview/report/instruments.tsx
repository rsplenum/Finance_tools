/**
 * The answer's four tabs (UX-87.1): the live tool's own instruments, mounted as they stand, never a simpler copy. Fine-tune
 * is the live mixer board with its score, the promoters' limit and the repayment methods; Sensitivity the live stress
 * sliders with their break points; Scenarios the live builder; Benchmarks the live ratio table with its picker. Every
 * figure is the model's or the engine's, and every change goes through the Desk's one bridge to the live state.
 * The glue under Fine-tune repeats `Tune` in `report/Report.tsx` (a copy on the map, `docs/twins.json`).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Desk, Score, type DeskLever } from '../../MakeItWork';
import { BUTTON, FILLED, HINT, STATE, TextField, keepYears } from '../../fields';
import { Ratios, WhatIf } from '../../report/CheckPage';
import { DOCK_NAME, DOWN, MONEY, Ways, verdictOf } from '../../report/Report';
import { AS_TYPED, amountOf, applyPlan, boardOf, planOf, repaymentView, reportScenariosOf, sameLevers, tidyAmount, type LeverId, type Levers, type PlanView, type ReportPreview,
  type ReportState, type ViableView } from '../../report/model';
import { W } from '../../report/words';
import { Scenarios } from '../../worked/Scenarios';
import { misread } from '../../words';

type Update = (f: (s: ReportState) => ReportState) => void;
export type TabId = 'change' | 'stress' | 'keep' | 'checks';
export const TAB_LIST: [TabId, string][] = [['change', 'Fine-tune'], ['stress', 'Sensitivity'], ['keep', 'Scenarios'], ['checks', 'Benchmarks']];

/** What the sliders are worked on: the figures alone, as the live tool keys them. */
const baseOf = (s: ReportState) => JSON.stringify({ ...s, promotersMost: '', plantSales: '', plantCost: '', doc: undefined, words: undefined, story: undefined, read: undefined, scenarios: undefined, cover: undefined });
const bad = (t: string) => !!t.trim() && amountOf(t) === undefined;

/** The mixer board, its score and what the plan changes; then the repayment methods. */
function FineTune({ s, base, on, update }: { s: ReportState; base: string; on: boolean; update: Update }) {
  const [planned, setPlan] = useState<{ on: string; plan: PlanView | undefined }>();
  const [lv, setLv] = useState<Levers>(AS_TYPED);
  const [touched, setTouched] = useState<LeverId[]>([]);
  const plan = planned?.on === base ? planned.plan : undefined;
  const replan = (ids: LeverId[], at: Levers) => {
    const q = planOf(s, Object.fromEntries(ids.map((id) => [id, at[id]])));
    setPlan({ on: base, plan: q }); setTouched(ids); if (q) setLv(q.levers);
  };
  // The sliders start from the figures as typed, and again whenever a figure changes under them.
  useEffect(() => { if (on && !plan) replan([], AS_TYPED); }, [on, base]);
  useEffect(() => { if (plan) replan(touched, lv); }, [s.promotersMost]);
  const b = useMemo(() => (plan ? boardOf(plan, lv) : undefined), [plan, lv]);
  const ways = useMemo(() => repaymentView(s), [base]);
  const move = (id: LeverId, n: number) => { setLv((l) => ({ ...l, [id]: n })); if (!touched.includes(id)) setTouched([...touched, id]); };
  const desk = () => {
    if (!plan || !b) return null;
    const group = (by: 'borrower' | 'lender') => plan.cards.filter((c) => c.by === by).map((c): DeskLever => ({ id: c.id, head: c.head, short: DOCK_NAME[c.id],
      m: b.moves[c.id], value: lv[c.id], set: (n: number) => move(c.id, n), down: DOWN.has(c.id), step: MONEY.has(c.id) ? 1000 : 1 }));
    const yours = group('borrower'), tl = yours.findIndex((x) => x.id === 'promoters');
    if (tl >= 0) yours.splice(tl, 0, { ...yours[tl], id: 'own', head: 'Higher promoters’ contribution, the term loan lower by the same amount', short: 'Contri\u00adbution', m: b.own, down: false });
    const theirs = group('lender');
    return yours.length + theirs.length > 0 ? <Desk testid="rep-dock" head="Slide up for more, down for less."
      groups={[{ id: 'borrower', name: 'Yours to change', levers: yours }, { id: 'lender', name: 'If the lender agrees', levers: theirs }]} /> : null;
  };
  return <div class="ins-fine">
    <TextField id="fld-promotersMost" label="Maximum promoters’ contribution, if known" hint={W.most} unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount}
      invalid={bad(s.promotersMost)} said={bad(s.promotersMost) ? misread.amount('the maximum promoters’ contribution', '10,00,000 or 10 L') : undefined}
      onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
    {plan && b ? <div data-testid="rep-plan">
      {desk()}
      <Score pre="rep" checks={b.checks} line={b.count} ok={b.works && !b.cash} bottom="var(--ins-foot, 0px)" />
      {b.steps.length > 0 && <ol data-testid="rep-plan-steps" class="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-ink">{b.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
      {b.promoters && <p data-testid="rep-plan-promoters" class={`mt-1 text-sm ${b.over ? 'font-medium text-bad' : 'text-ink'}`}>{b.promoters}</p>}
      {b.still.length > 0 && <ul data-testid="rep-plan-still" class="mt-2 list-disc space-y-0.5 pl-5 text-sm text-bad">{b.still.map((t) => <li key={t}>{keepYears(t)}</li>)}</ul>}
      <p data-testid="rep-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
      {plan.mudraShort && <p data-testid="rep-mudra-short" class={`mt-2 ${STATE} text-warn`}>{plan.mudraShort}</p>}
      {(b.steps.length > 0 || !sameLevers(lv, AS_TYPED)) && <div class="mt-3 flex flex-wrap gap-2">
        {b.steps.length > 0 && <button type="button" data-testid="rep-plan-use" class={FILLED} onClick={() => update((x) => applyPlan(x, lv).s)}>Use these changes</button>}
        {!sameLevers(lv, AS_TYPED) && <button type="button" data-testid="rep-plan-back" class={BUTTON} onClick={() => replan([], AS_TYPED)}>Back to my figures</button>}
      </div>}
    </div> : <p class={HINT}>{W.sliders}</p>}
    {ways && <section data-testid="rep-repayment" class="ins-part" aria-labelledby="ins-ways-h">
      <h3 id="ins-ways-h" class="text-sub text-ink">{W.ways}</h3>
      <p data-testid="rep-repayment-lead" class="mt-1 text-sm text-ink">{ways.lead}</p>
      <Ways ways={ways} use={(r) => update((x) => ({ ...x, loan: { ...x.loan, repayment: r.value } }))} />
      {ways.notes.map((n) => <p key={n} class={HINT}>{n}</p>)}
    </section>}
  </div>;
}

/** The four tabs, one panel in view. A panel once opened stays mounted, so its sliders keep their place between tabs. */
export function Instruments({ s, p, room, tab, setTab, update }: { s: ReportState; p: ReportPreview; room?: ViableView; tab: string; setTab: (t: TabId) => void; update: Update }) {
  const at = TAB_LIST.some(([id]) => id === tab) ? (tab as TabId) : 'change', base = useMemo(() => baseOf(s), [s]);
  const seen = useRef(new Set<TabId>()); seen.current.add(at);
  const row = useRef<HTMLDivElement>(null);
  const key = (e: KeyboardEvent) => {
    const i = TAB_LIST.findIndex(([id]) => id === at), n = TAB_LIST.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault(); setTab(TAB_LIST[to][0]); row.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };
  const panel = (id: TabId, body: () => ComponentChildren) => <div key={id} id={`ins-${id}`} role="tabpanel" aria-labelledby={`ins-tab-${id}`} hidden={at !== id} class="tw ins-panel">{seen.current.has(id) ? body() : null}</div>;
  const head = verdictOf(p)?.head ?? '';
  return <div class="ins">
    <div ref={row} role="tablist" aria-label="Change and test the answer" class="ins-tabs" onKeyDown={key}>
      {TAB_LIST.map(([id, t]) => <button key={id} type="button" role="tab" id={`ins-tab-${id}`} aria-selected={at === id} aria-controls={`ins-${id}`} tabIndex={at === id ? 0 : -1} class="ins-tab" onClick={() => setTab(id)}>{t}</button>)}
    </div>
    {panel('change', () => <FineTune s={s} base={base} on={at === 'change'} update={update} />)}
    {panel('stress', () => (p.checks ? <WhatIf s={s} room={room} folded /> : null))}
    {panel('keep', () => <Scenarios list={s.scenarios ?? []} view={(l) => reportScenariosOf({ ...s, scenarios: l })} head="h3" quiet onChange={(l) => update((x) => ({ ...x, scenarios: l }))} />)}
    {panel('checks', () => <Ratios s={s} p={p} update={update} head={head} emphasis={false} setEmphasis={() => {}} collateral={() => null} folded />)}
  </div>;
}

