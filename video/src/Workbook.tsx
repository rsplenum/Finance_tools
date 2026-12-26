import { C, go, kiran, num, say, SHADOW, useFilm } from './kit';
import { CUES } from './timing';

/** The real workbook's Annexure D, drawn from its own cells (kiran.json `sheet`): the labels, the values and the check formulas as written. */
const cells = kiran.sheet as Record<string, { v: string | number; f?: string }>;
const ROWS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22], BOLD = new Set([6, 7, 13, 14, 17, 18, 19]);
/** The three checks, and the cells each one reads. */
const CHECKS = [{ at: 20, reads: [[8, 12], [13, 13]] }, { at: 21, reads: [[15, 16], [17, 17]] }, { at: 22, reads: [[13, 13], [17, 17], [18, 18]] }];
export const BOOK = { bar: 84, head: 36, row: 41, tabs: 50 };
export const bookSize = (cols: number) => ({ w: 48 + 500 + 168 * cols, h: BOOK.bar + BOOK.head + BOOK.row * ROWS.length + BOOK.tabs });

export const Workbook = ({ cols }: { cols: number }) => {
  const { f } = useFilm(), letters = ['B', 'C', 'D', 'E'].slice(0, cols), { w, h } = bookSize(cols), check = CHECKS[f >= CUES.cells[2] ? 2 : f >= CUES.cells[1] ? 1 : 0], rowTop = (r: number) => BOOK.bar + BOOK.head + (r - 6) * BOOK.row;
  const y = go(f, [CUES.cells[2] - 6, CUES.cells[2] + 4], go(f, [CUES.cells[1] - 6, CUES.cells[1] + 4], rowTop(20), rowTop(21)), rowTop(22));
  const text = (r: number, c: string) => { const v = cells[`${c}${r}`]?.v; return v === undefined ? '' : typeof v === 'string' ? say(v) : r === 18 ? v.toFixed(2) : r >= 20 ? (v === 0 ? '0' : num(v)) : num(v); };
  return <div style={{ position: 'relative', width: w, height: h, background: '#fff', outline: `1px solid ${C.line}`, boxShadow: SHADOW, fontSize: cols < 4 ? 26 : 22, color: C.ink, overflow: 'hidden' }}>
    <div style={{ height: BOOK.bar, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${C.line}`, whiteSpace: 'nowrap' }}>
      <span style={{ width: 104, textAlign: 'center', fontSize: 26, borderRight: `1px solid ${C.line}` }}>B{check.at}</span><span style={{ width: 66, textAlign: 'center', fontStyle: 'italic', color: C.muted, fontSize: 24 }}>fx</span>
      <span style={{ fontSize: cols < 4 ? 37 : 34, fontWeight: 600, color: C.navy, letterSpacing: '-0.01em' }}>{say(cells[`B${check.at}`].f!)}</span>
    </div>
    <div style={{ height: BOOK.head, display: 'flex', background: C.soft, color: C.muted, fontSize: 17, alignItems: 'center' }}><span style={{ width: 48 }} /><span style={{ width: 500, textAlign: 'center' }}>A</span>{letters.map((c) => <span key={c} style={{ width: 168, textAlign: 'center' }}>{c}</span>)}</div>
    {ROWS.map((r) => <div key={r} style={{ height: BOOK.row, boxSizing: 'border-box', display: 'flex', lineHeight: `${BOOK.row}px`, borderBottom: `1px solid ${C.soft}`, fontWeight: BOLD.has(r) ? 600 : 400, ...(r === 6 ? { background: C.navy, color: '#fff' } : r === 13 || r === 17 || r === 18 ? { color: C.navy, background: '#F4F6F6' } : {}) }}>
      <span style={{ width: 48, textAlign: 'center', background: C.soft, color: C.muted, fontSize: 17, fontWeight: 400 }}>{r}</span><span style={{ width: 500, paddingLeft: 14, boxSizing: 'border-box', whiteSpace: 'nowrap' }}>{text(r, 'A')}</span>
      {letters.map((c) => <span key={c} style={{ width: 168, paddingRight: 14, boxSizing: 'border-box', textAlign: 'right' }}>{text(r, c)}</span>)}
    </div>)}
    <div style={{ height: BOOK.tabs, background: C.soft, display: 'flex', alignItems: 'center', gap: 34, paddingLeft: 60, fontSize: 19, color: C.muted, whiteSpace: 'nowrap' }}><span>Annexure C</span><span style={{ color: C.navy, fontWeight: 600, background: '#fff', padding: '0 18px', lineHeight: `${BOOK.tabs}px` }}>Annexure D</span><span>Annexure E</span></div>
    {check.reads.map(([a, b]) => <div key={`${a}-${b}`} style={{ position: 'absolute', left: 548, top: rowTop(a), width: 168, height: (b - a + 1) * BOOK.row, boxSizing: 'border-box', border: '2.5px solid #5C86B5', background: 'rgba(92,134,181,.10)' }} />)}
    <div style={{ position: 'absolute', left: 546, top: y - 2, width: 172, height: BOOK.row + 4, boxSizing: 'border-box', border: `4px solid ${C.navy}` }} />
  </div>;
};
