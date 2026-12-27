/**
 * The CMA's cockpit (DESK-CMA): the shared one (`../desk/Cockpit.tsx`) fed from the CMA's own engine. The three
 * arrangements, the sliders and the versions all stand on one seat (`seat.ts`), so a tap anywhere shows in all of them,
 * and nothing reaches the forms until it is used. Every figure is the engine's; the page works out none.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { capitalMostOf, cmaFragilityOf, cmaRoomTones, pastGrowth, seatRead, seatRun, stepOf, type CmaFragility, type CmaRun, type CmaSeat, type MakeAsk, type SeatId } from '../../../engine/cma-officer';
import { grossPctOf, lastOf, withSeat } from '../../../engine/cma-seat';
import DATA from '../../../engine/data/cma-officer.json';
import { fyLabels, type Figures } from '../../../engine/cma';
import { inr } from '../../../engine/util';
import { CheckCard, HINT, STATE, TextField } from '../fields';
import { CockpitDesk, CompareTable, type CockpitAdapter, type CushionCell, type DeskLever, type Moved } from '../desk/Cockpit';
import { STANCES } from '../desk/stances';
import { brief, inLakhs } from '../desk/inputs';
import { lakhFig } from '../board-model';
import { VERSIONS_MOST, VERSION_NAME_MOST } from '../report/arrange';
import { verdictWords } from '../verdict';
import { misread } from '../words';
import { lowerFirst } from '../clients/books';
import { amountOf, cmaBench, inputOf, tidyAmount, type CmaState } from './model';
import { benchmarksOf, readingOf, type CmaChange, type LevelsView } from './levers';
import { PLANNED, applyCmaSeat, effectsOf, sameSeat, trim, type CmaVersion } from './seat';
import { WORDS, useStances, type StanceFor, type StanceSeat } from './stances';

type Update = (f: (s: CmaState) => CmaState) => void;
const bad = (t: string) => t.trim() !== '' && amountOf(t) === undefined;
const pct = (n: number) => `${n < 0 ? '−' : ''}${+Math.abs(n).toFixed(1)}%`;
const money = (n: number) => (n < 0 ? `−${inLakhs(-n)}` : inLakhs(n));

/** What may be kept as entered, and the sliders it holds. */
const KEEPS = [
  { id: 'limit', name: 'CC limit', levers: ['limit'], holds: ['limit'] }, { id: 'own', name: 'Own capital', levers: ['capital'], holds: ['capital', 'capitalNext', 'quasi'] },
  { id: 'days', name: 'Holding days', levers: ['stockDays', 'debtorDays', 'creditorDays'], holds: ['stockDays', 'debtorDays', 'creditorDays'] },
  { id: 'growth', name: 'Sales growth', levers: ['growth'], holds: ['growth'] }, { id: 'margin', name: 'Gross margin', levers: ['margin'], holds: ['margin'] },
  { id: 'drawings', name: 'Drawings', levers: ['drawings'], holds: ['drawings'] },
] as const satisfies readonly { id: string; name: string; levers: readonly string[]; holds: readonly (keyof CmaSeat)[] }[];
export type CmaLock = (typeof KEEPS)[number]['id'];
const without = (a: CmaSeat, ks: readonly (keyof CmaSeat)[]): CmaSeat => Object.fromEntries(Object.entries(a).filter(([k]) => !(ks as readonly string[]).includes(k)));

/** What the figures rest on: the answers without the words, the benchmarks and what the cockpit keeps. */
const figuresOf = (s: CmaState) => JSON.stringify({ ...s, doc: undefined, versions: undefined, benchmarks: undefined, promotersMost: undefined });

