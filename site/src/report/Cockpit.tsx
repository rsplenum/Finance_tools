/**
 * The cockpit (REPORT37-W4, PR-24 to PR-28): one place to tune the plan. The versions pinned over it, the three stances, the
 * sliders, every ratio with its benchmark to step, how much each figure can slip, and the ways to repay: while the project
 * is not viable only what mends it shows (UX-96.1), and the rest comes in the moment the sliders meet every benchmark. All on one
 * arrangement (`arrange.ts`), so a tap anywhere shows in all of them, and nothing reaches the report until it is used.
 * Every figure is the engine's, in words from the model; the page works out none.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { LENDER } from '../../../engine/lender';
import { AS_TYPED, type LeverId, type Levers } from '../../../engine/plan';
import { fragilityOf, roomTones, type Fragility } from '../../../engine/officer';
import { lockedMoves, type LockId } from '../../../engine/mend';
import { Desk, type DeskLever } from '../MakeItWork';
import { RATIO_SHORT, benchmarkFields, levelsOf, partNote, withBenchmark, type CheckRow } from '../board-model';
import { BUTTON, FILLED, HINT, STATE, TextField, Tick, keepYears } from '../fields';
import { misread } from '../words';
import { STRESS_START, STRESS_TOP, amountOf, boardOf, broughtText, inputOf, planOf, repaymentView, stressOf, tidyAmount, trialOf, type PlanChange, type PlanView, type ReportPreview, type ReportState, type Stress } from './model';
import { PLANNED, VERSIONS_MOST, VERSION_NAME_MOST, figureText, isAt, ofStance, ofVersion, seatOf, versionOf, type Arranged, type Version } from './arrange';
import { LOCK_LEVERS } from './Mend';
import { STANCES, useStances, type StanceFor, type StanceSeat } from './stances';
import { W } from './words';
import './cockpit.css';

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
  put: (at: ReportState, changes: PlanChange[]) => void; used: PlanChange[]; undo: () => void; keep: () => void;
  locks: LockId[]; setLocks: (l: LockId[]) => void;
  /** Why the plan misses, over the controls; the ways that mend it alone, under them. */
  why?: ComponentChildren; alone?: ComponentChildren;
  /** The first full year loses money before the loan: its own ways lead, and no stance is offered. */
  loss?: boolean;
  /** A benchmark is missed or the cash runs out: the cockpit is Make it work, else fine-tuning. */
  mend: boolean;
  /** The project in the report is not viable yet (`standsOf`): only why, the fixes, the sliders and the benchmarks show. */
  gated: boolean;
  collateral: (c: CheckRow) => ComponentChildren;
}

