import { go, mix, Night, say, Smear, snap, type, useShot } from '../kit';

const HITS = [2, 22, 42], TOP = (tall: boolean) => (tall ? 580 : 256);
/** Where the last shot parts the ground: between the second line and the third. */
export const seam = (tall: boolean) => TOP(tall) + (tall ? 142 : 150) * 1.26 * 2;
export const Trust = () => {
  const { f, tall } = useShot(), size = tall ? 142 : 150, lines = [['No sign-up.'], ['No OTP.'], tall ? ['100% in', 'your browser.'] : ['100% in your browser.']];
  const jolt = Math.max(0, ...HITS.map((t) => (f >= t && f < t + 7 ? 1 - (f - t) / 7 : 0)));
  return <Night x={-f * 1.1} y={-HITS.reduce((s, t) => s + snap(f, t) * 60, 0)} glow={tall ? '40% 46%' : '34% 50%'}>
    <div style={{ position: 'absolute', left: tall ? 72 : 132, top: TOP(tall), transform: `scale(${1 + f * 0.0007 + jolt * 0.012})`, transformOrigin: '0 50%' }}>
      {lines.map((part, i) => { const on = snap(f, HITS[i]), next = HITS[i + 1] ? go(f, HITS[i + 1], HITS[i + 1] + 7, 0, 1) : 0; return <div key={part[0]} style={{ position: 'relative', height: size * 1.26 * part.length, visibility: f < HITS[i] ? 'hidden' : undefined }}>
        <Smear x={(1 - on) * 26}><div style={{ transform: `translateX(${(1 - on) * 260}px) scale(${mix(1.3, 1, on)})`, transformOrigin: '0 50%', opacity: mix(1, 0.4, next) }}>{part.map((t) => <div key={t} style={{ ...type(size, '#fff'), lineHeight: 1.2 }}>{say(t)}</div>)}</div></Smear>
      </div>; })}
    </div>
  </Night>;
};
