import { loadFont, getInfo } from '@remotion/google-fonts/Inter';
import { createContext, useContext, useId, type CSSProperties, type ReactNode } from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import kiran from './kiran.json';

/** Inter, held back until loaded: Remotion waits for it before the first frame. The rupee sign is in `latin-ext`. */
const SUBSETS = ['latin', 'latin-ext'] as const;
const inter = loadFont('normal', { weights: ['500', '600', '700'], subsets: [...SUBSETS] });
export const FONT = inter.fontFamily, fontReady = inter.waitUntilDone;
const RANGES = Object.entries(getInfo().unicodeRanges).filter(([k]) => (SUBSETS as readonly string[]).includes(k)).flatMap(([, r]) => r.split(',').map((x) => { const [a, b] = x.trim().replace('U+', '').split('-').map((h) => parseInt(h, 16)); return [a, b ?? a]; }));
/** Words on screen (a hyphen inside a word takes its narrow form: tabular figures would widen it), refused when a letter is not in the loaded Inter: a fallback font never shows. */
export const say = (t: string): string => {
  for (const c of t) if (!RANGES.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b)) throw new Error(`"${c}" in "${t}" is not in the loaded Inter`);
  return t.replace(/(?<=[A-Za-z0-9])-(?=[A-Za-z0-9])/g, '\u2010');
};

export const C = { night: '#091422', night2: '#0F2036', night3: '#16304F', nightLine: '#22395A', mist: '#8FA6C4', pale: '#D6E2F1', paper: '#FAF9F6', card: '#FFFFFF', navy: '#1E3A5F', ink: '#091422', body: '#3D4A5C', muted: '#5F6B7A', line: '#DFE1E0', soft: '#EFF1F1', cobalt: '#2563EB', cobaltLight: '#6E9BFF', bad: '#DC2626', badDark: '#B31B1B', badGround: '#FDE7E5', ok: '#10B981', okDark: '#0A7A55', amber: '#D97706', amberLight: '#F5B04A', amberDark: '#8A4B00', amberGround: '#FFF6E5' };
/** A thing lifted off the paper: a contact edge, a near shadow and a far soft one. */
export const lift = (z = 1) => `0 1px 1px rgba(20,40,68,.10), 0 ${6 * z}px ${12 * z}px ${-4 * z}px rgba(20,40,68,.14), 0 ${26 * z}px ${44 * z}px ${-14 * z}px rgba(20,40,68,.20), 0 ${70 * z}px ${110 * z}px ${-36 * z}px rgba(20,40,68,.28)`;

export interface Shape { w: number; h: number; tall: boolean }
export const ShapeOf = createContext<Shape>({ w: 1920, h: 1080, tall: false });
/** The film's shape and the film's own frame: every act reads the one clock. */
export const useShot = () => ({ ...useContext(ShapeOf), f: useCurrentFrame() });

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const OUT = Easing.bezier(0.16, 1, 0.3, 1), BOTH = Easing.bezier(0.7, 0, 0.2, 1), IN = Easing.bezier(0.6, 0, 0.9, 0.3), FLAT = Easing.linear;
/** From a to b between two frames, still before and after. */
export const go = (f: number, from: number, to: number, a: number, b: number, easing = OUT) => interpolate(f, [from, to], [a, b], { ...clamp, easing });
/** 0 to 1: a snap for a part (settled in about 12 frames), and a heavier one for the camera (about 30). */
export const snap = (f: number, at: number) => (f <= at ? 0 : spring({ frame: f - at, fps: 30, config: { stiffness: 260, damping: 28, mass: 1 } }));
export const swing = (f: number, at: number) => (f <= at ? 0 : spring({ frame: f - at, fps: 30, config: { stiffness: 80, damping: 19, mass: 1 } }));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ------------------------------------------------------------------------------------------------------------ space */

