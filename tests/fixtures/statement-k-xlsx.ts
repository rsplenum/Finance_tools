/**
 * The fictional statement K (statement-k.ts, worked by hand there) as a CA's Excel workbook (CMA4, step 5), made the way
 * Excel saves one: deflated, the words in a shared table, figures as numbers, the year ends as dates under a date
 * format, the totals as formulas with their last results, a minus for a bracket, one cell's words held inline. Each
 * part (balance sheet, profit and loss, notes) is a sheet; a row of the PDF's table is a row here, its note number a number.
 */
import JSZip from 'jszip';
import { STATEMENT_K } from './statement-k';

type Cell = string | number | { date: number } | { sum: string; v: number } | { inline: string } | null;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Excel's day number for 31 March of a year (from 30 December 1899). */
export const march31 = (y: number) => Math.round((Date.UTC(y, 2, 31) - Date.UTC(1899, 11, 30)) / 86400000);
const figure = (t: string): number | null => (t === '' ? null : t.startsWith('(') ? -Number(t.slice(1, -1)) : Number(t));
const col = (k: number) => String.fromCharCode(65 + k);

/** The sheets: each part's title, its line of units, the header with dates, then its table's rows. */
export function sheetsK(): { name: string; rows: Cell[][] }[] {
  return STATEMENT_K.parts.map((part) => {
    const rows: Cell[][] = [];
    for (const b of part.blocks) {
      if (b.kind === 'title') rows.push([b.text], []);
      else if (b.kind === 'text') rows.push([{ inline: b.text }]);
      else if (b.kind === 'table') {
        rows.push(['Particulars', 'Note', { date: march31(2026) }, { date: march31(2025) }]);
        let from = rows.length + 1;
        for (const r of b.table.rows) {
          const [label, note, cur, prev] = r.cells.map((c) => c.text);
          if (r.kind === 'head') { rows.push([label]); from = rows.length + 1; continue; }
          const n = note === '' ? null : Number(note), at = rows.length + 1;
          // A total is a formula over the rows since the last heading, with the result Excel stored.
          rows.push(r.kind === 'total' && part.name === 'Balance sheet'
            ? [label, n, { sum: `SUM(C${from}:C${at - 1})`, v: figure(cur)! }, { sum: `SUM(D${from}:D${at - 1})`, v: figure(prev)! }]
            : [label, n, figure(cur), figure(prev)]);
          if (r.kind === 'total') from = at + 1;
        }
      }
    }
    return { name: part.name, rows };
  });
}

export async function workbookK(): Promise<Uint8Array> {
  const strings: string[] = [], sid = (s: string) => (strings.includes(s) ? strings.indexOf(s) : strings.push(s) - 1);
  const sheets = sheetsK();
  const zip = new JSZip();
  sheets.forEach((sh, i) => {
    const rows = sh.rows.map((cells, r) => cells.length === 0 ? '' : `<row r="${r + 1}">${cells.map((c, k) => {
      const ref = `${col(k)}${r + 1}`;
      if (c === null) return '';
      if (typeof c === 'string') return `<c r="${ref}" t="s"><v>${sid(c)}</v></c>`;
      if (typeof c === 'number') return `<c r="${ref}" s="2"><v>${c}</v></c>`;
      if ('date' in c) return `<c r="${ref}" s="1"><v>${c.date}</v></c>`;
      if ('sum' in c) return `<c r="${ref}" s="2"><f>${c.sum}</f><v>${c.v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t>${esc(c.inline)}</t></is></c>`;
    }).join('')}</row>`).join('');
    zip.file(`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetData>${rows}</sheetData></worksheet>`);
  });
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId${sheets.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  // Style 1: a date as 31-Mar-26 (a format of the workbook's own); style 2: figures to two places.
  zip.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yy"/></numFmts><fonts count="1"><font/></fonts><fills count="1"><fill/></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" xfId="0"/><xf numFmtId="164" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`);
  zip.file('xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
