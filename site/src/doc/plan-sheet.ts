/**
 * A plan of rooms on paper (PLAN1, Rahul 14-12-2026: "put it on Your estimate and in the PDF"): each floor's marks as the
 * page draws them (site/src/estimate/drawing.ts, in metres, y down), at a scale of the paper's, with what the PDF, the Word
 * copy and the Excel copy share to draw them: the paper's ink for each mark, an SVG path as straight lines and curves, and
 * a floor as DrawingML shapes. Pure: no DOM, no figure worked out (the rooms' sides are written by the drawing).
 */
import { textWidth, pt, type Font } from './face';
import { glanceMarks, type Glance, type Tone } from './glance';

/** A mark of a floor, the same shape as drawing.ts's Mark: a size in metres, its paint by name. */
export type PlanMark =
  | { t: 'rect'; x: number; y: number; w: number; h: number; c: string }
  | { t: 'path'; d: string; c: string }
  | { t: 'circle'; x: number; y: number; r: number; c: string }
  | { t: 'text'; x: number; y: number; s: number; text: string; c: string; a?: 'start' | 'middle' | 'end'; b?: boolean };
/** One floor: its name (none for a home of one floor), its size in metres, the points a metre takes on the paper, its marks,
 * and what it shows in words. */
export interface PlanFloor { name: string; w: number; h: number; px: number; marks: PlanMark[]; label: string }
/** The floors at one scale, 1 to `scale` on A4 (100 for 1:100), and the rules the rooms could not keep, in plain words (a
 * room tinted on the plan is one of them); `part`, the work's rooms where the rest of the home is drawn faint (a renovated
 * kitchen: "The kitchen"). */
export interface PlanSheet { scale: number; floors: PlanFloor[]; rules: string[]; part?: string }

/** The points a metre takes at 1 to `scale`: a metre is 1000 / scale millimetres, a millimetre 72 / 25.4 points. */
export const pointsPerMetre = (scale: number) => (1000 / scale) * (72 / 25.4);

// ---- Ink ----

/** How a mark prints: fill and stroke as RRGGBB, the stroke's width and dashes in points. */
export interface Ink { fill?: string; stroke?: string; width?: number; dash?: [number, number]; square?: boolean }
const PALE = new Set(['passage', 'balcony', 'stair', 'lift']);
export const INK_TEXT = '1A1A1A', INK_MUTED = '525252';

/** The paper's greys for the page's paints (sketch.tsx): rooms a light grey, the passage, balcony and stair lighter, a room
 * not in the work near white, a room a rule is broken for a red tint; walls black, the doors' swings and treads grey. */
export function inkOf(c: string): Ink {
  if (c.startsWith('room-')) {
    const k = c.slice(5);
    return { fill: k === 'bad' ? 'F6D5D1' : PALE.has(k) ? 'F0F0F0' : 'E2E2E2' };
  }
  switch (c) {
    case 'wall': return { stroke: INK_TEXT, width: 1.5, square: true };
    case 'line': return { stroke: INK_MUTED, width: 0.6 };
    case 'faint': return { stroke: '6B6B6B', width: 0.45 };
    case 'below': return { stroke: INK_MUTED, width: 0.7, dash: [5, 3] };
    case 'bad': case 'dash': return { stroke: 'B42D20', width: 0.9, dash: [4, 2.5] };
    case 'win': case 'shaft': return { fill: 'FFFFFF', stroke: INK_TEXT, width: 0.6 };
    case 'dot': case 'entry': return { fill: INK_TEXT };
    case 'pave': return { fill: 'EDEDED' };
    case 'old': return { fill: 'F8F8F8' };
    case 'muted': return { fill: INK_MUTED };
    case 'warn': return { fill: 'B42D20' };
    default: return { fill: INK_TEXT };
  }
}

// ---- Paths ----

/** A path's pieces in absolute points: moves, straight lines, cubic curves and closes. */
export type Seg = { k: 'M'; x: number; y: number } | { k: 'L'; x: number; y: number } | { k: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number } | { k: 'Z' };

/** An SVG path (M, L, H, V, A and Z, either case) as moves, lines and cubic curves, an arc cut into quarter turns at most. */
export function segments(d: string): Seg[] {
  const out: Seg[] = [], tokens = d.match(/[MLHVAZmlhvaz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { out.push({ k: 'Z' }); x = sx; y = sy; continue; }
    if (C === 'M' || C === 'L') {
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0);
      out.push({ k: C, x: nx, y: ny });
      if (C === 'M') { sx = nx; sy = ny; cmd = rel ? 'l' : 'L'; }
      x = nx; y = ny;
    } else if (C === 'H') { x = num() + (rel ? x : 0); out.push({ k: 'L', x, y }); }
    else if (C === 'V') { y = num() + (rel ? y : 0); out.push({ k: 'L', x, y }); }
    else if (C === 'A') {
      const rx = num(), ry = num(), phi = num(), fa = num(), fs = num(), nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0);
      out.push(...arc(x, y, rx, ry, phi, fa !== 0, fs !== 0, nx, ny));
      x = nx; y = ny;
    } else i++;
  }
  return out;
}

