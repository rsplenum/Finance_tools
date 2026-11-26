/**
 * The home's film card lists the film's words (site/src/home/film.json, written by scripts/film1-clip.mjs --site, the
 * run that stops unless every figure on screen agrees with case S's worked test). This holds the list itself: in the
 * film's order, no figure but case S's, never "architect" (rule 21), and the ₹ always with its amount (Rahul,
 * 23-11-2026). The figures' second computation is in docs/rows/FILM1.md and tests/dscr-plan.test.ts.
 */
import { describe, it, expect } from 'vitest';
import film from '../site/src/home/film.json';

// Case S (tests/dscr-plan.test.ts) as the film was RECORDED (23-11-2026, before D-POL-25): typed ₹4.5 lakh profit and a
// ₹12 lakh loan; ₹9.56 lakh it can carry, and ₹12.52 lakh over 7 years 7 months. The words are the video's transcript, so
// they change only with it: FILM1c's retake brings both to ₹9.11 lakh, 8 years and ₹12.26 lakh (worked twice), and
// TWIN2 then takes these figures from the engine.
const CASE_S = ['₹4.5 lakh', '₹12 lakh', '₹9.56 lakh', '₹12.52 lakh'];

describe("the home film's words", () => {
  const text = film.lines.map((l) => `${l.text} ${'sub' in l ? l.sub : ''}`);

  it('opens on the title at 0 s and runs in order inside the film', () => {
    expect(film.lines[0]).toMatchObject({ at: 0, text: 'A new firm needs a ₹12 lakh loan. Can its profit repay it?' });
    for (let i = 1; i < film.lines.length; i++) expect(film.lines[i].at).toBeGreaterThan(film.lines[i - 1].at);
    expect(film.lines.at(-1)!.at).toBeLessThan(film.seconds);
    expect(film.lines.at(-1)!.text).toBe('Loan papers, worked out.');
  });

  it("says no sum but case S's, each ₹ with its amount", () => {
    const sums = text.flatMap((t) => t.match(/₹[\d.,]+ lakh/g) ?? []);
    expect(new Set(sums)).toEqual(new Set(CASE_S));
    for (const t of text) expect(t.replace(/₹[\d.,]+ lakh/g, '')).not.toMatch(/₹/);
  });

  it('never says "architect" (rule 21)', () => {
    for (const t of text) expect(t).not.toMatch(/architect/i);
  });
});
