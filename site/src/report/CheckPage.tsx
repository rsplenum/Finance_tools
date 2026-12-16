/**
 * The check page's parts (Rahul's notes of 15-11-2026, D-UX-372; CHECK2): the one table of benchmark ratios, a benchmark
 * changed in the table itself (a wheel on a phone), and What if, both rows of Fine-tune now. The summary that stood first
 * ("Check your figures") is the data review beside the step (REVIEW1), so it is gone from here.
 * Every figure is the engine's, via model.ts, check.ts and engine/what-if.ts; nothing is worked out here.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Desk, Score, type DeskLever } from '../MakeItWork';
import { benchmarkFields, levelsOf, partNote, withBenchmark, type CheckRow, type ViableLine, type ViableView } from '../board-model';
import { BUTTON, HINT, TextField, keepYears } from '../fields';
import { STRESS_START, STRESS_TOP, heldOf, stressOf, type Stress, type ReportPreview, type ReportState, type WorkView } from './model';
import { PLAIN, SHORT, W } from './words';
import { LENDER } from '../../../engine/lender';
/** ISCR2 (D-POL-75): lenders set their own level for the interest service cover, so it is shown without a pass or fail. */
const ISCR_LEVEL = LENDER.iscr.level;

type Update = (f: (s: ReportState) => ReportState) => void;
const MUTED = 'text-ink-muted';

/** One thing the report assumes until changed (D-UX-32): what, its value in a few words, the whole of it, why in one
 * sentence (the data file's `reason`) and why in full. Shown on the data review, in its chapter (REVIEW1). */
export interface Assumption { id: string; what: string; brief?: string; shown: string; reason?: string; why: string; to?: string; go?: (e: Event) => void }

// ——— The benchmark ratios ———

/** The wheel's figures: from about 0.4 to 2.5 times the default, by 0.05 (by 0.25 from a default of 3), and the one set. */
const wheelOf = (byDefault: number, now: number) => {
  const step = byDefault >= 3 ? 0.25 : 0.05, lo = Math.max(step, Math.round((byDefault * 0.4) / step) * step), hi = Math.round((byDefault * 2.5) / step) * step;
  const xs: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step) xs.push(Math.round(v * 100) / 100);
  if (!xs.some((v) => Math.abs(v - now) < 1e-9)) { xs.push(now); xs.sort((a, b) => a - b); }
  return xs;
};
const ROW = 44;
/** The scroll wheel (Rahul, 15-11-2026): turned with a thumb, a detent a figure; on Android each detent clicks (the
 * vibration API), an iPhone turns silently (Safari has none; D-UX-372). A spin button for the keyboard and screen readers. */
function Wheel({ id, label, values, value, set }: { id: string; label: string; values: number[]; value: number; set: (v: number) => void }) {
  const box = useRef<HTMLDivElement>(null), at = useRef(values.findIndex((v) => Math.abs(v - value) < 1e-9)), timer = useRef<number>();
  const [i, setI] = useState(at.current);
  useLayoutEffect(() => { const k = values.findIndex((v) => Math.abs(v - value) < 1e-9); at.current = k; setI(k); if (box.current) box.current.scrollTop = k * ROW; }, [value, values.length]);
  const settle = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => { if (Math.abs(values[at.current] - value) > 1e-9) set(values[at.current]); }, 160); };
  const onScroll = () => {
    const k = Math.max(0, Math.min(values.length - 1, Math.round((box.current?.scrollTop ?? 0) / ROW)));
    if (k !== at.current) { at.current = k; setI(k); if ('vibrate' in navigator) navigator.vibrate(6); }
    settle();
  };
  const by = (n: number) => { const k = Math.max(0, Math.min(values.length - 1, at.current + n)); box.current?.scrollTo({ top: k * ROW, behavior: 'smooth' }); };
  return <div class="wheel">
    <div ref={box} id={id} data-testid={id} role="spinbutton" tabIndex={0} aria-label={`${label}: turn to set the benchmark`} aria-valuenow={values[i]} aria-valuemin={values[0]} aria-valuemax={values[values.length - 1]}
      aria-valuetext={values[i]?.toFixed(2)} class="wheel-track" onScroll={onScroll}
      onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); by(e.key === 'ArrowUp' ? -1 : 1); } }}>
      {values.map((v, k) => <div key={v} class="wheel-item" data-at={k === i || undefined} onClick={() => box.current?.scrollTo({ top: k * ROW, behavior: 'smooth' })}>{v.toFixed(2)}</div>)}
    </div>
    <div aria-hidden="true" class="wheel-lens" />
  </div>;
}

