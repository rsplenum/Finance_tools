import { arrive, C, go, say, useFilm } from '../kit';
import { CUES } from '../timing';

/** Beat 5: the name, the address and one line, over the report's own mark: a benchmark and a figure that clears it. */
export const EndCard = () => {
  const { f, tall, w } = useFilm(), left = tall ? 64 : 120, wide = tall ? 854 : w - 240, top = tall ? 700 : 330;
  const up = (from: number) => { const a = arrive(f, from, 48); return { opacity: go(f, [from, from + 16], 0, 1), transform: `translateY(${(1 - a) * 34}px)` }; };
  const track = go(f, [CUES.wordmark[0] + 6, CUES.line[1] + 20], 0, 1), dot = go(f, [CUES.wordmark[1], CUES.done], 0.3, 0.74);
  return <div data-safe="end" style={{ position: 'absolute', left, top, width: wide }}>
    <div style={{ ...up(CUES.wordmark[0]), fontSize: tall ? 148 : 190, fontWeight: 600, letterSpacing: '-0.045em', color: C.navy, lineHeight: 1, marginLeft: -8 }}>{say('Arthaganit')}</div>
    <div style={{ position: 'relative', height: 28, marginTop: tall ? 52 : 50, marginBottom: tall ? 44 : 40 }}>
      <div style={{ position: 'absolute', left: 0, top: 13, width: `${track * 100}%`, height: 2, background: '#C9CFD4' }} />
      <div style={{ position: 'absolute', left: '30%', top: 2, width: 2, height: 24, background: C.navy, opacity: go(f, [CUES.wordmark[1] - 14, CUES.wordmark[1] - 4], 0, 1) }} />
      <div style={{ position: 'absolute', left: `${dot * 100}%`, top: 5, width: 18, height: 18, marginLeft: -9, borderRadius: 9, background: C.navy, opacity: go(f, [CUES.wordmark[1] - 4, CUES.wordmark[1] + 8], 0, 1) }} />
    </div>
    <div style={{ ...up(CUES.url[0]), fontSize: tall ? 58 : 56, fontWeight: 600, letterSpacing: '-0.02em', color: C.navy }}>{say('arthaganit.com')}</div>
    <div style={{ ...up(CUES.line[0]), fontSize: tall ? 46 : 42, lineHeight: 1.36, letterSpacing: '-0.012em', marginTop: 18, color: C.ink }}>{tall ? <>{say('Bank-ready loan documents,')}<br />{say('worked out in your browser.')}</> : say('Bank-ready loan documents, worked out in your browser.')}</div>
  </div>;
};
