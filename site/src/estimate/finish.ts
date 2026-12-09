/* A floor's finish read from its item's name: no engine import, so the level boxes' pictures (glyphs.tsx) load with
 * the page's first script (GOTCHAS, the estimate's working loads late). */
/**
 * How a room's floor is drawn in colour, from the finish the estimate prices for it: its tiles or slabs to scale (the size
 * in the item's name), a wooden or vinyl floor's boards, a stone's veins, or plain where the name gives no size.
 */
export type Finish = { t: 'tile'; a: number; b: number } | { t: 'board' } | { t: 'stone' } | { t: 'plain' };
export function finishOf(name: string): Finish {
  const m = /(\d{3,4})\s*[×x]\s*(\d{3,4})\s*mm/.exec(name);
  if (m) return { t: 'tile', a: +m[1] / 1000, b: +m[2] / 1000 };
  if (/wood|laminate|\bSPC\b|\bLVT\b|\bWPC\b|vinyl plank/i.test(name)) return { t: 'board' };
  if (/marble|granite|kota|stone|terrazzo/i.test(name)) return { t: 'stone' };
  return { t: 'plain' };
}
