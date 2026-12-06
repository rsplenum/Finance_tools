/**
 * The income streams card (ELIG10, UX-20.16 to 18, Rahul 06-12-2026): every stream the applicant has, picked from chips in
 * groups; each picked stream with the age it lasts to and two ticks, verifiable and continuous. Only a stream ticked both
 * counts, and the card says so on its row as the ticks change. A salary, its variable pay and bonus last to the retirement
 * age, asked once beside them. Nothing here works out a figure (rule 12): it writes what was picked into the engine's input.
 */
import { useState } from 'preact/hooks';
import { EXIT, STREAMS, incomeRule, type Applicant, type IncomeKind, type IncomeLine } from '../../../engine/eligibility';
import { MAIN, QUIET } from '../worked/parts';
import { keypad } from '../fields';

/** The engine's own lines, never picked here: interest added back, future rent and a lease's rent. */
const OWN: IncomeKind[] = ['addback', 'future', 'lease'];
export const picked = (l: IncomeLine) => !OWN.includes(l.kind);
const retires = (k: IncomeKind) => incomeRule(k).exit === 'retire' || k === 'oldPension';
const tickless = (k: IncomeKind) => STREAMS.tickless.includes(k);

export interface StreamsValue { incomes: IncomeLine[]; retireAge?: number }

/** The streams said back in a few words: each stream's name, and how many are not counted. */
export function streamsWords(v: StreamsValue): string {
  const lines = v.incomes.filter(picked);
  const out = lines.filter((l) => !tickless(l.kind) && !(l.verifiable && l.continuous)).length;
  const names = lines.map((l) => incomeRule(l.kind).label);
  return `${names.join(', ')}${out ? ` · ${out} not counted` : ''}`;
}

const whole = (t: string) => { const v = Number(t.trim()); return t.trim() && Number.isInteger(v) && v > 0 && v < 120 ? v : undefined; };

