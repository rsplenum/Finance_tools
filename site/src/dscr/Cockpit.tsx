/**
 * The DSCR's cockpit (DESK-DSCR): the shared one (`../desk/Cockpit.tsx`) fed from the DSCR's own engine. The three
 * arrangements, the sliders, the ways to repay and the versions all stand on one seat (`seat.ts`), so a tap anywhere shows in
 * all of them, and nothing reaches the answers until it is used. Every figure is the engine's; the page works out none.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { LONGEST, SHORTEST, dscrFragilityOf, dscrMethods, dscrRoomTones, dscrStress, loanStep, runSeat, seatRead, withDscrSeat, type DscrFragility, type DscrRoom, type DscrSeat, type DscrStress } from '../../../engine/dscr-officer';
import type { DscrCase } from '../../../engine/dscr-plan';
import DATA from '../../../engine/data/dscr-officer.json';
import DEFAULTS from '../../../engine/data/defaults.json';
import REPO from '../../../engine/data/repo-rate.json';
import { inr } from '../../../engine/util';
import { BUTTON, HINT, STATE } from '../fields';
import { CockpitDesk, CompareTable, RepayWays, type CockpitAdapter, type CushionCell, type DeskLever, type Moved } from '../desk/Cockpit';
import { brief } from '../desk/inputs';
import { STANCES } from '../desk/stances';
import { fieldOf, lakhFig, type BenchmarkText, type CheckRow } from '../board-model';
import { VERSIONS_MOST, VERSION_NAME_MOST } from '../report/arrange';
import { verdictWords } from '../verdict';
import { ratio } from '../worked/Mend';
import { rupees } from '../money';
import { termWords } from '../term';
import { amountOf, dscrCaseOf, drawsOut, tidyAmount, type State } from './model';
import { D } from './desk-words';
import { W } from './words';
import { targetRows } from './levers';
import { PLANNED, SEAT_WORDS, STYLE_WORDS, applyDscrSeat, diagnosisOf, effectsOf, movesOf, said, sameSeat, trim, type DscrVersion } from './seat';
import { WORDS, useStances, type StanceFor, type StanceSeat } from './stances';

type Key = keyof DscrSeat;
/** What may be kept as entered, and the sliders it holds. */
const KEEPS = [
  { id: 'loan', name: 'Loan amount', levers: ['amount'], holds: ['amount'] }, { id: 'rate', name: 'Interest rate', levers: ['ratePct'], holds: ['ratePct'] },
  { id: 'tenure', name: 'Tenure', levers: ['tenure'], holds: ['tenure'] }, { id: 'moratorium', name: 'Moratorium', levers: ['moratorium'], holds: ['moratorium'] },
  { id: 'method', name: 'Repayment method', levers: ['tenure'], holds: ['style'] }, { id: 'profit', name: 'Profit and growth', levers: ['profit'], holds: ['profit', 'growth'] },
  { id: 'drawings', name: 'Drawings', levers: ['drawings'], holds: ['drawings'] },
] as const satisfies readonly { id: string; name: string; levers: readonly Key[]; holds: readonly Key[] }[];
export type DscrLock = (typeof KEEPS)[number]['id'];
const without = (a: DscrSeat, ks: readonly Key[]): DscrSeat => Object.fromEntries(Object.entries(a).filter(([k]) => !(ks as readonly string[]).includes(k)));

/** What the figures rest on: the answers without the paper's words, the benchmarks and what the cockpit keeps. */
const figuresOf = (s: State) => JSON.stringify({ ...s, doc: undefined, versions: undefined, target: undefined, scenarios: undefined });
/** The first year's profit, moved to between half and one and a half times what is entered; a business at a loss, up to a like sum above nil. */
const MOST = DATA.stances[2], WIDE = 0.5, GROWTH = { least: -10, most: 15 };

