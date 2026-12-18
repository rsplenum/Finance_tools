/**
 * The home loan sliders, demo for Rahul (SLIDE1, 18-12-2026): seven lettered vertical sliders (salary, tenure, rate,
 * FOIR, other EMIs, property value, down payment) and the date of birth typed, which caps the tenure at age 75. The
 * parameters and their values sit in two columns, as in a spreadsheet; the loan, EMI, property value, down payment and
 * total interest sit to the right, or above in two columns on a phone. Presets show one set of sliders serving each
 * keyword page. Every figure is `homeSliderAnswer`'s (engine/home-sliders.ts, worked two ways there); this formats it.
 */
import './sliders.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { FOIR_SHOWN } from '../../../engine/answer-sliders';
import { HOME_MAX_YEARS, EXIT_AGE, ageOn, homeSliderAnswer, maxYearsFor, type HomeSliderIn } from '../../../engine/home-sliders';
import { rs } from '../../../engine/util';

type Key = keyof HomeSliderIn;
export interface Preset { id: string; label: string; start: HomeSliderIn }
interface Def { k: Key; letter: string; name: string; list: number[]; say: (v: number) => string }

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
const merge = (list: number[], extra: number[]) => [...new Set([...list, ...extra])].sort((a, b) => a - b);
const near = (list: number[], v: number) => list.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(list[best] - v) ? i : best), 0);
const yrs = (v: number) => `${v} ${v === 1 ? 'year' : 'years'}`;

function defs(presets: Preset[], maxYears: number, value: number): Def[] {
  const all = (k: Key) => presets.map((p) => p.start[k]);
  const money = [...steps(0, 1000000, 25000), ...steps(1100000, 10000000, 100000), ...steps(10500000, 50000000, 500000)];
  return [
    { k: 'monthly', letter: 'A', name: 'In-hand salary a month', list: merge([...steps(10000, 100000, 1000), ...steps(105000, 500000, 5000)], all('monthly')), say: rs },
    { k: 'years', letter: 'B', name: 'Tenure', list: steps(1, maxYears, 1), say: yrs },
    { k: 'ratePct', letter: 'C', name: 'Rate of interest', list: merge(steps(600, 1400, 5).map((h) => h / 100), all('ratePct')), say: (v) => `${v.toFixed(2)}%` },
    { k: 'foirPct', letter: 'D', name: 'FOIR', list: merge(steps(FOIR_SHOWN.range.min, FOIR_SHOWN.range.max, 1), all('foirPct')), say: (v) => `${v}%` },
    { k: 'otherEmi', letter: 'E', name: 'Other EMIs a month', list: steps(0, 100000, 500), say: (v) => (v ? rs(v) : 'None') },
    { k: 'value', letter: 'F', name: 'Property value', list: merge(money.filter((v) => v >= 500000), all('value')), say: rs },
    { k: 'down', letter: 'G', name: 'Down payment', list: merge(money, all('down')).filter((v) => v <= value), say: (v) => (v ? rs(v) : 'None') },
  ];
}

/** One vertical slider: a track the finger or mouse drags, and the arrow keys, Page Up and Down, Home and End. */
function Vertical({ d, v, set, n }: { d: Def; v: number; set: (v: number) => void; n: number }) {
  const track = useRef<HTMLSpanElement>(null), max = d.list.length - 1, at = near(d.list, v), f = max ? at / max : 0;
  const go = (i: number) => set(d.list[Math.min(max, Math.max(0, i))]);
  const fromY = (y: number) => { const r = track.current?.getBoundingClientRect(); if (r) go(Math.round(Math.min(1, Math.max(0, (r.bottom - y) / r.height)) * max)); };
  const key = (e: KeyboardEvent) => {
    const big = Math.max(1, Math.round(max / 10));
    const to = ({ ArrowUp: at + 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowLeft: at - 1, PageUp: at + big, PageDown: at - big, Home: 0, End: max } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault(); go(to);
  };
  return <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${d.letter}, ${d.name}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={at} aria-valuetext={d.say(d.list[at])}
    data-testid={`home-slider-${d.k}`} class="ans-col" style={{ '--c': `var(--s${n})` }} onKeyDown={key}
    onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); fromY(e.clientY); }}
    onPointerMove={(e) => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromY(e.clientY); }}>
    <span ref={track} class="ans-track" aria-hidden="true">
      <span class="ans-fill" style={{ height: `${f * 100}%` }} />
      <span class="ans-thumb" style={{ bottom: `${f * 100}%` }} />
    </span>
    <span class="ans-badge" aria-hidden="true">{d.letter}</span>
  </div>;
}

