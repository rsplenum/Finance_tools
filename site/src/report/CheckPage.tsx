/**
 * The check page's parts (Rahul's notes of 15-11-2026, D-UX-372): the report as one summary whose figures edit where
 * they sit; the one table of benchmark ratios, a benchmark changed in the table itself (a wheel on a phone); and What if.
 * Every figure is the engine's, via model.ts, check.ts and engine/what-if.ts; nothing is worked out here.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { parseMonth } from '../../../engine/parse';
import { levelFor, type RatioId } from '../../../engine/ratios';
import { whatIfTable, type WhatIfRow } from '../../../engine/what-if';
import { Cases, type CaseLine } from '../worked/Cases';
import { minus } from '../worked/scenarios';
import { benchmarkFields, levelsOf, partNote, withBenchmark, type CheckRow, type ViableLine, type ViableView } from '../board-model';
import { AssumedList, BUTTON, HINT, TextField, Tick, assumedOf, focusBox, keepYears, keypad, useDraft } from '../fields';
import { SHARED } from '../words';
import { summaryOf, type Box, type Pick, type SumLine, type SumSection } from './check';
import { ASSUMED_SET, amountOf, heldOf, inputOf, plainOf, type CarryView, type ReportPreview, type ReportState, type WorkView } from './model';
import { PLAIN, SHORT, W } from './words';
import { ID_SAID, idIn } from '../ids';

type Update = (f: (s: ReportState) => ReportState) => void;
const MUTED = 'text-ink-muted';

/** Is a box's text understood: the read-back under it when not. */
const misread = (b: Box, t: string) => {
  if (!t.trim()) return undefined;
  if (b.kind === 'text') return idIn(t) ? ID_SAID : undefined;
  if (b.kind === 'amount') return amountOf(t) === undefined ? 'Not understood. Type 6,00,000 or 6 L.' : undefined;
  if (b.kind === 'month') return parseMonth(t) ? undefined : 'Not understood. Type 2027-03 or Mar 2027.';
  return b.key === 'utilisation' || plainOf(t) !== undefined ? undefined : 'Not understood. Type a number, like 10.';
};