export function Cockpit({ s, p, update, put, used, undo, keep, locks, setLocks, why, alone, loss, mend, gated, collateral }: CockpitProps) {
  const key = useMemo(() => figuresOf(s), [s]), marks = JSON.stringify([s.benchmarks, s.promotersMost]), fig = key + marks;
  // The arrangement stands only on the figures it was made on: change an answer, and the cockpit is back at the plan.
  const [arr, setArr] = useState<{ on: string; a: Arranged }>({ on: '', a: PLANNED });
  const a = arr.on === key ? arr.a : PLANNED, set = (n: Arranged) => setArr({ on: key, a: n });
  const seat = useMemo(() => seatOf(s, a), [fig, a]);
  const plan = useMemo<PlanView | undefined>(() => planOf(seat.base, Object.fromEntries(Object.entries(a.lv).filter(([, n]) => n))) ?? planOf(s), [fig, a.over]);
  // A lower limit on the promoters' money brings the sliders within it.
  useEffect(() => { if (plan && a !== PLANNED) set({ over: a.over, lv: plan.levers }); }, [s.promotersMost]);
  const b = useMemo(() => (plan ? boardOf(plan, a.lv) : undefined), [plan, a]);
  const moved = seat.changes.length > 0, trial = useMemo(() => (moved ? trialOf(s, seat.s) : undefined), [fig, seat]);
  const ic = moved ? trial?.iscr : p.readings?.iscr;

  // The slower readings (the cushion's search, the ways to repay) follow once the sliders rest.
  const [rested, setRested] = useState<{ on: string; at: ReportState; room?: Fragility }>();
  useEffect(() => {
    const t = setTimeout(() => setRested({ on: fig + sayMoves(seat.changes), at: seat.s, room: fragilityOf(inputOf(seat.s), levelsOf(s.benchmarks)) }), 180);
    return () => clearTimeout(t);
  }, [seat]);
  const at = rested?.at ?? seat.s;

  const most = amountOf(s.promotersMost), ask = useMemo<StanceFor | undefined>(() => (loss ? undefined : {
    x: inputOf(s), levels: levelsOf(s.benchmarks), ...(most !== undefined && most >= 0 ? { promotersMost: most } : {}), locked: lockedMoves(locks) }), [fig, locks, loss]);
  const st = useStances(ask);

  if (!plan || !b) return null;
  const heldLevers = new Set(locks.flatMap((l) => LOCK_LEVERS[l]));
  const move = (id: LeverId, n: number) => set({ over: a.over, lv: { ...a.lv, [id]: n } as Levers });
  const group = (by: 'borrower' | 'lender') => plan.cards.filter((c) => c.by === by && !heldLevers.has(c.id)).map((c): DeskLever => ({ id: c.id, head: c.head, short: NAME[c.id],
    m: b.moves[c.id], value: a.lv[c.id], set: (n) => move(c.id, n), down: DOWN.has(c.id), step: MONEY.has(c.id) ? 1000 : 1 }));
  // Own money (Rahul, UX-43d.1): the promoters' money up, the term loan down by as much: one lever under two knobs.
  const yours = group('borrower'), tl = yours.findIndex((x) => x.id === 'promoters');
  if (tl >= 0) yours.splice(tl, 0, { ...yours[tl], id: 'own', head: 'Higher promoters’ contribution, the term loan lower by the same amount', short: 'Own capital', m: b.own, down: false });
  const theirs = group('lender');
  const use = () => { const n = seatOf(s, a); put(n.s, n.changes); };
  const ok = b.works && !b.cash, whole = !gated || ok;

  return <section id={mend ? 'make-it-work' : 'fine-tune'} data-testid="rep-cockpit" aria-labelledby="rep-cockpit-h" class="cockpit">
    <h3 id="rep-cockpit-h" tabIndex={-1} class={mend ? 'text-sub text-ink' : 'sr-only'}>{mend ? W.work : W.tune}</h3>
    {gated && loss && p.operating && <p data-testid="rep-why-line" class="cock-reason">{p.operating.brief ?? p.operating.line}</p>}
    {gated && !loss && <Needed checks={b.checks ?? []} open />}
    {why && <details class="cock-fold cock-why" data-testid="rep-why"><summary><span>Shortfall, year by year</span></summary><div class="cock-fold-in">{why}</div></details>}
    {loss && alone}
    {(!gated || !!s.versions?.length) && <Versions s={s} a={a} seat={seat.s} moved={moved} update={update} set={set} name={STANCES.find((d) => { const x = st.seats[d.id]; return x && !x.asIs && moved && sayMoves(seatOf(s, ofStance(s, x.on)).changes) === sayMoves(seat.changes); })?.label} />}
    {!loss && !st.waits && <Stances s={s} st={st} at={moved ? sayMoves(seat.changes) : ''} set={set} locks={locks} setLocks={setLocks} />}
    <div class="cock-desk">{yours.length + theirs.length > 0 && <Desk testid="rep-dock" head="Slide up for more, down for less."
      groups={[{ id: 'borrower', name: 'Yours to change', levers: yours }, { id: 'lender', name: 'Bank discretion', levers: theirs }]} />}</div>
    <div class="cock-act" data-testid="rep-act">
      <div aria-live="polite"><p data-testid="rep-plan-count" class={`cock-count ${ok ? 'text-good' : 'text-bad'}`}><span aria-hidden="true">{ok ? '✓' : '✗'}</span> {b.count}</p>
        {gated && ok && moved && <p data-testid="rep-plan-opens" class="cock-quiet">Use these changes to open the report.</p>}</div>
      <div class="cock-buttons">{moved ? <>
        <button type="button" data-testid="rep-plan-back" class={BUTTON} onClick={() => set(PLANNED)}>Back to my figures</button>
        <button type="button" data-testid="rep-plan-use" class={FILLED} onClick={use}>Use these changes</button>
      </> : used.length > 0 ? <>
        <button type="button" data-testid="rep-undo" class={BUTTON} onClick={undo}>Undo</button>
        <button type="button" data-testid="rep-keep" class={BUTTON} onClick={keep}>Keep these</button>
      </> : !gated && <p class="cock-quiet">Your report stays as it is until you use a change.</p>}</div>
    </div>
    <RatioGrid checks={b.checks ?? []} pre="rep" s={s} update={update} note={p.benchmarks} />
    {(moved || used.length > 0) && <div data-testid={moved ? 'rep-plan-steps' : 'rep-used'} role={moved ? undefined : 'status'} class="cock-moves">
      <p class="font-medium text-ink">{moved ? 'Changes' : 'Now in your report'}</p>
      <dl>{(moved ? seat.changes : used).map((c) => <div key={c.key}>
        {c.text ? <dt class="cock-whole">{c.text}</dt> : <><dt>{c.label}</dt><dd class="num"><span class="text-ink-muted">{figureText(c.key, c.was)}</span> <span aria-label="to">→</span> <b>{figureText(c.key, c.now)}</b></dd></>}
      </div>)}</dl>
      {trial && <p data-testid="rep-plan-promoters" class={`mt-2 text-sm ${trial.over ? 'font-medium text-bad' : 'text-ink'}`}>{trial.promoters}</p>}
    </div>}
    <div class="cock-notes">
      {(b.checks ?? []).filter((c) => c.id === 'securityCover').map((c) => <div key={c.id}>{collateral(c)}</div>)}
      {ic && whole && <p data-testid="rep-iscr">{keepYears(`${ic.label}: ${ic.average} on average, ${ic.lowest} in the lowest year, ${ic.lowestYear}. ${LENDER.iscr.level}.`)}</p>}
      {partNote(b.checks ?? []) && <p data-testid="rep-part-note">{partNote(b.checks ?? [])}</p>}
    </div>
    {!(gated && !loss) && <Needed checks={b.checks ?? []} />}
    {whole && <div class="cock-more">
      <Cushion room={rested?.room} works={ok} waiting={!rested} />
      <StressDrawer s={at} on={rested?.on ?? ''} />
      <Repay s={at} mine={s} on={rested?.on ?? ''} a={a} set={set} />
    </div>}
    {!loss && alone}
    <details class="cock-fold" data-testid="rep-limits">
      <summary><span>Limits on the sliders</span></summary>
      <div class="cock-fold-in">
        <TextField id="fld-promotersMost" label="Maximum promoters’ contribution, if known" hint={W.most}
          unit="₹" inputMode="decimal" value={s.promotersMost} tidy={tidyAmount} invalid={bad(s.promotersMost)}
          said={bad(s.promotersMost) ? misread.amount('the maximum promoters’ contribution', '10,00,000 or 10 L') : undefined} onCommit={(promotersMost) => update((x) => ({ ...x, promotersMost }))} />
        <p data-testid="rep-plan-limits" class={HINT}>{plan.limits}{plan.atLimit ? ` ${plan.atLimit}` : ''}</p>
        {plan.mudraShort && <p data-testid="rep-mudra-short" class={`mt-2 ${STATE} text-warn`}>{plan.mudraShort}</p>}
      </div>
    </details>
  </section>;
}

