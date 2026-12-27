import { say, snap, type, useShot } from './kit';
import { DEBUG_SAFE_ZONE, PHRASES, SHOW_CAPTIONS } from './timing';

/** Lines whose words already stand on the screen as they are said: a caption would say them twice. */
const SHOWN = /^(Meet|A bank-ready|cash flow|CMA|schedules|eligibility|Three hundred|Variance|zero|Print-ready|formula-checked|and a Word|No sign-up|Sign in|Try a free)/;
/** Short pieces of a line, each up from its first word until the next begins. */
const PIECES = PHRASES.filter((p) => !SHOWN.test(p.text)).flatMap((p) => {
  const words = p.words.map((w) => w.t.trim());
  /* a piece of two words or more ends at a comma or before an "and"; any piece ends where the next word would make it too long */
  const cut = (most: number) => words.reduce<string[][]>((a, t) => { const last = a[a.length - 1]; if (last && (last.length === 1 || (t !== 'and' && !last[last.length - 1].endsWith(','))) && [...last, t].join(' ').length <= most) last.push(t); else a.push([t]); return a; }, []);
  /* the fewest pieces that fit, then as even as they come: never one word left over */
  const n = cut(30).length; let most = 8; while (cut(most).length > n) most++;
  let at = 0; const pieces = cut(most), end = pieces[pieces.length - 1], before = pieces[pieces.length - 2];
  if (end.length === 1 && before?.length > 2) end.unshift(before.pop()!);
  return pieces.map((ws) => { const from = p.words[at].from; at += ws.length; return { text: ws.join(' ').replace('Artha Ganit', 'Arthaganit').replace(/[.,:]$/, ''), from, to: p.words[at]?.from ?? p.to + 5 }; });
});

/** Lower-third captions for the vertical film, above what an app covers and clear of its buttons. */
export const Captions = () => {
  const { f, tall } = useShot(), c = tall && SHOW_CAPTIONS ? PIECES.find((p) => f >= p.from - 1 && f < p.to - 1) : undefined;
  return <>
    {c && <div style={{ position: 'absolute', left: 0, right: 0, top: 1420, height: 92, display: 'flex', justifyContent: 'center' }}><span style={{ ...type(50, '#fff', 600), letterSpacing: '-0.015em', display: 'flex', alignItems: 'center', height: 92, padding: '0 34px', borderRadius: 24, background: 'rgba(9,20,34,.94)', boxShadow: '0 0 0 1.5px rgba(160,195,235,.2), 0 18px 40px -14px rgba(9,20,34,.5)', transform: `scale(${0.94 + 0.06 * snap(f, c.from - 2)})` }}>{say(c.text)}</span></div>}
    {DEBUG_SAFE_ZONE && tall && <><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '20%', background: 'rgba(255,0,0,.25)' }} /><div style={{ position: 'absolute', right: 0, top: '50%', bottom: 0, width: '15%', background: 'rgba(255,0,0,.25)' }} /></>}
  </>;
};
export const captionLines = PIECES.map((c) => `${c.from} ${c.text}`);
