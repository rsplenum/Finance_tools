/**
 * The geometry of a picture of rupees, pure: one rupee scale for every strip in it (rule 6), segments laid end to end
 * with 2 px gaps, labels placed on a line beside their lane. The screen's SVG and the PDF both draw from `stripRects`.
 * Positions are scaled from the engine's figures; no position is ever printed as a figure.
 */
export type SegKind = 'cash' | 'spill' | 'pay' | 'cushion' | 'keep' | 'running' | 'emi' | 'left' | 'over';
export interface Seg { kind: SegKind; from: number; to: number }
export interface LaneSpec { segs: Seg[]; text: string; right?: { text: string; tone: 'red' | 'ink' } }
export interface StripSpec { lanes: LaneSpec[]; notch?: { at: number; label: string } }

export interface Rect { kind: SegKind; x: number; w: number }
export interface LaneRects { y: number; textY: number; rects: Rect[]; text: string; right?: { text: string; tone: 'red' | 'ink'; x: number } }
export interface StripRects { height: number; lanes: LaneRects[]; notch?: { x: number; label: string; y0: number; y1: number } }

export const LANE = { text: 20, bar: 22, gap: 12 } as const;
const GAP = 2;

/** The largest rupee figure any strip in the picture reaches: the shared scale's end. */
export const scaleEnd = (specs: StripSpec[]) => Math.max(1, ...specs.flatMap((s) => [...s.lanes.flatMap((l) => l.segs.map((g) => g.to)), s.notch?.at ?? 0]));

/** Each strip's rectangles at this width, all on one scale. */
export function stripRects(specs: StripSpec[], width: number): StripRects[] {
  const k = width / scaleEnd(specs);
  return specs.map((s) => {
    let y = 0;
    const lanes = s.lanes.map((l) => {
      const textY = y + 15, barY = y + LANE.text;
      const segs = l.segs.filter((g) => g.to > g.from);
      const rects = segs.map((g, i) => {
        const x0 = g.from * k + (i > 0 && segs[i - 1].to === g.from ? GAP / 2 : 0);
        const x1 = g.to * k - (i < segs.length - 1 && segs[i + 1].from === g.to ? GAP / 2 : 0);
        return { kind: g.kind, x: x0, w: Math.max(1, x1 - x0) };
      });
      y = barY + LANE.bar + LANE.gap;
      return { y: barY, textY, rects, text: l.text, ...(l.right ? { right: { ...l.right, x: width } } : {}) };
    });
    const height = y - LANE.gap;
    return { height, lanes, ...(s.notch ? { notch: { x: s.notch.at * k, label: s.notch.label, y0: LANE.text - 4, y1: height + 4 } } : {}) };
  });
}
