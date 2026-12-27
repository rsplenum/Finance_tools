import { At, C, Day, go, Hand, IN, lift, Lock, mix, OUT, say, Sheen, snap, swing, type, useShot } from '../kit';
import { Logo } from '../brand/Logo';
import { T, TOTAL } from '../timing';
import { cardSize, ZeroCard } from './6-Formulas';
import { PACKED } from './7-Folio';

/** The folded sheet turns into a tab, its window opens under it, then the window's paper becomes the last frame. */
const TURNED = PACKED + 8;
export const OPEN = PACKED + 3, CARD = T.close - 5, BUTTON = T.preview - 5, PRESS = T.closeEnd + 14;

export const Tab = () => {
  const { f, tall, w: W, h: H } = useShot();
  if (f <= PACKED || f > TOTAL) return null;
  const card = cardSize(tall), tab = tall ? { w: 660, h: 126, mark: 70, size: 60 } : { w: 620, h: 104, mark: 58, size: 50 }, win = tall ? { w: 960, h: 960, y: 60 } : { w: 1500, h: 590, y: 48 };
  const pack = snap(f, PACKED), turn = go(f, PACKED, TURNED, 0, 1), white = turn > 0.5, open = snap(f, OPEN), end = go(f, CARD, CARD + 16, 0, 1, OUT), leave = go(f, CARD - 4, CARD + 5, 0, 1, IN), k = snap(f, CARD);
  const calm = 1 + go(f, PACKED, CARD, 0, 0.03, (t) => t) * (1 - end) + go(f, CARD, TOTAL, 0, 0.03, (t) => t), top = win.y - win.h / 2, left = -win.w / 2;
  const w = mix(card.w, tab.w, pack), h = mix(card.h, tab.h, pack), x = mix(0, left + 44 + tab.w / 2, pack), y = mix(0, top - tab.h / 2 + 1, pack), bar = tall ? 0 : 0;
  const lines = [{ t: 'No sign-up required.', at: Math.max(T.signup + 4, OPEN + 4), size: tall ? 94 : 116, color: C.ink, weight: 700, y: win.y + (tall ? -130 : -70) }, { t: tall ? 'Sign in only if you want' : 'Sign in only if you want to save your work.', at: T.signin - 1, size: tall ? 72 : 60, color: C.body, weight: 600, y: win.y + (tall ? 66 : 82) }, ...(tall ? [{ t: 'to save your work.', at: T.signin + 7, size: 72, color: C.body, weight: 600, y: win.y + 160 }] : [])];
  const press = f >= PRESS - 1 ? Math.exp(-(f - PRESS) / 5) : 0, btn = snap(f, BUTTON), hand = tall ? swing(f, PRESS - 16) : swing(f, T.dot - 14), by = tall ? 330 : 300;
  return <div style={{ position: 'absolute', inset: 0, transform: `scale(${calm})` }}>
    {/* the browser's window under its one tab */}
    {end < 1 && <div style={{ position: 'absolute', left: W / 2 + left, top: H / 2 + top, width: win.w, height: win.h * open, borderRadius: 30, overflow: 'hidden', background: C.paper, boxShadow: `0 60px 120px -40px rgba(0,0,0,.8), 0 0 90px rgba(80,130,220,.16)` }} />}
    {end < 1 && <div style={{ position: 'absolute', left: W / 2 - w / 2 + x, top: H / 2 - h / 2 + y, width: w, height: h, transform: turn < 1 ? `perspective(1500px) rotateX(${(white ? turn - 1 : turn) * 180}deg)` : undefined }}>
      {!white && <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 34, background: C.night }}><div style={{ position: 'absolute', left: '50%', top: '50%', width: card.w, height: card.h, transform: `translate(-50%, -50%) scale(${Math.min(w / card.w, h / card.h)})` }}><ZeroCard /></div></div>}
      {white && <><div style={{ position: 'absolute', inset: 0, borderRadius: '26px 26px 0 0', background: C.paper }} />
        {[0, 1].map((r) => <svg key={r} width={26} height={26} viewBox="0 0 30 30" style={{ position: 'absolute', bottom: bar, [r ? 'left' : 'right']: 'calc(100% - 0.5px)', transform: r ? 'scaleX(-1)' : undefined, opacity: open }}><path d="M30 0V30H0A30 30 0 0 0 30 0Z" fill={C.paper} /></svg>)}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 20, padding: '0 30px' }}><Logo size={tab.mark} /><span style={{ ...type(tab.size, C.ink, 600), flex: 1 }}>{say('arthaganit.com')}</span><Lock size={tab.size * 0.72} color={C.muted} /></div>
        <Sheen t={go(f, TURNED, TURNED + 26, 0, 1)} strength={0.3} /></>}
    </div>}
    {lines.map((l) => { const on = snap(f, l.at); return on > 0 && leave < 1 && <At key={l.t} y={l.y}><div style={{ overflow: 'hidden', padding: '8px 12px 22px' }}><div style={{ ...type(l.size, l.color, l.weight), transform: `translateY(${(1 - on) * 130 - leave * 130}%)` }}>{say(l.t)}</div></div></At>; })}
    {/* the window's paper fills the frame */}
    {end > 0 && <div style={{ position: 'absolute', inset: -60, clipPath: end < 1 ? `inset(${mix(H / 2 + top + 60, 0, end)}px ${mix(W / 2 - win.w / 2 + 60, 0, end)}px ${mix(H / 2 - top - win.h + 60, 0, end)}px round ${30 * (1 - end)}px)` : undefined }}><Day /></div>}
    {end > 0 && lines.map((l) => leave < 1 && <At key={l.t} y={l.y}><div style={{ overflow: 'hidden', padding: '8px 12px 22px' }}><div style={{ ...type(l.size, l.color, l.weight), transform: `translateY(${-leave * 130}%)` }}>{say(l.t)}</div></div></At>)}
    {f > CARD && <>
      <At y={tall ? -330 : -270} scale={k}><Logo size={tall ? 196 : 164} /></At>
      <At y={tall ? -110 : -76}><div style={{ overflow: 'hidden', padding: '10px 20px 34px' }}><div style={{ ...type(tall ? 188 : 196, C.ink, 700), transform: `translateY(${(1 - snap(f, CARD + 3)) * 125}%)` }}>{say('Arthaganit')}</div></div></At>
      <At y={tall ? 74 : 104}><div style={{ overflow: 'hidden', padding: '6px 10px 18px' }}><div style={{ ...type(tall ? 78 : 72, C.cobalt, 600), transform: `translateY(${(1 - snap(f, CARD + 8)) * 140}%)` }}>{say('arthaganit.com')}</div></div></At>
      <At y={by} scale={btn * (1 - press * 0.05)}><div style={{ padding: tall ? '34px 64px' : '28px 56px', borderRadius: 90, background: C.navy, boxShadow: `0 0 0 ${press * 18}px rgba(30,58,95,.14), ${lift(0.45)}`, position: 'relative', overflow: 'hidden', ...type(tall ? 58 : 50, '#fff', 600) }}>{say('Try a free preview')}<Sheen t={go(f, T.closeEnd + 2, T.closeEnd + 34, 0, 1)} strength={0.35} /></div></At>
      {hand > 0 && <div style={{ position: 'absolute', left: W / 2 + mix(620, tall ? 236 : 170, hand), top: H / 2 + by + mix(360, 14, hand) }}><Hand tall={tall} press={press > 0.05 ? 1 : 0} /></div>}
    </>}
  </div>;
};
