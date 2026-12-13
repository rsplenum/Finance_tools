/**
 * The slop check (SLOP1, D-TECH-144, ledger UX-50): each rule of scripts/slop.mjs on a page made up for it, so a rule
 * that stops firing, or starts firing on plain words, fails here before it reaches the built site.
 */
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain ES module with no types
import { KNOWN, bundleViolations, slopViolations } from '../scripts/slop.mjs';

const page = (path: string, main: string, head = '<title>Prices</title>') => ({ path, html: `<html><head>${head}</head><body><main id="main">${main}</main></body></html>` });
const run = (path: string, main: string, head?: string): string[] => slopViolations([page(path, main, head)]);

describe('the slop check', () => {
  it('passes plain words', () => {
    expect(run('/about/', '<h1>Loan reports you can check line by line</h1><p>It makes the documents a lender reads. It is used by borrowers, and by the accountants and consultants who prepare documents for them.</p>')).toEqual([]);
  });
  it('finds a stock phrase in the text, and in the title or description', () => {
    expect(run('/x/', '<p>A seamless way to make your papers.</p>')[0]).toMatch(/"seamless" in its text/);
    expect(run('/x/', '<p>Plain.</p>', '<title>Unlock your loan</title>')[0]).toMatch(/"Unlock" in its title or description/);
    // A word that only holds a stock word inside it is not one.
    expect(run('/x/', '<p>The tool is unlocked once you pay.</p>')).toEqual([]);
  });
  it("finds the whole-site review's words: a paper for a document, a fictional case (UXR2, UX-51 C)", () => {
    expect(run('/x/', '<p>Download the paper.</p>')[0]).toMatch(/"paper" in its text/);
    expect(run('/x/', '<p>A fictional snack maker.</p>')[0]).toMatch(/"fictional" in its text/);
    expect(run('/x/', '<p>The borrower’s name, not given yet. It sets the tax. Tap a year to weigh it.</p>')[0]).toMatch(/"not given yet"/);
    // Paper the stuff a box is made of is plain words: the box maker buys kraft paper from the paper dealer.
    expect(run('/x/', '<p>Kraft paper costs more. Reels from two paper dealers. Printing and paper. Trimmings sold as waste paper.</p>')).toEqual([]);
    // A test id that holds the word is not words.
    expect(run('/x/', '<p data-testid="client-papers-none">Download the PDF.</p>')).toEqual([]);
  });
  it('reads the words the tools draw in the browser, from the built scripts (rule 9)', () => {
    const js = (s: string): string[] => bundleViolations([{ file: '_astro/x.js', js: s }]);
    expect(js('const a={paper:"Get the paper",b:"x"};')[0]).toMatch(/"paper" in "Get the paper"/);
    expect(js('t=`Meera Foods, a fictional snack maker`;')[0]).toMatch(/"fictional"/);
    expect(js('f(`All ${n} papers in one zip`)')[0]).toMatch(/"papers"/);
    // Plain words, style classes, test ids, names and code are left alone.
    expect(js('a={x:"Get the statement",c:"paper bg-white p-4 sm:p-6",d:"client-papers-none",e:e.paper,k:"Kraft paper costs more"};')).toEqual([]);
    expect(js('s="&&typeof e.paper==";')).toEqual([]);
  });
  it('finds a comparison with, or a dig at, accountants and consultants (D-BIZ-56)', () => {
    expect(run('/x/', '<p>No need to pay someone and wait days.</p>')[0]).toMatch(/our users/);
    expect(run('/x/', '<p>A fraction of the cost of a consultant.</p>')[0]).toMatch(/our users/);
    expect(run('/x/', '<p>Make it without a CA.</p>')[0]).toMatch(/our users/);
    expect(run('/pricing/', '<p>Accountants and CA firms use it too.</p>').join()).toMatch(/Prices never compares/);
    expect(run('/about/', '<p>Accountants and CA firms use it too.</p>')).toEqual([]);
  });
  it('finds formula headings', () => {
    expect(run('/x/', '<h2>What it is</h2><h2>How it works</h2><h2>Why it matters</h2>')[0]).toMatch(/3 headings open/);
    expect(run('/x/', '<h2>What it is</h2><h2>How it works</h2>')).toEqual([]);
    // A question is a step of a conversation, not the formula.
    expect(run('/x/', '<h2>What is the loan for?</h2><h2>How long is it?</h2><h2>Who borrows?</h2>')).toEqual([]);
    expect(run('/x/', '<h2>Figures, never guesses</h2>')[0]).toMatch(/built "X, never Y"/);
    expect(run('/x/', '<h2>A tool, not a consultant</h2>')[0]).toMatch(/built "X, never Y"/);
  });
  it('finds a sentence said twice, on a page of prose only', () => {
    const twice = '<p>Your figures stay in your browser always.</p><p>Your figures stay in your browser always.</p>';
    expect(run('/x/', twice)[0]).toMatch(/twice/);
    expect(run('/x/', twice + '<input name="a">')).toEqual([]);
    expect(run('/samples/dscr/', twice)).toEqual([]);
  });
  it('finds a list whose rows all end alike', () => {
    const li = (s: string) => `<li>${s}</li>`;
    expect(run('/x/', `<ul>${['Rate, until you change it', 'Tenure, until you change it', 'Tax, until you change it', 'Growth, until you change it'].map(li).join('')}</ul>`)[0]).toMatch(/4 rows all ending "you change it"/);
    expect(run('/x/', `<ul>${['Rate, until you change it', 'Tenure, until you change it', 'Tax, until you change it'].map(li).join('')}</ul>`)).toEqual([]);
  });
  it('finds a paragraph over 120 words', () => {
    expect(run('/x/', `<p>${'word '.repeat(121)}</p>`)[0]).toMatch(/paragraph of 121 words/);
    expect(run('/x/', `<p>${'word '.repeat(120)}</p>`)).toEqual([]);
  });
  it('finds "Rs." before a figure', () => {
    expect(run('/x/', '<p>The DSCR statement, Rs. 199.</p>')[0]).toMatch(/write ₹/);
    expect(run('/x/', '<p>The DSCR statement, ₹199.</p>')).toEqual([]);
  });
  it('keeps the legal template on the legal pages', () => {
    expect(run('/pricing/', '<p>Arthaganit · Policies</p><p>Last changed 1 December 2026</p>')).toHaveLength(2);
    expect(run('/terms/', '<p>Arthaganit · Policies</p><p>Last changed 1 December 2026</p>')).toEqual([]);
  });
  it('skips a page kept off the site', () => {
    expect(run('/cases/', '<p>A seamless page.</p>', '<meta name="robots" content="noindex">')).toEqual([]);
  });
  it('lets a known finding pass only while it is there, so the list only shrinks', () => {
    const keys = [...KNOWN] as string[];
    const bad = { wall: `<p>${'word '.repeat(130)}</p>`, list: `<ul>${'<li>a b, until you change it</li>'.repeat(4)}</ul>` } as Record<string, string>;
    for (const path of new Set(keys.map((k) => k.split(' ')[0]))) {
      const rules = keys.filter((k) => k.startsWith(path + ' ')).map((k) => k.split(' ')[1]);
      expect(run(path, rules.map((r) => bad[r]).join(''))).toEqual([]);
      expect(run(path, '<p>Fixed.</p>')).toHaveLength(rules.length);
    }
  });
});
