/**
 * The slop check (SLOP1, D-TECH-144, ledger UX-50): each rule of scripts/slop.mjs on a page made up for it, so a rule
 * that stops firing, or starts firing on plain words, fails here before it reaches the built site.
 */
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain ES module with no types
import { ANSWER_LONG, ANSWER_PARA, KNOWN, PAPER_VOICE, SOURCE, addedStrings, answerNotes, flowText, pointSpaces, splitWord, branchStrings, bareRoomNights, brokenWords, bundleViolations, isWords, saidAloud, mixedPaise, newWords, pageCountViolations, paperVoiceHits, scriptQuestions, scriptStrings, serviceUnitHit, sourceLabels, sourceQuestions, slopViolations, sourceStrings, spaceBeforePoint, stackedPossessive, stalePages, stockHit, wordHits, workerViolations } from '../scripts/slop.mjs';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
    // A lever the reader locked is unlocked: the act itself (DESK-DSCR).
    expect(run('/x/', '<p>Unlock a lever to search</p>')).toEqual([]);
    expect(run('/x/', '<p>Unlock a better loan</p>')[0]).toMatch(/"Unlock" in its text/);
  });
  it('finds the sales words of the credit notes of 01-01-2027, in any form', () => {
    for (const s of ['Streamlining your loan', 'A holistic view of your credit', 'Frictionless approvals', 'Bank-friendly numbers today', 'Next-generation clarity', 'We optimise your borrowing', 'Smart financial decisions', 'Financial wellness for MSMEs', 'Healthy financials', 'Risk mitigation synergy', 'Unlocking your potential']) expect([s, stockHit(s) !== undefined]).toEqual([s, true]);
    for (const s of ['The report is unlocked once you pay.', 'The optimum stock level', 'Your financials are signed by a CA.']) expect([s, stockHit(s)]).toEqual([s, undefined]);
  });
  it('no string of the source, and no finished note, holds a stock phrase: every question, note, label and report heading, on every test run', () => {
    // The built pages are read in CI (`npm run slop`). engine/prove is our own examiner's log, which no reader sees.
    const files = spawnSync('git', ['ls-files'], { encoding: 'utf8' }).stdout.split('\n').filter((f) => SOURCE.test(f) && !/^engine\/(?:data\/)?prove\//.test(f));
    expect(files.length).toBeGreaterThan(300);
    let read = 0;
    const held = files.flatMap((f) => sourceStrings(f, readFileSync(f, 'utf8')).filter((s: string) => isWords(s)).flatMap((s: string) => { read++; const m = stockHit(s); return m ? [`${f}: "${m}" in "${s.slice(0, 80)}"`] : []; }));
    expect(read).toBeGreaterThan(5000);
    expect(held).toEqual([]);
    expect(readFileSync('docs/copy/deck.txt', 'utf8').split('\n').filter((l) => stockHit(l))).toEqual([]);
  }, 60_000);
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
  it('holds a paragraph of an Answer Box to 75 words, never the box itself (D-UX-466)', () => {
    const w = (n: number) => 'word '.repeat(n), box = (...ps: number[]) => `<div data-answer class="x">${ps.map((n) => `<p>${w(n)}</p>`).join(' ')}</div>`;
    expect([ANSWER_PARA, ANSWER_LONG]).toEqual([75, 160]);
    expect(run('/x/', box(76))[0]).toMatch(/paragraph of 76 words in its Answer Box/);
    expect(run('/x/', `<p data-answer class="x">${w(76)}</p>`), 'an older guide’s lead').toEqual([]);
    expect(run('/x/', `<div data-answer><p>${w(20)}</p><ul><li>${w(80)}</li></ul></div>`)[0]).toMatch(/80 words in its Answer Box/);
    for (const ok of [box(8), box(75, 75), box(75, 75, 75)]) expect(run('/x/', ok)).toEqual([]);
    // Over 160 words it is said, and never fails.
    expect(answerNotes([page('/x/', box(75, 75, 11))])[0]).toMatch(/runs 161 words/);
    expect(answerNotes([page('/x/', box(75, 75, 10))])).toEqual([]);
    expect(answerNotes([page('/x/', `<article data-guide-page><p>${w(80)}</p></article>`)])[0]).toMatch(/^1 paragraph on the guide pages runs over 75 words/);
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
    // A guide's common questions, a pair of `q` and `a` and nothing else, are the searcher's own words; any other q is a heading.
    expect(scriptQuestions('const f = [{ q: "What is the formula for DSCR in Excel?", a: "One division." }];')).toEqual([]);
    expect(scriptQuestions('const f = [{ q: "Can it repay?", a: "Yes.", title: "Where does it go?" }];')).toEqual(['Can it repay?', 'Where does it go?']);
    expect(scriptQuestions('const s = { head: ok ? "Year by year" : "Why not?" };')).toEqual(['Why not?']);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = { heading: "Why this place?" };' }]).join()).toMatch(/is a question/);
  });
  // SLOP5 (D-UX-446; Rahul, 15-12-2026: "yes, drop the question marks from field labels too").
  it('finds a field label and a yes-or-no choice put as a question', () => {
    expect(scriptQuestions('const a = { label: "Interest rate?", choice: "Do you own the place?" };')).toEqual(['Interest rate?', 'Do you own the place?']);
    expect(scriptQuestions('const x = <TextField label="Number of basements?" />;')).toEqual(['Number of basements?']);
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
    for (const w of ['Cash closes 4 lakh short.', 'Cash for interest is 2 lakh short.', 'Debtors no faster than 15 days.', 'A benchmark is missed beyond: 4%.']) expect(run('/cma/', `<p>${w}</p>`).join()).toMatch(/at least or at most/);
    expect(run('/cma/', '<p>Closing cash is short by 4 lakh. Debtor days at least 15.</p>')).toEqual([]);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = "Keep in step now";' }]).join()).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: 'const a = "with costs, stock, debtors and creditors in step.";' }])).toHaveLength(1);
  });
  it('finds the cash schedules’ first words, and passes the plain ones', () => {
    for (const s of ['An instalment is paid in every month, the thinnest one too.', 'You then see what would close the rest.']) expect(run('/repayment-schedule/', `<p>${s}</p>`).join(), s).toMatch(/house idiom/);
    for (const s of ['You pay the same instalment every month, even in your weakest one.', 'We then show how to repay the rest.', 'The thinnest slab is 100 mm.']) expect(run('/repayment-schedule/', `<p>${s}</p>`).join(), s).not.toMatch(/house idiom/);
  });
  it('leaves a film’s recorded words as they were said, and still reads the page around them', () => {
    const said = '<ol data-said><li>Then come the ways to mend it.</li></ol>';
    expect(run('/x/', `<p>Project reports for a bank loan.</p>${said}`).join()).not.toMatch(/house idiom/);
    expect(run('/x/', `<p>Here are the ways to mend it.</p>${said}`).join()).toMatch(/house idiom/);
    expect(run('/x/', '<ol data-said><li>A seamless report.</li></ol>').join()).toMatch(/stock phrase/);
    const hit = '"mend it" in "the ways to mend it": a house idiom, not a plain word';
    expect([saidAloud('site/src/films/one-thread.json', hit), saidAloud('site/src/words.ts', hit), saidAloud('site/src/films/one-thread.json', '"seamless": a stock phrase')]).toEqual([true, false, false]);
  });

  it('finds Gate 2’s house idioms, and passes the plain words in their place', () => {
    const said = (t: string) => run('/x/', `<p>${t}</p>`).join();
    for (const s of ['The household sum over ten years.', 'What would bring a short case up to them.', 'More than the trade itself locks up.', 'Its suppliers carry the rest of that.', 'Any case where the books are read closely.', 'The firm looks comfortable at two.', 'Tap a row to stop the calculator there.',
      'Change any figure, or tap an item off.', 'Cash over what the loans take that year.', 'Above what the income repays by a lakh.', 'Cash left after the loan is shown.', 'The household lives on it every month.', 'Less the owner’s margin on the stock.']) expect(said(s), s).toMatch(/house idiom/);
    for (const s of ['Income limit after household expenses.', 'Where one is missed, it shows a change that would meet it.', 'More than the working capital gap.', 'Suppliers’ credit pays for the rest.', 'Cash left after instalments is shown.', 'Less the margin money on the stock.']) expect(said(s), s).not.toMatch(/house idiom/);
  });
  it('finds AIO1’s house idioms on the loan pages, and passes the plain words in their place', () => {
    for (const s of ['No outside guarantor is needed.', 'Who bears the fee', 'Why a project is cut or sent back.', 'What closes it', 'Left for the bank', 'The interest falls due and someone must fund it.']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/house idiom/);
    for (const s of ['No third-party guarantee is needed.', 'Fee paid by', 'Why a loan is reduced or returned.', 'How to fix it', 'Available for EMI and fee', 'Show how it will be paid.']) expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/house idiom/);
  });
  it('finds a riddle told to avoid a standard term, and passes the terms themselves (D-UX-463)', () => {
    for (const s of ['The costs that rise with sales are 60%.', 'Expenses that move with output', 'An ₹8,000 EMI already running', 'Banks judge the business’s cash.', 'The CMA data opens on this case.', 'Tarun is the example worked on this page.', 'Calculated on the day this page is built.']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/house idiom/);
    for (const s of ['Variable cost is 60% of sales.', 'Fixed cost', 'Principal repaid', 'Existing EMI', 'Loan-to-value (LTV)', 'Repayment capacity', 'Contribution margin', 'Moratorium', 'Example: a restaurant business'])
      expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/house idiom|stock phrase/);
    expect(run('/x/', '<p>A comprehensive way to foster growth.</p>')).not.toEqual([]);
  });
  it('finds ELIG-BOOST’s house idioms, and passes the plain words in their place (UX-113)', () => {
    for (const s of ['₹15 lakh more funds the purchase.', '₹30,000 per month in hand raises the loan to ₹50 lakh.', '₹6 lakh to close it leaves ₹4 lakh extra.', 'Not known: runs through the new loan', 'Its EMI comes off the room.', 'No loan works on this repayment.']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/house idiom/);
    for (const s of ['Add ₹15 lakh from savings or family to cover the shortfall.', 'Closing it takes ₹6 lakh, which leaves ₹4 lakh of net extra cash.', 'Not known: counted for the whole term of the new loan', 'No loan amount fits this repayment plan.', 'Bank’s limit']) expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/house idiom/);
  });
  it('finds a rate or a label said "a year" or "a month", and passes the plain form, a verb’s own and an issued paper (D-UX-464)', () => {
    for (const s of ['Fee a year', 'Turnover a year', 'Rent per sq ft a month', 'Interest rate (% a year)', 'A loan at 10.25% a year costs more.', '₹12 lakh a year']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/Rule C/);
    for (const s of ['Annual fee', 'Annual turnover', 'Monthly rent per sq ft', 'Interest rate (% p.a.)', 'A loan at 10.25% p.a. costs more.', 'The firm earns ₹6 lakh a year.', 'Sales grow 5% a year.', '₹12 lakh per year']) expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/Rule C/);
    expect(run('/project-report/specimen/', '<p>Fee a year</p>').join()).not.toMatch(/Rule C/);
    // A day, a night, a kilo and a litre too, and a unit in the middle (Rahul, 29-12-2026, UX-109).
    for (const s of ['Sold a month (kg)', 'Guests a day per seat', 'Sales a day: ₹40,500', 'Milk price (₹ a litre)', 'Average room tariff a night', '₹90 a kg', '₹1.50 a litre']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/Rule C/);
    for (const s of ['Monthly units sold (kg)', 'Daily guests per seat', 'Daily sales: ₹40,500', 'Milk price (₹ per litre)', 'Days in a year', 'Rooms priced up to ₹7,500 a night carry 5% GST.']) expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/Rule C/);
  });
  it('finds the same in a table’s head or a label that only an interactive calculator draws (UX-109)', () => {
    const read = (text: string, file = 'site/src/guide/Bench.tsx') => sourceLabels([{ file, text }]).join();
    for (const s of ["const t = <thead><tr>{['Break-even', `Sold a month (${many})`, 'Sales a year (₹)'].map((h) => <th>{h}</th>)}</tr></thead>;", 'const x = <th>Sales a year (₹)</th>;', 'const x = <NumField label="Sold a day" />;', 'const t = { cols: ["Price (₹ a kg)"] };', 'const s = { show: (n: number) => `₹${n} a litre` };']) expect(read(s), s).toMatch(/Rule C/);
    for (const s of ["const t = ['Monthly units sold (kg)', 'Annual sales (₹)'].map((h) => <th>{h}</th>);", 'const s = { spoken: (n: number) => `${n} rupees a litre` };', 'const x = <p>The kitchen serves 180 guests a day.</p>;']) expect(read(s), s).toBe('');
    expect(read("const label = 'Fee a year';", 'site/src/dscr/document.ts')).toBe('');
  });
  it('and leaves an issued paper’s own words alone', () => {
    expect(sourceLabels([{ file: 'site/src/doc/sheets.ts', text: "const h = 'Sales a year (₹)';" }])).toEqual([]);
  });
  it('finds AIO3’s house idioms on the loan pages, and passes the plain words in their place', () => {
    for (const s of ['The salary’s limit', 'The lower limit is the loan', 'Share RBI allows (%)', 'Loan to look at', 'Interest still paid (₹)', 'The last adds ₹3 lakh of EMIs.', 'Because the band goes by the loan, it stops.', 'Closing an existing loan makes room.', 'The amount credited to the bank after tax.', 'It is above the 1.50 commonly asked.', 'It weighs a year of small instalments the same.', 'Year 2 is the tightest.', 'It helps when you need room each month.', 'As the bank’s policy says.', 'It helps the bank want the loan.', 'It comes straight out of the cash for the loan.']) expect(run('/x/', `<p>${s}</p>`).join(), s).toMatch(/house idiom/);
    for (const s of ['Income-based limit', 'The loan is the lower of the two limits', 'Loan to apply for', 'Total interest (₹)', 'Closing an existing loan leaves more for the new EMI.', 'It is above the 1.50 banks commonly ask for.', 'Year 2 has the lowest DSCR.', 'As per the bank’s policy.', 'A lower price reduces the cash left for the EMI.']) expect(run('/x/', `<p>${s}</p>`).join(), s).not.toMatch(/house idiom/);
  });
  it('finds the rest of the house idioms (SLOP4), on a page and in a script', () => {
    for (const s of ['Repayment period after the holiday', 'Costs that move with sales, as % of sales', 'fixed costs ÷ contribution share', 'Work the break-even', 'Work the PMFME grant', 'Work the loan and the DSCR', 'CMA questions, each worked on a case', 'Leaving it out errs low.', 'On the careful side: costs rise', 'Every benchmark met, but funds to find in 2028-29.',
      'Each in pencil until you change it', 'How many a month at full running', 'The plant is still running up.', 'Holds until sales fall', 'Not said, so the whole loan is drawn',
      'The two ways of working this out do not agree', 'The second route in each tool', 'Interest each year by both routes', 'laid out the way lenders expect', 'Our own rule, its reason stated', '2. If things go worse', 'The ratios a lender reads', 'above the line, so lenders use it', 'Both are illustrative until checked against RBI’s own text', 'less a part the owner must bring', 'stays within that line', 'worked both ways', 'You and the business are one purse.', 'before interest, wear and tax',
      'counted in the month with the least to spare', 'It is the loan’s heaviest year.', 'A thin short-term cushion', 'Earns too little for this loan', 'Hold what you cannot change',
      'Room for the EMI, month by month', 'Make an account with a passkey', 'the answer draws itself here', 'Each cost peels off the sales', 'No lever moves: nothing helps.',
      'a loan with the grant’s share inside it', 'so the cap removes ₹2,00,000', 'CGTMSE leaves out farming', '60 seats sell ₹1 crore a year', 'rooms on both sides of ₹7,500', 'The source of the money does not matter', 'Carry this loan into the tool', 'The starting case serves 90 a day.',
      'The ITR and the books should tell one story.', 'Variable pay carries much of the loan', 'A rate rise outlasts the income', 'The rent’s share the EMI may not take', 'Balloon share', 'A 1% rate rise puts the EMI beyond the income', 'the income does not support it to the end', '₹5,00,000 repaid at retirement from the benefits', 'The most kept, over ₹15,00,000 a year', '₹15,06,000 of the price has no money against it.', 'Readings on the loan required of ₹52,20,000',
      'At the 1.50 floor: any slip misses a benchmark.', 'the instalments fall too fast', 'Loan instalments of ₹4 L stand against no cash in 2027-28',
      'the cover falls to 1.45', 'What you take out to live on', '≤ ₹1,00,000, the most you can', 'Your clients and your firm’s look', 'Nil, as you said', 'Each tier’s EMI within its room.', 'so Premium and above stand over it', 'a rupee prepaid early stops more interest', 'the share kept and the exit at retirement', 'One loan three ways', 'The house in all', 'the average hides a thin year', 'the books, not a benchmark, set the pencil', 'what the project costs, how it is paid for', 'The report uses them as entered them.', 'the DSCR is conservative by the tax', 'what it owes against what it owns', 'What the owners would do in a downturn', 'Every line is kept, save those bare lines', 'What the answer takes', 'Home it buys', 'Your search, as facts.', 'Room for EMIs', 'so the loan is on the low side']) {
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    }
    expect(run('/dscr-calculator/', '<p>Interest during the holiday is added to the loan.</p>').join()).toMatch(/moratorium/);
  });
  it('fails a take-home band read as slabs, and a typed figure that “stands instead” (D-UX-464)', () => {
    const js = (s: string) => bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify([s])};` }]);
    for (const s of ['Keep 40% of it, up to ₹15 lakh per year of it, and ₹50,000 above', 'Your own take-home, typed, stands instead']) expect(js(s).join(), s).toMatch(/house idiom/);
    for (const s of ['When the income counted is up to ₹15 lakh per year, the applicants keep 40% of it', 'A take-home you enter replaces it']) expect(js(s), s).toEqual([]);
  });
  it('passes the plain words SLOP4 put in their place', () => {
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Repayment period after the moratorium', 'Leaving it out is conservative.', 'Every benchmark met, but a funding gap in 2028-29.',
      'How many a month at full capacity', 'Sales are still building up.', 'Largest fall in sales', 'Not entered, so the whole loan is drawn', 'The two independent calculations do not agree',
      '2. Sensitivity', 'The ratios a lender checks', 'before interest, depreciation and tax', 'counted in the month with the lowest surplus', 'Current ratio too low', 'Repayment capacity too low',
      'Keep these fixed', 'Surplus for the EMI, month by month', 'Create an account with a passkey', 'Drawings', '≤ ₹1,00,000, your maximum', 'The most you can borrow is ₹12 lakh.',
      'Your clients and your firm’s branding', 'Nil, as entered', 'Each tier’s EMI within its surplus.', 'so Premium and above come out higher than it', 'a rupee prepaid early saves more interest', 'the share of income kept for the household', 'One loan, three methods', 'Total cost', 'the average hides a weak year', 'The report uses them as entered.', 'Mitigation in a downturn', 'The balance sheet, profit and turnover ratios', 'Slab to slab: the clear height the bye-laws ask, with room for the beams and the ducts.',
      'No room is on the terrace: its area is priced as an open terrace.', 'Closed on a bank holiday', 'Unmerge them in Excel, save the file, and choose it again.'])};` }])).toEqual([]);
  });
  it('finds “the whole within” (UX-96) and passes the tenure named in its place', () => {
    const said = (s: string) => bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join();
    expect(said('Due within 12 months: ₹4 L → ₹3 L, the whole within 180 months.')).toMatch(/house idiom/);
    expect(said('Due within 12 months: ₹4 L → ₹3 L. Remaining tenure stays within 180 months.')).not.toMatch(/house idiom/);
  });

  it('finds the project report’s idioms (REPORT37-W1) and passes the plain words in their place', () => {
    for (const s of ['Besides, the working-capital limit (cash credit)', 'Worked out from the days, the limit would be ₹9,00,000', 'Your bank’s margin leaves 75%.', 'The loan’s terms cannot mend this.', 'The price of what is sold must change first.',
      'These changes leave ₹2,00,000 a year too little for the loan', 'Combine one with a way above.', 'A shorter tenure brings it within.']) {
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    }
    for (const s of ['Also: working-capital limit (cash credit), a revolving facility', 'From your stock, debtor and creditor days, the limit works out to ₹9,00,000', 'With your bank’s margin, the loan can be up to 75% of the cost of project.', 'Changing the loan’s terms will not remove this loss.', 'The selling price must go up first.']) {
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).not.toMatch(/house idiom/);
    }
  });

  it('finds the dairy page’s idioms (DAIRY2) and passes the plain words in their place', () => {
    for (const s of ['then rests for about 150 days', 'one batch in milk while the other rests', 'The table reads a dairy as a unit that makes things.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['then is dry for about 150 days', 'one batch in milk while the other is dry', 'The table treats a dairy as a unit that makes things.', 'The case rests on the owner’s figures'])};` }])).toEqual([]);
  });
  it('finds the tools’ folk stand-ins (VOICE1-SITE) and passes the plain words in their place', () => {
    for (const s of ['The project’s cost stops it, not the repaying: this loan covers it.', 'Sales cannot fall at all before a ratio misses its benchmark.', 'A smaller loan, with the shortfall from you', 'The debts are large against what the promoters have invested.',
      'Who signs the loan documents: a person, a firm or a company.', 'Depreciation at the rates in law', 'Leave it blank to use it', 'The figures are calculated as typed: is 181 months right?', 'The rest you pay yourself: a down payment.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['The limit here is the cost of project, not your repayment capacity.', 'Any fall in sales makes a ratio miss its benchmark.', 'A smaller loan: you contribute the shortfall as margin money',
      'Debt is high compared with the promoters’ capital.', 'The borrower: an individual, a firm or a company.', 'Depreciation at the statutory rates', 'Leave this blank to use the maximum', 'The figures are calculated as entered: is 181 months right?', 'The rest is your down payment.'])};` }])).toEqual([]);
  });
  it('finds the papers’ annexure idioms (PR #683) and passes the bank’s terms in their place', () => {
    for (const s of ['then the method behind the figures.', 'The working capital each year calls for.', 'The collateral offered beside the project’s own assets.', 'Coverage readings'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['and the basis of computation.', 'Working-capital requirement for each year.', 'Collateral offered in addition to the project assets.', 'Other coverage measures'])};` }])).toEqual([]);
  });
  it('finds the DSCR desk’s idioms and passes the plain words in their place', () => {
    for (const s of ['The interest is neither missed nor taken twice.', 'The profit falls by that share, tax worked again on it', 'All borrowings read lower', 'Choose the years that size the loan.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['It is counted once, with the principal, in the debt service.', 'The profit falls by 10%, with tax recomputed', 'DSCR is lower on all borrowings', 'Choose the years used to work out the loan.'])};` }])).toEqual([]);
  });
  it('finds Batch 4’s idioms (VOICE1-SITE) and passes the plain words in their place', () => {
    for (const s of ['Owner’s margin of the limit', 'check that the rate and the years are above nil', 'until that first payment’s days end', 'not refunded, save in the cases above',
      'What you type is calculated in your browser', 'No month without milk after Month 4', 'a higher price or lower costs must come first', 'so it falls under a bank’s own term loan',
      'The owner’s own contribution is at least 5%', 'under the Income-tax Act, as read for the report', 'Egg sales buy each next flock', 'in interest on one EMI of ₹25,496',
      'Ask the builder where their rate stops', 'Cost PMFME counts', 'Work the grant', 'Milk a day, a buffalo in milk', 'Flat rate, on the reducing balance',
      'the instalments repaid in it fell due earlier', 'the owners’ share and the instalment', 'the cost and finance', 'Everything is calculated in your browser'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(['Margin money of the limit', 'check that the rate and the tenure are above nil', 'until the first payment’s validity ends',
      'Every figure is calculated in your browser', 'Milk sales every month after Month 4', 'raise the price or cut costs first', 'so it needs a bank’s own term loan', 'The owner contributes at least 5%',
      'Egg sales pay for each next flock', 'in interest with a fixed EMI of ₹25,496', 'Ask the builder what the rate leaves out', 'Eligible project cost', 'Calculate the grant',
      'Milk yield per buffalo in milk', 'Flat rate’s reducing-balance equivalent'])};` }])).toEqual([]);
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
  it('finds the report cockpit and notepad idioms (REPORT37-W4) and passes the plain words in their place', () => {
    for (const s of ['Survives sales 10% lower', 'Partly cushioned', 'No cushion yet: a benchmark is already missed.', 'Let the officer arrange it', 'One tap sets the sliders for you.', 'not every shock a balanced plan should take.', 'The loan runs 6 months past the usual', 'The loan is ₹2 L over its usual share', 'This page fills once the figures agree.', 'Prints once it has a name and some words.', 'How far each can slip before a benchmark is missed'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]).join(), s).toMatch(/house idiom/);
    for (const s of ['Meets with sales 10% lower', 'Meets as planned only', 'Sensitivity: largest change before a benchmark is missed', 'Choose one to set the sliders.', 'The loan runs 6 months longer than usual', 'Add a name and text to include this chapter.'])
      expect(bundleViolations([{ file: 'a.js', js: `const a = ${JSON.stringify(s)};` }]), s).toEqual([]);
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
    for (const s of ['<w:style w:type="x"/>', 'x RG 0.5 w x x m x x l S', 'color: red; width: 4px;', 'margin:0 auto; color:red', 'const a = b;', 'Total', 'x the x', 'site/src/a.ts', 'https://a.in/b c']) expect(isWords(s)).toBe(false);
    for (const s of ['Both meet', 'The totals agree; the years do not.', 'Two limits: the income; the value.', 'Page x of x', 'A row of blocks ran past its page.']) expect(isWords(s)).toBe(true);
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

// The two voices (Rahul, 23-12-2026, D-UX-455). Each rule changed or added here has a bad case that fails and the
// domain's own words that pass, so no rule is loosened only to get green.
describe('the two voices: what the website may now say (D-UX-455)', () => {
  it('passes a forecast that a figure may fall or rise, once listed as stock, and still finds the stock beside it', () => {
    expect(run('/x/', '<p>Sales may fall by 10% in a weak year, the DSCR may fall to 1.31 and the rate may rise to 12%.</p>')).toEqual([]);
    expect(run('/x/', '<p>Sales may fall by 10%, so unlock a robust plan.</p>')[0]).toMatch(/"unlock" in its text/);
  });
  it('passes leverage the ratio, a banker’s noun, and still finds leverage the corporate verb', () => {
    for (const s of ['The leverage is high: total outside liabilities are four times the net worth.', 'A lender reads leverage as TOL/TNW, and a higher leverage as more risk.', 'Financial leverage and operating leverage rise together.'])
      expect([s, stockHit(s)]).toEqual([s, undefined]);
    for (const s of ['Leverage your data to grow faster.', 'We leverage the latest tools.', 'It helps you leverage your savings.', 'Leveraging our platform, borrowers apply sooner.'])
      expect(stockHit(s)).toMatch(/leverag/i);
    expect(run('/x/', '<p>We leverage the latest tools.</p>')[0]).toMatch(/stock phrase/);
    expect(run('/x/', '<p>The leverage is 4.2 against a benchmark of 4.0.</p>')).toEqual([]);
  });
  it('passes "bank papers" and "paperwork" on the website (UXR2, set aside in part), and still finds a paper for a document', () => {
    expect(run('/x/', '<p>Keep the bank papers ready before the visit. The paperwork takes a week.</p>')).toEqual([]);
    expect(run('/x/', '<p>Download the paper.</p>')[0]).toMatch(/"paper" in its text/);
    expect(run('/x/', '<p>The papers a lender asks for.</p>')[0]).toMatch(/"papers" in its text/);
  });
  it('passes "fictional" beside a specimen, a sample or a worked example, and still finds a fictional business in running prose', () => {
    expect(run('/x/', '<p>The specimen PDF shows a fictional business, Example Traders.</p>')).toEqual([]);
    expect(run('/x/', '<p>A sample report for a fictional dairy farm.</p>')).toEqual([]);
    expect(run('/x/', '<p>A fictional snack maker borrows ₹10 lakh.</p>')[0]).toMatch(/"fictional" in its text/);
  });
  it('passes the moratorium’s first-use gloss once, and still finds a second gloss or a holiday alone', () => {
    expect(wordHits('A moratorium (a repayment holiday) of six months defers the first instalment.', 'x')).toEqual([]);
    expect(wordHits('A moratorium (a repayment holiday) of six months. Later, the moratorium (a repayment holiday) ends.', 'x').join()).toMatch(/"holiday".*say moratorium/);
    expect(wordHits('The bank gives a repayment holiday of six months.', 'x').join()).toMatch(/"holiday".*say moratorium/);
    expect(wordHits('Closed on a bank holiday', 'x')).toEqual([]);
  });
});

describe('Voice 2: the guards an issued paper is read with (D-UX-455)', () => {
  // Each folk phrase of Rahul's table beside the banker's term for it: the first fails, the second passes.
  const TABLE: [string, string][] = [
    ['Your own money: ₹3,00,000', 'Promoter’s contribution: ₹3,00,000'],
    ['Own money', 'Margin money'],
    ['Loan asked', 'Term loan sought'],
    ['The loan you need', 'Term loan sought'],
    ['The firm asks a term loan of ₹12,00,000.', 'The firm seeks a term loan of ₹12,00,000, repayable in 96 equated monthly instalments.'],
    ['What the project costs', 'Cost of project'],
    ['Where the money comes from', 'Means of finance'],
    ['Cash left to repay the loan', 'Cash available for debt service'],
    ['Year by year: cash for the loan, what is due, and the DSCR', 'Cash available for debt service, debt service and DSCR, year-wise'],
    ['What is due to the bank', 'Debt service'],
    ['The largest loan', 'Maximum eligible loan'],
    ['Worst year', 'Year of lowest DSCR'],
    ['Making goods', 'Manufacturing'],
    ['Buying and selling', 'Trading'],
    ['My own skill', 'Services'],
    ['Owns, turning to cash within a year', 'Current assets'],
    ['Owes within a year', 'Current liabilities'],
    ['Interest before sales start', 'Interest during construction'],
    ['The steps the work goes through', 'Process flow'],
    ['Interest in all', 'Total interest'],
    ['Paid in all', 'Total repayment'],
    ['Owed at the start', 'Opening balance'],
    ['Owed at the end', 'Closing balance'],
    ['where the level is a most', 'where the benchmark is a maximum'],
    ['Step-up EMI (The answer)', 'Step-up EMI (selected)'],
    ['Made with Arthaganit on 14-12-2026 from the figures entered; every figure worked out twice.', 'Prepared using Arthaganit · 14-12-2026'],
    ['A figure is printed only when both agree.', 'Assessed limit against projected bank borrowings and existing limit'],
    ['It is shown as a figure, with no pass or fail.', 'Average 4.46; minimum 2.64, in 2027-28.'],
    ['The DSCR (debt service coverage ratio) is the cash a business has for each rupee due.', 'DSCR = cash available for debt service ÷ debt service.'],
    ['Keep the bank papers ready.', 'The statement is enclosed.'],
    ['We assess the limit at ₹62,00,000.', 'The limit is assessed at ₹62,00,000.'],
    ['Figures as you entered them.', 'Figures as furnished by the borrower.'],
    ['with the debt service of the proposed loan’s fullest twelve months', 'with the proposed loan’s highest twelve-month debt service'],
    ['in 2 tiers, a new one where each applicant’s income stops', 'in 2 tiers. A new tier begins where each applicant’s income stops.'],
    ['₹25,00,000, the maximum the tiers repay', '₹25,00,000, the maximum repayable in tiers'],
    ['subject to the gratuity expected covering it', 'provided the gratuity expected is sufficient to cover it'],
    ['Minimum income that leaves this after the amount retained: ₹2,46,948', 'Minimum income required, after the amount retained: ₹2,46,948'],
    ['its interest is charged on its own line', 'Interest on working capital is shown separately'],
    ['Income required to be reckoned: ₹2,46,948 a month', 'Minimum income required: ₹2,46,948 a month'],
    ['Working capital (cash credit, overdraft) is not a term loan', 'Interest on working capital (cash credit, overdraft) is shown separately'],
    ['Minimum DSCR: the lowest DSCR among the years reckoned.', 'Minimum DSCR (year of lowest DSCR, 2033-34): 1.36'],
    ['Each other option repays the same loan on its own basis, as set out above.', 'Maximum eligible loan and total interest, by repayment option'],
    ['Each tier’s EMI is within its surplus.', 'Each tier’s EMI is the lowest surplus in its months.'],
    ['Short of the benchmark: Current ratio, TOL/TNW.', 'Benchmarks not met: Current ratio, TOL/TNW.'],
    ['Net worth less cash already reckoned', 'Net worth less cash already counted'],
    ['Working-capital interest is reckoned in debt service.', 'Working-capital interest is included in debt service, as per the ready reckoner.'],
    ['Share deferred to the end: not furnished', 'Balloon portion: not furnished'],
    ['Sum repayable at the end: not furnished', 'Bullet repayment amount: not furnished'],
    ['Each ratio is set out as a division, and the first total is divided by the second.', 'Each ratio is computed from the projected statements, in rupees.'],
    ['The DSCR of each year is cash available for debt service divided by debt service.', 'DSCR = cash available for debt service ÷ debt service, year-wise.'],
    ['Profit before interest and tax as a percentage of capital employed, the long-term funds of the promoters and the lenders.', 'Profit before interest and tax as a percentage of capital employed.'],
    ['A.4, where each side is computed', 'A.4, computation of numerator and denominator'],
    ['No estimate of market size or growth is given, as none could be supported by a source.', 'Market size and growth are not estimated.'],
    ['Every line is a figure of the report.', 'Totals and ratios on this sheet are formulas.'],
    ['Cash meets debt service in every month', 'Cash available covers debt service in every month'],
    ['Cash falls short of debt service in some months', 'Cash available falls short of debt service in some months'],
  ];
  it.each(TABLE)('the paper-voice rule: "%s" fails and "%s" passes', (folk, term) => {
    expect(paperVoiceHits(folk).length).toBeGreaterThan(0);
    expect(paperVoiceHits(term)).toEqual([]);
  });
  it('every paper-voice rule is met by a bad case of the table, and a name or an amount is left alone', () => {
    const unmet = (PAPER_VOICE as [RegExp, string][]).filter(([re]) => !TABLE.some(([folk]) => re.test(folk))).map(([, say]) => say);
    expect(unmet).toEqual([]);
    for (const s of ['Example Traders', '₹12,00,000', 'USD 1,000', 'Youth Dairy Farm', 'Wellness Clinic', 'Short of the benchmark of 1.25']) expect([s, paperVoiceHits(s)]).toEqual([s, []]);
  });
  it('stacked possessives: one owner on another fails, one owner at a time passes', () => {
    expect(stackedPossessive('the net present value of the promoters’ flows’ is nil')).toBe('promoters’ flows’');
    expect(stackedPossessive('the firm’s owner’s share')).toBe('firm’s owner’s');
    for (const s of ['the discount rate at which the net present value of the promoters’ cash flows is nil', "It's the firm's first year.", 'Promoters’ IRR and the lender’s benchmark'])
      expect([s, stackedPossessive(s)]).toEqual([s, undefined]);
  });
  it('broken articles: "a most", "sanction loan" and "in few" fail, the whole phrase passes', () => {
    expect(brokenWords('where the level is a most')).toMatch(/"is a most": say a maximum/);
    expect(brokenWords('The bank may sanction loan within a week.')).toMatch(/"sanction loan"/);
    expect(brokenWords('The limit is renewed in few days.')).toMatch(/"in few": say in a few/);
    expect(brokenWords('where the benchmark is a maximum; the bank sanctions a loan in a few days; at most 75% of the cost')).toBeUndefined();
  });
  it('a space before a comma or a full stop fails in rendered text; a decimal, a cell’s edge and a figure pass', () => {
    expect(spaceBeforePoint('Total repayment: ₹35,91,148 , the loan and its interest')).toBe('8 ,');
    expect(spaceBeforePoint('The DSCR is 1.53 .')).toBe('3 .');
    expect(spaceBeforePoint('Total repayment: ₹35,91,148, the loan and its interest. A margin of .5 points | . | 1,200')).toBeUndefined();
  });
  it('a page: a mark parted from its word by a tag and a line break fails; set against its word, or after a link, it passes', () => {
    // The home's seven parts as they were built: a drawing and a line break between "Cash flow" and its comma, the dial's figure and the split letters in the text.
    const was = '<p><span class="part"><span class="p-flow">Cash flow</span><svg><path d="M0 5" /></svg>\n ,</span> <span class="part">ratios<span aria-hidden="true"><b>1.36×</b></span>\n ,</span> <span class="part"><span class="sr-only">projections</span><span aria-hidden="true"><span>p</span><span>r</span><span>o</span><span>j</span><span>e</span><span>c</span><span>t</span></span>\n ,</span></p>';
    const now = '<p><span class="part"><span class="p-flow">Cash flow,</span><svg><path d="M0 5" /></svg></span> <span class="part">ratios,<span aria-hidden="true"><b data-ch="1.36×"></b></span></span> <span class="part"><span class="sr-only">projections,</span><span aria-hidden="true"><span data-ch="p"></span><span data-ch="r"></span></span></span> and <span>estimates.</span></p>';
    expect(pointSpaces(was)).toEqual(['flow ,', 'ratios1.36× ,', 'projectionsproject ,']);
    expect(run('/', was).filter((m) => /space before a comma|split into letters/.test(m))).toHaveLength(4);
    expect(flowText(now)).toBe('| Cash flow, ratios, projections, and estimates. |');
    expect(pointSpaces(now)).toEqual([]);
    expect(run('/', now).filter((m) => /space before a comma|split into letters/.test(m))).toEqual([]);
    // A link or bold before the mark is one flow; a table's cells are parted; a decimal is no full stop.
    expect(pointSpaces('<p>Read the <a href="/dscr/">DSCR guide</a>. A <strong>term loan</strong>, then .5 points.</p><table><tr><td>Sales</td><td>.</td></tr></table>')).toEqual([]);
    expect(splitWord('The form reads C M A f o r m s here')).toBe('C M A f o r m s');
    expect(splitWord('Form A B of the CMA; plan a b c; I owe a sum')).toBeUndefined();
    expect(splitWord('A sheet with columns A B C D E F G H and rows')).toBeUndefined();
    expect(splitWord('columns A B C D E then p r o j e c t')).toBe('p r o j e c t');
  });
  it('the service-unit guard: a service never sells by the piece, a maker may', () => {
    expect(serviceUnitHit('Hotel and lodging', 'Rooms | 40 pieces a day | ₹2,500 per piece')).toBe('40 pieces');
    expect(serviceUnitHit('Services', 'Unit | piece')).toMatch(/piece/);
    expect(serviceUnitHit('Hotel and lodging', 'Product | Unit | Price\nRooms let | room-night | 2,500')).toBeUndefined();
    expect(serviceUnitHit('Manufacturing', 'Steel chairs | 1,200 pieces a month')).toBeUndefined();
    // UX-80.1: a hotel's restaurant is counted per occupied room night, never in bare room nights.
    expect(bareRoomNights('Restaurant, food and soft drinks | 494 room nights')).toBe('494 room nights');
    expect(bareRoomNights('₹3,500 per room night; ₹1,225 per room night, restaurant, food and soft drinks')).toBe('per room night');
    expect(bareRoomNights('Restaurant, food and soft drinks | 494 occupied room nights a month at ₹1,225')).toBeUndefined();
    expect(bareRoomNights('₹3,500 per room night; ₹1,225 per occupied room night, restaurant, food and soft drinks')).toBeUndefined();
    expect(bareRoomNights('Room nights | 494 room nights')).toBeUndefined();
    expect(bareRoomNights('Example Hotel proposes to offer two services: room nights; and restaurant, food and soft drinks.')).toBeUndefined();
  });
  it('mixed paise and whole rupees in one column fail; all to the paisa, or none, pass', () => {
    expect(mixedPaise(['11,900.55', '5,310', '2,400.00'])).toBe(true);
    expect(mixedPaise(['11,900.55', '5,310.00', '2,400.00'])).toBe(false);
    expect(mixedPaise(['11,900', '5,310', '0'])).toBe(false);
    // A nil, a dash and a head are no amounts.
    expect(mixedPaise(['11,900.55', '0', '—', 'Rate'])).toBe(false);
  });
  it('a stale "N pages" fails against the built count; the measured count passes', () => {
    expect(stalePages('A 12-page sample report; see all 12 pages.', 13)).toEqual(['12-page', '12 pages']);
    expect(stalePages('The 13-page sample; all 13 pages.', 13)).toEqual([]);
  });
  it('reads the built site’s counts: a sample’s own page and its row on /samples/, each against the PDF it offers', () => {
    const built = { '/samples/project-report/kiran-packaging-sample.pdf': 13, '/samples/cma-data.pdf': 5 };
    const own = (n: number) => ({ path: '/samples/project-report/', html: `<title>A sample project report, ${n} pages as a PDF</title><main><a href="/samples/project-report/kiran-packaging-sample.pdf">Download</a><h3>Contents, ${n} pages</h3></main>` });
    const index = (n: number) => ({ path: '/samples/', html: `<main><ul><li><a href="/samples/project-report/">Sample project report</a><p>${n} pages</p></li><li><a href="/samples/cma-data.pdf">CMA data</a><p>5 pages</p></li></ul></main>` });
    expect(pageCountViolations([own(13), index(13)], built)).toEqual([]);
    const v = pageCountViolations([own(12), index(12)], built);
    expect(v).toHaveLength(2);
    expect(v[0]).toMatch(/^\/samples\/project-report\/: "12 pages" where the built sample \/samples\/project-report\/kiran-packaging-sample\.pdf has 13 pages/);
    expect(v[1]).toMatch(/^\/samples\/: "12 pages"/);
    // A page offering several samples states no one count: a guide that says "2 pages" of something else is not read.
    expect(pageCountViolations([{ path: '/pricing/', html: '<main><a href="/samples/cma-data.pdf">a</a><a href="/samples/project-report/kiran-packaging-sample.pdf">b</a><p>2 pages</p></main>' }], built)).toEqual([]);
  });
});