/** Every slider the case has, where it stands and how far it goes: never past what a lender would believe. */
function leversOf(s: CmaState, run: CmaRun, a: CmaSeat, held: Set<string>, put: (k: CmaSeat) => void, assessed: number): { yours: DeskLever[] } {
  const x = inputOf(s), at = seatRead(x), P = x.figures.proj as Figures, r = run.r, step = stepOf(P.sales), up = (n: number) => Math.ceil(n / step) * step;
  const past = pastGrowth(r) ?? 0, best = Math.max(0, ...r.years.filter((y) => y.kind === 'audited').map((y) => grossPctOf(y.f) ?? 0)) * 10, agg = DATA.stances[2];
  const now = (k: SeatId) => (a[k] ?? at[k]) as number;
  const cash = (id: string, k: SeatId, head: string, short: string, max: number, value: number, set: (n: number) => void): DeskLever => ({ id, head, short, value, set, step, held: held.has(k),
    m: { move: value === (at[k] ?? 0) ? 'As entered' : money(value), to: money(value), max: Math.max(max, value), min: 0, fig: lakhFig(value) } });
  const days = (k: 'stockDays' | 'debtorDays' | 'creditorDays', head: string, short: string, least: number, most: number): DeskLever[] => (at[k] === undefined ? [] : [{ id: k, head, short, value: Math.round(now(k)), step: 1, held: held.has(k), set: (n) => put({ [k]: n }),
    m: { move: a[k] === undefined ? 'As entered' : `${Math.round(now(k))} days`, to: `${Math.round(now(k))} days`, min: Math.min(least, Math.floor(at[k]!)), max: Math.max(most, Math.ceil(at[k]!)), fig: { n: String(Math.round(now(k))), unit: 'days' } } }]);
  const rate = (k: 'growth' | 'margin', head: string, short: string, least: number, most: number): DeskLever[] => (at[k] === undefined ? [] : [{ id: k, head, short, value: Math.round(now(k)), step: 1, held: held.has(k), set: (n) => put({ [k]: n }),
    m: { move: a[k] === undefined ? 'As entered' : pct(now(k) / 10), to: pct(now(k) / 10), min: Math.round(Math.min(least, at[k]!)), max: Math.round(Math.max(most, at[k]!)), fig: { n: (now(k) / 10).toFixed(1).replace('-', '−'), unit: '%' } } }]);
  const own = (a.capital ?? 0) + (a.capitalNext ?? 0), most = amountOf(s.promotersMost);
  const dayMost = (k: 'stockDays' | 'debtorDays') => Math.ceil(Math.max(30, 1.5 * (at[k] ?? 0)));
  return {
    yours: [
      cash('limit', 'limit', 'Working-capital limit sought', 'CC limit', up(Math.max(at.limit ?? 0, assessed) * 1.25), now('limit'), (n) => put({ limit: n })),
      cash('capital', 'capital', 'Capital brought in by the promoters', 'Own capital', up(capitalMostOf(x, r, most)), own, (n) => put({ capital: n, capitalNext: undefined })),
      ...days('stockDays', 'Stock holding days', 'Stock days', DATA.caps.stockLeast, dayMost('stockDays')),
      ...days('debtorDays', 'Debtor days', 'Debtor days', DATA.caps.debtorLeast, dayMost('debtorDays')),
      ...days('creditorDays', 'Creditor days', 'Creditor days', 0, DATA.caps.creditorMost),
      ...rate('growth', 'Sales growth over the estimated year', 'Sales growth', -200, Math.max(0, past) * 10 * agg.growthTimes),
      ...rate('margin', 'Gross margin in the projected year', 'Gross margin', (at.margin ?? 0) - 50, best + agg.marginPoints * 10),
      ...(at.drawings ? [cash('drawings', 'drawings', 'Drawings or dividend in the projected year', 'Drawings', at.drawings, now('drawings'), (n) => put({ drawings: n }))] : []),
    ],
  };
}

/** What the reader's own changes are, each from its slider: the limit, the capital, the promoters' loans, the days, the
 * growth, the margin, then the drawings (Rahul, UX-98.3). */
