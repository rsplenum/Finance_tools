import { C, card, glass, go, IN, kiran, lift, mix, num, OUT, say, Sheen, snap, Solid, Stage, swing, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { docBox, Skeleton, TURN } from './2-Questions';

const S = kiran.stops[0], YEARS = ['2027-28', '2028-29'], lakh = (n: number) => (n / 1e5).toFixed(2);
type Row = [string, ...string[]];
const rows = (r: [string, number[]][]): Row[] => r.map(([l, v]) => [l, lakh(v[0]), lakh(v[1])]);
/** Four statements of one case, as the engine gives them for the loan the owner first asked. */
const SHEETS: { name: string; rows: Row[]; hot: number[] }[] = [
  { name: 'Profit & Loss', rows: rows([['Sales', S.pl.sales], ['Fixed costs', S.pl.fixed], ['Interest', S.pl.interest], ['Profit after tax', S.pl.pat]]), hot: [3] },
  { name: 'Cash Flow', rows: rows([['Profit after tax', S.cf.pat], ['Depreciation', S.cf.dep], ['Loan repaid', S.cf.repaid], ['Closing cash', S.cf.end]]), hot: [0, 3] },
  { name: 'Balance Sheet', rows: rows([['Cash and bank', S.bs.cash], ['Net worth', S.bs.worth], ['Term loan', S.bs.loan], ['Total assets', S.bs.total]]), hot: [0, 1] },
  { name: 'Financial Ratios', rows: [['Current ratio', S.cr], ['TOL/TNW', S.tol], ['Average DSCR', S.avg], ['Lowest DSCR', S.low]], hot: [1] },
];
const GATES: [string, string][] = [['Current ratio', `${kiran.marks.cr.toFixed(2)} or more`], ['TOL/TNW', `${kiran.marks.tol.toFixed(2)} or less`], ['Average DSCR', `${kiran.marks.avg.toFixed(2)} or more`], ['Lowest DSCR', `${kiran.marks.low.toFixed(2)} or more`]];
/** The table falls back, the four come forward, their shared figures join, the gates light; then all of it gathers into one sheet. */
export const BACK = T.hard - 2, sheetsIn = [0, 1, 2, 3].map((i) => T.hard + 7 + i * 9), JOIN = [T.financials + 16, T.comply + 2, T.comply + 12], gatesOn = [T.bank - 4, T.benchmarks - 3, T.benchmarks + 4, T.benchmarks + 11], GATHER = T.engine - 16;
export const sheetAt = (i: number, tall: boolean) => (tall ? { x: [-258, 258, 258, -258][i], y: i < 2 ? -540 : -76, w: 500, h: 430 } : { x: (i - 1.5) * 448, y: -112, w: 430, h: 560 });
/** Where the gathered sheet lies: the next act's first card. */
export const heapAt = (tall: boolean) => (tall ? { x: 0, y: -560 } : { x: -500, y: 0 });
const HEAD = 78, SUB = 46;
const rowMid = (i: number, r: number, tall: boolean) => { const s = sheetAt(i, tall), rh = (s.h - HEAD - SUB - 14) / 4; return s.y - s.h / 2 + HEAD + SUB + (r + 0.5) * rh; };

const Sheet = ({ i, tall }: { i: number; tall: boolean }) => {
  const { f } = useShot(), s = SHEETS[i], b = sheetAt(i, tall), rh = (b.h - HEAD - SUB - 14) / 4, two = i < 3;
  const on = (r: number) => (i === 0 ? snap(f, JOIN[0]) : i === 1 ? snap(f, r ? JOIN[1] : JOIN[0] + 7) : i === 2 ? snap(f, r ? JOIN[2] : JOIN[1] + 7) : snap(f, JOIN[2] + 7));
  return <div style={{ position: 'absolute', inset: 0, ...card(18, 0.7), overflow: 'hidden' }}>
    <div style={{ height: HEAD, display: 'flex', alignItems: 'center', padding: '0 18px', background: C.navy, ...type(tall ? 38 : 35, '#fff', 700) }}>{say(s.name)}</div>
    <div style={{ height: SUB, display: 'flex', alignItems: 'center', padding: '0 18px', background: '#EAF0F7', ...type(22, C.navy, 600) }}><span style={{ flex: 1 }}>{say(two ? '₹ lakh' : 'Year 1')}</span>{two && YEARS.map((y) => <span key={y} style={{ width: tall ? 110 : 102, textAlign: 'right' }}>{say(y)}</span>)}</div>
    {s.rows.map(([label, ...v], r) => { const hot = s.hot.includes(r) ? on(r) : 0; return <div key={label} style={{ position: 'relative', height: rh, display: 'flex', alignItems: 'center', padding: '0 18px', borderBottom: r < 3 ? `1.5px solid ${C.line}` : undefined, background: `rgba(37,99,235,${0.12 * hot})` }}>
      <span style={{ ...type(tall ? 27 : 25, C.body, 500), flex: 1 }}>{say(label)}</span>{v.map((x, k) => <span key={k} style={{ width: two ? (tall ? 110 : 102) : 120, textAlign: 'right', ...type(two ? 27 : 40, hot > 0.5 && k === 0 ? C.cobalt : C.ink, 700) }}>{say(x)}</span>)}</div>; })}
    <Sheen t={go(f, sheetsIn[i] + 4, sheetsIn[i] + 24, 0, 1)} strength={0.35} />
  </div>;
};

/** One figure, two statements: a line from where it is worked out to where it is used. */
const Joins = ({ tall }: { tall: boolean }) => {
  const { f } = useShot(), edge = (i: number, side: number) => { const s = sheetAt(i, tall); return s.x + (side * s.w) / 2; };
  const paths = [
    (() => { const a = edge(0, 1), b = edge(1, -1), m = (a + b) / 2, y0 = rowMid(0, 3, tall), y1 = rowMid(1, 0, tall); return `M${a} ${y0} H${m} V${y1} H${b}`; })(),
    tall ? (() => { const x = edge(1, 1), o = x + 16; return `M${x} ${rowMid(1, 3, tall)} H${o} V${rowMid(2, 0, tall)} H${x}`; })() : (() => { const a = edge(1, 1), b = edge(2, -1), m = (a + b) / 2; return `M${a} ${rowMid(1, 3, tall)} H${m} V${rowMid(2, 0, tall)} H${b}`; })(),
    tall ? `M${edge(2, -1)} ${rowMid(2, 1, tall)} H${edge(3, 1)}` : `M${edge(2, 1)} ${rowMid(2, 1, tall)} H${edge(3, -1)}`,
  ];
  return <svg width={2000} height={2000} viewBox="-1000 -1000 2000 2000" style={{ position: 'absolute', left: -1000, top: -1000, transform: 'translateZ(6px)', overflow: 'visible' }}>{paths.map((d, i) => { const t = go(f, JOIN[i], JOIN[i] + 9, 0, 1); return t > 0 && <g key={i} style={{ filter: 'drop-shadow(0 0 10px rgba(110,155,255,.9))' }}><path d={d} pathLength={1} fill="none" stroke={C.cobaltLight} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${t} 1`} /></g>; })}</svg>;
};

export const Statements = () => {
  const { f, tall } = useShot();
  if (f < TURN || f > GATHER + 14) return null;
  const d = docBox(tall), mid = swing(f, TURN - 2), flip = go(f, TURN, TURN + 14, 0, 180, OUT), back = swing(f, BACK), T0 = tall ? { w: 700, h: 940, y: -130 } : { w: 560, h: 830, y: 0 }, k = snap(f, TURN + 2);
  const w = mix(d.w, T0.w, k), h = mix(d.h, T0.h, k), gather = go(f, GATHER, GATHER + 12, 0, 1, IN), heap = heapAt(tall), n = 9, rh = (T0.h - 190) / n, dim = go(f, BACK, BACK + 26, 1, 0.3) * go(f, T.projected - 4, T.projected + 14, 1, 0);
  return <Stage cam={travel(f, { ry: tall ? 0 : -2 }, [[TURN + 6, { ry: tall ? 3 : 6, rx: 3, z: 30 }], [BACK, { ry: tall ? -3 : -5, rx: 2, z: 0 }], [T.financials + 6, { z: 10 }], [T.benchmarks - 6, { z: tall ? 10 : 26, rx: 1 }]])}>
    {/* what any tool makes */}
    {dim > 0.01 && <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `translate3d(${mix(d.x, 0, mid)}px, ${mix(d.y, T0.y, mid) - back * (tall ? 260 : 170)}px, ${mix(-20, 0, mid) - back * 1050}px) rotateY(${flip + mix(tall ? 0 : -7, 0, mid)}deg)` }}>
      <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, opacity: dim, visibility: flip > 90 ? 'hidden' : 'visible', backfaceVisibility: 'hidden', borderRadius: 10, boxShadow: lift(0.8) }}><Skeleton w={d.w} /></div>
      <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', opacity: dim, filter: back > 0.02 ? `blur(${back * 3}px)` : undefined, borderRadius: 18, overflow: 'hidden', background: '#fff' }}>
        <div style={{ height: 120, display: 'flex', alignItems: 'center', padding: '0 36px', ...type(tall ? 62 : 54, C.ink, 700) }}>{say('EMI schedule')}</div>
        <div style={{ height: 58, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 36px', background: '#EEF1F5', ...type(28, C.muted, 600) }}><span>Month</span><span>{say('EMI (₹)')}</span></div>
        {Array.from({ length: n }, (_, i) => <div key={i} style={{ height: rh, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 36px', borderBottom: `1.5px solid ${C.line}`, opacity: go(f, TURN + 10 + i * 1.6, TURN + 18 + i * 1.6, 0, 1), ...type(tall ? 40 : 34, C.body, 500) }}><span>{i + 1}</span><span>{say(num(S.emi))}</span></div>)}
      </div></div>}
    {/* what the bank reads */}
    {SHEETS.map((s, i) => { const b = sheetAt(i, tall), on = snap(f, sheetsIn[i]), side = b.x < 0 ? 1 : -1; return on > 0 && <Solid key={s.name} w={b.w} h={b.h} x={mix(mix(b.x * 0.4, b.x, on), heap.x + i * 6, gather)} y={mix(mix(b.y + 60, b.y, on), heap.y + i * 5, gather)} z={mix(-1500, 0, on) + gather * -i * 6} ry={mix(side * 64, 0, on)} rz={gather * (i - 1.5) * 2.5} style={{ opacity: Math.min(1, on * 4) }}><Sheet i={i} tall={tall} /></Solid>; })}
    {gather < 0.02 && <Joins tall={tall} />}
    {/* the levels a bank looks for */}
    {GATES.map(([label, level], i) => { const at = gatesOn[i], up = snap(f, T.comply - 6 + i * 3), on = snap(f, at), g = tall ? { x: i % 2 ? 258 : -258, y: i < 2 ? 224 : 354, w: 500, h: 114 } : { x: (i - 1.5) * 448, y: 312, w: 430, h: 200 }; return up > 0 && <Solid key={label} {...g} y={g.y + (1 - up) * 160 + gather * 900} style={{ ...glass(22), opacity: Math.min(1, up * 2), display: 'flex', flexDirection: tall ? 'row' : 'column', alignItems: tall ? 'center' : 'flex-start', justifyContent: tall ? 'space-between' : 'center', gap: tall ? 0 : 16, padding: tall ? '0 20px' : '0 30px' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 22, boxShadow: `inset 0 0 0 ${3 * on}px ${C.cobaltLight}, 0 0 ${46 * on}px rgba(37,99,235,${0.6 * on})`, background: `rgba(37,99,235,${0.22 * on + 0.3 * Math.exp(-Math.max(0, f - at) / 5) * (f >= at ? 1 : 0)})` }} />
      <span style={{ ...type(tall ? 30 : 32, C.pale, 500), position: 'relative' }}>{say(label)}</span><span style={{ ...type(tall ? 35 : 58, on > 0.4 ? '#fff' : C.mist, 700), position: 'relative' }}>{say(level)}</span></Solid>; })}
  </Stage>;
};
