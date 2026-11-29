/**
 * The home's film card lists the film's words (site/src/home/film.json, written by scripts/film1-clip.mjs --site, the
 * run that stops unless every figure on screen agrees with the map). This holds the list itself: in the film's order, no
 * sum but case S's, never "architect" (rule 21), the ₹ always with its amount (Rahul, 23-11-2026), the question count
 * the plan walk asks, and the close naming the site, its launch tools with the projections (D-UX-399), never "soon", and its address (F-1 points 2 and 4). Every
 * figure comes from the map (docs/twins.json, held to the engine by tests/map.test.ts), so none is typed here; the second
 * computation of each is in docs/rows/FILM1.md.
 */
import { describe, it, expect } from 'vitest';
import film from '../site/src/home/film.json';
import { LAUNCH, SITE_NAME } from '../site/src/site';
import { PLAN_WALK } from '../site/src/dscr/worked';
// @ts-expect-error plain JavaScript, no types
import { say } from '../scripts/figures.mjs';

// Case S as typed (₹4.5 lakh profit, a ₹12 lakh loan) and as the engine answers it: the loan it carries over 5 years,
// and over the 8 years that pass (D-POL-25).
const CASE_S = ['₹4.5 lakh', '₹12 lakh', `₹${say('case-s.carries', 'lakh')} lakh`, `₹${say('case-s.longer-carries', 'lakh')} lakh`];
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

describe("the home film's words", () => {
  const text = film.lines.map((l) => `${l.text} ${'sub' in l ? l.sub : ''}`);

  it('opens on the title at 0 s and runs in order inside the film', () => {
    expect(film.lines[0]).toMatchObject({ at: 0, text: 'A new firm needs a ₹12 lakh loan. Can its profit repay it?' });
    for (let i = 1; i < film.lines.length; i++) expect(film.lines[i].at).toBeGreaterThan(film.lines[i - 1].at);
    expect(film.lines.at(-1)!.at).toBeLessThan(film.seconds);
  });

  it("says no sum but case S's, each ₹ with its amount", () => {
    const sums = text.flatMap((t) => t.match(/₹[\d.,]+ lakh/g) ?? []);
    expect(new Set(sums)).toEqual(new Set(CASE_S));
    for (const t of text) expect(t.replace(/₹[\d.,]+ lakh/g, '')).not.toMatch(/₹/);
  });

  it("quotes case S's ratios and years as the engine gives them (D-POL-25)", () => {
    const all = text.join(' ');
    expect(all).toContain(say('case-s.longer', 'years'));
    for (const id of ['case-s.longer-lowest', 'case-s.longer-average']) expect(all).toContain(say(id, 'ratio'));
  });

  it('counts the questions the plan walk asks (F-1 point 4)', () => {
    expect(text.join(' ')).toContain(`It answers ${NUMBERS[PLAN_WALK.length]} plain questions.`);
  });

  it('closes on the site, its seven tools and its address, none "soon" (F-1 point 2, D-UX-399)', () => {
    const last = film.lines.at(-1)!;
    expect(last.text).toBe(`${SITE_NAME}. Loan papers, worked out.`);
    const sub = 'sub' in last ? String(last.sub) : '';
    expect(LAUNCH).toHaveLength(7);
    expect(sub).not.toMatch(/soon/i);
    for (const t of LAUNCH) expect(sub).toContain(t.short ?? t.name);
    expect(sub).toMatch(/arthaganit\.com$/);
  });

  it('never says "architect" (rule 21)', () => {
    for (const t of text) expect(t).not.toMatch(/architect/i);
  });
});
