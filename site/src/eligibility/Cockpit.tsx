/**
 * The eligibility's cockpit (DESK-ELIG): the shared one (`../desk/Cockpit.tsx`) fed from the eligibility's own engine. The
 * three arrangements and the sliders stand on one seat (`seat.ts`), so a tap anywhere shows in both, and nothing reaches the
 * answers until it is used. Every figure is the engine's; the page works out none.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { eligDiagnosisOf, eligFragilityOf, eligRoomTones, eligWorks, runEligSeat, type EligFragility, type EligRead, type EligRoom, type EligRun } from '../../../engine/elig-officer';
import { eligStep, openLoans, type EligSeat, type EligSeatId } from '../../../engine/elig-seat';
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import DATA from '../../../engine/data/elig-officer.json';
import { CockpitDesk, type CockpitAdapter, type CushionCell, type DeskLever, type Moved } from '../desk/Cockpit';
import { brief } from '../desk/inputs';
import { rs } from '../../../engine/util';
import { STANCES } from '../desk/stances';
import { lakhFig, type CheckRow } from '../board-model';
import { verdictWords } from '../verdict';
import { rupees } from '../money';
import { ratioName, share } from './glance';
import { PLANNED, SEAT_WORDS, applyEligSeat, closing, effectsOf, full, headOf, movesOf, said, sameSeat, trim, type EligMoved } from './seat';
import { WORDS, useStances, type StanceFor, type StanceSeat } from './stances';

/** What may be kept as entered: each holds its own slider. */
const KEEPS: { id: EligSeatId; name: string }[] = [{ id: 'loan', name: 'Loan amount' }, { id: 'price', name: 'Price' }, { id: 'months', name: 'Tenure' }, { id: 'close', name: 'Existing loans' }, { id: 'partner', name: 'Co-applicant' }, { id: 'own', name: 'Own money' }];
const without = (a: EligMoved, k: EligSeatId): EligMoved => { const { [k]: _, ...rest } = a; return rest; };

/** The loan against each limit a lender sets on it, and the purchase against the money for it. */
export function checksOf(i: EligInput, r: EligRead | undefined, e: Eligibility): CheckRow[] {
  if (!r) return [];
  const row = (id: string, label: string, value: string, level: string, meets: boolean, by: number, what: string): CheckRow =>
    ({ id, label, value, level, worst: value, verdict: meets ? 'meets' : 'misses', bar: 0, at: 'most', ...(meets ? {} : { short: `The loan is ${rupees(Math.round(by))} more than ${what}.` }) });
  const most = r.property !== undefined && e.cap ? (r.property / e.cap.cost) * 100 : undefined, f = r.funding;
  return [
    row('foir', ratioName(i), share(r.foir), share(r.norm), r.loan <= r.aged, r.loan - r.aged, 'the income carries'),
    ...(most !== undefined && r.ltv !== undefined ? [row('ltv', 'LTV', share(r.ltv), share(most), r.loan <= r.property!, r.loan - r.property!, 'the property allows')] : []),
    ...(f ? [{ ...row('gap', 'Funding gap', brief(Math.round(f.gap)), '₹0', f.gap <= 0, f.gap, ''), ...(f.gap > 0 ? { short: `${rupees(Math.round(f.gap))} of the price and charges is not yet funded.` } : {}) }] : []),
  ];
}

/** Every slider the case has, where it stands and how far it goes: the tenure never past the age, the loan never past the price. */
/** An income a month under a lakh reads in thousands: "₹0.6 lakh" would hide the thousands the slider moves by. */
const monthFig = (n: number) => (n < 1e5 ? { n: `₹${n / 1000}`, unit: 'thousand' } : lakhFig(n));
function leversOf(i: EligInput, e: Eligibility, r: EligRead, a: EligMoved, held: Set<string>, put: (k: EligMoved) => void): DeskLever[] {
  const at = full(i, e, PLANNED), now = full(i, e, a), up = (n: number, by: number) => Math.ceil(n / by) * by;
  const lever = (id: EligSeatId, step: number, min: number, max: number, fig: DeskLever['m']['fig']): DeskLever => { const value = now[id] ?? 0; return {
    id, head: headOf(id, i), short: SEAT_WORDS[id].short, value, set: (n) => put({ [id]: n }), step, held: held.has(id),
    m: { move: a[id] === undefined ? 'As entered' : said(id, a[id]), to: said(id, now[id]), min: Math.min(min, value), max: Math.max(max, value), fig } }; };
  const cash = (id: EligSeatId, step: number, min: number, max: number) => lever(id, step, min, max, lakhFig(now[id]));
  const step = eligStep(at.loan), open = openLoans(e).length, income = e.counted ?? 0, earns = i.loan !== 'lrd' && i.loan !== 'pension';
  const top = at.price ?? 2 * Math.max(at.loan, r.eligible);
  return [
    cash('loan', step, up(at.loan * 0.25, step), up(Math.max(top, at.loan), step)),
    ...(at.price !== undefined ? [cash('price', eligStep(at.price), up(at.price / 2, eligStep(at.price)), up(at.price * 1.25, eligStep(at.price)))] : []),
    lever('months', 1, Math.min(12, at.months), e.longest ?? at.months, { n: String(now.months), unit: 'months' }),
    ...(open ? [lever('close', 1, 0, open, { n: String(now.close), unit: `of ${open}` })] : []),
    ...(earns && i.applicants.length < DATA.caps.partnerMost ? [lever('partner', DATA.caps.partnerStep, 0, up(Math.max(income, 1e5), 1e4), monthFig(now.partner))] : []),
    ...(at.own !== undefined && at.price !== undefined ? [cash('own', eligStep(Math.max(at.own, at.price)), 0, up(at.price + (i.charges ?? 0), eligStep(at.price)))] : []),
  ];
}