/** The versions pinned over the sliders (PR-28): a tap goes to one, its name is typed where it stands, and any two or more
 * are read side by side. */
function Versions({ s, a, seat, moved, update, set, name }: { s: ReportState; a: Arranged; seat: ReportState; moved: boolean; update: Update; set: (a: Arranged) => void; name?: string }) {
  const vs = s.versions ?? [], here = vs.find((v) => isAt(seat, v));
  const [gone, setGone] = useState<{ v: Version; i: number }>(), [open, setOpen] = useState(false);
  const keepAt = (f: (l: Version[]) => Version[]) => update((x) => { const l = f(x.versions ?? []); return { ...x, versions: l.length ? l : undefined }; });
  const pin = () => {
    const taken = new Set(vs.map((v) => v.name)), free = (t: string) => (taken.has(t) ? undefined : t);
    const n = (name && free(name)) ?? [1, 2, 3, 4, 5].map((k) => `Version ${k}`).find((t) => free(t)) ?? 'Version';
    setGone(undefined); keepAt((l) => [...l, versionOf(s, a, `v${Date.now().toString(36)}`, n)]);
  };
  const drop = (v: Version) => { setGone({ v, i: vs.indexOf(v) }); keepAt((l) => l.filter((x) => x.id !== v.id)); };
  return <div class="cock-versions" data-testid="rep-versions">
    <div class="cock-pins" role="group" aria-label="Versions of the plan">
      <button type="button" data-testid="rep-pin-planned" class="cock-pin" aria-pressed={!moved} onClick={() => set(PLANNED)}>As planned</button>
      {vs.map((v) => (v === here ? <span key={v.id} data-testid={`rep-pin-${v.id}`} class="cock-pin" data-here>
        <PinName v={v} rename={(t) => keepAt((l) => l.map((x) => (x.id === v.id ? { ...x, name: t } : x)))} />
        <button type="button" class="cock-x" aria-label={`Delete ${v.name}`} onClick={() => drop(v)}>×</button>
      </span> : <button key={v.id} type="button" data-testid={`rep-pin-${v.id}`} class="cock-pin" aria-pressed={false} onClick={() => set(ofVersion(s, v))}>{v.name}</button>))}
      {vs.length < VERSIONS_MOST && !here && <button type="button" data-testid="rep-pin-add" class="cock-pin" data-add onClick={pin}>+ Pin version</button>}
      {vs.length > 0 && <button type="button" data-testid="rep-compare" class="cock-pin" data-add aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close comparison' : 'Compare'}</button>}
    </div>
    {gone && <p role="status" class="cock-gone"><span>Deleted {gone.v.name}.</span> <button type="button" class={BUTTON} onClick={() => { keepAt((l) => [...l.slice(0, gone.i), gone.v, ...l.slice(gone.i)]); setGone(undefined); }}>Undo</button></p>}
    {open && vs.length > 0 && <Compare s={s} vs={vs} seat={!moved || here ? undefined : seat} />}
  </div>;
}

/** A pinned version's name, typed where it stands; left blank, it keeps the one it had. */
function PinName({ v, rename }: { v: Version; rename: (t: string) => void }) {
  const [t, setT] = useState(v.name);
  useEffect(() => setT(v.name), [v.name]);
  const done = () => { const n = t.trim(); if (n && n !== v.name) rename(n); else setT(v.name); };
  return <input data-testid="rep-pin-name" class="cock-name" aria-label="Name of this version" value={t} maxLength={VERSION_NAME_MOST} size={Math.max(4, t.length)}
    onInput={(e) => setT(e.currentTarget.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setT(v.name); requestAnimationFrame(() => (e.target as HTMLElement).blur()); } }} />;
}