/** Every slider the case has, where it stands and how far it goes: the terms never past what a lender would grant. */
function leversOf(c: DscrCase, drawn: boolean, a: DscrSeat, held: Set<string>, put: (k: DscrSeat) => void): DeskLever[] {
  const at = seatRead(c) as DscrSeat, now = (k: Key) => (a[k] ?? at[k]) as number, typed = (k: Key) => at[k] as number;
  const lever = (id: Key, value: number, set: (n: number) => void, step: number, min: number, max: number, fig: DeskLever['m']['fig']): DeskLever => ({
    id, head: SEAT_WORDS[id].head, short: SEAT_WORDS[id].short, value, set, step, held: held.has(id),
    m: { move: a[id] === undefined ? 'As entered' : said(id, a[id]), to: said(id, now(id)), min: Math.min(min, value), max: Math.max(max, value), fig } });
  const up = (n: number, by: number) => Math.ceil(n / by) * by;
  const cash = (id: Key, step: number, min: number, max: number) => lever(id, now(id), (n) => put({ [id]: n }), step, min, max, lakhFig(now(id)));
  // A rate moves in twentieths of a point and growth in tenths, held as whole numbers so a step never drifts.
  const pct = (id: Key, k: number, step: number, min: number, max: number) => lever(id, Math.round(now(id) * k), (n) => put({ [id]: n / k }), step, Math.round(min * k), Math.round(max * k), { n: String(+now(id).toFixed(2)).replace('-', '−'), unit: '%' });
  const by = c.loan.frequency === 'quarterly' && (a.style ?? c.loan.style) === 'equal-principal' ? 3 : 1, wait = now('moratorium'), term = now('tenure');
  let longest = Math.max(Math.min(LONGEST, MOST.tenureMost), typed('tenure'));
  longest -= (longest - term) % by;
  while (longest > term && !withDscrSeat(c, { ...a, tenure: longest })) longest -= by;
  const loan = loanStep(typed('amount')), p0 = typed('profit'), size = Math.max(Math.abs(p0), 1), pstep = loanStep(size), dstep = Math.max(1000, loanStep(typed('drawings')));
  const months = (n: number) => ({ n: String(n), unit: n === 1 ? 'month' : 'months' });
  return [
    cash('amount', loan, up((typed('amount') * DATA.caps.loanLeastPct) / 100, loan), up((typed('amount') * DATA.caps.loanMostPct) / 100, loan)),
    pct('ratePct', 100, 5, Math.min(REPO.pct, typed('ratePct')), typed('ratePct') + 5),
    lever('tenure', term, (n) => put({ tenure: n }), by, wait + SHORTEST, longest, months(term)),
    lever('moratorium', wait, (n) => put({ moratorium: n }), by, wait % by, Math.max(0, Math.min(Math.max(MOST.moratoriumMost, typed('moratorium')), term - SHORTEST)), months(wait)),
    cash('profit', pstep, up(p0 - WIDE * size, pstep), up(p0 > 0 ? p0 * (1 + WIDE) : size, pstep)),
    ...(at.growth === undefined && a.growth === undefined ? [] : [pct('growth', 10, 5, GROWTH.least, Math.max(GROWTH.most, at.growth ?? 0))]),
    ...(drawn ? [cash('drawings', dstep, 0, up(Math.max(2 * typed('drawings'), p0 > 0 ? p0 / 24 : 0, 10 * dstep), dstep))] : []),
  ];
}

/** The cushion's cells, each the engine's room: "over" where nothing failed in the range tried. */
export function cushionCells(f?: DscrFragility): CushionCell[] {
  const tone = f ? dscrRoomTones(f) : {}, two = (n: number) => String(+n.toFixed(2));
  // Whichever benchmark fails first is the room there is.
  const least = (r: DscrRoom) => Math.min(r.room, r.sooner?.room ?? Infinity), over = (r: DscrRoom) => (r.beyond && !r.sooner ? 'over ' : '');
  const drawings = f?.outgo?.of === 'drawings';
  const cell = (id: keyof DscrFragility, name: string, say: (n: number) => string): CushionCell => { const v = f?.[id];
    return { id, name, ...(v ? { text: over(v) + say(least(v)), nil: !least(v), ...(tone[id] ? { tone: tone[id] } : {}) } : {}) }; };
  return [cell('profit', 'Profit drop', (n) => (n ? `−${two(n)}%` : '0%')), cell('rate', 'Interest rate rise', (n) => `+${n ? two(n) : '0.0'}%`),
    cell('outgo', f && !drawings ? 'Monthly cost rise' : 'Monthly drawings rise', (n) => (Math.floor(n) ? `+${rupees(Math.floor(n))}` : rupees(0)))];
}

