/**
 * The project report on the Desk and Live Paper shell (PAPER1), a preview. The case is production's own `ReportState`
 * (through `adapter.ts`); every figure on the sheet is the live engine's, and the files are the live tool's own.
 * The controller is the reference demo's, typed, with the shell's strip and covers in place of its own.
 */
import { createRef, type ComponentChildren } from 'preact';
import { Desk, PaperShell, ScrollStrip, COVERS, flyCover, keep, paintCovers, whenLettered, type CoverSays } from '../../ui/paper-shell';
import type { CoverStyle, Trade } from '../../doc/cover-art';
import { Downloads } from '../../Downloads';
import { ExampleScope } from '../../LoadExample';
import { PayReturn, usePayReturn } from '../../PayReturn';
import { InAppNote } from '../../fields';
import { gateOn } from '../../pay';
import { priceLine, priceOf } from '../../../../engine/price';
import { RESUME } from '../../worked/Resume';
import { Scenarios } from '../../worked/Scenarios';
import { AskBand } from '../../report/AskBand';
import { WhatIf } from '../../report/CheckPage';
import { Misfits } from '../../report/Misfits';
import { OdopPick } from '../../report/OdopPick';
import { bandsByBox, confirmBand } from '../../report/limits';
import { fileName, reportDoc, type LevelView } from '../../report/document';
import { reportMisfitsOf, reportScenariosOf, type ReportState } from '../../report/model';
import { W } from '../../report/words';
import { SHARED } from '../../words';
import { DEFAULT_LEVEL } from '../../../../engine/report-compose';
import { carriedId } from '../../report/carry';
import { AG, keyOfBox, type Ans, type Chap, type F, type Repay, type Run, type RunTable, type Story, type StressRow, type Sum, type Way } from './adapter';
import { FIELD, HINT, LEVERS, LIST, MONTH, PARTS, PLAIN, RATIO, SAFE, TABS, TABS2, TITLE, UNIT, WAY, YES, base, heads, inr, lk, monthOut, out, padOf, plural, some, tidyIn, typed, whole,
  type ListDef, type Part, type U } from './shape';
import { Cause, Clients, EndNotes, StepNotes } from './live';
import { View } from './view';
import './report.css';

/** The kept answers' own key: `keep` stores it as `preview:report:v1`, apart from the live tool's draft. */
export const DRAFT = 'report:v1';
const STRIP = 150;

