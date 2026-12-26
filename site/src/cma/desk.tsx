/**
 * The CMA on the shared desk (DESK-CMA): what its officer's notepad reads (`../desk/contract.ts`). The case notes are the
 * answers as given, with the officer's questions beside the lines they are about; the pages are the download's own. No
 * figure is made here (rule 12).
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { HeadId, YearId } from '../../../engine/cma';
import type { Doc } from '../doc/doc';
import type { PaperPages } from '../doc/layout';
import { paperPages } from '../doc/layout';
import { Downloads, useFirm } from '../Downloads';
import type { FileKind } from '../download';
import { InAppNote, goTo } from '../fields';
import { markExample } from '../LoadExample';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import type { Assumption, Edit, NoteBlank, NoteLine, NotePart } from '../desk/contract';
import { seatRead, type SeatId } from '../../../engine/cma-seat';
import { isPencil, type Pencil } from './ahead';
import { assumptionsFor, type CmaWay } from './choices';
import type { CmaChange } from './levers';
import { applyCmaSeat } from './seat';
import { cellBad, existingProblem } from './Cma';
import { cmaDoc, docNeeds, docStatus, fileName } from './document';
import { FULL } from './gaps';
import { F } from './front-words';
import { cellInto, headsOf, isBook, type Lefts, type Stop } from './heads';
import { HEADS, columnsOf, inputOf, tidyAmount, type CmaPreview, type CmaState } from './model';
import type { CmaAsked } from './officer-notes';

export type Ahead = Parameters<typeof cmaDoc>[3];
const LATEST: YearId = 'a3';
const labelOf = (h: HeadId) => HEADS.find((x) => x.id === h)!.label;

/** The parts of the case notes, in the accounts' own order. */
const PARTS: { id: string; steps: Stop[]; name: (fy: (y: YearId) => string) => string }[] = [
  { id: 'source', steps: ['figures', 'statement'], name: () => F.notes.source },
  { id: 'pl', steps: ['b-in', 'b-cost', 'b-int'], name: (fy) => F.notes.pl(fy(LATEST)) },
  { id: 'bs', steps: ['b-own', 'b-loans', 'b-trade', 'b-fixed', 'b-current'], name: (fy) => F.notes.bs(fy(LATEST)) },
  { id: 'ahead', steps: ['sales'], name: (fy) => F.notes.ahead(fy('proj')) },
  { id: 'limit', steps: ['limit'], name: () => F.notes.limit },
];
/** The projected year's lines a credit officer reads first; any other line shows once it is questioned or typed. */
const AHEAD_HEADS: HeadId[] = ['sales', 'materials', 'drawings', 'capital', 'promoterLoans', 'termLoans', 'bankWc', 'creditors', 'stock', 'debtors', 'cash'];