/** An arrangement on its card: what it moves first, then the tenure, the instalment and the lowest year. */
function factsOf(c: DscrCase, seat: DscrSeat): { facts: string[]; key: string } {
  const n = trim(c, seat), at = { ...seatRead(c), ...n } as DscrSeat, way = dscrMethods(c, n).find((w) => w.style === (at.style ?? c.loan.style)), low = runSeat(c, n)?.statement.minimum;
  return { key: JSON.stringify(Object.entries(n).sort()), facts: [
    ...(n.amount === undefined ? [] : [`Loan ${brief(n.amount)}`]), `${at.tenure}m tenure`, ...(n.moratorium === undefined ? [] : [`${n.moratorium}m moratorium`]),
    ...(n.ratePct === undefined ? [] : [`Rate ${n.ratePct}%`]), ...(n.profit === undefined ? [] : [`Profit ${brief(n.profit)}`]), ...(n.drawings === undefined ? [] : [`Drawings ${brief(n.drawings)}/mo`]),
    ...(way ? [`${way.style === 'emi' ? 'EMI' : 'First'} ${brief(Math.round(way.first))}`] : []), ...(low ? [`Min DSCR ${ratio(low.dscr, c.target.minimum)}`] : [])] };
}

const MARK = (ok: boolean) => <span class={ok ? 'text-ok' : 'text-bad'}><span aria-hidden="true">{ok ? '✓' : '✗'}</span> {ok ? 'Meets' : 'Falls short'}</span>;

/** The same loan repaid each way: a tap sets the method. */
function Methods({ c, a, held, put }: { c: DscrCase; a: DscrSeat; held: boolean; put: (k: DscrSeat) => void }) {
  const rows = useMemo(() => dscrMethods(c, a), [c, a]), least = Math.min(...rows.map((r) => r.interest));
  const per = (style: string) => (style === 'equal-principal' && c.loan.frequency === 'quarterly' ? '/quarter' : '/mo');
  return <RepayWays pre="dscr" picked={a.style ?? c.loan.style} held={held} onPick={(v) => put({ style: v as DscrSeat['style'] })}
    rows={rows.map((r) => ({ value: r.style, name: STYLE_WORDS[r.style], pay: `${rupees(Math.round(r.first))}${r.style === 'emi' ? '' : ' first'}${per(r.style)}`, cost: brief(Math.round(r.interest)), meets: r.meets, least: r.meets && r.interest === least }))} />;
}

/** The rate raised and the profit lowered by the steps lenders try, each run through the whole statement. */
function Stress({ rows, c }: { rows: DscrStress[]; c: DscrCase }) {
  if (!rows.length) return null;
  const name = (r: DscrStress) => (r.id === 'rate' ? `Rate +${r.by}% (${r.by * 100} bps)` : `Profit −${r.by}%`);
  return <details class="cock-fold" data-testid="dscr-stress"><summary><span>With the rate higher or the profit lower</span></summary>
    <div class="cock-fold-in"><div class="cock-compare" tabIndex={0} role="region" aria-label="DSCR with the rate higher or the profit lower"><table>
      <thead><tr><th scope="col">Change</th><th scope="col">Average DSCR</th><th scope="col">Lowest DSCR</th><th scope="col">Result</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={`${r.id}${r.by}`}><th scope="row">{name(r)}</th>
        <td class="num">{r.average === undefined ? '—' : ratio(r.average, c.target.average)}</td><td class="num">{r.minimum ? ratio(r.minimum.dscr, c.target.minimum) : '—'}</td><td>{MARK(r.meets)}</td></tr>)}</tbody>
    </table></div></div></details>;
}

