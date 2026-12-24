/**
 * PAPER-HEADS: a head of the Word copy broke inside a word ("Instalment" / "s", "(audited" / ")", LibreOffice's print
 * of 23-12-2026), because a column sized for its head in the regular weight is too narrow for the bold head less the
 * cell's margins. Word breaks a word only when it alone is wider than its cell, so this reads each header row of a
 * Word copy and names every head whose widest word, bold at its size, does not fit between its cell's margins with
 * HEAD_ROOM to spare: LibreOffice broke "Instalments" with 0.5 pt of room and kept "Benchmark" whole with 0.8.
 */
import { atTableFloor, textWidth } from '../site/src/doc/face';
import { zipPart } from '../scripts/read-doc.mjs';

const plain = (x: string) => x.replace(/<w:noBreakHyphen\/>/g, '\u2011').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

export const HEAD_ROOM = 1;
export interface Head { text: string; word: string; needs: number; has: number }
/** Every head of a Word copy's tables, with its widest word's width in bold and the room its cell gives, in points. */
export async function wordHeads(bytes: Uint8Array): Promise<Head[]> {
  const body = (await zipPart(bytes, 'word/document.xml')) as string, out: Head[] = [];
  for (const row of body.matchAll(/<w:tr><w:trPr><w:cantSplit\/><w:tblHeader\/><\/w:trPr>(.*?)<\/w:tr>/gs)) {
    const mar = body.lastIndexOf('<w:tblCellMar>', row.index), pad = Number(/<w:left w:w="(\d+)"/.exec(body.slice(mar, mar + 200))?.[1] ?? 0);
    for (const cell of row[1].matchAll(/<w:tc><w:tcPr><w:tcW w:w="(\d+)"[^>]*\/>(.*?)<\/w:tcPr>(.*?)<\/w:tc>/gs)) {
      // A head's cell may give up its own left margin (`open` in docx.ts).
      const left = /<w:tcMar><w:left w:w="(\d+)"/.exec(cell[2]), has = (Number(cell[1]) - pad - Number(left?.[1] ?? pad)) / 20;
      for (const p of cell[3].matchAll(/<w:p>(.*?)<\/w:p>/gs)) {
        const size = Number(/<w:sz w:val="(\d+)"\/>/.exec(p[1])?.[1] ?? 20) / 2, text = plain(p[1].replace(/<w:pPr>.*?<\/w:pPr>/gs, ''));
        // Word may break after a space or a hyphen, never at its own non-breaking hyphen.
        const words = text.split(/\s+/).flatMap((w) => w.split(/(?<=-)/)).filter(Boolean);
        // A table's type may stand under the body's 10 pt floor, down to the table's own (`atTableFloor`).
        for (const word of words) out.push({ text, word, needs: atTableFloor(() => textWidth(word.replace(/\u2011/g, '-'), 'B', size)), has });
      }
    }
  }
  return out;
}
/** The heads Word must break inside a word. */
export const brokenHeads = async (bytes: Uint8Array): Promise<string[]> =>
  [...new Set((await wordHeads(bytes)).filter((h) => h.needs + HEAD_ROOM > h.has).map((h) => `"${h.text}": "${h.word}" is ${h.needs.toFixed(1)} pt bold in ${h.has.toFixed(1)} pt`))];