/** The versions side by side: the loan, the promoters' money, how far sales can fall and every ratio, each the engine's own run. */
function Compare({ s, vs, seat }: { s: ReportState; vs: Version[]; seat?: ReportState }) {
  const cols = useMemo(() => [{ id: 'planned', name: 'As planned', at: s }, ...vs.map((v) => ({ id: v.id, name: v.name, at: seatOf(s, ofVersion(s, v)).s })), ...(seat ? [{ id: 'now', name: 'On the sliders', at: seat }] : [])]
    .map((c) => { const pl = planOf(c.at), bd = pl && boardOf(pl, AS_TYPED); return { ...c, pl, bd }; }), [figuresOf(s), JSON.stringify([s.benchmarks, vs]), seat]);
  // How far sales can fall is a search of its own, so each column's comes after the table has drawn.
  const [rooms, setRooms] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    let live = true;
    const next = (i: number) => { const c = cols[i]; if (!live || !c) return; setRooms((r) => ({ ...r, [c.id]: fragilityOf(inputOf(c.at), levelsOf(s.benchmarks))?.salesPct })); setTimeout(() => next(i + 1), 20); };
    setRooms({}); const t = setTimeout(() => next(0), 60);
    return () => { live = false; clearTimeout(t); };
  }, [cols]);
  const row = (id: string, label: string, cell: (c: (typeof cols)[number]) => ComponentChildren) => <tr key={id}><th scope="row">{label}</th>{cols.map((c) => <td key={c.id} class="num">{cell(c)}</td>)}</tr>;
  return <div class="cock-compare" data-testid="rep-compare-table" tabIndex={0} role="region" aria-label="Versions side by side">
    <table><thead><tr><th scope="col"><span class="sr-only">Figure</span></th>{cols.map((c) => <th key={c.id} scope="col">{c.name}</th>)}</tr></thead>
      <tbody>
        {row('loan', 'Term loan (₹)', (c) => figureText('loan.amount', c.at.loan.amount).replace('₹', ''))}
        {row('own', 'Promoters’ contribution (₹)', (c) => broughtText(c.at) ?? '—')}
        {row('room', 'Sales can fall', (c) => (c.id in rooms ? (rooms[c.id] === undefined ? '—' : `${rooms[c.id]}%`) : '…'))}
        {(cols[0].bd?.checks ?? []).map((k) => row(k.id, RATIO_SHORT[k.id] ?? k.label, (c) => { const x = c.bd?.checks?.find((q) => q.id === k.id), [sign, said, ink] = markOf(x); return <span class={ink}><span class="sr-only">{said}: </span>{x?.value ?? '—'} <span aria-hidden="true">{sign}</span></span>; }))}
      </tbody></table>
  </div>;
}