/** The cushion's cells, each the engine's room: "over" where nothing failed in the range tried. */
export function cushionCells(f: EligFragility | undefined, secured: boolean): CushionCell[] {
  const tone = f ? eligRoomTones(f) : {}, two = (n: number) => String(+n.toFixed(2)), over = (r: EligRoom) => (r.beyond ? 'over ' : '');
  const cell = (id: keyof EligFragility, name: string, say: (n: number) => string): CushionCell => { const v = f?.[id];
    return { id, name, ...(v ? { text: over(v) + say(v.room), nil: !v.room, ...(tone[id] ? { tone: tone[id] } : {}) } : {}) }; };
  return [cell('rate', 'Interest rate rise', (n) => `+${n ? two(n) : '0.0'}%`), ...(f && !f.income ? [] : [cell('income', 'Income drop', (n) => (n ? `−${two(n)}%` : '0%'))]),
    ...(secured ? [cell('value', 'Valuation cut', (n) => (n ? `−${two(n)}%` : '0%'))] : [])];
}

/** An arrangement on its card: the loan and its EMI first, then what it takes. */
function factsOf(i: EligInput, e: Eligibility, f: StanceSeat): { facts: string[]; key: string } {
  const n = trim(i, e, f.seat), s = f.seat;
  return { key: JSON.stringify(Object.entries(n).sort()), facts: [
    `Loan ${brief(s.loan)}`, ...(f.emi === undefined ? [] : [`${f.stepped ? 'First EMI' : 'EMI'} ${rs(Math.round(f.emi))}`]), ...(n.months === undefined ? [] : [`${s.months}m tenure`]),
    ...(n.price === undefined ? [] : [`${SEAT_WORDS.price.short} ${brief(n.price)}`]),
    ...(f.clears ? [`Closes ${f.clears} loan${f.clears === 1 ? '' : 's'}: ${f.clear === undefined ? 'balance not given' : brief(f.clear)}`] : []),
    ...(n.partner ? [`Co-applicant ${brief(n.partner)}/mo`] : []), ...(n.own === undefined ? [] : [`Own money ${brief(n.own)}`]),
    ...(f.ownNeeded ? [`Needs ${brief(Math.round(f.ownNeeded))} own money`] : [])] };
}

/** An arrangement being tried: the case it would leave, and whether it stands. */
export interface EligTrial { i: EligInput; e: Eligibility; ok: boolean }
export interface CockpitProps {
  /** The answers as typed, and the case as the engine reads it. */
  own: EligInput; i: EligInput; e: Eligibility; r: EligRead;
  /** Written into the answers; `used`, what was. */
  put: (own: EligInput, changes: Moved[]) => void; used: Moved[];
  asks?: CockpitAdapter['asks'];
  /** The case as the sliders would leave it while they hold changes, for the notepad; nothing once they do not. */
  onTrial?: (t: EligTrial | undefined) => void;
}

