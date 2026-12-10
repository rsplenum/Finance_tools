/**
 * Rahul's repeats that a machine can tell (EL-28, 08-12-2026: "My complaints are same everytime … make it a check so that
 * it doesn't happen again"). Each came back after a rebuild dropped the fix from one component; these hold the shared
 * parts and every new copy of them. Taste stays Rahul's; these are only the points a script can read right from wrong.
 *
 *  1. A date or a month box takes its dashes as the digits come (EL-10 point 1, EL-28 point 5): every box that shows
 *     dd-mm-yyyy or mm-yyyy goes through `dateMask`, and typing 15082026 a key at a time reads 15-08-2026.
 *  2. An action is a button, never an underlined link (UX-20.8, EL-28 point 8): the shared classes for Back, Clear all,
 *     Undo, Remove and Cancel carry no underline, and no other <button> is underlined outside the few inside a sentence.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LINK_BUTTON, dateMask } from '../site/src/fields';
import { MAIN, QUIET } from '../site/src/worked/parts';
import { QUIET_LINK } from '../site/src/eligibility/Sheet';

const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(n) ? [p] : []; });
const SITE = files('site/src');

/** Types `all` a key at a time, as a phone's number pad would. */
const typed = (all: string, form: 'date' | 'month') => [...all].reduce((was, ch) => dateMask(was + ch, was, form), '');

describe('a date takes its dashes by itself', () => {
  it('reads 15082026 typed a key at a time as 15-08-2026, and 042029 as 04-2029', () => {
    expect(typed('15082026', 'date')).toBe('15-08-2026');
    expect(typed('042029', 'month')).toBe('04-2029');
  });
  it('every box that shows dd-mm-yyyy or mm-yyyy puts its dashes in through dateMask', () => {
    const asks = SITE.filter((f) => /placeholder=\{[^}]*'(dd-)?mm-yyyy'/.test(readFileSync(f, 'utf8')));
    expect(asks.length).toBeGreaterThan(0);
    for (const f of asks) expect(readFileSync(f, 'utf8'), f).toMatch(/dateMask\(/);
  });
});

describe('an action is a button, never an underlined link', () => {
  it('the shared second actions carry no underline, and stand as tall as the main one', () => {
    for (const c of [QUIET, QUIET_LINK, LINK_BUTTON]) { expect(c).not.toMatch(/\bunderline(?![-\w])/); expect(c).toMatch(/min-h-11/); expect(c).toMatch(/rounded-full/); }
    expect(MAIN).toMatch(/min-h-11/);
  });
  it('no other button is an underlined link, but for the few inside a sentence or a row of figures', () => {
    // Inside a sentence (F8): a reset in a field's hint, an assumption's own row; a figure that opens its sheet.
    const inSentence = new Set(['site/src/fields.tsx', 'site/src/worked/Assumed.tsx', 'site/src/schedule/RepaySchedule.tsx']);
    const found = SITE.filter((f) => !inSentence.has(f)).flatMap((f) => (readFileSync(f, 'utf8').match(/<button[^>]*class="[^"]*\bunderline(?![-\w])[^"]*"/g) ?? []).map((m) => `${f}: ${m.slice(0, 90)}`));
    expect(found).toEqual([]);
  });
  it('no button wears a class the stylesheet underlines (the answer\'s Undo and its shortest-that-works were, MEND1b)', () => {
    const css = readFileSync('site/src/global.css', 'utf8');
    // A figure that opens its sheet keeps its dotted line (the row of figures above): the report's summary. The benchmarks are pills now (UX-43.5).
    const figures = new Set(['sum-edit']);
    const lined = [...css.matchAll(/\.([\w-]+)\s*\{[^}]*text-decoration:\s*underline/g)].map((m) => m[1]).filter((c) => !figures.has(c));
    const found = SITE.flatMap((f) => lined.filter((c) => new RegExp(`<button[^>]*class=\"[^\"]*\\b${c}\\b`).test(readFileSync(f, 'utf8'))).map((c) => `${f}: .${c}`));
    expect(found).toEqual([]);
  });
});

/**
 * EL-29 (08-12-2026, Rahul: "absolute minimum … we can't hold back important information"): the answer says each thing
 * once and draws no box inside its box. Read from the source, since the parts are drawn only in the browser.
 */
describe('the eligibility answer says it once, one frame deep', () => {
  const wiz = readFileSync('site/src/eligibility/Wizard.tsx', 'utf8'), ways = readFileSync('site/src/eligibility/Ways.tsx', 'utf8');
  const elig = readFileSync('site/src/eligibility/Eligibility.tsx', 'utf8');
  it('the rail and the phone bar do not repeat the figure at the answer, its headline', () => {
    expect(wiz).toMatch(/const shown = cur\.kind === 'answer' \? undefined : figure;/);
    expect(wiz).not.toMatch(/<Rail [^>]*figure=\{figure\}/);
    expect(wiz).not.toMatch(/\{figure \? <b/);
  });
  it('the list of ways shows no total repaid without its unit, and no pairs against one EMI under the picture', () => {
    expect(ways).not.toMatch(/inScale\(r\.repaid/);
    expect(ways).not.toMatch(/function Pairs\b/);
    expect(ways).not.toMatch(/data-testid="elig-picture-vs"/);
  });
  it('the rate card is a section of the answer, not a bordered box inside it', () => {
    expect(elig).toMatch(/data-testid="elig-rate-card"[^>]*class=\{SEC\}|class=\{SEC\}[^>]*data-testid="elig-rate-card"/);
  });
});
