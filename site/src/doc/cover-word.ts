/**
 * The drawn cover in the Word copy (UX-63 follow-up): the same full-page plan the PDF draws (`coverPlan`, cover-art.ts),
 * as one group of shapes behind the text, anchored to the page's top left corner, A4 wide and high; each line of words a
 * text box without edge where the plan sets it, so the words stay words Word can edit and read aloud.
 *
 * Word has no clipping path, so the clips are worked out here, in geometry: a shape wholly inside its clips keeps its
 * curves; one wholly outside is left out; one across a clip's edge is cut into straight pieces: its fill against the clip
 * as a polygon (Sutherland and Hodgman: the clips that hold fills are rectangles, the page and the cover's regions), its
 * outline as the pieces of line inside the clip (any shape: a face's hatching inside the face). Shapes in a row that share
 * their fill and line go into one shape of many paths, in the order drawn. Pure: text in, text out.
 */
import { ASCENT, type Cmd, type Ink, type Item, type Plan, type WordInk } from './cover-art';
import { PAGE } from './cover-pen';
import { textWidth, type Font } from './face';
import { ARIAL_B, ARIAL_R } from './arial-widths';

const DML = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const WPG = 'http://schemas.microsoft.com/office/word/2010/wordprocessingGroup', WPS = 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape';
const EMU = 12700;
const e = (pt: number) => Math.round(pt * EMU);
/** Inside the group, places in hundredths of a point (the group maps them onto the page): shorter than EMU, as exact. */
const u = (pt: number) => Math.round(pt * 100);
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type P = [number, number];
/** A clip as a polygon, with its bounds; `rect` when it is an upright rectangle (a shape inside its bounds is inside it). */
interface Region { poly: P[]; x0: number; y0: number; x1: number; y1: number; rect: boolean }
/** What the group draws: a path's commands in page points, filled, stroked or both. */
interface Piece { d: Cmd[]; fill?: string; line?: string; w?: number }

/** A path as lists of points: each curve cut into short straight pieces (about 2 points long, 4 to 32 of them). */
export function flatten(d: Cmd[]): { pts: P[]; closed: boolean }[] {
  const out: { pts: P[]; closed: boolean }[] = [];
  let cur: P[] = [];
  const end = (closed: boolean) => { if (cur.length > 1) out.push({ pts: cur, closed }); cur = []; };
  for (const c of d) {
    if (c[0] === 'M') { end(false); cur = [[c[1], c[2]]]; }
    else if (c[0] === 'L') cur.push([c[1], c[2]]);
    else if (c[0] === 'C') {
      const [x0, y0] = cur[cur.length - 1] ?? [c[1], c[2]];
      const len = Math.hypot(c[1] - x0, c[2] - y0) + Math.hypot(c[3] - c[1], c[4] - c[2]) + Math.hypot(c[5] - c[3], c[6] - c[4]);
      const n = Math.max(4, Math.min(32, Math.ceil(len / 2)));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, k = 3 * u * t * t, z = t * t * t;
        cur.push([a * x0 + b * c[1] + k * c[3] + z * c[5], a * y0 + b * c[2] + k * c[4] + z * c[6]]);
      }
    } else { const first = cur[0]; end(true); if (first) cur = [first]; }
  }
  end(false);
  return out;
}

function regionOf(d: Cmd[]): Region {
  const poly = flatten(d).flatMap((s) => s.pts);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  const rect = poly.every(([x, y]) => (Math.abs(x - x0) < 1e-6 || Math.abs(x - x1) < 1e-6) && (Math.abs(y - y0) < 1e-6 || Math.abs(y - y1) < 1e-6));
  return { poly, x0, y0, x1, y1, rect };
}

/** A polygon cut to a convex region (Sutherland and Hodgman), the region's edges taken in either turn. */
function cutFill(poly: P[], r: Region): P[] {
  const c = r.poly, n = c.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const [ax, ay] = c[i], [bx, by] = c[(i + 1) % n]; area += ax * by - bx * ay; }
  const sign = area < 0 ? -1 : 1;
  let out = poly;
  for (let i = 0; i < n && out.length; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % n];
    if (Math.hypot(bx - ax, by - ay) < 1e-9) continue;
    const side = ([x, y]: P) => sign * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}

