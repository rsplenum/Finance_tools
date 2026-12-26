import { between, BOTH, C, Crop, cropOf, Day, go, kiran, lift, mix, OUT, Page, PAGE, Rise, say, Sheen, Smear, snap, Solid, Stage, swing, type, useShot, type Camera } from '../kit';

const spots = kiran.spots.totals, B = 74, S = 146;
/* where the parts filmed stand on their page, as shares of it */
const COST = [0.074, 0.186, 0.488, 0.371] as const, MEANS = [0.512, 0.186, 0.926, 0.371] as const;
const CASES = [0.196, 0.449, 0.7015], CHART = [0.13, 0.322] as const, YEAR = [0.079, 0.17] as const;
const ring = (on: number, r = 10) => ({ position: 'absolute' as const, borderRadius: r, border: `5px solid ${C.ok}`, background: 'rgba(11,127,92,.10)', opacity: Math.min(1, on * 1.5), transform: `scale(${mix(1.5, 1, on)})` });
const HEADS: [string, number, number][] = [['Matched to the rupee.', 6, 72], ['Three cases tested.', 78, 146], [`All ${kiran.instalments} instalments.`, 152, 1e9]];

const Wide = () => {
  const { f, h } = useShot(), into = go(f, 0, 12, 1, 0, OUT), W = 1700, H = W * PAGE, at = (y: number) => (y - 0.5) * H;
  const glide = go(f, B, B + 30, 0, 1, BOTH), back = go(f, S, S + 34, 0, 1, BOTH), fan = swing(f, S);
  const one: Camera = { x: 22, y: at(0.232), z: 40, rx: 17, ry: -11, rz: 2.4 }, two: Camera = { x: 1960, y: at(0.128), z: -60, rx: 15, ry: 12, rz: -1.8 }, three: Camera = { x: 1970, y: -110, z: -3560, rx: 11, ry: -5, rz: 0.6 };
  const cam = back > 0 ? between(two, three, back) : between(one, two, glide), dip = Math.sin(glide * Math.PI) * -420, drift = f < B + 15 ? f : f < S + 17 ? f - B : f - S;
  cam.z = cam.z! + dip + drift * (f < S + 17 ? 0.7 : 5 * go(f, S + 17, S + 50, 0, 1, BOTH)); cam.ry = cam.ry! + drift * 0.045; cam.rx = cam.rx! - drift * 0.03;
  const speed = Math.abs(go(f + 1, B, B + 30, 0, 1, BOTH) - glide) * 260, tot = [snap(f, 30), snap(f, 36)], join = go(f, 38, 48, 0, 1);
  const pct = (x0: number, y0: number, x1: number, y1: number) => ({ left: x0 * W, top: y0 * H, width: (x1 - x0) * W, height: (y1 - y0) * H });
  const which = go(f, B + 34, B + 44, 0, 1, BOTH) + go(f, B + 50, B + 60, 0, 1, BOTH), frame = snap(f, B + 24) * (1 - go(f, S - 6, S, 0, 1));
  const sheet = (name: string, i: number, from: Camera, to: Camera, extra?: React.ReactNode) => {
    const p = between(from, to, fan);
    return <Solid key={name} w={W} h={H} {...p} style={{ boxShadow: lift(1.5), outline: `1px solid ${C.line}`, visibility: f < S - 1 && i > 1 ? 'hidden' : undefined }}><Page name={name} w={W} />{extra}<Sheen t={go(f, S + 14 + i * 6, S + 52 + i * 6, 0, 1, (t) => t)} strength={0.35} /></Solid>;
  };
  return <Day><Smear x={speed} y={into * 40}><div style={{ position: 'absolute', inset: 0, transform: `translateY(${into * h}px)` }}>
    <Stage cam={cam}>
      {sheet('pdf-cover', 2, { x: 1960, y: 500, z: -500 }, { x: 960, y: 260, z: -900, ry: 16 })}
      {sheet('pdf-glance', 0, { x: 0 }, { x: -420, y: 420, z: -700, ry: 20 }, <>
        <div style={{ ...ring(tot[0]), ...pct(COST[0] + 0.006, spots.cost.y0 - 0.002, COST[2] - 0.002, spots.cost.y1 + 0.006) }} /><div style={{ ...ring(tot[1]), ...pct(MEANS[0] + 0.006, spots.means.y0 - 0.002, MEANS[2] - 0.002, spots.means.y1 + 0.006) }} />
        <div style={{ position: 'absolute', left: (COST[2] - 0.002) * W, width: (MEANS[0] - COST[2] + 0.008) * W * join, top: ((spots.cost.y0 + spots.cost.y1) / 2) * H - 3, height: 6, background: C.ok }} /></>)}
      {sheet('pdf-sensitivity', 1, { x: 1960 }, { x: 4360, y: 420, z: -700, ry: -20 }, f >= B && <>
        {/* the crop ends with this table: the page below it clears to paper, and comes back as the camera pulls away */}
        <div style={{ position: 'absolute', ...pct(0.07, CHART[1] - 0.004, 0.93, 0.47), background: 'linear-gradient(rgba(255,255,251,0), #FFFFFB 5%, #FFFFFB)', opacity: 1 - go(f, S, S + 8, 0, 1) }} />
        <div style={{ ...ring(frame, 16), background: 'rgba(11,127,92,.05)', ...pct(CASES[0] - 0.005 + which * 0.2527, CHART[0] + 0.001, CASES[0] + 0.222 + which * 0.2527, CHART[1] - 0.004) }} /></>)}
      {/* the schedule's two halves, each cut out whole with both its columns, large enough to read */}
      {f >= S - 1 && ([['pdf-schedule', 0.478, 0.921, 640, 8], ['pdf-scheduleEnd', 0.079, 0.43, 3300, -8]] as const).map(([name, y0, y1, x, ry], i) => { const s = cropOf(2960, 0.07, y0, 0.93, y1), on = swing(f, S + 2 + i * 5); return <Solid key={name} w={s.w} h={s.h} x={mix(1960, x, on)} y={mix(2600, 150 + (s.h - 1860) / 2, on)} z={mix(-300, 80 + i * 60, on)} rx={mix(40, 0, on)} ry={ry} rz={mix(10, i ? 1.2 : -1.2, on)} style={{ background: '#FFFFFB', borderRadius: 20, overflow: 'hidden', boxShadow: lift(3) }}><Crop name={name} of={2960} x0={0.07} y0={y0} x1={0.93} y1={y1} /><Sheen t={go(f, S + 22 + i * 8, S + 60 + i * 8, 0, 1, (t) => t)} strength={0.4} /></Solid>; })}
    </Stage>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 266, background: 'linear-gradient(#FBFAF7 0%, rgba(251,250,247,.98) 76%, rgba(251,250,247,0) 100%)' }} />
    {HEADS.map(([t, a, o]) => <div key={t} style={{ position: 'absolute', left: 132, top: 74 }}><Rise text={t} at={a} out={o} size={124} color={C.navy} /></div>)}
  </div></Smear></Day>;
};

