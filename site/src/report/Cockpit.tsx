/**
 * The project report's cockpit: the shared one (`../desk/Cockpit.tsx`) fed from the report's engine. The stances, the sliders,
 * the versions and the ways to repay all stand on one arrangement (`arrange.ts`), so a tap anywhere shows in all of them, and
 * nothing reaches the report until it is used. Every figure is the engine's, in words from the model; the page works out none.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { LENDER } from '../../../engine/lender';
import { AS_TYPED, type LeverId, type Levers } from '../../../engine/plan';
import { fragilityOf, type Fragility } from '../../../engine/officer';
import { lockedMoves, type LockId } from '../../../engine/mend';
import { Desk } from '../MakeItWork';
import { levelsOf, type CheckRow } from '../board-model';
import { BUTTON, HINT, STATE, TextField, keepYears } from '../fields';
import { CockpitDesk, CompareTable, RatioGrid, RepayWays, type CockpitAdapter, type DeskLever } from '../desk/Cockpit';
import { brief } from '../desk/inputs';
import { STANCES } from '../desk/stances';
import { ratio } from '../worked/Mend';
import { misread } from '../words';
import { STRESS_START, STRESS_TOP, amountOf, boardOf, broughtText, inputOf, planOf, repaymentView, stressOf, tidyAmount, trialOf, type PlanChange, type PlanView, type ReportPreview, type ReportState, type Stress } from './model';
import { PLANNED, VERSIONS_MOST, VERSION_NAME_MOST, briefMove, figureText, isAt, ofStance, ofVersion, seatOf, versionOf, type Arranged, type Version } from './arrange';
import { LOCK_LEVERS, keptOn, moves } from './Mend';
import { useStances, type StanceFor, type StanceSeat } from './stances';
import { W } from './words';

type Update = (f: (s: ReportState) => ReportState) => void;
const bad = (t: string) => t.trim() !== '' && amountOf(t) === undefined;

const DOWN = new Set<LeverId>(['wc', 'promoters', 'fixed']), MONEY = new Set<LeverId>(['wc', 'promoters', 'unsecured', 'collateral']);
/** Each lever's name under its slider, whole words only; its whole head is its accessible name. */
const NAME: Record<LeverId, string> = { wc: 'WC limit', promoters: 'Term loan', unsecured: 'Quasi capital', fixed: 'Fixed costs', sales: 'Sales', moratorium: 'Moratorium', instalments: 'EMIs', collateral: 'Added security' };
const KEEP: Record<LockId, string> = { money: 'Own capital', sales: 'Sales', terms: 'Loan terms' };

/** What the figures rest on: the answers without the words, the paper's facts, the benchmarks and what the cockpit keeps. */
const figuresOf = (s: ReportState) => JSON.stringify({ ...s, promotersMost: '', plantSales: '', plantCost: '', doc: undefined, words: undefined, story: undefined, read: undefined, cover: undefined, scenarios: undefined, versions: undefined, benchmarks: undefined });
const sayMoves = (cs: PlanChange[]) => JSON.stringify(cs.map((c) => [c.key, c.now]));

export interface CockpitProps {
  s: ReportState; p: ReportPreview; update: Update;
  /** The arrangement written into the answers, and each figure it changed; what the last one changed, with its way back. */
  put: (at: ReportState, changes: PlanChange[]) => void; used: PlanChange[];
  locks: LockId[]; setLocks: (l: LockId[]) => void;
  /** Why the plan misses, over the controls; the ways that mend it alone, under them. */
  why?: ComponentChildren; alone?: ComponentChildren;
  /** The first full year loses money before the loan: its own ways lead, and no stance is offered. */
  loss?: boolean;
  /** A benchmark is missed or the cash runs out: the cockpit is Make it work, else fine-tuning. */
  mend: boolean;
  /** The project in the report is not viable yet (`standsOf`): only why, the fixes, the sliders and the benchmarks show. */
  gated: boolean;
  /** The officer's queries open on the answers, and the way to them. */
  asks?: CockpitAdapter['asks'];
  /** The answers as the sliders would leave them while they hold changes, for the notepad; nothing once they do not. */
  onTrial?: (t: ReportState | undefined) => void;
  collateral: (c: CheckRow) => ComponentChildren;
}

