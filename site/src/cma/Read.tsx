/**
 * Reading an audited statement (U1, D-UX-48; SUBS5). One button takes the CA's PDF or the statements as a workbook (.xlsx)
 * or a .csv. A PDF is read into text lines on the phone; only the lines go to the Worker, whose AI points to where each head
 * is printed; engine/read.ts copies the digits, applies the units and checks the sums against the statement's printed
 * totals. A workbook is read on the phone alone, with no AI (D-BIZ-39 point 8): engine/read-sheet.ts matches each line's
 * words to a head and copies each figure from its cell, under the same checks. Each figure is shown with its page and line,
 * or its sheet and cell, and nothing enters the forms until the borrower ticks it. "Confirm all" for a year appears only
 * when every check run that year ties, so a figure in a check that fails is ticked on its own. A head the statement does not
 * print waits for the borrower to say it is nil, head by head; a statement the file does not hold at all is said so, its
 * checks not run and none of its heads offered as nil. A line the reader does not know waits for the borrower to place it.
 * Every sheet with figures shows its units and they can be changed; a sheet that does not say them waits, as does a cell
 * not read (a formula with no figure saved), and nil is offered only once nothing waits (D-UX-406). On a path that asks
 * nothing else (`asks`: the CMA's and the projections' Simple read), a head no check covers that the file did not give
 * (drawings, the instalments due within 12 months) is asked beside its year, a box and a Nil each: the limit by the books
 * needs every head, and a read and confirmed statement left the Simple path at the turnover method (Orchestrator 22's walk
 * of cb2725c). On the CMA (`ahead`), the accountant's own CMA workbook is read too, its estimate and projection with the
 * audited years (CMA4a), and a blank one is offered to fill (template.ts).
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { BUTTON, CellInput, HINT, LINK_BUTTON, Section, SelectField } from '../fields';
import { READ, numbersOf, place, type Answer, type Line, type Read, type ReadFigure, type ReadRef } from '../../../engine/read';
import type { CrMeans, SheetRead, SheetUnit, Unplaced } from '../../../engine/read-sheet';
import type { HeadId, YearId } from '../../../engine/cma';
import type { Book } from '../doc/xlsx-read';
import { HEADS, tidyAmount, type CmaState } from './model';
import { SAID_BESIDE } from './said';
import { linesOfFile } from './pdf-lines';
import { FULL, SHORT, and, typedNote, unchecked, unitWord, whyOf, type Why } from './gaps';
import { bearer } from '../account/plan';
import { isoDate, save } from '../download';
import { templateDoc } from './template';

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
const CRS = [{ value: 'credit', label: 'Credit (against Dr)' }, { value: 'crore', label: 'Crore' }];
/**
 * What holds a check, as the engine names it ("Other liabilities (Balance sheet!A12)", "the units of sheet 'P&L'"), in the
 * page's words and short: one line by its label and cell, several on a sheet by their count and cells.
 */
const holdsText = (ws: string[]) => {
  const cells = new Map<string, { label: string; cell: string }[]>(), rest: string[] = [];
  for (const w of ws) {
    const m = /^(.*) \(([^()!]+)!([A-Z]+\d+)\)$/.exec(w);
    if (m) cells.set(m[2], [...(cells.get(m[2]) ?? []), { label: m[1], cell: m[3] }]); else rest.push(w);
  }
  return [...[...cells].map(([sheet, xs]) => xs.length === 1 ? `${xs[0].label} (sheet ‘${sheet}’, ${xs[0].cell})` : `${xs.length} lines of sheet ‘${sheet}’ (${xs.map((x) => x.cell).join(', ')})`), ...rest].join('; ');
};
/** Where a sheet's units came from, under its picker: its words, the borrower's choice, or nothing yet. */
const unitHint = (u: SheetUnit) => u.waits ? (u.conflict ? `It names two units, ${u.conflict.join(' and ')}: say which.` : 'It does not say: choose to read its figures.')
  : u.from === 'chosen' ? `As you chose${u.conflict ? `; its header names ${u.conflict.join(' and ')}` : u.header ? `; its header says ${u.header}` : ''}.`
  : `Its header says ${u.header ?? u.word}.`;