/** A benchmark's figure, short: "1.25 or more" reads as "1.25+" in the table's narrow column, the words for a screen reader. */
/** "2.07 in 2027-28": the figure, and what it is read on (the year, the loan's life) under it. */
const figOf = (t = ''): [string, string] => { const m = /^(\S+)\s+(.*)$/.exec(t); return m ? [m[1], m[2]] : [t, '']; };
const short = (c: CheckRow) => c.level.replace(/ or more$/, '+').replace(/ or less$/, ' max');

/** The benchmark ratios (Rahul, 15-11-2026): one table, each ratio's benchmark, the business's figure and ✓ or ✗, in place
 * of the list at the top. A benchmark changes in the table itself; the row it moves lights up. What misses is said under
 * the table by its cause, with the rupees short (D-UX-237). */
export function Ratios({ s, p, update, head, w, emphasis, setEmphasis, collateral, folded }: {
  s: ReportState; p: ReportPreview; update: Update; head: string; w?: WorkView; emphasis: boolean; setEmphasis: (on: boolean) => void; collateral: (c: CheckRow) => preact.ComponentChildren;
  /** In Fine-tune's row (CHECK2): the row's head names it, so its own heading is for a screen reader only. */
  folded?: boolean;
}) {
  const checks = p.checks ?? [], [at, setAt] = useState<string>(), fields = benchmarkFields('fresh', s.benchmarks);
  const changed = fields.some((f) => f.value.trim());
  // The rows a change moved: their figure, level or verdict differs from the last render's (the highlight, 1.6 s).
  const was = useRef<Record<string, string>>({}), [moved, setMoved] = useState<string[]>([]);
  const sig = checks.map((c) => `${c.id}:${c.level}:${c.worst}:${c.verdict}`).join('|');
  useEffect(() => {
    const now = Object.fromEntries(checks.map((c) => [c.id, `${c.level}:${c.worst}:${c.verdict}`]));
    const m = Object.keys(was.current).length ? checks.filter((c) => was.current[c.id] !== undefined && was.current[c.id] !== now[c.id]).map((c) => c.id) : [];
    was.current = now;
    if (!m.length) return;
    setMoved(m);
    const t = setTimeout(() => setMoved([]), 1600);
    return () => clearTimeout(t);
  }, [sig]);
  const held = heldOf(checks);
  const set = (id: string, t: string) => update((u) => ({ ...u, benchmarks: withBenchmark(u.benchmarks, id, t) }));
  // Only a miss is marked (UX-32 §4, POL4): the line over the table says once that the rest meet ("Meets all 8
  // benchmarks", "Misses 2 of 8"), so a met row shows no tick and no word, its figure in plain ink; a screen reader, reading a row alone, still hears "Meets".
  // A near miss (D-POL-66) keeps its cross, in the warning's amber, and says "Near" under its figure.
  const mark = (c: CheckRow) => (c.verdict === 'meets' ? ['', 'Meets', 'text-ink'] : c.near ? ['✗', 'Near', 'text-warn'] : c.verdict === 'misses' ? ['✗', 'Misses', 'text-bad'] : ['–', 'Not read yet', MUTED]);
  return <section id="benchmarks" data-testid="rep-checks" tabIndex={-1} aria-labelledby="benchmarks-h" class={folded ? '' : 'dim-able mt-10'} data-emphasis={emphasis || undefined}>
    {/* No "Change the benchmarks" beside the heading (Rahul's review of the check, 16-11-2026, point 2): the line under it
        says to tap one. Fine-tune's link lights the benchmarks up a moment, until one is tapped. */}
    <h3 id="benchmarks-h" class={folded ? 'sr-only' : 'text-sub text-ink'}>The benchmark ratios</h3>
    {/* The verdict as it first lands: a moment's glow round it, then still (ANIM1, D-UX-388); the line wraps its words only.
        Folded in Fine-tune, a line in a list: no glow (UX-43.5, the glow bug). */}
    <p class={folded ? '' : 'mt-1'}><span data-testid={p.misses ? 'rep-misses' : 'rep-verdict'} data-land={folded ? undefined : ''} class={`inline-block font-medium ${p.misses ? 'text-bad' : 'text-ink'}`}>{head}</span></p>
    {/* Folded, Fine-tune's row already says each bank sets its own (say it once). */}
    {!folded && <p class={HINT}>Each bank sets its own: tap a benchmark to change it.</p>}
    {p.benchmarks && <p data-testid="rep-benchmarks-note" class="mt-1 text-sm text-warn">{p.benchmarks}</p>}
    <div class="paper mt-3 overflow-hidden rounded-card">
      <table class="ratio-table w-full border-collapse text-sm">
        <thead><tr>
          <th scope="col" class="text-left">Ratio</th><th scope="col" class="text-right">Benchmark</th><th scope="col" class="text-right">Your business</th>
          <th scope="col" class="w-8"><span class="sr-only">Meets or misses</span></th>
        </tr></thead>
        <tbody>{checks.map((c) => {
          const [sign, said, ink] = mark(c), f = fields.find((x) => x.id === c.id), open = at === c.id;
          const def = Number(f?.byDefault), now = c.byDefault === undefined ? def : Number(c.level.split(' ')[0]);
          return [<tr key={c.id} data-testid={`rep-check-${c.id}`} data-moved={moved.includes(c.id) || undefined} data-verdict={c.verdict}>
            <th scope="row" class="text-left font-normal text-ink">{PLAIN[c.id] ?? c.label}</th>
            <td class="text-right">
              <button type="button" data-testid={`rep-bm-${c.id}`} aria-expanded={open} aria-label={`${short(c)}: the benchmark for ${PLAIN[c.id] ?? c.label} (${c.level}). Change it`}
                class="bm-cell" data-own={c.byDefault !== undefined || undefined} onClick={() => { setAt(open ? undefined : c.id); setEmphasis(false); }}>{short(c)}</button>
              {c.byDefault !== undefined && <span class={`block text-xs ${c.looser ? 'text-warn' : MUTED}`}>yours; {c.byDefault}{c.looser ? ', looser' : ''}</span>}
            </td>
            <td class={`text-right num ${ink}`}>{said && <span class="sr-only">{said}: </span>}{figOf(c.worst)[0]}{c.near && <span aria-hidden="true" data-testid={`rep-near-${c.id}`} class="ml-1.5 rounded-full bg-warn-tint px-1.5 py-px text-xs font-semibold">Near</span>}{figOf(c.worst)[1] && <span class={`block text-xs ${MUTED}`}>{keepYears(figOf(c.worst)[1])}</span>}</td>
            <td class={`text-center text-base font-semibold ${ink}`} aria-hidden="true">{sign}</td>
          </tr>,
          open && f && <tr key={`${c.id}-edit`} class="bm-edit"><td colSpan={4}>
            <div class="flex flex-wrap items-end gap-4">
              <div class="lg:hidden pointer-coarse:block"><Wheel id={`rep-wheel-${c.id}`} label={PLAIN[c.id] ?? c.label} values={wheelOf(def, now)} value={now} set={(v) => set(c.id, Math.abs(v - def) < 1e-9 ? '' : v.toFixed(2))} /></div>
              <div class="min-w-40 flex-1"><TextField id={`fld-bm-${c.id}`} label={PLAIN[c.id] ?? c.label} hint={f.hint} value={f.value} byDefault={f.byDefault} keepBlank
                onCommit={(t) => set(c.id, t)} inputMode="decimal" said={f.error} invalid={!!f.error} /></div>
              <button type="button" data-testid={`rep-bm-done-${c.id}`} class={BUTTON} onClick={() => setAt(undefined)}>Done</button>
            </div>
          </td></tr>,
          c.id === 'securityCover' && collateral(c) && <tr key="collateral"><td colSpan={4} class="pt-0">{collateral(c)}</td></tr>];
        })}</tbody>
      </table>
    </div>
    {/* A new unit's part first year: said once under the table, never on each row (POL4b, UX-32 §4). */}
    {/* ISCR2 (D-POL-75): the interest service cover beside the DSCR, said once under the table; no pass or fail. */}
    {p.readings?.iscr && checks.length > 0 && <p data-testid="rep-iscr" class="mt-2 text-sm text-ink">
      {keepYears(`${p.readings.iscr.label}: ${p.readings.iscr.average} on average, ${p.readings.iscr.lowest} in the lowest year, ${p.readings.iscr.lowestYear}. ${ISCR_LEVEL}.`)}</p>}
    {partNote(checks) && <p data-testid="rep-part-note" class={`mt-2 text-xs ${MUTED}`}>{partNote(checks)}</p>}
    {changed && <button type="button" data-testid="rep-benchmarks-reset" class={`mt-3 ${BUTTON}`} onClick={() => update((t) => ({ ...t, benchmarks: undefined }))}>Reset to defaults</button>}
    {held.map((h) => <div key={h.cause} data-testid={`rep-cause-${h.cause}`} class="mt-4">
      <p class="font-medium text-bad">{h.head}</p>
      <p class="text-sm text-ink">{keepYears(h.text)}</p>
      <ul class="mt-1 space-y-0.5 text-sm">{h.rows.filter((c) => c.short).map((c) => <li key={c.id} data-testid={`rep-short-${c.id}`} class="text-bad">
        <span class="text-ink">{SHORT[c.id] ?? c.label}:</span> {keepYears(c.short ?? '')}</li>)}</ul>
      {h.cause === 'earns' && w && w.years.length > 0 && <>
        <p class={`mt-1 text-xs ${MUTED}`}>{W.years} {w.dscrLevel}</p>
        <ul data-testid="rep-work-years" class="flex flex-wrap gap-x-4 gap-y-0.5 text-sm num">{w.years.map((y) => <li key={y.fy}>
          <span class={MUTED}>{y.fy}{y.months < 12 ? ` (${y.months} months)` : ''}</span> <span class={y.meets ? 'text-good' : 'text-bad'}>{y.dscr}</span></li>)}</ul>
      </>}
    </div>)}
    {p.short && <div data-testid="rep-cause-cash" class="mt-4">
      <p class="font-medium text-bad">{W.cash}</p>
      <p data-testid="rep-short" class="text-sm text-ink">{p.short}</p>
    </div>}
  </section>;
}