/** The three stances (PR-25): a tap sets the sliders; what a side is kept out of them is said under them, once. */
function Stances({ s, st, at, set, locks, setLocks }: { s: ReportState; st: ReturnType<typeof useStances>; at: string; set: (a: Arranged) => void; locks: LockId[]; setLocks: (l: LockId[]) => void }) {
  const on = (x: StanceSeat | undefined) => !!x && !x.asIs && !!at && sayMoves(seatOf(s, ofStance(s, x.on)).changes) === at;
  const now = STANCES.find((d) => on(st.seats[d.id])), seat = now && st.seats[now.id], pct = (n: number) => String(+n.toFixed(1));
  const cards = STANCES.map((d) => { const x = st.seats[d.id];
    return { ...d, x, on: on(x), sub: !x ? (st.done ? 'No plan found' : 'Working it out…') : x.asIs && x.works ? 'Already met' : !x.meets ? 'Out of reach' : !x.works ? 'Meets as planned only' : d.shock ? `Meets with sales ${Math.abs(d.shock)}% lower` : 'Bare minimum' }; });
  // A stance the plan already holds moves nothing: the tap says so, or it would look dead.
  const [tap, setTap] = useState<string>(), same = !at && tap ? st.seats[tap as keyof typeof st.seats] : undefined;
  const said = same?.asIs && same.works ? 'Your plan already meets this, so nothing changes.' : !now || !seat ? undefined : !seat.meets ? 'The closest arrangement found still misses a benchmark.' : !seat.works ? `Meets every benchmark as planned, but misses one with ${now.test}.` : now.says;
  const thin = now && !now.shock && seat?.room?.salesPct !== undefined ? seat.room.salesPct < 0.05 ? 'Fragile: with any fall in sales or rise in costs, a benchmark is missed.' : `Fragile: a benchmark is missed once sales fall by more than ${pct(seat.room.salesPct)}%${seat.room.costsPct !== undefined ? ` or costs rise by more than ${pct(seat.room.costsPct)}%` : ''}.` : undefined;
  return <div class="cock-stances" data-testid="rep-stances">
    <div class="cock-cards" role="group" aria-label="Ways to meet the benchmarks">
      {cards.map((c) => <button key={c.id} type="button" data-testid={`rep-stance-${c.id}`} class="cock-card" aria-pressed={c.on} disabled={!c.x} data-state={!c.x ? 'wait' : c.x.works ? 'works' : 'short'}
        onClick={() => { if (!c.x) return; setTap(c.id); set(c.x.asIs ? PLANNED : ofStance(s, c.x.on)); }}><b>{c.label}</b><span>{c.sub}</span></button>)}
    </div>
    <p class="cock-said" aria-live="polite" data-testid="rep-stance-says">{said ?? 'Choose one to set the sliders.'}{thin && <span class="text-warn"> {thin}</span>}</p>
    <div class="cock-keep" role="group" aria-label="Keep as entered"><span aria-hidden="true">Keep as entered</span>
      {(Object.keys(KEEP) as LockId[]).map((l) => <button key={l} type="button" data-testid={`rep-lock-${l}`} aria-pressed={locks.includes(l)} class="cock-chip"
        onClick={() => setLocks(locks.includes(l) ? locks.filter((x) => x !== l) : [...locks, l])}>{locks.includes(l) && <Tick />}{KEEP[l]}</button>)}
    </div>
  </div>;
}

