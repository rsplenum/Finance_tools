/**
 * The project report on the Desk and Live Paper shell (PAPER1), a preview. The case is production's own `ReportState`
 * (through `adapter.ts`); every figure on the sheet is the live engine's, and the files are the live tool's own.
 * The controller is the reference demo's, typed, with the shell's covers and their flight in place of its own.
 */
import { createRef, type ComponentChildren } from 'preact';
import { Desk, PaperShell, COVERS, drag, dragRow, flyCover, showPressed, keep, paintCovers, whenLettered, type CoverSays } from '../../ui/paper-shell';
import type { CoverStyle, Trade } from '../../doc/cover-art';
import { ExampleScope } from '../../LoadExample';
import { Paper, sheetCount, sheetOfPart } from '../../Paper';
import type { Doc } from '../../doc/doc';
import type { Chapter } from '../../worked/Stack';
import { caseOf, dressOf, insideOf, paperOf, type Made } from './paper';
import { paperOpen } from '../../report/gate';
import { PayReturn, usePayReturn } from '../../PayReturn';
import { InAppNote } from '../../fields';
import { gateOn } from '../../pay';
import { priceLine, priceOf } from '../../../../engine/price';
import { RESUME } from '../../worked/Resume';
import { AskBand } from '../../report/AskBand';
import { Misfits } from '../../report/Misfits';
import { OdopPick } from '../../report/OdopPick';
import { bandsByBox, confirmBand } from '../../report/limits';
import { fileName, reportDoc, type LevelView } from '../../report/document';
import { reportMisfitsOf, type ReportState } from '../../report/model';
import { W } from '../../report/words';
import { DEFAULT_LEVEL } from '../../../../engine/report-compose';
import { carriedId } from '../../report/carry';
import { AG, keyOfBox, type Ans, type Chap, type F, type Run, type Story, type Way } from './adapter';
import { FIELD, HINT, LIST, MONTH, PARTS, TABS2, TITLE, UNIT, base, heads, monthOut, out, padOf, plural, some, tidyIn, typed,
  type ListDef, type Part, type U } from './shape';
import { Instruments, type TabId } from './instruments';
import { OneDownload, WAYS, type Way as FileWay } from './one';
import { Cause, Clients, EndNotes, StepNotes } from './live';
import { verdictOf } from '../../report/Report';
import { lakhCrore } from '../../../../engine/util';
import { View } from './view';
import './report.css';

/** The kept answers' own key: `keep` stores it as `preview:report:v1`, apart from the live tool's draft. */
export const DRAFT = 'report:v1';

type Stage = 'ask' | 'end' | 'report';
type Kept = { id: number; name: string; a: Ans; worse: string };
/** What is kept on the device: production's own state, with the story and the cover in it, and where the walk stands. */
interface Snap { st: ReportState; s: number; q: number; seen: number; pro: boolean; stage: Stage; kept: { id: number; name: string; st: ReportState; worse: string }[] }
interface Core { a: Ans; s: number; q: number; seen: number; pro: boolean; stage: Stage; cover: CoverStyle | null; trade: string; story: Story; kept: Kept[]; worse: string }
interface St extends Core {
  open: boolean; ph: boolean; ed: { id: string; t: string } | null; card: F; tried: boolean; said: string; base: Ans | null; way: string;
  view: string; chip: string; pg: number; flying: boolean; kind: FileWay; paid: number; ready: boolean; r: Run | null; rf: F | null; most: number; w: Way[]; lv: LevelView[]; wd: Chap[];
  room: ReturnType<typeof AG.room>; tab: string; tab2: string; chap: string; moreQ: boolean;
  /** Your details shows the answers there are; the fields still empty stand in their places only when asked for (UX-89.3). */
  blanks: boolean;
  /** A page of the report at twice its width, read by moving it, where an A4 page's own type is too small to read. */
  big: boolean;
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

// What the screen is handed, part by part.
type H = (e: Evt) => void;
interface Bits { v: string; focus: H; change: H; blur: () => void }
interface Mini extends Bits { t: string; pre: string; post: string; wd: string }
interface Item { drop: () => void; name: string; named: boolean; nameT: string; amtT: string; nf: Partial<Bits>; nw: string; amt: Bits; mini: Mini[] }
interface Block { fact: boolean; sel: boolean; inp: boolean; txt: boolean; list: boolean; say: boolean; w: number; opts: { id: string; t: string }[]; items: Item[];
  unit: string; v: string; t: string; k: string; cls: string; blank?: boolean; long?: boolean; mode: 'text' | 'decimal' | 'numeric'; change?: H; focus?: H; blur?: () => void }
interface Res { t: string; col: string; bar: boolean; segs: { c: string }[]; facts: { k: string; v: string; al: string }[] }
interface Opt { t: string; on: boolean; line: string; bg: string; go: () => void }

/** The buyer back from paying (pay.ts, as the live tool): the kept answers return and the files open. A hook, so a small part of its own. */
function PayHost({ kept, restore, open }: { kept: boolean; restore: () => void; open: () => void }) {
  usePayReturn('rep', kept, restore, open);
  return <div class="tw"><PayReturn pre="rep" onOpen={open} /></div>;
}

export class ReportPreview extends Desk<object, St> {
  rootRef = createRef<HTMLDivElement>(); sideRef = createRef<HTMLDivElement>(); pageRef = createRef<HTMLDivElement>(); winRef = createRef<HTMLDivElement>(); realRef = createRef<HTMLDivElement>(); inRef = createRef<HTMLDivElement>();
  coverRef = createRef<HTMLCanvasElement>(); pickRef = createRef<HTMLDivElement>(); closeRef = createRef<HTMLButtonElement>(); airRef = createRef<HTMLCanvasElement>();
  private past: Ans[] = []; private sig = ''; private fonts = 0; private tick = 0; private touched = 0; private told = 0; private fresh = false;
  private was: Ans | null = null; private ran: Ans | null = null; private ran2: Ans | null = null; private wb: Ans | null = null; private wa: Ans | null = null; private ws: Story | null = null;
  private ga: Ans | null = null; private gp: Record<string, string> = {}; private saved: unknown[] | null = null;

