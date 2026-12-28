/**
 * A picture the PDF draws, as SVG (UX-100): the operators `layout.ts` wrote for it, read back into paths and words in
 * the page's own points, y turned down. The screen shows the PDF's own chart, never a second drawing of it; only the
 * colours are named here, so the page's theme can fill them. Pure: no DOM, no figure.
 */
import type { Art } from './frag';
import { PAGE_H, PAGE_W } from './layout';

/** What a colour of the paper is on the screen: the ink, the grey, the terracotta of a shortfall, the paper itself; an ink
 *  mixed into the paper by so many parts in a hundred; or a colour of the drawing's own (a firm's, a trade's). */
export type Paint = 'ink' | 'muted' | 'short' | 'bad' | 'tint' | 'paper' | 'marigold' | `g${number}` | `#${string}`;
export interface Shape { k: 'path'; d: string; fill?: Paint; stroke?: Paint; w: number; dash?: string; cap?: 'round' | 'square'; join?: 'round'; clip?: number }
export interface Word { k: 'text'; x: number; y: number; t: string; bold: boolean; serif: boolean; size: number; fill: Paint; end: boolean; spacing: number; halo: boolean }
export interface Drawn { w: number; h: number; items: (Shape | Word)[]; clips: { d: string; clip?: number }[] }

const KNOWN: [number, number, number, Paint][] = [
  [0x20, 0x3c, 0x50, 'ink'], [0x6f, 0x87, 0x98, 'muted'], [0xa8, 0x6b, 0x50, 'short'], [0x8f, 0x56, 0x40, 'bad'], [0xf6, 0xec, 0xe7, 'tint'],
  [0xff, 0xfe, 0xfa, 'paper'], [0xff, 0xff, 0xff, 'paper'], [217, 158, 51, 'marigold'], [26, 26, 26, 'ink'],
];
/** The paper's colour, 0 to 1 a channel, by its name on the screen; `own` keeps the colour the paper prints. */
export function paintOf(c: number[], own = false): Paint {
  const [r, g, b] = (c.length === 1 ? [c[0], c[0], c[0]] : c).map((x) => Math.round(x * 255));
  if (own) return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  const near = KNOWN.find((k) => Math.abs(k[0] - r) + Math.abs(k[1] - g) + Math.abs(k[2] - b) < 8);
  if (near) return near[3];
  const mean = (r + g + b) / 765, spread = Math.max(r, g, b) - Math.min(r, g, b);
  // A quiet blue-grey is the ink thinned; the ink itself has a mean of 0.23.
  if (spread < 40) return `g${Math.max(3, Math.min(100, Math.round(((1 - mean) / 0.77) * 100)))}`;
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

interface State { fill: Paint; stroke: Paint; w: number; dash?: string; cap?: Shape['cap']; join?: Shape['join']; clip?: number }
const say = (x: number) => String(Math.round(x * 100) / 100);

/** The picture's paths and words, in the order the PDF paints them. */
export function drawnOf(f: Art): Drawn {
  const y0 = f.leaf ? PAGE_H : f.top, x0 = f.leaf ? 0 : f.x, box = f.leaf ? { w: PAGE_W, h: PAGE_H } : { w: f.w, h: Math.max(1, f.top - f.foot) };
  const items: Drawn['items'] = [], clips: Drawn['clips'] = [], words = new Map(f.marks.map((m) => [m.at, m]));
  // A colour cover is a finished picture: its colours stand in either theme. Read by the theme, a trade's ivory near the
  // paper's warning tint turned dark brown under dark brown words (UX-104.3).
  const own = f.block.kind === 'cover' && f.block.art?.style === 'colour', paint1 = (c: number[]) => paintOf(c, own);
  let st: State = { fill: 'ink', stroke: 'ink', w: 1 };
  const held: State[] = [], X = (x: string) => say(+x - x0), Y = (y: string) => say(y0 - +y);
  for (let i = f.from; i < f.to; i++) {
    const m = words.get(i), op = f.ops[i];
    if (m) {
      const c = m.color.split(' ').slice(0, -1).map(Number);
      items.push({ k: 'text', x: m.x - x0, y: y0 - m.y, t: m.t, bold: m.font === 'B', serif: m.font === 'S', size: m.size, fill: paint1(c), end: m.end, spacing: m.spacing, halo: !!m.halo });
      continue;
    }
    if (/\bBT\b/.test(op)) continue;
    let args: string[] = [], d = '', cut = false;
    const paint = (fill: boolean, line: boolean) => {
      if (d) items.push({ k: 'path', d, w: st.w, ...(fill ? { fill: st.fill } : {}), ...(line ? { stroke: st.stroke, ...(st.dash ? { dash: st.dash } : {}), ...(st.cap ? { cap: st.cap } : {}), ...(st.join ? { join: st.join } : {}) } : {}), ...(st.clip !== undefined ? { clip: st.clip } : {}) });
      d = '';
    };
    // `W n`: the path before it cuts what follows, until its `Q`.
    const clipHere = () => { clips.push({ d, ...(st.clip !== undefined ? { clip: st.clip } : {}) }); st = { ...st, clip: clips.length - 1 }; d = ''; cut = false; };
    const set = (part: Partial<State>) => { st = { ...st, ...part }; };
    for (const t of op.replace(/[[\]]/g, ' $& ').split(/\s+/)) {
      if (!t) continue;
      if (/^[-\d.[\]]/.test(t)) { args.push(t); continue; }
      switch (t) {
        case 'q': held.push(st); break;
        case 'Q': st = held.pop() ?? st; break;
        case 'rg': case 'g': set({ fill: paint1(args.map(Number)) }); break;
        case 'RG': case 'G': set({ stroke: paint1(args.map(Number)) }); break;
        case 'w': set({ w: +args[0] }); break;
        case 'J': set({ cap: args[0] === '1' ? 'round' : args[0] === '2' ? 'square' : undefined }); break;
        case 'j': set({ join: args[0] === '1' ? 'round' : undefined }); break;
        case 'd': set({ dash: args.slice(args.indexOf('[') + 1, args.indexOf(']')).join(' ') || undefined }); break;
        case 're': { const [x, y, w, h] = args; d += `M${X(x)} ${Y(String(+y + +h))}h${say(+w)}v${say(+h)}h${say(-w)}z`; break; }
        case 'm': d += `M${X(args[0])} ${Y(args[1])}`; break;
        case 'l': d += `L${X(args[0])} ${Y(args[1])}`; break;
        case 'c': d += `C${X(args[0])} ${Y(args[1])} ${X(args[2])} ${Y(args[3])} ${X(args[4])} ${Y(args[5])}`; break;
        case 'h': d += 'z'; break;
        case 'W': cut = true; break;
        case 'n': if (cut) clipHere(); else d = ''; break;
        case 'f': paint(true, false); break;
        case 'S': paint(false, true); break;
        case 'B': paint(true, true); break;
        // An operator this reader does not know would be a mark missing from the screen: a test draws every paper.
        default: throw new Error(`An operator the screen cannot draw: ${t}`);
      }
      args = [];
    }
  }
  return { ...box, items, clips };
}
