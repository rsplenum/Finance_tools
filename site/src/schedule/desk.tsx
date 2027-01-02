/**
 * The schedule on the Officer's Notes desk (DESK-SCHED, UX-127): its answers as the pad's case notes with the officer's
 * query under any figure that no longer fits, its one-page summary, its paper, and the example the empty pad opens on.
 * Every figure is the engine's; nothing here works one out.
 */
import { fitsSaid, notFit } from './hero';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Downloads, useFirm } from '../Downloads';
import { LOAN_SAMPLE, markExample } from '../LoadExample';
import { FilesRow } from '../desk/Files';
import { useWorn, type PadDoc } from '../desk/worn';
import type { NoteBlank, NotePart, OfficerAsked } from '../desk/contract';
import type { Block, Doc, Part } from '../doc/doc';
import { LifeBands } from '../dscr/Schedule';
import { LINK_BUTTON } from '../fields';
import { LABELS } from '../labels';
import { termWords } from '../term';
import { scheduleChart } from '../worked/schedule';
import type { ReviewLine } from '../worked/Review';
import type { ScheduleMisfit } from '../../../engine/schedule-links';
import { answerOf, example, KIND_WORDS, monthsOf, peakOf, shown, type Answer, type Facts } from './model';

/** The answer a misfit is said under, and its first box. */
const MISFIT_LINE: Record<ScheduleMisfit['field'], [line: string, box: string]> = {
  tenure: ['tenure', 'fld-tenure'], shares: ['shares', 'fld-shares'], tiers: ['tier-0', 'fld-tier-0-count'], runs: ['run-0', 'fld-run-0-count'],
  balloon: ['balloon', 'fld-balloon'], prepay: ['prepay-0', 'fld-prepay-0-at'], rates: ['rate-0', 'fld-rate-0-at'],
};
/** A figure a later answer left behind, as the officer reads it back: why it no longer fits, then what would. */
export type TakeFix = (m: ScheduleMisfit, fix?: ScheduleMisfit['take']) => void;
export const askedOf = (m: ScheduleMisfit, step: string, take?: TakeFix): OfficerAsked => ({ id: `misfit-${m.field}`, step, box: MISFIT_LINE[m.field][1], tone: 'stop',
  brief: notFit(m.what), says: m.why, question: fitsSaid(m.fits),
  ...(take && (m.take || m.also) ? { fixes: [...(m.take ? [{ label: m.takeText ?? 'Use it', go: () => take(m) }] : []), ...(m.also ? [{ label: m.also.takeText, go: () => take(m, m.also!.take) }] : [])] } : {}) });

/** The line a box belongs to: a tier's or a run's boxes share one. */
const lineOf = (box: string) => box.replace(/^fld-/, '').replace(/(-\d+)-(count|amount|surplus|at|rate|for|from|rise|left|months)$/, '$1');
/** One step of the walk on the pad: each answer as typed, changed where it stands, and what is still empty. */
export function notePart(x: { id: string; name: string; lines: ReviewLine[]; wanted: { what: string; to: string; empty?: boolean }[]; misfits: ScheduleMisfit[]; take?: TakeFix;
  go: (box: string) => () => void; inline: (key: string) => NoteBlank['inline'] }): NotePart {
  const at = (m: ScheduleMisfit) => MISFIT_LINE[m.field][0], has = new Set(x.lines.map((l) => l.key));
  return { id: x.id, name: x.name, steps: [x.id], left: x.wanted.length + x.misfits.length, added: [],
    lines: x.lines.map((l) => ({ ...l, inline: x.inline(l.key), asks: x.misfits.filter((m) => at(m) === l.key).map((m) => askedOf(m, x.id, x.take)) })),
    // A figure typed but not readable is on its line, with what to type; only an empty box is a blank.
    blanks: x.wanted.filter((w) => w.empty || !has.has(lineOf(w.to))).map((w) => ({ key: lineOf(w.to), label: w.what, wanted: true, inline: x.inline(lineOf(w.to)), go: x.go(w.to) })),
    loose: x.misfits.filter((m) => !has.has(at(m))).map((m) => askedOf(m, x.id, x.take)) };
}