const slab = { borderRadius: 14, overflow: 'hidden', boxShadow: `inset 0 0 0 1px rgba(30,58,95,.1), ${lift(1)}`, background: '#FFFFFB' } as const;
/* the tall film never shrinks a page: each table is cut out whole and made a card of the frame's width */
const Tall = () => {
  const { f, h, w } = useShot(), into = go(f, 0, 12, 1, 0, OUT), gone = go(f, B - 6, B + 12, 0, 1, BOTH), come = go(f, B - 2, B + 20, 0, 1, OUT), away = go(f, S - 6, S + 10, 0, 1, BOTH);
  const of = 2300, c = cropOf(of, ...COST), m = cropOf(of, ...MEANS), tot = [snap(f, 30), snap(f, 36)];
  const big = 2900, yw = (YEAR[1] - YEAR[0]) * big, ch = (CHART[1] - CHART[0]) * big * PAGE, CW = 960, which = go(f, B + 30, B + 40, 0, 1, BOTH) + go(f, B + 50, B + 60, 0, 1, BOTH), left = (0.186 + which * 0.2527) * big;
  const strips: [string, number, number, number, number][] = [['pdf-schedule', 0.074, 0.478, 0.487, 0.921], ['pdf-schedule', 0.512, 0.478, 0.926, 0.921], ['pdf-scheduleEnd', 0.074, 0.079, 0.487, 0.43], ['pdf-scheduleEnd', 0.512, 0.079, 0.926, 0.43]];
  const smear = (Math.abs(go(f + 1, B - 6, B + 12, 0, 1, BOTH) - gone) + Math.abs(go(f + 1, S - 6, S + 10, 0, 1, BOTH) - away)) * 90;
  return <Day><Smear y={into * 40} x={smear}><div style={{ position: 'absolute', inset: 0, transform: `translateY(${into * h}px)` }}>
    {gone < 1 && <Stage cam={{ rx: 11 - f * 0.03, ry: -13 + f * 0.16, rz: 1.6 - f * 0.012, z: -110 + f * 0.7, x: gone * w * 1.5, y: -30 }}>
      {([['pdf-glance', COST, c, -330, spots.cost, tot[0], 0], ['pdf-glance', MEANS, m, 300, spots.means, tot[1], 5]] as const).map(([name, at, s, y, spot, on, late], i) => <Solid key={i} w={s.w} h={s.h} y={y + (1 - swing(f, 2 + late)) * 500} z={i * 50} style={slab}>
        <Crop name={name} of={of} x0={at[0]} y0={at[1]} x1={at[2]} y1={at[3]} />
        <div style={{ ...ring(on), left: 10, right: 10, top: (spot.y0 - at[1] - 0.005) * of * PAGE, height: (spot.y1 - spot.y0 + 0.01) * of * PAGE }} /><Sheen t={go(f, 34 + i * 8, 64 + i * 8, 0, 1, (t) => t)} strength={0.4} />
      </Solid>)}
    </Stage>}
    {come > 0 && away < 1 && <Stage cam={{ rx: 10 - (f - B) * 0.02, ry: 13 - (f - B) * 0.2, rz: -1.2, z: 10 + (f - B) * 0.7, x: -(1 - come) * w * 1.5 + away * w * 1.5, y: 0 }}>
      <Solid w={CW} h={ch} y={-170} style={slab}>
        <Crop name="pdf-sensitivity" of={big} x0={left / big} y0={CHART[0]} x1={left / big + (CW - yw) / big} y1={CHART[1]} style={{ position: 'absolute', left: yw, top: 0 }} />
        <Crop name="pdf-sensitivity" of={big} x0={YEAR[0] - 0.008} y0={CHART[0]} x1={YEAR[1] - 0.008} y1={CHART[1]} style={{ position: 'absolute', left: 0, top: 0, background: '#FFFFFB', boxShadow: '12px 0 18px -10px rgba(20,40,68,.28)' }} />
      </Solid>
      {['Base', 'Adverse', 'Severe'].map((n, i) => { const lit = Math.max(0, 1 - Math.abs(which - i)); return <Solid key={n} w={268} h={236} x={(i - 1) * 290} y={440 - lit * 14} z={30 + lit * 60} style={{ ...slab, background: lit > 0.5 ? C.navy : '#fff', padding: '30px 30px', boxSizing: 'border-box' }}>
        <div style={type(36, lit > 0.5 ? C.sky : C.muted, 600)}>{say(n)}</div><div style={{ ...type(100, lit > 0.5 ? '#fff' : C.navy), marginTop: 18 }}>{say(kiran.stops[0].lows[i])}</div></Solid>; })}
    </Stage>}
    {f >= S - 4 && <Stage cam={{ rx: 12, ry: -10 + (f - S) * 0.11, rz: 1.5, z: -90 + (f - S) * 1.3, x: 0, y: 0 }}>
      {strips.map(([name, a, b, d, e], i) => { const on = swing(f, S - 2 + i * 4), s = cropOf(1720, a, b, d, e); return <Solid key={i} w={s.w} h={s.h} x={mix(900, [-165, -75, 5, 85][i], on)} y={mix(500, [-60, 50, 60, 200][i] + (s.h - 1075) / 2, on)} z={mix(-300, i * 60 - 90, on)} rz={mix(24, (i - 1.5) * 3.2, on)} ry={-8} style={slab}><Crop name={name} of={1720} x0={a} y0={b} x1={d} y1={e} /><Sheen t={go(f, S + 20 + i * 7, S + 56 + i * 7, 0, 1, (t) => t)} strength={0.4} /></Solid>; })}
    </Stage>}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330, background: 'linear-gradient(#FCFBF9 0%, rgba(252,251,249,.98) 78%, rgba(252,251,249,0) 100%)' }} />
    {HEADS.map(([t, a, o]) => <div key={t} style={{ position: 'absolute', left: 64, top: 132 }}><Rise text={t} at={a} out={o} size={98} color={C.navy} /></div>)}
  </div></Smear></Day>;
};
export const Flyover = () => (useShot().tall ? <Tall /> : <Wide />);