const markOf = (c?: CheckRow): [sign: string, said: string, ink: string] => (!c || c.verdict === 'wait' ? ['', 'Not worked out yet', 'text-ink-muted'] : c.verdict === 'meets' ? ['✓', 'Meets', 'text-good'] : c.near ? ['≈', 'Near', 'text-warn'] : ['✗', 'Misses', 'text-bad']);
const num = (level: string) => Number(level.split(' ')[0]);

/** Every ratio at the sliders with its benchmark on the same line (PR-26, UX-96.7): − and + step the benchmark, or type it; each bank sets
 * its own. `s` left out, the benchmarks are read only (the stress drawer). */
function RatioGrid({ checks, pre, s, update, note }: { checks: CheckRow[]; pre: string; s?: ReportState; update?: Update; note?: string }) {
  const fields = benchmarkFields('fresh', s?.benchmarks), edited = !!s?.benchmarks && Object.keys(s.benchmarks).length > 0;
  if (!checks.length) return null;
  return <div class="cock-ratios" data-testid={s ? 'rep-checks' : `${pre}-checks`}>
    <ul class="cock-grid">{checks.map((c) => {
      const [sign, said, ink] = markOf(c), f = fields.find((x) => x.id === c.id), def = Number(f?.byDefault), step = def >= 3 ? 0.25 : 0.05, now = num(c.level);
      const to = (t: string) => { const n = Number(t); update?.((x) => ({ ...x, benchmarks: withBenchmark(x.benchmarks, c.id, t.trim() && Math.abs(n - def) < 1e-9 ? '' : t) })); };
      const by = (k: number) => to(Math.max(step, Math.round((now + k * step) / step) * step).toFixed(2));
      const name = RATIO_SHORT[c.id] ?? c.label, sym = c.at === 'most' ? '≤' : '≥';
      return <li key={c.id} data-testid={s ? `rep-check-${c.id}` : `${pre}-plan-chip-${c.id}`} data-verdict={c.verdict} data-near={c.near || undefined}>
        <span class="cock-ratio">{name}</span>
        <span class={`cock-value num ${ink}`}><span class="sr-only">{said}: </span>{c.value ?? '—'}<span aria-hidden="true">{sign}</span></span>
        {s && f ? <span class="cock-step" data-own={c.byDefault !== undefined || undefined}>
          <button type="button" aria-label={`Lower the benchmark for ${name}`} onClick={() => by(-1)}>−</button>
          <label><span aria-hidden="true">{sym}</span><span class="sr-only">Benchmark for {name}, {c.at === 'most' ? 'at most' : 'at least'}</span>
            <StepBox id={`fld-bm-${c.id}`} value={f.error ? f.value : now.toFixed(2)} bad={!!f.error} commit={to} /></label>
          <button type="button" aria-label={`Raise the benchmark for ${name}`} onClick={() => by(1)}>+</button>
        </span> : <span class="cock-level num">{sym} {now.toFixed(2)}</span>}
      </li>;
    })}</ul>
    {fields.some((f) => f.error) && <p role="alert" class="mt-2 text-sm text-bad">{fields.find((f) => f.error)?.error}</p>}
    {edited && <p class="cock-own"><span data-testid="rep-benchmarks-note">{note ?? 'Your benchmarks, in place of the defaults.'}</span> <button type="button" data-testid="rep-benchmarks-reset" class={BUTTON} onClick={() => update?.((t) => ({ ...t, benchmarks: undefined }))}>Reset</button></p>}
  </div>;
}