export function leverMoves(s: CmaState, a: CmaSeat): Moved[] {
  const x = inputOf(s), at = seatRead(x), out: Moved[] = [], loans = withSeat(x, a).input.figures.proj?.promoterLoans ?? 0;
  const add = (key: string, label: string, was: string, now: string, short?: string) => { if (was !== now) out.push({ key, label, was, now, ...(short ? { brief: short } : {}) }); };
  const from = (n: number) => (n ? brief(n) : 'Nil');
  const own = (a.capital ?? 0) + (a.capitalNext ?? 0), nil = (n: number) => (n ? money(n) : 'Nil'), days = (n: number) => `${Math.round(n)} days`;
  if (a.limit !== undefined) add('limit', 'CC limit', money(at.limit ?? 0), money(a.limit), `Limit ${from(at.limit ?? 0)} → ${brief(a.limit)}`);
  if (own) add('own', 'Own capital infused', 'Nil', money(own), `Own capital Nil → ${brief(own)}`);
  if (a.quasi !== undefined && a.quasi !== s.quasi && loans) add('quasi', 'Promoters’ loans subordinated', nil(a.quasi ? 0 : loans), nil(a.quasi ? loans : 0), `Subordinated ${from(a.quasi ? 0 : loans)} → ${from(a.quasi ? loans : 0)}`);
  for (const [k, label] of [['stockDays', 'Stock holding days'], ['debtorDays', 'Debtor days'], ['creditorDays', 'Creditor days']] as const) if (a[k] !== undefined) add(k, label, days(at[k] ?? 0), days(a[k]!));
  for (const [k, label] of [['growth', 'Sales growth'], ['margin', 'Gross margin']] as const) if (a[k] !== undefined) add(k, label, pct((at[k] ?? 0) / 10), pct(a[k]! / 10));
  if (a.drawings !== undefined) add('drawings', 'Drawings', nil(at.drawings ?? 0), nil(a.drawings));
  return out;
}

/** What a stance does before it asks for capital, and the limit it cannot hold: said from its own seat (Rahul, UX-98.1). */
export function stanceNotes(s: CmaState, f?: StanceSeat): { first?: string; below?: string } {
  if (!f) return {};
  const x = inputOf(s), loans = x.figures.proj?.promoterLoans ?? 0, held = x.existingLimit ?? 0, limit = f.seat.limit ?? seatRead(x).limit ?? 0, b = f.below;
  const loan = f.seat.quasi && !s.quasi && loans > 0 ? `subordinates the promoters’ loans of ${inLakhs(loans)} first` : '', keeps = held > 0 && !b && limit >= held ? (limit > held ? `keeps the limit above the existing ${inLakhs(held)}` : `keeps the existing limit of ${inLakhs(held)}`) : '';
  const does = [loan, keeps].filter(Boolean).join(' and ');
  return {
    ...(does ? { first: `It ${does}.` } : {}),
    ...(b ? { below: `The figures support a limit of ${inLakhs(b.limit)}, less than the existing ${inLakhs(b.existing)}.${b.fails ? ` At the existing limit${b.pressed ? `, with ${WORDS[f.id].test}` : ''}, ${failSaid(b.fails)}.` : ''}` } : {}),
  };
}
/** The benchmark that stops the existing limit, and by how much. */
const failSaid = (b: NonNullable<NonNullable<StanceSeat['below']>['fails']>) => {
  const by = b.short !== undefined ? inLakhs(b.short) : '';
  switch (b.id) {
    case 'mpbf': return `the limit is ${by} above the assessed MPBF`;
    case 'cash': return `the year closes ${by} short of cash`;
    case 'fund': return `${by} of short-term funds pays for long-term uses`;
    default: return `${lowerFirst(b.label).replace(/^(tOL|dSCR|iSCR)/, (t) => t.toUpperCase())} is ${b.value === undefined ? 'missed' : `${b.value.toFixed(2)} against ${b.at === 'most' ? '≤' : '≥'} ${b.level.toFixed(2)}`}`;
  }
};

/** The cushion's cells, each the engine's room: "over" where nothing failed in the range tried. */
export function cushionCells(f?: CmaFragility): CushionCell[] {
  const tone = f ? cmaRoomTones(f) : {}, two = (n: number) => String(+n.toFixed(2));
  const cell = (id: keyof CmaFragility, name: string, say: (n: string) => string): CushionCell => { const v = f?.[id];
    return { id, name, ...(v ? { nil: !v.room, text: `${v.breaks ? '' : 'over '}${say(two(v.room))}`, ...(tone[id] ? { tone: tone[id] } : {}) } : {}) }; };
  return [cell('sales', 'Sales drop', (n) => (n === '0' ? '0%' : `−${n}%`)), cell('debtors', 'Debtor delay', (n) => (n === '0' ? '0 days' : `+${n} days`)),
    ...(f && !f.margin && f.rate ? [cell('rate', 'Interest rate rise', (n) => (n === '0' ? '+0.0%' : `+${n}%`))] : [cell('margin', 'Margin drop', (n) => (n === '0' ? '0%' : `−${n}%`))])];
}

