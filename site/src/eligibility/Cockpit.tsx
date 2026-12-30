/**
 * The eligibility's cockpit (DESK-ELIG): the shared one (`../desk/Cockpit.tsx`) fed from the eligibility's own engine. The
 * postures, the rails and the running loans ticked stand on one seat (`seat.ts`), drawn by `Deck.tsx`: a tap anywhere shows in all, and nothing reaches the
 * answers until it is used. Every figure is the engine's; the page works out none.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { bridgesOf, closureRows, eligBest, eligDiagnosisOf, eligFragilityOf, eligRoomTones, eligStands, eligWorks, runEligSeat, sameSays, type EligFragility, type EligRead, type EligRoom, type EligRun, type Bridge } from '../../../engine/elig-officer';
import DATA from '../../../engine/data/elig-officer.json';
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import { CockpitDesk, type CockpitAdapter, type CushionCell, type Moved } from '../desk/Cockpit';
import { brief } from '../desk/inputs';
import type { CheckRow } from '../board-model';
import { compactRs } from '../../../engine/util';
import { verdictWords } from '../verdict';
import { rupees } from '../money';
import { ratioName, share } from './glance';
import { Bridges } from './Bridges';
import { Board } from './Deck';
import { PLANNED, applyEligSeat, effectsOf, full, movesOf, sameSeat, trim, type EligMoved } from './seat';
import { useStances } from './stances';

/** The loan against each limit a bank sets on it, and the purchase against the money for it. */
export function checksOf(i: EligInput, r: EligRead | undefined, e: Eligibility): CheckRow[] {
  if (!r) return [];
  const row = (id: string, label: string, value: string, level: string, meets: boolean, by: number, what: string): CheckRow =>
    ({ id, label, value, level, worst: value, verdict: meets ? 'meets' : 'misses', bar: 0, at: 'most', ...(meets ? {} : { short: `The loan is ${rupees(Math.round(by))} more than ${what}.` }) });
  const most = r.property !== undefined && e.cap ? (r.property / e.cap.cost) * 100 : undefined, f = r.funding;
  return [
    row('foir', ratioName(i), share(r.foir), share(r.norm), r.loan <= r.aged, r.loan - r.aged, 'your income supports'),
    ...(most !== undefined && r.ltv !== undefined ? [row('ltv', 'LTV', share(r.ltv), share(most), r.loan <= r.property!, r.loan - r.property!, 'the LTV limit allows')] : []),
    ...(f ? [{ ...row('gap', 'Funding gap', brief(Math.round(f.gap)), '₹0', f.gap <= 0, f.gap, ''), ...(f.gap > 0 ? { short: `${rupees(Math.round(f.gap))} of the price and charges is not yet funded.` } : {}) }] : []),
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

/** Why a room is nil: the loan is already the most the income, or the property, allows, so nothing is left to give. */
export function ceilingLine(i: EligInput, f: EligFragility | undefined): string | undefined {
  const nil = (id: keyof EligFragility) => !!f?.[id] && !f[id]!.beyond && !f[id]!.room, rent = i.loan === 'lrd';
  if (nil('rate') || nil('income')) return `This is the highest loan your ${rent ? 'rent' : 'income'} supports, so any rise in the interest rate or drop in your ${rent ? 'rent' : 'income'} reduces it. Your report shows by how much.`;
  return nil('value') ? 'This is the most a bank can lend on this property (the LTV limit), so any drop in its value reduces your loan. Your report shows by how much.' : undefined;
}

/** An arrangement being tried: the case it would leave, and whether it stands. */
export interface EligTrial { i: EligInput; e: Eligibility; ok: boolean }
export interface CockpitProps {
  /** The answers as typed, and the case as the engine reads it. */
  own: EligInput; i: EligInput; e: Eligibility; r: EligRead;
  /** Written into the answers; `used`, what was. */
  put: (own: EligInput, changes: Moved[]) => void; used: Moved[];
  asks?: CockpitAdapter['asks'];
  /** A bonus, an add-back or another income typed on its own row, kept as an answer; and a row that opens its step. */
  onAdd?: (b: Bridge, amount: number) => void; onOpen?: (b: Bridge) => void;
  /** Keeps a running loan's outstanding balance, typed on the answer. */
  onBalance?: (k: number, balance: number | undefined) => void;
  /** The case as the sliders would leave it while they hold changes, for the notepad; nothing once they do not. */
  onTrial?: (t: EligTrial | undefined) => void;
}

export function Cockpit({ own, i, e, r, put, used, asks, onAdd, onOpen, onBalance, onTrial }: CockpitProps) {
  const key = useMemo(() => JSON.stringify(i), [i]);
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the case. A
  // running loan's balance is typed beside the sliders and moves none of them, so it keeps them where they stand.
  const base = useMemo(() => JSON.stringify({ ...i, loans: i.loans?.map((l) => ({ ...l, balance: 0 })) }), [i]);
  const [arr, setArr] = useState<{ on: string; a: EligMoved }>({ on: '', a: PLANNED });
  const a = arr.on === base ? arr.a : PLANNED, set = (n: EligMoved) => setArr({ on: base, a: trim(i, e, n) });
  const moved = Object.keys(a).length > 0, run = useMemo<EligRun>(() => runEligSeat(i, e, full(i, e, a)), [key, a]);
  // The shortfall is said once, in the diagnosis: its own row waits until a slider is moved and the diagnosis steps back, or shows where it is all that fails.
  const every = useMemo(() => checksOf(run.input, run.read, run.e), [run]), checks = !moved && every.some((k) => k.id !== 'gap' && k.verdict === 'misses') ? every.filter((k) => k.id !== 'gap') : every, before = useMemo(() => checksOf(i, r, e), [key]);
  const ok = eligWorks(run), stands = eligStands(r);
  const [rested, setRested] = useState<{ on: EligRun; room: EligFragility }>();
  useEffect(() => { const t = setTimeout(() => run.read && setRested({ on: run, room: eligWorks(run) ? eligFragilityOf(run.input, run.read.loan) : {} }), 180); return () => clearTimeout(t); }, [run]);

  const st = useStances(i);
  const moves = useMemo(() => movesOf(i, e, a), [key, a]), effects = useMemo(() => (moved ? effectsOf(i, e, a, run) : []), [run]);
  // The notepad follows a slider a beat behind it, and lets go at once.
  useEffect(() => { if (!moved) { onTrial?.(undefined); return; } const t = setTimeout(() => onTrial?.({ i: run.input, e: run.e, ok }), 90); return () => clearTimeout(t); }, [run]);
  useEffect(() => () => onTrial?.(undefined), []);
  // What was used keeps what it moved beside it, as it read on the sliders.
  const [kept, setKept] = useState<{ of: Moved[]; effects: Moved[] }>();
  const diagnosis = useMemo(() => (moved ? undefined : eligDiagnosisOf(i, e)?.says), [key, moved]);

  const now = useMemo(() => eligBest(run), [run]), first = useMemo(() => eligBest(runEligSeat(i, e, full(i, e, PLANNED))), [key]), rows = useMemo(() => closureRows(i, run), [run]);
  const ways = useMemo(() => bridgesOf(i, e), [key]);
  const seats = DATA.stances.flatMap((d) => st.seats[d.id as keyof typeof st.seats] ?? []), here = seats.find((s) => sameSeat(trim(i, e, s.seat), a));
  const note = useMemo(() => (st.done ? sameSays(i, e, Object.fromEntries(seats.flatMap((s) => (s.same ? [[s.id, s.same]] : [])))) : undefined), [key, st.done]);
  const use = () => { const n = applyEligSeat(own, i, e, a); set(PLANNED); setKept({ of: moves, effects }); put(n, moves); };
  const missing = checks.filter((k) => k.verdict === 'misses').length, room = rested?.on === run ? rested : undefined;
  const floor = run.read ? (run.read.binds === 'property' ? `${share((run.read.property! / run.e.cap!.cost) * 100)} LTV limit` : run.read.binds === 'age' ? 'tenure your age allows' : `${share(run.read.norm)} ${ratioName(run.input)} limit`) : undefined;

  // The deck speaks of the most the case allows; the benchmarks judge the loan wanted, so they name it when the two differ.
  const verdict = verdictWords('benchmark', checks.length, missing, 0), needs = !!run.read && !!now && Math.abs(run.read.loan - now.loan) >= 1, lakhs = (n: number) => compactRs(n), lower = (t: string) => t[0].toLowerCase() + t.slice(1);
  const officer: CockpitAdapter = {
    pre: 'elig', id: stands ? 'fine-tune' : 'make-it-work', title: stands ? 'Fine-tune' : 'Make it work', paper: 'eligibility statement', mend: !stands, gated: !stands, ok,
    count: `${needs ? `The ${lakhs(run.read!.loan)} loan ${run.read!.asked ? 'you asked for' : 'you need'} ${lower(verdict)}` : verdict}`,
    diagnosis,
    board: now && first ? <Board i={i} e={e} r={r} a={a} set={set} before={first} now={now} run={run} rows={rows} seats={seats} done={st.done} note={note} picked={here?.id} onPick={(s) => set(s.seat)}
      moved={moved} onUse={use} onBack={() => set(PLANNED)} used={!moved && used.length > 0} onBalance={onBalance}
      bridges={ways && ways.list.length > 0 && <Bridges list={ways.list} a={a} set={set} onAdd={onAdd} onOpen={(b) => onOpen?.(b)} />} /> : undefined,
    asks,
    levers: [],
    moved, onBack: () => set(PLANNED), onUse: use,
    ...(moved ? { changes: moves, effects } : { changes: used, effects: kept?.of === used ? kept.effects : undefined }),
    checks, before, benchmarks: { fields: [], onSet: () => {} },
    cushion: { waiting: !room, cells: cushionCells(room?.room, !!run.e.cap), floor, ...(ceilingLine(run.input, room?.room) ? { full: ceilingLine(run.input, room?.room) } : {}) },
  };
  return <CockpitDesk {...officer} />;
}
