import { Img, staticFile } from 'remotion';
import { arrive, Box, C, Card, go, IN, kiran, path, say, SHADOW, Tick, useFilm } from '../kit';
import { CUES } from '../timing';

/**
 * Beat 3: the tool itself. The card holds clean captures of the live project report, in the site's own pixels; the
 * camera goes in, the marker moves from field to field as a person would. Then the ratios, and the moratorium moved a
 * month at a time: every figure shown is one the tool showed at that stop (kiran.json `moves`).
 */
const shots = kiran.shots as Record<string, { w: number; h: number }>;
const HEAD = 78, PAD = 30, GAP = 18, RIGHT = PAD + 296;
type Spot = { name: string; x: number; y: number };
const wideSpots: Spot[] = [
  { name: 'activity', x: PAD, y: HEAD + 12 }, { name: 'building', x: RIGHT, y: HEAD + 9 },
  { name: 'machinery', x: PAD, y: HEAD + 118 + GAP }, { name: 'loan', x: RIGHT, y: HEAD + 118 + GAP },
  { name: 'rate', x: PAD, y: HEAD + 252 + GAP + 24 }, { name: 'tenure', x: RIGHT, y: HEAD + 252 + GAP }, { name: 'means', x: PAD + 6, y: HEAD + 390 + GAP },
];
const tallSpots: Spot[] = ['activity', 'building', 'machinery', 'loan', 'rate', 'tenure', 'means-narrow'].reduce<Spot[]>((a, name) => { const last = a[a.length - 1]; return [...a, { name, x: name.startsWith('means') ? PAD - 8 : PAD - 2, y: last ? last.y + shots[last.name].h + 14 : HEAD + 10 }]; }, []);
/** The box the marker frames inside a capture: 6 px in, under a 28 px label. */
const boxOf = (s: Spot) => (s.name === 'activity' ? { x: s.x + 6, y: s.y + 6, w: 272, h: 94 } : { x: s.x + 6, y: s.y + (s.name === 'tenure' ? 58 : 34), w: 268, h: 44 });