/** An arrangement on its card: the limit, the promoters' loans subordinated, the capital brought in, then each other lever it moves. */
function factsOf(s: CmaState, seat: CmaSeat): { facts: string[]; key: string } {
  const x = inputOf(s), n = trim(s, seat), own = (n.capital ?? 0) + (n.capitalNext ?? 0), loans = x.figures.proj?.promoterLoans ?? 0;
  const days = (k: 'debtorDays' | 'stockDays' | 'creditorDays', name: string) => (n[k] === undefined ? [] : [`${name} ${Math.round(n[k]!)} days`]);
  return { key: JSON.stringify(Object.entries(n).sort()), facts: [`Limit ${brief(n.limit ?? seatRead(x).limit ?? 0)}`, ...(n.quasi && !s.quasi && loans > 0 ? [`Subordinated ${brief(loans)}`] : []), ...(own > 0 ? [`Capital ${brief(own)}`] : []),
    ...days('debtorDays', 'Debtors'), ...days('stockDays', 'Stock'), ...days('creditorDays', 'Creditors'),
    ...(n.growth === undefined ? [] : [`Growth ${pct(n.growth / 10)}`]), ...(n.margin === undefined ? [] : [`Margin ${pct(n.margin / 10)}`])] };
}

export interface CockpitProps {
  s: CmaState; lv: LevelsView; update: Update;
  put: (at: CmaState, changes: CmaChange[]) => void; used: CmaChange[];
  gated: boolean; mend: boolean; asks?: CockpitAdapter['asks']; why?: ComponentChildren;
  /** The answers as the sliders would leave them while they hold changes, for the notepad; nothing once they do not. */
  onTrial?: (t: CmaTrial | undefined) => void;
}
/** An arrangement being tried: the answers it would write, the cash it lacks at its limit, and its reading. */
export interface CmaTrial { s: CmaState; short: number; lv: LevelsView }