function StepBox({ id, value, bad: wrong, commit }: { id: string; value: string; bad: boolean; commit: (t: string) => void }) {
  const [t, setT] = useState(value);
  useEffect(() => setT(value), [value]);
  return <input id={id} class="num" inputMode="decimal" value={t} aria-invalid={wrong || undefined} onInput={(e) => setT(e.currentTarget.value)} onFocus={(e) => e.currentTarget.select()}
    onBlur={() => t !== value && commit(t)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

/** The shortfall of each miss in its worst year, in rupees: closed, since the grid already says which. */
function Needed({ checks, open }: { checks: CheckRow[]; open?: boolean }) {
  const rows = checks.filter((c) => c.verdict === 'misses' && c.short);
  if (!rows.length) return null;
  return <details class="cock-fold" data-testid="rep-needed" open={open}><summary><span>Shortfall against each benchmark</span></summary>
    <ul class="cock-fold-in space-y-1 text-sm">{rows.map((c) => <li key={c.id} data-testid={`rep-short-${c.id}`}><span class="font-medium text-ink">{RATIO_SHORT[c.id] ?? c.label}</span> <span class="text-ink-muted">{keepYears(c.short ?? '')}</span></li>)}</ul></details>;
}

/** How far each figure can slip, one at a time, before a benchmark is missed (PR-24, PR-27); a thin one says so. */
function Cushion({ room, works, waiting }: { room?: Fragility; works: boolean; waiting: boolean }) {
  const tone = room ? roomTones(room) : {}, two = (n: number) => String(+n.toFixed(2));
  const cells = [
    { id: 'sales' as const, name: 'Sales drop', v: room?.salesPct, text: (n: number) => (n ? `−${two(n)}%` : '0%') },
    { id: 'costs' as const, name: 'Cost rise', v: room?.costsPct, text: (n: number) => `${room?.costsCapped ? 'over ' : ''}${n ? '+' : ''}${two(n)}%` },
    { id: 'rate' as const, name: 'ROI rise', v: room?.ratePoints, text: (n: number) => `${room?.rateCapped ? 'over ' : ''}${n ? '+' : ''}${two(n)}%` }];
  const open = works && !!room;
  if (!open && !waiting) return <p class="cock-cushion cock-none" data-testid="rep-cushion">Sensitivity shows here once every benchmark is met and the cash does not run out.</p>;
  return <section class="cock-cushion" data-testid="rep-cushion" aria-labelledby="rep-cushion-h">
    <h4 id="rep-cushion-h">Sensitivity: largest change before a benchmark is missed</h4>
    <dl>{cells.map((c) => { const t = open ? tone[c.id] : undefined; return <div key={c.id} data-testid={`rep-room-${c.id}`} data-tone={t}>
      <dt>{c.name}</dt><dd class="num">{open && c.v !== undefined ? c.text(c.v) : '…'}{t && t !== 'fine' && <small>{t === 'thin' ? 'Very low' : 'Low'}</small>}</dd>
    </div>; })}</dl>
  </section>;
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
  return <section class="cock-repay" data-testid="rep-repayment" aria-labelledby="rep-repay-h">
    <h4 id="rep-repay-h">{W.ways}</h4>
    <div role="group" aria-labelledby="rep-repay-h" class="cock-ways">{v.rows.slice().sort((x, y) => Object.keys(WAY).indexOf(x.value) - Object.keys(WAY).indexOf(y.value)).map((r) => <button key={r.value} type="button"
      data-testid={`rep-way-${r.value}`} aria-pressed={r.value === picked} class="cock-way" onClick={() => pick(r.value)}>
      <b>{WAY[r.value] ?? r.label}</b> <span class="cock-pay num">{r.pay}</span> <span class="cock-int"><span class="num">{r.cost}</span> total interest</span> <span class={`cock-pass ${r.meets ? 'text-good' : 'text-bad'}`}>{!r.meets ? '✗ Misses' : r.proposed && v.rows.length > 1 ? '✓ Lowest interest' : '✓ Meets'}</span>
    </button>)}</div>
    {picked === 'stepped' && v.notes.map((n) => <p key={n} class={HINT}>{n}</p>)}
  </section>;
}
