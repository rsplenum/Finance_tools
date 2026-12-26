import { C, Card, go, kiran, num, path, say, SHADOW, useFilm } from '../kit';
import { CUES } from '../timing';

/**
 * Beat 2: the template a file is usually built on. The moratorium is changed in one cell and the links behind it break,
 * cell after cell and sheet after sheet; then a portal asks for a phone number. Its figures are Kiran's own.
 */
const cells = kiran.sheet as Record<string, { v: string | number; f?: string }>;
const TABS = ['Cost', 'Term loan', 'P&L', 'Balance sheet', 'Cash flow', 'DSCR'];
const ROWS = [
  { label: 'Moratorium (months)', edit: true },
  { label: 'Profit after tax', r: 8 }, { label: 'Depreciation', r: 9 }, { label: 'Interest on term loan', r: 11 },
  { label: 'Cash available', r: 13, bold: true }, { label: 'Principal', r: 15 }, { label: 'Debt service', r: 17, bold: true }, { label: 'DSCR', r: 18, bold: true },
] as { label: string; r?: number; edit?: boolean; bold?: boolean }[];

export const Friction = () => {
  const { f, tall } = useFilm(), cols = tall ? ['B', 'C', 'D'] : ['B', 'C', 'D', 'E'];
  const label = tall ? 316 : 340, col = tall ? 178 : 176, row = tall ? 66 : 62, W = 54 + label + col * cols.length, fs = tall ? 27 : 26;
  const x = path(f, [CUES.sheetIn[0], CUES.sheetIn[1], CUES.part[0], CUES.part[1], 452, 510], tall ? [1200, 48, 40, -1040, -1040, -1040] : [2000, 120, 112, -700, -720, -1900]);
  const dim = go(f, CUES.part, 1, 0.38), H = 58 + 62 + 44 + ROWS.length * row + 62;
  /** How far the damage has gone: each cell breaks at its own frame, top to bottom. */
  const broke = (i: number, j: number) => f >= CUES.broken[0] + (i * 7 + j * 5);
  const word = (r: number) => (r === 18 ? '#DIV/0!' : '#REF!');
  const typed = f >= CUES.edit, gate = go(f, CUES.gate, tall ? 900 : 760, 0);
  return <div style={{ position: 'absolute', left: x, top: tall ? 420 : 104, opacity: dim }}>
    <div style={{ width: W, height: H, background: '#fff', border: '1px solid #C8CCCA', boxShadow: SHADOW, fontSize: fs, color: '#30363D', transform: 'rotate(-0.6deg)' }}>
      <div style={{ height: 58, display: 'flex', alignItems: 'center', background: '#F1F3F1', borderBottom: '1px solid #C8CCCA', paddingLeft: 18, fontSize: fs - 3, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden' }}>{say('Project report format.xlsx')}</div>
      <div style={{ height: 62, display: 'flex', alignItems: 'center', borderBottom: '1px solid #C8CCCA', whiteSpace: 'nowrap' }}>
        <span style={{ width: 96, textAlign: 'center', borderRight: '1px solid #C8CCCA' }}>B2</span><span style={{ paddingLeft: 18, fontStyle: 'italic', color: C.muted, width: 48 }}>fx</span><span>{typed ? '6' : '4'}</span>
      </div>
      <div style={{ height: 44, display: 'flex', background: '#F1F3F1', borderBottom: '1px solid #C8CCCA', fontSize: fs - 6, color: C.muted, alignItems: 'center' }}>
        <span style={{ width: 54 }} />{['A', ...cols].map((c, i) => <span key={c} style={{ width: i ? col : label, textAlign: 'center' }}>{c}</span>)}
      </div>
      {ROWS.map((r, i) => <div key={r.label} style={{ height: row, display: 'flex', borderBottom: '1px solid #E0E3E1', fontWeight: r.bold ? 600 : 400, background: r.edit ? '#FFF6CF' : r.bold ? '#E6F0E2' : '#fff' }}>
        <span style={{ width: 54, textAlign: 'center', lineHeight: `${row}px`, background: '#F1F3F1', color: C.muted, fontSize: fs - 6, fontWeight: 400 }}>{i + 2}</span>
        <span style={{ width: label, paddingLeft: 14, boxSizing: 'border-box', lineHeight: `${row}px`, borderLeft: '1px solid #E0E3E1', whiteSpace: 'nowrap', overflow: 'hidden' }}>{say(r.label)}</span>
        {cols.map((c, j) => {
          const bad = !!r.r && broke(i, j), v = r.r ? cells[`${c}${r.r}`].v as number : 0;
          return <span key={c} style={{ width: col, boxSizing: 'border-box', paddingRight: 14, textAlign: 'right', lineHeight: `${row}px`, borderLeft: '1px solid #E0E3E1', position: 'relative', color: bad ? C.bad : undefined, background: bad ? C.badGround : undefined, fontWeight: bad ? 600 : undefined, outline: r.edit && !j ? '3px solid #2F7D4F' : undefined, outlineOffset: -2 }}>
            {bad && <i style={{ position: 'absolute', left: 0, top: 0, borderTop: '12px solid #2F7D4F', borderRight: '12px solid transparent' }} />}
            {r.edit ? (j ? '' : typed ? '6' : '4') : bad ? word(r.r!) : r.r === 18 ? v.toFixed(2) : num(v)}
          </span>;
        })}
      </div>)}
      <div style={{ height: 62, display: 'flex', background: '#F1F3F1', fontSize: tall ? 22 : 23, alignItems: 'stretch', overflow: 'hidden' }}>
        {TABS.map((t, i) => { const bad = f >= CUES.broken[0] + 10 + i * 10; return <span key={t} style={{ padding: tall ? '0 15px' : '0 21px', lineHeight: '60px', whiteSpace: 'nowrap', borderRight: '1px solid #C8CCCA', color: bad ? C.bad : C.ink, background: bad ? C.badGround : i ? undefined : '#fff', fontWeight: bad ? 600 : 400 }}>{say(t)}</span>; })}
      </div>
    </div>
    {f >= CUES.gate[0] && <Card x={tall ? 150 : W - 60} y={tall ? 600 : 190} w={690} style={{ padding: tall ? 40 : 44, boxSizing: 'border-box', transform: `translateX(${gate}px)` }}>
      <div style={{ fontSize: 34, whiteSpace: 'nowrap', fontWeight: 600, color: C.navy, letterSpacing: '-0.015em' }}>{say('Enter a mobile number to continue')}</div>
      <div style={{ marginTop: 28, height: 84, border: '2px solid #98A2AE', borderRadius: 8, display: 'flex', alignItems: 'center', fontSize: 34, color: C.muted }}>
        <span style={{ padding: '0 22px', borderRight: '1px solid #C9CFD4', color: C.ink }}>+91</span><span style={{ width: 2, height: 42, marginLeft: 22, background: C.ink, opacity: Math.floor((f - CUES.gate[0]) / 15) % 2 ? 0 : 1 }} />
      </div>
      <div style={{ marginTop: 22, height: 80, borderRadius: 8, background: '#7C8794', color: '#fff', fontSize: 32, fontWeight: 600, textAlign: 'center', lineHeight: '80px' }}>{say('Send OTP')}</div>
    </Card>}
  </div>;
};