export interface NotesAsk {
  s: CmaState; fit: CmaState; pencil: Pencil; way: CmaWay | ''; stops: Stop[]; lefts: Lefts; asks: CmaAsked[]; whole: boolean;
  salesNow: string; salesBad?: { t: string; problem: string };
  set: (f: (x: CmaState) => CmaState) => void; setWay: (w: CmaWay) => void; setSales: (t: string) => void;
  toBox: (to?: string) => void; open: (id: Stop) => void;
  /** The sum each part closes on, from the engine's figures. */
  totals: Partial<Record<string, { label: string; value: string }>>;
}
export function caseNotes(o: NotesAsk): NotePart[] {
  const { s, fit } = o, cols = columnsOf(s.startYear), fyOf = (y: YearId) => cols.find((c) => c.id === y)?.fy ?? '';
  const asksAt = (box: string) => o.asks.filter((q) => q.box === box);
  const cell = (y: YearId, h: HeadId, label = labelOf(h)): NoteLine | undefined => {
    const v = fit.figures[y][h].trim(), box = `fld-cma-${y}-${h}`;
    if (!v) return undefined;
    const bad = cellBad(v), carried = isPencil(s, o.pencil, y, h);
    return { key: box, label, text: bad ? v : `₹${tidyAmount(v)}`, go: () => o.toBox(box), asks: asksAt(box), ...(bad ? { limit: F.cellsOff([label]) } : {}), ...(carried ? { sub: F.notes.carried } : {}),
      inline: (done) => <InlineText label={`${label}, ${fyOf(y)}`} unit="₹" inputMode="decimal" value={v} onCommit={(t) => o.set((x) => cellInto(x, y, h, t.trim() ? tidyAmount(t) : ''))} done={done} /> };
  };
  const linesOf = (id: Stop): (NoteLine | undefined)[] => {
    if (id === 'figures') return o.way ? [{ key: 'way', label: F.shorts.figures, text: F.ways.find((w) => w.value === o.way)?.title ?? '', go: () => o.open('figures'), asks: [],
      inline: (done) => <InlineChoice label={F.shorts.figures} value={o.way} options={F.ways.map((w) => ({ value: w.value, label: w.title }))} onPick={(w) => o.setWay(w as CmaWay)} done={done} /> }] : [];
    if (isBook(id)) return [...headsOf(id).map((h) => cell(LATEST, h)),
      ...(id === 'b-in' ? (['a2', 'a1'] as YearId[]).map((y) => cell(y, 'sales', `${labelOf('sales')}, ${fyOf(y)}`)) : [])];
    if (id === 'sales') {
      if (o.salesBad) return [{ key: 'fld-cma-proj-sales', label: F.salesLabel, text: o.salesBad.t, limit: o.salesBad.problem, go: () => o.toBox('fld-cma-proj-sales'), asks: [] }];
      const typed = (y: YearId) => HEADS.map((h) => h.id).filter((h) => fit.figures[y][h].trim() && !isPencil(s, o.pencil, y, h));
      const proj = [...new Set([...(o.whole ? AHEAD_HEADS : ['sales' as HeadId]), ...typed('proj'), ...o.asks.map((q) => /^fld-cma-proj-(.+)$/.exec(q.box)?.[1] as HeadId | undefined).filter((h): h is HeadId => !!h)])];
      const est = [...new Set([...(o.whole ? ['sales' as HeadId] : []), ...typed('est'), ...o.asks.map((q) => /^fld-cma-est-(.+)$/.exec(q.box)?.[1] as HeadId | undefined).filter((h): h is HeadId => !!h)])];
      return [...proj.map((h) => { const l = cell('proj', h, h === 'sales' ? F.salesLabel : h === 'bankWc' ? F.notes.sought : undefined);
        return l && h === 'sales' ? { ...l, inline: (done: () => void) => <InlineText label={F.salesLabel} unit="₹" inputMode="decimal" value={o.salesNow} onCommit={o.setSales} done={done} /> } : l; }),
      ...est.map((h) => cell('est', h, `${labelOf(h)}, ${fyOf('est')}`))];
    }
    if (id === 'limit') {
      const t = fit.existingLimit.trim(), off = t ? existingProblem(t) : undefined, q = fit.quasi, col = fit.collateral.trim();
      return [t ? { key: 'fld-cma-existing', label: F.limitToday, text: off ? t : t === '0' ? F.ask.none : `₹${tidyAmount(t)}`, go: () => o.toBox('fld-cma-existing'), asks: asksAt('fld-cma-existing'), ...(off ? { limit: off } : {}),
        inline: (done) => <InlineText label={F.limitToday} unit="₹" inputMode="decimal" value={fit.existingLimit} onCommit={(v) => o.set((x) => ({ ...x, existingLimit: v }))} done={done} /> } : undefined,
      q ? { key: 'fld-cma-quasi', label: F.notes.quasi, text: F.notes.quasiYes, go: () => o.toBox('fld-cma-quasi'), asks: asksAt('fld-cma-quasi') } : undefined,
      col ? { key: 'fld-cma-collateral', label: F.notes.collateral, text: `₹${tidyAmount(col)}`, go: () => o.toBox('fld-cma-collateral'), asks: [],
        inline: (done) => <InlineText label={F.notes.collateral} unit="₹" inputMode="decimal" value={fit.collateral} onCommit={(v) => o.set((x) => ({ ...x, collateral: v }))} done={done} /> } : undefined];
    }
    return [];
  };
  return PARTS.map((part): NotePart => {
    const steps = part.steps.filter((x) => o.stops.includes(x)), lines = steps.flatMap(linesOf).filter((l): l is NoteLine => !!l), has = new Set(lines.map((l) => l.key));
    const blanks = steps.flatMap((x) => o.lefts[x]).filter((l) => l.to && !has.has(l.to)).map((l): NoteBlank => {
      const at = /^fld-cma-(a1|a2|a3)-(.+)$/.exec(l.to!), h = at?.[2] as HeadId | undefined;
      return { key: l.to!, label: h && h in FULL ? labelOf(h) : l.what, wanted: true, go: () => o.toBox(l.to),
        ...(h && h in FULL ? { inline: (done: () => void) => <InlineText label={`${labelOf(h)}, ${fyOf(at![1] as YearId)}`} unit="₹" inputMode="decimal" value="" onCommit={(t) => o.set((x) => cellInto(x, at![1] as YearId, h, t.trim() ? tidyAmount(t) : ''))} done={done} /> } : {}) };
    });
    const total = o.totals[part.id];
    return { id: part.id, name: part.name(fyOf), steps, left: steps.reduce((n, x) => n + o.lefts[x].length, 0), lines, blanks, added: [], ...(total ? { total } : {}),
      loose: o.asks.filter((q) => steps.includes(q.step) && !has.has(q.box)) };
  }).filter((x) => x.steps.length > 0);
}

