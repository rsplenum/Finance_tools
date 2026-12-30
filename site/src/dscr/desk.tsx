/**
 * What the DSCR's officer knows of the case in hand (docs/DESK-ROLLOUT.md, DESK-DSCR): the case notes, the assumptions and
 * the statement with its files, in the kit's own shapes (`desk/contract.ts`). Every figure here is one the page already
 * holds from the engine; nothing is worked out (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Downloads, useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import type { Assumption, Edit, NoteBlank, NoteLine, NotePart } from '../desk/contract';
import type { Doc } from '../doc/doc';
import type { PaperPages } from '../doc/layout';
import { countsOf } from '../doc/sheets';
import type { FileKind } from '../download';
import { InAppNote, docLink } from '../fields';
import { QUIET } from '../worked/parts';
import type { ReviewLine } from '../worked/Review';
import { borrowerOf, taxSummary } from '../../../engine/tax';
import { VARIANTS, type CaseRow, type CaseView } from './case-view';
import { docNeeds, docStatus, fileName, statementDoc } from './document';
import { taxByOf, type Preview, type State } from './model';
import type { DscrAsked } from './officer-notes';
import type { Step, StepId } from './steps';
import { D } from './desk-words';

/** The parts of the case notes, in the order a credit officer reads a borrower: who, the books, the cash ahead, the debts. */
const PARTS: { id: keyof typeof D.parts; steps: StepId[] }[] = [
  { id: 'who', steps: ['who', 'fy', 'sizing'] }, { id: 'books', steps: ['pl', 'lb'] }, { id: 'ahead', steps: ['ahead', 'plan', 'growth'] },
  { id: 'running', steps: ['running'] }, { id: 'loan', steps: ['loan', 'repay'] },
];
/** The box a line of the notes was typed in, which is where a query on it stands. */
export function boxOf(key: string): string {
  const book = /^(?:pl|lb)-(.+)$/.exec(key);
  if (book) return `size-0-${book[1]}`;
  if (key === 'slot-drawings') return 'fld-dscr-drawings';
  return key.startsWith('bad-') ? `fld-fd-${key.slice(4)}` : `fld-fd-${key}`;
}

export interface NotesAsk {
  steps: Step[]; asks: DscrAsked[]; linesOf: (st: Step) => ReviewLine[]; emptyOf: (st: Step) => { label: string; to: string }[]; leftOf: (st: Step) => number;
  toBox: (to: string) => void; edit: (to: string) => Edit | undefined;
  /** The sum a part closes on, from the engine's figures. */
  totals: Partial<Record<keyof typeof D.parts, { label: string; value: string }>>;
}
export function caseNotes(o: NotesAsk): NotePart[] {
  return PARTS.map((part): NotePart => {
    const steps = o.steps.filter((x) => part.steps.includes(x.id));
    const lines = steps.flatMap(o.linesOf).map((l): NoteLine => ({ ...l, key: boxOf(l.key), asks: o.asks.filter((q) => q.box === boxOf(l.key)) })), has = new Set(lines.map((l) => l.key));
    const blanks = steps.flatMap(o.emptyOf).filter((l) => !has.has(l.to)).map((l): NoteBlank => { const inline = o.edit(l.to); return { key: l.to, label: l.label, wanted: true, go: () => o.toBox(l.to), ...(inline ? { inline } : {}) }; });
    const total = o.totals[part.id];
    return { id: part.id, name: D.parts[part.id], steps: steps.map((x) => x.id), left: steps.reduce((n, x) => n + o.leftOf(x), 0), lines, blanks, added: [], ...(total ? { total } : {}),
      loose: o.asks.filter((q) => steps.some((x) => x.id === q.step) && !has.has(q.box)) };
  }).filter((x) => x.steps.length > 0);
}

/** What the figures rest on until the borrower says otherwise, and what they said otherwise: a row each, changed where it stands. */
export function assumedRows(view: CaseView, changed: (id: string) => boolean, why: (id: string) => { why: string; reason?: string } | undefined): { row: Assumption; from: CaseRow }[] {
  return view.sections.flatMap((x) => x.rows).filter((r) => r.whose === 'assumed' || r.edit.kind === 'slot' || (r.edit.kind === 'assumption' && changed(r.edit.id)))
    .map((r) => { const y = r.edit.kind === 'fact' || (r.edit.kind === 'slot' && r.whose === 'yours') ? undefined : why(r.edit.id); const reason = r.reason ?? y?.reason;
      return { from: r, row: { id: r.key, what: r.label, shown: r.value, ...(reason && reason !== r.value ? { brief: reason, reason } : {}), why: y?.why ?? r.reason ?? '' } }; });
}
/** What the borrower gave that the statement rests on as much as on any assumption: the tax their kind of business pays, the
 * moratorium's interest and each running loan's terms. A row each, only where the case holds it, changed in the answer's own box. */