type Stage = 'ask' | 'end' | 'report';
type Kept = { id: number; name: string; a: Ans; worse: string };
/** What is kept on the device: production's own state, with the story and the cover in it, and where the walk stands. */
interface Snap { st: ReportState; s: number; q: number; seen: number; pro: boolean; stage: Stage; kept: { id: number; name: string; st: ReportState; worse: string }[] }
interface Core { a: Ans; s: number; q: number; seen: number; pro: boolean; stage: Stage; cover: CoverStyle | null; trade: string; story: Story; kept: Kept[]; worse: string }
interface St extends Core {
  open: boolean; ed: { id: string; t: string } | null; peek: string; card: F; tried: boolean; said: string; base: Ans | null; way: string;
  view: string; rise: boolean; fly: boolean; ready: boolean; r: Run | null; rf: F | null; most: number; w: Way[]; rp: Repay[]; ss: StressRow[]; lv: LevelView[]; wd: Chap[];
  room: ReturnType<typeof AG.room>; tab: string; tab2: string; more: boolean; open1: string; chap: string; moreQ: boolean;
  /** The worked example on screen, by its id; the reader's own case from before it; the kept draft, offered and not yet taken. */
  ex: string; own: Core | null; held: Snap | null;
}
type Evt = Event;
const val = (e: Evt) => (e.currentTarget as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
const FRESH = (): Core => ({ a: AG.blank(), s: 0, q: 0, seen: 0, pro: false, stage: 'ask', cover: null, trade: '', story: undefined, kept: [], worse: '' });
const BLANK = AG.bare(AG.blank()), BLANK_ST = () => AG.st(AG.blank());
const isBlank = (a: Ans) => AG.bare(a) === BLANK;
const coreOf = (k: Snap): Core | undefined => {
  const a = AG.restore(k.st);
  if (!a) return undefined;
  const kept = (Array.isArray(k.kept) ? k.kept : []).flatMap((x) => { const b = AG.restore(x.st); return b ? [{ id: x.id, name: String(x.name ?? ''), a: b, worse: String(x.worse ?? '') }] : []; });
  return { a, s: k.s | 0, q: k.q | 0, seen: k.seen | 0, pro: !!k.pro, stage: k.stage === 'ask' ? 'ask' : 'end', cover: k.st.cover?.style ?? null, trade: k.st.cover?.trade ?? '', story: k.st.story, kept, worse: '' };
};
const pickCore = (s: Core): Core => ({ a: s.a, s: s.s, q: s.q, seen: s.seen, pro: s.pro, stage: s.stage === 'report' ? 'end' : s.stage, cover: s.cover, trade: s.trade, story: s.story, kept: s.kept, worse: '' });
const same = (x: Ans, y: Ans) => x === y || AG.bare(x) === AG.bare(y);

// What the screen is handed, part by part.
type H = (e: Evt) => void;
interface Bits { v: string; focus: H; change: H; blur: () => void }
interface Cell { inp: boolean; txt: boolean; v: string; cls: string; col: string }
interface Row { k: string; t: string; cells: Cell[]; w: number; top: string; lc: string }
interface Mini extends Bits { t: string; pre: string; post: string; wd: string }
interface Item { drop: () => void; name: string; named: boolean; nameT: string; amtT: string; nf: Partial<Bits>; nw: string; amt: Bits; mini: Mini[] }
interface Block { fact: boolean; sel: boolean; inp: boolean; txt: boolean; table: boolean; list: boolean; say: boolean; w: number; opts: { id: string; t: string }[]; rows: Row[]; head: string[]; items: Item[];
  grid: string; wide: string; unit: string; v: string; t: string; k: string; cls: string; mode: 'text' | 'decimal' | 'numeric'; change?: H; focus?: H; blur?: () => void }
interface Version { id: number; name: string; tag: string; a: Ans; worse: string; x: Sum | null }
interface Res { t: string; col: string; bar: boolean; segs: { c: string }[]; facts: { k: string; v: string; al: string }[] }
interface Opt { t: string; on: boolean; line: string; bg: string; go: () => void }
interface Lever { slide: boolean; way: boolean; t: string; min: number; max: number; step: number; v: number; shown: string; note: string; noteCol: string; f: string; c1: string; c2: string; hold: () => void;
  ev: { onInput?: H; onChange?: H; onPointerUp?: H }; ways: { t: string; s: string; i: string; on: boolean; line: string; bg: string; bars: { h: string }[]; ink: string; go: () => void }[] }

/** The buyer back from paying (pay.ts, as the live tool): the kept answers return and the files open. A hook, so a small part of its own. */
function PayHost({ kept, restore, open }: { kept: boolean; restore: () => void; open: () => void }) {
  usePayReturn('rep', kept, restore, open);
  return <div class="tw"><PayReturn pre="rep" onOpen={open} /></div>;
}

export class ReportPreview extends Desk<object, St> {
  rootRef = createRef<HTMLDivElement>(); sideRef = createRef<HTMLDivElement>(); pageRef = createRef<HTMLDivElement>(); winRef = createRef<HTMLDivElement>(); inRef = createRef<HTMLDivElement>();
  padRef = createRef<HTMLDivElement>(); grabRef = createRef<HTMLButtonElement>(); dimRef = createRef<HTMLDivElement>(); coverRef = createRef<HTMLCanvasElement>(); grainRef = createRef<HTMLCanvasElement>(); pickRef = createRef<HTMLDivElement>();
  private past: Ans[] = []; private sig = ''; private fonts = 0; private tick = 0; private touched = 0; private told = 0; private fresh = false; private flying = false; private stopFly: (() => void) | null = null;
  private was: Ans | null = null; private ran: Ans | null = null; private ran2: Ans | null = null; private wb: Ans | null = null; private wa: Ans | null = null; private ws: Story | null = null;
  private ga: Ans | null = null; private gp: Record<string, string> = {}; private saved: unknown[] | null = null; private padded: boolean | null = null;
  private strip = new ScrollStrip(() => ({ win: this.winRef.current, inner: this.inRef.current, grab: this.grabRef.current, dim: this.dimRef.current, pad: this.padRef.current }),
    { strip: () => STRIP, on: () => this.stripOn(), isOpen: () => this.state.open, anchor: () => this.anchor(), still: () => this.still(), open: (open) => this.setState({ open }) });
  /** A slider's move: the answer is written and the whole report worked again at once, by the live tool's own run. */
  private slide(k: string, v: number) {
    const a = this.slid(k, v); let r: Run | null = null;
    try { r = Object.keys(AG.problems(a)).length ? null : AG.run(a); } catch { r = null; }
    this.touched = 0; this.ran = a;
    this.setState((s) => ({ a, way: '', worse: '', r, rf: a.f, most: r?.ready ? AG.largest(a) || 0 : s.most }));
  }

  constructor() {
    super();
    const k = keep.read<Snap>(DRAFT), held = k && k.st && coreOf(k) && !isBlank(coreOf(k)!.a) ? k : null;
    this.state = { ...FRESH(), open: false, ed: null, peek: '', card: {}, tried: false, said: '', base: null, way: '', view: 'glance', rise: false, fly: false, ready: false, r: null, rf: null, most: 0, w: [], rp: [], ss: [],
      lv: [], wd: [], room: undefined, tab: 'change', tab2: 'cover', more: false, open1: '', chap: '', moreQ: false, ex: '', own: null, held };
  }
  componentDidMount() {
    // As the live tool: `?example=<id>` opens that case, an industry page's own figures and a guide's carried ones with it.
    const id = new URLSearchParams(location.search).get('example');
    if (id && (AG.examples.some((e) => e.id === id) || carriedId(id))) this.load(id);
    whenLettered(() => { this.fonts = 1; });
    this.tick = window.setInterval(() => this.beat(), 50); this.strip.bind(); this.watchDesk();
  }
  componentWillUnmount() { clearInterval(this.tick); this.strip.unbind(); this.halt(); super.componentWillUnmount(); }
  protected relay() { this.sig = ''; }
  private halt() { this.clear(); this.stopFly?.(); this.stopFly = null; this.flying = false; this.wipe(); }
  private wipe() { const c = this.grainRef.current; if (c) { c.width = 0; c.height = 0; } }

  // ---- the order of things ----
  parts(): Part[] { const f = this.state.a.f; return PARTS.filter((p) => !p.when || p.when(f, this.state)); }
  ok(k: string, f: F, pro: boolean): boolean {
    if (k[0] === '#') return k === '#products' ? !typed(f) : k === '#draws' ? (pro || !!this.state.a.draws.length) && f.holiday !== '0' : true;
    // The Tarun question is asked only when the loan and the limit pass Tarun's ceiling, as the live tool asks it.
    if (k === 'tarun' && !AG.asksTarun(this.state.a)) return false;
    const D = FIELD[k]; return !!D && (!D.when || D.when(f, pro)) && (!D.pro || pro || !!f[k]);
  }
  asks(p: Part): string[][] {
    if (p.calc) return []; const { f } = this.state.a, pro = this.state.pro;
    return [...p.asks, ...(p.pro ?? []).filter((q) => pro || this.keysIn(q).length)].map((q) => q.filter((k) => this.ok(k, f, pro))).filter((q) => q.length);
  }
  gaps() { const { a } = this.state; if (this.ga !== a) { this.ga = a; this.gp = AG.problems(a); } return this.gp; }
  keysIn(q: string[]): string[] { const P = this.gaps(); return q.flatMap((k) => (LIST[k] ? Object.keys(P).filter((x) => LIST[k].gap.test(x)) : P[k] ? [k] : [])); }
  nm(k: string, short?: boolean): string { const D = FIELD[k], x = (short && D.s) || D.t; return typeof x === 'function' ? x(this.state.a.f) : x; }
  st(a = this.state.a): ReportState { const { story, cover, trade } = this.state; return { ...AG.st(a), story, ...(cover ? { cover: { style: cover, trade: (trade || AG.tradeGuess(a)) as Trade } } : {}) }; }

  // ---- answers: one door in ----
  write(fn: (a: Ans) => Ans) { this.setState((s) => ({ a: AG.norm(fn(s.a)), way: '', held: null })); this.touched = performance.now(); }
  /** A live part's own change to production's state (a misfit taken, a band confirmed, a scenario kept). */
  update = (fn: (s: ReportState) => ReportState) => { this.mark(); this.setState((s) => ({ a: AG.canon(fn(AG.st(s.a))), way: '', held: null })); this.touched = 0; };
  setF(k: string, v: string) { this.write((a) => ({ ...a, f: { ...a.f, [k]: v } })); }
  mark() { this.past.push(this.state.a); if (this.past.length > 60) this.past.shift(); }
  undo() { const a = this.past.pop(); if (a) { this.setState({ a, ed: null, way: '' }); this.touched = 0; } }
  field(id: string, raw: string, shown: string, u: U, put: (v: string) => void) {
    const ed = this.state.ed && this.state.ed.id === id ? this.state.ed : null;
    return { v: ed ? ed.t : shown,
      focus: (e: Evt) => { const el = e.currentTarget as HTMLInputElement; this.was = this.state.a; this.setState({ ed: { id, t: u === 'month' ? monthOut(raw) : raw || '' } }); setTimeout(() => { if (document.activeElement === el) el.select(); }, 0); },
      change: (e: Evt) => { const t = val(e).slice(0, 60); if (this.was === this.state.a) this.mark(); this.setState({ ed: { id, t } }); put(u === 'month' ? AG.month(t) || t : t); },
      blur: () => { const now = this.state.ed; if (now && now.id === id) { this.setState({ ed: null }); const c = tidyIn(u, now.t); if (c !== now.t || u === 'month') put(c); } } };
  }
  fieldF(k: string, where: 'q' | 's') {
    const D = FIELD[k], raw = this.state.a.f[k] || '', v = raw || base(k);
    return this.field(where + k, raw, where === 'q' ? (D.u === 'month' ? monthOut(raw) : raw) : !raw && D.orT ? D.orT : out(D.u, v) + (D.post && v ? ' ' + D.post : ''), D.u, (x) => this.setF(k, x));
  }
  rows(L: ListDef): F[] { return this.state.a[L.key] as unknown as F[]; }
  putRows(L: ListDef, fn: (rows: F[]) => F[], more: Partial<Ans> = {}) { this.write((a) => ({ ...a, [L.key]: fn(a[L.key] as unknown as F[]), ...more })); }
  fieldL(L: ListDef, i: number, k: string, u: U) {
    const x = this.rows(L)[i];
    return this.field('s' + L.key + k + i, x[k] || '', u === 'month' ? monthOut(x[k]) : u === 'rs' ? '₹' + AG.tidy(x[k] || '') : x[k] || '', u, (v) => this.putRows(L, (rows) => rows.map((y, n) => (n === i ? { ...y, [k]: v } : y))));
  }
  dropL(L: ListDef, i: number) { this.mark(); this.putRows(L, (rows) => rows.filter((_, n) => n !== i), L.key === 'cards' ? { noLoans: this.state.a.cards.length === 1 } : {}); }
  addL(k: string): boolean {
    const L = LIST[k], d = this.state.card; let c: F, bad = '';
    if (L.key === 'cards') { c = { ...AG.newCard(), ...d } as unknown as F; bad = AG.cardNeeds(c as never)[0]?.text ?? ''; }
    else if (L.key === 'draws') { c = { month: '', pct: '', ...d }; bad = !AG.month(c.month) ? 'Type the month it is drawn.' : AG.number(c.pct) === undefined ? 'Type its share of the loan.' : ''; }
    else { c = { name: '', units: '', price: '', unit: AG.units[0][0], ...d }; bad = !c.name.trim() ? 'Type its name.' : AG.number(c.units) === undefined ? 'Type how many you sell a month.' : AG.money(c.price) === undefined ? 'Type its price.' : ''; }
    if (bad) { this.setState({ said: bad }); return false; }
    this.mark(); this.putRows(L, (rows) => [...rows, c], L.key === 'cards' ? { noLoans: false } : {}); this.setState({ card: {}, said: '', tried: false }); return true;
  }

  // ---- moving about ----
  goto(s: number, q = 0, quiet?: boolean) { this.setState((x) => ({ s, q, stage: 'ask', seen: Math.max(x.seen, s), tried: false, said: '', card: {}, peek: '' })); this.fresh = true; if (!quiet) { this.shut(); this.up(); this.point(); } }
  point() { setTimeout(() => { const i = this.rootRef.current?.querySelector<HTMLInputElement>('input[data-ask]'); if (i && !this.phone()) i.focus({ preventScroll: true }); }, 70); }
  up() { if (this.phone()) window.scrollTo({ top: 0, behavior: this.still() ? 'auto' : 'smooth' }); }
  step(d: number) {
    const P = this.parts(); let { s, q } = this.state; const now = this.asks(P[s])[q] || [], list = now.find((k) => LIST[k]), half = !!list && some(this.state.card);
    if (d > 0 && half && list && !this.addL(list)) return;
    if (d > 0 && !half && !this.state.tried && this.keysIn(now).length) { this.setState({ tried: true }); return; }
    q += d; while (s >= 0 && s < P.length && (q < 0 || q >= this.asks(P[s]).length)) { s += d; q = d > 0 ? 0 : s >= 0 && s < P.length ? this.asks(P[s]).length - 1 : 0; }
    if (s < 0) return; if (s >= P.length) return this.finish(); this.goto(s, q);
  }
  finish() { this.setState({ stage: 'end', tab: 'change', worse: '', said: '', peek: '', seen: 99 }); this.fresh = true; this.shut(); this.up(); }
  /** An example opens at its answer, marked as one and never kept; the reader's own case waits behind it, as on the live tool. */
  load(id: string) {
    const a = AG.example(id); if (!a) return;
    this.halt(); this.mark();
    this.setState((s) => ({ ...FRESH(), a, ex: id, own: s.ex ? s.own : pickCore(s), held: null, tab: 'change', tab2: 'cover', chap: '', open1: '', pro: s.pro, stage: 'end', base: null, way: '', seen: 99, ed: null, card: {}, peek: '', view: 'glance', rise: false, ready: false }));
    this.touched = 0; this.fresh = true; this.up();
  }
  /** Start again: the first screen, empty. With an example on screen, back to the reader's own answers if there are any. */
  reset() {
    this.halt(); this.mark(); const c = this.coverRef.current; if (c) c.width = 0;
    this.setState((s) => ({ ...(s.ex && s.own && !isBlank(s.own.a) ? s.own : FRESH()), pro: s.pro, ex: '', own: null, held: null, r: null, rf: null, w: [], ed: null, card: {}, peek: '', base: null, way: '', rise: false, ready: false, view: 'glance' }));
    this.touched = 0; this.fresh = true;
  }
  /** Carry on with the kept answers, or start fresh and remove them from the device (the live tool's card, its words). */
  carryOn = () => { const c = this.state.held && coreOf(this.state.held); if (c) { this.setState({ ...c, held: null, ex: '', own: null, base: null, way: '' }); this.touched = 0; this.fresh = true; } };
  startFresh = () => { keep.drop(DRAFT); this.saved = null; this.setState({ held: null }); };
  report() { this.shut(); this.setState((s) => ({ stage: 'report', view: 'info', rise: false, peek: '', worse: '', tab2: 'cover', lv: AG.levels(s.a, s.story) })); this.up(); this.at(60, { rise: true }); this.at(760, () => { const w = this.winRef.current; if (w) w.scrollTop = 0; this.setState((s) => ({ view: s.cover ? 'cover' : 'glance' })); }); }
  go1(tab: string) { this.setState({ tab, worse: '', peek: tab === 'keep' ? 'c.keep' : '' }); if (tab === 'keep') this.seek('c.keep'); }
  seek(id: string) { if (this.phone()) return; setTimeout(() => { const w = this.winRef.current, h = w?.querySelector(`[data-s="${id}"]`); if (w && h) w.scrollTo({ top: w.scrollTop + h.getBoundingClientRect().top - w.getBoundingClientRect().top - 8, behavior: this.still() ? 'auto' : 'smooth' }); }, 120); }
  go2(tab2: string) { this.setState((s) => ({ tab2, view: tab2 === 'words' ? 'words' : tab2 === 'kind' ? 'toc' : s.cover ? 'cover' : 'glance', chap: tab2 === 'words' ? s.chap || s.wd[0]?.id || '' : s.chap })); }
  openCh(id: string) { this.setState({ chap: id, view: 'words', moreQ: false }); const w = this.rootRef.current?.querySelector('[data-words]'); if (w) w.scrollTop = 0; if (this.phone()) this.sideRef.current?.scrollIntoView({ block: 'start', behavior: this.still() ? 'auto' : 'smooth' }); }
  tell(path: string, v: unknown) { this.setState((s) => ({ story: AG.storySet(s.story, path, v), held: null })); this.told = performance.now(); }
  /** To the files: the report type and the downloads, in view. */
  toFiles = () => { if (this.state.stage !== 'report') this.report(); this.at(this.state.stage !== 'report' ? 800 : 0, () => { this.go2('kind'); setTimeout(() => this.rootRef.current?.querySelector('[data-files]')?.scrollIntoView({ block: 'start', behavior: this.still() ? 'auto' : 'smooth' }), 60); }); };

  // ---- the engine: the whole answer for every change ----
  think() {
    const { a, story, stage } = this.state, now = performance.now();
    if (this.ran !== a && now - this.touched >= 130) {
      this.ran = a; const clean = !Object.keys(this.gaps()).length; let r: Run | null = null, most = this.state.most;
      try { if (clean) r = AG.run(a); if (r?.ready) most = AG.largest(a) || 0; } catch { r = null; }
      this.setState((s) => ({ r, rf: a.f, most, ...(r?.ready ? {} : { rp: [], ss: [], room: undefined, w: clean ? s.w : [] }) })); return;
    }
    // The rest follows a moment later, so the answer itself is never kept waiting.
    if (this.ran === a && this.ran2 !== a && this.state.r?.ready && stage !== 'ask') {
      this.ran2 = a; let { w } = this.state, rp: Repay[] = [], ss: StressRow[] = [], room: St['room']; const b = this.state.base || a;
      try { rp = AG.repays(a); ss = AG.stress(a); room = AG.room(a); if (this.wb !== b) { this.wb = b; w = AG.meets(b) ? [] : AG.ways(b); } } catch { /* the answer stands without them */ }
      this.setState({ rp, ss, w, room }); return;
    }
    if (stage === 'report' && this.ran === a && now - Math.max(this.touched, this.told) > 320 && (this.wa !== a || this.ws !== story)) {
      this.wa = a; this.ws = story; try { this.setState({ wd: AG.words(a, story), lv: AG.levels(a, story) }); } catch { /* keep the last */ }
    }
  }
  hold() { if (!this.state.base) this.setState((s) => (s.base ? null : { base: s.a })); }
  patch(k: string, v: number): F {
    const b = (this.state.base || this.state.a).f;
    return k === 'use' ? { use: AG.useAt(b, v) } : k === 'wclimit' ? { wcby: 'typed', wclimit: AG.tidy(String(v)) } : { [k]: ['amount', 'sales', 'fixed', 'cash', 'unsecured', 'collateral'].includes(k) ? AG.tidy(String(v)) : String(+(+v).toFixed(2)) };
  }
  private slid(k: string, v: number): Ans { return AG.norm({ ...this.state.a, f: { ...this.state.a.f, ...this.patch(k, v) } }); }
  take(o: Way) { this.hold(); this.mark(); this.setState({ a: o.a, way: o.id, worse: '' }); this.touched = 0; }
  /** A detail of the document, or the most the promoters can bring: written to the case and to the figures first given, so "My figures" keeps it. */
  bank(k: string, v: string) { this.setState((s) => { const put = (x: Ans) => AG.norm({ ...x, f: { ...x.f, [k]: v } }); return { a: put(s.a), base: s.base ? put(s.base) : null, held: null }; }); this.touched = performance.now(); }
  // What has moved since the figures first came in, each with a way back.
  moved() {
    const { a, base: b0 } = this.state; if (!b0 || b0 === a) return [];
    const f = a.f, b = b0.f, L: { t: string; was: string; now: string; back: () => void }[] = [];
    const say = (k: string, x: F) => {
      const D = FIELD[k]; if (k === 'wclimit') return x.wcby === 'typed' ? out('rs', x.wclimit) : 'Worked out';
      if (D.u === 'pick') { const o = (D.opts?.(x, a) ?? []).find((y) => y[0] === (x[k] || base(k))); return o ? o[1] : '–'; }
      return x[k] ? out(D.u, x[k]) : D.orT || out(D.u, base(k)) || 'None';
    };
    ['amount', 'years', 'way', 'rate', 'holiday', 'wclimit', 'use', 'sales', 'fixed', 'variable', 'cash', 'unsecured', 'collateral'].forEach((k) => {
      const was = say(k, b), now = say(k, f);
      if (was !== now) L.push({ t: this.nm(k, true), was, now, back: () => { this.mark(); this.write((x) => ({ ...x, f: { ...x.f, [k]: b[k] || '', ...(k === 'wclimit' ? { wcby: b.wcby } : {}) } })); } });
    });
    a.products.forEach((p, i) => { const o = b0.products[i]; if (o) ([['price', 'Price of '], ['units', 'Sold a month, ']] as const).forEach(([k, t]) => {
      if (o[k] !== p[k]) L.push({ t: t + p.name.toLowerCase(), was: (k === 'price' ? '₹' : '') + o[k], now: (k === 'price' ? '₹' : '') + p[k], back: () => { this.mark(); this.write((x) => ({ ...x, products: x.products.map((y, n) => (n === i ? { ...y, [k]: o[k] } : y)) })); } });
    }); });
    return L;
  }
  keepIt() {
    const m = this.moved(), { a, worse, kept, ss } = this.state; if (kept.length >= 4) return;
    const one = m[0] ? m[0].t + ' ' + m[0].now + (m.length > 1 ? ' and ' + (m.length - 1) + ' more' : '') : 'My figures', bad = ss.find((x) => x.id === worse)?.label ?? '', name = bad ? one + ', ' + bad.toLowerCase() : one;
    this.setState({ kept: [...kept, { id: Date.now(), name, a, worse }], tab: 'keep', worse: '', peek: 'c.keep', held: null }); this.seek('c.keep');
  }

  // ---- the sheet on a phone: how tall its window is and how far it is scrolled ----
  stripOn() { return this.phone() && this.state.stage !== 'report'; }
  anchor(): number {
    const box = this.inRef.current; if (!box) return 0;
    const at = (el: Element) => el.getBoundingClientRect().bottom - box.getBoundingClientRect().top, last = (x: string): Element | undefined => { const L = box.querySelectorAll(x); return L[L.length - 1]; };
    if (this.state.stage === 'end') { const el = last('[data-k="res"]'); return el ? at(el) + 30 : 0; }
    const { a, s, q } = this.state, P = this.parts()[s]; if (!P) return 0;
    for (const k of this.asks(P).slice(0, q + 1).flat().reverse()) { const el = LIST[k] ? last(`[data-k="${LIST[k].key}"]`) : a.f[k] ? last(`[data-k="${k}"]`) : undefined; if (el) return at(el) + 30; }
    const h = box.querySelector(`[data-s="${P.id}"]`); return h ? at(h) + 88 : 0;
  }
  shut() { if (!this.state.open) return; const w = this.winRef.current; this.strip.pad(true); if (w) { this.strip.pos.top = w.scrollTop; if (w.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); } this.setState({ open: false }); this.fresh = true; }
  beat() {
    const st = this.state, w = this.winRef.current, Z = this.strip; if (!w) return; this.think();
    // Only the reader's own case is kept, never an example and never while a kept draft waits to be taken or dropped.
    if (!st.ex && !st.held) {
      const now = [st.a, st.s, st.q, st.pro, st.stage, st.cover, st.trade, st.story, st.kept];
      if (!this.saved || now.some((x, i) => x !== this.saved![i])) {
        this.saved = now;
        if (isBlank(st.a) && !st.kept.length) keep.drop(DRAFT);
        else keep.write(DRAFT, { st: this.st(), s: st.s, q: st.q, seen: st.seen, pro: st.pro, stage: st.stage, kept: st.kept.map((k) => ({ id: k.id, name: k.name, st: AG.st(k.a), worse: k.worse })) } satisfies Snap);
      }
    }
    if (this.stripOn()) {
      const on = document.activeElement; if (Z.dragging || (on && w.contains(on) && /INPUT|SELECT/.test(on.tagName))) return;
      if (st.open) { const H = Math.max(STRIP, Math.min(Z.full(), Z.tall())); if (!Z.to && Math.abs(H - Z.pos.h) > 2) { Z.pos.top = w.scrollTop; Z.glide(H, Math.max(0, Math.min(w.scrollTop, Z.tall() - H)), () => Z.pad(false)); } return; }
      if (this.padded !== true) { this.padded = true; Z.pad(true); Z.place(STRIP, 0); }
      const top = Math.max(0, Math.round(this.anchor() - STRIP)), g = Z.to || Z.pos; if (Math.abs(g.top - top) > 1 || Math.abs(g.h - STRIP) > 1) Z.glide(STRIP, top); this.fresh = false;
    } else {
      if (this.padded !== false) { this.padded = false; Z.stop(); Z.to = null; Z.pad(false); w.style.clipPath = ''; w.scrollTop = 0; const d = this.dimRef.current; if (d) { d.style.opacity = '0'; d.style.pointerEvents = 'none'; } }
      if (this.fresh && st.stage !== 'report') { this.fresh = false; w.scrollTo({ top: Math.max(0, this.anchor() - w.clientHeight * 0.72), behavior: this.still() ? 'auto' : 'smooth' }); }
    }
    const p = this.pageRef.current; if (st.stage !== 'report' || this.flying || !p) return;
    const sig = [JSON.stringify(this.says()), st.cover, p.offsetWidth, p.offsetHeight, this.fonts].join(); if (sig !== this.sig) { this.sig = sig; this.paint(); }
  }
  // ---- the cover: the shell draws it, on the page and on each thumbnail ----
  says(): CoverSays {
    const { a, trade } = this.state, f = a.f, g = (k: string) => (f[k] || '').trim();
    return { title: TITLE, name: g('name'), addr: g('address'), bank: g('lender'), by: g('by') && 'Prepared by ' + g('by'), does: AG.doing(a), trade: (trade || AG.tradeGuess(a)) as Trade, loan: f.amount ? '₹' + AG.tidy(f.amount) + ' term loan' : '' };
  }
  paint() { const root = this.rootRef.current; if (root) paintCovers(root, this.says(), { canvas: this.coverRef.current, id: this.state.cover }); }
  /** The picked cover leaves its thumbnail in grains and lands on the page (the shell's flight); the one in use, tapped again, comes off. */
  pick(id: CoverStyle, e: Evt) {
    this.halt(); this.sig = '';
    if (this.state.cover === id) { const c = this.coverRef.current; if (c) c.width = 0; this.setState({ cover: null, view: 'glance', held: null }); return; }
    const root = this.rootRef.current, page = this.pageRef.current, out = this.coverRef.current, air = this.grainRef.current, from = (e.currentTarget as HTMLElement).querySelector('canvas');
    this.setState({ cover: id, fly: true, ready: true, held: null });
    const land = () => { this.flying = false; this.stopFly = null; this.sig = ''; this.wipe(); this.setState({ fly: false, view: 'cover' }); };
    if (!root || !page || !out || !air || !from) { land(); return; }
    if (this.phone()) this.sideRef.current?.scrollIntoView({ block: 'start', behavior: this.still() ? 'auto' : 'smooth' });
    this.flying = true;
    // After the next paint, so the page's canvas has its size.
    this.at(this.phone() ? 420 : 30, () => { this.stopFly = flyCover({ root, from, page, out, air, id, says: this.says(), still: this.still(), land }); });
  }

  // ---- what the sheet shows ----
  sumOf(p: Part): string {
    const { a, r, ss } = this.state, f = a.f, pick = (k: string) => (FIELD[k].opts?.(f, a) ?? []).find((x) => x[0] === f[k])?.[1] ?? '';
    const tb = (id: string): RunTable | undefined => r?.tables[id], tot = (id: string, re: RegExp, pre = '') => { const n = tb(id)?.rows.find((x) => re.test(x.label))?.n?.[0]; return n === undefined ? '' : (pre ? pre + ' ' : '') + inr(n); };
    const n = (PARTS.find((x) => x.id === 'cost')?.asks[0] ?? []).filter((k) => f[k]);
    const own: Record<string, () => string> = { business: () => pick('borrower'), scheme: () => pick('scheme'), cost: () => (n.length === 1 ? out('rs', f[n[0]]) : n.length ? plural(n.length, 'item') : ''), loan: () => out('rs', f.amount),
      running: () => (a.cards.length ? plural(a.cards.length, 'loan') : a.noLoans ? 'None' : ''), backs: () => (f.scheme === 'mudra' ? '' : pick('security')),
      sales: () => (typed(f) ? out('rs', f.sales) : a.products.length ? plural(a.products.length, 'product') : ''), costs: () => (heads(f) ? 'Head by head' : f.variable ? f.variable + '% of sales' : ''),
      bank: () => (AG.ratios.some((x) => f['m.' + x.id]) ? 'Your benchmarks' : 'Default benchmarks') };
    if (own[p.id]) return own[p.id](); if (!r?.ready) return '';
    const calc: Record<string, () => string> = { 'c.cost': () => tot('cost', /^Total/), 'c.pl': () => tot('pl', /^Profit after tax/, 'Profit'), 'c.bs': () => tot('bs', /^Total assets/, 'Total'), 'c.cf': () => tot('cf', /^Cash at the end/, 'Cash'),
      'c.dscr': () => { const c = r.checks.find((x) => x.id === 'dscrAverage'); return c ? 'DSCR ' + c.value : ''; }, 'c.repay': () => (r.due ? ((f.way || 'emi') === 'emi' ? 'EMI ' : 'First ') + r.due.paid : ''),
      'c.wc': () => tot('wc', /^Limit applied/, 'Limit') || 'None', 'c.bep': () => { const w = tb('bep')?.rows.find((x) => /^Break-even, as/.test(x.label)); return w ? w.values[0] + ' of sales' : ''; },
      'c.checks': () => r.pass + ' of ' + r.checks.length, 'c.assumed': () => plural(r.assumed.length, 'line'), 'c.worth': () => (r.worth[0] ? r.worth[0][1] + ' a year' : ''),
      'c.stress': () => (ss.length ? 'Meets ' + ss.filter((x) => x.ok).length + ' of ' + ss.length : ''), 'c.keep': () => plural(this.versions().length, 'version') };
    return calc[p.id]?.() ?? '';
  }
  blocks(p: Part): Block[] {
    const { a, r, pro, ss } = this.state, f = a.f, L: Block[] = [];
    const nil: Block = { fact: false, sel: false, inp: false, txt: false, table: false, list: false, say: false, w: 400, opts: [], rows: [], head: [], items: [], grid: '', wide: '', unit: '', v: '', t: '', k: '', cls: '', mode: 'text' };
    const table = (unit: string, head: string[], rows: Row[], yc: string): Block => ({ ...nil, table: true, unit, head, rows, wide: `max(100%, calc(var(--lab) + ${head.length} * ${yc}))`, grid: `minmax(0, 1fr) repeat(${head.length}, ${yc})` });
    const row = (k: string, t: string, cells: Cell[], o: { tot?: boolean; head?: boolean } = {}): Row => ({ k, t, cells, w: o.tot ? 600 : 400, top: o.tot ? '1px solid var(--pline)' : '1px solid transparent', lc: o.tot || o.head ? 'var(--ink)' : 'var(--pmut)' });
    const txt = (v: string, bad?: boolean, col?: string): Cell => ({ inp: false, txt: true, v, cls: '', col: col ?? (bad ? 'var(--bad)' : 'inherit') }), two = (x: number | null) => (x === null ? '–' : x.toFixed(2));
    if (!p.calc) {
      [...p.asks, ...(p.pro ?? [])].flat().filter((k) => this.ok(k, f, pro) && (p.asks.flat().includes(k) || pro || !!f[k])).forEach((k) => {
        const G = LIST[k];
        if (G) {
          const X = this.rows(G);
          if (!X.length) { if (G.key === 'draws') { if (pro) L.push({ ...nil, fact: true, txt: true, k: 'draws', t: 'Drawn in stages', v: 'No' }); return; } L.push({ ...nil, fact: true, txt: true, k: G.key, t: G.key === 'cards' ? 'Loans running' : 'Products', v: a.noLoans && G.key === 'cards' ? 'None' : '–' }); return; }
          const lab = (q: string) => G.form.find((x) => x[0] === q)?.[1] ?? q;
          L.push({ ...nil, list: true, k: G.key, items: X.map((c, i): Item => {
            const mk = (q: string, pre: string, post: string, u: U): Mini => { const g = this.fieldL(G, i, q, u); return { ...g, t: lab(q), pre, post, wd: Math.max(1, String(g.v).length) * (u === 'month' || u === 'text' ? 1.05 : 1) + 0.2 + 'ch' }; };
            const sold = AG.unitWord(c.unit);
            return { drop: () => this.dropL(G, i), ...(G.key === 'cards' ? { name: 'Loan ' + (i + 1), named: false, nameT: '', amtT: lab('amount'), nf: {}, nw: '', amt: this.fieldL(G, i, 'amount', 'rs'), mini: [mk('rate', '', '%,', 'x'), mk('tenure', '', ' months from', 'x'), mk('taken', '', '', 'month')] }
              : G.key === 'draws' ? { name: 'Later draw ' + (i + 1), named: false, nameT: '', amtT: lab('pct'), nf: {}, nw: '', amt: this.fieldL(G, i, 'pct', 'pc'), mini: [mk('month', '% of the loan, drawn in\u00a0', '', 'month')] }
              : { name: '', named: true, nameT: lab('name'), amtT: lab('price'), nf: this.fieldL(G, i, 'name', 'text'), nw: `calc(${Math.max(4, (c.name || '').length)}ch + 22px)`, amt: this.fieldL(G, i, 'price', 'rs'), mini: [mk('units', '', ` ${sold.many} a month, priced ${sold.per}`, 'x')] }) };
          }) });
          return;
        }
        const D = FIELD[k], z: Block = { ...nil, fact: true, k, t: this.nm(k, true), cls: f[k] ? '' : 'as' };
        if (D.u === 'pick') {
          const o = D.opts?.(f, a) ?? [], cur = f[k] || base(k), has = o.some((x) => x[0] === cur);
          L.push({ ...z, sel: true, v: has ? cur : '~', opts: [...(has ? [] : [{ id: '~', t: '–' }]), ...o.map(([id, t]) => ({ id, t }))], change: (e) => { this.mark(); this.setF(k, val(e) === '~' ? '' : val(e)); } });
        } else L.push({ ...z, inp: true, mode: padOf(D.u), ...this.fieldF(k, 's') });
      });
      return L;
    }
    if (!r?.ready) return L;
    p.calc.forEach((id) => {
      const t = r.tables[id]; if (!t) return;
      const one = t.columns.length < 2, yr = t.columns.map((c) => (/^\d{4}-\d\d$/.test(c) ? c.slice(2) : c)), live = (w: RunTable['rows'][number]) => w.kind === 'total' || w.kind === 'ratio' || (w.n || []).some((x) => Math.abs(x || 0) >= (w.text ? 0.0001 : 500));
      const rows = t.rows.filter((w, i) => (w.kind === 'head' ? t.rows.slice(i + 1).some((x) => x.kind !== 'head' && live(x)) : live(w)));
      L.push(table(one ? '₹' : '₹ lakh', one ? [''] : yr, rows.map((w) => row('st', w.label, yr.map((_, i) => { const n = w.n?.[i]; return txt(w.kind === 'head' ? '' : one ? (n ? whole(n) : '') : w.text ? w.values[i] ?? '' : lk(n), id === 'dscr' && w.kind === 'ratio' && !!r.bars[i] && !r.bars[i].ok); }),
        { tot: w.kind === 'total' || w.kind === 'ratio', head: w.kind === 'head' })), one ? '112px' : 'var(--yc)'));
    });
    if (p.id === 'c.repay' && r.schedule) L.push(table('₹ lakh', ['Interest', 'Principal', 'Closing'], r.schedule.years.map((y) => row('sc', 'FY ' + y.fy, [txt(lk(y.interest)), txt(lk(y.principal)), txt(lk(y.closing))])), '74px'));
    if (p.id === 'c.checks') L.push(table('', ['Worst year', 'Benchmark'], r.checks.map((c) => row('ck', RATIO[c.id] || c.label, [txt(c.value, !c.ok && !c.wait), txt(c.level.replace(' or more', '+').replace(' or less', ' max'), false, 'var(--pmut)')])), '88px'));
    if (p.id === 'c.worth') L.push(table('', [''], r.worth.map(([t, v, n]) => row('wo', t + ', ' + n.replace(/^Lowest/, 'lowest'), [txt(v)])), '112px'));
    if (p.id === 'c.stress') L.push(table('', ['Lowest', 'Average', 'Ratios met'], ss.map((x) => row('ss', x.label, [txt(two(x.lowest), x.misses.includes('dscrLowest')), txt(two(x.average), x.misses.includes('dscrAverage')), txt(x.pass + ' of ' + AG.ratios.length, !x.ok)])), '72px'));
    if (p.id === 'c.keep') {
      const V = this.versions(), G: [string, (x: Sum) => string][] = [['Loan', (x) => inr(x.loan)], ['Years to repay', (x) => String(x.years ?? '–')], ['First instalment', (x) => (x.due === null ? '–' : inr(x.due))], ['Total interest', (x) => (x.interest === null ? '–' : inr(x.interest))],
        ['Promoters bring', (x) => inr(x.bring)], ['DSCR, average', (x) => two(x.average)], ['DSCR, lowest year', (x) => two(x.lowest)], ['Ratios met', (x) => x.pass + ' of ' + x.n]];
      L.push(table('', V.map((v) => v.tag), G.map(([t, g], i) => row('kp', t, V.map((v) => txt(v.x ? g(v.x) : '–', i === 7 && !!v.x && !v.x.ok)), { tot: i === 7 })), '92px'));
    }
    if (p.id === 'c.assumed') r.assumed.forEach((x) => L.push({ ...nil, say: true, t: x.shown + '.', v: x.why }));
    return L;
  }
  versions(): Version[] {
    const { a, kept, base: b } = this.state; let n = 0; const here = kept.some((v) => same(v.a, a) && !v.worse);
    const all: Omit<Version, 'x'>[] = [...(here ? [] : [{ id: 0, name: 'Now', tag: 'Now', a, worse: '' }]), ...(b && this.moved().length ? [{ id: 0, name: 'My figures', tag: 'Mine', a: b, worse: '' }] : []), ...kept.map((v) => ({ ...v, tag: String.fromCharCode(65 + n++) }))];
    return all.map((v) => { let x: Sum | null = null; try { x = AG.sum(v.a, v.worse); } catch { /* shown as a dash */ } return { ...v, x }; });
  }
  /** The question a way left open, answered (the live tool's own: `pendingOf` and `answerPending`). */
  answer() { const t = AG.tidy(this.state.card['~pend'] || ''); if (!t || !AG.money(t)) return; this.mark(); this.setState((s) => ({ a: AG.answer(s.a, t), card: {}, way: '', held: null })); this.touched = 0; }
  private files: { a: Ans; p: ReturnType<typeof AG.preview> } | null = null;
  /** The live tool's own files and its paywall: the same `Downloads`, document and names, on white whatever the screen wears. */
  filesOf(): ComponentChildren {
    const { a } = this.state; if (this.files?.a !== a) this.files = { a, p: AG.preview(a) };
    const p = this.files.p, s = this.st(), missed = !!p.view && (!!p.misses || !!p.runsOut);
    if (!p.view || p.blocked) return <p class="mut">{p.blocked ? 'No document while the two independent calculations do not agree.' : 'Download the PDF, Excel and Word copies here once the report has figures.'}</p>;
    return <div class="tw">
      {missed && <p class="mut" style="margin: 0 0 10px;">{W.docAs}</p>}
      <Downloads pre="rep" level={s.level ?? DEFAULT_LEVEL} cards quiet={missed} doc={(today, preview) => reportDoc(s, p, today, preview)} name={(kind) => fileName(s, p, kind)} />
      <InAppNote id="rep-in-app" />
    </div>;
  }
  renderVals() {
    const st = this.state, { a, s, q, stage, r, pro } = st, f = a.f, rf = st.rf || f, P = this.parts(), part = P[s] || P[0], G = this.gaps(), ask = stage === 'ask' ? this.asks(part)[q] || [] : [], phone = this.phone(), rep = stage === 'report';
    const done = !Object.keys(G).length && !!r && r.ready, R = done ? r : null, left = (p: Part) => this.asks(p).reduce((t, x) => t + this.keysIn(x).length, 0), idx = (p: Part) => P.indexOf(p), touched = (p: Part) => idx(p) <= st.seen || stage !== 'ask';
    const mine = (c: boolean) => (c ? 'var(--hot)' : 'var(--line)'), str = (x: string | ((f: F) => string) | undefined) => (typeof x === 'function' ? x(f) : x || ''), two = (x: number | null) => (x === null ? '–' : x.toFixed(2)), N = AG.ratios.length;
    const bad = (k: string) => (st.tried && G[k] ? G[k] : f[k] && G[k] && !(st.ed && st.ed.id === 'q' + k) ? G[k] : ''), list = ask.find((k) => LIST[k]), LL = list ? LIST[list] : undefined;
    // PMFME's district and product are picked from the scheme's own list (the live picker), so those three boxes are not asked twice.
    const odop = f.scheme === 'pmfme' && ask.includes('district'), asked = ask.filter((k) => k[0] !== '#' && !(odop && ['state', 'district', 'odopproduct'].includes(k)));
    const facts = asked.map((k) => {
      const D = FIELD[k], u = UNIT[D.u], z = { t: this.nm(k), hint: str(D.hint), bad: bad(k), pick: false, inp: false, opts: [] as Opt[], pre: u.pre || '', post: (u.post || '') + (D.post ? ' ' + D.post : ''), mode: padOf(D.u), ph: D.u === 'month' ? (base(k) ? monthOut(base(k)) : monthOut(MONTH)) : D.orT || base(k),
        v: '', focus: undefined as H | undefined, change: undefined as H | undefined, blur: undefined as (() => void) | undefined };
      if (D.u === 'pick') { const c0 = f[k] || base(k); return { ...z, pick: true, opts: (D.opts?.(f, a) ?? []).map(([id, t]): Opt => ({ t, on: c0 === id, line: c0 === id ? 'var(--hot)' : 'var(--edge)', bg: c0 === id ? 'var(--chip)' : 'transparent',
        go: () => { this.mark(); this.setF(k, id); if (ask.length === 1) setTimeout(() => { const n = this.asks(part)[q] || []; if (n.length === 1 && n[0] === k) this.step(1); }, 180); } })) }; }
      return { ...z, inp: true, ...this.fieldF(k, 'q') };
    });
    const checks = R ? R.checks : [];
    const res = ((): Res => {
      const no = { col: 'var(--pmut)', bar: false, segs: [], facts: [] }, n = Object.keys(G).length, fact = (L: [string, string][]) => L.map(([k, v], i) => ({ k, v, al: i ? 'right' : 'left' }));
      if (!R) return { ...no, t: !some(f) ? 'Your answers show here' : n ? plural(n, 'answer') + ' left' : r && !r.ready ? 'These answers do not fit together yet' : 'Working it out', col: n || !r ? 'var(--pmut)' : 'var(--bad)' };
      const B = st.worse ? st.ss.find((x) => x.id === st.worse) : undefined;
      if (B) return { t: `${B.label}: meets ${B.pass} of ${N} benchmarks`, col: B.ok ? 'var(--good)' : 'var(--bad)', bar: true, segs: Array.from({ length: N }, (_, i) => ({ c: i < B.pass ? 'var(--good)' : 'var(--bad)' })),
        facts: fact([['Lowest DSCR', two(B.lowest)], ['Average DSCR', two(B.average)], ['Cash', B.cash ? 'Short in ' + B.cash.slice(2) : 'Enough']]) };
      const ok = R.meets, pass = R.pass, all = checks.length, out1 = R.runsOut, low = r?.checks.find((x) => x.id === 'dscrLowest'), kp = r?.kpis.find((x) => x.id === 'cost');
      return { t: out('rs', rf.amount) + (ok ? ` meets all ${all} benchmarks` : pass === all && out1 ? ': cash runs out in ' + out1 : ` meets ${pass} of ${all} benchmarks`), col: ok ? 'var(--good)' : 'var(--bad)', bar: true,
        segs: [...checks].sort((x, y) => (x.ok ? 0 : x.wait ? 1 : 2) - (y.ok ? 0 : y.wait ? 1 : 2)).map((c) => ({ c: c.ok ? 'var(--good)' : c.wait ? 'var(--pline)' : 'var(--bad)' })),
        facts: fact([['Project cost', kp?.value ?? ''], ['Lowest DSCR', low?.value ?? ''], [(f.way || 'emi') === 'emi' ? 'EMI a month' : 'First instalment', r?.due?.paid ?? '']]) };
    })();
    const need = P.flatMap((p, si) => this.asks(p).map((x, qi) => ({ x, si, qi, p, k: this.keysIn(x) })).filter((z) => z.k.length).map((z) => ({ t: LIST[z.x[0]] ? z.p.name : FIELD[z.k[0]] ? this.nm(z.k[0], true) : z.p.name, s: z.p.name, go: () => this.goto(z.si, z.qi) })));
    const B0 = (st.base || a).f, n0 = (k: string) => AG.money(B0[k] || '0') || 0, up5 = (x: number, by: number) => Math.ceil(x / by) * by, am = n0('amount') || 1e5, sl = n0('sales'), fx = n0('fixed'), wc = r?.wc || 0, bring = r?.bring;
    // How far each slider runs: the rate, the moratorium, the term and the use of capacity from the engine's own data; an amount around the case's own figure.
    const lim: Record<string, [number, number, number]> = { amount: [1e5, up5(Math.max(am, Math.min(st.most, am * 2)) * 1.2, 1e5), 10000], years: [1, Math.max(AG.ranges.years, Math.ceil(AG.number(B0.years) || 1)), 1], rate: [AG.ranges.rate[0], AG.ranges.rate[1], 0.05],
      holiday: [0, AG.ranges.holiday, 1], wclimit: [0, up5(Math.max(wc, n0('wclimit'), 1e5) * 1.5, 1e5), 5000], use: [20, AG.mostUse, 1], sales: [up5(sl * 0.5, 10000), up5(sl * 1.6 || 1e5, 10000), 10000], fixed: [up5(fx * 0.5, 1000), up5(fx * 1.5 || 1e4, 1000), 1000],
      variable: [5, 95, 0.5], cash: [0, Math.max(5e5, up5(n0('cash'), 5e5)), 5000], unsecured: [0, Math.max(5e5, up5(am * 0.5, 1e5)), 10000], collateral: [0, Math.max(5e5, up5(Math.max(n0('collateral'), am) * 1.5, 1e5)), 10000] };
    const live = !need.length && stage === 'end' && (done || !!st.base);
    const can = (k: string) => (k === 'use' ? !typed(f) : k === 'sales' ? typed(f) || f.purpose === 'grow' : k === 'fixed' || k === 'variable' ? !heads(f) : k === 'wclimit' ? f.wcby !== 'none' : k === 'unsecured' ? f.scheme !== 'pmegp' && f.scheme !== 'pmfme' : k === 'collateral' ? !!f.security && f.security !== 'none' && f.scheme !== 'mudra' : true);
    const bar = (k: string, t: string): Lever => {
      const [min, max, step] = lim[k], rs = ['amount', 'wclimit', 'sales', 'fixed', 'cash', 'unsecured', 'collateral'].includes(k);
      const raw = (k === 'use' ? AG.number((f.use || AG.defaults.use).split(/[,\s]+/)[0]) : k === 'wclimit' ? (f.wcby === 'typed' ? AG.money(f.wclimit || '0') : wc) : k === 'holiday' ? AG.number(f.holiday || r?.moratorium || '0') : rs ? AG.money(f[k] || '0') : AG.number(f[k])) || 0;
      const x = Math.min(max, Math.max(min, raw)), green = k === 'amount' && !!st.most && done, fill = green ? Math.min(max, Math.max(min, st.most)) : x;
      return { slide: true, way: false, t, min, max, step, v: x, shown: rs ? (raw > 0.5 ? inr(raw) : 'None') : k === 'years' ? out('yr', f[k]) : k === 'holiday' ? (raw ? plural(raw, 'month') : 'None') : +raw.toFixed(2) + '%' + (k === 'variable' ? ' of sales' : ''),
        note: k === 'amount' && bring ? 'Promoters bring ' + inr(bring.now) + (bring.over ? ', ' + inr(bring.over) + ' above their maximum' : '') : '', noteCol: bring?.over ? 'var(--bad)' : 'var(--mut)', f: `calc(13px + (100% - 26px) * ${max > min ? (fill - min) / (max - min) : 0})`,
        c1: green ? 'var(--good)' : 'var(--hot)', c2: green ? 'var(--bad)' : 'var(--line)', hold: () => { this.hold(); this.mark(); }, ev: { onInput: (e) => this.slide(k, +(e.currentTarget as HTMLInputElement).value) }, ways: [] };
    };
    const top = Math.max(...st.rp.map((y) => Math.max(y.a, y.b)), 1), shape = (w: Repay) => Array.from({ length: 7 }, (_, i) => ({ h: Math.max(12, ((w.a + ((w.b - w.a) * i) / 6) / top) * 100) + '%' }));
    const groups = !live ? [] : ['The loan', 'The business', 'Your money'].map((g) => ({ g, rows: LEVERS.filter((l) => l.g === g && (!l.more || st.more) && (l.k === 'way' ? st.rp.length > 1 : can(l.k))).map((l): Lever => (l.k !== 'way' ? bar(l.k, l.t ?? this.nm(l.k, true))
      : { slide: false, way: true, t: '', min: 0, max: 0, step: 0, v: 0, shown: '', note: '', noteCol: '', f: '', c1: '', c2: '', hold: () => {}, ev: {}, ways: st.rp.map((w) => ({ t: WAY[w.id] || w.label, s: w.first + (w.id === 'emi' ? ' a month' : w.id === 'stepped' ? ' at first, rising' : ' at first, falling'), i: w.interest, on: w.now,
        line: mine(w.now), bg: w.now ? 'var(--chip)' : 'transparent', bars: shape(w), ink: w.ok ? 'var(--good)' : 'var(--bad)', go: () => { if (w.now) return; this.hold(); this.mark(); this.setF('way', w.id); } })) })) })).filter((g) => g.rows.length);
    const moved = this.moved(), vers = st.tab === 'keep' && done ? this.versions() : [], lowB = parseFloat(R?.checks.find((x) => x.id === 'dscrLowest')?.level ?? '') || AG.ratios.find((x) => x.id === 'dscrLowest')?.base || 1;
    const ORDER = ['cover', 'toc', 'glance', 'words', 'info'], open = ORDER.indexOf(rep ? st.view : 'info'), see = (id: string) => () => this.setState({ view: id });
    const at = Object.fromEntries(ORDER.map((id, i) => { const here = id === 'cover' ? !!st.cover && rep && (i >= open || st.fly) : i >= open && (rep || id === 'info'); return [id, { vis: here ? 'visible' : 'hidden', tf: here ? 'translate3d(0, 0, 0)' : 'translate3d(-102%, 0, 0)' }]; })) as Record<string, { vis: string; tf: string }>;
    const bars = R ? R.bars : [], hi = Math.max(1, ...bars.flatMap((b) => [b.cash, b.dues])), irr = R?.returns.find((x) => x.id === 'irr'), short = (x: string) => x.replace('the first year', 'first year'), level = f.level || DEFAULT_LEVEL, paid = gateOn();
    const TOC: [string, string, string, string?][] = [['', 'At a glance', paid ? 'Free' : '', 'glance'], ['', 'Your details', paid ? 'Free' : '', 'info'], ...(st.lv.find((x) => x.id === level)?.chapters ?? []).map((c, i): [string, string, string] => [c.no, c.title, paid && !i && !st.ex ? 'After payment' : '']), ['A', 'Financial statements', '']];
    const VIEWS = [...(st.cover ? [['cover', 'Cover']] : []), ['toc', 'Contents'], ['glance', 'At a glance'], ['info', 'Your details']], single = ask.length === 1 && facts.length === 1 && !odop;
    const stp = this.st(), misfits = stage === 'end' ? reportMisfitsOf(stp) : [], bands = [...bandsByBox(stp).values()].filter((b) => !b.confirmed).map((b) => ({ b, k: keyOfBox(b.box) ?? '' })), pend = stage === 'end' ? AG.pending(a) : null, exName = AG.examples.find((e) => e.id === st.ex)?.name;
    const band = (L: typeof bands) => (L.length ? <div class="tw bands">{L.map(({ b }) => <AskBand key={b.key} b={b} onYes={() => this.update((x) => confirmBand(x, b))} />)}</div> : null);
    const inAsk = bands.filter(({ k }) => ask.includes(k) || (!!list && LIST[list].gap.test(k)));
    return {
      rootRef: this.rootRef, sideRef: this.sideRef, pageRef: this.pageRef, winRef: this.winRef, inRef: this.inRef, padRef: this.padRef, grabRef: this.grabRef, dimRef: this.dimRef, coverRef: this.coverRef, grainRef: this.grainRef, pickRef: this.pickRef,
      rootCls: 'mf' + (rep ? ' rep' : '') + (rep && st.tab2 === 'words' ? ' wd' : ''), rowH: phone ? 'calc(29px - 2px)' : '29px', sideW: '600px',
      modes: ([['Simple', false], ['Expert', true]] as const).map(([t, v]) => ({ t, on: pro === v, bg: pro === v ? 'var(--pri)' : 'transparent', col: pro === v ? 'var(--onpri)' : 'var(--fg)', go: () => { this.setState({ pro: v, q: 0 }); this.fresh = true; } })),
      exs: [{ id: '', t: st.ex ? 'Example' + (exName ? ': ' + exName : '') : 'Examples' }, ...AG.examples.filter((e) => e.id !== st.ex).map((e) => ({ id: e.id, t: e.name }))], pickEx: (e: Evt) => { if (val(e)) this.load(val(e)); },
      chips: [{ t: 'Undo', op: this.past.length ? 1 : 0.45, go: () => this.undo() }, { t: st.ex ? 'Clear the example' : 'Start again', op: 1, go: () => this.reset() }], topShow: rep && phone ? 'none' : 'flex',
      rail: [...P.filter((p) => this.asks(p).length).map((p) => ({ t: p.name, left: touched(p) && left(p) ? left(p) + ' left' : '', on: stage === 'ask' && p === part, go: () => this.goto(idx(p), 0) })), { t: 'The answer', left: '', on: stage === 'end', go: () => this.finish() }, ...(rep ? [{ t: 'Your report', left: '', on: true, go: () => {} }] : [])]
        .map((x) => ({ ...x, bar: x.on ? 'var(--hot)' : 'transparent', col: x.on ? 'var(--fg)' : 'var(--mut)', w: x.on ? 600 : 400 })),
      asking: stage === 'ask', ended: stage === 'end', rep,
      // The kept draft is offered, never filled in unasked (the live card and its words); the buyer back from paying lands on the files.
      held: st.held ? <div class="held"><p>{RESUME.title}</p><div><button type="button" class="in" onClick={this.carryOn}>{RESUME.go}</button><button type="button" class="out" onClick={this.startFresh}>{RESUME.fresh}</button></div></div> : null,
      pay: <PayHost kept={!!st.held} restore={this.carryOn} open={this.toFiles} />,
      misfits: stage === 'end' && misfits.length ? <div class="tw"><Misfits ms={misfits} update={this.update} /></div> : null,
      bands: stage === 'end' ? band(bands) : null,
      notes: stage === 'end' && st.r && this.ran === a ? <EndNotes s={stp} p={st.r.p} update={this.update} /> : null,
      cause: stage === 'end' && st.r?.ready && !st.r.meets && this.ran === a ? <Cause s={stp} /> : null,
      clients: <Clients s={stp} set={this.update} blank={BLANK_ST} off={st.ex ? () => this.reset() : undefined} />,
      pend: { on: !!pend, t: pend?.label ?? '', hint: pend ? `${W.pending} ${pend.hint}` : '', v: st.card['~pend'] || '', change: (e: Evt) => { const t = val(e).slice(0, 40); this.setState((z) => ({ card: { ...z.card, '~pend': t } })); },
        go: () => this.answer(), key: (e: KeyboardEvent) => { if (e.key === 'Enter') this.answer(); } },
      q: { title: single ? this.nm(ask[0]) : part.name, hint: single ? str(FIELD[ask[0]].hint) : ask.some((k) => k === 'days.stock' || k === 'use') ? '' : HINT[part.id] || '', lab: single ? 'none' : 'block', facts: single ? facts.map((x) => ({ ...x, hint: '' })) : facts, isList: !!LL,
        extra: <><StepNotes keys={ask} s={stp} update={this.update} />{odop && <div class="tw"><OdopPick state={stp.state} district={stp.district} odopProduct={stp.odopProduct} onPick={(v) => this.update((x) => ({ ...x, state: v.state, district: v.district, odopProduct: v.odopProduct }))} /></div>}{band(inAsk)}</>,
        cards: LL ? this.rows(LL).map((c, i) => (LL.key === 'draws' ? { t: c.pct + '% of the loan', s: 'Drawn in ' + monthOut(c.month), drop: () => this.dropL(LL, i) }
          : { t: LL.key === 'cards' ? '₹' + AG.tidy(c.amount || '') + ' at ' + c.rate + '%' : c.name, s: LL.key === 'cards' ? c.tenure + ' months from ' + monthOut(c.taken) : `${c.units} ${AG.unitWord(c.unit).many} a month at ₹${AG.tidy(c.price || '')} ${AG.unitWord(c.unit).per}`, drop: () => this.dropL(LL, i) })) : [],
        form: LL ? LL.form.map(([k, t, u]) => ({ t, sel: u === 'unit', inp: u !== 'unit', mode: padOf(u), opts: u === 'unit' ? AG.units.map(([id, x]) => ({ id, t: x })) : [], cur: st.card[k] || AG.units[0][0], pick: (e: Evt) => { const v = val(e); this.setState((z) => ({ card: { ...z.card, [k]: v } })); },
          pre: UNIT[u]?.pre || '', post: UNIT[u]?.post || '', ph: u === 'month' ? monthOut(MONTH) : '', v: st.ed && st.ed.id === 'n' + k ? st.ed.t : u === 'month' ? monthOut(st.card[k]) : st.card[k] || '', focus: () => this.setState({ ed: { id: 'n' + k, t: u === 'month' ? monthOut(st.card[k]) : st.card[k] || '' } }),
          change: (e: Evt) => { const v = val(e).slice(0, 60); this.setState((z) => ({ ed: { id: 'n' + k, t: v }, card: { ...z.card, [k]: u === 'month' ? AG.month(v) || v : v } })); }, blur: () => this.setState((z) => ({ ed: null, card: { ...z.card, [k]: tidyIn(u, String(z.card[k] || '')) } })) })) : [],
        addT: LL ? LL.add : '', add: () => { if (list) this.addL(list); }, hasNone: !!LL?.none, noneT: LL?.none || '', none: () => { if (!LL) return; this.mark(); this.write((x) => (LL.key === 'draws' ? { ...x, draws: [] } : { ...x, cards: [], noLoans: true })); this.setState({ card: {} }); setTimeout(() => this.step(1), 180); },
        noneLine: mine(!!LL && (LL.key === 'draws' ? !a.draws.length : a.noLoans)), noneOn: !!LL && (LL.key === 'draws' ? !a.draws.length : a.noLoans) },
      said: st.said || (st.tried && this.keysIn(ask).length ? (LL && !this.rows(LL).length ? 'Add a ' + LL.one + (LL.none ? ', or pick none.' : '.') : 'Some answers are empty. You can fill them later.') : ''), next: () => this.step(1), nextT: st.tried && this.keysIn(ask).length && !some(st.card) ? 'Fill later' : 'Continue', back: () => this.step(-1), canBack: s > 0 || q > 0,
      enter: (e: KeyboardEvent) => { if (e.key !== 'Enter') return; const el = e.currentTarget as HTMLElement, L = [...(this.rootRef.current?.querySelectorAll<HTMLElement>('[data-ask]') ?? [])], i = L.indexOf(el); el.blur(); if (i < L.length - 1) L[i + 1].focus(); else setTimeout(() => (list ? this.addL(list) : this.step(1)), 30); },
      leave: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') (e.currentTarget as HTMLElement).blur(); },
      hasNeed: need.length > 0, needT: plural(need.length, 'part') + ' still to fill', need, blocked: !need.length && r && !r.ready ? r.blocked || r.needs.join('. ') : '', hasBlock: !need.length && !!r && !r.ready,
      done, live, tabs: TABS.map(([id, t]) => ({ t, on: st.tab === id, go: () => this.go1(id), line: st.tab === id ? 'var(--hot)' : 'transparent', col: st.tab === id ? 'var(--fg)' : 'var(--mut)', w: st.tab === id ? 600 : 500 })),
      isChange: live && st.tab === 'change', isChecks: live && done && st.tab === 'checks', isStress: live && done && st.tab === 'stress', isKeep: live && done && st.tab === 'keep',
      groups, moreT: st.more ? 'Fewer' : 'More to change', toggleMore: () => this.setState({ more: !st.more }), showMore: st.more, mostT: this.nm('most'), mostF: this.fieldF('most', 'q'), moved, hasMoved: moved.length > 0, keep: () => this.keepIt(), canKeep: done && st.kept.length < 4 && !st.kept.some((v) => v.worse === st.worse && same(v.a, a)),
      lines: R ? R.checks.map((c) => {
        const own = !c.ok && !c.wait, k = 'm.' + c.id, B = AG.ratios.find((x) => x.id === c.id) ?? { base: 0, least: true }, on = st.open1 === c.id, g = this.field('c' + k, f[k] || '', f[k] || B.base.toFixed(2), 'x', (v) => this.bank(k, v));
        return { t: RATIO[c.id] || c.label, v: c.value, pos: `calc(${Math.min(99, Math.max(1, c.pos))}% - 6px)`, col: c.wait ? 'var(--mut)' : own ? 'var(--bad)' : 'var(--good)', vcol: own ? 'var(--bad)' : 'var(--fg)', on, go: () => this.setState({ open1: on ? '' : c.id }), plain: PLAIN[c.id] || '',
          short: own ? c.short : c.worst.replace(/^[\d.−-]+ /, '').replace(/^in /, 'Weakest in ').replace(/^over/, 'Over'), ask: B.least ? 'Benchmark, at least' : 'Benchmark, at most', usual: 'Back to the default, ' + B.base.toFixed(2), mine: !!f[k] && +f[k] !== B.base, reset: () => this.bank(k, ''), fv: g.v, focus: g.focus, change: g.change, blur: g.blur };
      }) : [],
      risks: st.ss.map((x) => { const on = st.worse === x.id, pre = SAFE[x.id] ?? ''; return { t: x.label, safe: x.holds && pre ? (x.holds === 'No headroom' ? x.holds : pre + (x.id === 'rate' ? x.holds + ' more' : x.holds)) : x.cash ? 'Cash runs short in ' + x.cash : x.ok ? 'Meets every benchmark' : `Misses ${plural(x.misses.length, 'benchmark')}`,
        v: two(x.lowest), col: x.misses.includes('dscrLowest') ? 'var(--bad)' : 'var(--fg)', ok: x.ok, no: !x.ok, mark: x.ok ? 'var(--good)' : 'var(--bad)', on, line: mine(on), bg: on ? 'var(--chip)' : 'var(--field)', go: () => this.setState({ worse: on ? '' : x.id }) }; }),
      whatIf: live && done && st.tab === 'stress' ? <div class="tw"><WhatIf s={stp} room={st.room} folded /></div> : null,
      vers: vers.map((v) => ({ tag: v.tag, first: !v.id, later: !!v.id, usable: !same(v.a, a) || !!v.worse, name: v.name, rename: (e: Evt) => { const t = val(e).slice(0, 60); this.setState((z) => ({ kept: z.kept.map((y) => (y.id === v.id ? { ...y, name: t } : y)) })); },
        s: v.x ? `${inr(v.x.loan)} over ${out('yr', String(v.x.years ?? ''))}${v.x.due === null ? '' : ', ' + inr(v.x.due) + ' at first'}` : 'Cannot be worked out', low: two(v.x?.lowest ?? null), pass: v.x ? v.x.pass + ' of ' + v.x.n : '–', col: v.x?.ok ? 'var(--good)' : 'var(--bad)',
        w: Math.max(1, Math.min(100, ((v.x?.lowest || 0) / (2 * lowB)) * 100)) + '%', use: () => { this.hold(); this.mark(); this.setState({ a: v.a, way: '', worse: '' }); this.touched = 0; }, drop: () => this.setState((z) => ({ kept: z.kept.filter((y) => y.id !== v.id) })) })), noVers: vers.length < 2,
      scenarios: live && done && st.tab === 'keep' ? <div class="tw"><Scenarios list={stp.scenarios ?? []} view={(l) => reportScenariosOf({ ...stp, scenarios: l })} head="h4" onChange={(l) => this.update((x) => ({ ...x, scenarios: l }))} /></div> : null,
      waysT: W.work, barsT: W.bars, hasWays: live && st.w.length > 0 && st.tab === 'change',
      ways: st.w.map((o) => ({ t: o.title || o.lines[0], sub: [...o.lines.filter((x) => x !== o.title), o.brings].filter(Boolean).map((x) => x.replace(/\.$/, '')).join('. ') + '.', on: st.way === o.id, line: mine(st.way === o.id), bg: st.way === o.id ? 'var(--chip)' : 'var(--field)', tick: st.way === o.id ? 1 : 0, go: () => this.take(o) })),
      changed: !!st.base && st.base !== a, unTune: () => { if (st.base) { this.setState({ a: st.base, base: null, way: '' }); this.touched = 0; } },
      make: () => { if (done) this.report(); }, makeT: !R || R.meets ? 'Make my report' : 'Make the report anyway', makeBg: R?.meets ? 'var(--pri)' : 'transparent', makeCol: R?.meets ? 'var(--onpri)' : 'var(--fg)', makeOp: done ? 1 : 0.5,
      shut: () => this.shut(), pull: () => (st.open ? this.shut() : this.strip.openUp()), winCls: 'sheet mf-win turn2 ' + (phone && !rep ? (st.open ? 'wide' : 'shut') : ''), slot: rep ? 'var(--ph)' : phone ? STRIP + 'px' : 'calc(100vh - 110px)', winH: rep ? 'var(--ph)' : phone ? this.strip.full() + 'px' : 'calc(100vh - 110px)',
      grabVis: rep ? 'hidden' : 'visible', sideCls: 'mf-side' + (rep ? ' mf-rep' : ' pin'), pageW: rep ? '520px' : '100%',
      parts: P.filter((p) => (p.calc ? done && !rep : this.asks(p).length || !!this.sumOf(p))).map((p) => {
        const i = idx(p), here = (stage === 'ask' && p === part) || st.peek === p.id || (rep && !p.calc), n2 = left(p), full = p.calc ? done : !n2, t = touched(p) || rep, sum = full ? this.sumOf(p) : t && !p.calc ? n2 + ' left' : '';
        return { id: p.id, t: p.name, sum, open: here, w: here ? 600 : 400, it: full ? 'normal' : 'italic', col: t || here ? 'var(--ink)' : 'var(--pmut)', rcol: full ? 'var(--ink)' : 'var(--pmut)', blocks: here ? this.blocks(p) : [],
          go: () => { if (rep) return; if (p.calc || stage === 'end') { if (phone && !st.open) this.strip.openUp(); this.setState({ peek: st.peek === p.id ? '' : p.id }); } else if (p !== part) { if (this.asks(p).length) this.goto(i, 0, true); else this.setState({ peek: st.peek === p.id ? '' : p.id }); } else if (phone && !st.open) this.strip.openUp(); } };
      }),
      along: (e: Evt) => { const el = e.currentTarget as HTMLElement, x = el.scrollLeft; el.parentElement?.parentElement?.querySelectorAll<HTMLElement>('.yt').forEach((t) => { if (Math.abs(t.scrollLeft - x) > 1) t.scrollLeft = x; }); }, res, showRes: !rep,
      at, sheets: [3, 2, 1].map((n3, i) => ({ vis: rep && st.rise ? 'visible' : 'hidden', op: rep && st.rise ? 1 : 0, tf: rep && st.rise ? `translate3d(${n3 * 4}px, ${n3 * 4}px, 0)` : `translate3d(${n3 * 4}px, 36px, 0)`, dl: i * 70 + 'ms' })),
      g: { name: (f.name || '').trim() || 'Your business', sub: [(f.activity || '').trim() || a.products.map((x) => x.name).filter(Boolean).join(', '), (f.address || '').trim()].filter(Boolean).join(', '), verdict: res.t, col: res.col,
        kpis: R ? [...R.kpis.map((k) => ({ k: k.label, v: k.value || 'None', n: short(k.sub || '') })), ...(irr ? [{ k: 'Return on the project', v: irr.value, n: 'IRR, a year' }] : [])] : [],
        bars: bars.map((b) => ({ fy: b.fy.slice(2), cash: Math.max(0, b.cash / hi) * 100 + '%', due: (b.dues / hi) * 100 + '%', x: b.ratio, col: b.ok ? 'var(--ink)' : 'var(--bad)' })),
        tests: R ? R.checks.map((t) => ({ k: RATIO[t.id] || t.label, v: t.value, n: '(' + t.level.replace(' or more', '+').replace(' or less', ' max') + ')', col: t.ok || t.wait ? 'var(--ink)' : 'var(--bad)' })) : [] },
      toc: TOC.map(([n, t, p, id], i) => ({ n, t, p, w: id ? 600 : 400, top: i ? '1px solid var(--pline)' : '1.5px solid var(--ink)', cur: id ? 'pointer' : 'default', go: id ? see(id) : () => {} })),
      tabs2: TABS2.map(([id, t]) => ({ t, on: st.tab2 === id, go: () => this.go2(id), line: st.tab2 === id ? 'var(--hot)' : 'transparent', col: st.tab2 === id ? 'var(--fg)' : 'var(--mut)', w: st.tab2 === id ? 600 : 500 })), isCover: rep && st.tab2 === 'cover', isWords: rep && st.tab2 === 'words', isKind: rep && st.tab2 === 'kind',
      trade: { v: st.trade || AG.tradeGuess(a), opts: AG.trades.map((x) => ({ id: x.id, t: x.label })), change: (e: Evt) => this.setState({ trade: val(e), held: null }) },
      chaps: st.wd.map((c) => {
        const g = c.asks.filter((x) => x.gap).length, on = st.chap === c.id, more = c.asks.some((x) => x.more);
        return { t: c.title, s: !c.blocks.length ? 'Not added yet' : g ? g + ' to fill in' : 'Ready', col: !c.blocks.length || g ? 'var(--mut)' : 'var(--good)', w: on ? 600 : 500, on, go: () => (on ? this.setState({ chap: '' }) : this.openCh(c.id)), hasMore: on && more, moreT: st.moreQ ? 'Less' : 'More, if you have it', toggle: () => this.setState({ moreQ: !st.moreQ }),
          asks: !on ? [] : c.asks.filter((x) => !x.more || st.moreQ).map((x) => {
            const got = AG.storyGet(st.story, x.path), items: unknown[] = x.kind === 'list' && Array.isArray(got) ? got : [];
            return { t: x.label, hint: x.hint || '', text: x.kind === 'text', list: x.kind === 'list', v: x.kind === 'text' ? String(got || '') : '', change: (e: Evt) => this.tell(x.path, val(e).slice(0, 600)), add: () => this.tell(x.path, [...items, AG.storyBlank(x)]), addT: items.length ? 'Add another' : 'Add ' + x.one,
              items: items.map((it, i) => ({ drop: () => this.tell(x.path, items.filter((_, n) => n !== i)), fields: x.fields.map((fl) => {
                const rec = it as Record<string, string>, arr = Array.isArray(it) ? (it as string[]) : null;
                const put = (e: Evt) => { const t = val(e).slice(0, 400), nx = arr ? arr.map((y, n) => (String(n) === fl.k ? t : y)) : { ...rec, [fl.k]: t }; this.tell(x.path, items.map((y, n) => (n === i ? nx : y))); };
                return { t: fl.label, hint: fl.hint && !fl.choices ? fl.hint.replace(/^For example: /, '') : '', v: (arr ? arr[+fl.k] : rec[fl.k]) || '', one: !fl.choices && !fl.long, long: !!fl.long, sel: !!fl.choices, opts: [{ id: '', t: 'Choose' }, ...(fl.choices || []).map((o) => ({ id: o.value, t: o.label }))], change: put };
              }) })) };
          }) };
      }),
      page: (() => {
        const c = st.wd.find((x) => x.id === st.chap) || st.wd[0]; if (!c) return { no: '', t: 'Writing your chapters', empty: false, say: '', blocks: [] };
        return { no: c.no, t: c.title, empty: !c.blocks.length, say: c.blocks.length ? '' : c.id === 'risks' ? 'Add a risk to include this chapter.' : 'Add a buyer or market details to include this chapter.', blocks: c.blocks.map((b) => {
          const n = Math.max(b.head.length, ...b.rows.map((x) => x.cells.length), 1), num = (i: number) => i > 0 && b.rows.every((x) => !x.cells[i] || x.cells[i].length < 10), long = b.rows.some((x) => x.cells.slice(1).some((y) => y.length > 9));
          return { para: b.kind === 'para' && !!b.text, text: b.text, tab: b.rows.length > 0, title: b.title, note: b.note, min: n > 3 && long ? 120 + (n - 1) * 72 + 'px' : n > 4 ? 104 + (n - 1) * 46 + 'px' : '0',
            grid: long && n > 3 ? `minmax(0, 2fr) repeat(${n - 1}, minmax(0, 1fr))` : n > 4 ? `minmax(84px, 1.5fr) repeat(${n - 1}, minmax(0, 1fr))` : n === 2 ? 'minmax(0, 1fr) minmax(0, 1.5fr)' : `minmax(0, 1.4fr) repeat(${n - 1}, minmax(0, 1fr))`,
            rows: [...(b.head.some((x) => x) ? [{ cells: b.head.map((x) => (n > 4 && /^20\d\d-\d\d$/.test(x) ? x.slice(2) : x)), kind: 'top' }] : []), ...b.rows].map((x) => ({ w: x.kind === 'top' ? 400 : x.kind === 'total' || x.kind === 'head' || x.kind === 'mark' ? 600 : 400, col: x.kind === 'top' ? 'var(--pmut)' : 'var(--ink)',
              line: x.kind === 'top' ? '1px solid var(--ink)' : '1px solid var(--pline)', cells: Array.from({ length: n }, (_, i) => ({ v: (x.cells[i] || '').replace(/[\s\u00a0]+$/, ''), al: num(i) && n > 2 ? 'right' : 'left' })) })) };
        }) };
      })(),
      // The levels are production's own, each with its own line and, with the paywall on, its own price from the price list.
      kinds: st.lv.map((x) => { const pr = paid ? priceOf('report', x.id) : undefined; return { t: x.label, n: plural(x.chapters.length, 'chapter') + (pr ? ', ' + priceLine(pr) : ''), s: x.says, on: level === x.id, line: mine(level === x.id), bg: level === x.id ? 'var(--chip)' : 'var(--field)', tick: level === x.id ? 1 : 0, go: () => { this.bank('level', x.id); this.setState({ view: 'toc' }); } }; }),
      filesT: 'Choose the report type and download', filesS: SHARED.files, files: rep && st.tab2 === 'kind' ? this.filesOf() : null,
      covers: COVERS.map((x) => ({ id: x.id, label: x.label, on: st.cover === x.id, pick: (e: Evt) => this.pick(x.id, e), ring: st.cover === x.id ? '0 0 0 3px var(--bg), 0 0 0 5px var(--fg)' : '0 0 0 1px var(--line)' })),
      details: ([['name', 'Business’s name'], ['activity', 'What it does'], ['address', 'Address'], ['lender', 'Lender'], ['by', 'Prepared by']] as const).map(([id, t]) => ({ t, span: id === 'lender' || id === 'by' ? 'auto' : '1 / -1', v: f[id] || '', ph: id === 'activity' ? AG.doing(a) : '', change: (e: Evt) => this.bank(id, val(e).slice(0, 70)) })),
      coverAlt: 'Cover: ' + (f.name || TITLE), toPick: rep && !st.cover && st.tab2 === 'cover', jump: () => this.pickRef.current?.scrollIntoView({ block: 'start', behavior: this.still() ? 'auto' : 'smooth' }), tuneAgain: () => this.finish(),
      views: VIEWS.map(([id, t]) => ({ t, on: st.view === id, go: see(id), bg: st.view === id ? 'var(--pri)' : 'transparent', col: st.view === id ? 'var(--onpri)' : 'var(--fg)' })), ready: rep, download: this.toFiles,
    };
  }
  render() {
    const c = AG.exampleCase(this.state.ex) ?? AG.exampleCase(AG.examples[0].id);
    const page = <View v={this.renderVals()} />;
    return <PaperShell tier="b">{c ? <ExampleScope c={c} on={!!this.state.ex}>{page}</ExampleScope> : page}</PaperShell>;
  }
}
export type Vals = ReturnType<ReportPreview['renderVals']>;