/** The pieces of a line from `a` to `b` inside a region of any shape (crossings counted even and odd). */
function cutSegment(a: P, b: P, r: Region): [P, P][] {
  const ts = [0, 1], c = r.poly, dx = b[0] - a[0], dy = b[1] - a[1];
  for (let i = 0; i < c.length; i++) {
    const [px, py] = c[i], [qx, qy] = c[(i + 1) % c.length], ex = qx - px, ey = qy - py, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((px - a[0]) * ey - (py - a[1]) * ex) / den, s = ((px - a[0]) * dy - (py - a[1]) * dx) / den;
    if (t > 0 && t < 1 && s >= 0 && s < 1) ts.push(t);
  }
  ts.sort((x, y) => x - y);
  const at = (t: number): P => [a[0] + dx * t, a[1] + dy * t], out: [P, P][] = [];
  for (let i = 0; i + 1 < ts.length; i++) if (ts[i + 1] - ts[i] > 1e-9 && inside(at((ts[i] + ts[i + 1]) / 2), r)) out.push([at(ts[i]), at(ts[i + 1])]);
  return out;
}

function inside([x, y]: P, r: Region): boolean {
  if (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) return false;
  if (r.rect) return true;
  let odd = false;
  for (let i = 0, j = r.poly.length - 1; i < r.poly.length; j = i++) {
    const [xi, yi] = r.poly[i], [xj, yj] = r.poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
  }
  return odd;
}

/** A polyline's pieces inside every region, joined again where one piece starts where the last ended. */
function cutLine(pts: P[], rs: Region[]): P[][] {
  let segs: [P, P][] = [];
  for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i], pts[i + 1]]);
  for (const r of rs) segs = segs.flatMap(([a, b]) => cutSegment(a, b, r));
  const out: P[][] = [];
  for (const [a, b] of segs) {
    const last = out[out.length - 1], tail = last?.[last.length - 1];
    if (tail && Math.abs(tail[0] - a[0]) < 1e-6 && Math.abs(tail[1] - a[1]) < 1e-6) last.push(b); else out.push([a, b]);
  }
  return out;
}