/** Where a line not matched may go: the heads of the statement it is printed in (the engine's list), or left out. */
const placesOf = (u: Unplaced) => [...u.heads.map((h) => ({ value: h, label: LABEL[h] })), { value: '-', label: 'Leave it out' }];
/** A workbook or a .csv, by its name or type; an old .xls or an .ods is opened too, to be asked for as .xlsx. */
const isSheet = (f: File) => /\.(xlsx|xlsm|xls|csv|ods|numbers)$/i.test(f.name) || /spreadsheet|excel|csv/i.test(f.type);
const ACCEPT = 'application/pdf,.pdf,.xlsx,.xlsm,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12,application/vnd.ms-excel';
/** A cell's digits grouped as the borrower writes them (3,50,000.00); the digits themselves unchanged. */
const grouped = (raw: string) => raw.replace(/^(-?)(\d+)(?=\.|$)/, (_, m: string, d: string) => m + (d.length > 3 ? `${d.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${d.slice(-3)}` : d));
/**
 * A cell as written, then its sheet's unit, never inside it: "2.00 lakh", "(5.00) lakh", "5.00/- Dr in lakh" (Orchestrator
 * 22's walk of cb2725c); none added where the cell's own words give it ("20.00 Cr" read as crore, not "20.00 Cr crore":
 * Orchestrator 21's walk of 0bb392d).
 */
const written = (raw: string, mult?: number, own?: true) => {
  const g = grouped(raw);
  return !mult || mult === 1 || own || !WORD[mult] ? g : /[\d)]$/.test(g.trim()) ? `${g} ${WORD[mult]}` : `${g} in ${WORD[mult]}`;
};
/**
 * Where a figure was read: a PDF's page and line, or a workbook's sheet and cell with the line and the cell as shown, and
 * "(taken away)" whenever the cell lowers its head: written as a minus and kept, or written plain and turned (`less`, a Dr
 * among credits, a Less line), so "(5.00)" and "5.00 Dr" read alike (Orchestrator 22's walk of cb2725c).
 */
const where = (a: ReadRef) => a.sheet === undefined ? `page ${a.page}, line ${a.line}: ${a.text}`
  : `Sheet ‘${a.sheet}’, ${a.cell}: ${a.label ?? a.text}, ${written(a.raw, a.mult, a.own)}${!!a.less !== !!numbersOf(a.raw)[0]?.negative ? ' (taken away)' : ''}`;
/** A figure of a line not matched: its units as the sheet gives them, and the rupees they make (2.00 lakh, ₹2,00,000). */
const amountOf = (v: Unplaced['values'][number]) => v.mult && v.mult !== 1 ? `${written(v.raw, v.mult, v.own)} (${rupees(v.value)})` : rupees(v.value);
const STATEMENT = { bs: 'balance sheet', pl: 'profit and loss account' } as const;
/** A head the borrower says is nil: a chip each, so no tap makes a run of heads nil at once (the walk of #344). */
const CHIP = 'inline-flex min-h-11 items-center rounded-full border border-edge bg-field px-3.5 text-sm text-ink hover:border-ink';
/** A line's place in its workbook, to keep the unplaced lines in the order the borrower sees them in Excel. */
/**
 * A head typed by the borrower, or nil on a tap (a box and a chip, 44 px each), where a read or the books leave it blank:
 * beside the read (`asks`) and on the CMA's report while the limit by the books waits for it (Orchestrator 22's walk).
 * In rupees, said by the ₹ before it, whatever the statement's unit; a bare figure under one of that unit (`unit`) is said
 * back in rupees with how to type it, and a figure the engine refuses says why at the box (Orchestrator 24's review).
 */