export function Cockpit({ s, p, update, put, used, locks, setLocks, why, alone, loss, mend, gated, asks, collateral, onTrial }: CockpitProps) {
  const key = useMemo(() => figuresOf(s), [s]), marks = JSON.stringify([s.benchmarks, s.promotersMost]), fig = key + marks;
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the plan.
  const [arr, setArr] = useState<{ on: string; a: Arranged }>({ on: '', a: PLANNED }), [tapped, setTapped] = useState<string>();
  const a = arr.on === key ? arr.a : PLANNED, set = (n: Arranged) => setArr({ on: key, a: n });
  const seat = useMemo(() => seatOf(s, a), [fig, a]);
  const plan = useMemo<PlanView | undefined>(() => planOf(seat.base, Object.fromEntries(Object.entries(a.lv).filter(([, n]) => n))) ?? planOf(s), [fig, a.over]);
  // A lower limit on the promoters' money brings the sliders within it.
  useEffect(() => { if (plan && a !== PLANNED) set({ over: a.over, lv: plan.levers }); }, [s.promotersMost]);
  const b = useMemo(() => (plan ? boardOf(plan, a.lv) : undefined), [plan, a]);
  const moved = seat.changes.length > 0, trial = useMemo(() => (moved ? trialOf(s, seat.s) : undefined), [fig, seat]);
  // The notepad follows a slider a beat behind it, and lets go at once.
  useEffect(() => { if (!moved) { onTrial?.(undefined); return; } const t = setTimeout(() => onTrial?.(seat.s), 120); return () => clearTimeout(t); }, [seat]);
  useEffect(() => () => onTrial?.(undefined), []);
  const ic = moved ? trial?.iscr : p.readings?.iscr;

  // The slower readings (the cushion's search, the ways to repay) follow once the sliders rest.
  const [rested, setRested] = useState<{ on: string; at: ReportState; room?: Fragility }>();
  useEffect(() => {
    const t = setTimeout(() => setRested({ on: fig + sayMoves(seat.changes), at: seat.s, room: fragilityOf(inputOf(seat.s), levelsOf(s.benchmarks)) }), 180);
    return () => clearTimeout(t);
  }, [seat]);
  const settled = rested?.at ?? seat.s;

  // A lock holds only while a slider of its own is on the desk (UX-97.3).
  const locked = locks.filter((l) => plan?.cards.some((c) => LOCK_LEVERS[l].includes(c.id))), lockedAt = locked.join();
  const most = amountOf(s.promotersMost), ask = useMemo<StanceFor | undefined>(() => (loss ? undefined : {
    x: inputOf(s), levels: levelsOf(s.benchmarks), ...(most !== undefined && most >= 0 ? { promotersMost: most } : {}), locked: lockedMoves(locked) }), [fig, lockedAt, loss]);
  const st = useStances(ask);

  const cards = useMemo(() => Object.fromEntries(Object.entries(st.seats).map(([k, x]) => [k, { ...x, key: x.asIs ? '' : sayMoves(seatOf(s, ofStance(s, x.on)).changes), facts: [
    ...(x.at.loan ? [`Loan ${brief(x.at.loan)}`] : []), ...(x.at.promoters ? [`Own ${brief(x.at.promoters)}`] : []), ...(x.at.months ? [`${x.at.months}m tenure`] : []), ...(x.at.lowest ? [`Min DSCR ${ratio(x.at.lowest, levelsOf(s.benchmarks)?.lowest)}`] : [])] }])), [fig, st.seats]);
  if (!plan || !b) return null;
  const heldLevers = new Set(locked.flatMap((l) => LOCK_LEVERS[l]));
  const move = (id: LeverId, n: number) => set({ over: a.over, lv: { ...a.lv, [id]: n } as Levers });
  const group = (by: 'borrower' | 'lender') => plan.cards.filter((c) => c.by === by).map((c): DeskLever => ({ id: c.id, head: c.head, short: NAME[c.id],
    m: b.moves[c.id], value: a.lv[c.id], set: (n) => move(c.id, n), down: DOWN.has(c.id), step: MONEY.has(c.id) ? 1000 : 1, held: heldLevers.has(c.id) }));
  // Own money (Rahul, UX-43d.1): the promoters' money up, the term loan down by as much: one lever under two knobs.
  const yours = group('borrower'), tl = yours.findIndex((x) => x.id === 'promoters');
  if (tl >= 0) yours.splice(tl, 0, { ...yours[tl], id: 'own', head: 'Higher promoters’ contribution, the term loan lower by the same amount', short: 'Own capital', m: b.own, down: false });
  const theirs = group('lender');
  const vs = s.versions ?? [], here = vs.find((v) => isAt(seat.s, v)), at = moved ? sayMoves(seat.changes) : '';
  const on = (x: StanceSeat | undefined) => !!x && !x.asIs && !!at && sayMoves(seatOf(s, ofStance(s, x.on)).changes) === at, both = STANCES.filter((d) => on(st.seats[d.id])), stance = both.find((d) => d.id === tapped) ?? both[0];
  const ok = b.works && !b.cash, checks = b.checks ?? [];

  const officer: CockpitAdapter = {
    pre: 'rep', id: mend ? 'make-it-work' : 'fine-tune', title: mend ? W.work : W.tune, paper: 'report', mend, gated, ok, count: b.count,
    loss: loss && p.operating ? p.operating.brief ?? p.operating.line : undefined, why, alone,
    versions: { list: vs, most: VERSIONS_MOST, nameMost: VERSION_NAME_MOST, here, planned: !moved, suggest: stance?.label, onPlanned: () => set(PLANNED), // A version opened moves what it was pinned with, so a lock over any of it comes off.
      onOpen: (v) => { const n = ofVersion(s, v as Version); setLocks(locks.filter((l) => !moves(n, l))); set(n); },
      make: (name) => versionOf(s, a, `v${Date.now().toString(36)}`, name),
      onList: (f) => update((x) => { const l = f(x.versions ?? []) as Version[]; return { ...x, versions: l.length ? l : undefined }; }),
      compare: () => <Compare s={s} vs={vs} seat={!moved || here ? undefined : seat.s} /> },
    stances: st.waits ? undefined : { found: cards, done: st.done, now: stance?.id, moved, onPick: (id) => { const x = st.seats[id]; setTapped(id); if (x) set(x.asIs ? PLANNED : ofStance(s, x.on)); },
      keeps: (Object.keys(KEEP) as LockId[]).map((l) => ({ id: l, name: KEEP[l], levers: LOCK_LEVERS[l], on: locked.includes(l),
        toggle: () => { if (locked.includes(l)) setLocks(locks.filter((x) => x !== l)); else { if (moves(a, l)) set(keptOn(a, l)); setLocks([...locks.filter((x) => x !== l), l]); } } })) },
    asks,
    levers: [{ id: 'borrower', name: 'Yours to change', levers: yours }, { id: 'lender', name: 'Bank discretion', levers: theirs }],
    moved, onBack: () => set(PLANNED), onUse: () => { const n = seatOf(s, a); set(PLANNED); put(n.s, n.changes); },
    changes: (moved ? seat.changes : used).map((c) => ({ key: c.key, label: c.label, text: c.text, brief: c.text ?? briefMove(c), was: figureText(c.key, c.was), now: figureText(c.key, c.now) })),
    after: trial && <p data-testid="rep-plan-promoters" class={`mt-2 text-sm ${trial.over ? 'font-medium text-bad' : 'text-ink'}`}>{trial.promoters}</p>,
    checks, before: boardOf(plan, AS_TYPED)?.checks, benchmarks: { set: s.benchmarks, onSet: (benchmarks) => update((x) => ({ ...x, benchmarks })), note: p.benchmarks },
    notes: checks.filter((c) => c.id === 'securityCover').map((c) => <div key={c.id}>{collateral(c)}</div>),
    reading: ic && <p data-testid="rep-iscr">{keepYears(`${ic.label}: ${ic.average} on average, ${ic.lowest} in the lowest year, ${ic.lowestYear}. ${LENDER.iscr.level}.`)}</p>,
    cushion: { room: rested?.room, waiting: !rested },
    ways: <Repay s={settled} mine={s} on={rested?.on ?? ''} a={a} set={set} />,
    more: <StressDrawer s={settled} on={rested?.on ?? ''} />,
    foot: <details class="cock-fold" data-testid="rep-limits">
      <summary><span>Limits on the sliders</span></summary>
      <div class="cock-fold-in">
        <TextField id="fld-promotersMost" label="Maximum promoters’ contribution, if known" hint={W.most}
          unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad(s.promotersMost)}
          said={bad(s.promotersMost) ? misread.amount('the maximum promoters’ contribution', '10,00,000 or 10 L') : undefined} onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
        <p data-testid="rep-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
        {plan.mudraShort && <p data-testid="rep-mudra-short" class={`mt-2 ${STATE} text-warn`}>{plan.mudraShort}</p>}
      </div>
    </details>,
  };
  return <CockpitDesk {...officer} />;
}