/** An SVG arc as cubic curves (the SVG spec's appendix on arcs, F.6.5), each a quarter turn at most. */
function arc(x1: number, y1: number, rx: number, ry: number, deg: number, large: boolean, sweep: boolean, x2: number, y2: number): Seg[] {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [{ k: 'L', x: x2, y: y2 }];
  const phi = (deg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = cos * dx + sin * dy, yp = -sin * dx + cos * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp, den = rx * rx * yp * yp + ry * ry * xp * xp;
  const co = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den)), cxp = (co * rx * yp) / ry, cyp = (-co * ry * xp) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9)), step = dt / n, k = (4 / 3) * Math.tan(step / 4);
  const P = (t: number) => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
  const D = (t: number) => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
  return Array.from({ length: n }, (_, j): Seg => {
    const a = t1 + j * step, b = a + step, [ax, ay] = P(a), [bx, by] = P(b), [dax, day] = D(a), [dbx, dby] = D(b);
    return { k: 'C', x1: ax + k * dax, y1: ay + k * day, x2: bx - k * dbx, y2: by - k * dby, x: j === n - 1 ? x2 : bx, y: j === n - 1 ? y2 : by };
  });
}

/** A circle as four quarter curves, from its right going round. */
export function circleSegs(cx: number, cy: number, r: number): Seg[] {
  const k = 0.5523 * r;
  return [{ k: 'M', x: cx + r, y: cy }, { k: 'C', x1: cx + r, y1: cy + k, x2: cx + k, y2: cy + r, x: cx, y: cy + r },
    { k: 'C', x1: cx - k, y1: cy + r, x2: cx - r, y2: cy + k, x: cx - r, y: cy }, { k: 'C', x1: cx - r, y1: cy - k, x2: cx - k, y2: cy - r, x: cx, y: cy - r },
    { k: 'C', x1: cx + k, y1: cy - r, x2: cx + r, y2: cy - k, x: cx + r, y: cy }, { k: 'Z' }];
}

/** A mark's outline as pieces in points, y down from the floor's top left; none for text. */
export function marksSegs(m: PlanMark, px: number): Seg[] {
  if (m.t === 'rect') { const x = m.x * px, y = m.y * px, w = m.w * px, h = m.h * px; return [{ k: 'M', x, y }, { k: 'L', x: x + w, y }, { k: 'L', x: x + w, y: y + h }, { k: 'L', x, y: y + h }, { k: 'Z' }]; }
  if (m.t === 'circle') return circleSegs(m.x * px, m.y * px, m.r * px);
  if (m.t === 'path') return segments(m.d).map((s) => (s.k === 'Z' ? s : s.k === 'C' ? { k: 'C', x1: s.x1 * px, y1: s.y1 * px, x2: s.x2 * px, y2: s.y2 * px, x: s.x * px, y: s.y * px } : { k: s.k, x: s.x * px, y: s.y * px }));
  return [];
}

// ---- Text ----

/** A label as the paper sets it: its size in points (never under the papers' 10), its weight, its left edge and baseline. */
export function textAt(m: Extract<PlanMark, { t: 'text' }>, px: number): { size: number; font: Font; x: number; y: number; w: number } {
  const size = pt(m.s * px), font: Font = m.b ? 'B' : 'R', w = textWidth(m.text, font, size);
  return { size, font, w, x: m.x * px - (m.a === 'middle' ? w / 2 : m.a === 'end' ? w : 0), y: m.y * px };
}

// ---- DrawingML (the Word and Excel copies) ----

const EMU = 12700, e = (p: number) => Math.round(p * EMU);
const xmlText = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A floor's shapes for a DrawingML group, in EMU from the floor's top left: each outline mark's shape properties, and each
 * label's box and words, for the copy to wrap in its own kind of shape and text. */