/** Why a figure below nil is refused, at its box (the engine's `refuses`). */
const BELOW = 'Not below nil: type it as a figure of 0 or more, without a minus or brackets.';
export function TypeOrNil({ id, label, fy, value, put, why, unit }: { id: string; label: string; fy: string; value: string; put: (t: string) => void; why?: Why; unit?: number }) {
  const note = why ? undefined : typedNote(value, unit);
  return <li class="py-2" data-why={why}>
    {/* The label on the box's line (baseline), whatever message runs under the box. */}
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-2">
      <label for={id} class="min-w-0 flex-1 basis-48 text-sm font-medium text-ink">{label}</label>
      {/* ₹, the box and Nil on one line; the box's own message (not understood, or below nil) runs under all three. No `decimal`: "18 L" needs letters. */}
      <div class="grid grid-cols-[auto_9rem_1fr] items-center gap-x-2 [&>p]:order-last [&>p]:col-span-3"><span aria-hidden="true" class="text-sm text-ink-muted">₹</span>
        <CellInput id={id} name={`${label}, ${fy}, in rupees`} value={value} onCommit={put} tidy={tidyAmount} invalid={!!why} wrong={why === 'below' ? BELOW : undefined} />
        <button type="button" data-testid={`${id}-nil`} class={`${CHIP} justify-self-start`} aria-label={`${label} is nil`} aria-pressed={value.trim() === '0'} onClick={() => put('0')}>Nil</button></div>
    </div>
    {note && <p data-testid={`${id}-unit`} class="mt-1 text-sm text-warn text-pretty" role="status">{note}</p>}
  </li>;
}
const order = (sheets: string[], u: Unplaced) => { const m = /^([A-Z]+)(\d+)$/.exec(u.cell); return [sheets.indexOf(u.sheet), m ? Number(m[2]) : 0, m ? m[1].length * 100 + m[1].charCodeAt(0) : 0]; };

async function ask(lines: Line[]): Promise<Answer | string> {
  try {
    // Signed in, the session goes with it: a plan's reads are counted against its account (SUBS8), past the free caps.
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', ...(await bearer()) }, body: JSON.stringify({ lines }) });
    const body = await r.json().catch(() => ({})) as { answer?: Answer; error?: string };
    if (r.ok && body.answer) return body.answer;
    // No reader behind the site yet (the Worker not deployed): the page itself answers 404 or 405.
    return body.error ?? (r.status === 404 || r.status === 405 ? 'Reading statements is not switched on yet: type the figures.' : 'The statement could not be read just now: type the figures, or try again.');
  } catch { return 'The reader could not be reached: type the figures, or try again.'; }
}

