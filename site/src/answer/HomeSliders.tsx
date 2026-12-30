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
import { parseAmount, parseDate, parseSum } from '../../../engine/parse';
import { FOIR_SHOWN } from '../../../engine/answer-sliders';
import { HOME_MAX_YEARS, EXIT_AGE, ageAtEnd, ageOn, bindingWall, downAfterValue, homeSliderAnswer, linkOf, maxYearsFor, moveEffect, startFrom, whyNoLoan, type Base, type Fact, type HomeSliderIn, type Wall } from '../../../engine/home-sliders';
import { still } from '../still';
import { compactRs, lakhCrore, rs } from '../../../engine/util';

type Key = keyof HomeSliderIn;
/** A keyword page's start: its chip's short label and the page's heading, the searcher's own question (none on an answer
 * page, whose own heading stands above). */
export interface Preset { id: string; label: string; heading?: string; start: HomeSliderIn }
/** `short`: the one word under its rail (HLP1); `raw`: the figure as a box holds it while typed; `read`: what was typed;
 * `word` and `tiny`: the slider and its value in the strip over the rails while it moves (HLP2); `sum`: the hint of a row
 * that takes several figures joined by "+". */
interface Def { k: Key; letter: string; name: string; short: string; word: string; list: number[]; say: (v: number) => string; tiny: (v: number) => string; raw: (v: number) => string; read: (s: string) => number | undefined; sum?: string }

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
const merge = (list: number[], extra: number[]) => [...new Set([...list, ...extra])].sort((a, b) => a - b);
const near = (list: number[], v: number) => list.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(list[best] - v) ? i : best), 0);
const yrs = (v: number) => `${v} ${v === 1 ? 'year' : 'years'}`;
const money = (s: string) => parseAmount(s);
const number = (s: string) => { const t = s.replace(/[%,\s]|years?|yrs?/gi, ''); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : undefined; };
const whole = (s: string) => { const n = number(s); return n === undefined ? undefined : Math.round(n); };

function defs(presets: Preset[], maxYears: number, value: number): Def[] {
  const all = (k: Key) => presets.map((p) => p.start[k]);
  const grid = [...steps(0, 1000000, 25000), ...steps(1100000, 10000000, 100000), ...steps(10500000, 50000000, 500000)];
  return [
    { k: 'monthly', letter: 'A', name: 'In-hand salary per month', short: 'Pay', word: 'Pay', tiny: (v) => compactRs(v), list: merge([...steps(10000, 100000, 1000), ...steps(105000, 500000, 5000)], all('monthly')), say: rs, raw: String, read: parseSum, sum: 'Type 130000+75000 to add a co-applicant’s salary' },
    { k: 'years', letter: 'B', name: 'Tenure', short: 'Yrs', word: 'Tenure', tiny: (v) => `${v} yrs`, list: steps(1, maxYears, 1), say: yrs, raw: String, read: whole },
    { k: 'ratePct', letter: 'C', name: 'Rate of interest', short: 'Rate', word: 'Rate', tiny: (v) => `${v.toFixed(2)}%`, list: merge(steps(600, 1400, 5).map((h) => h / 100), all('ratePct')), say: (v) => `${v.toFixed(2)}%`, raw: String, read: number },
    { k: 'foirPct', letter: 'D', name: 'FOIR', short: 'FOIR', word: 'FOIR', tiny: (v) => `${v}%`, list: merge(steps(FOIR_SHOWN.range.min, FOIR_SHOWN.range.max, 1), all('foirPct')), say: (v) => `${v}%`, raw: String, read: whole },
    { k: 'otherEmi', letter: 'E', name: 'Other EMIs per month', short: 'EMIs', word: 'EMIs', tiny: (v) => (v ? compactRs(v) : 'none'), list: steps(0, 100000, 500), say: (v) => (v ? rs(v) : 'None'), raw: String, read: (s) => (/^\s*none\s*$/i.test(s) ? 0 : parseSum(s)), sum: 'Type 12000+8500 to add multiple EMIs' },
    { k: 'value', letter: 'F', name: 'Property value', short: 'Home', word: 'Home', tiny: (v) => compactRs(v), list: merge(grid.filter((v) => v >= 500000), all('value')), say: rs, raw: String, read: money },
    { k: 'down', letter: 'G', name: 'Cash you have', short: 'Cash', word: 'Cash', tiny: (v) => (v ? compactRs(v) : 'none'), list: merge(grid, all('down')).filter((v) => v <= value), say: (v) => (v ? rs(v) : 'None'), raw: String, read: (s) => (/^\s*none\s*$/i.test(s) ? 0 : money(s)) },
  ];
}

