import { C, Day, go, IN, kiran, lift, Mark, mix, OUT, say, Sheen, Smear, snap, type, useShot } from '../kit';
import { T, TOTAL } from '../timing';
import { At, cardSize, ZeroCard } from './6-Formulas';
import { HOME, PACKED } from './7-Folio';

const INTO = PACKED + 8;
/** What the tab holds, going in: a beat of the voice each. */
const CHIPS = ['7 reports', `${kiran.formulas} live formulas`, `${kiran.instalments} instalments`, 'PDF, Excel, Word'];
export const swallows = CHIPS.map((_, i) => T.power + 20 + i * 6);
export const SETTLE = T.quiet - 2, CARD = T.dotcom - 5;

/** Morning: warm paper, opening from the middle of the frame. */
export const Dawn = () => { const { f, w, h } = useShot(), t = go(f, HOME + 8, HOME + 26, 0, 1, OUT); return t <= 0 ? null : <div style={{ position: 'absolute', inset: 0, clipPath: t < 1 ? `circle(${t * Math.hypot(w, h) * 0.52}px at 50% 50%)` : undefined }}><Day /></div>; };

export const Tab = () => {
  const { f, tall, w: W, h: H } = useShot();
  if (f <= PACKED || f > TOTAL) return null;
  const card = cardSize(tall), tab = tall ? { w: 760, h: 146, mark: 80, size: 71 } : { w: 860, h: 160, mark: 88, size: 78 }, win = tall ? { w: 940, h: 380 } : { w: 1460, h: 330 };
  const pack = snap(f, PACKED), turn = go(f, PACKED, INTO, 0, 1), white = turn > 0.5, gulp = swallows.reduce((a, s) => a + (f >= s ? Math.exp(-(f - s) / 3) * 0.06 : 0), 0);
  const end = snap(f, CARD), endMark = tall ? 170 : 160, titleY = tall ? -10 : -10;
  const w = mix(mix(card.w, tab.w, pack), endMark, end), h = mix(mix(card.h, tab.h, pack), endMark, end), settle = snap(f, SETTLE), y = mix(mix(mix(0, tall ? -170 : -140, pack), tall ? -190 : -165, settle), tall ? -260 : -235, end), open = snap(f, SETTLE - 1) * (1 - go(f, CARD - 5, CARD + 1, 0, 1, IN));
  const calm = 1 + go(f, T.quiet, CARD, 0, 0.055, (t) => t) * (1 - end) + go(f, CARD, TOTAL, 0, 0.035, (t) => t), bob = Math.sin((f - T.quiet) / 19) * go(f, T.quiet, T.quiet + 20, 0, 7) * (1 - end);
  const words = [['No sign-up', T.signup - 2], ['No OTP', T.otp - 2]] as const, bodyY = y + tab.h / 2 + win.h / 2 - 1, big = tall ? 138 : 150, small = tall ? 100 : 92, away = snap(f, CARD - 3);
  return <div style={{ position: 'absolute', inset: 0, transform: `translateY(${bob}px) scale(${calm})` }}>
    {/* the browser's own frame, under its one tab */}
    {open > 0.01 && <div style={{ position: 'absolute', left: W / 2 - win.w / 2, top: H / 2 + y + tab.h / 2 - 1, width: win.w, height: win.h * open, borderRadius: 26, overflow: 'hidden', background: '#fff', boxShadow: lift(0.8) }} />}
    <div style={{ position: 'absolute', left: W / 2 - w / 2, top: H / 2 - h / 2 + y, width: w, height: h, transform: `${turn < 1 ? `perspective(1500px) rotateX(${(white ? turn - 1 : turn) * 180}deg) ` : ''}scale(${1 + gulp}, ${1 - gulp * 0.6})`, transformOrigin: turn < 1 ? '50% 50%' : '50% 100%' }}>
      {!white && <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 34, background: C.night }}><div style={{ position: 'absolute', left: '50%', top: '50%', width: card.w, height: card.h, transform: `translate(-50%, -50%) scale(${Math.min(w / card.w, h / card.h)})` }}><ZeroCard /></div></div>}
      {white && end < 0.97 && <div style={{ position: 'absolute', inset: 0, borderRadius: open > 0.3 ? '28px 28px 0 0' : 28, background: '#fff', boxShadow: open > 0.02 ? undefined : lift(0.45) }} />}
      {open > 0.01 && [0, 1].map((r) => <svg key={r} width={30} height={30} viewBox="0 0 30 30" style={{ position: 'absolute', bottom: 0, [r ? 'left' : 'right']: 'calc(100% - 0.5px)', transform: r ? 'scaleX(-1)' : undefined, opacity: end > 0.05 ? 0 : 1 }}><path d="M30 0V30H0A30 30 0 0 0 30 0Z" fill="#fff" /></svg>)}
      {white && <div style={{ position: 'absolute', left: mix(44, 0, end), top: (h - mix(tab.mark, endMark, end)) / 2 }}><Mark size={mix(tab.mark, endMark, end)} /></div>}
      {white && end < 0.5 && <><svg width={30} height={30} viewBox="0 0 24 24" stroke="#7C8CA0" strokeWidth={2.4} strokeLinecap="round" style={{ position: 'absolute', right: 34, top: '50%', marginTop: -15, opacity: end > 0.05 ? 0 : 1 }}><path d="M5 5l14 14M19 5L5 19" /></svg></>}
      <Sheen t={go(f, T.tab - 6, T.tab + 24, 0, 1)} strength={0.2} />
    </div>
    {/* everything it does, drawn in */}
    {CHIPS.map((t, i) => { const out = snap(f, INTO - 3 + i * 2), into = go(f, swallows[i] - 11, swallows[i], 0, 1, IN), side = i % 2 ? 1 : -1, x = side * (tall ? 230 : i < 2 ? 520 : 600), yy = tall ? [-370, -500, 40, 180][i] : i < 2 ? -390 : 190; return into >= 1 ? null : <div key={t} style={{ position: 'absolute', left: W / 2, top: H / 2, transform: `translate(-50%, -50%) translate(${mix(x * out, 0, into)}px, ${mix(yy * out, y, into)}px) scale(${out * mix(1, 0.14, into)}) rotate(${side * mix(-4, 14, into)}deg)`, padding: '20px 36px', borderRadius: 60, background: C.night, boxShadow: lift(0.7), ...type(tall ? 56 : 52, '#fff', 600) }}>{say(t)}</div>; })}
    {/* two plain promises, that take their place inside the frame */}
    {f < CARD && words.map(([t, at], i) => { const on = snap(f, at), gone = go(f, CARD - 8, CARD - 1, 0, 1, IN), from = { x: tall ? 0 : i ? 436 : -316, y: tall ? (i ? 175 : 20) : 95 }, to = { x: tall ? 0 : i ? 300 : -215, y: bodyY + (tall ? (i ? 58 : -66) : 0) }; return f <= at ? null : <Smear key={t} y={(1 - on) * 6}><At x={mix(from.x, to.x, settle) * (1 - gone)} y={mix(mix(from.y + (1 - on) * 120, to.y, settle), y, gone)} scale={(1 - gone) * mix(0.8, 1, on)}><span style={{ ...type(mix(big, small, settle), C.ink, mix(700, 600, settle)), opacity: Math.min(1, on * 3) }}>{say(t)}</span></At></Smear>; })}
    {/* the address: the tab's own, that becomes the last line of the film */}
    {f > INTO - 4 && <div style={{ position: 'absolute', left: W / 2, top: H / 2, transform: `translate(-50%, -50%) translate(${mix(12, 0, away)}px, ${mix(y, tall ? 150 : 165, away)}px)`, overflow: 'hidden', padding: '8px 4px 16px' }}><div style={{ ...type(mix(tab.size, tall ? 78 : 76, away), away > 0.5 ? C.cobalt : C.ink, 600), letterSpacing: '-0.035em', transform: `translateY(${(1 - snap(f, INTO - 3)) * 140}%)` }}>{say('arthaganit.com')}</div></div>}
    {/* the lockup */}
    {f > CARD && <><At y={titleY}><div style={{ overflow: 'hidden', padding: '10px 20px 34px' }}><div style={{ ...type(tall ? 190 : 210, C.ink, 700), transform: `translateY(${(1 - snap(f, CARD + 3)) * 125}%)` }}>{say('Arthaganit')}</div></div></At></>}
  </div>;
};