const pathOf = (polys: P[][], closed: boolean): Cmd[] => polys.flatMap((p) => [['M', ...p[0]] as Cmd, ...p.slice(1).map((q) => ['L', ...q] as Cmd), ...(closed ? [['Z'] as Cmd] : [])]);
function boundsOf(d: Cmd[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of d) for (let i = 1; i + 1 < c.length; i += 2) { const x = c[i] as number, y = c[i + 1] as number; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}

/** The plan's drawing as pieces with no clip left: what Word can draw. `ink` turns a token into six hex digits. */
export function pieces(items: Item[], ink: (i: Ink) => string, clips: Region[] = []): Piece[] {
  const out: Piece[] = [];
  for (const it of items) {
    if ('clip' in it) { out.push(...pieces(it.items, ink, [...clips, regionOf(it.clip)])); continue; }
    if (!it.d.length) continue;
    const b = boundsOf(it.d), fill = it.fill && ink(it.fill), line = it.stroke && it.w ? ink(it.stroke) : undefined;
    // A clip that holds the shape whole is no clip; a shape clear of a clip's bounds is not drawn.
    if (clips.some((r) => b.x1 < r.x0 || b.x0 > r.x1 || b.y1 < r.y0 || b.y0 > r.y1)) continue;
    const live = clips.filter((r) => !(r.rect && b.x0 >= r.x0 && b.x1 <= r.x1 && b.y0 >= r.y0 && b.y1 <= r.y1));
    if (!live.length) { out.push({ d: it.d, fill, line, w: line ? it.w : undefined }); continue; }
    const subs = flatten(it.d);
    if (fill) {
      const polys = subs.map((s) => live.reduce((p, r) => (p.length > 2 ? cutFill(p, r) : p), s.pts)).filter((p) => p.length > 2);
      if (polys.length) out.push({ d: pathOf(polys, true), fill });
    }
    if (line) {
      const lines = subs.flatMap((s) => cutLine(s.closed ? [...s.pts, s.pts[0]] : s.pts, live));
      if (lines.length) out.push({ d: pathOf(lines, false), line, w: it.w });
    }
  }
  return out;
}

/** One path in a shape whose top left is (`ox`, `oy`) points and whose size is `w` by `h` EMU. */
function pathXml(p: Piece, ox: number, oy: number, w: number, h: number): string {
  const pt = (x: number, y: number) => `<a:pt x="${u(x - ox)}" y="${u(y - oy)}"/>`;
  const body = p.d.map((c) => (c[0] === 'M' ? `<a:moveTo>${pt(c[1], c[2])}</a:moveTo>` : c[0] === 'L' ? `<a:lnTo>${pt(c[1], c[2])}</a:lnTo>`
    : c[0] === 'C' ? `<a:cubicBezTo>${pt(c[1], c[2])}${pt(c[3], c[4])}${pt(c[5], c[6])}</a:cubicBezTo>` : '<a:close/>')).join('');
  return `<a:path w="${w}" h="${h}"${p.fill ? '' : ' fill="none"'}${p.line ? '' : ' stroke="0"'}>${body}</a:path>`;
}

/** Runs of pieces that share fill and line, each run one shape. */
function shapeXml(run: Piece[], id: number): string {
  const b = run.map((p) => boundsOf(p.d)).reduce((a, x) => ({ x0: Math.min(a.x0, x.x0), y0: Math.min(a.y0, x.y0), x1: Math.max(a.x1, x.x1), y1: Math.max(a.y1, x.y1) }));
  const w = Math.max(1, u(b.x1 - b.x0)), h = Math.max(1, u(b.y1 - b.y0)), { fill, line, w: lw } = run.find((p) => p.fill || p.line) ?? run[0];
  const anyFill = run.some((p) => p.fill), anyLine = run.some((p) => p.line);
  const ln = anyLine && line ? `<a:ln w="${e(lw ?? 0.75)}" cap="rnd"><a:solidFill><a:srgbClr val="${line}"/></a:solidFill><a:round/></a:ln>` : '<a:ln><a:noFill/></a:ln>';
  // spPr in the schema's order: xfrm, the geometry, the fill, the line.
  return `<wps:wsp><wps:cNvPr id="${id}" name="${id}"/><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="${u(b.x0)}" y="${u(b.y0)}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm>`
    + `<a:custGeom><a:pathLst>${run.map((p) => pathXml(p, b.x0, b.y0, w, h)).join('')}</a:pathLst></a:custGeom>`
    + `${anyFill && fill ? `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>` : '<a:noFill/>'}${ln}</wps:spPr><wps:bodyPr/></wps:wsp>`;
}

/** How wide Word sets a line in Arial, in thousandths of the size: a letter past the table at an average letter's width. */
const arial = (t: string, bold: boolean) => [...t].reduce((a, ch) => a + ((bold ? ARIAL_B : ARIAL_R)[(ch.codePointAt(0) ?? 0) - 32] ?? 556), 0);
/** Arial's letters narrowed, in whole per cent, so the line is no wider than the PDF's in Plex: the drawing stops 8 points
 * past each line the PDF sets, and Arial runs a few per cent wider. Never widened. */
export function narrowed(t: string, font: Font): number {
  const plex = textWidth(t, font, 1000), word = arial(t, font === 'B');
  return word > plex ? Math.floor((100 * plex) / word) : 100;
}

/** A line of the cover's words as a text box without edge: its top where the plan sets the line's top, in Arial. */
function wordXml(t: string, x: number, y: number, size: number, font: Font, colour: string, spacing: number, id: number, width: number): string {
  const bold = font === 'B', scale = narrowed(t, font);
  // The line exactly 1.2 times the size, its baseline then about 0.96 of the size down; the box moved so that it falls
  // where the PDF's does (ASCENT of the size under the line's top).
  const lh = size * 1.2, top = y + size * ASCENT - size * 0.96;
  return `<wps:wsp><wps:cNvPr id="${id}" name="Words ${id}"/><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="${u(x)}" y="${u(top)}"/><a:ext cx="${u(width)}" cy="${u(lh)}"/></a:xfrm>`
    + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr>'
    + `<wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.round(lh * 20)}" w:lineRule="exact"/></w:pPr>`
    + `<w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:color w:val="${colour}"/>${spacing ? `<w:spacing w:val="${Math.round(spacing * 20)}"/>` : ''}${scale < 100 ? `<w:w w:val="${scale}"/>` : ''}<w:sz w:val="${Math.round(size * 2)}"/><w:szCs w:val="${Math.round(size * 2)}"/></w:rPr>`
    + `<w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p></w:txbxContent></wps:txbx>`
    + '<wps:bodyPr rot="0" vert="horz" wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" anchorCtr="0"><a:noAutofit/></wps:bodyPr></wps:wsp>';
}

/** The inks as the PDF prints them (layout.ts `art` and `cover`): `navy` is the firm's colour when its look is on. */
export const inkHex = (navy: string) => (i: Ink): string => (i === 'ink' ? '1A1A1A' : i === 'paper' ? 'FFFFFF' : i === 'marigold' ? 'D99E33' : i === 'navy' ? navy : i.slice(1, 7).toUpperCase());
const wordHex = (navy: string) => (i: WordInk): string => (i === 'muted' ? '475569' : i === 'ink' ? '0F172A' : inkHex(navy)(i));

/**
 * The cover as one paragraph holding the drawing anchored behind the text at the page's corner, then a page break.
 * `descr` names the drawing for a reader that cannot see it; `id` is the drawing's own number in the file.
 */
export function coverWord(plan: Plan, navy: string, descr: string, id: number): string {
  const ink = inkHex(navy), words = wordHex(navy);
  const runsOf = (items: Item[]) => {
    const page = [{ clip: [['M', 0, 0], ['L', PAGE.w, 0], ['L', PAGE.w, PAGE.h], ['L', 0, PAGE.h], ['Z']] as Cmd[], items }], runs: Piece[][] = [];
    for (const p of pieces(page, ink)) {
      const last = runs[runs.length - 1]?.[0];
      if (last && last.fill === p.fill && last.line === p.line && last.w === p.w) runs[runs.length - 1].push(p); else runs.push([p]);
    }
    return runs;
  };
  // First an empty frame the size of the page: a reader that sizes a group by what it holds (LibreOffice) then keeps it A4.
  const frame = `<wps:wsp><wps:cNvPr id="1" name="Page"/><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${u(PAGE.w)}" cy="${u(PAGE.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:bodyPr/></wps:wsp>`;
  let k = 1;
  const shapes = frame + runsOf(plan.items).map((r) => shapeXml(r, ++k)).join('');
  const texts = plan.words.map((w) => wordXml(w.t, w.x, w.y, w.size, w.font, words(w.ink), w.spacing ?? 0, ++k, Math.max(20, PAGE.w - w.x))).join('');
  // A line that passes over the name goes over its text boxes; Word cannot draw inside letters, so `through` stays the PDF's and the screen's.
  const over = plan.over ? runsOf(plan.over).map((r) => shapeXml(r, ++k)).join('') : '';
  const W = e(PAGE.w), H = e(PAGE.h);
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1">`
    + '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>'
    + `<wp:extent cx="${W}" cy="${H}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Cover" descr="${esc(descr)}"/><wp:cNvGraphicFramePr/>`
    + `<a:graphic xmlns:a="${DML}"><a:graphicData uri="${WPG}"><wpg:wgp xmlns:wpg="${WPG}" xmlns:wps="${WPS}"><wpg:cNvGrpSpPr/><wpg:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${W}" cy="${H}"/><a:chOff x="0" y="0"/><a:chExt cx="${u(PAGE.w)}" cy="${u(PAGE.h)}"/></a:xfrm></wpg:grpSpPr>`
    + shapes + texts + over + '</wpg:wgp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p>'
    + '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}