/** One vertical slider: a track the finger or mouse drags, and the arrow keys, Page Up and Down, Home and End. A finger
 * takes it only on the rail and its thumb, so the page still scrolls past the deck (HLP1); while it moves, a pill over the
 * thumb says its value (`on`), and its word sits under the rail. */
function Vertical({ d, v, set, n, moved, on, grab, drop, held }: { d: Def; v: number; set: (v: number) => void; n: number; moved: (k: Key) => void; on: boolean; grab: (k: Key) => void; drop: () => void; held: boolean }) {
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
  const end = n === 1 ? ' is-first' : n === 7 ? ' is-last' : '';
  /** In the rail's top part the pill rides under the thumb, so it never covers the strip over the rails (HLP2). */
  const low = f > 0.85;
  return <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${d.letter}, ${d.name} (${d.short})`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={at} aria-valuetext={d.say(v)}
    data-testid={`home-slider-${d.k}`} class={`ans-col${held ? ' is-held' : ''}`} style={{ '--c': `var(--s${n})` }} onKeyDown={key}
    onPointerDown={(e) => { const el = e.currentTarget as HTMLElement; if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.ans-track')) return; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); grab(d.k); fromY(e.clientY); }}
    onPointerMove={(e) => { if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromY(e.clientY); }}
    onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}>
    <span ref={track} class="ans-track" aria-hidden="true">
      <span class="ans-fill" style={{ height: `${f * 100}%` }} />
      <span class="ans-thumb hs-thumb" style={{ bottom: `${f * 100}%` }}>{d.letter}</span>
      {on && <span class={`hs-pill${end}${low ? ' is-low' : ''}`} style={low ? { top: `${(1 - f) * 100}%` } : { bottom: `${f * 100}%` }}>{d.short} · {d.say(v)}</span>}
    </span>
    <span class="hs-cap" aria-hidden="true">{d.short}</span>
  </div>;
}

/** A row's figure, typed exactly (HLP1): the figure as the slider says it until tapped, then the plain number to change;
 * Enter or leaving the box takes it, Escape puts the old one back. A figure past the slider's ends is brought inside them
 * and `slip` says so; one that is not a figure is named with an example. A row with `sum` (A and E) takes figures joined
 * by "+": its line says how, then the total as it is typed; `sums` keeps the parts, so a tap on the total brings them back
 * to change one. Its keypad is the telephone's, the only number pad with a "+" on an iPhone. */
function Typed({ d, v, set, slip, sums }: { d: Def; v: number; set: (v: number) => void; slip: (s: string) => void; sums: Partial<Record<Key, string>> }) {
  const [txt, setTxt] = useState<string | undefined>();
  const undo = useRef(false);
  const kept = sums[d.k], start = kept !== undefined && d.read(kept) === v ? kept : d.raw(v);
  const lo = d.list[0], hi = d.list[d.list.length - 1];
  const take = (t: string | undefined) => {
    setTxt(undefined);
    if (t === undefined || undo.current) { undo.current = false; return; }
    if (t.trim() === start) return;
    const n = d.read(t);
    if (n === undefined || !Number.isFinite(n)) { slip(`${d.letter}, ${d.name}: type a figure, like ${d.raw(d.list[Math.floor(d.list.length / 3)])}.`); return; }
    const to = Math.min(hi, Math.max(lo, n));
    const parts = d.sum ? t.split('+').map((s) => s.trim()).filter(Boolean) : [];
    if (parts.length > 1 && to === n) sums[d.k] = parts.join('+'); else delete sums[d.k];
    set(to);
    if (to !== n) slip(`${d.letter}, ${d.name} runs from ${d.say(lo)} to ${d.say(hi)}, so it is set to ${d.say(to)}.`);
  };
  const open = d.sum && txt !== undefined, adding = open && txt.includes('+'), total = adding ? parseSum(txt) : undefined;
  /** Once a "+" is in, the box reaches left over the row's empty space, on a phone over its label's "per month" too (the
   * total's line says it then), so three EMIs show whole; the table's columns stay put. Measured as the box opens. */
  const widen = (el: HTMLInputElement) => {
    const words = document.createRange(), label = el.labels?.[0];
    if (!label) return;
    words.selectNodeContents(label);
    const unit = label.querySelector('.hs-unit');
    if (unit && matchMedia('(max-width: 639px)').matches) words.setEndBefore(unit);
    const box = el.getBoundingClientRect();
    el.style.setProperty('--reach', `${Math.min(96, Math.max(0, (box.left - words.getBoundingClientRect().right - 6) * (el.offsetWidth / box.width)))}px`);
  };
  return <><input id={`hs-v-${d.k}`} type="text" inputMode={d.k === 'ratePct' ? 'decimal' : d.sum ? 'tel' : 'numeric'} enterKeyHint="done" autoComplete="off"
    data-testid={`home-type-${d.k}`} class={`hs-in${adding ? ' is-sum' : d.sum ? '' : ' is-roomy'}`} value={txt ?? d.say(v)} aria-describedby={open ? `hs-t-${d.k}` : undefined}
    onFocus={(e) => { const el = e.currentTarget as HTMLInputElement; if (d.sum) widen(el); setTxt(start); requestAnimationFrame(() => { if (document.activeElement === el) el.select(); }); }}
    onInput={(e) => setTxt((e.currentTarget as HTMLInputElement).value)}
    onBlur={() => take(txt)}
    onKeyDown={(e) => { if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur(); else if (e.key === 'Escape') { undo.current = true; (e.currentTarget as HTMLInputElement).blur(); } }} />
    {open && <span id={`hs-t-${d.k}`} class="hs-tip" data-testid={`home-tip-${d.k}`}>{total === undefined ? d.sum : `Total ${rs(total)} per month`}</span>}</>;
}

/** The heading a one-fact address gives the sliders: the searcher's own question. */
const headOf = (f: Fact) => ('salary' in f ? `Home loan on a ${rs(f.salary)} salary`
  : 'loan' in f ? `A ${lakhCrore(f.loan)} home loan: the EMI and the salary it needs`
  : `Buying a ${lakhCrore(f.home)} home: the loan, the EMI and the down payment`);
const same = (a: HomeSliderIn, b: HomeSliderIn) => (Object.keys(a) as Key[]).every((k) => a[k] === b[k]);
const toTyped = (iso: string) => iso.split('-').reverse().join('-');

/** The three walls under the loan, as the strip and the moving slider's line name them (HLP2). */
const wallName = (w: Wall, rbiPct: number) => (w === 'salary' ? 'Salary & FOIR' : w === 'down' ? 'Home − cash' : `RBI ${rbiPct}% cap`);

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
  const [slipped, setSlipped] = useState('');
  /** What was typed in a row that adds, by row: "12000+8500" (Typed). */
  const sums = useRef<Partial<Record<Key, string>>>({});
  const rest = useRef<ReturnType<typeof setTimeout>>();
  /** While a rail is held (`grab`) the other six dim; the strip over the rails says what the move did since it began
   * (`say`: the slider and the figures then), and stays 1.5 s after the finger lifts or the last key (HLP2). */
  const [grab, setGrab] = useState<Key | undefined>();
  const [say, setSay] = useState<{ k: Key; from: HomeSliderIn } | undefined>();
  const atRef = useRef<HomeSliderIn>(presets[0].start), sayRef = useRef(say), grabRef = useRef<Key | undefined>(), fade = useRef<ReturnType<typeof setTimeout>>();
  const begin = (k: Key, fresh = false) => {
    clearTimeout(fade.current);
    if (fresh || sayRef.current?.k !== k) { sayRef.current = { k, from: atRef.current }; setSay(sayRef.current); }
  };
  const linger = () => { clearTimeout(fade.current); fade.current = setTimeout(() => { sayRef.current = undefined; setSay(undefined); }, 1500); };
  const grabbed = (k: Key) => { grabRef.current = k; setGrab(k); begin(k, true); };
  const dropped = () => { if (!grabRef.current) return; grabRef.current = undefined; setGrab(undefined); linger(); };
  const moved = (k: Key) => { setActive(k); setLive(true); clearTimeout(rest.current); rest.current = setTimeout(() => setActive(undefined), 1200); begin(k); if (!grabRef.current) linger(); };
  const today = new Date().toISOString().slice(0, 10);
  const iso = parseDate(typed), okDob = iso && iso <= today ? iso : '';
  // The date of birth never caps the tenure (Rahul, 18-12-2026, D-POL-79: banks differ); it gives the age at the last
  // EMI and says when that passes 60, the usual retirement age for a salaried borrower.
  const cap = okDob ? maxYearsFor(okDob, today) : undefined, age = okDob ? ageOn(okDob, today) : undefined, maxYears = HOME_MAX_YEARS;
  const at: HomeSliderIn = { ...x, years: Math.min(x.years, maxYears), down: Math.min(x.down, x.value) };
  const D = defs(presets, maxYears, at.value), a = homeSliderAnswer(at);
  atRef.current = at;
  const end = okDob ? ageAtEnd(okDob, today, at.years) : undefined, past = end !== undefined && (cap === undefined || at.years > cap);
  /** Every change, slid or typed, leaves the example's pill unlit (HLP1) and clears a note on a typed slip. */
  const put = (k: Key) => (v: number) => { setLive(true); setSlipped(''); setX((o) => (o[k] === v ? o : k === 'value' ? { ...o, value: v, down: downAfterValue(o.down, o.value, v) } : { ...o, [k]: v })); };
  const tint = active ? `var(--s${D.findIndex((d) => d.k === active) + 1})` : 'var(--color-focus)';
  /** dd-mm-yyyy as typed: the dashes go in by themselves. */
  const typeDate = (s: string) => { const g = s.replace(/\D/g, '').slice(0, 8); setTyped([g.slice(0, 2), g.slice(2, 4), g.slice(4)].filter(Boolean).join('-')); };
  const choose = (p: Preset) => { setLive(true); setSlipped(''); setPick(p.id); setX(p.start); setFrom({ heading: p.heading, start: p.start }); };
  /** A start from an address: a shared link, or a quick answer's one fact. */
  const open = (got: NonNullable<ReturnType<typeof startFrom>>, tapped = false) => {
    const p = presets.find((q) => same(q.start, got.x));
    setPick(tapped ? '' : p?.id ?? ''); setSlipped(''); setX(got.x); setTyped(got.dob ? toTyped(got.dob) : '');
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
      e.preventDefault(); open(to, true); setLive(true);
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
  const more = a ? a.short : 0;
  /** The gap, and the whole down payment beside it when some cash is already typed (HLP1). */
  const gap = a ? (at.down ? `Pay ${rs(more)} more as down payment (${rs(a.downNeeded)} total)` : `Pay ${rs(a.downNeeded)} as down payment`) : '';
  const dobLine = typed && !okDob && typed.length === 10 ? 'Check the date of birth: type it as dd-mm-yyyy, like 15-06-1985.'
    : age === undefined || end === undefined ? `Add your date of birth to see your age at the last EMI. For salaried borrowers, ${EXIT_AGE} is the usual retirement age.`
    : !past ? `At ${age}, your last EMI falls at ${end}, before ${EXIT_AGE}, the usual retirement age for salaried borrowers.`
    : `At ${age}, your last EMI falls at ${end}, past ${EXIT_AGE}, the usual retirement age for salaried borrowers. Banks differ${cap ? `; a tenure of ${yrs(cap)} ends by ${EXIT_AGE}` : ''}.`;
  /** The result read in two lines: what sets the loan, then what moves it. Engine figures only. */
  /** No loan says why (HLP2, Rahul's video): it read "Lower Cash (G)" with no cash at all when other EMIs took the FOIR. */
  const why = whyNoLoan(at, a);
  const note: string[] = why === 'home' ? ['No property value yet.', 'Raise Home (F) to see the loan.']
    : !a ? ['No figure shown: the two checks of this loan disagree.']
    : why === 'cash' ? ['Your cash covers the property value.', 'Lower Cash (G) to see the loan.']
    : why === 'emis' ? ['Existing EMIs use up your FOIR limit.', 'Lower Other EMIs (E), raise Pay (A), or raise FOIR (D).']
    : a.sets === 'salary' ? [`All your EMIs together may take ${at.foirPct}% of your salary (FOIR).`, more ? `${gap}, or raise salary, tenure or FOIR.` : dobLine]
    : a.sets === 'rbi' ? [`A bank may lend up to ${a.rbiPct}% of this home’s value.`, more ? `${gap}; your salary alone would allow ${rs(a.bySalary)}.` : `So pay at least ${rs(a.downNeeded)} as down payment; your salary alone would allow ${rs(a.bySalary)}.`]
    : a.sets === 'down' ? [`Your salary would allow up to ${rs(a.bySalary)}, RBI’s limit up to ${rs(a.byRbi)}.`, 'Lower Cash (G) to borrow more.']
    : ['No loan to take.', ''];
  /** The three walls, each bar to scale against the tallest; the one holding the loan lit (HLP2). */
  const bind = a ? bindingWall(at, a) : undefined;
  const walls = a ? ([['salary', a.bySalary], ['down', a.byDown], ['rbi', a.byRbi]] as [Wall, number][]) : [];
  const tallest = Math.max(0, ...walls.map(([, v]) => v));
  /** The moving slider's line: what the move did to the loan, the EMI and the interest since it began, or which wall
   * holds the loan; each change the engine's (`moveEffect`). */
  const readout = (() => {
    if (!say) return '';
    const d = D.find((q) => q.k === say.k)!, head = `${d.word} ${d.tiny(at[d.k])}`;
    const m = at[d.k] === say.from[d.k] ? undefined : moveEffect(say.from, at, d.k);
    if (!m) return head;
    const parts = m.loan ? [`${compactRs(m.loan, true)} loan`, m.interest ? `${compactRs(m.interest, true)} interest` : '']
      : [m.emi ? `${compactRs(m.emi, true)} EMI` : '', m.interest ? `${compactRs(m.interest, true)} interest` : ''];
    const said = parts.filter(Boolean);
    if (said.length) return `${head} · ${said.join(', ')}`;
    if (m.held) return `${d.word} won’t ${m.own > 0 ? 'raise' : m.own < 0 ? 'lower' : 'move'} loan · ${wallName(m.held, m.rbiPct)} limits it`;
    return head;
  })();
  const lastSay = useRef('');
  if (readout) lastSay.current = readout;
  const lines = (slipped ? [slipped] : note).filter(Boolean);

  const fig = (label: string, value: string, cls = '', aside = '') => <div class={cls}>
    <span class="block text-[0.8125rem] leading-tight text-ink-muted">{label}{aside && <span class="sr-only">{aside}</span>}</span>
    <b key={value} class="hs-flash block font-semibold text-ink num leading-tight">{value}</b>
  </div>;
  const cur = presets.find((p) => p.id === pick) ?? presets[0];
  /** The example's pill is lit only while the figures are still its own. */
  const lit = (p: Preset) => pick === p.id && same(x, p.start);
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
    {address ? <h2 id="hs-h" class="sr-only" data-testid="home-sliders-heading">{heading}</h2>
      : cur.heading ? <h1 id="hs-h" class="font-heading text-[1.375rem] leading-tight font-semibold text-ink text-balance sm:text-[2.25rem]">{cur.heading}</h1>
      : <h2 id="hs-h" class="text-title font-semibold text-ink">Try your own figures</h2>}
    {presets.length > 1 && <fieldset class={`${address ? '' : 'mt-2 '}min-w-0`}>
      <legend class="sr-only">Start from an example</legend>
      <div class="hs-chips">
        {presets.map((p) => <label key={p.id} class={`hs-chip${lit(p) ? ' is-on' : ''}`}>
          <input type="radio" name="hs-preset" class="sr-only" checked={lit(p)} onChange={() => choose(p)} />{p.label}
        </label>)}
      </div>
    </fieldset>}

    <div class="hs-panel mt-2 sm:mt-3">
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
          <div class="hs-walls num" data-testid="home-walls">
            {walls.map(([w, v]) => <div key={w} class={`hs-wall${bind === w ? ' is-bind' : ''}`} data-wall={w}>
              <span class="hs-wl">{wallName(w, a!.rbiPct)}{bind === w && <span class="sr-only">, sets the loan</span>}</span>
              <span class="hs-bar" aria-hidden="true"><i style={{ width: `${tallest ? (v / tallest) * 100 : 0}%` }} /></span>
              <b>{compactRs(v)}</b>
            </div>)}
          </div>
          <div class="hs-three">
            {fig('Property value', rs(at.value))}
            {fig('Down payment needed', a ? rs(a.downNeeded) : '—', more ? 'hs-warn' : '', more ? `, ${rs(more)} more than the cash you have (G)` : '')}
            {fig('Total interest', a && a.loan ? rs(a.interest) : '—')}
          </div>
        </div>

        <table class="hs-table num">
          <caption class="sr-only">Your figures</caption>
          <tbody>
            <tr>
              <th scope="row"><label for="hs-dob" class="hs-dobl"><span>Date of birth</span><small data-testid="home-dob-hint">for exit age</small></label></th>
              <td><input id="hs-dob" type="text" inputMode="numeric" autoComplete="bday" placeholder="dd-mm-yyyy" maxLength={10} value={typed} onInput={(e) => typeDate((e.currentTarget as HTMLInputElement).value)} class="hs-date" /></td>
            </tr>
            {end !== undefined && <tr data-testid="home-sliders-end">
              <th scope="row">Age at last EMI</th>
              <td class={`font-semibold num${past ? ' text-warn' : ' text-ink'}`}><span key={end} class="hs-flash">{past ? `${end}, past ${EXIT_AGE}` : end}</span></td>
            </tr>}
            {D.map((d, i) => <tr key={d.k} class={active === d.k ? 'is-on' : ''} style={{ '--c': `var(--s${i + 1})` }}>
              <th scope="row"><label for={`hs-v-${d.k}`}><span class="hs-dot" aria-hidden="true">{d.letter}</span>{d.name.replace(/ per month$/, '')}{d.name.endsWith(' per month') && <span class="hs-unit"> per month</span>}</label></th>
              <td class="font-semibold text-ink"><span key={at[d.k]} class="hs-flash"><Typed d={d} v={at[d.k]} set={put(d.k)} slip={setSlipped} sums={sums.current} /></span></td>
            </tr>)}
          </tbody>
        </table>
      </div>

      <div class="hs-right">
        <div class={`hs-heads${say ? ' is-say' : ''}`} aria-hidden="true" data-testid="home-heads">
          <span class="hs-hd" data-testid="home-head-bank">A–E · Bank limit</span>
          <span class="hs-hd" data-testid="home-head-deal">F–G · Deal</span>
          <span class="hs-say" data-testid="home-say">{lastSay.current}</span>
        </div>
        <div class={`hs-sliders${grab ? ' is-grab' : ''}`}>{D.map((d, i) => <Vertical key={d.k} d={d} v={at[d.k]} set={put(d.k)} n={i + 1} moved={moved} on={active === d.k} grab={grabbed} drop={dropped} held={grab === d.k} />)}</div>
        <p class="hs-note mt-4 text-[0.8125rem] leading-snug text-ink-muted text-pretty num" data-testid="home-sliders-note">{lines.map((l) => <span key={l} role={slipped ? 'status' : undefined} class={`block${slipped ? ' text-ink' : ''}`}>{l}</span>)}</p>
      </div>
    </div>

    <div class="hs-next mt-6" data-testid="home-sliders-next">
      <p class="text-ink text-pretty">Answer a few questions to get a home loan eligibility report you can take to the bank.</p>
      <div class="flex flex-wrap items-center gap-2">
        <a href={href} onClick={toWalk} data-testid="home-sliders-go" class="inline-flex min-h-11 flex-none items-center rounded-full bg-ink px-5 text-sm font-medium text-canvas">Prepare my report</a>
        {address && <button type="button" onClick={copy} data-testid="home-sliders-copy" class="inline-flex min-h-11 flex-none items-center rounded-full border border-line px-5 text-sm font-medium text-ink hover:border-ink">{copied ? 'Link copied' : 'Copy link to these figures'}</button>}
      </div>
      {address && <span class="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>}
      {address && <p class="hs-more text-sm text-ink-muted text-pretty">Adding a co-applicant, annual bonus, or expected rental income? <a href={href} data-testid="home-sliders-full" class="text-link underline underline-offset-4">Open the full Eligibility workbench <span aria-hidden="true">→</span></a></p>}
    </div>

    {how && <div class="mt-10 max-w-[40rem]">
      <h2 class="font-semibold text-ink">Using the sliders</h2>
      <ul class="mt-3 space-y-2 text-ink text-pretty hs-how">
        <li><b>Drag a slider, or tap a figure in the table</b> to type the exact figure. To add several EMIs or salaries, type them with a plus sign between, as in 12000+8500. On a keyboard, press Tab to reach a slider, then move it with the arrow keys or the Page Up, Page Down, Home or End keys.</li>
        <li><b>Pay (A), Yrs (B), Rate (C) and FOIR (D)</b> set what your salary can borrow. A longer tenure lowers the EMI and raises the loan; the total interest rises with it. <b>EMIs (E)</b> you already pay come out of the FOIR’s share first.</li>
        <li><b>Home (F) and Cash (G)</b> are the property’s value and the cash you have for it. The line under the loan says which limit sets it, and the down payment needed turns red when your cash falls short.</li>
      </ul>
    </div>}
  </section>;
}