/** The paper the pad previews, made a moment after the last key, with the sample's mark while the example is open. */
export function useSchedulePaper(make: () => Doc | undefined, on: unknown[], o: { ready: boolean; example: boolean; wait: number }): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<Doc>();
  useEffect(() => {
    if (!o.ready) { setMade(undefined); return; }
    const t = setTimeout(() => { const d = make(), m = d && o.example ? markExample(d, LOAN_SAMPLE) : d; setMade(m && firm ? { ...m, firm } : m); }, o.wait);
    return () => clearTimeout(t);
  }, [...on, o.ready, o.example, firm, o.wait]);
  const worn = useWorn(made, undefined, 'none');
  return o.ready ? worn : undefined;
}
export function ScheduleFiles({ doc, name, total }: { doc: (today: string) => Doc | undefined; name: (k: 'pdf' | 'xlsx' | 'docx') => string; total?: number }) {
  return <FilesRow pre="schedule" total={total}>{(format) => <Downloads pre="schedule" one={format} doc={doc} name={name} />}</FilesRow>;
}

/** At a glance: what the loan costs, a bar a year of principal and interest with the balance, and the terms it stands on.
 * The instalment is the answer's own headline and is not said again. */
export function scheduleGlance(a: Answer): Part {
  const exact = Boolean(a.plan.exact), p = a.plan, wait = p.holidayMonths ?? 0;
  // The same years as the answer's picture, named as it names them, each with the balance left at its end.
  const chart = { ...scheduleChart(a.view), title: 'Principal and interest by year', names: ['Principal', 'Interest'] as [string, string] };
  chart.unit = `${/₹ \w+/.exec(chart.unit)?.[0] ?? '₹'}, with the loan balance at each year end`;
  const blocks: Block[] = [
    { kind: 'title', text: 'Schedule at a glance', small: true },
    { kind: 'figures', items: [
      ...(a.cashMost ? [{ label: 'Maximum loan', value: shown(a.cashMost.amount, exact) }] : a.cash && a.cash.left > 0 ? [{ label: 'Unpaid at the end', value: shown(a.cash.left, exact) }] : []),
      { label: 'Total interest', value: `₹${a.view.interest}` },
      ...(a.view.paid ? [{ label: 'Total repayment', value: `₹${a.view.paid}` }] : []),
      { label: 'Number of instalments', value: String(a.view.count) },
      ...(peakOf(a.s, p) !== undefined ? [{ label: 'Largest instalment', value: shown(a.s.largest, exact) }] : []),
      ...(a.s.last !== a.s.first ? [{ label: 'Last instalment', value: shown(a.s.last, exact) }] : []),
    ] },
    { kind: 'chart', chart },
    { kind: 'facts', lines: [
      [[LABELS.loanAmount, `₹${a.view.loan}`], ['Interest rate', `${p.ratePct}% p.a.`]],
      [[LABELS.tenure, termWords(p.tenureMonths as number)], [LABELS.moratorium, wait ? termWords(wait) : 'None']],
      [[LABELS.repayment, KIND_WORDS[a.kind].label]],
    ] },
  ];
  return { name: 'Schedule at a glance', blocks };
}

/** What the empty pad opens on: the example loan's years drawn, and the one way to see it worked. Gone at the first answer. */
export function FirstOpen({ onTry }: { onTry: () => void }) {
  const x = useMemo(() => { const f: Facts = example(), a = answerOf(f); return 'needs' in a ? undefined : { a, term: termWords(monthsOf(f.tenure)!), rate: f.rate, loan: a.view.n.loan / 1e5 }; }, []);
  if (!x) return null;
  const key = 'inline-block size-2.5 rounded-sm';
  return <figure data-testid="pad-first" class="pt-2">
    <figcaption class="text-base font-medium text-ink text-pretty">Example: a ₹{x.loan} lakh business loan at {x.rate}% p.a. over {x.term}</figcaption>
    <div class="relative mt-5 h-52" role="img" aria-label="Each year you repay more principal and pay less interest, until the loan is fully repaid."><LifeBands sch={x.a.view} months={x.a.view.years.flatMap((y) => y.months)} yearly /></div>
    <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block h-0.5 w-3 bg-ink" />Outstanding balance</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`${key} bg-ink/60`} />Principal each year</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`${key} bg-marigold`} />Interest each year</span>
    </p>
    <button type="button" data-testid="pad-first-try" class={`mt-6 ${LINK_BUTTON}`} onClick={onTry}>Try worked example</button>
  </figure>;
}