export interface Camera { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }
export const between = (a: Camera, b: Camera, t: number): Camera => Object.fromEntries((['x', 'y', 'z', 'rx', 'ry', 'rz'] as const).map((k) => [k, mix(a[k] ?? 0, b[k] ?? 0, t)]));
/** The camera's way through keys: each is left for the next on a heavy spring, so it never stops between two that are close. */
export const travel = (f: number, first: Camera, keys: [number, Camera, ((f: number, at: number) => number)?][]): Camera => keys.reduce((c, [at, to, how = swing]) => between(c, to, how(f, at)), first);
/** How far a stage's camera brings a flat thing at its look-at plane: the scale on screen for a push `z`, and the push for a scale. */
export const scaleOf = (z: number) => 1600 / (1600 - z);
export const pushFor = (scale: number) => 1600 * (1 - 1 / scale);
/** The one stage: 1600 px of perspective, and a world turned under a camera that looks at (x, y), `z` nearer. The camera floats a
    few pixels on two slow waves, so a scene that waits for a word never stands dead still; `float` is how much of it. */
export const Stage = ({ cam, children, style, float = 1 }: { cam: Camera; children: ReactNode; style?: CSSProperties; float?: number }) => {
  const { f, w, h } = useShot(), { x: x0 = 0, y: y0 = 0, z = 0, rx = 0, ry: ry0 = 0, rz = 0 } = cam, x = x0 + float * 6 * Math.sin(f / 37), y = y0 + float * 5 * Math.cos(f / 43), ry = ry0 + float * 0.4 * Math.sin(f / 61);
  return <div style={{ position: 'absolute', inset: 0, perspective: 1600, perspectiveOrigin: '50% 50%', ...style }}>
    <div style={{ position: 'absolute', left: w / 2, top: h / 2, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) translate3d(${-x}px, ${-y}px, 0)` }}>{children}</div>
  </div>;
};
/** A flat thing in the world: its middle at (x, y, z), turned about it. */
export const Solid = ({ x = 0, y = 0, z = 0, w, h, rx = 0, ry = 0, rz = 0, scale = 1, style, children }: Camera & { w: number; h: number; scale?: number; style?: CSSProperties; children?: ReactNode }) =>
  <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, transform: `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`, ...style }}>{children}</div>;
/** A camera shutter's smear along a fast move, `x` and `y` in px; nothing at rest. */
export const Smear = ({ x = 0, y = 0, children }: { x?: number; y?: number; children: ReactNode }) => {
  const id = useId().replace(/[^\w-]/g, ''), on = Math.abs(x) > 0.6 || Math.abs(y) > 0.6;
  return <>
    {on && <svg width={0} height={0} style={{ position: 'absolute' }}><filter id={id} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={`${Math.abs(x)} ${Math.abs(y)}`} /></filter></svg>}
    <div style={{ position: 'absolute', inset: 0, filter: on ? `url(#${id})` : undefined }}>{children}</div>
  </>;
};
/** A band of light across a surface; `t` runs 0 to 1. */
export const Sheen = ({ t, strength = 0.55 }: { t: number; strength?: number }) => t <= 0 || t >= 1 ? null :
  <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit' }}><div style={{ position: 'absolute', top: '-30%', bottom: '-30%', width: '38%', left: `${mix(-60, 130, t)}%`, transform: 'rotate(16deg)', background: `linear-gradient(90deg, rgba(255,255,255,0), rgba(214,230,250,${strength}) 45%, rgba(255,255,255,${strength + 0.2}) 52%, rgba(255,255,255,0))` }} /></div>;

/* ----------------------------------------------------------------------------------------------------------- ground */

/** A fine grain over both grounds, so a soft gradient never shows its steps once the film is compressed. */
const GRAIN = (() => {
  const n = 160, row = n * 3, size = 54 + row * n, b = new Uint8Array(size), v = new DataView(b.buffer);
  b[0] = 66; b[1] = 77; v.setUint32(2, size, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, n, true); v.setInt32(22, n, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true);
  let s = 7; for (let i = 54; i < size; i += 3) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; b[i] = b[i + 1] = b[i + 2] = (s >>> 16) & 255; }
  let t = ''; for (const x of b) t += String.fromCharCode(x);
  return `url(data:image/bmp;base64,${btoa(t)})`;
})();
const Grain = ({ opacity }: { opacity: number }) => { const f = useCurrentFrame(); return <div style={{ position: 'absolute', inset: 0, backgroundImage: GRAIN, backgroundPosition: `${(f * 61) % 160}px ${(f * 97) % 160}px`, opacity, pointerEvents: 'none' }} />; };

/** The dark ground: a drawing board's hairlines and dots, sliding slowly, lit from one side. */
export const Night = ({ x = 0, y = 0, glow = '50% 42%', children }: { x?: number; y?: number; glow?: string; children?: ReactNode }) => {
  const g = 96;
  return <div style={{ position: 'absolute', inset: 0, background: C.night, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(70% 60% at ${glow}, #15304F 0%, #0E2139 38%, rgba(9,20,34,0) 100%)` }} />
    <div style={{ position: 'absolute', inset: -g, transform: `translate(${x % g}px, ${y % g}px)`, backgroundImage: `radial-gradient(circle at ${g / 2}px ${g / 2}px, rgba(150,185,225,.34) 1.5px, transparent 2px), linear-gradient(rgba(140,175,215,.075) 1px, transparent 1px), linear-gradient(90deg, rgba(140,175,215,.075) 1px, transparent 1px)`, backgroundSize: `${g}px ${g}px`, backgroundPosition: `0 0, 0 ${g / 2}px, ${g / 2}px 0` }} />
    <Grain opacity={0.035} />
    {children}
  </div>;
};
/** The light ground: warm paper, a window's light on it. */
export const Day = ({ children }: { children?: ReactNode }) => <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(90% 80% at 30% 12%, #FFFFFF 0%, ${C.paper} 55%, #EFEDE7 100%)`, overflow: 'hidden' }}><Grain opacity={0.022} />{children}</div>;

/* ------------------------------------------------------------------------------------------------------------- type */

export const type = (size: number, color: string, weight = 700): CSSProperties => ({ fontSize: size, fontWeight: weight, letterSpacing: `${size > 60 ? -0.045 : size > 34 ? -0.028 : -0.012}em`, lineHeight: 1.04, color, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' });
/** A line of type rising word by word out of a mask, and leaving upward at `out`. */
export const Rise = ({ text, at, out = 1e9, size, color, gap = 3, weight, track }: { text: string; at: number; out?: number; size: number; color: string; gap?: number; weight?: number; track?: string }) => {
  const f = useCurrentFrame();
  return <div style={{ ...type(size, color, weight), ...(track && { letterSpacing: track }), display: 'flex', gap: '0.24em' }}>{say(text).split(' ').map((word, i) => {
    const up = snap(f, at + i * gap), off = go(f, out + i, out + i + 7, 0, 1, IN);
    return <span key={i} style={{ display: 'block', overflow: 'hidden', padding: '0.06em 0.05em 0.2em', margin: '-0.06em -0.05em -0.2em' }}><span style={{ display: 'block', transform: `translateY(${(1 - up) * 128 - off * 128}%) rotate(${(1 - up) * 5}deg)`, transformOrigin: '0 100%', visibility: f <= at + i * gap || off >= 1 ? 'hidden' : 'visible' }}>{word}</span></span>;
  })}</div>;
};
export const Tick = ({ size, color = C.ok, width = 2.8 }: { size: number; color?: string; width?: number }) =>
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M4.5 12.5l5 5L19.5 7" /></svg>;

/* ----------------------------------------------------------------------------------------------------------- papers */

export const PAGE = 3508 / 2481, SHEET = '#FFFFFA';
/** A page of the real document, `w` wide. */
export const Page = ({ name, w, style }: { name: string; w: number; style?: CSSProperties }) =>
  <Img src={staticFile(`assets/${name}.png`)} style={{ display: 'block', width: w, height: w * PAGE, background: SHEET, ...style }} />;
/** A part of a page, `x0…y1` as shares of it, shown with the whole page `of` px wide. */
export const cropOf = (of: number, x0: number, y0: number, x1: number, y1: number) => ({ w: (x1 - x0) * of, h: (y1 - y0) * of * PAGE });
export const Crop = ({ name, of, x0, y0, x1, y1, style }: { name: string; of: number; x0: number; y0: number; x1: number; y1: number; style?: CSSProperties }) =>
  <div style={{ position: 'relative', overflow: 'hidden', ...cropSize(of, x0, y0, x1, y1), ...style }}><Img src={staticFile(`assets/${name}.png`)} style={{ position: 'absolute', left: -x0 * of, top: -y0 * of * PAGE, width: of, height: of * PAGE, maxWidth: 'none' }} /></div>;
const cropSize = (...a: Parameters<typeof cropOf>): CSSProperties => { const { w, h } = cropOf(...a); return { width: w, height: h }; };

/** A white card on the warm paper. */
export const card = (r = 28, z = 1): CSSProperties => ({ borderRadius: r, background: C.card, boxShadow: `inset 0 0 0 1px rgba(30,58,95,.07), ${lift(z)}` });
/** A thing centred on a point of the frame. */
export const At = ({ x = 0, y = 0, scale = 1, children }: { x?: number; y?: number; scale?: number; children: ReactNode }) => <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`, whiteSpace: 'nowrap' }}>{children}</div>;
/** The hand: an arrow on a desktop, a finger's touch on a phone, its tip at (0, 0); `press` 0 to 1. */
export const Hand = ({ tall, press }: { tall: boolean; press: number }) => (tall
  ? <div style={{ position: 'absolute', left: -52, top: -52, width: 104, height: 104, borderRadius: 104, background: 'radial-gradient(circle, rgba(37,99,235,.42), rgba(37,99,235,.18) 62%)', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.85), 0 0 0 1.5px rgba(37,99,235,.4)', transform: `scale(${1.2 - 0.25 * press})` }} />
  : <svg width={70} height={70} viewBox="0 0 24 24" style={{ position: 'absolute', left: -12, top: -6, transform: `scale(${1.1 - 0.14 * press})`, transformOrigin: '18% 10%', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.4))' }}><path d="M4 2.200l14.500 11.600-6.400.700 3.700 6.900-2.900 1.500-3.600-7L4.600 20.300z" fill="#fff" stroke="#091422" strokeWidth={1.3} strokeLinejoin="round" /></svg>);
/** A ring of light spreading from a point as something locks. */
export const Ring = ({ at, color, size, x = 0, y = 0 }: { at: number; color: string; size: number; x?: number; y?: number }) => { const { f, w, h } = useShot(), t = go(f, at, at + 26, 0, 1); return f <= at || t >= 1 ? null : <div style={{ position: 'absolute', left: w / 2 + x, top: h / 2 + y, width: size * t, height: size * t, transform: 'translate(-50%, -50%)', borderRadius: '50%', boxShadow: `inset 0 0 0 ${10 * (1 - t) + 1}px rgba(${color},${0.8 * (1 - t)}), 0 0 ${60 * (1 - t)}px rgba(${color},${0.4 * (1 - t)})` }} />; };

/** A glass panel on the dark ground. */
export const glass = (r = 28): CSSProperties => ({ borderRadius: r, background: 'linear-gradient(158deg, rgba(38,68,106,.92) 0%, rgba(20,40,66,.95) 42%, rgba(12,26,45,.97) 100%)', boxShadow: 'inset 0 1px 0 rgba(214,230,250,.28), inset 0 0 0 1px rgba(160,195,235,.14), 0 40px 80px -30px rgba(0,0,0,.6)' });
/** The site's own mark. */
export const Mark = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 32 32" style={{ flex: 'none', display: 'block' }}><rect width="32" height="32" rx="6" fill="#0f766e" /><path d="M10 8h12M10 13h12M10 13c5 0 7 1.5 7 4s-2 4-7 4l8 6" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** A padlock, as an address bar draws it. */
export const Lock = ({ size, color }: { size: number; color: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', display: 'block' }}><rect x="5" y="10.5" width="14" height="10" rx="2.6" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" /></svg>;
/** A fixed fraction for a thing's number: the same scatter in every render. */
export const rand = (n: number, salt = 0) => { const x = Math.sin(n * 127.1 + salt * 311.7 + 11.3) * 43758.5453; return x - Math.floor(x); };
export const num = (n: number) => n.toLocaleString('en-IN');
export { kiran };