export interface PlanShapes {
  w: number; h: number;
  shapes: { name: string; spPr: string }[];
  texts: { name: string; x: number; y: number; w: number; h: number; text: string; size: number; bold: boolean; color: string; align: 'l' | 'ctr' | 'r' }[];
}
export function planShapes(f: PlanFloor): PlanShapes {
  const shapes: PlanShapes['shapes'] = [], texts: PlanShapes['texts'] = [];
  const fillOf = (c?: string) => (c ? `<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>` : '<a:noFill/>');
  f.marks.forEach((m, i) => {
    if (m.t === 'text') {
      const t = textAt(m, f.px), ink = inkOf(m.c), pad = 2;
      // The box a little wider than the words, its top so that the line's baseline falls where the page puts it.
      texts.push({ name: `Label ${i + 1}`, x: e(t.x - pad), y: e(t.y - t.size * 0.95), w: e(t.w + 2 * pad), h: e(t.size * 1.25), text: m.text, size: t.size, bold: t.font === 'B', color: ink.fill ?? INK_TEXT,
        align: m.a === 'middle' ? 'ctr' : m.a === 'end' ? 'r' : 'l' });
      return;
    }
    const segs = marksSegs(m, f.px), xs: number[] = [], ys: number[] = [];
    for (const s of segs) if (s.k !== 'Z') { xs.push(s.x); ys.push(s.y); if (s.k === 'C') { xs.push(s.x1, s.x2); ys.push(s.y1, s.y2); } }
    if (!xs.length) return;
    const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(1, e(Math.max(...xs) - x0)), H = Math.max(1, e(Math.max(...ys) - y0));
    const P = (x: number, y: number) => `<a:pt x="${e(x - x0)}" y="${e(y - y0)}"/>`, ink = inkOf(m.c);
    const body = segs.map((s) => (s.k === 'Z' ? '<a:close/>' : s.k === 'M' ? `<a:moveTo>${P(s.x, s.y)}</a:moveTo>` : s.k === 'L' ? `<a:lnTo>${P(s.x, s.y)}</a:lnTo>` : `<a:cubicBezTo>${P(s.x1, s.y1)}${P(s.x2, s.y2)}${P(s.x, s.y)}</a:cubicBezTo>`)).join('');
    const line = ink.stroke ? `<a:ln w="${e(ink.width ?? 0.5)}"${ink.square ? ' cap="sq"' : ''}><a:solidFill><a:srgbClr val="${ink.stroke}"/></a:solidFill>${ink.dash ? `<a:custDash><a:ds d="${Math.round((ink.dash[0] / (ink.width ?? 1)) * 100000)}" sp="${Math.round((ink.dash[1] / (ink.width ?? 1)) * 100000)}"/></a:custDash>` : ''}</a:ln>` : '<a:ln><a:noFill/></a:ln>';
    shapes.push({ name: `Mark ${i + 1}`, spPr: `<a:xfrm><a:off x="${e(x0)}" y="${e(y0)}"/><a:ext cx="${W}" cy="${H}"/></a:xfrm>`
      + `<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${W}" h="${H}"${ink.fill ? '' : ' fill="none"'}>${body}</a:path></a:pathLst></a:custGeom>`
      + fillOf(ink.fill) + line });
  });
  return { w: e(f.w * f.px), h: e(f.h * f.px), shapes, texts };
}
/** The glance's tones as the Word and Excel copies colour them: the PDF's own (layout.ts `FILL`). */
const TONE: Record<Tone, string> = { ink: '203C50', muted: '6F8798', navy: '203C50', marigold: '6F8798', g1: 'D4D6D9', g2: 'ABB5BA', g3: '85949C', g4: '576E7A', paper: 'FFFEFA', tint: 'F6ECE7', warn: 'A86B50', bad: '8F5640', rule: '6F8798' };
/** At a glance's charts as shapes (UX-96.3): the very marks the page and the PDF draw (glance.ts), so all four show one drawing. */
export function glanceShapes(g: Glance, width: number): PlanShapes {
  const { h, marks } = glanceMarks(g, width), shapes: PlanShapes['shapes'] = [], texts: PlanShapes['texts'] = [];
  const at = (x: number, y: number, w: number, k: number) => `<a:xfrm><a:off x="${e(x)}" y="${e(y)}"/><a:ext cx="${e(w)}" cy="${e(k)}"/></a:xfrm>`;
  const ink = (t: Tone) => `<a:solidFill><a:srgbClr val="${TONE[t]}"/></a:solidFill>`;
  marks.forEach((m, i) => {
    if (m.k === 'text') {
      // A label from the left keeps a fifth of its width spare: a reader without the paper's font draws it wider, and a tight box cuts its last word.
      const font: Font = m.bold ? 'B' : 'R', own = textWidth(m.s, font, m.size), w = Math.min(own * (m.anchor ? 1 : 1.2) + 4, m.anchor ? Infinity : Math.max(own + 4, width - m.x)), x = m.x - (m.anchor === 'middle' ? w / 2 : m.anchor === 'end' ? w : 0);
      texts.push({ name: `Label ${i + 1}`, x: e(x), y: e(m.y - m.size * 0.95), w: e(w), h: e(m.size * 1.25), text: m.s, size: m.size, bold: !!m.bold, color: TONE[m.tone], align: m.anchor === 'middle' ? 'ctr' : m.anchor === 'end' ? 'r' : 'l' });
    } else if (m.k === 'rect') shapes.push({ name: `Mark ${i + 1}`, spPr: `${at(m.x, m.y, m.w, m.h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${ink(m.tone)}<a:ln><a:noFill/></a:ln>` });
    else shapes.push({ name: `Mark ${i + 1}`, spPr: `${at(Math.min(m.x1, m.x2), Math.min(m.y1, m.y2), Math.abs(m.x2 - m.x1), Math.abs(m.y2 - m.y1))}<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${e(m.w)}">${ink(m.tone)}</a:ln>` });
  });
  return { w: e(width), h: e(h), shapes, texts };
}
export { xmlText };