/** The versions side by side: the loan, the promoters' money, how far sales can fall and every ratio, each the engine's own run. */
function Compare({ s, vs, seat }: { s: ReportState; vs: Version[]; seat?: ReportState }) {
  const cols = useMemo(() => [{ id: 'planned', name: 'As planned', at: s }, ...vs.map((v) => ({ id: v.id, name: v.name, at: seatOf(s, ofVersion(s, v)).s })), ...(seat ? [{ id: 'now', name: 'On the sliders', at: seat }] : [])]
    .map((c) => { const pl = planOf(c.at), bd = pl && boardOf(pl, AS_TYPED); return { ...c, checks: bd?.checks }; }), [figuresOf(s), JSON.stringify([s.benchmarks, vs]), seat]);
  // How far sales can fall is a search of its own, so each column's comes after the table has drawn.
  const [rooms, setRooms] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    let live = true;
    const next = (i: number) => { const c = cols[i]; if (!live || !c) return; setRooms((r) => ({ ...r, [c.id]: fragilityOf(inputOf(c.at), levelsOf(s.benchmarks))?.salesPct })); setTimeout(() => next(i + 1), 20); };
    setRooms({}); const t = setTimeout(() => next(0), 60);
    return () => { live = false; clearTimeout(t); };
  }, [cols]);
  return <CompareTable pre="rep" cols={cols} rows={[
    { id: 'loan', label: 'Term loan (₹)', cell: (c) => figureText('loan.amount', c.at.loan.amount).replace('₹', '') },
    { id: 'own', label: 'Promoters’ contribution (₹)', cell: (c) => broughtText(c.at) ?? '—' },
    { id: 'room', label: 'Sales can fall', cell: (c) => (c.id in rooms ? (rooms[c.id] === undefined ? '—' : `${rooms[c.id]}%`) : '…') },
  ]} />;
}