export function Cockpit({ s, lv, update, put, used, gated, mend, asks, why, onTrial }: CockpitProps) {
  const key = useMemo(() => figuresOf(s), [s]), marks = JSON.stringify([s.benchmarks, s.promotersMost]), fig = key + marks;
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the plan.
  const [arr, setArr] = useState<{ on: string; a: CmaSeat }>({ on: '', a: PLANNED }), [locks, setLocks] = useState<CmaLock[]>([]), [tapped, setTapped] = useState<string>();
  const a = arr.on === key ? arr.a : PLANNED, set = (n: CmaSeat) => setArr({ on: key, a: trim(s, n) });
  const { levels } = useMemo(() => cmaBench(s), [fig]), asked = s.loanCase || undefined, x = useMemo(() => inputOf(s), [fig]), base = useMemo(() => seatRun(x), [fig]);
  const moved = Object.keys(a).length > 0, run = useMemo(() => (moved ? seatRun(x, a) : base), [fig, a]);
  const now = useMemo(() => (moved ? run && readingOf(run, s) : lv), [run, lv]);
  const [rested, setRested] = useState<{ room?: CmaFragility; on: CmaSeat }>();
  useEffect(() => { const t = setTimeout(() => setRested({ on: a, room: cmaFragilityOf(x, a, { case: asked, levels }) }), 180); return () => clearTimeout(t); }, [a, fig]);

  const has = base && leversOf(s, base, a, new Set(), () => undefined, base.r.limit), there = new Set(has ? has.yours.map((l) => l.id) : []);
  const locked = KEEPS.filter((k) => locks.includes(k.id) && k.levers.some((id) => there.has(id))), lockedAt = locked.map((k) => k.id).join();
  const most = amountOf(s.promotersMost), ask = useMemo<StanceFor | undefined>(() => (base ? { x, ask: { case: asked, levels, locked: [...locked.flatMap((k) => [...k.holds]), 'months'] as MakeAsk['locked'], ...(most !== undefined && most >= 0 ? { capitalMost: most } : {}) } } : undefined), [fig, lockedAt]);
  const st = useStances(ask);
  const tried = useMemo(() => (moved ? applyCmaSeat(s, a) : undefined), [a, fig]), moves = useMemo(() => leverMoves(s, a), [a, fig]);
  // The notepad follows a slider a beat behind it, and lets go at once.
  useEffect(() => { if (!tried || !run || !now) { onTrial?.(undefined); return; } const t = setTimeout(() => onTrial?.({ s: tried.s, short: run.short, lv: now }), 90); return () => clearTimeout(t); }, [tried, now]);
  useEffect(() => () => onTrial?.(undefined), []);
  // What was used keeps the words it had on the sliders; changes written by another way are told apart by their line.
  const [kept, setKept] = useState<{ of: CmaChange[]; moves: Moved[] }>(), wrote = kept?.of === used ? kept.moves : undefined;
  if (!base || !now) return null;

  const heldLevers = new Set<string>(locked.flatMap((k) => [...k.holds])), { yours } = leversOf(s, base, a, heldLevers, (k) => set({ ...a, ...k }), base.r.limit);
  const vs = s.versions ?? [], here = vs.find((v) => sameSeat(trim(s, v.seat), a)), on = (f?: StanceSeat) => !!f && !f.asIs && moved && sameSeat(trim(s, f.seat), a), both = STANCES.filter((d) => on(st.seats[d.id])), stance = both.find((d) => d.id === tapped) ?? both[0];
  const picked = stance && st.seats[stance.id], note = stanceNotes(s, picked);
  const subordinated = (run ?? base).input.figures.proj?.promoterLoans ?? 0;
  const ok = now.stands, y = lastOf((run ?? base).r);
  const said = (t: string) => { const n = amountOf(t); return n === undefined ? t || 'Not entered' : `₹${inr(n)}`; }, line = (k: CmaChange): Moved => ({ key: k.key, label: k.label, was: said(k.was), now: said(k.now) });

  const officer: CockpitAdapter = {
    pre: 'cma', id: mend ? 'make-it-work' : 'fine-tune', title: mend ? 'Make it work' : 'Fine-tune', paper: 'CMA data', mend, gated, ok, count: verdictWords('benchmark', now.counted, now.missCount, now.waiting), why,
    versions: { list: vs, most: VERSIONS_MOST, nameMost: VERSION_NAME_MOST, here, planned: !moved, suggest: stance?.label, onPlanned: () => set(PLANNED),
      onOpen: (v) => { const n = trim(s, (v as CmaVersion).seat); setLocks(locks.filter((l) => !KEEPS.find((k) => k.id === l)!.holds.some((h) => h in n))); set(n); },
      // Pinned with every slider's own figure, so it reads the same after an answer moves.
      make: (name) => ({ id: `v${Date.now().toString(36)}`, name, seat: { ...seatRead(x), quasi: s.quasi, ...a } }) as CmaVersion,
      onList: (f) => update((t) => { const l = f(t.versions ?? []) as CmaVersion[]; return { ...t, versions: l.length ? l : undefined }; }),
      compare: () => <Compare s={s} vs={vs} seat={!moved || here ? undefined : a} /> },
    stances: st.waits ? undefined : { words: WORDS, first: [note.first, note.below].filter(Boolean).join(' ') || undefined, found: Object.fromEntries(Object.entries(st.seats).map(([k, f]) => [k, { works: f.works, meets: f.meets, asIs: f.asIs, ...factsOf(s, f.asIs ? PLANNED : f.seat) }])), done: st.done, now: stance?.id, moved, onPick: (id) => { const f = st.seats[id]; setTapped(id); if (f) set(f.asIs ? PLANNED : f.seat); },
      keeps: KEEPS.map((k) => ({ id: k.id, name: k.name, levers: [...k.levers], on: locks.includes(k.id),
        toggle: () => { if (!locks.includes(k.id)) set(without(a, k.holds)); setLocks(locks.includes(k.id) ? locks.filter((l) => l !== k.id) : [...locks, k.id]); } })) },
    asks,
    levers: [{ id: 'borrower', name: 'Yours to change', levers: yours }],
    under: subordinated > 0 ? <div class="mt-3"><CheckCard id="cma-desk-quasi" checked={a.quasi ?? s.quasi} onChange={(quasi) => set({ ...a, quasi })} label={`Promoters’ loans of ${inLakhs(subordinated)} subordinated to the bank, counted as quasi-equity`} /></div> : undefined,
    moved, onBack: () => set(PLANNED), onUse: () => { const n = applyCmaSeat(s, a); set(PLANNED); setKept({ of: n.changes, moves }); put(n.s, n.changes); },
    ...(moved ? { changes: moves, effects: effectsOf(tried?.changes ?? []).map(line) } : wrote?.length ? { changes: wrote, effects: effectsOf(used).map(line) } : { changes: used.filter((u) => u.key !== 'case').map(line) }),
    after: run && run.short > 1 ? <p data-testid="cma-plan-short" class="mt-2 text-sm font-medium text-bad">The year closes {inLakhs(run.short)} short of cash at this limit.</p>
      : (a.capitalNext ?? 0) > 0 ? <p data-testid="cma-plan-when" class="mt-2 text-sm text-ink">Own capital: {inLakhs(a.capital ?? 0)} by the end of {fyLabels(s.startYear).est}, {inLakhs(a.capitalNext ?? 0)} in {y.fy}.</p> : undefined,
    checks: now.checks, before: lv.checks, benchmarks: { of: cmaBench(s, (run ?? base).input).c, fields: benchmarksOf(s, (run ?? base).input), set: s.benchmarks, onSet: (benchmarks) => update((t) => ({ ...t, benchmarks })), note: now.benchmarks },
    notes: now.collateralNote && <p data-testid="cma-collateral-note" class={HINT}>{now.collateralNote}</p>,
    cushion: { waiting: !rested || rested.on !== a, cells: cushionCells(rested?.on === a ? rested.room : undefined) },
    foot: <details class="cock-fold" data-testid="cma-limits">
      <summary><span>Limits on the sliders</span></summary>
      <div class="cock-fold-in">
        <TextField id="fld-cma-promotersMost" label="Maximum capital the promoters can bring in, if known" hint={`If blank, up to the net worth in the latest audited year.`} unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad(s.promotersMost)}
          said={bad(s.promotersMost) ? misread.amount('the promoters’ maximum capital', '10,00,000 or 10 L') : undefined} onCommit={(promotersMost) => update((t) => ({ ...t, promotersMost }))} />
        <p class={`${HINT} ${STATE}`}>{`Debtor days at least ${DATA.caps.debtorLeast}, stock days at least ${DATA.caps.stockLeast}, creditor days at most ${DATA.caps.creditorMost}. Sales growth up to twice the audited years’, gross margin up to ${DATA.stances[2].marginPoints} points above the best audited year.`}</p>
      </div>
    </details>,
  };
  return <CockpitDesk {...officer} />;
}

