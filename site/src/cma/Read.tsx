/**
 * Reading an audited statement (U1, D-UX-48; SUBS5). One button takes the CA's PDF or the statements as a workbook (.xlsx)
 * or a .csv. A PDF is read into text lines on the phone; only the lines go to the Worker, whose AI points to where each head
 * is printed; engine/read.ts copies the digits, applies the units and checks the sums against the statement's printed
 * totals. A workbook is read on the phone alone, with no AI (D-BIZ-39 point 8): engine/read-sheet.ts matches each line's
 * words to a head and copies each figure from its cell, under the same checks. Each figure is shown with its page and line,
 * or its sheet and cell, and nothing enters the forms until the borrower ticks it. "Confirm all" for a year appears only
 * when every check of that year ties, so a figure in a check that fails is ticked on its own. A head the statement does not
 * print waits for the borrower to say it is nil; a line the reader does not know waits for the borrower to place it.
 */
import { useMemo, useState } from 'preact/hooks';
import { BUTTON, HINT, LINK_BUTTON, Section, SelectField } from '../fields';
import { READ, place, type Answer, type Line, type Read, type ReadFigure, type ReadRef } from '../../../engine/read';
import type { SheetRead, Unplaced } from '../../../engine/read-sheet';
import type { HeadId } from '../../../engine/cma';
import type { Book } from '../doc/xlsx-read';
import { HEADS, tidyAmount, type CmaState } from './model';
import { linesOfFile } from './pdf-lines';

type Update = (f: (s: CmaState) => CmaState) => void;
type ReadSheets = typeof import('../../../engine/read-sheet').readSheets;
type Stage = { kind: 'idle' } | { kind: 'busy'; what: string } | { kind: 'said'; text: string }
  | { kind: 'read'; lines: Line[]; answer: Answer; name: string }
  | { kind: 'sheet'; book: Book; name: string; readSheets: ReadSheets };
const LABEL = Object.fromEntries(HEADS.map((h) => [h.id, h.label])) as Record<string, string>;
const API = `${(import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '')}/api/read`;
const textOf = (f: ReadFigure) => tidyAmount(String(f.value));
/** An amount as the page shows money, a loss with its minus before the sign (−₹3,00,000). */
const rupees = (n: number) => `${n < 0 ? '−' : ''}₹${tidyAmount(String(Math.abs(n)))}`;
const LIST = 'mt-2 space-y-1 text-sm text-ink-muted';
const WORD = Object.fromEntries(READ.unitChoices.map((u) => [u.mult, u.word]));
const UNITS = READ.unitChoices.map((u) => ({ value: String(u.mult), label: u.word }));
const PLACES = [...HEADS.map((h) => ({ value: h.id, label: h.label })), { value: '-', label: 'Leave it out' }];
/** A workbook or a .csv, by its name or type; an old .xls or an .ods is opened too, to be asked for as .xlsx. */
const isSheet = (f: File) => /\.(xlsx|xlsm|xls|csv|ods|numbers)$/i.test(f.name) || /spreadsheet|excel|csv/i.test(f.type);
const ACCEPT = 'application/pdf,.pdf,.xlsx,.xlsm,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12,application/vnd.ms-excel';
/** A cell's digits grouped as the borrower writes them (3,50,000.00); the digits themselves unchanged. */
const grouped = (raw: string) => raw.replace(/^(-?)(\d+)(?=\.|$)/, (_, m: string, d: string) => m + (d.length > 3 ? `${d.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${d.slice(-3)}` : d));
/** Where a figure was read: a PDF's page and line, or a workbook's sheet and cell with the line and the cell as shown. */
const where = (a: ReadRef) => a.sheet === undefined ? `page ${a.page}, line ${a.line}: ${a.text}`
  : `Sheet ‘${a.sheet}’, ${a.cell}: ${a.label ?? a.text}, ${grouped(a.raw)}${a.mult && a.mult !== 1 ? ` ${WORD[a.mult] ?? ''}` : ''}${a.less ? ' (taken away)' : ''}`;
/** A line's place in its workbook, to keep the unplaced lines in the order the borrower sees them in Excel. */
const order = (sheets: string[], u: Unplaced) => { const m = /^([A-Z]+)(\d+)$/.exec(u.cell); return [sheets.indexOf(u.sheet), m ? Number(m[2]) : 0, m ? m[1].length * 100 + m[1].charCodeAt(0) : 0]; };

