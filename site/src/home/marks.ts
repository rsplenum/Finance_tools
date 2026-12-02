/**
 * Each tool's own mark (HOME4, Rahul, 27-11-2026: "each tool gets its own icon"), drawn here in thin lines on a 24-unit
 * grid, as antigravity.google draws its row of feature icons: one stroke weight, round ends, no fill. Each says what its
 * tool works out, never a brand: the DSCR a gauge of cover, the project report a page with its bars, CMA data the grid of
 * years, the estimate a house with its measure, eligibility a shield with its tick, the schedule a calendar.
 * Drawn on HOME4's floating row and beside each tool's name in its row (both retired by HOME1, whose tiles draw home/tile-icons.ts); always beside the name in words.
 */
export type MarkId = 'dscr' | 'report' | 'cma' | 'estimate' | 'eligibility' | 'schedule';

export const MARKS: Record<MarkId, string> = {
  dscr: '<path d="M3.75 16.5a8.25 8.25 0 0 1 16.5 0"/><path d="M12 8.25v1.5M6.2 10.7l1.05 1.05M17.8 10.7l-1.05 1.05"/><path d="m12 16.5 3.6-4.6"/><circle cx="12" cy="16.5" r="1.1"/><path d="M3.75 20h16.5"/>',
  report: '<path d="M6.25 3.5h7.5l4 4v13h-11.5z"/><path d="M13.5 3.5v4.25h4.25"/><path d="M9.5 17.5v-2.5M12 17.5v-5M14.5 17.5v-3.5"/>',
  cma: '<rect x="3.5" y="5" width="17" height="14" rx="1.75"/><path d="M3.5 9.75h17M3.5 14.25h17M9.25 9.75V19M14.75 9.75V19"/>',
  estimate: '<path d="M4 11.25 12 4.75l8 6.5"/><path d="M6.25 9.5v8.75h11.5V9.5"/><path d="M10.5 18.25v-4.5h3v4.5"/><path d="M4.25 21.25h15.5M4.25 20.25v2M19.75 20.25v2"/>',
  eligibility: '<path d="M12 3.5 18.75 6v5.5c0 4.1-2.85 7.3-6.75 8.9-3.9-1.6-6.75-4.8-6.75-8.9V6z"/><path d="m9 12.1 2.1 2.1 3.9-4.3"/>',
  schedule: '<rect x="4" y="5.5" width="16" height="14.5" rx="1.75"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path stroke-width="2.1" d="M8.25 13.5h.01M12 13.5h.01M15.75 13.5h.01M8.25 16.75h.01M12 16.75h.01"/>',
};

export const markSvg = (id: string, cls: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="${cls}">${MARKS[id as MarkId] ?? ''}</svg>`;