export interface PadDoc { doc: Doc; pages: PaperPages }
/** The download's own document and its pages, made a moment after the answers rest, so a slider or a box never waits on it. */
export function usePadDoc(s: CmaState, p: CmaPreview, o: { today: string; on: boolean; example: boolean; wait: number; ahead: Ahead; way: CmaWay | '' }): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<PadDoc>();
  useEffect(() => {
    if (!o.on || !o.today) { setMade(undefined); return; }
    const t = setTimeout(() => { const d = cmaDoc(s, p, o.today, o.ahead, o.way), m = d && o.example ? markExample(d) : d, doc = m && firm ? { ...m, firm } : m;
      setMade(doc && { doc, pages: paperPages(doc) }); }, o.wait);
    return () => clearTimeout(t);
  }, [s, p, o.today, o.on, o.example, firm, o.wait, o.ahead, o.way]);
  return o.on ? made : undefined;
}

const DOC_BOXES: [string, string][] = [['The business’s name', 'name'], ['The lender', 'lender'], ['Prepared by', 'preparedBy']];
/** A fact the document still needs, a link to its box. */
const docItem = (n: string) => { const to = `fld-cma-${DOC_BOXES.find(([w]) => n.startsWith(w))?.[1] ?? 'name'}`;
  return <li key={n}><a href={`#${to}`} onClick={goTo(to)} class="inline-flex min-h-6 items-center text-link">{n}</a></li>; };