const LIMIT: Record<string, string> = { salary: 'Your salary’s limit', rbi: 'RBI’s limit on this home', down: 'Property value less down payment', none: 'Down payment covers the property value' };

export function HomeSliders({ presets }: { presets: Preset[] }) {
  const [pick, setPick] = useState(presets[0].id);
  const [x, setX] = useState<HomeSliderIn>(presets[0].start);
  const [dob, setDob] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const cap = dob ? maxYearsFor(dob, today) : undefined, age = dob ? ageOn(dob, today) : undefined, maxYears = cap ?? HOME_MAX_YEARS;
  const at: HomeSliderIn = { ...x, years: Math.min(x.years, maxYears), down: Math.min(x.down, x.value) };
  const D = defs(presets, maxYears, at.value), a = homeSliderAnswer(at);
  const put = (k: Key) => (v: number) => setX((o) => (o[k] === v ? o : { ...o, [k]: v }));
  const choose = (p: Preset) => { setPick(p.id); setX(p.start); };
  const more = a && a.downNeeded > at.down ? a.downNeeded - at.down : 0;
  // On a phone the results sit above the table, far from the sliders: a bar pinned to the screen's foot carries the loan
  // and EMI while the results are out of view.
  const out = useRef<HTMLDivElement>(null), [away, setAway] = useState(false);
  useEffect(() => {
    if (!out.current || typeof IntersectionObserver === 'undefined') return;
    const o = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0));
    o.observe(out.current); return () => o.disconnect();
  }, []);

  const fig = (label: string, value: string, sub?: string, big = false, wide = false) => <div class={`hs-fig${wide ? ' hs-wide' : ''}`}>
    <span class="block text-sm text-ink-muted">{label}</span>
    <b class={`block font-semibold text-ink num leading-tight ${big ? 'font-heading text-[1.5rem] sm:text-[2rem]' : 'text-lg sm:text-xl'}`}>{value}</b>
    {sub && <span class="block text-sm text-ink-muted text-pretty">{sub}</span>}
  </div>;

  return <section aria-labelledby="hs-h" data-testid="home-sliders" class="ans-sl hs rounded-panel border border-line bg-field p-4 sm:p-8">
    <h2 id="hs-h" class="text-title font-semibold text-ink">Try your own figures</h2>

    <fieldset class="mt-4">
      <legend class="text-sm text-ink-muted">Start from an example</legend>
      <div class="mt-2 flex flex-wrap gap-2">
        {presets.map((p) => <label key={p.id} class={`hs-chip${pick === p.id ? ' is-on' : ''}`}>
          <input type="radio" name="hs-preset" class="sr-only" checked={pick === p.id} onChange={() => choose(p)} />{p.label}
        </label>)}
      </div>
    </fieldset>

    <div class="hs-grid mt-6">
      <table class="hs-table num">
        <caption class="sr-only">Your figures</caption>
        <thead><tr><th scope="col" class="hs-l"><span class="sr-only">Slider</span></th><th scope="col">Parameter</th><th scope="col" class="hs-v">Value</th></tr></thead>
        <tbody>
          <tr>
            <td class="hs-l" />
            <th scope="row"><label for="hs-dob">Date of birth</label></th>
            <td class="hs-v"><input id="hs-dob" type="date" max={today} value={dob} onInput={(e) => setDob((e.currentTarget as HTMLInputElement).value)} class="hs-date" /></td>
          </tr>
          {D.map((d, i) => <tr key={d.k}>
            <td class="hs-l"><span class="ans-badge" style={{ '--c': `var(--s${i + 1})` }} aria-hidden="true">{d.letter}</span></td>
            <th scope="row">{d.name}</th>
            <td class="hs-v font-semibold text-ink">{d.say(at[d.k])}</td>
          </tr>)}
        </tbody>
      </table>

      <div ref={out} class="hs-out" aria-live="polite" aria-atomic="true" data-testid="home-sliders-result">
        {fig('Loan amount', !a ? '—' : a.loan ? rs(a.loan) : 'No loan', a ? LIMIT[a.sets] : undefined, true, true)}
        {fig('EMI', a && a.loan ? rs(a.emi) : '—', a && a.loan ? `a month for ${yrs(a.months / 12)}` : undefined)}
        {fig('Total interest', a && a.loan ? rs(a.interest) : '—', a && a.loan ? `over ${a.months} EMIs` : undefined)}
        {fig('Property value', rs(at.value))}
        {fig('Down payment', a ? rs(a.downNeeded) : '—', more ? `${rs(more)} more than your down payment` : undefined)}
      </div>
    </div>

    <p class="mt-5 text-sm text-ink text-pretty num" data-testid="home-sliders-note">{!a ? 'No figure shown: the two checks of this loan disagree.'
      : a.sets === 'salary' && more ? `Your salary allows ${rs(a.bySalary)}. To buy this home, put down ${rs(a.downNeeded)}, or raise salary, tenure or FOIR.`
      : a.sets === 'rbi' ? `RBI lets a bank lend ${a.rbiPct}% of this home's value, so put down at least ${rs(a.downNeeded)}.`
      : a.sets === 'none' ? 'Lower the down payment to see a loan.'
      : a.sets === 'down' ? `Your salary allows up to ${rs(a.bySalary)}; with this down payment you borrow ${rs(a.loan)}.`
      : `Your salary sets the loan at ${rs(a.loan)}.`}</p>
    <p class="mt-1 text-sm text-ink-muted text-pretty" data-testid="home-sliders-age">{age !== undefined && cap !== undefined
      ? `At ${age}, the loan must end by ${EXIT_AGE}: tenure up to ${yrs(cap)}.`
      : dob ? `The loan must end by ${EXIT_AGE}: check the date of birth.`
      : `Add your date of birth: the loan must end by ${EXIT_AGE}, which may shorten the tenure.`}</p>

    <div class="mt-6 grid grid-cols-7 border-t border-line pt-6">{D.map((d, i) => <Vertical key={d.k} d={d} v={at[d.k]} set={put(d.k)} n={i + 1} />)}</div>
    <div class={`hs-pin num${away ? ' is-on' : ''}`} aria-hidden="true" data-testid="home-sliders-pin">
      <span><span class="text-ink-muted">Loan</span> <b>{a && a.loan ? rs(a.loan) : '—'}</b></span>
      <span><span class="text-ink-muted">EMI</span> <b>{a && a.loan ? rs(a.emi) : '—'}</b></span>
    </div>

    <div class="mt-8 border-t border-line pt-6">
      <h3 class="font-semibold text-ink">Using the sliders</h3>
      <ul class="mt-3 space-y-2 text-ink text-pretty hs-how">
        <li><b>Salary (A) and tenure (B)</b> set what the bank lends on your salary. A longer tenure lowers the EMI and lifts the loan, but watch the total interest grow.</li>
        <li><b>Property value (F) and down payment (G)</b> are the home and the cash you put in. The loan is the smallest of three: what your salary allows, what RBI lets a bank lend on the home (90%, 80% or 75% of its value, by the loan's size), and the value less your down payment. The line under the loan says which one sets it.</li>
        <li><b>FOIR (D)</b> is the share of your in-hand salary a bank lets all EMIs take. Banks differ, often 50 to 70%, and allow more on a higher salary. <b>Other EMIs (E)</b> come out of that share first.</li>
        <li>RBI counts the home's value without stamp duty and registration: keep cash for those too.</li>
      </ul>
    </div>
  </section>;
}
