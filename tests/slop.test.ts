/**
 * The slop check (SLOP1, D-TECH-144, ledger UX-50): each rule of scripts/slop.mjs on a page made up for it, so a rule
 * that stops firing, or starts firing on plain words, fails here before it reaches the built site.
 */
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain ES module with no types
import { KNOWN, SOURCE, addedStrings, branchStrings, bundleViolations, isWords, newWords, scriptQuestions, scriptStrings, sourceQuestions, slopViolations, sourceStrings, workerViolations } from '../scripts/slop.mjs';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const page = (path: string, main: string, head = '<title>Prices</title>') => ({ path, html: `<html><head>${head}</head><body><main id="main">${main}</main></body></html>` });
const run = (path: string, main: string, head?: string): string[] => slopViolations([page(path, main, head)]);

describe('the slop check', () => {
  it('passes plain words', () => {
    expect(run('/about/', '<h1>Loan reports you can check line by line</h1><p>It makes the documents a lender asks for. It is used by borrowers, and by the accountants and consultants who prepare documents for them.</p>')).toEqual([]);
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
    // A paper plate or cup is a product (the shortlist's paper plate business), not a document.
    expect(run('/x/', '<p>A paper plate machine makes paper cups too.</p>')).toEqual([]);
    expect(run('/x/', '<p>Project reports, laid out as a lender expects them.</p>').join()).toMatch(/house idiom/);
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
  it('reads every string of a script with a real parser, where the quote-matching regex lost its place (COPY7)', () => {
    const js = (s: string): string[] => bundleViolations([{ file: '_astro/x.js', js: s }]);
    // An empty string, then an apostrophe: the old regex paired the wrong quotes and never reached the third string.
    expect(js('a="",b="it\'s",c="a seamless way"')[0]).toMatch(/"seamless"/);
    // A template literal holding an apostrophe, then a stock phrase (the audit's case in architect.*.js).
    expect(js('a=`the guide\'s ${r} a sq ft`,b=`Unlock the estimate`;')[0]).toMatch(/"Unlock"/);
    expect(js('a="",b="it\'s",c="a plain way"')).toEqual([]);
    // Comments, names and regular expressions are not strings: never read.
    expect(scriptStrings('/* a seamless way */ const seamless = /seamless way/; x = "plain words";')).toEqual(['plain words']);
    // A data file inlined as JSON.parse(`…`) is read value by value, keys left out.
    expect(scriptStrings('x=JSON.parse(`{"note":"Rs. 1,403 as listed","paper":{"a":"b c"}}`)')).toEqual(['Rs. 1,403 as listed', 'b c']);
    expect(js('x=JSON.parse(\'{"note":"Rs. 1,403 as listed"}\')')[0]).toMatch(/"Rs\." in "Rs\. 1,403 as listed": write ₹/);
    // A style class's value is not words, whatever it holds.
    expect(js('f("div",{class:"sheet paper shadow-paper"}),g({className:`paper ${a}`})')).toEqual([]);
    // Words in lower case with one hyphen are words, not classes: the old skip let this one by.
    expect(js('s="Solid-surface counter with a seamless finish"')[0]).toMatch(/"seamless"/);
  });
  it('reads "Rs.", a dig at accountants and "Not understood" in the scripts, not only stock phrases (COPY7)', () => {
    const js = (s: string): string[] => bundleViolations([{ file: '_astro/x.js', js: s }]);
    expect(js('a="Rs. 1,403 including taxes"')[0]).toMatch(/"Rs\." in .*write ₹/);
    expect(js('a=`From Rs. ${n} a sq ft`')[0]).toMatch(/"Rs\." in/);
    // "Rs." in a comment, or naming what a box reads, before no figure, passes.
    expect(js('// Rs. 1,403\na="₹1,403 including taxes",b="typed as ₹, Rs or INR"')).toEqual([]);
    expect(js('a="Ready without a CA in minutes"')[0]).toMatch(/our users/);
    expect(js('a="Made with the accountant who prepares it"')).toEqual([]);
    expect(js('a=`"${t}" (not understood)`')[0]).toMatch(/"Not understood".*misread/);
    expect(js('a="Type the rate as a percentage, for example 10.5."')).toEqual([]);
  });
  it('reads the words in attributes, the Open Graph fields, and the header and footer once a build (COPY7)', () => {
    expect(run('/x/', '<a aria-label="Seamless download" href="/a">PDF</a>')[0]).toMatch(/"Seamless" in its labels/);
    expect(run('/x/', '<p>Plain.</p><p>Plain.</p><img alt="Unlock your report" src="a.png">')[0]).toMatch(/"Unlock" in its labels/);
    expect(run('/x/', '<p>Plain.</p><p>Plain.</p><input placeholder="Rs. 50,000">')[0]).toMatch(/"Rs\." in its labels/);
    expect(run('/x/', '<button title="No need for a CA">Go</button>')[0]).toMatch(/our users/);
    expect(run('/x/', '<a aria-label="Download the PDF" title="The DSCR statement" href="/a">PDF</a><img alt="The first page" src="a.png"><input placeholder="₹50,000">')).toEqual([]);
    // A data-title is not a title.
    expect(run('/x/', '<p data-title="seamless">Plain.</p>')).toEqual([]);
    expect(run('/x/', '<p>Plain.</p>', '<title>Prices</title><meta property="og:description" content="Effortless loan reports">')[0]).toMatch(/"Effortless" in its Open Graph fields/);
    expect(run('/x/', '<p>Plain.</p>', '<title>Prices</title><meta property="og:description" content="Loan reports a lender can check">')).toEqual([]);
    const shell = (foot: string, main: string) => `<html><head><title>A</title></head><body><header><nav><a href="/">Tools</a></nav></header><main>${main}</main><footer>${foot}</footer></body></html>`;
    const two = (foot: string) => slopViolations([{ path: '/a/', html: shell(foot, '<p>One.</p>') }, { path: '/b/', html: shell(foot, '<p>Two.</p>') }]);
    // Said once for the build, on the first page that has it, not once a page.
    expect(two('<p>Trusted by lenders</p>')).toEqual([expect.stringMatching(/^\/a\/: "Trusted by" in the header or footer/)]);
    expect(two('<a aria-label="Seamless sign in" href="/s">Sign in</a>')).toEqual([expect.stringMatching(/"Seamless" in the header or footer/)]);
    expect(two('<p>Arthaganit, loan reports</p>')).toEqual([]);
    // A header inside <main> is the page's own text, read with it.
    expect(run('/x/', '<header><h1>Plain</h1></header><p>Plain.</p>')).toEqual([]);
  });
  it('finds "Not understood" on a page, the error that names neither the box nor what to type (COPY4, COPY7)', () => {
    expect(run('/x/', '<p>Not understood. Type a figure.</p>')[0]).toMatch(/"Not understood" in its text/);
    expect(run('/x/', '<p>Type the interest rate as a percentage, for example 10.5.</p>')).toEqual([]);
  });
  it('passes the trade words and row names that share a stock word (COPY7)', () => {
    const js = (s: string): string[] => bundleViolations([{ file: '_astro/x.js', js: s }]);
    // A seamless joint is a builder's word; a seamless anything else is not.
    expect(js('a="Solid-surface (Corian) counter with seamless joints, fabricated and fixed"')).toEqual([]);
    expect(run('/x/', '<p>A counter with a seamless joint.</p>')).toEqual([]);
    expect(run('/x/', '<p>A seamless experience.</p>')[0]).toMatch(/"seamless"/);
    // A row's name holds the word but is not words.
    expect(js('a="Claude, for PAPER1d (22-11-2026), the point"')).toEqual([]);
    expect(js('a="Claude, for the paper (22-11-2026)"')[0]).toMatch(/"paper"/);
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
    // A question heading is its own finding since SLOP3 (O19), never the formula's.
    expect(run('/x/', '<h2>What is the loan for?</h2><h2>How long is it?</h2><h2>Who borrows?</h2>').every((v) => /is a question/.test(v))).toBe(true);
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
  it('keeps no known finding: the two on the projections page (SLOP2) now fail like any other', () => {
    expect(KNOWN.size).toBe(0);
    expect(run('/projections/', `<p>${'word '.repeat(130)}</p>`)).toHaveLength(1);
    expect(run('/projections/', `<ul>${'<li>a b, until you change it</li>'.repeat(4)}</ul>`)).toHaveLength(1);
  });
});

describe('question headings (SLOP3, O19)', () => {
  it('finds one on a page: a heading, a summary, a legend', () => {
    expect(run('/dscr/', '<h1>Can your business repay the loan?</h1>').join()).toMatch(/is a question/);
    expect(run('/dscr/', '<details><summary>How much room is there?</summary></details>')).toHaveLength(1);
    expect(run('/projections/', '<fieldset><legend>Who runs the business?</legend></fieldset>')).toHaveLength(1);
  });
  it('passes a concise question h2 marked data-qa on a guide page alone (D-UX-452), never an h1, a long one, or one off a guide', () => {
    const guide = (h: string) => `<article data-guide-page><h1>CMA data for a cash credit limit</h1>${h}<p>The turnover method gives a fifth of the year's sales.</p></article>`;
    expect(run('/cma/cc-limit/', guide('<h2 data-qa>How is the CC limit worked out?</h2>'))).toEqual([]);
    expect(run('/cma/cc-limit/', guide('<h2>How is the CC limit worked out?</h2>')).join()).toMatch(/is a question/);
    expect(run('/cma/cc-limit/', guide('<h2 data-qa>How is the cash credit limit for a small trader worked out under the turnover method?</h2>')).join()).toMatch(/is a question/);
    expect(run('/cma/', '<h1>CMA data</h1><h2 data-qa>How is the CC limit worked out?</h2>').join()).toMatch(/is a question/);
  });
  it('passes a named heading, and a question that is not a heading', () => {
    expect(run('/dscr/', '<h1>Debt service coverage ratio (DSCR)</h1><h2>Repayment capacity</h2><p>Does the loan fit? It does.</p>')).toEqual([]);
  });
  it('finds one in a script: a title key, a heading element, a TITLE constant, a data file, through a ternary', () => {
    expect(scriptQuestions('const a = { title: "Can it repay?" };')).toEqual(['Can it repay?']);
    expect(scriptQuestions('h("h2", null, "How do the years stand?");')).toEqual(['How do the years stand?']);
    expect(scriptQuestions('const x = <h3>What would it take?</h3>;')).toEqual(['What would it take?']);
    expect(scriptQuestions('const REPAY_TITLE = "1. Can the business repay the loan?";')).toHaveLength(1);
    expect(scriptQuestions(`const d = JSON.parse('{"q":["What is the project?"]}');`)).toHaveLength(1);
    expect(scriptQuestions('const s = { head: ok ? "Year by year" : "Why not?" };')).toEqual(['Why not?']);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = { heading: "Why this place?" };' }]).join()).toMatch(/is a question/);
  });
  // SLOP5 (D-UX-446; Rahul, 15-12-2026: "yes, drop the question marks from field labels too").
  it('finds a field label and a yes-or-no choice put as a question', () => {
    expect(scriptQuestions('const a = { label: "Interest rate?", choice: "Do you own the place?" };')).toEqual(['Interest rate?', 'Do you own the place?']);
    expect(scriptQuestions('const x = <TextField label="How many basements?" />;')).toEqual(['How many basements?']);
    expect(scriptQuestions('const x = <label>Drawn in stages?<input /></label>;')).toEqual(['Drawn in stages?']);
    expect(scriptQuestions("const d: Def = choice('An annual bonus?', 'Annual bonus', yn);", { ts: true })).toEqual(['An annual bonus?']);
    expect(run('/x/', '<label for="a">Do you own the place?</label><input id="a">').join()).toMatch(/is a question/);
    expect(sourceQuestions([{ file: 'site/src/x/ask.ts', text: "const q = (x: number) => choice(`Loan ${x}: who pays it?`, 'Paid by', []);" }]).join()).toMatch(/is a question/);
  });
  it('passes a label that names the thing, and a question that is not a label', () => {
    expect(scriptQuestions("const d = choice('Annual bonus', 'Annual bonus', [{ v: true, label: 'Yes' }]);", { ts: true })).toEqual([]);
    expect(scriptQuestions('const x = <TextField label="Number of past years" hint="Like 2. Not sure? Leave it empty." />;')).toEqual([]);
    expect(sourceQuestions([{ file: 'site/src/x/a.tsx', text: "if (!window.confirm('Replace the items typed so far?')) return;" }])).toEqual([]);
  });
});

describe('house idioms (SLOP3, O20) and the Worker (O21)', () => {
  it('finds "in step" and "sealed", on a page and in a script', () => {
    expect(run('/account/', '<p>Keeping your clients in step on all your devices.</p>').join()).toMatch(/house idiom/);
    expect(run('/account/', '<p>Your clients, sealed.</p>').join()).toMatch(/encrypted/);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = "Keep in step now";' }]).join()).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = "with costs, stock, debtors and creditors in step.";' }])).toHaveLength(1);
  });
  it('finds the rest of the house idioms (SLOP4), on a page and in a script', () => {
    for (const s of ['Repayment period after the holiday', 'Costs that move with sales, as % of sales', 'fixed costs ÷ contribution share', 'Work the break-even', 'Work the PMFME grant', 'Work the loan and the DSCR', 'CMA questions, each worked on a case', 'Leaving it out errs low.', 'On the careful side: costs rise', 'Every benchmark met, but funds to find in 2028-29.',
      'Each in pencil until you change it', 'How many a month at full running', 'The plant is still running up.', 'Holds until sales fall', 'Not said, so the whole loan is drawn',
      'The two ways of working this out do not agree', 'The second route in each tool', 'Interest each year by both routes', 'laid out the way lenders expect', 'Our own rule, its reason stated', '2. If things go worse', 'The ratios a lender reads', 'above the line, so lenders use it', 'Both are illustrative until checked against RBI’s own text', 'Om Plastics is an example case', 'A sample steel furniture manufacturer', 'a test statement of X, a made-up company', 'less a part the owner must bring', 'filled in for a made-up furniture maker', 'for three made-up businesses', 'stays within that line', 'worked both ways', 'You and the business are one purse.', 'before interest, wear and tax',
      'counted in the month with the least to spare', 'It is the loan’s heaviest year.', 'A thin short-term cushion', 'Earns too little for this loan', 'Hold what you cannot change',
      'Room for the EMI, month by month', 'Make an account with a passkey', 'the answer draws itself here', 'Each cost peels off the sales', 'No lever moves: nothing helps.',
      'the cover falls to 1.45', 'What you take out to live on', '≤ ₹1,00,000, the most you can', 'Your clients and your firm’s look', 'Nil, as you said', 'Each tier’s EMI within its room.', 'so Premium and above stand over it', 'a rupee prepaid early stops more interest', 'the share kept and the exit at retirement', 'One loan three ways', 'The house in all', 'the average hides a thin year', 'the books, not a benchmark, set the pencil', 'what the project costs, how it is paid for', 'The report uses them as entered them.', 'the DSCR is conservative by the tax', 'what it owes against what it owns', 'What the owners would do in a downturn', 'Every line is kept, save those bare lines', 'What the answer takes', 'Home it buys', 'Your search, as facts.', 'Room for EMIs', 'so the loan is on the low side']) {
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    }
    expect(run('/dscr-calculator/', '<p>Interest during the holiday is added to the loan.</p>').join()).toMatch(/moratorium/);
  });
  it('passes the plain words SLOP4 put in their place', () => {
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Repayment period after the moratorium', 'Leaving it out is conservative.', 'Every benchmark met, but a funding gap in 2028-29.',
      'How many a month at full capacity', 'Sales are still building up.', 'Largest fall in sales', 'Not entered, so the whole loan is drawn', 'The two independent calculations do not agree',
      '2. Sensitivity', 'The ratios a lender checks', 'before interest, depreciation and tax', 'counted in the month with the lowest surplus', 'Current ratio too low', 'Repayment capacity too low',
      'Keep these fixed', 'Surplus for the EMI, month by month', 'Create an account with a passkey', 'Drawings', '≤ ₹1,00,000, your maximum', 'The most you can borrow is ₹12 lakh.',
      'Your clients and your firm’s branding', 'Nil, as entered', 'Each tier’s EMI within its surplus.', 'so Premium and above come out higher than it', 'a rupee prepaid early saves more interest', 'the share of income kept for the household', 'One loan, three methods', 'Total cost', 'the average hides a weak year', 'The report uses them as entered.', 'Mitigation in a downturn', 'The balance sheet, profit and turnover ratios', 'Slab to slab: the clear height the bye-laws ask, with room for the beams and the ducts.',
      'No room is on the terrace: its area is priced as an open terrace.', 'Closed on a bank holiday', 'Unmerge them in Excel, save the file, and choose it again.'])};` }])).toEqual([]);
  });
  it('finds the dairy page’s idioms (DAIRY2) and passes the plain words in their place', () => {
    for (const s of ['then rests for about 150 days', 'one batch in milk while the other rests', 'The table reads a dairy as a unit that makes things.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['then is dry for about 150 days', 'one batch in milk while the other is dry', 'The table treats a dairy as a unit that makes things.', 'The case rests on the owner’s figures'])};` }])).toEqual([]);
  });
  it('finds the papers’ annexure idioms (PR #683) and passes the bank’s terms in their place', () => {
    for (const s of ['then the method behind the figures.', 'The working capital each year calls for.', 'The collateral offered beside the project’s own assets.', 'Coverage readings'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['and the basis of computation.', 'Working-capital requirement for each year.', 'Collateral offered in addition to the project assets.', 'Other coverage measures'])};` }])).toEqual([]);
  });
  it('finds the poultry page’s idioms (row 13) and passes the plain words in their place', () => {
    for (const s of ['Money in less money out', 'the cash to carry one batch', 'the layout a bird and the prices'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Net cash each month', 'the working capital one batch needs', 'the space for each bird and the prices'])};` }])).toEqual([]);
  });
  it('finds the DSCR workbench idioms (DSCR-WB) and passes the plain words in their place', () => {
    for (const s of ['Cash on top', 'so their DSCR is set small.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Cash in the ratio', 'so their DSCR comes out high.', 'The rupee sign set small and high'])};` }])).toEqual([]);
  });
  it('finds the CMA format page idioms (B1-1) and passes the plain words in their place', () => {
    for (const s of ['The business’s own part, at least 5% of the sales', 'The workbook holds numbers, not formulas.', 'as capital or a term loan, not more bank borrowing.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Margin from the business, at least 5% of the sales', 'The workbook holds values only.', 'The gap is met from long-term funds: capital or a term loan.'])};` }])).toEqual([]);
  });
  it('finds the projected balance sheet idioms (B1-6) and passes the plain words in their place', () => {
    for (const s of ['the cash bridge does not carry', 'Still to be found', 'never hidden in a made-up loan', 'Cash locked in trade', 'A plug is the sign of a line not worked through.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['the year’s cash flow does not account for', 'Funding gap', 'never as an invented loan to make the sides match', 'Increase in working capital', 'A balancing figure means a line was not worked out.'])};` }])).toEqual([]);
  });
  it('finds the working capital page idioms (6a) and passes the plain words in their place', () => {
    for (const s of ['more paid stock and fresh debtors', 'Cash the trade frees', 'so each balance stands on its own base', 'other non-bank dues', 'the figures the calculator opens on', 'The owner brings one part of the gap'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['more stock paid for and more debtors within 90 days', 'Cash freed by supplier credit', 'other current liabilities apart from bank borrowing', 'The owner brings a margin from its own money'])};` }])).toEqual([]);
  });
  it('passes plain words, the trade’s own sealed, and someone’s quoted words', () => {
    expect(run('/account/', '<p>Synced on all your devices, encrypted on each one. The plan in steps.</p>')).toEqual([]);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = ["Packed in sealed and coded bags", "An installed, sealed cement-tile floor", "edges sealed with silicone", "Signature and seal"];' }])).toEqual([]);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = "Rahul: “logs with the IP address, sealed” for a year";' }])).toEqual([]);
  });
  it('reads the Worker’s replies, and only those', () => {
    const r = workerViolations([{ file: 'w.ts', ts: "const a: string = 'not a sealed address'; json({ error: 'not a paid paper' }); json({ message: 'Kept in step' });" }]);
    expect(r.read).toBe(2);
    expect(r.v).toHaveLength(2);
  });
});

// SLOP6 (O23): the words new work adds, listed against main for the slop-reader, and ship stopped while one is unread.
describe('the words a branch adds', () => {
  const words = (file: string, text: string): string[] => sourceStrings(file, text).map((s: string) => s.replace(/\s+/g, ' ').trim()).filter(isWords);

  it('reads a script as its reader meets it: strings, templates and JSX text, never imports, types, keys or classes', () => {
    const tsx = [
      "import { x } from './some thing';",
      "type T = 'a type here';",
      "const o = { 'Key words here': 1, class: 'p-2 text-sm', label: 'Loan amount' };",
      'export const A = () => <p className="mt-2 grid">Your EMI and every instalment</p>;',
      'const t = `${n} of ${m} used, all encrypted`;',
    ].join('\n');
    const got = words('site/src/a.tsx', tsx);
    expect(got).toEqual(expect.arrayContaining(['Loan amount', 'Your EMI and every instalment', 'x of x used, all encrypted']));
    expect(got.join('|')).not.toMatch(/some thing|a type here|Key words|p-2/);
    // A generic in a .ts file is not JSX.
    expect(words('engine/a.ts', "const f = <T,>(x: T) => x; export const s = 'Margin of safety';")).toEqual(['Margin of safety']);
  });

  it('reads JSON values, an Astro page and Markdown prose; in the Worker only its replies', () => {
    expect(words('engine/data/a.json', JSON.stringify({ title: 'Cost of project', source: 'https://x.in/a' }))).toEqual(['Cost of project']);
    const astro = [
      '---', "const t = 'Loan guides';", '---',
      '<h2 class="a b">Report a wrong figure</h2>',
      "<p>{n > 1 ? 'Kept on this device' : ''} and more words</p>",
      '<a aria-label="Open the guide">x</a><style>.a { color: red }</style>',
    ].join('\n');
    expect(words('site/src/pages/a.astro', astro).sort()).toEqual(['Kept on this device', 'Loan guides', 'Open the guide', 'Report a wrong figure', 'and more words'].sort());
    expect(words('site/src/a.md', '---\ntitle: The DSCR formula\n---\n# Two words\n\nA plain **line** here.')).toEqual(['The DSCR formula', 'Two words', 'A plain line here.']);
    expect(words('worker/src/a.ts', "db.prepare('SELECT a FROM b'); json({ error: 'not a paid document' });")).toEqual(['not a paid document']);
  });

  it('leaves out what is not words: markup, a PDF drawing operator, one word, a slot alone, a path', () => {
    for (const s of ['<w:style w:type="x"/>', 'x RG 0.5 w x x m x x l S', 'Total', 'x the x', 'site/src/a.ts', 'https://a.in/b c']) expect(isWords(s)).toBe(false);
    for (const s of ['Both meet', 'Page x of x', 'A row of blocks ran past its page.']) expect(isWords(s)).toBe(true);
  });

  it('counts a line as a multiset: a line said once more is new', () => {
    expect(addedStrings(['a b', 'c d'], ['a b', 'a b', 'e f', 'c d'])).toEqual(['a b', 'e f']);
  });

  it('takes only the sources a reader meets', () => {
    for (const f of ['site/src/a.tsx', 'engine/data/x.json', 'worker/src/pay.ts', 'site/src/pages/a.astro']) expect(SOURCE.test(f)).toBe(true);
    for (const f of ['tests/a.ts', 'scripts/slop.mjs', 'docs/TODO.md', 'site/src/a.test.ts']) expect(SOURCE.test(f)).toBe(false);
  });

  it('lists what a branch adds against main, the working tree included, and stops until the reader marks it read', () => {
    const dir = mkdtempSync(join(tmpdir(), 'slop-new-'));
    const git = (...a: string[]) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
    const put = (f: string, t: string) => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), t); };
    git('init', '-q', '-b', 'main');
    for (const [k, v] of [['commit.gpgsign', 'false'], ['user.name', 't'], ['user.email', 't@t']]) git('config', k, v);
    put('site/src/a.ts', "export const A = 'Loan amount';");
    git('add', '.'); git('commit', '-qm', 'start'); git('checkout', '-qb', 'row');
    put('site/src/a.ts', "export const A = 'Loan amount'; export const B = 'Money to arrange at the start';");
    put('site/src/new.json', JSON.stringify({ head: 'Cost of project' }));
    put('tests/a.test.ts', "it('a planted test name', () => {});");
    try {
      expect(branchStrings(dir).items).toEqual([{ file: 'site/src/a.ts', s: 'Money to arrange at the start' }, { file: 'site/src/new.json', s: 'Cost of project' }]);
      const first = newWords(dir);
      expect(first.code).toBe(1);
      expect(first.out).toMatch(/2 new strings unread/);
      expect(newWords(dir, { mark: true }).code).toBe(0);
      expect(newWords(dir)).toEqual({ code: 0, out: 'slop --new: 2 new strings on this branch, all read; none the rules mark' });
      // A string rewritten after the reader's findings comes back unread; the rest stay read.
      put('site/src/new.json', JSON.stringify({ head: 'Project cost' }));
      expect(newWords(dir).out).toMatch(/\(1 of 2\)[^]*"Project cost"/);
      // A mark the rules find stops it even once read.
      put('site/src/new.json', JSON.stringify({ head: 'Seamless project cost' }));
      newWords(dir, { mark: true });
      const marked = newWords(dir);
      expect([marked.code, /stock phrase/.test(marked.out)]).toEqual([1, true]);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