/** A box in place of a figure: the figure's own words as its label, its unit after, committed on leaving or Enter. */
function InBox({ b, update, first, done, same }: { b: Box; update: Update; first: boolean; done: () => void; same?: string }) {
  const [said, setSaid] = useState<string>();
  const d = useDraft(b.text, (t) => { setSaid(misread(b, t)); update((x) => b.set(x, t)); });
  useLayoutEffect(() => { if (first) focusBox(d.ref.current); }, []);
  const pre = b.kind === 'amount';
  return <label class="sum-box">
    <span class={b.label === same ? 'sr-only' : 'sum-box-label'}>{b.label}</span>
    <span class="relative block">
      {pre && <span aria-hidden="true" class={`pointer-events-none absolute inset-y-0 left-3 flex items-center ${MUTED}`}>₹</span>}
      <input id={`sum-${b.key}`} data-testid={`sum-${b.key}`} type={b.kind === 'month' ? 'month' : 'text'} autocomplete="off" spellcheck={false} enterkeyhint="done"
        inputMode={b.kind === 'text' || b.kind === 'month' ? undefined : keypad(pre ? '₹' : b.unit, 'decimal')} aria-invalid={!!said || undefined} {...d}
        onKeyDown={(e) => { d.onKeyDown(e); if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') d.onBlur(); done(); } }}
        class={`min-h-11 w-full rounded-control border bg-field py-2 text-base text-ink tabular-nums focus:border-focus ${pre ? 'pl-8' : 'pl-3'} ${b.unit && !pre ? 'pr-20' : 'pr-3'} ${said ? 'border-bad' : 'border-edge'}`} />
      {b.unit && <span aria-hidden="true" class={`pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm ${MUTED}`}>{b.unit}</span>}
    </span>
    {said && <span role="alert" class="mt-1 block text-sm text-bad">{said}</span>}
    {/* What the figure stands on, said with it. */}
    {!b.text.trim() && b.blank && <span class={`mt-1 block text-xs ${MUTED}`}>{b.blank}</span>}
  </label>;
}

/** A choice in place of a line's words: its options as chips, one tap. */
function InPick({ k, update, done }: { k: Pick; update: Update; done: (keep: boolean) => void }) {
  return <fieldset class="sum-pick">
    <legend class="sr-only">{k.label}</legend>
    {k.options.map((o) => <label key={o.value} class="sum-chip" data-on={o.value === k.value || undefined}>
      <input type="radio" name={`sum-${k.key}`} value={o.value} checked={o.value === k.value} class="sr-only"
        onChange={() => { update((x) => k.set(x, o.value)); done(k.key === 'wcBy' && o.value === 'typed'); }} />
      {o.label}
    </label>)}
  </fieldset>;
}

/** One line of the summary: its words and figure; a figure that can change is a button, and tapped turns into its boxes. */
function Line({ l, update, open, setOpen, swatch }: { l: SumLine; update: Update; open: boolean; setOpen: (id?: string) => void; swatch?: string }) {
  const close = () => setOpen(undefined);
  return <div data-testid={`rep-sum-${l.id}`} class="sum-line" data-total={l.total || undefined} data-open={open || undefined}>
    <span class="sum-label">{swatch && <span aria-hidden="true" class={`mr-2 inline-block size-2.5 rounded-[2px] align-baseline ring-1 ring-ink/20 ring-inset ${swatch}`} />}{l.label}</span>
    <span class="sr-only">: </span>
    {l.edit && !open && <button type="button" class="sum-value sum-edit" aria-label={`${l.label}: ${l.value}. Change it`} onClick={() => setOpen(l.id)}>{l.value}</button>}
    {(!l.edit || open) && <span class={`sum-value ${l.worked ? 'sum-worked' : ''}`}>{l.value}</span>}
    {open && l.edit && <div class="sum-editor">
      {l.edit.pick && <InPick k={l.edit.pick} update={update} done={(keep) => { if (!keep) close(); }} />}
      {l.edit.boxes && <div class="sum-boxes">{l.edit.boxes.map((b, i) => <InBox key={b.key} b={b} same={l.label} update={update} first={i === 0 && !l.edit?.pick} done={i === (l.edit?.boxes?.length ?? 1) - 1 ? close : () => {}} />)}</div>}
      <button type="button" data-testid="sum-done" class={`mt-2 ${BUTTON}`} onClick={close}>Done</button>
    </div>}
  </div>;
}

/**
 * Who pays for the project (O2c, show-dont-tell): the means of finance as one bar, a part for each source, the engine's
 * amounts as its lengths; each line below carries its part's swatch, so the lines are the key and nothing is said twice.
 * The borrower's own money darkest, the bank's lightest.
 */
const TONES: [RegExp, string][] = [[/^Promoters/, 'bg-ink'], [/own earnings$/, 'bg-ink/75'], [/^(PMEGP|Capital subsidy)/, 'bg-ink/50'],
  [/^Unsecured/, 'bg-ink/35'], [/^Term loan/, 'bg-ink/20'], [/added to the term loan$/, 'bg-ink/10']];
export function payersOf(p: ReportPreview): { label: string; n: number; tone: string }[] {
  const t = p.view?.tables.find((x) => x.id === 'finance');
  if (!t) return [];
  const total = t.rows.findIndex((r) => r.kind === 'total');
  return t.rows.slice(0, total < 0 ? undefined : total).flatMap((r) => {
    const tone = TONES.find(([re]) => re.test(r.label))?.[1], n = r.n?.[0];
    return tone && n !== undefined && n > 0.005 ? [{ label: r.label, n, tone }] : [];
  });
}
function WhoPays({ parts }: { parts: { label: string; n: number; tone: string }[] }) {
  if (parts.length < 2) return null;
  return <div data-testid="rep-who-pays" role="img" aria-label={`Who pays for the project: ${parts.map((x) => x.label.replace(/ \(.*\)$/, '')).join(', ')}, shown as one bar`}
    class="mt-1 mb-2 flex h-4 gap-0.5 overflow-hidden rounded-[3px]">
    {parts.map((x) => <span key={x.label} class={`h-full min-w-1 ring-1 ring-ink/20 ring-inset ${x.tone}`} style={{ flex: `${x.n} 1 0` }} />)}
  </div>;
}

/** The answer in a line, beside what is being changed on a phone (the rest dims while a figure is edited): the verdict first,
 * in the words of the bar and the headline, the loan it carries after it as its detail (UX-32 §4, POL4: the line led with
 * "Can repay … of the … loan" beside a bar that said "4 ratios short", two verdicts in two wordings). */
export const Live = ({ cv, work }: { cv?: CarryView; work?: string }) => <p data-testid="rep-live" aria-hidden="true" class="sum-live">
  {work && <span class={work === 'Works' ? 'text-good' : 'text-bad'}>{work === 'Works' ? '✓ ' : ''}{work}</span>}{cv && <span class="tabular-nums text-ink-muted">{cv.bar}</span>}
</p>;

/** "Check your figures" (Rahul, 15-11-2026): the whole report as one summary that reads as a finished one; touch a figure
 * to change it where it sits, never a trip back. */
export function Summary({ s, p, update, state, open, setOpen, live, scheme, toStep, assumed }: {
  s: ReportState; p: ReportPreview; update: Update; state: 'open' | 'lapsed' | 'done'; assumed: Assumption[];
  open?: string; setOpen: (id?: string) => void; live: preact.ComponentChildren; scheme: preact.ComponentChildren; toStep: (to: string) => (e: Event) => void;
}) {
  const secs = summaryOf(s, p), root = useRef<HTMLDivElement>(null), parts = payersOf(p);
  // A tap outside the line being changed finishes it (its box commits as it loses the focus).
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest?.('[data-open]')) setOpen(undefined); };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [open]);
  const section = (g: SumSection) => {
    const here = g.lines.some((l) => l.id === open);
    return <section key={g.id} data-testid={`rep-confirm-${g.id}`} aria-labelledby={`sum-${g.id}-h`} class="sum-section dim-able" data-here={here || undefined}>
      {here && live}
      <div class="mb-1 flex items-center justify-between gap-2">
        {/* The section's name opens its step (REP1: "All of it" stood beside eight names of nine), said once in the hint. */}
        <h4 id={`sum-${g.id}-h`} class="sum-title"><a href={`#${g.to}`} onClick={toStep(g.to)} class="inline-flex min-h-6 items-center underline decoration-line underline-offset-4 hover:decoration-current">{g.title}<span class="sr-only">, the whole step</span></a></h4>
      </div>
      {g.id === 'finance' && <WhoPays parts={parts} />}
      {g.lines.map((l) => <Line key={l.id} l={l} update={update} open={open === l.id} setOpen={setOpen} swatch={g.id === 'finance' ? parts.find((x) => x.label === l.label)?.tone : undefined} />)}
      {g.id === 'business' && scheme}
    </section>;
  };
  return <section id="check" data-testid="rep-summary" aria-labelledby="check-h" class="mt-8">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3">
      <h3 id="check-h" class="text-sub text-ink">Check your figures</h3>
      {state === 'done' && <p data-testid="rep-confirmed" class={`flex items-center gap-1.5 text-sm font-medium text-ink`}><Tick />Checked</p>}
    </div>
    <p class={`max-w-prose ${HINT}`}>Your report in one page. Tap an underlined figure to change it here, or a section’s name for its whole step.</p>
    <div ref={root} class="paper shadow-paper sum-paper mt-3 rounded-card">
      {secs.map(section)}
      <Assumed rows={assumed} />
    </div>
  </section>;
}

