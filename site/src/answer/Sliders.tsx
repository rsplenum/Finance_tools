/**
 * The answer pages' sliders (SEO16, Rahul 18-12-2026, review point 6): six lettered, colour-coded vertical sliders (in-hand
 * salary, retirement age, tenure, rate of interest, FOIR, other EMIs); above them on the left each one's name and figure
 * under the same letter and colour, on the right the loan and its EMI, a little larger, moving as the sliders move. The
 * sliders start from the facts the page's address gives (point 5) and the stated assumptions. Every figure is
 * `sliderAnswer`'s (engine/answer-sliders.ts, worked two ways there); this only formats it (CLAUDE.md 12).
 */
import './sliders.css';
import { useRef, useState } from 'preact/hooks';
import { FOIR_SHOWN, sliderAnswer, type SliderIn } from '../../../engine/answer-sliders';
import { rs } from '../../../engine/util';

type Key = keyof SliderIn;
interface Def { k: Key; letter: string; name: string; list: number[]; say: (v: number) => string }

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
/** The values a slider stops at, with the page's own starting figure among them. */
const withStart = (list: number[], v: number) => [...new Set([...list, v])].sort((a, b) => a - b);

function defs(s: SliderIn, maxYears: number): Def[] {
  return [
    { k: 'monthly', letter: 'A', name: 'In-hand salary a month', list: withStart([...steps(10000, 100000, 1000), ...steps(105000, 500000, 5000)], s.monthly), say: (v) => rs(v) },
    { k: 'retireAge', letter: 'B', name: 'Retirement age', list: withStart(steps(45, 70, 1), s.retireAge), say: (v) => `${v}` },
    { k: 'years', letter: 'C', name: 'Tenure', list: withStart(steps(1, maxYears, 1), s.years), say: (v) => `${v} ${v === 1 ? 'year' : 'years'}` },
    { k: 'ratePct', letter: 'D', name: 'Rate of interest', list: withStart(steps(600, 1400, 5).map((h) => h / 100), s.ratePct), say: (v) => `${v.toFixed(2)}%` },
    { k: 'foirPct', letter: 'E', name: 'FOIR', list: withStart(steps(FOIR_SHOWN.range.min, FOIR_SHOWN.range.max, 1), s.foirPct), say: (v) => `${v}%` },
    { k: 'otherEmi', letter: 'F', name: 'Other EMIs a month', list: withStart(steps(0, 100000, 500), s.otherEmi), say: (v) => (v ? rs(v) : 'none') },
  ];
}

/** One vertical slider: a track the finger or mouse drags, and the arrow keys, Page Up and Down, Home and End. */
function Vertical({ d, at, set, n }: { d: Def; at: number; set: (i: number) => void; n: number }) {
  const track = useRef<HTMLSpanElement>(null), max = d.list.length - 1, f = max ? at / max : 0;
  const fromY = (y: number) => { const r = track.current?.getBoundingClientRect(); if (r) set(Math.round(Math.min(1, Math.max(0, (r.bottom - y) / r.height)) * max)); };
  const key = (e: KeyboardEvent) => {
    const big = Math.max(1, Math.round(max / 10));
    const to = ({ ArrowUp: at + 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowLeft: at - 1, PageUp: at + big, PageDown: at - big, Home: 0, End: max } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault(); set(Math.min(max, Math.max(0, to)));
  };
  return <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${d.letter}, ${d.name}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={at} aria-valuetext={d.say(d.list[at])}
    data-testid={`answer-slider-${d.k}`} class="ans-col" style={{ '--c': `var(--s${n})` }} onKeyDown={key}
    onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); fromY(e.clientY); }}
    onPointerMove={(e) => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromY(e.clientY); }}>
    <span ref={track} class="ans-track" aria-hidden="true">
      <span class="ans-fill" style={{ height: `${f * 100}%` }} />
      <span class="ans-thumb" style={{ bottom: `${f * 100}%` }} />
    </span>
    <span class="ans-badge" aria-hidden="true">{d.letter}</span>
  </div>;
}

export function Sliders({ start, maxYears }: { start: SliderIn; maxYears: number }) {
  const D = defs(start, maxYears);
  const [at, setAt] = useState<number[]>(() => D.map((d) => d.list.indexOf(start[d.k])));
  const x = Object.fromEntries(D.map((d, i) => [d.k, d.list[at[i]]])) as unknown as SliderIn;
  const a = sliderAnswer(x);
  const put = (i: number) => (v: number) => setAt((o) => (o[i] === v ? o : o.map((z, j) => (j === i ? v : z))));
  return <section aria-labelledby="ans-sl-h" data-testid="answer-sliders" class="ans-sl rounded-panel border border-line bg-field p-5 sm:p-8">
    <h2 id="ans-sl-h" class="sr-only">Try your own figures</h2>
    <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 gap-y-6 sm:gap-x-10">
      <dl class="flex flex-col gap-3">
        {D.map((d, i) => <div key={d.k} class="relative min-w-0 pl-8">
          <dt class="text-sm leading-tight text-ink-muted"><span class="ans-badge absolute top-0.5 left-0" style={{ '--c': `var(--s${i + 1})` }} aria-hidden="true">{d.letter}</span>{d.name}</dt>
          <dd class="font-semibold leading-snug text-ink num">{d.say(d.list[at[i]])}</dd>
        </div>)}
      </dl>
      <div class="flex flex-col gap-5 text-right" aria-live="polite" aria-atomic="true" data-testid="answer-sliders-result">
        <p><span class="block text-sm text-ink-muted">Loan amount</span>
          <b class="block font-heading text-[1.625rem] leading-tight font-semibold text-ink num sm:text-[2.25rem]">{!a ? '—' : a.loan > 0 ? rs(a.loan) : 'No loan'}</b></p>
        <p><span class="block text-sm text-ink-muted">EMI</span>
          <b class="block text-xl leading-tight font-semibold text-ink num sm:text-2xl">{a && a.loan > 0 ? rs(a.emi) : '—'}</b>
          {a && a.loan > 0 && <span class="block text-sm text-ink-muted">a month</span>}</p>
      </div>
    </div>
    <p class="mt-5 text-sm text-ink-muted text-pretty num" data-testid="answer-sliders-note">{!a ? 'The two calculations of this loan differ, so no figure is shown.'
      : a.loan === 0 ? `Other EMIs take all ${x.foirPct}% of the salary the bank allows, so nothing is left for a new EMI.`
      : a.startBy < 18 ? `A ${x.years}-year loan cannot finish by ${x.retireAge}: shorten the tenure.`
      : `To finish by ${x.retireAge}, start the ${x.years} years by age ${a.startBy}.`}</p>
    <div class="mt-6 grid grid-cols-6 border-t border-line pt-6">{D.map((d, i) => <Vertical key={d.k} d={d} at={at[i]} set={put(i)} n={i + 1} />)}</div>
  </section>;
}