const STRESS_NAME: Record<keyof Stress, string> = { sales: 'Sales drop', costs: 'Cost rise', rate: 'ROI rise' };
const STRESS_HEAD: Record<keyof Stress, string> = { sales: 'Sales lower than planned', costs: 'Costs higher than planned', rate: 'Interest rate higher: term loan and working-capital limit' };
/** All three at once, on the arrangement in hand: closed until asked, its sliders starting at the report's own case. */
export function StressDrawer({ s, on, start = false }: { s: ReportState; on: string; start?: boolean }) {
  const [open, setOpen] = useState(start), [t, setT] = useState<Stress>(STRESS_START);
  const v = useMemo(() => (open ? stressOf(s, t) : undefined), [open, on, t.sales, t.costs, t.rate]), ids = ['sales', 'costs', 'rate'] as const;
  return <details class="cock-fold" data-testid="rep-whatif" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
    <summary><span>Test all three at once</span></summary>
    {v && <div class="cock-fold-in cock-stress">
      <Desk testid="rep-stress" pre="rep-st" head="Slide up to make each one worse." groups={[{ id: 'worse', name: 'Worse than planned', levers: ids.map((id) => ({ id, head: STRESS_HEAD[id], short: STRESS_NAME[id], m: v.moves[id], value: t[id],
        set: (n: number) => setT((x) => ({ ...x, [id]: n })), step: id === 'rate' ? STRESS_TOP.rateStep : 1 })) }]} />
      <div class="cock-stress-out">
        <p data-testid="rep-st-plan-count" aria-live="polite" class={`cock-count ${v.ok ? 'text-good' : 'text-bad'}`}><span aria-hidden="true">{v.ok ? '✓' : '✗'}</span> {v.count}</p>
        <RatioGrid checks={v.checks ?? []} pre="rep-st" />
        {ids.some((id) => t[id] !== STRESS_START[id]) && <button type="button" data-testid="rep-stress-back" class={`mt-3 ${BUTTON}`} onClick={() => setT(STRESS_START)}>Reset</button>}
      </div>
    </div>}
  </details>;
}

const WAY: Record<string, string> = { emi: 'EMI', monthly: 'Equal principal', stepped: 'Stepped', quarterly: 'Quarterly' };
/** The ways to repay, a line each (PR-25, UX-96.7): the payment, the interest over the loan, met or missed. A tap puts one on
 * the arrangement; the cheapest that meets every benchmark says so in the verdict's own place. */
function Repay({ s, mine, on, a, set }: { s: ReportState; mine: ReportState; on: string; a: Arranged; set: (a: Arranged) => void }) {
  const v = useMemo(() => repaymentView(s), [on]), picked = a.over.find((w) => w.key === 'loan.repayment')?.now ?? (mine.loan.repayment || 'emi');
  if (!v) return null;
  const pick = (t: string) => set({ lv: a.lv, over: [...a.over.filter((w) => w.key !== 'loan.repayment'), ...(t === (mine.loan.repayment || 'emi') ? [] : [{ key: 'loan.repayment' as const, now: t }])] });
  return <RepayWays pre="rep" title={W.ways} picked={picked} onPick={pick} rows={v.rows.slice().sort((x, y) => Object.keys(WAY).indexOf(x.value) - Object.keys(WAY).indexOf(y.value)).map((r) => ({ value: r.value, name: WAY[r.value] ?? r.label, pay: r.pay, cost: r.cost, meets: r.meets, least: r.proposed && v.rows.every((o) => o.interestN >= r.interestN) }))}>
    {picked === 'stepped' && v.notes.map((n) => <p key={n} class={HINT}>{n}</p>)}
  </RepayWays>;
}
