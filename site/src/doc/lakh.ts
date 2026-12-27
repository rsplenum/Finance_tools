/**
 * Statements across years in ₹ lakh to two places, for the screen, the PDF and the Word copy; the Excel copy keeps the
 * exact rupees (D-DOC-41 for the project report's annexures; every tool's year tables since Rahul's review of 27-12-2026,
 * UX-99.3b). One copy for the DSCR, the CMA and the project report.
 *
 * Nothing is worked out here: each amount is the engine's exact figure behind its cell, or the rupees printed where the
 * cell holds none, written shorter by the composer's own form (`lakhFigure`); a ratio, a per cent or a count stays as printed.
 */
import { lakhFigure } from '../../../engine/report-compose';
import type { Block, Cell, Doc, Table } from './doc';

export const LAKH_HEAD = '₹ lakh';
export const ROUNDING_NOTE = 'Annual statements are in ₹ lakh, rounded to two decimals; exact rupee totals are in the Excel workbook.';
const RUPEES = /^[−-]?[\d,]+$/, YEAR = /^20\d\d-\d\d\b/;
const IN_RUPEES = /^Amounts in rupees(; DSCR in times)?$/;

/** A line of rupees among ratios names its unit itself: "Net working capital (₹)". */
const OWN = /\(₹\)$/;
const years = (t: Table) => t.columns.filter((c) => YEAR.test(c.label)).length >= 2;
const inRupees = (t: Table) => t.columns[0]?.label === 'Rupees' || IN_RUPEES.test(t.unit ?? '');

export function inLakhs(t: Table): Table {
  const some = !inRupees(t); // only the lines that name rupees; the ratios beside them stay as printed
  const cell = (c: Cell, i: number): Cell => {
    if (!i) return c;
    if (c.figure?.kind === 'amount') return { text: lakhFigure(c.figure.value) };
    if (!c.figure && RUPEES.test(c.text)) return { text: lakhFigure(Number(c.text.replace(/,/g, '').replace('−', '-'))) };
    return { text: c.text };
  };
  const unit = t.unit?.replace('Amounts in rupees', `Amounts in ${LAKH_HEAD}`);
  return { ...t, ...(unit ? { unit } : {}), columns: t.columns.map((col, i) => (!i && col.label === 'Rupees' ? { ...col, label: LAKH_HEAD } : col)), rows: t.rows.map((r) => (!some ? { ...r, cells: r.cells.map(cell) }
    : OWN.test(r.cells[0]?.text ?? '') ? { ...r, cells: r.cells.map((c, i) => (i ? cell(c, i) : { ...c, text: c.text.replace(OWN, '(₹ lakh)') })) } : r)) };
}
/** A statement in rupees as its two copies: the rupees for the Excel copy, the lakh for the screen and the paper. */
const twin = (b: Block & { kind: 'table' }): Block[] => [{ ...b, again: true as const }, { ...b, paper: true as const, table: inLakhs(b.table) }];
const plainTable = (b: Block): b is Block & { kind: 'table' } => b.kind === 'table' && !b.again && !b.paper;

/** An annexure's statement headed "Rupees", whatever its columns. */
export const lakhTwin = (b: Block): Block[] => (plainTable(b) && b.table.columns[0]?.label === 'Rupees' ? twin(b) : [b]);
/** A table of two financial years or more whose amounts, or a line of them, are in rupees. */
const acrossYears = (t: Table) => years(t) && (inRupees(t) || t.rows.some((r) => OWN.test(r.cells[0]?.text ?? '')));

/** The whole document, its year tables in ₹ lakh on the screen and the paper, with the one line that says so under the first, unless the document says it already. */
export function yearsInLakh<D extends Doc>(doc: D): D {
  let said = doc.parts.some((p) => p.blocks.some((b) => b.kind === 'text' && b.text === ROUNDING_NOTE));
  return { ...doc, parts: doc.parts.map((p) => ({ ...p, blocks: p.blocks.flatMap((b): Block[] => {
    if (!plainTable(b) || !acrossYears(b.table)) return [b];
    const two = twin(b), line: Block[] = said ? [] : [{ kind: 'text', text: ROUNDING_NOTE, small: true, paper: true }];
    said = true;
    return [...two, ...line];
  }) })) };
}