export function termRows(s: State, view: CaseView, shown: { row: Assumption }[]): { row: Assumption; from: CaseRow }[] {
  const T = D.terms, rows = view.sections.flatMap((x) => x.rows), out: { row: Assumption; from: CaseRow }[] = [];
  const add = (key: string, id: string, what: string, value: string, brief?: string) => {
    const from = rows.find((r) => r.key === key && r.whose !== 'needed');
    if (from) out.push({ from: { ...from, key: id }, row: { id, what, shown: value, ...(brief ? { brief } : {}), why: '' } });
  };
  const taxed = new Set(['slot-tax', ...VARIANTS.tax.map((k) => `assumed-${k}`)]);
  if (s.source === 'plan' && s.modes.taxPct === 'borrower' && !shown.some((x) => taxed.has(x.row.id))) { const who = borrowerOf(taxByOf(s)); if (who) { const said = taxSummary(who); add('borrower', 'terms-tax', T.tax, said.charAt(0).toUpperCase() + said.slice(1), T.taxBy); } }
  const months = Number(s.loan.moratoriumMonths) || 0, how = s.loan.holidayInterest;
  if (months > 0 && how) add('years', 'terms-holiday', T.holiday, T.how[how], T.months(months));
  const loans = rows.find((r) => r.key === 'emis')?.grid;
  loans?.rows.forEach((l, i) => add('emis', `terms-loan-${i}`, T.loan(i + 1, loans.rows.length), T.sum(l.cells[0]!, l.cells[1]!), T.term(l.cells[2]!, l.cells[3]!)));
  return out;
}
/** The editor of one assumption, with the way out of it. */
export const assumedEdit = (body: ComponentChildren): Edit => (done) => <div>{body}<button type="button" class={`${QUIET} mt-3`} onClick={done}>{D.done}</button></div>;

export interface PadDoc { doc: Doc; pages: PaperPages }
/** The download's own document and its pages, made a moment after the answers rest, so a slider or a box never waits on it. */
export function usePadDoc(s: State, p: Preview, view: CaseView, o: { today: string; on: boolean; example: boolean; wait: number }): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<PadDoc>();
  useEffect(() => {
    if (!o.on || !o.today) { setMade(undefined); return; }
    const t = setTimeout(() => { const d = statementDoc(s, p, o.today, view), m = d && o.example ? markExample(d) : d, doc = m && firm ? { ...m, firm } : m;
      setMade(doc && { doc, pages: countsOf(doc) }); }, o.wait);
    return () => clearTimeout(t);
  }, [s, p, view, o.today, o.on, o.example, firm, o.wait]);
  return o.on ? made : undefined;
}

const NEED = docLink([['The borrower', 'fld-borrower'], ['The bank', 'fld-lender'], ['Prepared by', 'fld-preparedBy'], ["The business's work", 'fld-activity'], ['The address', 'fld-address'], ['The loan', 'fld-purpose']]);
type Format = FileKind | 'print';
const FORMATS: { id: Format; label: string }[] = [{ id: 'pdf', label: 'PDF' }, { id: 'xlsx', label: 'Excel' }, { id: 'docx', label: 'Word' }, { id: 'print', label: 'Print' }];
/** The files, one row under the notepad's pages: the format, the pages, one button. `asked`: questions not yet answered, so every file says Provisional (rule 14). */
export function DscrFiles({ s, p: page, view, asked, total }: { s: State; p: Preview; view: CaseView; asked: string[]; total?: number }) {
  const [format, setFormat] = useState<Format>('pdf'), own = useMemo(() => docNeeds(s.doc), [s.doc]);
  const p = asked.length ? { ...page, needs: [...page.needs, ...asked] } : page;
  return <div class="pad-files" data-testid="dscr-files">
    <div class="pad-picks">
      <label><span class="sr-only">Format</span><select data-testid="dscr-format" value={format} onChange={(e) => setFormat((e.currentTarget as HTMLSelectElement).value as Format)}>
        {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      {total !== undefined && <span class="pad-quiet num" data-testid="dscr-pages">{total} pages</span>}
      <Downloads pre="" one={format} doc={(today) => statementDoc(s, p, today, view)} name={(kind) => fileName(s, p, kind)} />
    </div>
    {own.length > 0 && <details class="pad-needs"><summary data-testid="doc-status">{docStatus(s, p)}</summary><ul data-testid="doc-needs">{own.map(NEED)}</ul></details>}
    <InAppNote id="in-app" />
  </div>;
}
