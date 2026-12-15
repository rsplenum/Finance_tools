/**
 * The plan of the rooms for the papers (PLAN1, Rahul 14-12-2026: "put it on Your estimate and in the PDF"): each floor as
 * the page draws it (drawing.ts), at one scale of the paper's for every floor, the largest of 1:50, 1:100 and 1:200 at
 * which the widest floor fits the A4 page; and the rules the rooms could not keep, as the page says them. Built where
 * the page already holds the layout and the drawing, and handed to planDoc, which imports neither (GOTCHAS: first-load
 * code imports only types). No figure is worked out here: the sides are the estimate's, written as the plan writes them.
 */
import { check, type Layout } from '../../../engine/layout';
import { floorNames, planDrawing, type RoomsPlan } from './drawing';
import { pointsPerMetre, type PlanFloor, type PlanSheet } from '../doc/plan-sheet';
import { BOTTOM, TOP, WIDTH } from '../doc/layout';

/** The scales tried, largest first: the ones plans of homes are drawn at. */
const SCALES = [50, 100, 200];
/** The page's height less the annex's title, its line and a floor's name above the plan. */
const ROOM = TOP - BOTTOM - 90;

/** `part`: the work's rooms in words, when the work is a part of the home ("The kitchen"). */
export function planSheetOf(l: Layout, plan: RoomsPlan, part?: string): PlanSheet {
  const on = new Set(plan.on), bad = check(l, plan.home), names = floorNames(l);
  const at = (scale: number): PlanSheet => {
    const k = pointsPerMetre(scale);
    return {
      scale, rules: bad.map((b) => b.text), ...(part && on.size < plan.home.rooms.length ? { part } : {}),
      floors: Array.from({ length: l.floors }, (_, f): PlanFloor => {
        const d = planDrawing(l, plan.home, on, plan.ft, k * l.frame.w + 24, f, bad);
        return { name: names[f] ?? '', w: d.w, h: d.h, px: d.px, marks: d.marks, label: d.label };
      }),
    };
  };
  for (const scale of SCALES) {
    const s = at(scale);
    if (s.floors.every((f) => Math.abs(f.px - pointsPerMetre(scale)) < 1e-6 && f.w * f.px <= WIDTH && f.h * f.px <= ROOM)) return s;
  }
  return at(SCALES[SCALES.length - 1]);
}