  constructor() {
    super();
    const k = keep.read<Snap>(DRAFT), held = k && k.st && coreOf(k) && !isBlank(coreOf(k)!.a) ? k : null;
    this.state = { ...FRESH(), open: false, ph: this.phone(), ed: null, card: {}, tried: false, said: '', base: null, way: '', view: 'info', chip: '', pg: 0, flying: false, kind: 'pdf', paid: 0, ready: false, r: null, rf: null, most: 0, w: [],
      lv: [], wd: [], room: undefined, tab: 'change', tab2: 'cover', chap: '', moreQ: false, blanks: false, big: false, ex: '', own: null, held };
  }
  componentDidMount() {
    // As the live tool: `?example=<id>` opens that case, an industry page's own figures and a guide's carried ones with it.
    const id = new URLSearchParams(location.search).get('example');
    if (id && (AG.examples.some((e) => e.id === id) || carriedId(id))) this.load(id);
    whenLettered(() => { this.fonts = 1; });
    this.tick = window.setInterval(() => this.beat(), 50); this.watchDesk(); addEventListener('paid', this.paidNow); addEventListener('keydown', this.esc);
  }
  componentWillUnmount() { removeEventListener('paid', this.paidNow); removeEventListener('keydown', this.esc); for (const el of [document.documentElement, document.body]) el.style.overflow = ''; clearInterval(this.tick); this.halt(); super.componentWillUnmount(); }
  protected relay() { this.sig = ''; this.endFlight(); const ph = this.phone(); if (ph !== this.state.ph) this.setState({ ph, open: false }); }
  private halt() { this.clear(); this.endFlight(); }

