import { C, go, say, useFilm } from './kit';
import { CAPTIONS } from './timing';

/** The phone's safe zone: clear of the right 15% and the bottom 20%. */
export const SAFE = { left: 64, right: 1080 * 0.85, top: 180, bottom: 1920 * 0.8 };

export const Captions = () => {
  const { f, tall, w } = useFilm(), on = CAPTIONS[tall ? 'tall' : 'wide'].find((c) => f >= c.from && f < c.to);
  if (!on) return null;
  const opacity = Math.min(on.from === 0 ? 1 : go(f, [on.from, on.from + 6], 0, 1), go(f, [on.to - 6, on.to], 1, 0));
  const size = tall ? 48 : 42;
  return <div data-safe="caption" style={{ position: 'absolute', left: tall ? SAFE.left : 120, top: tall ? SAFE.top + 10 : 916, width: tall ? SAFE.right - SAFE.left : w - 240, opacity, fontSize: size, lineHeight: 1.36, letterSpacing: '-0.012em', fontWeight: 500, color: C.navy }}>
    {on.lines.map((l) => <div key={l} style={{ whiteSpace: 'nowrap' }}>{say(l)}</div>)}
  </div>;
};