const START = DEFAULTS.assumptions.find((d) => d.id === 'target')!.value as { average: number; minimum: number };
/** The two benchmarks as the cockpit's steppers hold them: only those moved off the starting values. */
const benchText = (s: State): BenchmarkText => ({ ...(Number(s.target.average) === START.average ? {} : { average: s.target.average }), ...(Number(s.target.minimum) === START.minimum ? {} : { lowest: s.target.minimum }) });

/** An arrangement being tried: the answers it would write, and whether both benchmarks are met. */
export interface DscrTrial { s: State; ok: boolean; checks: CheckRow[] }
export interface CockpitProps {
  s: State; update: (f: (s: State) => State) => void;
  put: (s: State, changes: Moved[]) => void; used: Moved[];
  gated: boolean; mend: boolean; asks?: CockpitAdapter['asks']; why?: ComponentChildren;
  /** The answers as the sliders would leave them while they hold changes, for the notepad; nothing once they do not. */
  onTrial?: (t: DscrTrial | undefined) => void;
}

/** A proprietor's or a firm's drawings at nil: the most a bank deducts first, asked on the spot. */
function NoDrawings({ onSet }: { onSet: (t: string) => void }) {
  const [t, setT] = useState(''), n = amountOf(t), bad = !!t.trim() && !(n !== undefined && n > 0);
  return <div class="cock-callout" data-testid="dscr-no-drawings" role="note">
    <p><span aria-hidden="true">⚠ </span>{D.noDrawings}</p>
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim() && !bad) onSet(tidyAmount(t)); }}>
      <label><span>{D.drawingsBox}</span><span>₹<input id="fld-desk-drawings" class="num" type="text" inputMode="decimal" autoComplete="off" value={t} aria-invalid={bad || undefined}
        onInput={(e) => setT((e.currentTarget as HTMLInputElement).value)} /></span></label>
      <button type="submit" class={BUTTON}>{D.drawingsSet}</button>
    </form>
    {bad && <p role="alert" class="text-bad">{W.drawings.need}</p>}
  </div>;
}