/** The versions side by side: the limit, the capital, how far sales can fall and every ratio, each the engine's own run. */
function Compare({ s, vs, seat }: { s: CmaState; vs: CmaVersion[]; seat?: CmaSeat }) {
  const x = inputOf(s), { levels } = cmaBench(s), asked = s.loanCase || undefined;
  const cols = useMemo(() => [{ id: 'planned', name: 'As planned', at: PLANNED }, ...vs.map((v) => ({ id: v.id, name: v.name, at: trim(s, v.seat) })), ...(seat ? [{ id: 'now', name: 'On the sliders', at: seat }] : [])]
    .map((k) => { const run = seatRun(x, k.at); return { ...k, checks: run && readingOf(run, s).checks, limit: withSeat(x, k.at).input.figures.proj?.bankWc }; }), [figuresOf(s), JSON.stringify([s.benchmarks, vs, seat])]);
  const [rooms, setRooms] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const next = (i: number) => { const k = cols[i]; if (!live || !k) return; const f = cmaFragilityOf(x, k.at, { case: asked, levels }); setRooms((r) => ({ ...r, [k.id]: cushionCells(f)[0].text ?? '—' })); setTimeout(() => next(i + 1), 20); };
    setRooms({}); const t = setTimeout(() => next(0), 60);
    return () => { live = false; clearTimeout(t); };
  }, [cols]);
  return <CompareTable pre="cma" cols={cols} rows={[
    { id: 'limit', label: 'CC limit (₹)', cell: (k) => inr(k.limit ?? 0) },
    { id: 'own', label: 'Capital brought in (₹)', cell: (k) => inr((k.at.capital ?? 0) + (k.at.capitalNext ?? 0)) },
    { id: 'room', label: 'Fall in sales it can take', cell: (k) => rooms[k.id] ?? '…' },
  ]} />;
}