export function ReadStatement({ s, update, title = 'Or read your audited statement', asks, ahead, onOpen }: { s: CmaState; update: Update; title?: string; asks?: boolean;
  /** The CMA's read: a CMA workbook's estimate and projection are read too, and a blank workbook is offered (CMA4a). */
  ahead?: boolean;
  /** Whether a file is open, read or opened as a workbook (MODE4c: the books' gaps are asked by the reader then, never twice). */
  onOpen?: (open: boolean) => void }) {
  const [stage, setStage] = useState<Stage>({ kind: 'idle' });
  // What the borrower said about this file: the units of a sheet ('' for a PDF), where an unknown line goes, which heads are nil.
  const [units, setUnits] = useState<Record<string, number>>({});
  const [placed, setPlaced] = useState<Record<string, { line: Unplaced; head: HeadId | '' }>>({});
  const [nil, setNil] = useState<string[]>([]);
  // What "Cr" after a figure means on a sheet that writes no Dr: credit or crore, by sheet, as the borrower says.
  const [crs, setCrs] = useState<Record<string, CrMeans>>({});
  // The fold of unknown lines opens by itself when nothing else was found or a line in it holds a check (Orchestrator 21's
  // walk of 0bb392d), and stays as the borrower leaves it.
  const [fold, setFold] = useState<boolean>();
  const got = stage.kind === 'read' ? stage : undefined, book = stage.kind === 'sheet' ? stage : undefined;
  const open = !!(got || book);
  useEffect(() => { onOpen?.(open); }, [open]);
  const as = useMemo(() => Object.fromEntries(Object.entries(placed).map(([k, p]) => [k, p.head])), [placed]);
  const r: Read | SheetRead | undefined = useMemo(() => got ? place(got.lines, got.answer, s.startYear, units[''], nil)
    : book ? book.readSheets(book.book.sheets, { startYear: s.startYear, units, as, nil, cr: crs, ...(ahead ? { ahead } : {}) }) : undefined, [got, book, s.startYear, units, as, nil, crs, ahead]);
  const sr = r && 'sheets' in r ? r as SheetRead : undefined;

  const choose = async (file?: File) => {
    if (!file) return;
    setUnits({}); setPlaced({}); setNil([]); setCrs({}); setFold(undefined);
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
  const put = (year: YearId, h: HeadId, t: string) => update((x) => ({ ...x, figures: { ...x.figures, [year]: { ...x.figures[year], [h]: t } } }));
  // Every sheet with figures shows its units and can change them; a sheet whose figures each say their own units has none.
  const unitAsk: SheetUnit[] = !r ? [] : sr ? sr.sheets.filter((u) => u.asked)
    : [{ name: '', used: true, mult: r.unit?.mult, from: r.unit?.from === 'chosen' ? 'chosen' : r.unit ? 'sheet' : undefined, ...(r.unit ? {} : { waits: true as const }) }];
  const setUnit = (name: string, v: string) => setUnits((x) => { const n = { ...x }; if (v) n[name] = Number(v); else delete n[name]; return n; });
  const unread = sr ? sr.unread : [];
  const sheetNames = book ? book.book.sheets.map((x) => x.name) : [];
  const lines = sr ? [...Object.values(placed).filter((p) => p.head !== '' || !sr.unplaced.some((u) => u.key === p.line.key)).map((p) => p.line), ...sr.unplaced]
    .filter((u, i, all) => all.findIndex((x) => x.key === u.key) === i)
    .sort((a, b) => { const x = order(sheetNames, a), y = order(sheetNames, b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }) : [];
  const waiting = lines.filter((u) => !(u.key in placed)).length;
  /** A line not yet placed that holds a figure for the year: "Confirm all" waits for it, whatever the checks say. */
  const waitsIn = (y: string) => lines.some((u) => !(u.key in placed) && u.values.some((v) => v.year === y && v.value !== 0));
  const found = r ? r.figures.filter((f) => !f.nil).length : 0;
  // What figures still wait for before they are read: a sheet's units, or what its Cr means, each asked below.
  const waitFor = !r ? [] : sr ? sr.sheets.flatMap((u) => [...(u.waits ? [`the units of sheet ‘${u.name}’`] : []), ...(u.crAsks && !u.cr ? [`what Cr means on sheet ‘${u.name}’`] : [])])
    : r.unit ? [] : ['the statement’s units'];

  return <Section id="read" title={title}>
    <p class={HINT}>{ahead ? 'Your CA’s PDF, or the statements or the CMA they made in Excel (.xlsx) or CSV. A CMA workbook gives the estimate and the projection too.'
      : 'Your CA’s PDF, or the statements in Excel (.xlsx) or CSV.'} Each figure shows where it was found, and counts only once you tick it. An Excel or CSV file is read on this device alone; of a PDF, only its text leaves it.</p>
    <label class={`mt-3 cursor-pointer ${BUTTON} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus`}>
      Read a statement (PDF or Excel)
      <input id="read-file" data-testid="read-file" type="file" accept={ACCEPT} class="sr-only"
        onChange={(e) => { const i = e.currentTarget as HTMLInputElement; void choose(i.files?.[0]); i.value = ''; }} />
    </label>
    {/* A blank CMA workbook for the accountant to fill: Forms II and III under this CMA's five years, read back here. */}
    {ahead && <p class="mt-2 text-sm text-ink-muted">No CMA in Excel yet?{' '}
      <button type="button" data-testid="read-template" class={LINK_BUTTON}
        onClick={() => save(templateDoc(s.startYear), 'xlsx', `CMA workbook ${isoDate(new Date())}.xlsx`, new Date())}>Download a blank CMA workbook</button> to fill in Excel.</p>}
    {/* One live region, there before anything is read, so what is being read and what was found are both announced. */}
    <div role="status">
      {stage.kind === 'busy' && <p data-testid="read-busy" class={HINT}>{stage.what}</p>}
      {r && (got || book) && <p data-testid="read-found" class={HINT}>{(got ?? book)!.name}: {found
        ? `${found} figure${found > 1 ? 's' : ''} found${waitFor.length ? `; more wait for ${and(waitFor)}, asked below` : ''}. None counts until ticked.`
        : waitFor.length ? `its figures wait for ${and(waitFor)}, asked below.` : sr && lines.length ? 'no line matched to a head yet: say below where each goes.' : 'no figures found.'}</p>}
    </div>
    {stage.kind === 'said' && <p data-testid="read-said" class="mt-2 text-sm font-medium text-warn" role="alert">{stage.text}</p>}
    {r && (got || book) && <div data-testid="read-result" class="mt-3">
      {unitAsk.length > 0 && <div data-testid="read-units" class="mt-2 grid max-w-2xl gap-3 sm:grid-cols-2">{unitAsk.map((u, i) => {
        const value = units[u.name] ?? u.mult;
        return <div key={u.name} data-testid={`read-unit-${i}`} data-waits={u.waits ? '' : undefined}>
          <SelectField id={`read-unit${sr ? `-${i}` : ''}`} label={sr ? `Sheet ‘${u.name}’ is in` : 'The statement’s figures are in'}
            placeholder={value === undefined ? 'Choose' : undefined} value={value === undefined ? '' : String(value)} options={UNITS} invalid={!!u.waits}
            onChange={(v) => setUnit(u.name, v)} />
          <p class={`mt-1 text-sm ${u.waits ? 'text-warn' : 'text-ink-muted'}`}>{sr ? unitHint(u) : u.waits ? 'It does not say: choose to read its figures.' : u.from === 'chosen' ? 'As you chose.' : 'As the statement says. Change it if that is wrong.'}</p>
          {u.crAsks && <SelectField id={`read-cr-${i}`} class="mt-2" label={`On ‘${u.name}’, Cr after a figure means`} placeholder="Choose"
            value={crs[u.name] ?? ''} options={CRS} invalid={!crs[u.name]}
            onChange={(v) => setCrs((x) => { const n = { ...x }; if (v) n[u.name] = v as CrMeans; else delete n[u.name]; return n; })} />}
        </div>;
      })}</div>}
      {r.years.map((y) => {
        const fs = r.figures.filter((f) => f.year === y.year), open = fs.filter((f) => !ticked(f));
        const failing = new Set(y.checks.filter((c) => c.state === 'differs').flatMap((c) => c.heads));
        const have = new Set(fs.map((f) => f.head));
        // Nil is offered only once nothing waits (the engine says 'missing' only then), and never for a cell not read.
        const notRead = new Set(unread.filter((x) => x.year === y.year && x.head).map((x) => x.head));
        // A statement the file does not hold is said once, and none of its heads is offered as nil (the engine marks it `none`).
        const absent = [...new Set(y.checks.filter((c) => c.state === 'missing' && !c.none).flatMap((c) => c.heads))].filter((h) => !have.has(h) && !notRead.has(h));
        const none = (['bs', 'pl'] as const).map((k) => ({ k, n: y.checks.filter((c) => c.none === k).length })).filter((x) => x.n > 0);
        // Cells only Excel can give (a formula with no figure saved, an error); a Cr cell is answered beside its sheet's units.
        const unreadHere = unread.filter((x) => x.year === y.year && x.why !== 'cr');
        // A check waiting on heads the statement does not have counts them; the offer below names them once.
        const gone = new Set(absent.map((h) => LABEL[h]));
        const unseen = (c: { missing: string[] }) => {
          const k = c.missing.filter((m) => gone.has(m)).length, rest = c.missing.filter((m) => !gone.has(m));
          const heads = k ? `${k} of its heads ${k > 1 ? 'are' : 'is'} not in the statement` : '';
          return `: not checked, as ${rest.length ? `${and(rest)} ${rest.length > 1 ? 'were' : 'was'} not found${heads ? ', and ' : ''}` : ''}${heads}.`;
        };
        // A year with nothing read yet says once, in its heading, what it waits for; its checks then say no more (Orchestrator 20’s walk of #344).
        const said = fs.length ? [] : [...new Set(y.checks.flatMap((c) => (c.state === 'waits' ? c.waits ?? [] : [])))];
        // What no check covers and the file did not give, asked beside the year once anything of it is read (`asks`).
        // Asked only once every sheet's units are set, so no Nil is tapped for a head the file then gives (Orchestrator 24's review).
        const extra = asks && fs.length && !waitFor.length ? unchecked(y.checks, new Set([...have, ...notRead].filter((h): h is HeadId => !!h))) : [];
        // The year's unit, where all its figures read share one: a bare 18 typed beside them is then said back as ₹18.
        const mults = [...new Set(fs.flatMap((f) => f.at.filter((a) => !a.own).map((a) => (sr ? a.mult ?? 1 : r.unit?.mult ?? 1))))];
        const unit = mults.length === 1 ? mults[0] : undefined;
        return <div key={y.year} data-testid={`read-year-${y.year}`} class="mt-4">
          <h3 class="font-medium text-ink">{y.fy}: {said.length ? `its figures wait for ${holdsText(said)}` : `${fs.length} figure${fs.length === 1 ? '' : 's'}, ${fs.length - open.length} ticked`}</h3>
          <ul data-testid={`read-checks-${y.year}`} class={LIST}>{none.map(({ k, n }) => <li key={k} data-state="none" data-none={k}>
            ○ No {STATEMENT[k]} for {y.fy} was found in the file, so {n > 1 ? `its ${n} checks are` : 'its check is'} not run. Type its figures yourself.
          </li>)}{y.checks.filter((c) => !c.none).map((c) => <li key={c.id} data-state={c.state}>
            {/* A check not run is marked apart from one that fails. */}
            {c.state === 'ties' ? '✓ ' : c.state === 'waits' ? '… ' : c.state === 'missing' ? '○ ' : '✗ '}{c.what}
            {c.state === 'differs' && `: ${rupees(c.sum ?? 0)} added ≠ ${rupees(c.printed ?? 0)} printed, off by ${rupees(Math.abs(c.diff ?? 0))}. Look at these figures before ticking.`}
            {c.state === 'missing' && unseen(c)}
            {c.state === 'waits' && (said.length ? ': not checked yet.' : `: waits for ${holdsText(c.waits ?? [])}.`)}
          </li>)}</ul>
          {absent.length > 0 && <div data-testid={`read-absent-${y.year}`} class="mt-2 text-sm text-ink">
            <p>Not in the statement for {y.fy}. If one is nil, tap it:</p>
            <div class="mt-1.5 flex flex-wrap gap-2">{absent.map((h) => <button key={h} type="button" data-testid={`read-nil-${y.year}-${h}`} class={CHIP}
              onClick={() => setNil((x) => [...x, `${y.year}:${h}`])}>{LABEL[h]} is nil</button>)}</div>
          </div>}
          {extra.length > 0 && <div data-testid={`read-extra-${y.year}`} class="mt-3 text-sm text-ink">
            <p>Also needed for {y.fy}, and not in the statement: type {extra.length > 1 ? 'each' : 'it'} in rupees{unitWord(unit) && SHORT[unit!] ? ` (1.5 ${SHORT[unit!]} for 1.5 ${unitWord(unit)})` : ''}, or tap Nil.</p>
            <ul class="mt-1 divide-y divide-line">{extra.map((h) => <TypeOrNil key={h} id={`read-type-${y.year}-${h}`} label={FULL[h]} fy={y.fy}
              value={s.figures[y.year][h]} put={(t) => put(y.year, h, t)} why={whyOf(h, s.figures[y.year][h])} unit={unit} />)}</ul>
          </div>}
          {y.ties && !waitsIn(y.year) && open.length > 0 && <button type="button" data-testid={`read-all-${y.year}`} class={`mt-2 ${BUTTON}`} onClick={() => tick(open, true)}>Confirm all {open.length} for {y.fy}</button>}
          <ul class="mt-2 divide-y divide-line">{fs.map((f) => <li key={f.head} class={`flex justify-between gap-3 ${f.nil ? 'items-center' : 'items-start'}`}>
            <label class="flex min-h-11 min-w-0 flex-1 items-start gap-2 py-2 text-sm">
              <input id={`read-${f.year}-${f.head}`} data-testid={`read-${f.year}-${f.head}`} type="checkbox" class="mt-1" checked={ticked(f)}
                onChange={(e) => tick([f], (e.currentTarget as HTMLInputElement).checked)} />
              <span class="min-w-0"><span class="font-medium text-ink">{LABEL[f.head]}: {rupees(f.value)}</span>
                {failing.has(f.head) && <span class="ml-1 text-warn">(in a check that does not tie)</span>}
                {f.nil ? <span class="block text-ink-muted">Nil, as you said</span>
                  : f.at.map((a) => <span key={`${a.sheet ?? a.page}:${a.cell ?? a.line}:${a.n}`} class="block break-words text-ink-muted">{where(a)}</span>)}</span>
            </label>
            {/* Undo beside its own nil, outside the tick's label, so it is one tap and never inside a line of text. */}
            {f.nil && <button type="button" data-testid={`read-nil-undo-${f.year}-${f.head}`} class={`shrink-0 text-sm ${LINK_BUTTON}`} aria-label={`Undo ${LABEL[f.head]} is nil`}
              onClick={() => { if (ticked(f)) tick([f], false); setNil((x) => x.filter((k) => k !== `${f.year}:${f.head}`)); }}>Undo</button>}
          </li>)}</ul>
          {unreadHere.length > 0 && <ul data-testid={`read-unread-${y.year}`} class="mt-1 divide-y divide-line">{unreadHere.map((x) => <li key={`${x.sheet}!${x.cell}`} class="py-1.5 text-sm">
            <span class="font-medium text-ink">{x.head ? LABEL[x.head] : x.label.trim()}: not read</span>
            <span class="block break-words text-ink-muted">Sheet ‘{x.sheet}’, {x.cell}: {x.why === 'formula' ? 'a formula with no figure saved. Open the file in Excel, save it, and choose it again.'
              : x.why === 'text' ? 'a figure written as text that could not be read. Type it as a number in Excel, save the file, and choose it again.'
              : x.why === 'twice' ? 'two figures for one year on this line. Keep one, save the file, and choose it again.'
              : `${x.error ?? 'an error'} in place of a figure. Correct it in Excel, save the file, and choose it again.`}</span>
          </li>)}</ul>}
        </div>;
      })}
      {sr && lines.length > 0 && <details data-testid="read-unplaced" class="mt-4 rounded-control border border-line px-3 open:pb-3" open={fold ?? (!r.figures.length || lines.some((u) => u.waits && !(u.key in placed)))}
        onToggle={(e) => setFold((e.currentTarget as HTMLDetailsElement).open)}>
        <summary class="flex min-h-11 cursor-pointer items-center text-sm font-medium text-ink">{lines.length} line{lines.length > 1 ? 's' : ''} not matched to a head{lines.length > waiting ? `, ${lines.length - waiting} placed by you` : ''}{waiting ? `, ${waiting} waiting for you` : ''}</summary>
        <p class={HINT}>Each counts nowhere until you say where it goes.</p>
        <ul class="mt-2 divide-y divide-line">{lines.map((u, i) => <li key={u.key} data-testid={`read-line-${i}`} class="py-2 text-sm">
          <span class="font-medium text-ink">{u.label}</span>
          {u.values.map((v) => <span key={v.cell} class="block break-words text-ink-muted">Sheet ‘{u.sheet}’, {v.cell}: {v.fy}, {amountOf(v)}</span>)}
          {u.say && <span class="block text-ink-muted">This {u.say}</span>}
          <SelectField id={`read-as-${i}`} class="mt-1 max-w-xs" label="Count it as" placeholder="Not yet"
            value={placed[u.key] ? placed[u.key].head || '-' : ''} options={placesOf(u)}
            onChange={(v) => { setFold(true); setPlaced((x) => { const n = { ...x }; if (v) n[u.key] = { line: u, head: v === '-' ? '' : v as HeadId }; else delete n[u.key]; return n; }); }} />
        </li>)}</ul>
      </details>}
      {r.notes.some((n) => !sr || !SAID_BESIDE.test(n)) && <ul data-testid="read-notes" class={`list-disc pl-5 ${LIST}`}>{r.notes.filter((n) => !sr || !SAID_BESIDE.test(n)).map((n) => <li key={n}>{n}</li>)}</ul>}
      {book && book.book.notes.length > 0 && <ul data-testid="read-book-notes" class={`list-disc pl-5 ${LIST}`}>{book.book.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>}
  </Section>;
}