  // ---- the order of things ----
  parts(): Part[] { const f = this.state.a.f; return PARTS.filter((p) => !p.when || p.when(f, this.state)); }
  ok(k: string, f: F, pro: boolean): boolean {
    if (k[0] === '#') return k === '#products' ? !typed(f) : k === '#draws' ? (pro || !!this.state.a.draws.length) && f.holiday !== '0' : true;
    // The Tarun question is asked only when the loan and the limit pass Tarun's ceiling, as the live tool asks it.
    if (k === 'tarun' && !AG.asksTarun(this.state.a)) return false;
    const D = FIELD[k]; return !!D && (!D.when || D.when(f, pro)) && (!D.pro || pro || !!f[k]);
  }
  asks(p: Part): string[][] {
    const { f } = this.state.a, pro = this.state.pro;
    return [...p.asks, ...(p.pro ?? []).filter((q) => pro || this.keysIn(q).length)].map((q) => q.filter((k) => this.ok(k, f, pro))).filter((q) => q.length);
  }
  gaps() { const { a } = this.state; if (this.ga !== a) { this.ga = a; this.gp = AG.problems(a); } return this.gp; }
  keysIn(q: string[]): string[] { const P = this.gaps(); return q.flatMap((k) => (LIST[k] ? Object.keys(P).filter((x) => LIST[k].gap.test(x)) : P[k] ? [k] : [])); }
  nm(k: string, short?: boolean): string { const D = FIELD[k], x = (short && D.s) || D.t; return typeof x === 'function' ? x(this.state.a.f) : x; }
  private sm: { k: unknown[]; s: ReportState } | null = null;
  /** The live tool's state for the case in hand, one object for as long as the case stands still, so a live part works a figure once. */
  st(a = this.state.a): ReportState {
    const z = this.state, k = [a, z.story, z.cover, z.trade]; if (this.sm && k.every((x, i) => x === this.sm!.k[i])) return this.sm.s;
    const s = caseOf(AG.st(a), z, () => AG.tradeGuess(a)); this.sm = { k, s }; return s;
  }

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
  goto(s: number, q = 0, quiet?: boolean) { this.setState((x) => ({ s, q, stage: 'ask', seen: Math.max(x.seen, s), tried: false, said: '', card: {} })); this.fresh = true; if (!quiet) { this.shut(); this.up(); this.point(); } }
  point() { setTimeout(() => { const i = this.rootRef.current?.querySelector<HTMLInputElement>('input[data-ask]'); if (i && !this.phone()) i.focus({ preventScroll: true }); }, 70); }
  /** On a wide screen the report opens with its paper, chapters and Download in one view: the page comes up to the desk's top edge. */
  top() { const y = this.rootRef.current?.getBoundingClientRect().top ?? 0; if (!this.phone() && y < 0) window.scrollBy({ top: y, behavior: this.still() ? 'auto' : 'smooth' }); }
  up() { if (this.phone()) window.scrollTo({ top: 0, behavior: this.still() ? 'auto' : 'smooth' }); }
  step(d: number) {
    const P = this.parts(); let { s, q } = this.state; const now = this.asks(P[s])[q] || [], list = now.find((k) => LIST[k]), half = !!list && some(this.state.card);
    if (d > 0 && half && list && !this.addL(list)) return;
    if (d > 0 && !half && !this.state.tried && this.keysIn(now).length) { this.setState({ tried: true }); return; }
    q += d; while (s >= 0 && s < P.length && (q < 0 || q >= this.asks(P[s]).length)) { s += d; q = d > 0 ? 0 : s >= 0 && s < P.length ? this.asks(P[s]).length - 1 : 0; }
    if (s < 0) return; if (s >= P.length) return this.finish(); this.goto(s, q);
  }
  finish() { this.setState({ stage: 'end', tab: 'change', worse: '', said: '', seen: 99 }); this.fresh = true; this.shut(); this.up(); }
  /** An example opens at its answer, marked as one and never kept; the reader's own case waits behind it, as on the live tool. */
  load(id: string) {
    const a = AG.example(id); if (!a) return;
    this.halt(); this.mark();
    this.setState((s) => ({ ...FRESH(), a, ...dressOf(a.st), ex: id, own: s.ex ? s.own : pickCore(s), held: null, tab: 'change', tab2: 'cover', chap: '', open1: '', pro: s.pro, stage: 'end', base: null, way: '', seen: 99, blanks: false, big: false, ed: null, card: {}, view: 'glance', rise: false, ready: false }));
    this.touched = 0; this.fresh = true; this.up();
  }
  /** Start again: the first screen, empty. With an example on screen, back to the reader's own answers if there are any. */
  reset() {
    this.halt(); this.mark(); const c = this.coverRef.current; if (c) c.width = 0;
    this.setState((s) => ({ ...(s.ex && s.own && !isBlank(s.own.a) ? s.own : FRESH()), pro: s.pro, ex: '', own: null, held: null, r: null, rf: null, w: [], blanks: false, big: false, ed: null, card: {}, base: null, way: '', rise: false, ready: false, view: 'glance' }));
    this.touched = 0; this.fresh = true;
  }
  /** Carry on with the kept answers, or start fresh and remove them from the device (the live tool's card, its words). */
  carryOn = () => { const c = this.state.held && coreOf(this.state.held); if (c) { this.setState({ ...c, held: null, ex: '', own: null, base: null, way: '' }); this.touched = 0; this.fresh = true; } };
  startFresh = () => { keep.drop(DRAFT); this.saved = null; this.setState({ held: null }); };
  /** The report opens on its first page at once, with nothing moving (UX-87.3); only a cover picked flies (UX-88.3). */
  report() { this.shut(); this.setState((s) => ({ stage: 'report', view: s.cover ? 'cover' : 'pages', pg: 0, chip: '', worse: '', tab2: 'cover', lv: AG.levels(s.a, s.story) })); this.up(); this.top(); for (const el of [this.realRef.current, this.winRef.current]) if (el) el.scrollTop = 0; }
  go1(tab: string) { this.setState({ tab }); }
  seek(id: string) { if (this.phone()) return; setTimeout(() => { const w = this.winRef.current, h = w?.querySelector(`[data-s="${id}"]`); if (w && h) w.scrollTo({ top: w.scrollTop + h.getBoundingClientRect().top - w.getBoundingClientRect().top - 8, behavior: this.still() ? 'auto' : 'smooth' }); }, 120); }
  go2(tab2: string) {
    this.setState((s) => ({ tab2, chap: tab2 === 'words' ? s.chap || s.wd[0]?.id || '' : s.chap }));
    if (tab2 === 'words') this.show('words', 0); else this.show(this.state.cover ? 'cover' : 'pages', 0);
  }
  openCh(id: string) { this.setState({ chap: id, moreQ: false }); this.show('words', 0); const w = this.rootRef.current?.querySelector('[data-words]'); if (w) w.scrollTop = 0; }
  /** The report's pages as the live tool lays them out: the same document, draft mark and example stamp (report/Report.tsx). */
  private made: (Made & { key: unknown[] }) | null = null;
  paper() {
    const st = this.state, key = [st.a, st.story, st.cover, st.trade, st.ex];
    if (this.made && key.every((k, i) => k === this.made!.key[i])) return this.made;
    const s = this.st();
    return (this.made = { key, ...paperOf(s, AG.previewOf(s), AG.today(), !!st.ex) });
  }
  /** The rows that swipe (the chapters, the bookmarks on a phone): bound once each, and kept at their pressed button. */
  private swipes: Record<string, { el: HTMLElement; off: () => void } | undefined> = {};
  private rowRefs: Record<string, (el: HTMLElement | null) => void> = {};
  rowOf(k: string) { return (this.rowRefs[k] ??= (el) => { const was = this.swipes[k]; if (was?.el === el) return; was?.off(); this.swipes[k] = el ? { el, off: dragRow(el) } : undefined; }); }
  componentDidUpdate(_p: unknown, was: St) {
    const st = this.state;
    if (was.pg !== st.pg || was.view !== st.view || was.chip !== st.chip) showPressed(this.swipes.row?.el ?? null, !this.still());
    if (was.s !== st.s || was.stage !== st.stage) showPressed(this.swipes.rail?.el ?? null, !this.still());
    if (this.flight && (st.view !== 'cover' || st.stage !== 'report' || was.open !== st.open)) this.endFlight();
    if (was.open !== st.open) { this.opened(); if (st.open) showPressed(this.swipes.row?.el ?? null, false); }
    this.fit();
    if (!was.blanks && st.blanks) this.firstBlank();
  }
  /** A page enlarged from its top left, where its reading starts, and put back whole. */
  private enlarge() { this.setState((s) => ({ big: !s.big }), () => { const el = this.realRef.current; if (el) el.scrollLeft = 0; }); }
  /** The empty fields asked for: the first of them comes into the sheet's view, and takes the keys where there are keys. */
  private firstBlank() {
    const w = this.winRef.current, el = w?.querySelector<HTMLElement>('[data-blank]'); if (!w || !el) return;
    w.scrollTo({ top: w.scrollTop + el.getBoundingClientRect().top - w.getBoundingClientRect().top - w.clientHeight / 3, behavior: this.still() ? 'auto' : 'smooth' });
    if (!this.state.ph) el.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
  }
  /** A long answer on the sheet wraps to as many lines as it needs; none is cut short (UX-87.2). */
  private fit() { this.winRef.current?.querySelectorAll<HTMLTextAreaElement>('textarea.fit').forEach((t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }); }
  /** The paper as the pages show it: whole once paid for, else the free preview with the first paid part on a sheet of its own (UX-87.2). */
  private gated: { M: Made; whole: boolean; doc: Doc; at: Map<string, number>; n: number; free: number; C: Chapter[] } | null = null;
  gate() {
    // An example is free to download, so every chapter of it reads here too (UX-89.6).
    const M = this.paper(), whole = !!this.state.ex || (this.state.paid >= 0 && paperOpen(M.file));
    if (this.gated && this.gated.M === M && this.gated.whole === whole) return this.gated;
    const doc = whole ? M.doc : M.shown, at = sheetOfPart(doc), n = sheetCount(doc), next = M.doc.parts[M.free], free = whole || !next ? Infinity : at.get(next.name) ?? Infinity;
    const toc = !!M.doc.parts[0]?.blocks.some((b) => b.kind === 'contents');
    // An example's second sheet carries its example line above the contents: it is still the contents.
    const C = M.chaps.map((c, i): Chapter => (i === 1 && toc && c.short === 'Cover' ? { ...c, name: 'Table of contents', short: 'Contents' } : c));
    return (this.gated = { M, whole, doc, at, n, free, C });
  }
  /** The pages in reading order, one in view at a time: the cover, the contents, the reader's own details, then each
   *  open page; behind payment, one closed page for each chapter. */
  order(): { view: string; pg: number }[] {
    const g = this.gate(), sheets: number[] = [];
    for (let i = 0; i < Math.min(g.n, g.free); i++) sheets.push(i);
    if (g.free < g.n) for (const c of g.C) { const sh = g.at.get(c.part) ?? c.sheet; if (sh >= g.free && sh < g.n && !sheets.includes(sh)) sheets.push(sh); }
    const L = sheets.map((pg) => ({ view: pg === 0 && this.state.cover ? 'cover' : 'pages', pg }));
    L.splice(Math.min(L.length, g.C.some((c) => c.short === 'Contents') ? 2 : 1), 0, { view: 'info', pg: 0 });
    return L;
  }
  /** One page in view, from its top (UX-87.2): never a stack that can rest between two pages. */
  show(view: string, pg: number, chip = '') {
    this.setState({ view, pg, chip });
    for (const el of [this.realRef.current, this.winRef.current]) if (el) el.scrollTop = 0;
  }
  turn(c: Chapter) { const g = this.gate(), pg = g.at.get(c.part) ?? c.sheet; this.show(pg === 0 && this.state.cover ? 'cover' : 'pages', pg, c.part); }
  stepPage(d: number) {
    const L = this.order(), st = this.state, i = L.findIndex((o) => o.view === st.view && (o.view === 'info' || o.pg === st.pg)), to = L[(i < 0 ? 0 : i) + d];
    if (to) this.show(to.view, to.pg);
  }
  /** A swipe left or right on the page turns it; up and down still scroll a long page. */
  private sw: { x: number; y: number } | null = null;
  swipe = { onTouchStart: (e: TouchEvent) => { const p = e.touches[0]; this.sw = this.state.stage !== 'report' || this.state.big || e.touches.length !== 1 || (e.target as HTMLElement).closest('table, input[type=range]') || e.target === document.activeElement ? null : { x: p.clientX, y: p.clientY }; },
    onTouchEnd: (e: TouchEvent) => { const s = this.sw, p = e.changedTouches[0]; this.sw = null; if (!s || !p) return; const dx = p.clientX - s.x, dy = p.clientY - s.y; if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) this.stepPage(dx < 0 ? 1 : -1); },
    onTouchCancel: () => { this.sw = null; } };
  /** From the answer, back to the last question asked. */
  lastAsk() { const P = this.parts(); for (let i = P.length - 1; i >= 0; i--) { const n = this.asks(P[i]).length; if (n) { this.goto(i, n - 1); return; } } }