export function Cockpit({ own, i, e, r, put, used, asks, onTrial }: CockpitProps) {
  const key = useMemo(() => JSON.stringify(i), [i]);
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the case.
  const [arr, setArr] = useState<{ on: string; a: EligMoved }>({ on: '', a: PLANNED }), [locks, setLocks] = useState<EligSeatId[]>([]), [picked, setPicked] = useState<string>();
  const a = arr.on === key ? arr.a : PLANNED, set = (n: EligMoved) => setArr({ on: key, a: trim(i, e, n) });
  const moved = Object.keys(a).length > 0, run = useMemo<EligRun>(() => runEligSeat(i, e, full(i, e, a)), [key, a]);
  const checks = useMemo(() => checksOf(run.input, run.read, run.e), [run]), before = useMemo(() => checksOf(i, r, e), [key]);
  const ok = eligWorks(run), stands = r.loan <= r.eligible && (r.funding?.gap ?? 0) <= 0;
  const [rested, setRested] = useState<{ on: EligRun; room: EligFragility }>();
  useEffect(() => { const t = setTimeout(() => run.read && setRested({ on: run, room: eligWorks(run) ? eligFragilityOf(run.input, run.read.loan) : {} }), 180); return () => clearTimeout(t); }, [run]);

  const lockedAt = locks.join();
  const ask = useMemo<StanceFor>(() => ({ i, ask: { locked: locks } }), [key, lockedAt]), st = useStances(ask);
  const moves = useMemo(() => movesOf(i, e, a), [key, a]), effects = useMemo(() => (moved ? effectsOf(i, e, a, run) : []), [run]);
  // The notepad follows a slider a beat behind it, and lets go at once.
  useEffect(() => { if (!moved) { onTrial?.(undefined); return; } const t = setTimeout(() => onTrial?.({ i: run.input, e: run.e, ok }), 90); return () => clearTimeout(t); }, [run]);
  useEffect(() => () => onTrial?.(undefined), []);
  // What was used keeps what it moved beside it, as it read on the sliders.
  const [kept, setKept] = useState<{ of: Moved[]; effects: Moved[] }>();
  const cards = useMemo(() => Object.fromEntries(Object.entries(st.seats).map(([k, f]) => [k, { works: f.works, meets: f.meets, asIs: f.asIs, ...factsOf(i, e, f) }])), [key, st.seats]);
  const diagnosis = useMemo(() => (moved ? undefined : eligDiagnosisOf(i, e)?.says), [key, moved]);

  const held = new Set<string>(locks), levers = leversOf(i, e, r, a, held, (k) => set({ ...a, ...k }));
  const on = (f?: StanceSeat) => !!f && !f.asIs && moved && sameSeat(trim(i, e, f.seat), a), both = STANCES.filter((d) => on(st.seats[d.id])), stance = both.find((d) => d.id === picked) ?? both[0];
  const missing = checks.filter((k) => k.verdict === 'misses').length, room = rested?.on === run ? rested : undefined;
  const floor = run.read ? (run.read.binds === 'property' ? `${share((run.read.property! / run.e.cap!.cost) * 100)} LTV ceiling` : run.read.binds === 'age' ? 'tenure the age allows' : `${share(run.read.norm)} ${ratioName(run.input)} ceiling`) : undefined;
  const clear = a.close ? closing(i, e, a.close) : undefined;

  const officer: CockpitAdapter = {
    pre: 'elig', id: stands ? 'fine-tune' : 'make-it-work', title: stands ? 'Fine-tune' : 'Make it work', paper: 'eligibility statement', mend: !stands, gated: !stands, ok,
    count: verdictWords('benchmark', checks.length, missing, 0),
    diagnosis,
    stances: { words: WORDS, found: cards, done: st.done, now: stance?.id, moved,
      onPick: (id) => { const f = st.seats[id]; setPicked(id); if (f) set(f.asIs ? PLANNED : f.seat as Partial<EligSeat>); },
      // Only what this case has: no loan to close, no price asked, and there is no lever to keep.
      keeps: KEEPS.filter((k) => levers.some((l) => l.id === k.id)).map((k) => ({ id: k.id, name: k.name, levers: [k.id], on: locks.includes(k.id),
        toggle: () => { if (!locks.includes(k.id)) set(without(a, k.id)); setLocks(locks.includes(k.id) ? locks.filter((l) => l !== k.id) : [...locks, k.id]); } })) },
    asks,
    levers: [{ id: 'borrower', name: 'Yours to change', levers }],
    moved, onBack: () => set(PLANNED), onUse: () => { const n = applyEligSeat(own, i, e, a); set(PLANNED); setKept({ of: moves, effects }); put(n, moves); },
    ...(moved ? { changes: moves, effects } : { changes: used, effects: kept?.of === used ? kept.effects : undefined }),
    after: a.close ? <p class="cock-quiet" data-testid="elig-clear">{clear === undefined ? 'The balance on these loans is not given: enter it to see the money needed to close them.' : `Closing them takes ${rupees(clear)} before the application.`}</p> : undefined,
    checks, before, benchmarks: { fields: [], onSet: () => {} },
    cushion: { waiting: !room, cells: cushionCells(room?.room, !!run.e.cap), floor },
  };
  return <CockpitDesk {...officer} />;
}