/** One thing the report assumes until changed (D-UX-32): what, its value in a few words, the whole of it, why in one
 * sentence (the data file's `reason`) and why in full. */
export interface Assumption { id: string; what: string; brief?: string; shown: string; reason?: string; why: string; to?: string; go?: (e: Event) => void }

/** What we assumed (Rahul, 15-11-2026: the list under "How this is worked out" opened into "a volcano of text"; 27-11-2026,
 * NEW4: each must read at a glance): the summary's last section, closed to its count. Each a line, its value in a few
 * words, tapped to change it where a box does; the reason in one sentence under it; the whole of it and its source on tap. */
function Assumed({ rows }: { rows: Assumption[] }) {
  if (!rows.length) return null;
  const own = SHARED.ownSet(ASSUMED_SET);
  return <section id="assumed" data-testid="rep-assumed-section" aria-labelledby="assumed-h" class="sum-section dim-able">
    <details data-testid="rep-assumed" class="group">
      <summary class="flex min-h-11 cursor-pointer items-center gap-2 [&::-webkit-details-marker]:hidden">
        <h4 id="assumed-h" class="sum-title">{SHARED.assumed}: {rows.length}</h4>
        <span class="ml-auto text-xs text-link underline underline-offset-4"><span class="group-open:hidden">{SHARED.show}</span><span class="hidden group-open:inline">{SHARED.hide}</span></span>
      </summary>
      <AssumedList rows={rows.map((r) => ({ ...assumedOf({ ...r, brief: r.brief ?? r.shown }), own }))} row="rep-assumed-" tapValue />
    </details>
  </section>;
}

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
export function Ratios({ s, p, update, head, w, emphasis, setEmphasis, collateral }: {
  s: ReportState; p: ReportPreview; update: Update; head: string; w?: WorkView; emphasis: boolean; setEmphasis: (on: boolean) => void; collateral: (c: CheckRow) => preact.ComponentChildren;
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
  const mark = (c: CheckRow) => (c.verdict === 'meets' ? ['', 'Meets', 'text-ink'] : c.verdict === 'misses' ? ['✗', 'Misses', 'text-bad'] : ['–', 'Not read yet', MUTED]);
  return <section id="benchmarks" data-testid="rep-checks" tabIndex={-1} aria-labelledby="benchmarks-h" class="dim-able mt-10" data-emphasis={emphasis || undefined}>
    {/* No "Change the benchmarks" beside the heading (Rahul's review of the check, 16-11-2026, point 2): the line under it
        says to tap one. Fine-tune's link lights the benchmarks up a moment, until one is tapped. */}
    <h3 id="benchmarks-h" class="text-sub text-ink">The benchmark ratios</h3>
    {/* The verdict as it first lands: a moment's glow round it, then still (ANIM1, D-UX-388); the line wraps its words only. */}
    <p class="mt-1"><span data-testid={p.misses ? 'rep-misses' : 'rep-verdict'} data-land class={`inline-block font-medium ${p.misses ? 'text-bad' : 'text-ink'}`}>{head}</span></p>
    <p class={HINT}>Each bank sets its own: tap a benchmark to change it.</p>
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
            <th scope="row" class="text-left font-normal"><span class="block text-ink">{PLAIN[c.id] ?? c.label}</span><span class={`block text-xs ${MUTED}`}>{c.label}</span></th>
            <td class="text-right">
              <button type="button" data-testid={`rep-bm-${c.id}`} aria-expanded={open} aria-label={`${short(c)}: the benchmark for ${c.label} (${c.level}). Change it`}
                class="bm-cell" data-own={c.byDefault !== undefined || undefined} onClick={() => { setAt(open ? undefined : c.id); setEmphasis(false); }}>{short(c)}</button>
              {c.byDefault !== undefined && <span class={`block text-xs ${c.looser ? 'text-warn' : MUTED}`}>yours; {c.byDefault}{c.looser ? ', looser' : ''}</span>}
            </td>
            <td class={`text-right tabular-nums ${ink}`}>{said && <span class="sr-only">{said}: </span>}{figOf(c.worst)[0]}{figOf(c.worst)[1] && <span class={`block text-xs ${MUTED}`}>{keepYears(figOf(c.worst)[1])}</span>}</td>
            <td class={`text-center text-base font-semibold ${ink}`} aria-hidden="true">{sign}</td>
          </tr>,
          open && f && <tr key={`${c.id}-edit`} class="bm-edit"><td colSpan={4}>
            <div class="flex flex-wrap items-end gap-4">
              <div class="lg:hidden pointer-coarse:block"><Wheel id={`rep-wheel-${c.id}`} label={PLAIN[c.id] ?? c.label} values={wheelOf(def, now)} value={now} set={(v) => set(c.id, Math.abs(v - def) < 1e-9 ? '' : v.toFixed(2))} /></div>
              <div class="min-w-40 flex-1"><TextField id={`fld-bm-${c.id}`} label={c.label} hint={f.hint} value={f.value} byDefault={f.byDefault} keepBlank
                onCommit={(t) => set(c.id, t)} inputMode="decimal" said={f.error} invalid={!!f.error} /></div>
              <button type="button" data-testid={`rep-bm-done-${c.id}`} class={BUTTON} onClick={() => setAt(undefined)}>Done</button>
            </div>
          </td></tr>,
          c.id === 'securityCover' && collateral(c) && <tr key="collateral"><td colSpan={4} class="pt-0">{collateral(c)}</td></tr>];
        })}</tbody>
      </table>
    </div>
    {/* A new unit's part first year: said once under the table, never on each row (POL4b, UX-32 §4). */}
    {partNote(checks) && <p data-testid="rep-part-note" class={`mt-2 text-xs ${MUTED}`}>{partNote(checks)}</p>}
    {changed && <button type="button" data-testid="rep-benchmarks-reset" class={`mt-3 ${BUTTON}`} onClick={() => update((t) => ({ ...t, benchmarks: undefined }))}>Reset to defaults</button>}
    {held.map((h) => <div key={h.cause} data-testid={`rep-cause-${h.cause}`} class="mt-4">
      <p class="font-medium text-bad">{h.head}</p>
      <p class="text-sm text-ink">{h.text}</p>
      <ul class="mt-1 space-y-0.5 text-sm">{h.rows.filter((c) => c.short).map((c) => <li key={c.id} data-testid={`rep-short-${c.id}`} class="text-bad">
        <span class="text-ink">{SHORT[c.id] ?? c.label}:</span> {c.short}</li>)}</ul>
      {h.cause === 'earns' && w && w.years.length > 0 && <>
        <p class={`mt-1 text-xs ${MUTED}`}>{W.years} {w.dscrLevel}</p>
        <ul data-testid="rep-work-years" class="flex flex-wrap gap-x-4 gap-y-0.5 text-sm tabular-nums">{w.years.map((y) => <li key={y.fy}>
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

/** A DSCR to two places, or four when two would read as meeting a level it misses (board-model's ratioAt, for the DSCR);
 * a loss with a true minus, as the scenarios print it (O20's walk of 563ea9a). */
const dscr = (x: number | undefined, level: number, misses: boolean) => {
  if (x === undefined) return '—';
  const two = x.toFixed(2);
  return minus(misses && Number(two) >= level ? x.toFixed(4) : two);
};
/** The average DSCR, the figure its verdict is on (with a last part year, D-POL-25, the lower of the two), and the other
 * in words for the line under the case, as the ratio table reads (board-model's rowOf): "without 2032-33; 1.48 with it". */
function averageOf(r: WhatIfRow, level: number, misses: boolean): { text: string; other?: preact.ComponentChildren } {
  const w = r.without;
  if (!w || r.average === undefined) return { text: dscr(r.average, level, misses) };
  const own = (x: number) => dscr(x, level, x < level - 1e-9), lower = w.average < r.average;
  return { text: dscr(lower ? w.average : r.average, level, misses), other: keepYears(lower ? `average without ${w.fy}; ${own(r.average)} with it` : `average ${own(w.average)} without ${w.fy}`) };
}
/** What if (Rahul, 15-11-2026: "Sensitivity Analysis — Sales / Cost / ROI", ROI the rate of interest): the report run
 * again with sales lower, costs higher and the rate higher, each alone and all three at once, against the same benchmarks.
 * Each case keeps what Rahul's second note asked (15-11-2026): the case and what it misses in a line under it, the two
 * DSCRs, ✓ or ✗, nothing wider than a phone; since SUBS4 drawn as the DSCR's "If things go worse" is (worked/Cases.tsx),
 * a bar of the lowest year's DSCR against its benchmark. */
/** "Average DSCR" reads "average DSCR" inside a line; "DSCR in the lowest year" stays. */
const lowerFirst = (x: string) => (/^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
/** How far each can go before a benchmark misses (D-UX-50), in What if (Rahul's review of the check, 16-11-2026, point 3:
 * the room and What if asked the same question twice on one screen): under each case that moves one thing, the engine's
 * break point, and a gauge of how much of that room the case's own test takes. */
const ROOM: Record<string, string> = { sales: 'Holds until sales fall', costs: 'Holds until costs rise', rate: 'Holds until the rate climbs' };
function Room({ l, by }: { l: ViableLine; by?: number }) {
  if (!l.move || l.at === undefined) return <span data-testid={`rep-room-${l.id}`} class={`room ${l.text.includes('cannot') ? 'text-bad' : MUTED}`}>{l.text.includes('cannot') ? 'No room: any change misses a benchmark' : l.text}</span>;
  const share = by === undefined || l.at <= 0 ? undefined : Math.min(1, by / l.at);
  return <span data-testid={`rep-room-${l.id}`} class="room">
    <span class="room-said">{ROOM[l.id]} <b data-testid={`rep-room-move-${l.id}`} class="tabular-nums">{l.move.replace(/^\+/, '')}</b></span>
    {share !== undefined && <span class="room-gauge" aria-hidden="true"><span class="room-fill" data-over={by !== undefined && by > l.at ? '' : undefined} style={{ width: `${share * 100}%` }} /></span>}
  </span>;
}
export function WhatIf({ s, names, room }: { s: ReportState; names: Record<string, string>; room?: ViableView }) {
  const on = JSON.stringify({ ...s, promotersMost: '', plantSales: '', plantCost: '', doc: '', words: '', scenarios: '' });
  const t = useMemo(() => whatIfTable(inputOf(s), levelsOf(s.benchmarks)), [on]);
  if (!t) return null;
  const lv = levelsOf(s.benchmarks), low = levelFor('dscrLowest', 'fresh', lv), avg = levelFor('dscrAverage', 'fresh', lv);
  const lineOf = (id: string) => room?.lines.find((l) => l.id === id && ROOM[id]);
  const spans = room?.lines.filter((l) => ROOM[l.id]).flatMap((l) => l.span ?? []) ?? [], own = benchmarkFields('fresh', s.benchmarks).some((f) => f.value.trim());
  const line = (r: WhatIfRow): CaseLine => {
    // A case the engine cannot work is not worked out, with its reason as the engine gives it: no bar, no figure, no mark,
    // never "Meets every benchmark" (O21's review of 3765fd9: costs 10% higher on materials at 92% of sales put them at
    // 101.2% and read ✓ beside "—"; rule 14).
    if (r.lowest === undefined) return {
      testid: `rep-whatif-${r.id}`, label: r.label, own: r.id === 'typed', short: false, pending: true, n: NaN, text: '',
      said: r.unworked ? `Not worked out: ${r.unworked}` : 'Not worked out', more: lineOf(r.id) && <Room l={lineOf(r.id) as ViableLine} by={r.by} />,
    };
    const bad = r.misses.length > 0 || !!r.cashShort;
    const miss = (id: string) => r.misses.includes(id as RatioId);
    // In a line: one benchmark by name, more by their count; the ratio table above names them.
    const n = r.misses.length, said = bad ? [n === 1 ? `Misses ${lowerFirst(names[r.misses[0]] ?? SHORT[r.misses[0]] ?? r.misses[0])}` : n ? `Misses ${n} benchmarks` : '', r.cashShort ? 'cash runs short' : '']
      .filter(Boolean).join('; ').replace(/^c/, 'C') : '';
    const av = averageOf(r, avg, miss('dscrAverage'));
    // The large figure, its bar and its mark are the lowest year's, against its own line (O20's review of d7c1cd9: "Costs
    // 10% higher — Misses interest cover" drew 1.32, above its 1.25, red with ✕): a case missing only something else keeps
    // them in ink, with the ✕ and the line under its name in the warning colour naming what it misses (O22).
    const lowMisses = miss('dscrLowest');
    return {
      testid: `rep-whatif-${r.id}`, verdict: bad ? 'misses' : 'meets', label: r.label, own: r.id === 'typed', short: lowMisses,
      ...(!bad || lowMisses ? { meets: !bad } : { saidShort: true }),
      n: r.lowest ?? 0, text: dscr(r.lowest, low, lowMisses),
      // A case that holds says nothing under its name (POL4: "Meets every benchmark" on five rows of six); the key under
      // the ladder says once what an unmarked row means, and which average a part year leaves out.
      said,
      // The word once, on your own case at the top (REP1: "average" stood on all six); the key names it too.
      side: <span class={miss('dscrAverage') ? 'text-bad' : ''}>{r.id === 'typed' ? 'average ' : <span class="sr-only">average </span>}{av.text}</span>,
      more: lineOf(r.id) && <Room l={lineOf(r.id) as ViableLine} by={r.by} />,
    };
  };
  return <section id="what-if" data-testid="rep-whatif" aria-labelledby="what-if-h" class="dim-able mt-6">
    <h4 id="what-if-h" class="text-sub text-ink">If things go worse</h4>
    <p class={`max-w-prose ${HINT}`}>{room ? 'Your report with one thing worse, then all three at once; under each, how far it can go before a benchmark misses.' : 'Your report with one thing worse, then all three at once.'}</p>
    <Cases level={low} lines={[t.typed, ...t.rows].map(line)} keyText={`The line: ${low.toFixed(2)} for the lowest year. The large figure is each case's lowest year; its average under it${t.typed.without ? `, the lower of with and without ${t.typed.without.fy}, a part year,` : ''} against ${avg.toFixed(2)}. A case marked ✕ misses a benchmark; the rest meet every one.`} />
    {/* The figures behind it (Rahul's second look, 16-11-2026: three sentences and a paragraph read as a load): one small
        table, each figure now and how far it holds, the same words once in a line under it. */}
    {room && spans.length > 0 && <details data-testid="rep-room-more" class="mt-2">
      <summary class="cursor-pointer py-1 text-sm font-medium text-link underline underline-offset-4">The figures behind it</summary>
      <div class="paper mt-2 overflow-hidden rounded-card">
        <table class="ratio-table span-table w-full border-collapse text-sm">
          <thead><tr><th scope="col" class="text-left"><span class="sr-only">Figure</span></th><th scope="col" class="text-right">Now</th><th scope="col" class="text-right">Holds to</th></tr></thead>
          <tbody>{spans.map((x) => <tr key={x.id} data-testid={`rep-span-${x.id}`}>
            <th scope="row" class="text-left font-normal text-ink">{x.what}</th>
            <td class={`text-right tabular-nums ${MUTED}`}>{x.now}</td>
            <td data-testid={`rep-span-to-${x.id}`} class="text-right tabular-nums font-medium text-ink">{x.to}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p class={`mt-2 max-w-prose ${HINT}`}>Each alone, the rest as you typed, against {own ? 'your benchmarks' : 'the default benchmarks (a fresh loan’s, not yet checked against an RBI publication)'}. Plan only for what the business can really reach: a lender tests sales against the market and the capacity.</p>
    </details>}
  </section>;
}

/** The check page's parts, as links, under the answer in the "Your report" panel on a desktop. */
export function Outline({ items }: { items: { id: string; label: string }[] }) {
  return <nav aria-label="In this report" data-testid="rep-parts" class="check-outline">
    <p class={`text-xs font-semibold tracking-wide uppercase ${MUTED}`}>In this report</p>
    <ol class="mt-1">{items.map((i) => <li key={i.id}><a href={`#${i.id}`} class="check-outline-link">{i.label}</a></li>)}</ol>
  </nav>;
}
