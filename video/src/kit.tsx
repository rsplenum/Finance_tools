import { loadFont, getInfo } from '@remotion/google-fonts/Inter';
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { Easing, Img, interpolate, spring, staticFile } from 'remotion';
import kiran from './kiran.json';
import { FPS } from './timing';

/** Inter, held back until loaded: Remotion waits for it before the first frame. The rupee sign is in `latin-ext`. */
const SUBSETS = ['latin', 'latin-ext'] as const;
const inter = loadFont('normal', { weights: ['400', '500', '600', '700'], subsets: [...SUBSETS] });
export const FONT = inter.fontFamily, fontReady = inter.waitUntilDone;
const RANGES = Object.entries(getInfo().unicodeRanges).filter(([k]) => (SUBSETS as readonly string[]).includes(k)).flatMap(([, r]) => r.split(',').map((x) => { const [a, b] = x.trim().replace('U+', '').split('-').map((h) => parseInt(h, 16)); return [a, b ?? a]; }));
/** Words on screen, refused when a letter is not in the loaded Inter: a fallback font never shows. */
export const say = (t: string): string => {
  for (const c of t) if (!RANGES.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b)) throw new Error(`"${c}" in "${t}" is not in the loaded Inter`);
  return t;
};

export const C = { paper: '#FAF9F6', card: '#FFFFFF', navy: '#1E3A5F', ink: '#3D4A5C', muted: '#64707F', line: '#DFE1E0', soft: '#EEF0EF', bad: '#A8322A', badGround: '#FBEDEA' };
export const SHADOW = '0 1px 2px rgba(30,58,95,.07), 0 10px 22px -8px rgba(30,58,95,.13), 0 36px 64px -24px rgba(30,58,95,.20)';

export interface Shape { w: number; h: number; tall: boolean }
export const ShapeOf = createContext<Shape & { f: number }>({ w: 1920, h: 1080, tall: false, f: 0 });
/** The shape of the film and the film frame it is on. */
export const useFilm = () => useContext(ShapeOf);

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const OUT = Easing.bezier(0.16, 1, 0.3, 1), BOTH = Easing.bezier(0.65, 0, 0.35, 1), IN = Easing.bezier(0.5, 0, 0.9, 0.4);
/** From a to b between two frames, still before and after. */
export const go = (f: number, [from, to]: readonly [number, number] | readonly number[], a: number, b: number, easing = OUT) => interpolate(f, [from, to], [a, b], { ...clamp, easing });
/** A soft arrival that does not bounce. */
export const arrive = (f: number, from: number, length = 44) => (f <= from ? 0 : spring({ frame: f - from, fps: FPS, config: { damping: 200, mass: 0.9, stiffness: 90 }, durationInFrames: length }));
/** A camera or a part moved through several stops, eased between each two. */
export const path = (f: number, frames: readonly number[], values: readonly number[], easing = BOTH) => {
  for (let i = 0; i < frames.length - 1; i++) if (f < frames[i + 1]) return go(f, [frames[i], frames[i + 1]], values[i], values[i + 1], easing);
  return values[values.length - 1];
};

export const Box = ({ x, y, w, h, style, children }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; children?: ReactNode }) =>
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>;
export const Card = ({ style, ...p }: Parameters<typeof Box>[0]) => <Box {...p} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, boxShadow: SHADOW, ...style }} />;
export const PAGE = 3508 / 2481;
/** A page of the real PDF, `w` wide. */
export const Sheet = ({ name, w, style }: { name: string; w: number; style?: CSSProperties }) =>
  <Img src={staticFile(`assets/${name}.png`)} style={{ display: 'block', width: w, height: w * PAGE, boxShadow: SHADOW, outline: `1px solid ${C.line}`, background: C.card, ...style }} />;
export const Tick = ({ size, color = C.navy }: { size: number; color?: string }) =>
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12.5l5 5L19.5 7" /></svg>;
export const num = (n: number) => n.toLocaleString('en-IN');
export { kiran };
