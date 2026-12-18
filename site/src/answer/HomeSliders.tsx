/**
 * The home loan sliders (SLIDE1, 18-12-2026; on the answer pages SLIDE2): seven lettered vertical sliders (salary, tenure,
 * rate, FOIR, other EMIs, property value, down payment) and the date of birth typed, which gives the age at the last EMI
 * and says when it passes 60, the usual retirement age for a salaried borrower; it never caps the tenure, as banks differ
 * (D-POL-79). On an answer page they start from the page's one fact, with no examples to pick and no heading of their
 * own, and their button hands every figure to the eligibility walk below as it scrolls there (`walk`); elsewhere it is a
 * link to the eligibility check carrying the same figures. The
 * parameters and their values sit in two columns, as in a spreadsheet; the loan, EMI, property value, down payment and
 * total interest sit to the right, or above in two columns on a phone. Presets show one set of sliders serving each
 * keyword page. Every figure is `homeSliderAnswer`'s (engine/home-sliders.ts, worked two ways there); this formats it.
 */
import './sliders.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { parseDate } from '../../../engine/parse';
import { FOIR_SHOWN } from '../../../engine/answer-sliders';
import { HOME_MAX_YEARS, EXIT_AGE, ageAtEnd, ageOn, downAfterValue, homeSliderAnswer, linkOf, maxYearsFor, startFrom, type Base, type Fact, type HomeSliderIn } from '../../../engine/home-sliders';
import { still } from '../still';
import { lakhCrore, rs } from '../../../engine/util';

type Key = keyof HomeSliderIn;
/** A keyword page's start: its chip's short label and the page's heading, the searcher's own question (none on an answer
 * page, whose own heading stands above). */
export interface Preset { id: string; label: string; heading?: string; start: HomeSliderIn }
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
function Vertical({ d, v, set, n, moved }: { d: Def; v: number; set: (v: number) => void; n: number; moved: (k: Key) => void }) {
  const track = useRef<HTMLSpanElement>(null), max = d.list.length - 1, at = near(d.list, v), f = max ? at / max : 0;
  const go = (i: number, buzz = false) => {
    const to = Math.min(max, Math.max(0, i));
    moved(d.k);
    if (to === at) return;
    if (buzz && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(4);
    set(d.list[to]);
  };
  const fromY = (y: number) => { const r = track.current?.getBoundingClientRect(); if (r) go(Math.round(Math.min(1, Math.max(0, (r.bottom - y) / r.height)) * max), true); };
  const key = (e: KeyboardEvent) => {
    const big = Math.max(1, Math.round(max / 10));
    const to = ({ ArrowUp: at + 1, ArrowRight: at + 1, ArrowDown: at - 1, ArrowLeft: at - 1, PageUp: at + big, PageDown: at - big, Home: 0, End: max } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault(); go(to);
  };
  return <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${d.letter}, ${d.name}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={at} aria-valuetext={d.say(d.list[at])}
    data-testid={`home-slider-${d.k}`} class="ans-col" style={{ '--c': `var(--s${n})` }} onKeyDown={key}
    onPointerDown={(e) => { const el = e.currentTarget as HTMLElement; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); fromY(e.clientY); }}
    onPointerMove={(e) => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromY(e.clientY); }}>
    <span ref={track} class="ans-track" aria-hidden="true">
      <span class="ans-fill" style={{ height: `${f * 100}%` }} />
      <span class="ans-thumb hs-thumb" style={{ bottom: `${f * 100}%` }}>{d.letter}</span>
    </span>
  </div>;
}

/** The heading a one-fact address gives the sliders: the searcher's own question. */
const headOf = (f: Fact) => ('salary' in f ? `Home loan on a ${rs(f.salary)} salary`
  : 'loan' in f ? `A ${lakhCrore(f.loan)} home loan: the EMI and the salary it needs`
  : `Buying a ${lakhCrore(f.home)} home: the loan, the EMI and the down payment`);
const same = (a: HomeSliderIn, b: HomeSliderIn) => (Object.keys(a) as Key[]).every((k) => a[k] === b[k]);
const toTyped = (iso: string) => iso.split('-').reverse().join('-');

const LIMIT: Record<string, string> = { salary: 'Your salary’s limit', rbi: 'RBI’s limit on this home', down: 'Property value less down payment', none: 'Down payment covers the property value' };

