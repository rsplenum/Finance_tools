/**
 * The blank Arthaganit CMA workbook (CMA4a): Forms II and III, one line for each figure the CMA page takes, in words the
 * workbook reader (engine/read-sheet.ts) knows, under the five year ends of this CMA and the word for each (audited,
 * estimated, projected). The accountant fills it in Excel and it is read back on the statement step, each figure ticked
 * there before it counts. Its cells are blank and hold no formula (D-DOC-21); the totals are the accountant's own, and the
 * reader checks the lines against them. tests/cma-book.test.ts fills a downloaded copy with case K and reads it back.
 */
import { YEARS, type HeadId } from '../../../engine/cma';
import type { Doc, Row } from '../doc/doc';
import { SITE_NAME } from '../site';

/** A line of a form: its words, and the head of the CMA it gives (a total is checked, never counted). */
export interface TemplateLine { label: string; head?: HeadId; total?: true }
const KIND = { audited: 'Audited', estimate: 'Estimated', projection: 'Projected' } as const;

export const TEMPLATE_FORMS: { name: string; title: string; groups: { name?: string; lines: TemplateLine[] }[] }[] = [
  { name: 'Form II', title: 'Form II: Operating statement', groups: [{ lines: [
    { label: 'Net sales', head: 'sales' },
    { label: 'Other income', head: 'otherIncome' },
    { label: 'Raw materials consumed', head: 'materials' },
    { label: 'Direct labour, power, fuel and other manufacturing expenses', head: 'otherDirect' },
    { label: 'Salaries and staff costs', head: 'employees' },
    { label: 'Selling, general and administrative expenses, other than salaries', head: 'sga' },
    { label: 'Depreciation', head: 'depreciation' },
    { label: 'Interest on working capital', head: 'wcInterest' },
    { label: 'Interest on term loans', head: 'tlInterest' },
    { label: 'Profit before tax', total: true },
    { label: 'Provision for taxes', head: 'tax' },
    { label: 'Net profit', total: true },
    { label: 'Drawings or dividends paid', head: 'drawings' },
  ] }] },
  { name: 'Form III', title: 'Form III: Analysis of balance sheet', groups: [
    { name: 'Liabilities', lines: [
      { label: 'Short-term borrowings from banks', head: 'bankWc' },
      { label: 'Sundry creditors (trade)', head: 'creditors' },
      { label: 'Other current liabilities and provisions', head: 'otherCl' },
      { label: 'Instalments of term loans due within one year', head: 'tlDue12' },
      { label: 'Term loans (excluding instalments due within one year)', head: 'termLoans' },
      { label: 'Unsecured loans from promoters', head: 'promoterLoans' },
      { label: 'Share capital or proprietor’s capital', head: 'capital' },
      { label: 'Reserves and surplus', head: 'reserves' },
      { label: 'Total liabilities', total: true },
    ] },
    { name: 'Assets', lines: [
      { label: 'Net block', head: 'netBlock' },
      { label: 'Other non-current assets', head: 'nonCurrent' },
      { label: 'Inventory', head: 'stock' },
      { label: 'Sundry debtors (receivables)', head: 'debtors' },
      { label: 'Cash and bank balances', head: 'cash' },
      { label: 'Other current assets', head: 'otherCa' },
      { label: 'Total assets', total: true },
    ] },
  ] },
];

/** The year ends of a CMA whose latest audited year ends in March of `startYear`, oldest first, with their words. */
export const templateYears = (startYear: number) => YEARS.map((y, i) => ({ id: y.id, end: `31-03-${startYear - 2 + i}`, word: KIND[y.kind as keyof typeof KIND] }));

/** The blank workbook as a document: a sheet saying how to fill it, then Form II and Form III. */
export function templateDoc(startYear: number): Doc {
  const years = templateYears(startYear), blank = years.map(() => ({ text: '' }));
  return {
    title: 'CMA workbook', header: 'CMA workbook', footer: `${SITE_NAME} CMA workbook`, creator: SITE_NAME,
    parts: [
      { name: 'How to fill', blocks: [
        { kind: 'title', text: 'CMA workbook' },
        { kind: 'list', items: [
          `Fill the figures of Forms II and III for the years ended March ${startYear - 2} to March ${startYear + 2}: three audited, the estimate and the projection.`,
          'Write them in lakh, as each form says, or change the words under its title to rupees or crore.',
          'Type each figure as a number; leave a line blank where it is nil.',
          'Give the totals as your working has them: the page checks the lines against them.',
          'Save the file and choose it on the CMA page. Each figure is shown with its sheet and cell, and counts once ticked.',
        ] },
      ] },
      ...TEMPLATE_FORMS.map((f) => ({ name: f.name, blocks: [
        { kind: 'title' as const, text: f.title, sub: '(Rs. in lakh)' },
        { kind: 'table' as const, table: {
          columns: [{ label: 'Particulars' }, ...years.map((y) => ({ label: y.end }))],
          rows: [
            { cells: [{ text: '' }, ...years.map((y) => ({ text: y.word }))] },
            ...f.groups.flatMap((g): Row[] => [
              ...(g.name ? [{ cells: [{ text: g.name }], kind: 'head' as const }] : []),
              ...g.lines.map((l): Row => ({ cells: [{ text: l.label }, ...blank], ...(l.total ? { kind: 'total' as const } : {}) })),
            ]),
          ],
        } },
      ] })),
    ],
  };
}
