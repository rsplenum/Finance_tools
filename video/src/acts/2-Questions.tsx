import { C, card, go, kiran, lift, mix, num, OUT, say, snap, Solid, Stage, swing, Tick, travel, type, useShot } from '../kit';
import { T } from '../timing';
import { FLIP, trayBox } from './1-Dossier';

const START = kiran.stops[0], cell = kiran.sheet as Record<string, { v: string | number }>;
/** Building and machinery alone: what the owner types. The project's full cost adds what the engine works out. */
const OUTLAY = Number(cell.B17.v) + Number(cell.B18.v);
const ASKS: [string, string][] = [['Business', 'Manufacturing · Kiran Packaging'], ['Project outlay: building and machinery', `₹${num(OUTLAY)}`], ['Term loan', `₹${num(START.lakhs * 1e5)}`]];
export const answers = [T.minutes - 4, T.asking + 1, T.few + 6];
/** The document goes to the middle and turns over into the EMI table. */
export const TURN = T.any - 11;
export const docBox = (tall: boolean) => (tall ? { x: 0, y: 152, w: 640, h: 540 } : { x: 566, y: 0, w: 592, h: 838 });

/** The report before its figures: headings, and lines where they will stand. Each answer fills its part. */
export const Skeleton = ({ w }: { w: number }) => {
  const { f, tall } = useShot(), k = w / 520, bar = (x: number, y: number, len: number, at: number, h = 11, color = '#CBD5E1') => <div key={`${x}-${y}`} style={{ position: 'absolute', left: x * k, top: y * k, height: h * k, width: len * k * go(f, at, at + 12, 0, 1), borderRadius: 6, background: color }} />;
  const head = (text: string, y: number, at: number) => <div style={{ position: 'absolute', left: 40 * k, top: y * k, overflow: 'hidden' }}><div style={{ ...type((tall ? 28 : 27) * k, C.navy, 700), transform: `translateY(${(1 - snap(f, at)) * 120}%)`, paddingBottom: 4 }}>{say(text)}</div></div>;
  const [a, b, c] = answers;
  return <div style={{ position: 'absolute', inset: 0, borderRadius: 10, overflow: 'hidden', background: '#FFFFFA' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 7 * k, background: C.navy }} />
    {head('Kiran Packaging', 36, a)}{bar(40, 78, 440, a + 2, 3, C.navy)}{[0, 1, 2].map((i) => bar(40 + i * 150, 98, 120, a + 4 + i * 2, 26, '#E3EAF3'))}
    {head('Cost of project', 154, b)}{[0, 1, 2, 3].flatMap((i) => [bar(40, 196 + i * 24, 210 - (i % 2) * 40, b + 3 + i * 2), bar(400, 196 + i * 24, 80, b + 5 + i * 2, 11, '#9FB3CC')])}
    {head('Means of finance', 304, c)}{[0, 1].flatMap((i) => [bar(40, 346 + i * 24, 180 + i * 40, c + 2 + i * 2), bar(400, 346 + i * 24, 80, c + 4 + i * 2, 11, '#9FB3CC')])}
    {!tall && <>{head('Projected statements', 412, c + 6)}{[0, 1, 2, 3, 4, 5].flatMap((i) => [bar(40, 454 + i * 24, 150 + ((i * 37) % 70), c + 7 + i), ...[0, 1, 2].map((j) => bar(270 + j * 74, 454 + i * 24, 58, c + 8 + i + j, 11, '#9FB3CC'))])}{head('Ratios', 616, c + 12)}{[0, 1, 2, 3].map((i) => bar(40 + i * 112, 656, 96, c + 13 + i, 38, '#E3EAF3'))}</>}
  </div>;
};

/** At its end the form steps back behind the document that comes to the middle, and fades there: it never crosses the frame's edge. */
export const Questions = () => {
  const { f, tall } = useShot();
  if (f <= FLIP + 9 || f > TURN + 4) return null;
  const t = trayBox(tall), q = tall ? { w: 960, h: 612, x: 0, y: -474 } : { w: 960, h: 690, x: -364, y: 0 }, d = docBox(tall), form = snap(f, FLIP + 8), turn = go(f, FLIP + 9, FLIP + 22, -90, 0, OUT), up = swing(f, FLIP + 14);
  const leave = go(f, TURN - 9, TURN + 4, 0, 1, (x) => x * x * (3 - 2 * x)), now = answers.filter((a) => f >= a - 12).length - 1, rh = (q.h - (tall ? 60 : 84)) / 3;
  return <Stage cam={travel(f, {}, [[FLIP + 12, { ry: tall ? 0 : 3, rx: 2, z: 20 }], [T.asking, { ry: tall ? 0 : -3, rx: 1, z: 50 }]])}>
    <Solid w={mix(t.w, q.w, form)} h={mix(t.h, q.h, form)} x={mix(0, q.x, form) + leave * (tall ? 0 : 230)} y={mix(t.y, q.y, form) + leave * (tall ? 250 : 0)} z={leave * -260} rx={turn} scale={1 - leave * 0.1} style={{ ...card(36, 1), overflow: 'hidden', opacity: 1 - go(f, TURN - 6, TURN + 3, 0, 1, (x) => x) }}>
      {ASKS.map(([label, answer], i) => { const at = answers[i], on = snap(f, at), here = i === now, row = snap(f, FLIP + 14 + i * 4); return <div key={label} style={{ position: 'absolute', left: tall ? 36 : 48, right: tall ? 36 : 48, top: (tall ? 30 : 42) + i * rh, height: rh, transform: `translateY(${(1 - row) * 90}px)`, opacity: Math.min(1, row * 2) }}>
        <div style={{ ...type(tall ? 34 : 32, C.muted, 500), marginBottom: 12, paddingTop: 8 }}>{say(label)}</div>
        <div style={{ height: tall ? 100 : 104, borderRadius: 20, background: on > 0.5 ? '#fff' : C.soft, boxShadow: `inset 0 0 0 ${here ? 3.5 : 2}px ${here ? C.cobalt : '#D5DDE8'}${here ? ', 0 0 0 8px rgba(37,99,235,.12)' : ''}`, display: 'flex', alignItems: 'center', padding: '0 28px', overflow: 'hidden' }}>
          <span style={{ ...type(tall ? 50 : 47, C.ink, 700), flex: 1, transform: `translateY(${(1 - on) * 160}%)` }}>{say(answer)}</span><span style={{ transform: `scale(${snap(f, at + 6)})`, display: 'flex' }}><Tick size={46} color={C.ok} width={3.2} /></span></div></div>; })}
    </Solid>
    {f < TURN && <Solid w={d.w} h={d.h} x={d.x} y={mix(d.y + 1100, d.y, up)} ry={tall ? 0 : mix(-40, -7, up)} z={-20} style={{ borderRadius: 10, boxShadow: lift(0.9) }}><Skeleton w={d.w} /></Solid>}
  </Stage>;
};