// ——— What if ———

/** The sensitivity analysis (Rahul, 15-11-2026: "Sensitivity Analysis — Sales / Cost / ROI", ROI the rate of interest;
 * 16-12-2026, UX-63.4: "along the lines of vertical slider based fine tuner"): three upright sliders on the shared desk,
 * sales lower, costs higher and the rate up, starting at the all-three case of engine/data/report.json, the whole report
 * worked again as they move (`stressOf`), the shared score under them. Under it, how far each can go alone before a
 * benchmark misses (D-UX-50), its gauge filled by the slider. Every figure is the engine's. */
const ROOM: Record<string, string> = { sales: 'Largest fall in sales', costs: 'Largest rise in costs', rate: 'Largest rise in the rate' };
function Room({ l, by }: { l: ViableLine; by?: number }) {
  if (!l.move || l.at === undefined) return <span data-testid={`rep-room-${l.id}`} class={`room ${l.text.includes('cannot') ? 'text-bad' : MUTED}`}>{l.text.includes('cannot') ? 'No headroom: any change misses a benchmark' : l.text}</span>;
  const share = by === undefined || l.at <= 0 ? undefined : Math.min(1, by / l.at);
  return <span data-testid={`rep-room-${l.id}`} class="room">
    <span class="room-said">{ROOM[l.id]} <b data-testid={`rep-room-move-${l.id}`} class="num">{l.move.replace(/^\+/, '')}</b></span>
    {share !== undefined && <span class="room-gauge" aria-hidden="true"><span class="room-fill" data-over={by !== undefined && by > l.at ? '' : undefined} style={{ width: `${share * 100}%` }} /></span>}
  </span>;
}
const STRESS_NAME: Record<keyof Stress, string> = { sales: 'Sales', costs: 'Costs', rate: 'Rate' };
const STRESS_HEAD: Record<keyof Stress, string> = { sales: 'Sales lower than planned', costs: 'Costs higher than planned', rate: 'Interest rate higher: term loan and working-capital limit' };
export function WhatIf({ s, room, folded }: { s: ReportState; room?: ViableView; folded?: boolean }) {
  const on = JSON.stringify({ ...s, promotersMost: '', plantSales: '', plantCost: '', doc: '', words: '', scenarios: '' });
  const [t, setT] = useState<Stress>(STRESS_START);
  const v = useMemo(() => stressOf(s, t), [on, t.sales, t.costs, t.rate]);
  if (!v) return null;
  const lineOf = (id: string) => room?.lines.find((l) => l.id === id && ROOM[id]);
  const spans = room?.lines.filter((l) => ROOM[l.id]).flatMap((l) => l.span ?? []) ?? [], own = benchmarkFields('fresh', s.benchmarks).some((f) => f.value.trim());
  const ids = ['sales', 'costs', 'rate'] as const;
  const levers: DeskLever[] = ids.map((id) => ({ id, head: STRESS_HEAD[id], short: STRESS_NAME[id], m: v.moves[id], value: t[id],
    set: (n: number) => setT((x) => ({ ...x, [id]: n })), step: id === 'rate' ? STRESS_TOP.rateStep : 1 }));
  const rooms = ids.map((id) => lineOf(id)).filter((l): l is ViableLine => !!l);
  const atStart = ids.every((id) => t[id] === STRESS_START[id]);
  return <section id="what-if" data-testid="rep-whatif" aria-labelledby="what-if-h" class={folded ? '' : 'dim-able mt-6'}>
    <h4 id="what-if-h" class={folded ? 'sr-only' : 'text-sub text-ink'}>Sensitivity</h4>
    <p class={`max-w-prose ${HINT}`}>Sales lower, costs higher and the rate up, all at once. The sliders start at sales 10% lower, costs 10% higher and the rate 1 point up.</p>
    <div class="mt-3"><Desk testid="rep-stress" pre="rep-st" head="Slide up to make each one worse."
      groups={[{ id: 'worse', name: 'Worse than planned', levers }]} /></div>
    <Score pre="rep-st" checks={v.checks} line={v.count} ok={v.ok} />
    {!atStart && <div class="mt-3"><button type="button" data-testid="rep-stress-back" class={BUTTON} onClick={() => setT(STRESS_START)}>Reset</button></div>}
    {rooms.length > 0 && <>
      <p class="mt-4 text-sm font-medium text-ink">One change at a time</p>
      <ul data-testid="rep-rooms" class="mt-1 space-y-2 text-sm">{rooms.map((l) => <li key={l.id}><Room l={l} by={l.id === 'rate' ? t.rate : l.id === 'sales' ? t.sales : t.costs} /></li>)}</ul>
    </>}
    {/* The figures behind it (Rahul's second look, 16-11-2026: three sentences and a paragraph read as a load): one small
        table, each figure now and how far it holds, the same words once in a line under it. */}
    {room && spans.length > 0 && <details data-testid="rep-room-more" class="mt-2">
      <summary class="cursor-pointer py-1 text-sm font-medium text-link">The figures behind it</summary>
      <div class="paper mt-2 overflow-x-auto rounded-card">
        <table class="ratio-table span-table w-full border-collapse text-sm">
          <thead><tr><th scope="col" class="text-left"><span class="sr-only">Figure</span></th><th scope="col" class="text-right">Now</th><th scope="col" class="text-right">Holds to</th></tr></thead>
          <tbody>{spans.map((x) => <tr key={x.id} data-testid={`rep-span-${x.id}`}>
            <th scope="row" class="text-left font-normal text-ink">{x.what}</th>
            <td class={`text-right num ${MUTED}`}>{x.now}</td>
            <td data-testid={`rep-span-to-${x.id}`} class="text-right num font-medium text-ink">{x.to}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p class={`mt-2 max-w-prose ${HINT}`}>Each one alone, the rest as you entered them, against {own ? 'your benchmarks' : 'the default benchmarks (a fresh loan’s, not yet checked against an RBI publication)'}. Plan only for what the business can really reach: a lender tests sales against the market and the capacity.</p>
    </details>}
  </section>;
}