async function ask(lines: Line[]): Promise<Answer | string> {
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lines }) });
    const body = await r.json().catch(() => ({})) as { answer?: Answer; error?: string };
    if (r.ok && body.answer) return body.answer;
    // No reader behind the site yet (the Worker not deployed): the page itself answers 404 or 405.
    return body.error ?? (r.status === 404 || r.status === 405 ? 'Reading statements is not switched on yet: type the figures.' : 'The statement could not be read just now: type the figures, or try again.');
  } catch { return 'The reader could not be reached: type the figures, or try again.'; }
}

export function ReadStatement({ s, update, title = 'Or read your audited statement' }: { s: CmaState; update: Update; title?: string }) {
  const [stage, setStage] = useState<Stage>({ kind: 'idle' });
  // What the borrower said about this file: the units of a sheet ('' for a PDF), where an unknown line goes, which heads are nil.
  const [units, setUnits] = useState<Record<string, number>>({});
  const [placed, setPlaced] = useState<Record<string, { line: Unplaced; head: HeadId | '' }>>({});
  const [nil, setNil] = useState<string[]>([]);
  // The fold of unknown lines opens by itself only when nothing else was found, and stays as the borrower leaves it.
  const [fold, setFold] = useState<boolean>();
  const got = stage.kind === 'read' ? stage : undefined, book = stage.kind === 'sheet' ? stage : undefined;
  const as = useMemo(() => Object.fromEntries(Object.entries(placed).map(([k, p]) => [k, p.head])), [placed]);
  const r: Read | SheetRead | undefined = useMemo(() => got ? place(got.lines, got.answer, s.startYear, units[''], nil)
    : book ? book.readSheets(book.book.sheets, { startYear: s.startYear, units, as, nil }) : undefined, [got, book, s.startYear, units, as, nil]);
  const sr = r && 'sheets' in r ? r as SheetRead : undefined;

  const choose = async (file?: File) => {
    if (!file) return;
    setUnits({}); setPlaced({}); setNil([]); setFold(undefined);
    if (isSheet(file)) {
      setStage({ kind: 'busy', what: 'Opening the workbook on this device…' });
      const mods = await Promise.all([import('../doc/xlsx-read'), import('../../../engine/read-sheet')]).catch(() => undefined);
      if (!mods) return setStage({ kind: 'said', text: 'The workbook reader could not be loaded: check the connection and try again.' });
      const [{ bookOf, BookError }, { readSheets }] = mods;
      try {
        const b = await bookOf(file.name, new Uint8Array(await file.arrayBuffer()));
        return setStage({ kind: 'sheet', book: b, name: file.name, readSheets });
      } catch (e) {
        return setStage({ kind: 'said', text: e instanceof BookError ? e.message : 'This file could not be opened: save it again as .xlsx (Excel Workbook) and choose it here.' });
      }
    }
    setStage({ kind: 'busy', what: 'Opening the PDF on this device…' });
    const lines = await linesOfFile(file);
    if (typeof lines === 'string') return setStage({ kind: 'said', text: lines });
    setStage({ kind: 'busy', what: `Finding the figures in ${lines.length} lines…` });
    const answer = await ask(lines);
    setStage(typeof answer === 'string' ? { kind: 'said', text: answer } : { kind: 'read', lines, answer, name: file.name });
  };
  const ticked = (f: ReadFigure) => s.figures[f.year][f.head] === textOf(f);
  const tick = (fs: ReadFigure[], on: boolean) => update((x) => {
    const figures = { ...x.figures };
    for (const f of fs) figures[f.year] = { ...figures[f.year], [f.head]: on ? textOf(f) : '' };
    return { ...x, figures };
  });
  const unitAsk = r && (sr ? sr.sheets.filter((u) => u.waits || u.from === 'chosen') : !r.unit || r.unit.from === 'chosen' ? [{ name: '' }] : []);
  const sheetNames = book ? book.book.sheets.map((x) => x.name) : [];
  const lines = sr ? [...Object.values(placed).filter((p) => p.head !== '' || !sr.unplaced.some((u) => u.key === p.line.key)).map((p) => p.line), ...sr.unplaced]
    .filter((u, i, all) => all.findIndex((x) => x.key === u.key) === i)
    .sort((a, b) => { const x = order(sheetNames, a), y = order(sheetNames, b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }) : [];
  const waiting = lines.filter((u) => !(u.key in placed)).length;

  return <Section id="read" title={title}>
    <p class={HINT}>Your CA’s PDF, or the statements in Excel (.xlsx) or CSV. Each figure shows where it was found, and counts only once you tick it. An Excel or CSV file is read on this device alone; of a PDF, only its text leaves it.</p>
    <label class={`mt-3 cursor-pointer ${BUTTON}`}>
      Read a statement (PDF or Excel)
      <input id="read-file" data-testid="read-file" type="file" accept={ACCEPT} class="sr-only"
        onChange={(e) => { const i = e.currentTarget as HTMLInputElement; void choose(i.files?.[0]); i.value = ''; }} />
    </label>
    {stage.kind === 'busy' && <p data-testid="read-busy" class={HINT} role="status">{stage.what}</p>}
    {stage.kind === 'said' && <p data-testid="read-said" class="mt-2 text-sm font-medium text-warn" role="alert">{stage.text}</p>}
    {r && (got || book) && <div data-testid="read-result" class="mt-3">
      <p class={HINT}>{(got ?? book)!.name}: {r.figures.filter((f) => !f.nil).length} figures found
        {sr ? sr.sheets.some((u) => u.used && u.word) && `, ${sr.sheets.filter((u) => u.used && u.word).map((u) => `‘${u.name}’ in ${u.word}`).join(', ')}`
          : r.unit ? `, in ${r.unit.word}${r.unit.from === 'chosen' ? ' as you said' : ' as the statement says'}` : ''}. None counts until ticked.</p>
      {unitAsk && unitAsk.length > 0 && <div class="mt-2 grid max-w-md gap-2">{unitAsk.map((u, i) =>
        <SelectField key={u.name} id={`read-unit${sr ? `-${i}` : ''}`} label={sr ? `Sheet ‘${u.name}’ is in` : 'The statement’s figures are in'} placeholder="Choose"
          value={units[u.name] === undefined ? '' : String(units[u.name])} options={UNITS}
          onChange={(v) => setUnits((x) => { const n = { ...x }; if (v) n[u.name] = Number(v); else delete n[u.name]; return n; })} />)}
      </div>}
      {r.years.map((y) => {
        const fs = r.figures.filter((f) => f.year === y.year), open = fs.filter((f) => !ticked(f));
        const failing = new Set(y.checks.filter((c) => c.state === 'differs').flatMap((c) => c.heads));
        const have = new Set(fs.map((f) => f.head));
        const absent = [...new Set(y.checks.filter((c) => c.state === 'missing').flatMap((c) => c.heads))].filter((h) => !have.has(h));
        const saidNil = nil.filter((k) => k.startsWith(`${y.year}:`));
        // A check waiting on heads the statement does not have counts them; the offer below names them once.
        const gone = new Set(absent.map((h) => LABEL[h]));
        const unseen = (c: { missing: string[] }) => {
          const k = c.missing.filter((m) => gone.has(m)).length, rest = c.missing.filter((m) => !gone.has(m));
          const heads = k ? `${k} of its heads ${k > 1 ? 'are' : 'is'} not in the statement` : '';
          return `: not checked, as ${rest.length ? `${rest.join(', ')} ${rest.length > 1 ? 'were' : 'was'} not found${heads ? ', and ' : ''}` : ''}${heads}.`;
        };
        return <div key={y.year} data-testid={`read-year-${y.year}`} class="mt-4">
          <h3 class="font-medium text-ink">{y.fy}: {fs.length} figures, {fs.length - open.length} ticked</h3>
          <ul data-testid={`read-checks-${y.year}`} class={LIST}>{y.checks.map((c) => <li key={c.id} data-state={c.state}>
            {c.state === 'ties' ? '✓ ' : '✗ '}{c.what}
            {c.state === 'differs' && `: off by ${rupees(Math.abs(c.diff ?? 0))} (${rupees(c.sum ?? 0)} against ${rupees(c.printed ?? 0)} printed). Look at these figures before ticking.`}
            {c.state === 'missing' && unseen(c)}
          </li>)}</ul>
          {absent.length > 0 && <p class="mt-2 text-sm text-ink">
            Not in the statement for {y.fy}: {absent.map((h) => LABEL[h]).join(', ')}.{' '}
            <button type="button" data-testid={`read-nil-${y.year}`} class={LINK_BUTTON}
              onClick={() => setNil((x) => [...x, ...absent.map((h) => `${y.year}:${h}`)])}>{absent.length > 1 ? 'They are' : 'It is'} nil in {y.fy}</button>
          </p>}
          {saidNil.length > 0 && <p class="mt-2 text-sm text-ink-muted">Nil, as you said: {saidNil.map((k) => LABEL[k.split(':')[1]]).join(', ')}.{' '}
            <button type="button" data-testid={`read-nil-undo-${y.year}`} class={LINK_BUTTON}
              onClick={() => { tick(fs.filter((f) => f.nil && ticked(f)), false); setNil((x) => x.filter((k) => !k.startsWith(`${y.year}:`))); }}>Undo</button>
          </p>}
          {y.ties && open.length > 0 && <button type="button" data-testid={`read-all-${y.year}`} class={`mt-2 ${BUTTON}`} onClick={() => tick(open, true)}>Confirm all {open.length} for {y.fy}</button>}
          <ul class="mt-2 divide-y divide-line">{fs.map((f) => <li key={f.head} class="py-1.5">
            <label class="flex items-start gap-2 text-sm">
              <input id={`read-${f.year}-${f.head}`} data-testid={`read-${f.year}-${f.head}`} type="checkbox" class="mt-1" checked={ticked(f)}
                onChange={(e) => tick([f], (e.currentTarget as HTMLInputElement).checked)} />
              <span class="min-w-0"><span class="font-medium text-ink">{LABEL[f.head]}: {rupees(f.value)}</span>
                {failing.has(f.head) && <span class="ml-1 text-warn">(in a check that does not tie)</span>}
                {f.nil ? <span class="block text-ink-muted">Nil, as you said</span>
                  : f.at.map((a) => <span key={`${a.sheet ?? a.page}:${a.cell ?? a.line}:${a.n}`} class="block break-words text-ink-muted">{where(a)}</span>)}</span>
            </label>
          </li>)}</ul>
        </div>;
      })}
      {sr && lines.length > 0 && <details data-testid="read-unplaced" class="mt-4 rounded-control border border-line p-3" open={fold ?? !r.figures.length}
        onToggle={(e) => setFold((e.currentTarget as HTMLDetailsElement).open)}>
        <summary class="cursor-pointer text-sm font-medium text-ink">{lines.length} line{lines.length > 1 ? 's' : ''} not matched to a head{lines.length > waiting ? `, ${lines.length - waiting} placed by you` : ''}{waiting ? `, ${waiting} waiting for you` : ''}</summary>
        <p class={HINT}>Each counts nowhere until you say where it goes.</p>
        <ul class="mt-2 divide-y divide-line">{lines.map((u, i) => <li key={u.key} data-testid={`read-line-${i}`} class="py-2 text-sm">
          <span class="font-medium text-ink">{u.label}</span>
          <span class="block break-words text-ink-muted">Sheet ‘{u.sheet}’, {u.cell}: {u.values.map((v) => `${v.fy} ${grouped(v.raw)}`).join('; ')}</span>
          {u.say && <span class="block text-ink-muted">This {u.say}</span>}
          <SelectField id={`read-as-${i}`} class="mt-1 max-w-xs" label="Count it as" placeholder="Not yet"
            value={placed[u.key] ? placed[u.key].head || '-' : ''} options={PLACES}
            onChange={(v) => { setFold(true); setPlaced((x) => { const n = { ...x }; if (v) n[u.key] = { line: u, head: v === '-' ? '' : v as HeadId }; else delete n[u.key]; return n; }); }} />
        </li>)}</ul>
      </details>}
      {r.notes.length > 0 && <ul data-testid="read-notes" class={`list-disc pl-5 ${LIST}`}>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      {book && book.book.notes.length > 0 && <ul data-testid="read-book-notes" class={`list-disc pl-5 ${LIST}`}>{book.book.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>}
  </Section>;
}