  /** A payment landed: the pages open for this paper, as on the live tool. */
  paidNow = () => this.setState({ paid: Date.now() });
  tell(path: string, v: unknown) { this.setState((s) => ({ story: AG.storySet(s.story, path, v), held: null })); this.told = performance.now(); }
  /** Back from paying: the report's own screen, where its one button is in view. */
  toFiles = () => { if (this.state.stage !== 'report') this.report(); };

  // ---- the engine: the whole answer for every change ----
  think() {
    const { a, story, stage } = this.state, now = performance.now();
    if (this.ran !== a && now - this.touched >= 130) {
      this.ran = a; const clean = !Object.keys(this.gaps()).length; let r: Run | null = null, most = this.state.most;
      try { if (clean) r = AG.run(a); if (r?.ready) most = AG.largest(a) || 0; } catch { r = null; }
      this.setState((s) => ({ r, rf: a.f, most, ...(r?.ready ? {} : { room: undefined, w: clean ? s.w : [] }) })); return;
    }
    // The rest follows a moment later, so the answer itself is never kept waiting.
    if (this.ran === a && this.ran2 !== a && this.state.r?.ready && stage !== 'ask') {
      this.ran2 = a; let { w } = this.state, room: St['room']; const b = this.state.base || a;
      try { room = AG.room(a); if (this.wb !== b) { this.wb = b; w = AG.meets(b) ? [] : AG.ways(b); } } catch { /* the answer stands without them */ }
      this.setState({ w, room }); return;
    }
    if (stage === 'report' && this.ran === a && now - Math.max(this.touched, this.told) > 320 && (this.wa !== a || this.ws !== story)) {
      this.wa = a; this.ws = story; try { this.setState({ wd: AG.words(a, story), lv: AG.levels(a, story) }); } catch { /* keep the last */ }
    }
  }
  hold() { if (!this.state.base) this.setState((s) => (s.base ? null : { base: s.a })); }
  take(o: Way) { this.hold(); this.mark(); this.setState({ a: o.a, way: o.id, worse: '' }); this.touched = 0; }
  /** A detail of the document, or the most the promoters can bring: written to the case and to the figures first given, so "My figures" keeps it. */
  bank(k: string, v: string) { this.setState((s) => { const put = (x: Ans) => AG.norm({ ...x, f: { ...x.f, [k]: v } }); return { a: put(s.a), base: s.base ? put(s.base) : null, held: null }; }); this.touched = performance.now(); }