export function Cockpit({ s, update, put, used, gated, mend, asks, why, onTrial }: CockpitProps) {
  const key = useMemo(() => figuresOf(s), [s]), fig = key + JSON.stringify(s.target), c = useMemo(() => dscrCaseOf(s), [fig]);
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the plan.
  const [arr, setArr] = useState<{ on: string; a: DscrSeat }>({ on: '', a: PLANNED }), [locks, setLocks] = useState<DscrLock[]>([]), [picked, setPicked] = useState<string>();
  const a = arr.on === key ? arr.a : PLANNED, set = (n: DscrSeat) => setArr({ on: key, a: c ? trim(c, n) : PLANNED });
  const moved = Object.keys(a).length > 0, run = useMemo(() => (c ? runSeat(c, a) : undefined), [c, a]);
  const read = (r: ReturnType<typeof runSeat>): CheckRow[] => (c && r ? targetRows(r.statement, c.target, r.c).map((k) => { const d = k.id === 'average' ? START.average : START.minimum, at = k.id === 'average' ? c.target.average : c.target.minimum;
    return at === d ? k : { ...k, byDefault: d.toFixed(2), looser: (at ?? d) < d }; }) : []);
  const checks = useMemo(() => read(run), [c, run]), before = useMemo(() => (c ? read(runSeat(c)) : []), [c]);
  const [rested, setRested] = useState<{ on: DscrSeat; of?: DscrCase; room?: DscrFragility; stress: DscrStress[] }>();
  useEffect(() => { if (!c) return; const t = setTimeout(() => setRested({ on: a, of: c, room: dscrFragilityOf(c, a), stress: dscrStress(c, a) }), 180); return () => clearTimeout(t); }, [a, c]);

  const drawn = drawsOut(s) && s.source === 'plan', locked = KEEPS.filter((k) => locks.includes(k.id) && (k.id !== 'drawings' || drawn)), lockedAt = locked.map((k) => k.id).join();
  const ask = useMemo<StanceFor | undefined>(() => (c ? { c, ask: { locked: locked.flatMap((k) => [...k.holds]) } } : undefined), [c, lockedAt]), st = useStances(ask);
  const tried = useMemo(() => (moved ? applyDscrSeat(s, a) : undefined), [a, fig]), moves = useMemo(() => (c ? movesOf(c, a) : []), [a, c]), effects = useMemo(() => (c && moved ? effectsOf(c, a) : []), [a, c]);
  const ok = checks.length > 0 && checks.every((k) => k.verdict === 'meets');
  // The notepad follows a slider a beat behind it, and lets go at once.
  useEffect(() => { if (!tried || !run) { onTrial?.(undefined); return; } const t = setTimeout(() => onTrial?.({ s: tried.s, ok, checks }), 90); return () => clearTimeout(t); }, [tried, run]);
  useEffect(() => () => onTrial?.(undefined), []);
  // What was used keeps what it moved in the statement beside it, as it read on the sliders.
  const [kept, setKept] = useState<{ of: Moved[]; effects: Moved[] }>();
  const cards = useMemo(() => (c ? Object.fromEntries(Object.entries(st.seats).map(([k, f]) => [k, { works: f.works, meets: f.meets, asIs: f.asIs, ...factsOf(c, f.asIs ? PLANNED : f.seat) }])) : {}), [c, st.seats]);
  const diagnosis = useMemo(() => (c && !moved ? diagnosisOf(s, c) : undefined), [c, moved]);
  if (!c || !run) return null;

  const held = new Set<string>(locked.flatMap((k) => [...k.holds])), levers = leversOf(c, drawn, a, held, (k) => set({ ...a, ...k }));
  const vs = s.versions ?? [], here = vs.find((v) => sameSeat(trim(c, v.seat), a)), on = (f?: StanceSeat) => !!f && !f.asIs && moved && sameSeat(trim(c, f.seat), a), both = STANCES.filter((d) => on(st.seats[d.id])), stance = both.find((d) => d.id === picked) ?? both[0];
  const own = benchText(s), missing = checks.filter((k) => k.verdict === 'misses').length, waiting = checks.filter((k) => k.verdict === 'wait').length, room = rested?.on === a && rested.of === c ? rested : undefined;

  const officer: CockpitAdapter = {
    pre: 'dscr', id: mend ? 'make-it-work' : 'fine-tune', title: mend ? 'Make it work' : 'Fine-tune', paper: 'DSCR statement', mend, gated, ok, count: verdictWords('benchmark', checks.length - waiting, missing, waiting), why,
    versions: { list: vs, most: VERSIONS_MOST, nameMost: VERSION_NAME_MOST, here, planned: !moved, suggest: stance?.label, onPlanned: () => set(PLANNED),
      onOpen: (v) => { const n = trim(c, (v as DscrVersion).seat); setLocks(locks.filter((l) => !KEEPS.find((k) => k.id === l)!.holds.some((h) => h in n))); set(n); },
      // Pinned with every slider's own figure, so it reads the same after an answer moves.
      make: (name) => ({ id: `v${Date.now().toString(36)}`, name, seat: { ...seatRead(c), ...a } }) as DscrVersion,
      onList: (f) => update((t) => { const l = f(t.versions ?? []) as DscrVersion[]; return { ...t, versions: l.length ? l : undefined }; }),
      compare: () => <Compare c={c} vs={vs} seat={!moved || here ? undefined : a} /> },
    diagnosis,
    // Drawings at nil lift every figure under them (UX-99.7): said over the arrangements, with the box that puts it right.
    callout: drawn && !(a.drawings ?? seatRead(c).drawings) ? <NoDrawings onSet={(t) => update((x) => ({ ...x, drawings: t }))} /> : undefined,
    stances: st.waits ? undefined : { words: WORDS, found: cards, done: st.done, now: stance?.id, moved,
      onPick: (id) => { const f = st.seats[id]; setPicked(id); if (f) set(f.asIs ? PLANNED : f.seat); },
      keeps: KEEPS.map((k) => ({ id: k.id, name: k.name, levers: [...k.levers], on: locks.includes(k.id),
        toggle: () => { if (!locks.includes(k.id)) set(without(a, k.holds)); setLocks(locks.includes(k.id) ? locks.filter((l) => l !== k.id) : [...locks, k.id]); } })) },
    asks,
    levers: [{ id: 'borrower', name: 'Yours to change', levers }],
    moved, onBack: () => set(PLANNED), onUse: () => { const n = applyDscrSeat(s, a); set(PLANNED); setKept({ of: n.changes, effects }); put(n.s, n.changes); },
    ...(moved ? { changes: moves, effects } : { changes: used, effects: kept?.of === used ? kept.effects : undefined }),
    checks, before, benchmarks: { fields: [...(c.target.average === undefined ? [] : [fieldOf('average', 'average DSCR', 'least', START.average, own)]), ...(c.target.minimum === undefined ? [] : [fieldOf('lowest', 'lowest DSCR', 'least', START.minimum, own)])], set: own,
      onSet: (n) => update((t) => ({ ...t, target: { average: n?.average ?? START.average.toFixed(2), minimum: n?.lowest ?? START.minimum.toFixed(2) } })) },
    cushion: { waiting: !room, cells: cushionCells(room?.room) },
    ways: <Methods c={c} a={a} held={held.has('style')} put={(k) => set({ ...a, ...k })} />,
    more: <Stress rows={room?.stress ?? rested?.stress ?? []} c={c} />,
    foot: <details class="cock-fold" data-testid="dscr-limits">
      <summary><span>Limits on the sliders</span></summary>
      <div class="cock-fold-in"><p class={`${HINT} ${STATE}`}>{`Loan from ${DATA.caps.loanLeastPct}% to ${DATA.caps.loanMostPct}% of the amount entered. Tenure up to ${termWords(MOST.tenureMost)} and moratorium up to ${MOST.moratoriumMost} months, or as entered if longer, with at least ${SHORTEST} months of instalments. Rate from the RBI repo rate of ${REPO.pct.toFixed(2)}%. An arrangement never raises the profit by more than ${MOST.profitPct}% or lowers the drawings by more than ${MOST.drawingsPct}%.`}</p></div>
    </details>,
  };
  return <CockpitDesk {...officer} />;
}