/** The card is as long as what is in it: the sum opens it once the loan is entered. */
const InputCard = () => {
  const { f, tall } = useFilm(), spots = tall ? tallSpots : wideSpots, by = (n: string) => spots.find((s) => s.name === n)!;
  const W = tall ? 340 : 640, last = spots[spots.length - 1], full = last.y + shots[last.name].h + 22, H = go(f, [CUES.means[0] - 14, CUES.means[1] - 4], last.y + 4, full);
  const stops = ['activity', 'building', 'machinery', 'loan', 'rate'].map((n) => boxOf(by(n))), ring = CUES.ring.map((t) => t);
  const at = (k: 'x' | 'y' | 'w' | 'h') => { let v = stops[0][k]; for (let i = 1; i < stops.length; i++) v = go(f, [ring[i] - 9, ring[i] + 5], v, stops[i][k]); return v; };
  const frames = [334, 404, 444, 498, 540, 584, 632];
  const cam = tall
    ? { px: path(f, frames, [170, 170, 170, 170, 170, 170, 170]), py: path(f, frames, [HEAD + 130, HEAD + 130, HEAD + 130, HEAD + 170, 430, 560, full - 190]), sx: path(f, frames, [1900, 491, 491, 491, 491, 491, 491]), s: path(f, frames, [2.2, 2.2, 2.3, 2.72, 2.72, 2.72, 2.72]) }
    : { px: path(f, frames, [320, 320, 320, 320, 320, 320, 320]), py: path(f, frames, [215, 215, 215, 190, 270, 330, full - 196]), sx: path(f, frames, [2700, 1290, 1270, 960, 960, 960, 960]), s: path(f, frames, [1.24, 1.24, 1.28, 2.06, 2.06, 2.06, 2.06]) };
  const away = go(f, CUES.cardOut, 0, tall ? -1200 : -1900, IN), sy = tall ? 950 : 470;
  const typed = f >= CUES.loanTyped, means = go(f, CUES.means, 0, 1);
  return <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${cam.sx + away - cam.px * cam.s}px, ${sy - cam.py * cam.s}px) scale(${cam.s})` }}>
    <Card x={0} y={0} w={W} h={H} style={{ borderRadius: 10, boxShadow: SHADOW }}>
      <div style={{ position: 'absolute', left: PAD + 4, right: PAD + 4, top: 24, height: 44, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `1px solid ${C.line}` }}>
        <span style={{ fontSize: 21, fontWeight: 600, letterSpacing: '-0.015em', color: C.navy }}>{say('Project report')}</span><span style={{ fontSize: 15, color: C.muted }}>{say('arthaganit.com')}</span>
      </div>
      {spots.map((s) => {
        const name = s.name === 'loan' && !typed ? 'loan-empty' : s.name, m = s.name.startsWith('means');
        return <Img key={s.name} src={staticFile(`assets/ui-${name}.png`)} style={{ position: 'absolute', left: s.x, top: s.y, width: shots[name].w, height: shots[name].h, ...(m ? { clipPath: `inset(0 0 ${(1 - means) * 100}% 0)` } : {}) }} />;
      })}
      <div data-safe="the marked field" style={{ position: 'absolute', left: at('x') - 3, top: at('y') - 3, width: at('w') + 6, height: at('h') + 6, boxSizing: 'border-box', border: `2.5px solid ${C.navy}`, borderRadius: 9, opacity: Math.min(go(f, [ring[0] - 14, ring[0] - 4], 0, 1), go(f, [ring[4] + 24, ring[4] + 34], 1, 0)) }} />
    </Card>
  </div>;
};

const MOVES = kiran.moves, STOPS = [0, 1, 2, 3, 2, 1, 0];
/** Where the slider stands, in months past the plan; the figures change as it reaches each stop. */
const sliderAt = (f: number) => path(f, [CUES.months[0] - 12, ...CUES.months.flatMap((m) => [m, m + 6]).slice(0, -1)], [0, 1, 1, 2, 2, 3, 3, 2, 2, 1, 1, 0]);
const stopAt = (f: number) => MOVES[STOPS[CUES.months.filter((m) => f >= m).length]];

const RATIOS = [
  { key: 'low', name: 'Minimum DSCR', max: 5, mark: kiran.marks.low, side: 'at least' },
  { key: 'cr', name: 'Current ratio', max: 3, mark: kiran.marks.cr, side: 'at least' },
  { key: 'tol', name: 'TOL/TNW', max: 6, mark: kiran.marks.tol, side: 'at most' },
  { key: 'irr', name: 'Project IRR' },
] as const;

const Ratio = ({ i, x, y, w, h }: { i: number; x: number; y: number; w: number; h: number }) => {
  const { f, tall } = useFilm(), r = RATIOS[i], from = CUES.ratios[0] + i * 7, a = arrive(f, from, 46), now = stopAt(f)[r.key], pad = tall ? 32 : 40;
  const pos = sliderAt(f), lo = Math.floor(pos), hi = Math.min(3, lo + 1), at = Number.parseFloat(MOVES[lo][r.key]) + (pos - lo) * (Number.parseFloat(MOVES[hi][r.key]) - Number.parseFloat(MOVES[lo][r.key]));
  const grow = go(f, [from + 14, from + 52], 0, 1);
  return <Card x={x + (1 - a) * (tall ? 1100 : 1500)} y={y} w={w} h={h} style={{ boxSizing: 'border-box', padding: `${tall ? 28 : 34}px ${pad}px` }}>
    <div style={{ fontSize: tall ? 32 : 32, fontWeight: 500, color: C.ink, letterSpacing: '-0.01em' }}>{say(r.name)}</div>
    <div data-safe="ratio" style={{ fontSize: tall ? 98 : 112, lineHeight: 1.12, fontWeight: 600, letterSpacing: '-0.04em', color: C.navy, marginTop: 6 }}>{say(now)}</div>
    {'mark' in r ? <>
      <div style={{ position: 'relative', height: 22, margin: `${tall ? 14 : 18}px 0 ${tall ? 14 : 16}px` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 10, height: 2, background: '#CDD3D8' }} />
        <div style={{ position: 'absolute', left: `${(r.mark / r.max) * 100}%`, top: 0, width: 2, height: 22, background: C.navy }} />
        <div style={{ position: 'absolute', left: `${(at / r.max) * grow * 100}%`, top: 3, width: 16, height: 16, marginLeft: -8, borderRadius: 8, background: C.navy }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: tall ? 27 : 27, color: C.ink, whiteSpace: 'nowrap' }}><Tick size={28} />{say(`Benchmark ${r.side} ${r.mark.toFixed(2)}`)}</div>
    </> : <div style={{ fontSize: 27, lineHeight: 1.35, color: C.ink, marginTop: tall ? 22 : 26 }}>{say('a year, on cost of project')}</div>}
  </Card>;
};

/** The tool's own moratorium slider: upright on a wide screen, lying down on a phone. */
const Moratorium = () => {
  const { f, tall } = useFilm(), a = arrive(f, CUES.ratios[0] + 26, 46), pos = sliderAt(f), months = stopAt(f).months, live = go(f, [CUES.months[0] - 34, CUES.months[0] - 16], 0, 1) * go(f, [CUES.months[5] + 6, CUES.months[5] + 26], 1, 0);
  const knob = (style: object) => <div style={{ position: 'absolute', width: 58, height: 58, borderRadius: 14, background: C.navy, border: '6px solid #fff', boxSizing: 'border-box', boxShadow: `0 3px 12px rgba(30,58,95,.35), 0 0 0 ${live * 10}px rgba(30,58,95,.10)`, ...style }} />;
  const words = <><span data-safe="months" style={{ fontWeight: 600, color: C.navy, fontSize: tall ? 58 : 84, letterSpacing: '-0.04em' }}>{months}</span><span style={{ fontSize: 32, color: C.ink, marginLeft: tall ? 12 : 0 }}>{say('months')}</span></>;
  const head = <span data-safe="moratorium" style={{ fontSize: 32, fontWeight: 600, color: C.navy }}>{say('Moratorium')}</span>;
  if (tall) return <Card x={64 + (1 - a) * 1100} y={1190} w={854} h={226}>
    <div style={{ position: 'absolute', left: 36, right: 36, top: 26, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>{head}<span>{words}</span></div>
    <div style={{ position: 'absolute', left: 64, right: 64, top: 158, height: 6, borderRadius: 3, background: '#CDD3D8' }}>{knob({ left: `${(pos / 3) * 100}%`, top: -26, marginLeft: -29 })}</div>
  </Card>;
  return <Card x={120 - (1 - a) * 500} y={96} w={330} h={744} style={{ textAlign: 'center' }}>
    <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>{words}</div>
    <div style={{ position: 'absolute', left: 162, top: 232, width: 6, height: 380, borderRadius: 3, background: '#CDD3D8' }}>{knob({ left: -26, bottom: `${(pos / 3) * 100}%`, marginBottom: -29 })}</div>
    <Box x={0} y={668} w={330}>{head}</Box>
  </Card>;
};

export const Instrument = () => {
  const { f, tall } = useFilm(), out = go(f, CUES.ratiosOut, 0, tall ? -1200 : -1950, IN), w = tall ? 415 : 630, h = tall ? 340 : 360;
  const X = tall ? 64 : 490, Y = tall ? 440 : 96, gap = 24, dx = w + gap, dy = h + gap;
  return <>
    {f < CUES.cardOut[1] && <InputCard />}
    {f >= CUES.ratios[0] && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${out}px)` }}>
      {RATIOS.map((_, i) => <Ratio key={i} i={i} x={X + (i % 2) * dx} y={Y + (i > 1 ? dy : 0)} w={w} h={h} />)}
      <Moratorium />
    </div>}
  </>;
};