type Format = FileKind | 'print';
const FORMATS: { id: Format; label: string }[] = [{ id: 'pdf', label: 'PDF' }, { id: 'xlsx', label: 'Excel' }, { id: 'docx', label: 'Word' }, { id: 'print', label: 'Print' }];
/** The files, one row under the notepad's pages: the format, the pages, one button; what the file still lacks blocks nothing. */
export function CmaFiles({ s, p, ahead, way, total }: { s: CmaState; p: CmaPreview; ahead: Ahead; way: CmaWay | ''; total?: number }) {
  const [format, setFormat] = useState<Format>('pdf'), own = useMemo(() => docNeeds(s.doc), [s.doc]);
  return <div class="pad-files" data-testid="cma-files">
    <div class="pad-picks">
      <label><span class="sr-only">Format</span><select data-testid="cma-format" value={format} onChange={(e) => setFormat((e.currentTarget as HTMLSelectElement).value as Format)}>
        {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      {total !== undefined && <span class="pad-quiet num" data-testid="cma-pages">{total} pages</span>}
      <Downloads pre="cma" one={format} doc={(today) => cmaDoc(s, p, today, ahead, way)} name={(kind) => fileName(s, p, kind)} />
    </div>
    {own.length > 0 && <details class="pad-needs"><summary data-testid="cma-doc-status">{docStatus(s, p)}</summary><ul data-testid="cma-doc-needs">{own.map(docItem)}</ul></details>}
    <InAppNote id="cma-in-app" />
  </div>;
}

/** What the projections rest on, each changed where it stands: the growth, the gross margin and the holding days, as the
 * two years ahead have them now. A change is one arrangement of the cockpit's own engine, so the forms still add up. */
const BASIS: { id: SeatId; tenths?: boolean }[] = [{ id: 'growth', tenths: true }, { id: 'margin', tenths: true }, { id: 'stockDays' }, { id: 'debtorDays' }, { id: 'creditorDays' }];
const basisOf = (s: CmaState) => seatRead(inputOf(s));
const shownOf = (id: SeatId, n: number) => (id === 'growth' || id === 'margin' ? `${+(n / 10).toFixed(1)}%` : `${Math.round(n)} days`);
export function basisRows(s: CmaState, on: boolean): Assumption[] {
  if (!on) return [];
  const at = basisOf(s);
  return BASIS.filter((b) => at[b.id] !== undefined).map((b) => ({ id: b.id, what: F.basis[b.id as keyof typeof F.basis].what, shown: shownOf(b.id, at[b.id]!), why: F.basis[b.id as keyof typeof F.basis].why, brief: F.basis[b.id as keyof typeof F.basis].why }));
}
export function basisEdit(s: CmaState, a: Assumption, put: (at: CmaState, changes: CmaChange[]) => void): Edit | undefined {
  const b = BASIS.find((x) => x.id === a.id);
  if (!b) return undefined;
  const now = basisOf(s)[b.id];
  if (now === undefined) return undefined;
  const text = b.tenths ? String(+(now / 10).toFixed(1)) : String(Math.round(now));
  return (done) => <InlineText label={a.what} unit={b.tenths ? '%' : 'days'} inputMode="decimal" value={text} done={done} onCommit={(t) => {
    const n = Number(t.replace(/[%,\s]|days?/gi, ''));
    if (t.trim() === text || !t.trim() || !Number.isFinite(n) || (b.id !== 'growth' && n < 0) || n > (b.tenths ? 1000 : 3650) || n <= -100) return;
    const r = applyCmaSeat(s, { [b.id]: b.tenths ? n * 10 : n });
    if (r.changes.length) put(r.s, r.changes);
  }} />;
}
const ASSUMED_AT: Record<string, string> = { quasi: 'fld-cma-quasi', years: 'fld-cma-year', tnw: 'fld-cma-intangibles-a3' };
/** A rule in the notepad: its value in a few words and one short line, where the page holds the whole of it. */
export const briefOf = (id: string, shown: string, why: string) => { const x = F.assumedShort[id]; return { shown: x?.[0] ?? shown, brief: x?.[1] ?? why }; };
/** The stated assumptions of the CMA itself, each with the box that changes it. */
export const assumedRows = (way: CmaWay | '', quasi: boolean, go: (to: string) => void): Assumption[] => assumptionsFor(way).map((a) => {
  const box = ASSUMED_AT[a.id];
  return { ...a, ...briefOf(a.id === 'quasi' && quasi ? 'quasiOwn' : a.id, a.shown, a.why), ...(box ? { to: box, go: (e: Event) => { e.preventDefault(); go(box); } } : {}) };
});