  // ---- the sheet: where it stands, and on a phone the screen it opens as ----
  anchor(): number {
    const box = this.inRef.current; if (!box) return 0;
    const at = (el: Element) => el.getBoundingClientRect().bottom - box.getBoundingClientRect().top, last = (x: string): Element | undefined => { const L = box.querySelectorAll(x); return L[L.length - 1]; };
    if (this.state.stage === 'end') { const el = last('[data-k="res"]'); return el ? at(el) + 30 : 0; }
    const { a, s, q } = this.state, P = this.parts()[s]; if (!P) return 0;
    for (const k of this.asks(P).slice(0, q + 1).flat().reverse()) { const el = LIST[k] ? last(`[data-k="${LIST[k].key}"]`) : a.f[k] ? last(`[data-k="${k}"]`) : undefined; if (el) return at(el) + 30; }
    const h = box.querySelector(`[data-s="${P.id}"]`); return h ? at(h) + (this.state.ph ? 57 : 88) : 0;
  }
  /*
   * On a phone the sheet, or the report's page, stands in a strip at the top of the screen (UX-88.2). A tap or a pull
   * down opens it to the whole screen; Close, Escape or a pull up shuts it where the reader stood. The strip and the
   * screen are one element whose height alone moves, over content already laid out at its full size: nothing in it is
   * ever hidden, clipped away or waited for, so there is no state in which it opens empty.
   */
  private lid: HTMLButtonElement | null = null; private unlid: (() => void) | null = null;
  private low = 0; private y = 0; private pulled = false; private back = false; private slide: Animation | null = null;
  lidRef = (el: HTMLButtonElement | null) => {
    if (el === this.lid) return; this.unlid?.(); this.unlid = null; this.lid = el; if (!el) return;
    let from = 0, open = false;
    const at = (dy: number) => Math.min(innerHeight, Math.max(this.low, from + dy));
    this.unlid = drag([el], { upright: true, down: () => ({}),
      start: () => { const s = this.sideRef.current; if (!s) return; this.slide?.cancel(); open = this.state.open; from = s.offsetHeight; if (!open) { this.pulled = true; this.lift(s); } },
      move: (_g, dy) => { const s = this.sideRef.current; if (s) s.style.height = at(dy) + 'px'; },
      end: (_g, v) => { const s = this.sideRef.current; this.pulled = false; if (!s) return; const d = s.offsetHeight - from; if (open ? d < -70 || v < -0.4 : d > 70 || v > 0.4) { if (open) this.close(); else this.glide(innerHeight); } else if (open) this.glide(innerHeight); else this.close(); } });
  };
  /** The height goes from where it is to `to`, and leaves nothing behind: at rest the stylesheet alone says how tall it is. */
  private glide(to: number, then?: () => void) {
    const s = this.sideRef.current; if (!s) { then?.(); return; }
    const from = s.offsetHeight; this.slide?.cancel(); s.style.height = to === innerHeight ? '' : to + 'px';
    if (this.still() || from === to) { then?.(); return; }
    const a = this.slide = s.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 280, easing: 'cubic-bezier(.32, .72, 0, 1)' });
    a.onfinish = () => { this.slide = null; then?.(); };
  }
  /** Off the page and over it: how tall the strip was, where the page was, and where the work under the strip stood. */
  private lift(s: HTMLElement) { this.low = s.offsetHeight; this.y = scrollY; this.under = (this.midEl()?.getBoundingClientRect().top ?? 0) + scrollY; this.setState({ open: true }); }
  private under = 0; private midEl = () => this.rootRef.current?.querySelector<HTMLElement>('.mf-mid') ?? null;
  openSide = () => { const s = this.sideRef.current; if (s && !this.state.open) this.lift(s); };
  /** Shut at once, on the way to another screen. */
  shut = () => { if (this.state.open) this.setState({ open: false }); };
  /** Shut by the reader: back up to the strip, and the page where it was. */
  close = () => { if (this.state.open) this.glide(this.low, () => { this.back = true; this.shut(); }); };
  tapLid = () => (this.state.open ? this.close() : this.openSide());
  private esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.state.open) this.close(); };
  /** The strip opened or shut: the page behind keeps its place and stands still, and focus goes in and comes back. */
  private opened() {
    const { open, ph } = this.state, s = this.sideRef.current, mid = this.midEl(); this.sig = ''; if (!s || !mid) return;
    for (const el of [document.documentElement, document.body]) el.style.overflow = open ? 'hidden' : '';
    if (open) {
      mid.style.marginTop = Math.max(0, this.under - mid.getBoundingClientRect().top - scrollY) + 'px'; scrollTo({ top: this.y, behavior: 'instant' });
      for (const el of [s, this.winRef.current, this.realRef.current]) if (el) el.scrollTop = 0;
      this.closeRef.current?.focus({ preventScroll: true });
      if (!this.pulled) { s.style.height = this.low + 'px'; this.glide(innerHeight); }
    } else {
      this.slide?.cancel(); this.slide = null; s.style.height = ''; mid.style.marginTop = ''; this.fresh = true;
      if (this.back && ph) { scrollTo({ top: this.y, behavior: 'instant' }); this.lid?.focus({ preventScroll: true }); }
      this.back = false;
    }
  }
  beat() {
    const st = this.state, w = this.winRef.current; if (!w) return; this.think();
    // Only the reader's own case is kept, never an example and never while a kept draft waits to be taken or dropped.
    if (!st.ex && !st.held) {
      const now = [st.a, st.s, st.q, st.pro, st.stage, st.cover, st.trade, st.story, st.kept];
      if (!this.saved || now.some((x, i) => x !== this.saved![i])) {
        this.saved = now;
        if (isBlank(st.a) && !st.kept.length) keep.drop(DRAFT);
        else keep.write(DRAFT, { st: this.st(), s: st.s, q: st.q, seen: st.seen, pro: st.pro, stage: st.stage, kept: st.kept.map((k) => ({ id: k.id, name: k.name, st: AG.st(k.a), worse: k.worse })) } satisfies Snap);
      }
    }
    // Beside the questions the sheet follows the answer in hand; in a phone's strip the row just answered stands under its part's name.
    // Under the answer the strip stands at the loan, which the sliders move.
    if (st.ph && !st.open && this.seenA !== st.a) { this.seenA = st.a; this.fresh = true; }
    if (this.fresh && st.stage !== 'report' && !st.open) {
      this.fresh = false; const loan = st.ph && st.stage === 'end' ? w.querySelector<HTMLElement>('.hd[data-s="loan"]')?.parentElement : null;
      w.scrollTo({ top: loan ? loan.offsetTop : st.stage === 'end' ? 0 : Math.max(0, st.ph ? this.anchor() - 24 - w.clientHeight : this.anchor() - w.clientHeight * 0.72), behavior: this.still() || st.ph ? 'auto' : 'smooth' });
    }
    // The covers are drawn whenever what they say, or a canvas they stand on, has changed: a thumbnail back on screen is a new, empty canvas.
    const p = this.pageRef.current, root = this.rootRef.current; if (st.stage !== 'report' || !p || !root) return;
    const sig = () => [JSON.stringify(this.says()), st.cover, p.offsetWidth, p.offsetHeight, this.fonts, ...[...root.querySelectorAll<HTMLCanvasElement>('canvas[data-thumb]')].map((c) => c.width + 'x' + c.offsetWidth)].join();
    if (sig() !== this.sig) { this.paint(); this.sig = sig(); }
  }
  private seenA: Ans | null = null;
  // ---- the cover: the shell draws it, on the page and on each thumbnail ----
  says(): CoverSays {
    const { a, trade } = this.state, f = a.f, g = (k: string) => (f[k] || '').trim();
    return { title: TITLE, name: g('name'), addr: g('address'), bank: g('lender'), by: g('by') && 'Prepared by ' + g('by'), does: AG.doing(a), trade: (trade || AG.tradeGuess(a)) as Trade, loan: f.amount ? '₹' + AG.tidy(f.amount) + ' term loan' : '' };
  }
  paint() { const root = this.rootRef.current; if (root) paintCovers(root, this.says(), this.flight ? undefined : { canvas: this.coverRef.current, id: this.state.cover }); }
  /** A cover picked flies from its thumbnail to the page in grains (UX-88.3); the one in use, tapped again, comes off. */
  pick(id: CoverStyle, e: Evt) {
    const from = (e.currentTarget as HTMLElement).querySelector('canvas'); this.endFlight(); this.sig = '';
    if (this.state.cover === id) { const c = this.coverRef.current; if (c) c.width = 0; this.setState({ cover: null, view: 'pages', pg: 0, chip: '', held: null }); return; }
    this.setState({ cover: id, ready: true, held: null, view: 'cover', pg: 0, chip: '', flying: true }, () => {
      const page = this.coverRef.current, air = this.airRef.current; if (!from || !page || !air) { this.setState({ flying: false }); return; }
      let landed = false;
      const stop = flyCover({ from, page, out: page, air, id, says: this.says(), still: this.still(), land: () => { landed = true; this.flight = null; this.clearAir(); this.sig = ''; this.setState({ flying: false }); } });
      if (!landed) this.flight = stop;
    });
  }
  private flight: (() => void) | null = null;
  /** The canvas the grains cross lies over the whole screen, so it has no size at all between flights. */
  private clearAir() { const c = this.airRef.current; if (c) { c.width = c.height = 0; c.style.width = c.style.height = '0'; } }
  /** Another pick, another page, a resize or a way out: the cover is simply there. */
  private endFlight() { if (!this.flight) return; this.flight(); this.flight = null; this.clearAir(); this.sig = ''; this.setState({ flying: false }); }

  // ---- what the sheet shows ----
  sumOf(p: Part): string {
    const { a } = this.state, f = a.f, pick = (k: string) => (FIELD[k].opts?.(f, a) ?? []).find((x) => x[0] === f[k])?.[1] ?? '';
    const n = (PARTS.find((x) => x.id === 'cost')?.asks[0] ?? []).filter((k) => f[k]);
    const own: Record<string, () => string> = { business: () => pick('borrower'), scheme: () => pick('scheme'), cost: () => (n.length === 1 ? out('rs', f[n[0]]) : n.length ? plural(n.length, 'item') : ''), loan: () => out('rs', f.amount),
      running: () => (a.cards.length ? plural(a.cards.length, 'loan') : a.noLoans ? 'None' : ''), backs: () => (f.scheme === 'mudra' ? '' : pick('security')),
      sales: () => (typed(f) ? out('rs', f.sales) : a.products.length ? plural(a.products.length, 'product') : ''), costs: () => (heads(f) ? 'Head by head' : f.variable ? f.variable + '% of sales' : ''),
      bank: () => (AG.ratios.some((x) => f['m.' + x.id]) ? 'Your benchmarks' : 'Default benchmarks') };
    return own[p.id]?.() ?? '';
  }
  blocks(p: Part): Block[] {
    const { a, pro } = this.state, f = a.f, L: Block[] = [];
    const nil: Block = { fact: false, sel: false, inp: false, txt: false, list: false, say: false, w: 400, opts: [], items: [], unit: '', v: '', t: '', k: '', cls: '', mode: 'text' };
    [...p.asks, ...(p.pro ?? [])].flat().filter((k) => this.ok(k, f, pro) && (p.asks.flat().includes(k) || pro || !!f[k])).forEach((k) => {
      const G = LIST[k];
      if (G) {
        const X = this.rows(G);
        if (!X.length) { if (G.key === 'draws') { if (pro) L.push({ ...nil, fact: true, txt: true, k: 'draws', t: 'Drawn in stages', v: 'No' }); return; } const none = a.noLoans && G.key === 'cards'; L.push({ ...nil, fact: true, txt: true, blank: !none, k: G.key, t: G.key === 'cards' ? 'Loans running' : 'Products', v: none ? 'None' : 'Not given' }); return; }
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
      // Nothing given and nothing assumed is a blank; the one being typed in is never taken away from under the hand.
      const D = FIELD[k], blank = !f[k] && !base(k) && !D.orT && this.state.ed?.id !== 's' + k, z: Block = { ...nil, fact: true, k, t: this.nm(k, true), cls: f[k] ? '' : 'as', blank };
      if (D.u === 'pick') {
        const o = D.opts?.(f, a) ?? [], cur = f[k] || base(k), has = o.some((x) => x[0] === cur);
        L.push({ ...z, sel: true, blank: !has, v: has ? cur : '~', opts: [...(has ? [] : [{ id: '~', t: 'Choose' }]), ...o.map(([id, t]) => ({ id, t }))], change: (e) => { this.mark(); this.setF(k, val(e) === '~' ? '' : val(e)); } });
      } else L.push({ ...z, inp: true, long: D.u === 'text', mode: padOf(D.u), ...this.fieldF(k, 's') });
    });
    return L;
  }
  /** The question a way left open, answered (the live tool's own: `pendingOf` and `answerPending`). */
  answer() { const t = AG.tidy(this.state.card['~pend'] || ''); if (!t || !AG.money(t)) return; this.mark(); this.setState((s) => ({ a: AG.answer(s.a, t), card: {}, way: '', held: null })); this.touched = 0; }
  private files: { a: Ans; p: ReturnType<typeof AG.preview> } | null = null;
  /** The one button that makes the file or opens its payment (UX-88.4): the live tool's own document, names and paywall. */
  getOf(): ComponentChildren {
    const { a } = this.state; if (this.files?.a !== a) this.files = { a, p: AG.preview(a) };
    const p = this.files.p, s = this.st(), missed = !!p.view && (!!p.misses || !!p.runsOut), said = missed ? verdictOf(p)?.work : undefined;
    if (!p.view || p.blocked) return <p class="mut">{p.blocked ? 'No document while the two independent calculations do not agree.' : 'Download the PDF, Excel and Word copies here once the report has figures.'}</p>;
    return <OneDownload level={s.level ?? DEFAULT_LEVEL} way={this.state.kind} doc={(today, preview) => reportDoc(s, p, today, preview)} name={(kind) => fileName(s, p, kind)}>
      {said && !this.state.ph && <p class="bad">{said}</p>}
      <div class="tw"><InAppNote id="rep-in-app" /></div>
    </OneDownload>;
  }
  renderVals() {
    const st = this.state, { a, s, q, stage, r, pro } = st, f = a.f, rf = st.rf || f, P = this.parts(), part = P[s] || P[0], G = this.gaps(), ask = stage === 'ask' ? this.asks(part)[q] || [] : [], phone = st.ph, rep = stage === 'report', peek = phone && !st.open;
    const done = !Object.keys(G).length && !!r && r.ready, R = done ? r : null, left = (p: Part) => this.asks(p).reduce((t, x) => t + this.keysIn(x).length, 0), idx = (p: Part) => P.indexOf(p), touched = (p: Part) => idx(p) <= st.seen || stage !== 'ask';
    const mine = (c: boolean) => (c ? 'var(--hot)' : 'var(--line)'), str = (x: string | ((f: F) => string) | undefined) => (typeof x === 'function' ? x(f) : x || ''), lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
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
      const ok = R.meets, miss = checks.some((c) => !c.ok && !c.wait), out1 = R.runsOut, low = r?.checks.find((x) => x.id === 'dscrLowest'), kp = r?.kpis.find((x) => x.id === 'cost');
      return { t: out('rs', rf.amount) + (!miss && out1 ? ': cash runs out in ' + out1 : ' ' + lower(R.head)), col: ok ? 'var(--good)' : 'var(--bad)', bar: stage !== 'end',
        segs: [...checks].sort((x, y) => (x.ok ? 0 : x.wait ? 1 : 2) - (y.ok ? 0 : y.wait ? 1 : 2)).map((c) => ({ c: c.ok ? 'var(--good)' : c.wait ? 'var(--pline)' : 'var(--bad)' })),
        facts: fact([['Project cost', kp?.value ?? ''], ['Lowest DSCR', low?.value ?? ''], [(f.way || 'emi') === 'emi' ? 'EMI a month' : 'First instalment', r?.due?.paid ?? '']]) };
    })();
    const need = P.flatMap((p, si) => this.asks(p).map((x, qi) => ({ x, si, qi, p, k: this.keysIn(x) })).filter((z) => z.k.length).map((z) => ({ t: LIST[z.x[0]] ? z.p.name : FIELD[z.k[0]] ? this.nm(z.k[0], true) : z.p.name, s: z.p.name, go: () => this.goto(z.si, z.qi) })));
    const live = !need.length && stage === 'end' && (done || !!st.base);
    // The report's strip on a phone is always its cover, whichever page was read last: that page is kept for the next opening (UX-89.1).
    const show = !rep ? 'info' : peek ? (st.cover ? 'cover' : 'pages') : st.view, shownPg = rep && peek ? 0 : st.pg;
    const at = Object.fromEntries(['cover', 'pages', 'words', 'info'].map((id) => { const on = id === show || (rep && st.flying && id === 'pages'); return [id, { vis: on ? 'visible' : 'hidden', op: on ? 1 : 0, on: rep && !peek && id === show ? ' on' : '' }]; })) as Record<string, { vis: string; op: number; on: string }>;
    const level = f.level || DEFAULT_LEVEL, paid = gateOn(), single = ask.length === 1 && facts.length === 1 && !odop;
    // The report's own pages, the live tool's, one in view at a time: the cover, the contents and At a glance to read, the rest open with the download.
    const G2 = rep ? this.gate() : null, M = G2?.M ?? null, whole = !!G2?.whole, order = G2 ? this.order() : [], cur = order.findIndex((o) => o.view === st.view && (o.view === 'info' || o.pg === st.pg));
    const C = G2?.C ?? [], sheetOf = (c: Chapter) => G2?.at.get(c.part) ?? c.sheet, shut = (c: Chapter) => !!G2 && sheetOf(c) >= G2.free;
    const here = st.view === 'cover' ? C[0] : st.view !== 'pages' ? undefined : C.find((c) => c.part === st.chip && sheetOf(c) === st.pg) ?? C.find((c) => sheetOf(c) === st.pg) ?? [...C].reverse().find((c) => sheetOf(c) < st.pg);
    // A chapter behind payment: its number, its name and what it holds, read from the paper itself (UX-89.6).
    const lock = G2 && M && here && st.view === 'pages' && !peek && st.pg >= G2.free ? { k: here.part, no: /^(\d+)\./.exec(here.name)?.[1] ?? '', t: here.name.replace(/^\d+\.\s*/, ''), items: insideOf(M.doc.parts.find((x) => x.name === here.part)) } : null;
    // A numbered chapter is its number, and only the glance its name: two chapters that share a page never share a label.
    const short = (c: Chapter) => (/at a glance/i.test(c.name) ? 'At a glance' : /^(\d+)\./.exec(c.name)?.[1] ?? c.short);
    const chip = (t: string, tip: string, on: boolean, go: () => void, lock = false) => ({ t, tip, on, go, bg: on ? 'var(--pri)' : 'transparent', col: on ? 'var(--onpri)' : lock ? 'var(--mut)' : 'var(--fg)', wide: t.length > 2 });
    const leaves = C.map((c, i) => chip(i ? short(c) : 'Cover', shut(c) ? c.name + ': opens with the download' : i ? c.name : 'Cover', here === c, () => this.turn(c), shut(c)));
    const after = Math.max(0, C.findIndex((c) => c.short === 'Contents')), det = chip('Your details', 'Your details: check or change any answer', st.view === 'info', () => this.show('info', 0));
    const turns = M ? [...leaves.slice(0, after + 1), det, ...leaves.slice(after + 1)] : [];
    const stp = this.st(), misfits = stage === 'end' ? reportMisfitsOf(stp) : [], bands = [...bandsByBox(stp).values()].filter((b) => !b.confirmed).map((b) => ({ b, k: keyOfBox(b.box) ?? '' })), pend = stage === 'end' ? AG.pending(a) : null, exName = AG.examples.find((e) => e.id === st.ex)?.name;
    const band = (L: typeof bands) => (L.length ? <div class="tw bands">{L.map(({ b }) => <AskBand key={b.key} b={b} onYes={() => this.update((x) => confirmBand(x, b))} />)}</div> : null);
    // Your details reads as what the case says: a row for each answer, and one quiet button for the fields still empty (UX-89.3).
    const all = new Map(P.filter(touched).map((p) => [p, this.blocks(p)])), hidden = [...all.values()].flat().some((b) => b.blank);
    const rows = new Map([...all].map(([p, L]) => [p, st.blanks ? L : L.filter((b) => !b.blank)]));
    const inAsk = bands.filter(({ k }) => ask.includes(k) || (!!list && LIST[list].gap.test(k)));
    return {
      rootRef: this.rootRef, sideRef: this.sideRef, pageRef: this.pageRef, winRef: this.winRef, inRef: this.inRef, coverRef: this.coverRef, pickRef: this.pickRef,
      bar: { t: (R && verdictOf(R.p)?.work) || res.t, col: res.col === 'var(--pmut)' ? 'var(--mut)' : res.col, most: R && st.most > 0 ? lakhCrore(st.most) : '', segs: R ? res.segs : [], alt: R?.head ?? '', always: stage === 'end' },
      rootCls: 'mf' + (rep ? ' rep' : '') + (rep && st.tab2 === 'words' ? ' wd' : ''), rowH: phone ? 'calc(29px - 2px)' : '29px', sideW: '600px',
      modes: ([['Simple', false], ['Expert', true]] as const).map(([t, v]) => ({ t, on: pro === v, bg: pro === v ? 'var(--pri)' : 'transparent', col: pro === v ? 'var(--onpri)' : 'var(--fg)', go: () => { this.setState({ pro: v, q: 0 }); this.fresh = true; } })),
      exs: [{ id: '', t: st.ex ? 'Example' + (exName ? ': ' + exName : '') : 'Examples' }, ...AG.examples.filter((e) => e.id !== st.ex).map((e) => ({ id: e.id, t: e.name }))], pickEx: (e: Evt) => { if (val(e)) this.load(val(e)); },
      canUndo: this.past.length > 0, undo: () => this.undo(), clear: { t: st.ex ? 'Clear' : 'Start again', tip: st.ex ? 'Clear the example' : 'Start again', go: () => this.reset() }, topOn: !(rep && phone),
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
      done, live,
      instruments: live && R ? <Instruments s={stp} p={R.p} room={st.room} tab={st.tab} setTab={(t: TabId) => this.go1(t)} update={this.update} /> : null,
      waysT: W.work, hasWays: live && st.w.length > 0,
      ways: st.w.map((o) => ({ t: o.title || o.lines[0], sub: [...o.lines.filter((x) => x !== o.title), o.brings].filter(Boolean).map((x) => x.replace(/\.$/, '')).join('. ') + '.', on: st.way === o.id, line: mine(st.way === o.id), bg: st.way === o.id ? 'var(--chip)' : 'var(--field)', tick: st.way === o.id ? 1 : 0, go: () => this.take(o) })),
      changed: !!st.base && st.base !== a, unTune: () => { if (st.base) { this.setState({ a: st.base, base: null, way: '' }); this.touched = 0; } },
      make: () => { if (done) this.report(); }, meets: !!R?.meets, makeT: 'Your report', makeAnyT: 'Make the report with these figures', canMake: done,
      slot: rep ? 'var(--ph)' : 'var(--slot)', winH: rep ? 'var(--ph)' : 'var(--slot)', winCls: 'leaf mf-win' + (rep ? ' turn' + at.info.on : ''),
      sideCls: 'mf-side' + (rep ? ' mf-rep' : ' pin') + (st.open ? ' ov' : ''), barIn: phone ? (st.open ? '' : 'strip') : stage === 'end' ? 'mid' : '', pageW: rep ? '520px' : '100%',
      // Every part stands open with every answer in it, read back and changed where it shows (UX-88.1); one not reached yet is its name alone.
      parts: P.filter((p) => (this.asks(p).length || !!this.sumOf(p))).map((p) => ({ p, t: touched(p), n2: touched(p) ? left(p) : 0, L: touched(p) ? rows.get(p) ?? [] : [] })).filter((x) => !x.t || x.n2 || x.L.length).map(({ p, t, n2, L }) => {
        const i = idx(p);
        return { id: p.id, t: p.name, w: t ? 600 : 400, col: t ? 'var(--ink)' : 'var(--pmut)', blocks: L, left: n2 ? n2 + ' left' : '', go: () => this.goto(i, Math.max(0, this.asks(p).findIndex((x) => this.keysIn(x).length))) };
      }),
      blanks: hidden && !peek ? { t: st.blanks ? 'Hide empty fields' : 'Show empty fields', on: st.blanks, go: () => this.setState({ blanks: !st.blanks }) } : null,
      res, showRes: !rep && !peek, lock, mini: rep && peek && !st.cover ? (f.name || '').trim() || TITLE : '',
      at, paper: M && G2 ? <div class="tw"><Paper doc={G2.doc} pages={M.pages} label="Your project report" only={whole || !isFinite(G2.free) ? undefined : G2.free} cut /></div> : null, realRef: this.realRef,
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
      // The levels are production's own, each with its own line and, with the paywall on, its own price from the price list.
      kinds: st.lv.map((x) => { const pr = paid ? priceOf('report', x.id) : undefined; return { t: x.label, n: plural(x.chapters.length, 'chapter') + (pr ? ', ' + priceLine(pr) : ''), s: x.says, on: level === x.id, line: mine(level === x.id), bg: level === x.id ? 'var(--chip)' : 'var(--field)', tick: level === x.id ? 1 : 0, go: () => this.bank('level', x.id) }; }),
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
      files: WAYS.map((w) => ({ ...w, on: st.kind === w.id, go: () => this.setState({ kind: w.id }) })),
      // One button and one only, where the hand is: under the chapters, or in the phone's footer while its strip is shut.
      get: rep ? this.getOf() : null, getIn: peek ? 'foot' : 'under',
      covers: COVERS.map((x) => ({ id: x.id, label: x.label, on: st.cover === x.id, pick: (e: Evt) => this.pick(x.id, e), ring: st.cover === x.id ? '0 0 0 3px var(--bg), 0 0 0 5px var(--fg)' : '0 0 0 1px var(--line)' })),
      details: ([['name', 'Business’s name'], ['activity', 'What it does'], ['address', 'Address'], ['lender', 'Lender'], ['by', 'Prepared by']] as const).map(([id, t]) => ({ t, span: id === 'lender' || id === 'by' ? 'auto' : '1 / -1', v: f[id] || '', ph: id === 'activity' ? AG.doing(a) : '', change: (e: Evt) => this.bank(id, val(e).slice(0, 70)) })),
      coverAlt: 'Cover: ' + (f.name || TITLE), tuneAgain: () => this.finish(),
      turns, rowRef: this.rowOf('row'), railRef: this.rowOf('rail'), ready: rep, airRef: this.airRef,
      pgPrev: () => this.stepPage(-1), pgNext: () => this.stepPage(1), canPrev: cur > 0, canNext: cur >= 0 && cur < order.length - 1, pageSay: cur >= 0 ? `Page ${cur + 1} of ${order.length}` : '', swipe: this.swipe,
      big: rep && !peek && st.view === 'pages' && !lock ? { on: st.big, t: st.big ? 'Fit the page' : 'Enlarge the page', go: () => this.enlarge() } : null,
      only: `.ps .mf-real .sheets > .sheet:nth-child(${shownPg + 1}) { display: block; }`,
      open: st.open, phone, peek, tapLid: this.tapLid, shutSide: this.close, closeRef: this.closeRef, lidRef: this.lidRef, sideT: rep ? 'Your report' : 'Your details', lidT: st.open ? 'Close' : rep ? 'Open your report' : 'Open your details',
      backUp: () => (rep ? this.finish() : this.lastAsk()),
    };
  }
  render() {
    const c = AG.exampleCase(this.state.ex) ?? AG.exampleCase(AG.examples[0].id);
    const page = <View v={this.renderVals()} />;
    return <PaperShell tier="b">{c ? <ExampleScope c={c} on={!!this.state.ex}>{page}</ExampleScope> : page}</PaperShell>;
  }
}
export type Vals = ReturnType<ReportPreview['renderVals']>;
