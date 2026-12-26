import { C, go, IN, PAGE, path, Sheet, SHADOW, useFilm } from '../kit';
import { CUES } from '../timing';

/** Beat 1: the cover, close enough to read, then the camera draws back as the two pages behind it fan out. */
export const Hook = () => {
  const { f, tall } = useFilm(), w = tall ? 560 : 610, h = w * PAGE, cx = tall ? 512 : 960, cy = tall ? 930 : 478;
  const open = go(f, CUES.fan, 0, 1), drift = go(f, [0, 186], 0, 1), away = go(f, CUES.leaveFan, 0, tall ? -1300 : -1900, IN);
  const zoom = path(f, [0, 70, 186], tall ? [1.5, 1.04, 1] : [1.72, 1.04, 1]), rise = path(f, [0, 70], tall ? [-20, 0] : [118, 0]);
  const page = (name: string, side: number) => <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, transformOrigin: '50% 88%', transform: `translate(${side * open * (tall ? 205 : 486)}px, ${Math.abs(side) * open * 26}px) rotate(${side * (open * (tall ? 7.5 : 5.5) + drift * 0.8)}deg)` }}><Sheet name={name} w={w} style={{ boxShadow: SHADOW, outlineColor: C.line }} /></div>;
  return <div style={{ position: 'absolute', inset: 0, transformOrigin: `${cx}px ${cy - h * 0.12}px`, transform: `translate(${away}px, ${rise}px) scale(${zoom})` }}>
    {page('pdf-schedule', 1)}{page('pdf-glance', -1)}{page('pdf-cover', 0)}
  </div>;
};