export function Streams(p: { id: string; value: StreamsValue; label: string; onDone: (v: StreamsValue) => void; back?: { label: string; go: () => void }; extra?: preact.ComponentChildren }) {
  const [rows, setRows] = useState<IncomeLine[]>(() => structuredClone(p.value.incomes));
  const [retire, setRetire] = useState(p.value.retireAge !== undefined ? String(p.value.retireAge) : '');
  const [ages, setAges] = useState<Record<number, string>>(() => Object.fromEntries(p.value.incomes.map((l, k) => [k, l.exitAge !== undefined ? String(l.exitAge) : ''])));
  const [said, setSaid] = useState<string>();
  const has = (k: IncomeKind) => rows.some((l) => l.kind === k);
  const toggle = (k: IncomeKind) => {
    setSaid(undefined);
    if (has(k)) {
      const keep = rows.map((l, i) => [l, i] as const).filter(([l]) => l.kind !== k);
      setRows(keep.map(([l]) => l));
      setAges(Object.fromEntries(keep.map(([, i], j) => [j, ages[i] ?? ''])));
      return;
    }
    // A salary picked here: its variable pay and bonus are streams of their own, never asked again under it.
    setRows([...rows, k === 'salary' ? { kind: k, hasVariable: false, hasBonus: false } : { kind: k }]);
  };
  const tick = (i: number, f: 'verifiable' | 'continuous', v: boolean) => { setSaid(undefined); setRows(rows.map((l, j) => (j === i ? { ...l, [f]: v } : l))); };
  const shown = rows.map((l, i) => [l, i] as const).filter(([l]) => picked(l));
  const needsRetire = shown.some(([l]) => retires(l.kind));
  const done = () => {
    if (!shown.length) return setSaid('Pick at least one income');
    const r = whole(retire);
    if (needsRetire && r === undefined) return setSaid('Give the retirement age');
    for (const [, i] of shown) { const t = ages[i] ?? ''; if (t.trim() && whole(t) === undefined) return setSaid('Type the age as a whole number, such as 65'); }
    // A tick left off is a No: the user saw both and ticked what holds.
    const incomes = rows.map((l, i) => {
      if (!picked(l)) return l;
      const x: IncomeLine = { ...l };
      if (!tickless(l.kind)) { x.verifiable = l.verifiable ?? false; x.continuous = l.continuous ?? false; }
      const age = whole(ages[i] ?? '');
      if (!retires(l.kind) && age !== undefined) x.exitAge = age; else delete x.exitAge;
      return x;
    });
    p.onDone({ incomes, retireAge: needsRetire ? r : p.value.retireAge });
  };
  const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-base ${on ? 'border-ink bg-ink font-semibold text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;
  const box = 'min-h-11 w-20 rounded-control border border-edge bg-field px-3 text-right text-lg font-semibold text-ink tabular-nums outline-none focus:border-focus focus:ring-2 focus:ring-focus';

  return <div data-testid="streams">
    <div class="grid gap-4">
      {STREAMS.groups.map((g) => <fieldset key={g.id}>
        <legend class="text-sm font-medium text-ink-muted">{g.label}</legend>
        <div class="mt-1.5 flex flex-wrap gap-2">
          {g.kinds.map((k) => <button key={k} type="button" data-testid={`stream-${k}`} aria-pressed={has(k)} class={chip(has(k))} onClick={() => toggle(k)}>{incomeRule(k).label}</button>)}
        </div>
      </fieldset>)}
    </div>

    {shown.length > 0 && <div class="mt-6">
      <p class="text-sm text-ink-muted"><b class="font-semibold text-ink">Verifiable</b>: a document proves it. <b class="font-semibold text-ink">Continuous</b>: it came in each of the last three years and goes on. Only a stream ticked both counts.</p>
      <ul class="mt-3 grid gap-2">
        {shown.map(([l, i]) => {
          const counts = tickless(l.kind) ? l.kind !== 'cash' : Boolean(l.verifiable && l.continuous);
          const n = `${p.id}-${i}`;
          return <li key={n} data-testid="stream-row" data-kind={l.kind} class="rounded-control border border-edge bg-field px-4 py-3">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <p class="text-base font-semibold text-ink">{incomeRule(l.kind).label}</p>
              <p data-testid="stream-counts" class={`text-sm font-medium ${counts ? 'text-good' : 'text-ink-muted'}`}>{l.kind === 'cash' ? 'Never counts' : counts ? 'Counts' : 'Not counted'}</p>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
              {!tickless(l.kind) && (['verifiable', 'continuous'] as const).map((f) => <label key={f} class="inline-flex min-h-11 items-center gap-2 text-base text-ink">
                <input type="checkbox" data-testid={`stream-${f}`} class="size-5 accent-ink" checked={Boolean(l[f])} onChange={(ev) => tick(i, f, (ev.target as HTMLInputElement).checked)} />
                {f === 'verifiable' ? 'Verifiable' : 'Continuous'}</label>)}
              {!retires(l.kind) && l.kind !== 'cash' && <label class="ml-auto inline-flex min-h-11 items-center gap-2 text-base text-ink">Lasts to age
                <input type="text" inputMode={keypad(undefined, 'numeric')} autoComplete="off" data-testid="stream-age" class={box} placeholder={String(EXIT.self.age)} value={ages[i] ?? ''}
                  onInput={(ev) => { setSaid(undefined); setAges({ ...ages, [i]: (ev.target as HTMLInputElement).value }); }} /></label>}
              {retires(l.kind) && l.kind !== 'oldPension' && <p class="ml-auto text-sm text-ink-muted">To the retirement age</p>}
            </div>
          </li>;
        })}
      </ul>
      {needsRetire && <label class="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-control border border-edge bg-field px-4 py-2 text-base font-semibold text-ink">Retirement age at work
        <input type="text" inputMode={keypad(undefined, 'numeric')} autoComplete="off" data-testid="stream-retire" class={box} value={retire} onInput={(ev) => { setSaid(undefined); setRetire((ev.target as HTMLInputElement).value); }} /></label>}
      <p class="mt-2 text-sm text-ink-muted">Left blank, a stream lasts to {EXIT.self.age}, the age the loan must end by.</p>
    </div>}

    <p data-testid="ask-said" aria-live="polite" class={`mt-1.5 min-h-6 text-base ${said ? 'font-medium text-bad' : 'text-ink-muted'}`}>{said ?? ''}</p>
    <div class="mt-2 flex flex-wrap items-center gap-3">
      <button type="button" data-testid="ask-next" class={MAIN} onClick={done}>{p.label}</button>
      {p.back && <button type="button" data-testid="ask-back" class={QUIET} onClick={p.back.go}>{p.back.label}</button>}
      {p.extra}
    </div>
  </div>;
}