/** The versions side by side: the loan, its tenure and instalment, how far the profit can fall and both ratios, each the engine's own run. */
function Compare({ c, vs, seat }: { c: DscrCase; vs: DscrVersion[]; seat?: DscrSeat }) {
  const cols = useMemo(() => [{ id: 'planned', name: 'As planned', at: PLANNED }, ...vs.map((v) => ({ id: v.id, name: v.name, at: trim(c, v.seat) })), ...(seat ? [{ id: 'now', name: 'On the sliders', at: seat }] : [])]
    .map((k) => { const run = runSeat(c, k.at), way = dscrMethods(c, k.at).find((m) => m.style === (k.at.style ?? c.loan.style)); return { ...k, checks: run && targetRows(run.statement, c.target, run.c), full: { ...seatRead(c), ...k.at }, way }; }), [c, JSON.stringify([vs, seat])]);
  const [rooms, setRooms] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const next = (i: number) => { const k = cols[i]; if (!live || !k) return; const f = dscrFragilityOf(c, k.at); setRooms((r) => ({ ...r, [k.id]: cushionCells(f)[0].text ?? '—' })); setTimeout(() => next(i + 1), 20); };
    setRooms({}); const t = setTimeout(() => next(0), 60);
    return () => { live = false; clearTimeout(t); };
  }, [cols]);
  return <CompareTable pre="dscr" cols={cols} rows={[
    { id: 'amount', label: 'Loan (₹)', cell: (k) => inr(k.full.amount) },
    { id: 'tenure', label: 'Tenure (months)', cell: (k) => String(k.full.tenure) },
    { id: 'first', label: 'First instalment (₹)', cell: (k) => (k.way ? inr(Math.round(k.way.first)) : '—') },
    { id: 'interest', label: 'Total interest (₹)', cell: (k) => (k.way ? inr(Math.round(k.way.interest)) : '—') },
    { id: 'room', label: 'Fall in profit allowed', cell: (k) => rooms[k.id] ?? '…' },
  ]} />;
}