/** `walk`: the id of the eligibility walk on the same page, which the button fills and scrolls to. `id`: the section's,
 * for the walk's way back. `how`: the "Using the sliders" notes, left out where the page gives the rules itself.
 * `address`: the calculator's own page (Rahul, 18-12-2026, the PDF's method): the sliders open at the address's case
 * (`startFrom`, on this base), write every move back into it, offer it as a link to copy, and take a quick answer's row
 * (`a[data-hs-fact]`) as a start; the heading is then a second level under the page's own. */
export function HomeSliders({ presets, walk, id, how = true, address }: { presets: Preset[]; walk?: string; id?: string; how?: boolean; address?: Base }) {
  const [pick, setPick] = useState(presets[0].id);
  const [x, setX] = useState<HomeSliderIn>(presets[0].start);
  const [from, setFrom] = useState<{ heading?: string; start: HomeSliderIn }>({ heading: presets[0].heading, start: presets[0].start });
  const [copied, setCopied] = useState(false);
  const self = useRef<HTMLElement>(null);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState<Key | undefined>();
  const [live, setLive] = useState(false);
  const rest = useRef<ReturnType<typeof setTimeout>>();
  const moved = (k: Key) => { setActive(k); setLive(true); clearTimeout(rest.current); rest.current = setTimeout(() => setActive(undefined), 1200); };
  const today = new Date().toISOString().slice(0, 10);
  const iso = parseDate(typed), okDob = iso && iso <= today ? iso : '';
  // The date of birth never caps the tenure (Rahul, 18-12-2026, D-POL-79: banks differ); it gives the age at the last
  // EMI and says when that passes 60, the usual retirement age for a salaried borrower.
  const cap = okDob ? maxYearsFor(okDob, today) : undefined, age = okDob ? ageOn(okDob, today) : undefined, maxYears = HOME_MAX_YEARS;
  const at: HomeSliderIn = { ...x, years: Math.min(x.years, maxYears), down: Math.min(x.down, x.value) };
  const D = defs(presets, maxYears, at.value), a = homeSliderAnswer(at);
  const end = okDob ? ageAtEnd(okDob, today, at.years) : undefined, past = end !== undefined && (cap === undefined || at.years > cap);
  const put = (k: Key) => (v: number) => setX((o) => (o[k] === v ? o : k === 'value' ? { ...o, value: v, down: downAfterValue(o.down, o.value, v) } : { ...o, [k]: v }));
  const tint = active ? `var(--s${D.findIndex((d) => d.k === active) + 1})` : 'var(--color-focus)';
  /** dd-mm-yyyy as typed: the dashes go in by themselves. */
  const typeDate = (s: string) => { const g = s.replace(/\D/g, '').slice(0, 8); setTyped([g.slice(0, 2), g.slice(2, 4), g.slice(4)].filter(Boolean).join('-')); };
  const choose = (p: Preset) => { setLive(true); setPick(p.id); setX(p.start); setFrom({ heading: p.heading, start: p.start }); };
  /** A start from an address: a shared link, or a quick answer's one fact. */
  const open = (got: NonNullable<ReturnType<typeof startFrom>>) => {
    const p = presets.find((q) => same(q.start, got.x));
    setPick(p?.id ?? ''); setX(got.x); setTyped(got.dob ? toTyped(got.dob) : '');
    setFrom({ heading: p?.heading ?? (got.fact ? headOf(got.fact) : undefined), start: got.x });
  };
  useEffect(() => {
    if (!address) return;
    const got = startFrom(location.search, address);
    if (got) open(got);
    const row = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('a[data-hs-fact]') as HTMLAnchorElement | null;
      if (!el || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = startFrom(new URL(el.href).search, address);
      if (!to) return;
      e.preventDefault(); open(to); setLive(true);
      self.current?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
      self.current?.focus({ preventScroll: true });
    };
    document.addEventListener('click', row);
    return () => document.removeEventListener('click', row);
  }, []);
  const query = linkOf(at, okDob || undefined);
  useEffect(() => { if (address && live) history.replaceState(history.state, '', `${location.pathname}?${query}${location.hash}`); }, [query, live]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?${query}`); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* no clipboard: the address bar holds the same link */ }
  };
  const more = a && a.downNeeded > at.down ? a.downNeeded - at.down : 0;
  const dobLine = typed && !okDob && typed.length === 10 ? 'Check the date of birth: type it as dd-mm-yyyy, like 15-06-1985.'
    : age === undefined || end === undefined ? `Add your date of birth to see your age at the last EMI. For salaried borrowers, ${EXIT_AGE} is the usual retirement age.`
    : !past ? `At ${age}, your last EMI falls at ${end}, before ${EXIT_AGE}, the usual retirement age for salaried borrowers.`
    : `At ${age}, your last EMI falls at ${end}, past ${EXIT_AGE}, the usual retirement age for salaried borrowers. Banks differ${cap ? `; a tenure of ${yrs(cap)} ends by ${EXIT_AGE}` : ''}.`;
  /** The result read in two lines: what sets the loan, then what moves it. Engine figures only. */
  const note: string[] = !a ? ['No figure shown: the two checks of this loan disagree.']
    : a.sets === 'salary' && !a.loan ? [`No loan: other EMIs (E) already take the ${at.foirPct}% FOIR limit (D).`, 'Lower them, or raise salary (A) or FOIR (D).']
    : a.sets === 'salary' ? [`All your EMIs together may take ${at.foirPct}% of your salary (FOIR).`, more ? `To buy this home, put down ${rs(a.downNeeded)}, or raise salary, tenure or FOIR.` : dobLine]
    : a.sets === 'rbi' ? [`A bank may lend up to ${a.rbiPct}% of this home’s value.`, `So put down at least ${rs(a.downNeeded)}; your salary alone would allow ${rs(a.bySalary)}.`]
    : a.sets === 'down' ? [`Your salary would allow up to ${rs(a.bySalary)}, RBI’s limit up to ${rs(a.byRbi)}.`, 'Lower the down payment (G) to borrow more.']
    : ['No loan to take.', 'Lower the down payment (G) to see the loan.'];

  const fig = (label: string, value: string, cls = '', aside = '') => <div class={cls}>
    <span class="block text-[0.8125rem] leading-tight text-ink-muted">{label}{aside && <span class="sr-only">{aside}</span>}</span>
    <b key={value} class="hs-flash block font-semibold text-ink num leading-tight">{value}</b>
  </div>;
  const cur = presets.find((p) => p.id === pick) ?? presets[0];
  const heading = address ? (same(x, from.start) && from.heading ? from.heading : 'Your home loan') : cur.heading;
  const href = `/eligibility/?${linkOf(at, okDob || undefined)}`;
  /** On an answer page: down to the walk below (it slides in as it comes into view), then every figure into it, so the
   * reader lands on its title, the line that says so and the way back, and sees the figures arrive. */
  const toWalk = (e: MouseEvent) => {
    const el = walk ? document.getElementById(walk) : null;
    if (!el || !a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const detail = { x: at, dob: okDob || undefined };
    let done = false;
    const fill = () => { if (done) return; done = true; removeEventListener('scrollend', fill); window.dispatchEvent(new CustomEvent('elig-fill', { detail })); };
    if (still()) { el.scrollIntoView({ block: 'start' }); fill(); return; }
    addEventListener('scrollend', fill);
    setTimeout(fill, 800);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return <section ref={self} id={id} tabIndex={id ? -1 : undefined} aria-labelledby="hs-h" data-testid="home-sliders" class={`ans-sl hs scroll-mt-4 outline-none${live ? ' is-live' : ''}`} style={{ '--hl': tint }}>
    {address ? <h2 id="hs-h" class="font-heading text-[1.25rem] leading-tight font-semibold text-ink text-balance sm:text-[1.75rem]" data-testid="home-sliders-heading">{heading}</h2>
      : cur.heading ? <h1 id="hs-h" class="font-heading text-[1.375rem] leading-tight font-semibold text-ink text-balance sm:text-[2.25rem]">{cur.heading}</h1>
      : <h2 id="hs-h" class="text-title font-semibold text-ink">Try your own figures</h2>}
    {presets.length > 1 && <fieldset class="mt-2 min-w-0">
      <legend class="sr-only">Start from an example</legend>
      <div class="hs-chips">
        {presets.map((p) => <label key={p.id} class={`hs-chip${pick === p.id ? ' is-on' : ''}`}>
          <input type="radio" name="hs-preset" class="sr-only" checked={pick === p.id} onChange={() => choose(p)} />{p.label}
        </label>)}
      </div>
    </fieldset>}

    <div class="hs-panel mt-3">
      <div class="hs-left">
        <div class="hs-out" aria-live="polite" aria-atomic="true" data-testid="home-sliders-result">
          <div class="hs-top">
            <div>
              <span class="block text-[0.8125rem] leading-tight text-ink-muted">Loan amount</span>
              <b key={a?.loan} class="hs-flash block font-heading text-[1.75rem] leading-none font-semibold text-ink num sm:text-[2.5rem]">{!a ? '—' : a.loan ? rs(a.loan) : 'No loan'}</b>
            </div>
            <div class="text-right">
              <span class="block text-[0.8125rem] leading-tight text-ink-muted">Monthly EMI</span>
              <b key={a?.emi} class="hs-flash block text-[1.25rem] leading-none font-semibold text-ink num sm:text-[1.75rem]">{a && a.loan ? rs(a.emi) : '—'}</b>
            </div>
          </div>
          <p class="hs-limit mt-1 text-[0.8125rem] text-ink-muted">{a ? LIMIT[a.sets] : ''}</p>
          <div class="hs-three">
            {fig('Property value', rs(at.value))}
            {fig('Down payment', a ? rs(a.downNeeded) : '—', more ? 'hs-warn' : '', more ? `, ${rs(more)} more than your down payment (G)` : '')}
            {fig('Total interest', a && a.loan ? rs(a.interest) : '—')}
          </div>
        </div>

        <table class="hs-table num">
          <caption class="sr-only">Your figures</caption>
          <tbody>
            <tr>
              <th scope="row"><label for="hs-dob">Date of birth</label></th>
              <td><input id="hs-dob" type="text" inputMode="numeric" autoComplete="bday" placeholder="dd-mm-yyyy" maxLength={10} value={typed} onInput={(e) => typeDate((e.currentTarget as HTMLInputElement).value)} class="hs-date" /></td>
            </tr>
            {end !== undefined && <tr data-testid="home-sliders-end">
              <th scope="row">Age at last EMI</th>
              <td class={`font-semibold num${past ? ' text-warn' : ' text-ink'}`}><span key={end} class="hs-flash">{past ? `${end}, past ${EXIT_AGE}` : end}</span></td>
            </tr>}
            {D.map((d, i) => <tr key={d.k} class={active === d.k ? 'is-on' : ''} style={{ '--c': `var(--s${i + 1})` }}>
              <th scope="row"><span class="hs-dot" aria-hidden="true">{d.letter}</span>{d.name}</th>
              <td class="font-semibold text-ink"><span key={at[d.k]} class="hs-flash">{d.say(at[d.k])}</span></td>
            </tr>)}
          </tbody>
        </table>
      </div>

      <div class="hs-right">
        <div class="hs-sliders">{D.map((d, i) => <Vertical key={d.k} d={d} v={at[d.k]} set={put(d.k)} n={i + 1} moved={moved} />)}</div>
        <p class="hs-note mt-3 text-[0.8125rem] leading-snug text-ink-muted text-pretty num" data-testid="home-sliders-note">{note.map((l) => <span key={l} class="block">{l}</span>)}</p>
      </div>
    </div>

    <div class="hs-next mt-6" data-testid="home-sliders-next">
      <p class="text-ink text-pretty">Just answer a few questions and we will prepare a home loan eligibility report that you can take to the bank.</p>
      <div class="flex flex-wrap items-center gap-2">
        <a href={href} onClick={toWalk} data-testid="home-sliders-go" class="inline-flex min-h-11 flex-none items-center rounded-full bg-ink px-5 text-sm font-medium text-canvas">Prepare my report</a>
        {address && <button type="button" onClick={copy} data-testid="home-sliders-copy" class="inline-flex min-h-11 flex-none items-center rounded-full border border-line px-5 text-sm font-medium text-ink hover:border-ink">{copied ? 'Link copied' : 'Copy link to these figures'}</button>}
      </div>
      {address && <span class="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>}
    </div>

    {how && <div class="mt-10 max-w-[40rem]">
      <h2 class="font-semibold text-ink">Using the sliders</h2>
      <ul class="mt-3 space-y-2 text-ink text-pretty hs-how">
        <li><b>Salary (A) and tenure (B)</b> set what the bank lends on your salary. A longer tenure lowers the EMI and raises the loan amount, and the total interest rises. For salaried borrowers, {EXIT_AGE} is the usual retirement age; banks differ.</li>
        <li><b>Property value (F) and down payment (G)</b> are the home and the cash you put in. The loan is the smallest of three: what your salary allows, what RBI lets a bank lend on the home (90%, 80% or 75% of its value, by the loan's size), and the value less your down payment. The line under the loan says which one sets it.</li>
        <li><b>FOIR (D)</b> is the share of your in-hand salary a bank lets all EMIs take. Banks differ, often 50 to 70%, and allow more on a higher salary. <b>Other EMIs (E)</b> come out of that share first.</li>
        <li>RBI counts the home's value without stamp duty and registration: keep cash for those too.</li>
      </ul>
    </div>}
  </section>;
}
