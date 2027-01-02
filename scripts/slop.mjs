/**
 * The slop check (SLOP1, D-TECH-144; Rahul, 13-12-2026: "record it and enforce checks for it so that we dont accidently
 * build ai slop again in future"). It reads every built page's main text (site/dist, after `npm run build`) and fails on
 * the marks of text written by rote rather than for the reader, each a finding of ledger UX-50:
 *  1. the stock phrases of machine copy (seamless, unlock, empower, delve, hassle-free…), anywhere, title and description too;
 *  2. a page that compares us with, or runs down, the people who make these papers for a living: accountants and
 *     consultants are our users (D-BIZ-56); on Prices, any mention of a chartered accountant at all;
 *  3. formula headings: more than two on a page opening What, Why, How, Who, Where or When, or one built "X, never Y";
 *  4. a sentence of six words or more said twice on one page;
 *  5. a list of four or more rows that all end in the same three words or more;
 *  6. a paragraph over 120 words;
 *  7. "Rs." in a page's text, where the tools say ₹;
 *  8. the legal template's marks ("Last changed", "· Policies") on a page that is not a legal one;
 *  9. a stock phrase, a dig at accountants, "Rs." or "Not understood" in the words the tools draw in the browser (every
 *     string and template literal of two words or more in the built scripts, read by a real JavaScript parser), which the
 *     pages' HTML does not hold: the tools' steps, answers and the PDF, Word and Excel copies made from them (UXR2, COPY7);
 * 10. "Not understood", the error that names neither the box nor what to type (COPY4 replaced it with `misread`);
 * 11. a heading or a field's label put as a question, on a page (h1 to h6, summary, caption, legend, label) or in a tool's
 *     script and its source (a `label`, `legend` or `choice`, a `<label>`, the walk's `choice(…)`, SLOP5), its PDF, Word
 *     and Excel copies (a heading's property, a heading element's child, a …TITLE constant, a data file's heading field):
 *     a report names its parts, it does not ask (SLOP3, O19; Rahul, 14-12-2026: "Remove all question headings");
 * 12. a house idiom (`IDIOM`: "in step" for synced, "sealed" for encrypted), anywhere rules 1, 2, 7 and 10 read, and in
 *     the Worker's replies (O20, O21).
 * Rules 1, 2, 7, 10 and 12 read, besides the text of <main>: the title and description, the Open Graph fields, the words
 * held in attributes (aria-label, title, alt, placeholder) and the header and footer, once a build (COPY7).
 * `slopViolations` and `bundleViolations` are pure, for tests/slop.test.ts; run on its own (`npm run slop`) it reads site/dist. The skill
 * `no-slop` says what each rule guards and how to fix a finding: rewrite the words, never loosen the rule to pass.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { plainHits } from './plain-words.mjs';

/** The legal pages: the only ones that carry "Last changed" and "· Policies" (UX-50.1). */
export const LEGAL = ['/privacy/', '/terms/', '/not-advice/', '/refunds/', '/delivery/'];

/** Stock phrases of machine-written copy. Each says nothing a plain word would not (UX-50.4, docs/DESIGN.md "No AI slop"). */
export const STOCK = [
  'seamless', 'seamlessly', 'unlock', 'unlocks', 'empower', 'empowers', 'empowering', 'elevate', 'elevates', 'delve',
  'robust', 'cutting-edge', 'game-changer', 'game-changing', 'in today’s', "in today's", 'look no further', 'whether you’re', "whether you're",
  'at your fingertips', 'hassle-free', 'effortless', 'effortlessly', 'streamline', 'streamlines', 'supercharge', 'revolutionise', 'revolutionize',
  'revolutionary', 'harness', 'tailored', 'peace of mind', 'world-class', 'best-in-class', 'one-stop', 'state-of-the-art', 'next-level',
  'take it to the next level', 'we’ve got you covered', "we've got you covered", 'say goodbye to', 'unleash', 'embark', 'journey', 'navigate the',
  'in the realm of', 'a testament to', 'it’s worth noting', "it's worth noting", 'rest assured', 'designed with you in mind', 'like never before',
  'simply put', 'transform your', 'trusted by', 'join thousands', 'foster', 'fosters', 'utilize', 'utilise', 'facilitate', 'facilitates',
  'comprehensive', 'tapestry', 'paramount',
  // The whole-site review's words (UXR2, ledger UX-51 C; Rahul, 13-12-2026: "Replace AI-SLOP words and phrases like
  // paper"): a loan document is a report, a statement, a schedule or a PDF.
  'paper', 'papers', 'fictional', 'covers every angle', 'zero guesswork', 'ready in minutes', 'worked out in the open',
  'lives at this address', 'not given yet', 'it sets the tax', 'to weigh it', 'a lender weighs', 'weighs every', 'weighing ways',
  'the most they can', 'start my own', 'worth weighing',
  // The credit notes of 01-01-2027: the stems their phrases turn on, since a whole phrase misses its next form
  // ("streamlining your loan", "a holistic view"). "Unlocked" stays plain: a tool is unlocked once it is paid for.
  'streamlining', 'streamlined', 'unlocking', 'elevating', 'harnessing', 'empowered', 'empowerment', 'holistic', 'holistically',
  'frictionless', 'next-generation', 'next-gen', 'synergy', 'synergies', 'bank-friendly', 'healthy financials',
  'financial wellness', 'smart financial', 'optimise your', 'optimize your',
];
const STOCK_RE = new RegExp(`(?<![\\p{L}-])(${STOCK.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}-])`, 'giu');
/** Paper the stuff a box is made of (a box maker's report: kraft paper, the paper dealer), plain words and never a document. */
const PAPER_STUFF = /\b(?:kraft|waste|buying|for|printing and)\s+paper\b|\bpaper\s+(?:dealers?|stores?|prices?|costs?|mills?|reels?|board|plates?|cups?|bags?)\b/i;
/** A seamless joint is the builder's word for one that does not show (a solid-surface counter), never the salesman's. */
const TRADE = /^seamless\s+joints?\b/i;
/** A lever or a slider with its lock ticked is unlocked: the act itself, in Rahul's own words (DESK-DSCR). Anything else unlocked is the salesman's. */
const LOCKED = /^unlock\s+(?:a|one|the)\s+(?:lever|slider)s?\b/i;
/**
 * The two voices (Rahul, 23-12-2026, D-UX-455), which set aside part of UXR2: on the website "bank papers" is what a
 * borrower calls the file a bank asks for, and passes ("paperwork" is its own word and never matched); an issued paper
 * still says report, statement or document (`PAPER_VOICE`).
 */
const BANK_PAPERS = /\bbank\s+papers?\b/i;
/** A specimen or a sample may say its business is fictional: that is the mark Rahul asks them to carry (CLAUDE.md, SEO standard 5). */
const SPECIMEN = /\b(?:specimens?|samples?|worked examples?|demo(?:nstration)?|case stud(?:y|ies))\b/i;
/** Leverage the ratio (TOL/TNW, "the leverage is high") is a banker's noun and passes; the corporate verb ("leverage your data") never does. */
const LEVERAGE = /\b(?:to|can|could|will|would|should|may|we|you|they|and|helps?|lets?) leverag(?:e|es|ing)\b|\bleveraging\b|(?<!\b(?:the|its|their|this|that|a|of|financial|operating|total|high|low|higher|lower|and|or) )\bleverages? (?:the|our|your|its|their|this|that|these|those|an?|every|each|all)\b/i;
/** The first stock phrase in a text, or none. A row's name ("PAPER1d") is not words: a letter or digit after a phrase means it is part of a longer name. */
export const stockHit = (s) => {
  for (const m of s.matchAll(STOCK_RE)) {
    if (TRADE.test(s.slice(m.index)) || LOCKED.test(s.slice(m.index))) continue;
    if (/^papers?$/i.test(m[1]) && PAPER_STUFF.test(s.slice(Math.max(0, m.index - 16), m.index + m[1].length + 9))) continue;
    if (/^papers?$/i.test(m[1]) && BANK_PAPERS.test(s.slice(Math.max(0, m.index - 6), m.index + m[1].length))) continue;
    if (/^fictional$/i.test(m[1]) && SPECIMEN.test(s.slice(Math.max(0, m.index - 80), m.index + 90))) continue;
    return m[1];
  }
  return s.match(LEVERAGE)?.[0];
};

/** A comparison with, or a dig at, accountants and consultants: our users (D-BIZ-56, UX-50.8). */
const DIG = /\bpay(?:ing)? someone\b|\bwait(?:ing)? (?:for )?days\b|\binstead of (?:a |an |your )?(?:CA|chartered accountant|accountant|consultant)s?\b|\bno need (?:for|of) (?:a |an )?(?:CA|chartered accountant|accountant|consultant)\b|\bwithout (?:a |an )?(?:CA|chartered accountant|accountant|consultant)\b|\bcheaper than\b|\bfraction of the (?:cost|price|fee)\b|\b(?:CA|accountant|consultant)['’]?s? fees?\b|\bsave (?:on|the) (?:CA|accountant|consultant)/i;
const CA = /\bCA\b|chartered accountant/i;

const RS = /\bRs\.\s?\d/;
/**
 * House idioms (SLOP3, O20; Rahul, 14-12-2026: "you say keeping in step. This is again AI slop. I don't understand"):
 * words the site made up for a plain thing. Each is listed only once every place it stood is rewritten; never listed to
 * pass. Sealed packing ("sealed and coded") and a signature and seal are a trade's own words and pass.
 */
export const IDIOM = [
  // Rahul, 29-12-2026 (D-UX-463, skill plain-finance-copy): a riddle told to avoid the standard term. The terms themselves
  // (variable cost, fixed cost, principal, existing EMI, loan-to-value, contribution margin) always pass.
  [/\b(?:costs?|expenses?) that (?:rises?|goes? up|moves?|grows?) (?:with|as) (?:the )?(?:sales|output|them|it)\b/i, 'say variable costs'],
  [/\bEMIs? already running\b/i, 'say existing EMI'],
  // DESK-SCHED, 01-01-2027: the cash schedules' first words.
  [/\bthinnest (?:one|month|quarter|year|instalment)\b/i, 'say the month with the lowest cash'],
  [/\bcloses? the rest\b/i, 'say repay the rest of the loan'],
  // ELIG-BOOST (UX-113): the loan eligibility's ways to raise a loan. Rahul's own corrections are in scripts/plain-words.mjs.
  [/\bfunds the purchase\b/i, 'say cover the shortfall'],
  [/\bper month in hand raises\b/i, 'say monthly take-home pay'],
  [/\bto close it leaves\b/i, 'say closing it takes ₹X and leaves ₹Y'],
  [/\bruns through the new loan\b/i, 'say counted for the whole term of the new loan'],
  [/\b(?:comes|come) off the room\b/i, 'say deducted from the income available for the EMI'],
  [/\bno loan works on\b/i, 'say no loan amount fits'],
  [/\btyped, stands instead\b/i, 'say a figure you enter replaces it'],
  [/\b(?:lakh|crore) per year of it\b/i, 'name the income band: when the income is up to …'],
  [/\bjudges? the business[’']s cash\b/i, 'say assess repayment capacity'],
  [/\bthe example worked on this page\b/i, 'name the case'],
  [/\bthe day this page is built\b/i, 'say the day this page was last updated'],
  [/\bopens on this case\b/i, 'say opens with this sample’s figures'],
  // AIO3's reader (29-12-2026): house shorthand for a limit, a repayment and a lender's policy.
  [/\bsalary[’']s limit\b/i, 'say income-based limit'],
  [/\blimit is the loan\b/i, 'say the loan is the lower of the two limits'],
  [/\bShare RBI allows\b/i, 'say largest loan, % of value'],
  [/\bloan to look at\b/i, 'say loan to apply for'],
  [/\bInterest still paid\b/i, 'say total interest'],
  [/\bThe last adds\b/, 'name which break-even it is'],
  [/\bband goes by\b/i, 'say the percentage depends on the size of the loan'],
  [/\b(adding|closing) [^.]{0,60}\bmakes room\b/i, 'say leaves more for the new EMI'],
  [/\bcredited to the bank after\b/i, 'say credited to your bank account'],
  [/(\d\.\d\d|level) commonly asked\b/i, 'say banks commonly ask for'],
  [/\bweighs a year\b/i, 'say gives a year the same weight'],
  [/\bYear \S+ is the tightest\b/i, 'say has the lowest DSCR'],
  [/\bneed room (each|every) month\b/i, 'say need a lower payment each month'],
  [/\bAs the (lender|bank)[’']s policy says\b/i, 'say as per the bank’s policy'],
  [/\bbank want the\b/i, 'say gives the bank a reason to lend'],
  [/\bcomes straight out of the cash\b/i, 'say reduces the cash left for the EMI'],
  // AIO2's reader (29-12-2026): house shorthand for a grant, a limit and a way through a page.
  [/\bshare inside it\b/i, 'say includes the grant amount'],
  [/\bcap removes\b/i, 'say the grant is capped, so you get … less'],
  [/\bleaves out farming\b/i, 'say does not guarantee farm loans'],
  [/\bseats sell\b/i, 'say the restaurant sells'],
  [/\bon both sides of ₹/i, 'say some above and some below'],
  [/\bsource of the money does not matter\b/i, 'say whatever money you repay from'],
  [/\bCarry this loan\b/i, 'say Open this loan in'],
  [/\bstarting case\b/i, 'name the business in the calculator'],
  // DESK-ELIG's slop-reader (28-12-2026): the income "carries", a rise "outlasts", papers "tell one story".
  [/\btells? (?:one|the same) story\b/i, 'say the figures agree'],
  [/\bcarr(?:y|ies) much of\b/i, 'say makes up a large part of'],
  [/\brises? outlasts?\b/i, 'say the tenure becomes too long'],
  // UX-104's reader: clipped names on the eligibility desk.
  [/\bBalloon share\b/, 'say Balloon, % of the loan'],
  [/\bbeyond the income\b/i, 'say above what the income supports'],
  [/\bsupport it to the end\b/i, 'say in a later period the EMI is more than the income supports'],
  [/\bat retirement from the benefits\b/i, 'say from the retirement benefits'],
  [/\bEMI may not take\b/i, 'say share of the rent kept back'],
  [/\bThe most kept\b/i, 'say maximum take-home kept'],
  [/\bhas no money against it\b/i, 'say is not yet funded'],
  [/\bReadings on the\b/, 'say computed on the'],
  // Gate 2's slop-reader (28-12-2026): the banking term, or the thing itself, is the plainer word.
  [/\b(?:a|the) short case\b/i, 'say a case below the benchmark'],
  [/\bhousehold sum\b/i, 'say household expenses'],
  [/\b(?:trade|business) (?:itself )?locks? up\b/i, 'say the working capital gap'],
  [/\bsuppliers carry\b/i, 'say suppliers’ credit pays for'],
  [/\bbooks are read\b/i, 'say the bank examines the balance sheet'],
  [/\blooks comfortable\b/i, 'give the ratio and the level'],
  [/\bstop the calculator\b/i, 'say load that step'],
  [/\btap an item off\b/i, 'say switch off a deduction'],
  [/\bwhat the loans take\b/i, 'say principal and interest due'],
  [/\bwhat the income repays\b/i, 'say the income limit'],
  [/\bcash (?:short for|left after) the loan\b/i, 'say instalments, not the loan'],
  [/\bhousehold lives on it\b/i, 'say the owner takes it home'],
  // UX-99's slop-reader (27-12-2026): each reads as something else, or says less than it means.
  [/\bany slip misses\b/i, 'say any drop misses a benchmark'],
  [/\binstalments fall too fast\b/i, 'say each year’s instalments are too high'],
  [/\bstands? against no cash\b/i, 'say when no cash is left to pay them'],
  [/\bThe limit[’']s rate\b/, 'the box is named "Interest rate on the limit"'],
  // UX-96's slop-reader (26-12-2026): it does not say what is capped.
  [/, the whole within\b/i, 'name what stays within the limit: Remaining tenure stays within 180 months'],
  // REPORT37-W4's slop-reader (26-12-2026): made-up words round the fine-tuning cockpit, the notepad and the write-up.
  [/\bSurvives sales\b/i, 'say it meets the benchmarks with sales that much lower'],
  [/\bPartly cushioned\b|\bNo cushion yet\b/i, 'say the change in sales, costs or rate before a benchmark is missed'],
  [/\bLet the officer\b/i, 'name what the buttons do'],
  [/\bOne tap sets\b/i, 'say Choose one to set'],
  [/\bshock an? .{0,40}should take\b/i, 'name the test'],
  [/\bpast the usual\b/i, 'say longer than usual'],
  [/\bover its usual share\b/i, 'say how far it is above what share of the cost'],
  [/\bonce the figures agree\b/i, 'say what is needed for the figures'],
  [/\ba name and some words\b/i, 'say a name and text'],
  [/\bHow far (each|it) can slip\b/i, 'say Sensitivity'],
  // VOICE1-SITE Batch 4 slop-reader (24-12-2026): folk stand-ins left on the policies, the scheme guides and the industry workbenches.
  [/\bowner[’']s margin\b/i, 'say margin money'],
  [/\brate and the years\b/i, 'say the rate and the tenure'],
  [/\bpayment’s days end\b/i, 'say the payment’s validity ends'],
  [/\bsave in the cases\b/i, 'say except in the cases'],
  [/\bWhat you type is calculated\b/i, 'say the figures are calculated'],
  [/\bNo month without milk\b/i, 'say milk sales every month'],
  [/\bcosts must come first\b/i, 'say raise the price or cut costs first'],
  [/\bfalls under a bank’s own\b/i, 'say it needs a bank’s own term loan'],
  [/\bowner’s own contribution\b/i, 'say the owner contributes'],
  [/\bas read for the\b/i, 'name the Act and stop'],
  [/\bsales buy each\b/i, 'say sales pay for each'],
  [/\bin interest on one EMI\b/i, 'say interest with a fixed EMI'],
  [/\bwhere their rate stops\b/i, 'say what the rate leaves out'],
  [/\bCost PMFME counts\b/i, 'say Eligible project cost'],
  [/\bWork the grant\b/i, 'say Calculate the grant'],
  [/\ba day, a (buffalo|hen)\b/i, 'say the yield or the feed per buffalo or per hen'],
  [/\bFlat rate,? on the reducing balance\b/i, 'say the flat rate’s reducing-balance equivalent'],
  [/\brepaid in it fell due\b/i, 'say the principal due in the year is read from the previous year’s balance sheet'],
  [/\bowners’ share\b/i, 'name the figure: margin money'],
  [/\bthe cost and finance\b/i, 'say the project cost and means of finance'],
  [/\bEverything is calculated\b/i, 'say every figure is calculated'],
  // VOICE1-SITE slop-reader (24-12-2026): folk stand-ins left on the tools' screens.
  [/\bnot the repaying\b/i, 'say repayment capacity'],
  [/\bcannot fall at all before\b/i, 'say any fall in sales makes a ratio miss its benchmark'],
  [/\bshortfall from you\b/i, 'say you contribute the shortfall as margin money'],
  [/\bwhat the promoters have invested\b/i, 'say the promoters’ capital'],
  [/\bwho signs the loan\b/i, 'say the borrower'],
  [/\brates in law\b/i, 'say the statutory rates'],
  [/\bblank to use it\b/i, 'say leave this blank to use the maximum'],
  [/\bcalculated as typed\b/i, 'say calculated as entered'],
  [/\bthe rest you pay yourself\b/i, 'say the rest is your down payment'],
  // PR #683 slop-reader (22-12-2026): the papers' annexure notes in a bank's terms.
  [/\bneither missed nor taken twice\b/i, 'say it is counted once (DESK-DSCR)'],
  [/\btax worked again on\b/i, 'say with tax recomputed (DESK-DSCR)'],
  [/\bborrowings read (?:lower|higher)\b/i, 'say the DSCR is lower on all borrowings (DESK-DSCR)'],
  [/\bthe years that size the loan\b/i, 'say the years used to work out the loan (DESK-DSCR)'],
  [/\bthe method behind the figures\b/i, 'say the basis of computation'],
  [/\bcoverage readings\b/i, 'say other coverage measures'],
  [/\bworking capital (?:each|the) year calls for\b/i, 'say the working-capital requirement for each year'],
  [/\bbeside the project[’']s own assets\b/i, 'say in addition to the project assets'],
  // EQ ledger slop-reader (20-12-2026): stand-ins on the guides' equation rows.
  [/\bfirm[’']s own working capital\b/i, 'say net working capital'],
  [/\binterest as it runs\b/i, 'say interest at today’s EMI'],
  [/\bstays? tied up all the same\b/i, 'say even so, and give the reason in its own sentence'],
  // B1-3 slop-reader (20-12-2026): stand-ins for the report's own terms, cash available and debt service.
  [/\bfalls? due to the bank\b|\bdue to the bank \(B\)/i, 'say cash available (A) and debt service (B)'],
  // UX-63.3: Rahul's word for the owners' loans is quasi capital.
  [/\bself loans?\b/i, 'say quasi capital'],
  // SEO-READY slop-reader: a claim of what lenders want that no one stated.
  [/\blaid out as a lender (?:reads|expects)\b|\bas a lender expects (?:it|them)\b/i, 'name the format or say nothing'],
  [/\band the chapter says it\b/i, 'say where the words go'],
  [/\bfor as planned\b/i, 'say what the move does'],
  [/\b(?:keep(?:s|ing)?|kept|stay(?:s|ing)?|travel(?:s|ling)?) in step\b|\bin step (?:on|across|at|now)\b|\bnot in step\b|\bevery (?:later )?(?:year|line) in step\b|\bin step with sales\b|, [^,]{0,40} in step\.?$/i, 'say synced, or the plain rule ("in proportion", "at the same days")'],
  [/\bsealed\b/i, 'say encrypted'],
  // SLOP4 (O20, O24; the readers' list in docs/reviews/SLOP3/): each phrase rewritten everywhere it stood, then listed.
  [/\b(?<!(?:bank|public|national|school|festival) )holidays?\b/i, 'say moratorium'],
  [/\berrs? (?:low|high|on the side)\b|\bon the careful side\b/i, 'say conservative, understated or overstated'],
  [/\bfunds (?:still )?to find\b/i, 'say funding gap'],
  [/\bin pencil\b|\bbooks['’] own shape\b/i, 'say estimated or assumed'],
  // Row 14 slop-reader (21-12-2026): "settled" for a full year.
  [/\b(?:a|of|the|once) settled\b(?! first)|^settled, /i, 'say from the second year, or a full year'],
  [/\bat full running\b|\brunning full\b|\bstill running up\b/i, 'say at full capacity, or building up'],
  [/^(?:Holds until|Hits:)|\bNot said\b|\bas you said\b|, as typed\b|\bthe books typed\b/, 'name the measure; say entered, or not entered'],
  [/\btwo ways of working (?:this )?out\b/i, 'say the two independent calculations'],
  // REPORT37-W3's reader (26-12-2026): folk words for the loan's disbursement, security and margins; each rewritten where it stood.
  [/\bstands unpaid\b|\bwhat lifts\b|\bturns the year\b|\bwould bring it up\b|\bmore than the share allows\b|\bsit unused\b|\bcreated out of the loan\b|\bscale that falls\b|\bshare the scheme asks\b|\bwhat the (?:later|other) ones leave\b|\bwhat yours can\b|\bthe ones yours has\b|\bcounted at less\b|\bland left out\b|\breport keeps the\b|\btyped by the reader\b|\bListed apart\b|\byours to use\b/i, 'name the thing in the bank’s own term; say excluding land, the report uses, entered from'],
  // DESK-CMA's reader (26-12-2026): clipped or backward words for a shortfall, a cushion and holding days.
  [/\b(?:drop|fall|rise) held\b|\bcash closes\b|\bcash for (?:the )?term loans is\b|\bcash for interest is\b|\bless (?:cash )?than nil\b|\bmissed beyond\b|\bin even steps\b|\bno (?:faster|slower) than \S{1,12} days\b/i, 'say what is short and by how much; closing cash is negative; at least or at most so many days'],
  // TRUST slop-reader: the second computation called a route; a layout no lender stated; a rule with "its reason stated".
  [/\b(?:two|both|second|first) routes?\b|\bthe way lenders expect\b|\bits reason stated\b/i, 'say the two independent calculations, the second calculation; name the format or say nothing; with its reason'],
  [/\bthings go(?:ing)? (?:much )?worse\b|\bwhy here and now\b|\bwhat could go wrong\b/i, 'say sensitivity, a downturn, risks and mitigants'],
  [/\b(?:lender|bank)s? reads?\b|\bas the lender works it\b|\bthe one to read\b/i, 'say checks, expects, asks for or calculates'],
  [/\bone purse\b|\bwear and tax\b|\bworn machines\b|\bthe profit the tax sees\b|\bno buyer would pay\b|\bowners lent the business\b|\bowes and owns\b|\bmoney turns\b|\bprofit kept\b|\btop divided by\b/i, 'use the trade’s own term: depreciation, taxable profit, intangible assets, unsecured loans from promoters, liabilities, retained profit'],
  [/\bleast to spare\b|\btightest stretch\b|\bheaviest year\b|\bthin against\b|\bshort-term cushion\b|\bthe cushion\b|^Earns (?:enough|too little)\b|\bHold what you cannot\b|\bthe answer holds\b|\bhow the report holds\b|\bpulls the \w+ around\b|\brate climbs\b/i, 'name the measure: lowest surplus, current ratio, interest cover, DSCR'],
  [/\broom for (?:the |an |a )?(?:new )?EMIs?\b|\bRoom to spare\b|\b(?:over|fit|within) its room\b|\bleast room\b|\bwith room in every\b|\bNo room:/i, 'say surplus or headroom'],
  // WB1's reader (19-12-2026): a folksy table heading and the guarantee cover shortened to 'the cover'.
  [/\bif the costs move\b|\b(?:inside|in) the cover\b/i, 'name the measure: break-even as the variable cost changes; covered by the guarantee'],
  // SEO15's reader: labels made up for plain things on the home loan pages.
  [/\bwhat the answer takes\b|\bhome it buys\b|\bas facts\b|\bon the low side\b/i, 'say assumptions, home price, your details, lower'],
  [/\bthin year\b|\bas much as a heavy one\b|\bset the pencil\b|\b(?:year|books)['’]s? own shape\b|\bhow it is paid for\b|\bas entered (?:it|them)\.|\bconservative by\b|\ba cost of its years\b|\bwhat it owns\b|\bowes against\b|^What (?:you|the owners) would do\b/i, 'say weak year, the estimate, means of finance, balance sheet, assets, mitigation'],
  [/\bmake an account\b|\bmaking your account\b|\bshow it is you\b|\ba little about you\b|\bTell me about\b|\bdraws itself\b|\bpeels off\b|\bNo lever\b|\bthe cover (?:falls|stays|is \d)|\bgoes up once\b|\bwaiting for you\b|\ba tap away\b|\bScroll to find out\b|\bdo the rest\b|\bwhat goes in and what comes out\b|\bif you like\b|\btold us of\b|\bMend it\b|\bor a slip\b|\bnot judged\b|\(our rule\)|\bto live on\b|\bthe most you can(?=\s*[:,.]|$)|\bfirm['’]s look\b|\bwhat backs it\b|\b(?:Units|Services) of this kind\b|, save (?:those|these|a bare|the bare)\b/i, 'say the plain thing: create an account, confirm, pending, optional, drawings, household expenses, your maximum, branding, evidence'],
  // B1-2's reader (20-12-2026): the turnover method's ₹5 crore ceiling called a line, the two methods called both ways.
  [/\b(?:inside|within) (?:that|the) line\b|\bthe line, so lenders\b|\bworked both ways\b/i, 'name the figure (₹5 crore), name the two methods'],
  // UX-65 (20-12-2026): a hedge against a rule we have read and cite sends the reader to check us; a stand-in for the owner's share names it.
  [/\billustrative (?:until|unless) (?:checked|RBI)|\bmarked illustrative until\b|\bless a part the owner\b|\ba part the owner must\b/i, 'cite the source read; name the owner’s share and its size'],
  // SEO2b (16-12-2026): the slop-reader's read of the four new guides; each rewritten where it stood, then listed.
  [/\bcosts? that (?:move with sales|stays? put)\b|\bcontribution share\b|^Work the (?:\w+ )?(?:EMI|fee|limit|grant|margin money|break-even|loan)\b|\bworked on a case\b/i, 'say variable costs, fixed costs, contribution margin, calculate, or a worked example'],
  // SEO2c (17-12-2026): the slop-reader's read of the six new guides; each rewritten where it stood, then listed.
  [/\bstands? over it\b|\bstops? more interest\b|\bthe exit at retirement\b|\bthe share kept\b(?! for)|\bone loan three ways\b|\bthe house in all\b/i, 'say comes out higher, saves more interest, the loan ending at retirement, the share of income kept for the household, three repayment methods, total cost'],
  // DAIRY2 (19-12-2026): the slop-reader's read of the dairy page; each rewritten where it stood, then listed.
  [/\b(?:then )?rests for about\b|\bthe other rests\b|\btable reads (?:a|an|the|it|each)\b/i, 'say is dry (an animal not in milk), and treats (how a table counts a thing)'],
  // DSCR-WB (20-12-2026): the slop-reader's read of the DSCR guides' workbench.
  [/\bcash on top\b|\bDSCR is set small\b/i, 'name the figure: cash in the ratio, or say the DSCR comes out high'],
  // B1-1 (20-12-2026): the slop-reader's read of /cma/excel/.
  [/\bbusiness[’']s own part\b|\bholds numbers, not formulas\b|, not more bank borrowing\b/i, 'say margin from the business, holds values only, and leave out the "not" tail'],
  // 6a (20-12-2026): the slop-reader's read of /cma/working-capital/; each rewritten where it stood, then listed.
  [/\bfresh debtors\b|\bpaid stock\b|\bthe trade frees\b|\bstands? on its own base\b|\bnon-bank dues\b|\b(?:figures|numbers) the calculator opens on\b|\bbrings one part\b|\ba part of the gap\b/i, 'say debtors within 90 days, stock paid for, cash freed by supplier credit, other current liabilities, and name the margin and its size'],
  // B1-6 (21-12-2026): the slop-reader's read of /projections/balance-sheet-for-bank-loan/; each rewritten where it stood, then listed.
  [/\bcash bridge\b|\bstill to be found\b|\bmade-up loan\b|\bcash (?:locked in|freed from) (?:its )?trade\b|\bwear cuts\b|\ba plug is\b/i, 'say the year’s cash flow, funding gap, an invented loan, increase or decrease in working capital, depreciation, a balancing figure'],
  // Row 13 (21-12-2026): the slop-reader's read of the poultry page; each rewritten where it stood, then listed.
  [/\bmoney in less money out\b|\bcash to carry\b|\bthe layout a bird\b/i, 'say net cash, the working capital a batch needs, the space for each bird'],
  // REPORT37-W1 (25-12-2026): the slop-reader's read of the working capital, tenure and Make it work words; each rewritten, then listed.
  [/^Besides, (?:the|a)\b|\bworked out from the days\b|\bmargin leaves\b|\bcannot mend\b|\bprice of what is sold\b|\ba year too little\b|\bcombine one with a way above\b|\bbrings it within\b/i, 'say also, from your stock, debtor and creditor days, the loan can be up to, will not remove this loss, the selling price, short of what the loan needs, one of the options above, reduce it to N or less, a salon'],
  // AIO1 (28-12-2026): the slop-reader's read of the Mudra, CGTMSE, PMEGP, MSME loan and term loan pages; each rewritten, then listed.
  [/\boutside guarantor\b|\bwho bears (?:it|the fee)\b|\bcut or sent back\b|\bwhat closes it\b|\bleft for the bank\b|\bsomeone must fund\b/i, 'say third-party guarantee, share of loss, fee paid by, reduced or returned, how to fix it, available for EMI and fee, show how it will be paid'],
];
/** The trade's own sealed: packing ("sealed and coded", a sealed pack) and a builder's ("a sealed floor", "edges sealed", "sealed and fixed"). */
const SEAL_TRADE = /\bsealed (?:and (?:coded|fixed)|(?:[\w-]+ )?(?:floor|packs?|packets?|pouch(?:es)?|bags?|tins?|cans?|bottles?|cartons?))|\b(?:edges|joints|fabricated,) sealed\b/i;
/** Someone's own words in curly quotes (Rahul's, a scheme's) are theirs, not ours: an idiom inside them passes. */
const QUOTED = /“[^”]*”/g;
/** A film's recorded words, written out for a screen reader (`data-said`, home/Film.astro): a recording is never re-worded (UX-121), so rule 12 passes them by. Every other rule still reads them. */
const SAID = /<ol data-said[^>]*>[\s\S]*?<\/ol>/g;
/** The same words in their own file, which `--new` reads. */
export const saidAloud = (file, hit) => /^site\/src\/films\/[\w-]+\.json$/.test(file) && hit.includes(': a house idiom');

/**
 * How a rate or an amount is said on a screen (Rahul, 29-12-2026, D-UX-464, skill plain-finance-copy Rule C): an interest
 * rate is "p.a." or "per year"; a label says "Annual fee", "Monthly EMI" or "per month", never "Fee a year". A sentence with
 * a verb ("the firm earns ₹6 lakh a year", "sales grow 5% a year") passes. Read on the website's own pages alone: the
 * issued papers, and the tools' scripts that carry their words, keep theirs.
 */
const RATE_SAID = /\b(?:interest|rate|loan|limit|charged|at)\b(?:[^.;]|\.\d){0,40}?\d% a year\b|\(% a (?:year|month)\)/i;
/** The units a rate is said in: a time or a weight ("Sold a month", "₹90 a kg"; Rahul, 29-12-2026, UX-109). */
const PER = '(?:year|month|week|day|night|kg|kilo|litre)';
/** A label: "a month" at its end or before its bracketed unit ("Sold a month (kg)"), before "per" or a colon ("Guests a day per seat", "Sales a day: ₹90"), or inside the bracket ("Milk price (₹ a litre)"). */
const LABEL_SAID = new RegExp(`^(?!.*(?:[!?]|\\.(?!\\d)))(?=.{1,60}$)(?:.*\\S(?<!\\b(?:in|or)) a ${PER}(?: \\([^)]{1,20}\\)| per .+|:(?: .+)?)?|.*\\(₹ a ${PER}\\).*)$`, 'i');
/** @param {string} main the page's main HTML @returns {string[]} the words that break the rule, once each */
export const rateHits = (main) => {
  const out = new Set(), plain = main.replace(/<\/?(?:b|strong|em|a|span|sup|sub|i)\b[^>]*>/g, '');
  for (const bit of plain.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').split(/<[^>]+>/).map(text)) {
    const m = bit.match(RATE_SAID);
    if (m) out.add(m[0]); else if (LABEL_SAID.test(bit) && !/^(?:or|for) /i.test(bit)) out.add(bit);
  }
  return [...out];
};
/** The pages Rule C leaves: the specimen shows issued papers as they are; Prices says what a plan buys. */
const RATE_SKIP = ['/project-report/specimen/', '/pricing/'];

/** The moratorium's first-use gloss on the website (the two voices, D-UX-455): "moratorium (a repayment holiday)" passes once a text; a second, or a holiday alone, is still the idiom. */
const GLOSS = /\bmoratorium \(a repayment holiday\)/i;
const NOT_UNDERSTOOD = /\bnot understood\b/i;
/**
 * The rules that hold for any words a reader meets, wherever they sit (1, 2, 7 and 10): a stock phrase, a dig at
 * accountants, "Rs." before a figure, "Not understood". Each finding is said "<what> in <where>".
 * @param {string} s @param {string} where @param {RegExp} [rs] @returns {string[]}
 */
export const wordHits = (s, where, rs = RS) => {
  const v = [];
  const m = stockHit(s);
  if (m) v.push(`"${m}" in ${where}: a stock phrase of machine copy; say the plain thing (UX-50.4, skill no-slop)`);
  const dig = s.match(DIG);
  if (dig) v.push(`"${dig[0]}" in ${where}: never compare with or run down accountants and consultants, they are our users (D-BIZ-56, UX-50.8)`);
  if (rs.test(s)) v.push(`"Rs." in ${where}: write ₹, as the tools do (UX-50.7)`);
  const own = s.replace(QUOTED, ' ').replace(GLOSS, 'moratorium');
  for (const [re, say] of IDIOM) { const m = own.match(re); if (m && !(/sealed/i.test(m[0]) && SEAL_TRADE.test(own))) v.push(`"${m[0].trim()}" in ${where}: a house idiom, not a plain word; ${say} (O20, skill no-slop)`); }
  if (NOT_UNDERSTOOD.test(s)) v.push(`"Not understood" in ${where}: say which figure, its unit and an example (\`misread\` in site/src/words.ts, COPY4)`);
  return v;
};

/**
 * Voice 2, the issued paper (Rahul, 23-12-2026, D-UX-455; skills no-slop and lender-documents "Two voices"): a PDF, Word
 * or Excel copy handed to a bank speaks in the third person and in the terms a banker and a CA already use. Each rule is
 * a folk phrase the website may keep and a paper never prints, with the term in its place. Read over every built paper
 * by tests/paper-voice.test.ts; a paper not yet converted is named there, never here.
 */
export const PAPER_VOICE = [
  [/\b(?:[Yy]ou|[Yy]ours?|[Yy]ourself|[Ww]e|[Oo]urs?|us)\b/, 'a paper is in the third person: the borrower, the applicant, the firm'],
  [/\b(?:your )?own money\b/i, 'say Promoter’s contribution or Margin money'],
  [/\bloan (?:asked|wanted)\b|\bthe loan you need\b|\basks? (?:for )?a (?:term )?loan\b/i, 'say Term loan sought; the borrower seeks or proposes'],
  [/\bwhat the project costs\b|\bwhere the money (?:comes from|goes)\b/i, 'say Cost of project, Means of finance'],
  [/\bcash left to repay\b|\bcash for the loan\b/i, 'say Cash available for debt service'],
  [/\bwhat is due\b|\bwhat it must pay\b/i, 'say Debt service'],
  [/\blargest loan\b/i, 'say Maximum eligible loan'],
  [/\bworst year\b/i, 'say Year of lowest DSCR, or the least favourable year'],
  [/\bmaking goods\b|\bbuying and selling\b|\bmy own skill\b/i, 'say Manufacturing, Trading, Services'],
  [/\bowns, turning to cash\b|\bowes within a year\b/i, 'say Current assets, Current liabilities'],
  [/\binterest before sales start\b/i, 'say Interest during construction or Pre-operative interest'],
  [/\bthe steps the work goes through\b/i, 'say Process flow or Operations'],
  [/\binterest in all\b|\b(?:re)?paid in all\b/i, 'say Total interest, Total repayment'],
  [/\bowed at the (?:start|end)\b/i, 'say Opening balance, Closing balance'],
  [/\bthe level is a most\b/i, 'say where the benchmark is a maximum'],
  [/\bthe answer\b/i, 'say (selected), or Assessed limit'],
  [/\bworked out twice\b|\bonly when both agree\b|\bno pass or fail\b|\bmade with arthaganit\b/i, 'a paper carries no reassurance: its footer is "Prepared using Arthaganit · DD-MM-YYYY"'],
  [/\bThe DSCR\b[^.]{0,80}\bis the cash\b/, 'a paper defines no ratio for a credit officer'],
  // The slop-reader's finds on the six short papers (23-12-2026), so none comes back.
  [/\bis not a term loan\b|\bMinimum DSCR: the lowest DSCR\b|\brepays the same loan on its own basis\b|\bEMI is within its surplus\b/i, 'a paper explains nothing a credit officer knows, and adds no comfort'],
  [/\bfullest (?:twelve|12) months\b|\ba new one where\b|\bthe tiers repay\b|\bexpected covering it\b|\bincome that leaves (?:this|that)\b|\bcharged on its own line\b|\bincome required to be reckoned\b/i, 'a phrase no banker writes: say it whole, in the bank’s words'],
  [/\bShort of the benchmark:/, 'say Benchmark not met, or Benchmarks not met, and name them'],
  [/\bsum repayable at the end\b|\bdeferred to the end\b/i, 'say Bullet repayment amount, Balloon portion'],
  [/\bbank papers?\b|\bpaperwork\b/i, 'on a paper say report, statement or document'],
  // Rahul, 24-12-2026 (UX-80.7): "reckon" and "reckoned" are archaic; a ready reckoner is a table and passes.
  [/\breckon(?:s|ed|ing)?\b/i, 'say counted or included'],
  // The slop-reader's finds on the project report (23-12-2026, VOICE2-REPORT), so none comes back.
  [/\bthe first total is divided by the second\b|\bDSCR of (?:each|the) year is cash\b|\bcapital employed, the long-term funds\b|\bwhere each side is (?:computed|worked)\b/i, 'a paper teaches a credit officer no division and no ratio: give the equation'],
  [/\bas none could be supported\b|\bevery line is a figure of\b/i, 'a paper does not vouch for itself: state the fact alone'],
  [/\bcash (?:meets|falls short of) debt service\b/i, 'say Cash available covers, or falls short of, debt service'],
];
/** Every Voice 2 rule a line of an issued paper breaks, each said "<words>: <the term>". @param {string} s @returns {string[]} */
export const paperVoiceHits = (s) => PAPER_VOICE.flatMap(([re, say]) => { const m = s.match(re); return m ? [`"${m[0]}": ${say}`] : []; });

/** A contraction's 's is no possessive: "it's the firm's" has one, not two. */
const CONTRACTION = /^(?:it|that|there|what|let|here|who|he|she|where|how|one)$/i;
/**
 * A possessive on a possessive ("the promoters’ flows’ value", "the firm’s owner’s share"): the reader must unpick two
 * owners at once. Say "the value of the promoters’ cash flows". The first stack in a text, or none.
 * @param {string} s @returns {string | undefined}
 */
export const stackedPossessive = (s) => {
  for (const m of s.matchAll(/\b([\p{L}]+)(?:[’']s|s[’'])\s+[\p{L}-]+(?:[’']s\b|s[’'](?=[\s.,;:)]|$))/gu)) if (!CONTRACTION.test(m[1])) return m[0];
  return undefined;
};
/** A dropped or wrong article that reads as a slip ("a most", "sanction loan", "in few"): [pattern, the words in its place]. */
export const BROKEN = [
  [/\b(?:is|are|as) a most\b/i, 'say a maximum'],
  [/\bsanction loan\b/i, 'say sanctions a loan, or the sanctioned loan'],
  [/\bin few\b/i, 'say in a few'],
];
/** The first broken-article slip in a text, said with its fix, or none. @param {string} s @returns {string | undefined} */
export const brokenWords = (s) => { for (const [re, say] of BROKEN) { const m = s.match(re); if (m) return `"${m[0]}": ${say}`; } return undefined; };
/**
 * A space before a comma or a full stop in rendered text ("₹35,91,148 , the loan"): a slot that came out empty, or two
 * strings joined carelessly. Only for text as a reader sees it (a paper's lines and cells): a script's template reads
 * its slots as spaces. A decimal (" .5") and an ellipsis are not it. @param {string} s @returns {string | undefined}
 */
export const spaceBeforePoint = (s) => s.match(/[^\s|] +[,.](?=\s|$)/)?.[0];
/**
 * A page's text as a browser or a search crawler joins it: an inline tag (a span, a link, bold) adds no space, any other
 * tag parts the words, and a drawing (svg) is no text. So "ratios<span>…</span> ," reads "ratios ,", which is the fault,
 * and "the <a>guide</a>." reads "the guide.", which is none (VOICE1-SITE, 24-12-2026; the home's seven parts).
 */
const INLINE_TAG = /<\/?(?:a|abbr|b|bdi|bdo|cite|code|data|dfn|em|i|kbd|label|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr)\b[^>]*>/gi;
export const flowText = (html) => html.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(INLINE_TAG, '').replace(/<[^>]+>/g, ' | ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ').trim();
/** Each space before a comma or a full stop in a page's flowing text, with the words round it. @returns {string[]} */
export const pointSpaces = (html) => [...flowText(html).matchAll(/[^\s|]+ +[,.](?=\s|$)/g)].map((m) => m[0]);
/**
 * A word split into letters in a page's text ("p r o j e c t i o n s"): letters set one a tag for an animation, which a
 * reader that parts every tag reads as so many words. Draw them from an attribute (CSS content) and keep the word whole.
 * A sheet's column letters in their order (A B C D E) are no word.
 * @param {string} s a page's text, a space at every tag @returns {string | undefined}
 */
export const splitWord = (s) => [...s.matchAll(/(?:^|[\s(“"'])((?:\p{L} ){4,}\p{L})(?=[\s,.;:)”"']|$)/gu)].map((m) => m[1])
  .find((run) => !'abcdefghijklmnopqrstuvwxyz'.includes(run.replace(/ /g, '').toLowerCase()));
/** What a service sells is never a piece: a room-night, a meal, a visit, a job (the unit said once, in its column's head). */
const SERVICE = /\b(?:services?|hotels?|lodg(?:e|ing)|guest ?house|restaurants?|cater(?:er|ing)|canteen|clinic|hospital|diagnostic|salon|parlour|transport|taxi|repairs?|coaching|tuition|consultan(?:t|cy)|laundry|tailoring|gym|studio)\b/i;
/**
 * The service-unit guard: "piece" as the unit of what a service business sells (a hotel's rooms, a canteen's meals).
 * @param {string} activity the business's activity as the paper states it @param {string} text the paper's words
 * @returns {string | undefined} the words that say it, or none
 */
export const serviceUnitHit = (activity, text) => (SERVICE.test(activity) ? text.match(/\b(?:per|a|each|every) piece\b|\bpieces?\b(?= (?:a|per|each) (?:day|month|year))|(?:^|\|)\s*pieces?\s*(?=\||$)|\b[\d,]+ pieces?\b/im)?.[0].trim() : undefined);
/**
 * A hotel's restaurant counted in bare "room nights" (Rahul, 24-12-2026, UX-80.1): food is sold for each occupied room
 * night, and a banker must read that basis on the line itself. A line is a row or a sentence; its parts stand between
 * semicolons. @param {string} line @returns {string | undefined} the count or price said in bare room nights, or none
 */
export const bareRoomNights = (line) => line.split(';').filter((s) => /\b(?:restaurant|food|meals?|F&B|beverages?|soft drinks)\b/i.test(s))
  .map((s) => s.match(/(?:[\d,.]+|\bper|\ba|\beach)\s+room[- ]nights?\b/i)?.[0]).find(Boolean);
/**
 * Paise beside whole rupees in one column of a working table: "11,900.55" over "5,310" reads as two units. A column
 * shows all its amounts to the paisa or none. @param {string[]} cells one column's amounts as printed @returns {boolean}
 */
export const mixedPaise = (cells) => {
  const money = cells.map((c) => c.replace(/^[₹\s(−-]+|[)\s]+$/g, '')).filter((c) => /^\d[\d,]*(?:\.\d+)?$/.test(c));
  return money.some((c) => /\.\d{2}$/.test(c)) && money.some((c) => !c.includes('.') && c !== '0');
};
/**
 * A page count said on the site that the built sample does not have ("12 pages" beside a 13-page PDF): every "N pages"
 * or "N-page" in a text against the count measured from the built file. @param {string} text @param {number} built
 * @returns {string[]} each stale count as written
 */
export const stalePages = (text, built) => [...text.matchAll(/\b(\d{1,3})(?:\s+|-)pages?\b/gi)].filter((m) => Number(m[1]) !== built).map((m) => m[0]);
/**
 * The stale-count guard over the built site: a sample's own page (under `/samples/`, offering one built PDF: its text,
 * title, description and structured data) and each row of `/samples/` that leads to one sample, against the pages that
 * PDF has. A page offering several samples states no one count, and is read row by row.
 * @param {{ path: string, html: string }[]} pages @param {Record<string, number>} built a PDF's address → its pages, measured from the file
 * @returns {string[]}
 */
export function pageCountViolations(pages, built) {
  const linked = (html) => [...new Set([...html.matchAll(/href="(\/samples\/[^"]+\.pdf)"/g)].map((m) => m[1]))].filter((h) => built[h] !== undefined);
  const say = (path, pdf, hit) => `${path}: "${hit}" where the built sample ${pdf} has ${built[pdf]} page${built[pdf] === 1 ? '' : 's'}: bind the count to the built file`;
  const own = new Map(pages.filter((p) => /^\/samples\/[^/]+\/$/.test(p.path)).flatMap((p) => { const l = linked(p.html); return l.length === 1 ? [[p.path, l[0]]] : []; }));
  const v = [];
  for (const p of pages) {
    const pdf = own.get(p.path);
    if (pdf) for (const hit of new Set(stalePages(p.html, built[pdf]))) v.push(say(p.path, pdf, hit));
    if (p.path === '/samples/') for (const li of p.html.match(/<li\b[\s\S]*?<\/li>/gi) ?? []) {
      const to = [...new Set([...linked(li), ...[...li.matchAll(/href="(\/samples\/[^"/]+\/)"/g)].flatMap((m) => (own.has(m[1]) ? [own.get(m[1])] : []))])];
      if (to.length === 1) for (const hit of new Set(stalePages(li.replace(/<[^>]+>/g, ' '), built[to[0]]))) v.push(say(p.path, to[0], hit));
    }
  }
  return v;
}

/** A heading that ends in a question mark (SLOP3): a report names its parts, it does not ask the reader. */
export const QUESTION = /\?["'’”)]*\s*$/;
/**
 * Where a script keeps a heading: the property names the tools give a step's, a section's or an answer's heading, and
 * the children of a heading element. A field's label and a yes-or-no choice are read as headings too: they name the
 * thing, never ask it (SLOP5, D-UX-446; Rahul, 15-12-2026: "yes, drop the question marks from field labels too").
 */
export const HEAD_KEY = /^(?:title|titles|heading|headings|head|heads|h[1-6]|q|asked|kick|caption|summary|legend|chapter|section|label|labels|choice|choices)$/;
const HEAD_TAG = /^(?:h[1-6]|summary|caption|legend|label)$/;
/** The builders a tool asks a field with, its label first: the eligibility walk's `choice('Annual bonus', …)`. */
const LABEL_CALL = /^(?:choice|num|money)$/;
const HEAD_VAR = /(?:TITLE|HEADING|HEAD)S?$/;
const FORMULA_START = /^(?:What|Why|How|Who|Where|When)\b/;
const CONTRAST = /,\s*never\b|,\s*not (?:what|a|an|the|just|only)\b/i;
/** Papers shown as pages (a lender document is held by the lender-documents checks, and repeats its contents by design). */
const PAPER = /^\/(?:project-report\/specimen|samples)\//;
/**
 * Findings known when the check began, never added to (empty since SLOP2, 13-12-2026): a new
 * finding fails, and so does one listed here once it is gone, so the list only shrinks. Keyed "path rule".
 */
export const KNOWN = new Set([
]);

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const text = (html) => decode(html.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const all = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))].map((m) => m[1]);
const wordsOf = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const cut = (s, n = 70) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** The page's own part: <main>, with what is drawn or hidden from readers left out. */
export const mainOf = (html) => (html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? '').replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ');

/** The words held in attributes a reader hears or sees: a screen reader's label, a tooltip, an image's text, a box's hint. */
export const attrsOf = (html) => [...html.matchAll(/\s(?:aria-label|title|alt|placeholder)="([^"]*)"/gi)].map((m) => decode(m[1]).trim()).filter(Boolean).join(' · ');
/** The Open Graph fields: what a link shows when shared. */
const ogOf = (html) => [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).filter((t) => /\bproperty="og:(?:title|description|image:alt|site_name)"/i.test(t)).map((t) => decode(t.match(/\bcontent="([^"]*)"/i)?.[1] ?? '')).join(' · ');
/** The header and footer every page shares: what sits outside <main> in <header>, <nav> and <footer>. */
export const chromeOf = (html) => {
  const out = html.replace(/<main\b[^>]*>[\s\S]*<\/main>/i, ' ').replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ');
  return ['header', 'nav', 'footer'].flatMap((t) => all(out, t)).join(' ');
};

/** @param {{ path: string, html: string }[]} pages @returns {string[]} */
/** Each paragraph and bullet of a page's Answer Box (the `data-answer` box of AnswerBox.astro; an older guide's one-line lead is not one). */
const answerParts = (main) => { const box = main.match(/<div\b[^>]*\sdata-answer\b(?!-)[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ''; return [...all(box, 'p'), ...all(box, 'li')].map(text); };
/** A paragraph of an Answer Box a phone can show without a wall, in words; the box itself has no limit (Rahul, 29-12-2026, D-UX-466). */
export const ANSWER_PARA = 75;
/** Said, never failed: a box long enough to look at again, and the guides' other paragraphs longer than one of a box. */
export const ANSWER_LONG = 160;
export function answerNotes(pages) {
  const out = []; let long = 0;
  for (const { path, html } of pages) {
    const main = mainOf(html), n = answerParts(main).reduce((t, p) => t + wordsOf(p).length, 0);
    if (n > ANSWER_LONG) out.push(`${path}: its Answer Box runs ${n} words. Could a step move to its own section?`);
    if (/data-guide-page/.test(html)) long += all(main, 'p').map(text).filter((p) => wordsOf(p).length > ANSWER_PARA).length;
  }
  if (long) out.push(`${long} paragraph${long === 1 ? '' : 's'} on the guide pages run${long === 1 ? 's' : ''} over ${ANSWER_PARA} words. Split each when its page is next edited.`);
  return out;
}

export function slopViolations(pages) {
  const v = [];
  const found = new Set();
  const chromeSeen = new Set();
  const flag = (path, rule, msg) => { const k = `${path} ${rule}`; found.add(k); if (!KNOWN.has(k)) v.push(msg); };
  for (const { path, html } of pages) {
    const main = mainOf(html), body = text(main);
    // A team page kept off the site (noindex: the engine's case runner) is not read by anyone we serve.
    if (!body || /<meta name="robots" content="noindex/i.test(html)) continue;
    const prose = !PAPER.test(path) && !/<(?:input|select|textarea)\b/i.test(main);
    const head = text((html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '') + ' ' + (html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? ''));
    // 1, 2, 7 and 10: stock phrases, a dig at accountants (our users, never the competition), "Rs.", "Not understood",
    // in the text, the title and description, the Open Graph fields and the attributes' words.
    const labels = attrsOf(main);
    for (const [where, s] of [['its text', body], ['its title or description', head], ['its Open Graph fields', ogOf(html)], ['its labels (aria-label, title, alt, placeholder)', labels]]) {
      const ours = where === 'its text' && main.includes('<ol data-said') ? wordHits(text(main.replace(SAID, ' ')), where) : null;
      for (const h of wordHits(s, where)) if (!ours || !h.includes(': a house idiom') || ours.includes(h)) v.push(`${path}: ${h}`);
    }
    if (!RATE_SKIP.includes(path)) for (const h of rateHits(main).slice(0, 5)) v.push(`${path}: "${cut(h, 60)}": a rate is "p.a." or "per year"; a label is "Annual fee", "Monthly EMI" or "per month" (skill plain-finance-copy, Rule C)`);
    // Punctuation as a reader and a crawler meet it: no space before a comma or a full stop, no word split into letters.
    for (const h of [...new Set(pointSpaces(main))].slice(0, 5)) v.push(`${path}: a space before a comma or a full stop ("${cut(h, 40)}"): set the mark against its word, with no tag or line break between`);
    const letters = splitWord(body);
    if (letters) v.push(`${path}: a word split into letters in the page's text ("${cut(letters, 40)}"): draw the letters from an attribute and keep the word whole`);
    if (path === '/pricing/' && CA.test(body + ' ' + labels)) v.push(`${path}: names a chartered accountant: Prices never compares with what a CA charges (D-BIZ-56, UX-50.8)`);
    // The header, menu and footer, read once a build: the same on every page, so said once, on the first page that has it.
    const chrome = chromeOf(html);
    const chromeWords = `${text(chrome)} · ${attrsOf(chrome)}`;
    if (chrome && !chromeSeen.has(chromeWords)) {
      chromeSeen.add(chromeWords);
      for (const h of wordHits(chromeWords, 'the header or footer')) if (!v.includes(`${path}: ${h}`)) v.push(`${path}: ${h}`);
    }
    // 3. Formula headings.
    const heads = ['h1', 'h2', 'h3'].flatMap((t) => all(main, t)).map(text).filter(Boolean);
    // A question is a step of the conversation (D-UX-429); a statement opening What/How… is the formula.
    const formula = heads.filter((h) => FORMULA_START.test(h) && !/\?/.test(h));
    if (formula.length > 2) v.push(`${path}: ${formula.length} headings open What/Why/How/Who/Where/When (${formula.map((h) => `"${cut(h, 40)}"`).join(', ')}): two at most; name the thing instead (UX-50.2)`);
    // 11. A heading put as a question (SLOP3, ledger O19; Rahul, 14-12-2026: "Remove all question headings … everywhere").
    // One exception (D-UX-452, 20-12-2026): on a guide page, a concise h2 marked `data-qa` may be the searcher's own question,
    // answered in the lines under it; FAQ markup stays retired (D-BIZ-65). Twelve words at most.
    const qa = /data-guide-page/.test(html) ? new Set([...main.matchAll(/<h2\b[^>]*\bdata-qa\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => text(m[1])).filter((h) => wordsOf(h).length <= 12)) : new Set();
    for (const h of [...['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'summary', 'caption', 'legend', 'label'].flatMap((t) => all(main, t)).map(text)]) if (QUESTION.test(h) && !qa.has(h)) v.push(`${path}: heading "${cut(h)}" is a question: name the thing, as a report does ("Repayment capacity", "Borrower") (O19, skill no-slop)`);
    for (const h of heads) if (CONTRAST.test(h)) v.push(`${path}: heading "${cut(h)}" is built "X, never Y": say what it is (UX-50.2)`);
    // 4. A sentence said twice.
    const seen = new Map();
    // Only on pages of prose: a form's hints repeat field by field, and a paper repeats its contents by design.
    if (prose) for (const s of body.split(/(?<=[.!?])\s+/)) {
      const k = s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
      if (wordsOf(k).length < 6) continue;
      if (seen.has(k) && seen.get(k) === 1) v.push(`${path}: says "${cut(s)}" twice: say it once (UX-50.4)`);
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    // 5. A list whose rows all end alike.
    for (const list of [...all(main, 'ul'), ...all(main, 'ol')]) {
      const rows = all(list, 'li').map(text).map((r) => wordsOf(r.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ')));
      if (rows.length < 4) continue;
      const tail = rows[0].slice(-3).join(' ');
      if (rows[0].length >= 3 && rows.every((r) => r.length >= 3 && r.slice(-3).join(' ') === tail)) flag(path, 'list', `${path}: a list of ${rows.length} rows all ending "${tail}": say it once, above the list (UX-50.4)`);
    }
    // 6. A wall of text: in an Answer Box, sooner.
    for (const p of answerParts(main)) {
      const n = wordsOf(p).length;
      if (n > ANSWER_PARA) v.push(`${path}: a paragraph of ${n} words in its Answer Box ("${cut(p, 50)}"): ${ANSWER_PARA} at most; split it in two, or make it a lead and two or three bullets (D-UX-466)`);
    }
    for (const p of all(main, 'p').map(text)) {
      const n = wordsOf(p).length;
      if (n > 120) flag(path, 'wall', `${path}: a paragraph of ${n} words ("${cut(p, 50)}"): 120 at most; split it, or make it a list (UX-50.11)`);
    }
    // 8. The legal template's marks on a page that is not legal.
    if (!LEGAL.includes(path)) {
      if (/\bLast changed\b/.test(body)) v.push(`${path}: "Last changed" on a page that is not a legal one (UX-50.1)`);
      if (/· Policies\b/.test(body)) v.push(`${path}: "· Policies" on a page that is not a legal one (UX-50.1)`);
    }
  }
  for (const k of KNOWN) if (!found.has(k) && pages.some((p) => k.startsWith(`${p.path} `))) v.push(`${k.split(' ')[0]}: the known finding "${k}" is fixed: take it off KNOWN in scripts/slop.mjs`);
  return v;
}

/**
 * A string of the built scripts that is a list of style classes, not words ("paper bg-white p-4 sm:p-6"): no capital, no
 * comma, full stop or quote outside a class's brackets, and half its parts or more built like a class (a hyphen, a colon,
 * a slash or a bracket). Before COPY7 any run of lower-case words with one hyphen passed as classes, so "Solid-surface
 * (Corian) counter with seamless joints" was never read.
 */
const classList = (parts) => {
  const bare = parts.map((p) => p.replace(/\[[^\]]*\]/g, ''));
  if (bare.some((p) => /[A-Z,;!?'"’()]|\.$/.test(p))) return false;
  return parts.filter((p) => /[-:[\]/]/.test(p)).length * 2 >= parts.length;
};
/**
 * Every string a script holds, as its reader would get it: each string literal, and each template literal with its
 * `${…}` slots read as " x ". A JavaScript parser finds them (COPY7): a regex over quotes lost its place at the first
 * apostrophe inside a template literal and read about a third of the strings (audit 14-12-2026, section 7).
 * Comments, names and regular expressions are not strings, so they are never read.
 * @param {string} js @returns {string[]}
 */
/** Every string value in a parsed JSON value, keys left out. */
const jsonStrings = (v, out) => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) jsonStrings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) jsonStrings(x, out);
};
export const scriptStrings = (js) => {
  const ast = parse(js, { sourceType: 'unambiguous', errorRecovery: true, allowReturnOutsideFunction: true, plugins: ['jsx'] });
  const out = [];
  const stack = [ast.program];
  while (stack.length) {
    const n = stack.pop();
    if (Array.isArray(n)) { for (const c of n) if (c && typeof c === 'object') stack.push(c); continue; }
    // A style class's value (`class: "paper shadow-paper"`) is not words, nor is anything inside it.
    if (n.type === 'ObjectProperty' && /^(?:class|className)$/.test(n.key?.name ?? n.key?.value ?? '')) continue;
    // A data file the build inlines as JSON.parse('…') or JSON.parse(`…`): its string values, each one read as words.
    if (n.type === 'CallExpression' && n.callee?.type === 'MemberExpression' && n.callee.object?.name === 'JSON' && n.callee.property?.name === 'parse') {
      const a = n.arguments[0];
      const raw = a?.type === 'StringLiteral' ? a.value : a?.type === 'TemplateLiteral' && a.expressions.length === 0 ? a.quasis[0].value.cooked : undefined;
      if (raw !== undefined) {
        try { jsonStrings(JSON.parse(raw), out); continue; } catch { /* not JSON: read as it is */ }
      }
    }
    if (n.type === 'StringLiteral') out.push(n.value);
    else if (n.type === 'TemplateLiteral') out.push(n.quasis.map((q) => q.value.cooked ?? q.value.raw).join(' x '));
    for (const k in n) {
      if (k === 'loc' || k === 'extra' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue;
      const c = n[k];
      if (c && typeof c === 'object') stack.push(c);
    }
  }
  return out;
};
/**
 * The headings a script holds that are put as questions (SLOP3, O19): a string or template under a heading's property
 * name (`title`, `head`, `q`…), the children of an h1 to h6, a summary or a caption, a constant named …TITLE or
 * …HEAD, and a data file's heading fields; through a ternary, an `||`, an array or a function that returns one.
 * @param {string} js @returns {string[]}
 */
export const scriptQuestions = (js, { ts = false, jsx = true } = {}) => {
  const ast = parse(js, { sourceType: 'unambiguous', errorRecovery: true, allowReturnOutsideFunction: true, plugins: [...(jsx ? ['jsx'] : []), ...(ts ? ['typescript'] : [])] });
  const out = [];
  const keyOf = (k) => k?.name ?? k?.value ?? '';
  const jsonWalk = (v, head) => {
    if (typeof v === 'string') { if (head && QUESTION.test(v) && /\s/.test(v.trim())) out.push(v); }
    else if (Array.isArray(v)) for (const x of v) jsonWalk(x, head);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) jsonWalk(x, HEAD_KEY.test(k));
  };
  const visit = (n, head) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const c of n) visit(c, head); return; }
    switch (n.type) {
      case 'StringLiteral': if (head && QUESTION.test(n.value) && /\s/.test(n.value.trim())) out.push(n.value); return;
      case 'TemplateLiteral': {
        const t = n.quasis.map((q) => q.value.cooked ?? q.value.raw).join('x');
        if (head && QUESTION.test(t) && /\s/.test(t.trim())) out.push(t);
        visit(n.expressions, false); return;
      }
      // A page's common questions, `{ q, a }` and nothing else, are a reader's own words with their answer (Rahul, 28-12-2026).
      case 'ObjectExpression': {
        const pair = n.properties.length === 2 && ['a', 'q'].every((k) => n.properties.some((p) => keyOf(p.key) === k));
        for (const p of n.properties) if (pair && p.value) visit(p.value, false); else visit(p, false);
        return;
      }
      case 'ObjectProperty': visit(n.key, false); visit(n.value, HEAD_KEY.test(keyOf(n.key))); return;
      case 'ObjectMethod': visit(n.body, HEAD_KEY.test(keyOf(n.key))); return;
      case 'VariableDeclarator': visit(n.init, HEAD_VAR.test(n.id?.name ?? '')); return;
      case 'ConditionalExpression': visit(n.test, false); visit([n.consequent, n.alternate], head); return;
      case 'LogicalExpression': case 'SequenceExpression': case 'ArrayExpression': case 'ParenthesizedExpression':
        for (const k of ['left', 'right', 'expressions', 'elements', 'expression']) if (n[k]) visit(n[k], head); return;
      case 'ArrowFunctionExpression': case 'FunctionExpression': visit(n.body, head); return;
      // Raw JSX, before a build compiles it: <h2>…</h2>, its text and its expressions.
      case 'JSXElement': {
        const h = HEAD_TAG.test(n.openingElement?.name?.name ?? '');
        for (const c of n.children) {
          if (c.type === 'JSXText') { const t = c.value.trim(); if (h && QUESTION.test(t) && /\s/.test(t)) out.push(t); }
          else visit(c.type === 'JSXExpressionContainer' ? c.expression : c, h);
        }
        for (const a of n.openingElement?.attributes ?? []) {
          if (a.type !== 'JSXAttribute') { visit(a.argument, false); continue; }
          visit(a.value?.type === 'JSXExpressionContainer' ? a.value.expression : a.value, HEAD_KEY.test(a.name?.name ?? ''));
        }
        return;
      }
      case 'BlockStatement': case 'ReturnStatement': case 'IfStatement':
        for (const k in n) if (!['loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments', 'test'].includes(k)) visit(n[k], head);
        if (n.test) visit(n.test, false);
        return;
      case 'CallExpression': {
        const c = n.callee;
        if (c?.type === 'MemberExpression' && c.object?.name === 'JSON' && c.property?.name === 'parse') {
          const a = n.arguments[0];
          const raw = a?.type === 'StringLiteral' ? a.value : a?.type === 'TemplateLiteral' && a.expressions.length === 0 ? a.quasis[0].value.cooked : undefined;
          if (raw !== undefined) { try { jsonWalk(JSON.parse(raw), false); return; } catch { /* read as code */ } }
        }
        // A heading element: jsx("h2", { children: … }), h("summary", props, …), createElement("caption", …).
        const tag = n.arguments?.[0]?.type === 'StringLiteral' ? n.arguments[0].value : '';
        if (HEAD_TAG.test(tag)) {
          const [, props, ...kids] = n.arguments;
          if (props?.type === 'ObjectExpression') for (const p of props.properties) visit(p.value ?? p.argument, p.key && keyOf(p.key) === 'children');
          visit(kids, true);
          return;
        }
        if (c?.type === 'Identifier' && LABEL_CALL.test(c.name)) { visit(n.arguments[0], true); visit(n.arguments.slice(1), false); return; }
        visit(c, false); visit(n.arguments, false); return;
      }
      default:
        for (const k in n) {
          if (k === 'loc' || k === 'extra' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue;
          const c = n[k];
          if (c && typeof c === 'object') visit(c, false);
        }
    }
  };
  visit(ast.program, false);
  return out;
};
/**
 * 11 in the source (SLOP5): a label or heading the build hides behind a name (`choice(…)` minified, `label={d.label}`)
 * is read where it is written: every script and data file under site/src, engine and worker/src.
 * @param {{ file: string, text: string }[]} files @returns {string[]}
 */
export function sourceQuestions(files) {
  const v = [];
  for (const { file, text } of files) {
    if (!SOURCE.test(file) || /\.(?:mdx?|astro)$/.test(file)) continue;
    let heads = [];
    try { heads = scriptQuestions(file.endsWith('.json') ? `(${text})` : text, { ts: true, jsx: !file.endsWith('.ts') }); } catch { continue; }
    for (const h of new Set(heads)) v.push(`${file}: label or heading "${cut(h)}" is a question: name the thing ("Annual bonus", "Number of past years", "Ownership of a home") (D-UX-446, skill no-slop)`);
  }
  return v;
}
/** The files whose words are an issued paper's (Voice 2), which keeps its own: byte-identical to main. */
const PAPER_FILE = /^site\/src\/(?:doc|pages)\/|\/(?:document|paper|papers|sheets|excel|word|book)\w*\.tsx?$/;
/**
 * Rule C in the source (Rahul, 29-12-2026, UX-109: "catches table headers inside interactive calculator components, not
 * just static prose"): a label, a column's header or a figure's unit that a calculator draws only once it runs, so the
 * built page never shows it. A whole string or template that reads as a label, in a component (.tsx) or a file of
 * labels beside one; a slider's spoken value ("90 rupees a litre") passes.
 * @param {{ file: string, text: string }[]} files @returns {string[]}
 */
export function sourceLabels(files) {
  const v = [];
  for (const { file, text } of files) {
    if (!/^(?:site\/src|engine\/data\/industries)\/.*\.tsx?$/.test(file) || PAPER_FILE.test(file)) continue;
    let said = [];
    try { said = sourceStrings(file, text); } catch { continue; }
    for (const s of new Set(said.map((x) => x.replace(/\s+/g, ' ').trim()))) if (/^[A-Z₹]/.test(s) && LABEL_SAID.test(s)) v.push(`${file}: label or header "${cut(s)}" is said the unnatural way: "Monthly units sold", "Daily sales", "per kg" (Rule C, skill plain-finance-copy)`);
  }
  return v;
}
/** "Rs." in a script's words: before a figure, or before a slot that holds one ("Rs. x"). */
const RS_SCRIPT = /\bRs\.\s*(?:\d|x\b)/;
/**
 * 9. The words the tools draw in the browser: every string of two words or more in the built scripts, read for a stock
 * phrase, a dig at accountants, "Rs." and "Not understood". The lookarounds of STOCK_RE leave "client-papers-none" and
 * paperNo alone; a list of style classes is skipped.
 * @param {{ file: string, js: string }[]} chunks @returns {string[]}
 */
export function bundleViolations(chunks) {
  const v = [];
  const seen = new Set();
  for (const { file, js } of chunks) {
    let strings;
    try { strings = scriptStrings(js); } catch (e) { v.push(`${file}: could not be read as JavaScript (${e.message}): the check reads every script, so fix the build or the reader`); continue; }
    let heads = [];
    try { heads = scriptQuestions(js); } catch { /* read above */ }
    for (const h of heads) {
      const k = `${file} q ${h}`;
      if (seen.has(k)) continue;
      seen.add(k);
      v.push(`${file}: heading "${cut(h)}" is a question: name the thing, as a report does (O19, skill no-slop)`);
    }
    for (const s of strings) {
      // A piece of code held in a string (a function's source, a style sheet) is not words.
      if (/[{}]|&&|\|\||==|=>/.test(s)) continue;
      const parts = s.trim().split(/\s+/);
      if (parts.length < 2 || classList(parts)) continue;
      for (const h of wordHits(s, `"${cut(s)}"`, RS_SCRIPT)) {
        const k = `${file} ${h}`;
        if (seen.has(k)) continue;
        seen.add(k);
        v.push(`${file}: ${h.replace('(UX-50.4, skill no-slop)', '(UX-51 C, skill no-slop)')}`);
      }
    }
  }
  return v;
}

/**
 * 12. The words the Worker sends back to a reader (SLOP3, O21): the `error` and `message` of each reply in worker/src,
 * which a tool shows as it is ("No new accounts can be made just now…"). Read for the same marks as the tools' words.
 * @param {{ file: string, ts: string }[]} files @returns {{ v: string[], read: number }}
 */
export function workerViolations(files) {
  const v = [];
  let read = 0;
  for (const { file, ts } of files) {
    const ast = parse(ts, { sourceType: 'module', errorRecovery: true, plugins: ['typescript'] });
    const stack = [ast.program];
    while (stack.length) {
      const n = stack.pop();
      if (Array.isArray(n)) { for (const c of n) if (c && typeof c === 'object') stack.push(c); continue; }
      if (n.type === 'ObjectProperty' && /^(?:error|message)$/.test(n.key?.name ?? n.key?.value ?? '')) {
        const x = n.value;
        const said = x?.type === 'StringLiteral' ? x.value : x?.type === 'TemplateLiteral' ? x.quasis.map((q) => q.value.cooked ?? q.value.raw).join(' x ') : undefined;
        if (said !== undefined) { read++; v.push(...wordHits(said, `"${cut(said)}"`, RS_SCRIPT).map((h) => `${file}: ${h}`)); }
      }
      for (const k in n) {
        if (k === 'loc' || k === 'extra' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue;
        const c = n[k];
        if (c && typeof c === 'object') stack.push(c);
      }
    }
  }
  return { v, read };
}

/**
 * 13. The words new work adds (SLOP6, O23; Rahul, 15-12-2026: "must include a check with the skill so that new work does
 * not include AI slop language and phrases"). A ban list catches only what it lists, so `npm run slop -- --new` lists
 * every user-facing string a branch adds or changes against main, read from the sources by the same parser, for a
 * reader agent (`slop-reader`, skill no-slop) to read against the marks. `npm run ship` stops while a new string is
 * unread; the agent marks what it has read (`--new --read`), and a string rewritten after its findings comes back unread.
 */
/** The sources whose strings a reader meets: the site, the engine and its data, the Worker's replies. Tests are not. */
export const SOURCE = /^(?:site\/src|engine|worker\/src)\/(?!.*\.test\.)[^]+\.(?:tsx?|jsx?|mjs|astro|mdx?|json)$/;
const WALK_SKIP = new Set(['loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments']);
/** Strings that are code, not words: an import, a type, a key, a style class, a directive. */
const notWords = (n, k) => n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ExportNamedDeclaration' && k === 'source'
  || /^TS/.test(n.type) && n.type !== 'TSAsExpression' && n.type !== 'TSSatisfiesExpression' && n.type !== 'TSNonNullExpression'
  || n.type === 'Directive';
/**
 * Every string a source file holds as its reader would meet it: string and template literals and JSX text in a script
 * (a template's slots read " x ", as `scriptStrings` reads the build), the values of a JSON file, an Astro page's text,
 * its words in attributes and its scripts, and the prose of a Markdown file. In the Worker, only the replies.
 * @param {string} file @param {string} text @returns {string[]}
 */
export function sourceStrings(file, text) {
  const out = [];
  if (file.endsWith('.json')) { try { jsonStrings(JSON.parse(text), out); } catch { /* not JSON */ } return out; }
  if (/\.mdx?$/.test(file)) {
    const [, front = '', body = text] = text.match(/^---\n([^]*?)\n---\n?([^]*)$/) ?? [];
    for (const l of front.split('\n')) { const m = l.match(/^\s*[\w-]+:\s*["']?(.+?)["']?\s*$/); if (m) out.push(m[1]); }
    for (const p of body.replace(/^(?:import|export)\s.*$/gm, '').split(/\n\s*\n/)) out.push(p.replace(/^#+\s*|^\s*[-*]\s+|[*_`]|\[([^\]]*)\]\([^)]*\)/gm, '$1'));
    return out;
  }
  if (file.endsWith('.astro')) {
    const [, front = '', page = text] = text.match(/^---\n([^]*?)\n---\n?([^]*)$/) ?? [];
    out.push(...sourceStrings('x.ts', front));
    const scripts = [...page.matchAll(/<script\b[^>]*?(?<!\/)>([^]*?)<\/script>/gi)].map((m) => m[1]);
    for (const s of scripts) out.push(...sourceStrings('x.ts', s));
    let html = page.replace(/<(script|style)\b[^>]*?\/>|<(script|style)\b[^>]*>[^]*?<\/\2>/gi, ' ').replace(/<!--[^]*?-->/g, ' ');
    // Each {…} slot is an expression: its strings are read, and it stands as a break in the text around it.
    let flat = '';
    for (let i = 0, depth = 0, start = 0; i < html.length; i++) {
      const c = html[i];
      if (c === '{') { if (depth++ === 0) start = i; }
      else if (c === '}' && depth > 0 && --depth === 0) { try { out.push(...sourceStrings('x.tsx', `(${html.slice(start + 1, i)})`)); } catch { /* a slot that is not an expression alone */ } flat += ' <x> '; continue; }
      if (depth === 0 && c !== '}') flat += c;
    }
    for (const m of flat.matchAll(/\s(?:aria-label|title|alt|placeholder|label|content|description)="([^"]*)"/gi)) out.push(decode(m[1]));
    for (const t of flat.split(/<[^>]*>/)) out.push(decode(t));
    return out;
  }
  const ast = parse(text, { sourceType: 'unambiguous', errorRecovery: true, allowReturnOutsideFunction: true, plugins: /\.(?:tsx|jsx|mjs)$/.test(file) ? ['jsx', 'typescript'] : ['typescript'] });
  const worker = file.startsWith('worker/');
  const stack = [ast.program];
  while (stack.length) {
    const n = stack.pop();
    if (Array.isArray(n)) { for (const c of n) if (c && typeof c === 'object') stack.push(c); continue; }
    if (notWords(n)) continue;
    const key = n.type === 'ObjectProperty' || n.type === 'JSXAttribute' ? (n.key?.name ?? n.key?.value ?? n.name?.name ?? '') : null;
    if (key !== null && /^(?:class|className|style|id|key|href|src|type|for|htmlFor|role|name)$/.test(key)) continue;
    if (worker) {
      if (n.type === 'ObjectProperty' && /^(?:error|message)$/.test(key)) {
        const x = n.value;
        if (x?.type === 'StringLiteral') out.push(x.value);
        else if (x?.type === 'TemplateLiteral') out.push(x.quasis.map((q) => q.value.cooked ?? q.value.raw).join(' x '));
        continue;
      }
    } else if (n.type === 'StringLiteral') out.push(n.value);
    else if (n.type === 'TemplateLiteral') out.push(n.quasis.map((q) => q.value.cooked ?? q.value.raw).join(' x '));
    else if (n.type === 'JSXText') out.push(n.value);
    for (const k in n) {
      if (WALK_SKIP.has(k) || (n.type === 'ObjectProperty' && k === 'key' && !n.computed)) continue;
      const c = n[k];
      if (c && typeof c === 'object' && !(c.type && notWords(c, k))) stack.push(c);
    }
  }
  return out;
}
/** A string a reader would read as words: two words or more, not code, a style class, a path or a query. */
export const isWords = (s) => {
  const t = s.replace(/\s+/g, ' ').trim();
  // A semicolon between words is a sentence’s own; one that ends the string, or stands between a style’s values, is code.
  if (/;(?!\s\p{L})|(?:^|[;\s])[a-z-]+:(?:\S[^;]*;|\s[^\s;]+;\s[a-z-]+:)/u.test(t)) return false;
  if (/[{}]|&&|\|\||==|=>|^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER)\b|^[\w.-]+\/[\w./-]*$|^https?:/.test(t)) return false;
  // Markup held in a string (a Word file's XML) is not words; nor a PDF's drawing operators, whose words are one letter.
  if (/<\/|\/>|<[a-z]+:[a-z]/i.test(t)) return false;
  const parts = t.split(' ').filter((w) => w !== 'x' && /^[(“‘"']?\p{L}[\p{L}’'-]*\p{L}/u.test(w));
  return parts.length >= 2 && !classList(t.split(' '));
};
/** The strings in `head` that `base` does not hold, counted as a multiset: a line said once more is new too. */
export function addedStrings(base, head) {
  const left = new Map();
  for (const s of base) left.set(s, (left.get(s) ?? 0) + 1);
  const out = [];
  for (const s of head) { const n = left.get(s) ?? 0; if (n) left.set(s, n - 1); else out.push(s); }
  return out;
}
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
/**
 * Rahul's corrected phrases (`PLAIN` in scripts/plain-words.mjs, UX-114) in every string of the source, whatever case
 * brings it on screen: a built page shows only the words of its first case.
 * @param {{file: string, text: string}[]} files @returns {string[]}
 */
/** A film's lines record what its picture already shows, and no page prints them: they change when the film is made again. */
const FILMED = /^site\/src\/(?:films\/|home\/film\.json)/;
export const plainViolations = (files) => files.filter(({ file }) => !FILMED.test(file)).flatMap(({ file, text }) => [...new Set(sourceStrings(file, text).map(tidy).filter(isWords).flatMap((s) => plainHits(s).map((h) => `${file}: ${h}, in "${cut(s)}" (UX-114)`)))]);
/**
 * The strings a branch adds against main: for each source file changed since the merge base (the working tree included,
 * so it runs before the commit), the words in the file now that it did not hold at the base.
 * @returns {{ base: string, items: { file: string, s: string }[] }}
 */
export function branchStrings(cwd, { git = (...a) => spawnSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }) } = {}) {
  const ref = ['origin/main', 'main'].find((r) => git('rev-parse', '--verify', '-q', r).status === 0);
  if (!ref) throw new Error('no main or origin/main to compare with: git fetch origin main');
  const base = git('merge-base', 'HEAD', ref).stdout.trim();
  const ls = (r) => r.stdout.split('\n').filter(Boolean);
  const files = [...new Set([...ls(git('diff', '--name-only', '--diff-filter=AMR', base)), ...ls(git('ls-files', '--others', '--exclude-standard'))])].filter((f) => SOURCE.test(f)).sort();
  const items = [];
  for (const file of files) {
    let now;
    try { now = readFileSync(join(cwd, file), 'utf8'); } catch { continue; }
    const was = git('show', `${base}:${file}`);
    const words = (t) => sourceStrings(file, t).map(tidy).filter(isWords);
    for (const s of new Set(addedStrings(was.status === 0 ? words(was.stdout) : [], words(now)))) items.push({ file, s });
  }
  return { base, items };
}
const digest = (s) => createHash('sha256').update(s).digest('hex').slice(0, 20);
/** Where the strings read are kept: in the clone's git folder, never committed. */
const readPath = (cwd) => resolve(cwd, spawnSync('git', ['rev-parse', '--git-path', 'slop-read.json'], { cwd, encoding: 'utf8' }).stdout.trim());
const readSet = (cwd) => { try { return new Set(JSON.parse(readFileSync(readPath(cwd), 'utf8'))); } catch { return new Set(); } };
/**
 * `--new`: prints the marks the rules find in the new strings, then each new string not yet read; exits 1 while any is
 * unread or marked. `--new --read`: the reader agent marks every new string as read, once it has returned its findings.
 */
export function newWords(cwd, { mark = false } = {}) {
  const { items } = branchStrings(cwd);
  const seen = readSet(cwd);
  if (mark) {
    for (const { s } of items) seen.add(digest(s));
    writeFileSync(readPath(cwd), JSON.stringify([...seen]));
    return { code: 0, out: `slop --new: ${items.length} new string${items.length === 1 ? '' : 's'} marked as read by the slop-reader` };
  }
  const hits = items.flatMap(({ file, s }) => [...wordHits(s, `"${cut(s)}"`, RS_SCRIPT), ...plainHits(s)].filter((h) => !saidAloud(file, h)).map((h) => `${file}: ${h}`));
  const unread = items.filter(({ s }) => !seen.has(digest(s)));
  const lines = [];
  if (hits.length) lines.push(`marks the rules find in the new strings (rewrite each):`, ...hits.map((h) => `- ${h}`));
  if (unread.length) {
    lines.push(`new strings not yet read (${unread.length} of ${items.length}):`);
    let at = '';
    for (const { file, s } of unread) { if (file !== at) lines.push(`${file}:`); at = file; lines.push(`  "${s}"`); }
    lines.push(`slop --new: ${unread.length} new string${unread.length === 1 ? '' : 's'} unread: hand them to the slop-reader agent (skill no-slop), fix its findings and put their phrases in IDIOM; it marks them read`);
  }
  if (!lines.length) return { code: 0, out: `slop --new: ${items.length} new string${items.length === 1 ? '' : 's'} on this branch, all read; none the rules mark` };
  return { code: unread.length ? 1 : hits.length ? 1 : 0, out: lines.join('\n') };
}

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--new')) {
  const { code, out } = newWords(fileURLToPath(new URL('..', import.meta.url)), { mark: process.argv.includes('--read') });
  console.log(out);
  process.exit(code);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(fileURLToPath(new URL('..', import.meta.url)), 'site', 'dist');
  const files = await htmlFiles(dist).catch(() => { console.error('slop: no site/dist; run `npm run build` first.'); process.exit(1); });
  const pages = await Promise.all(files.map(async (f) => ({ path: '/' + f.slice(dist.length + 1).split(sep).join('/').replace(/index\.html$/, ''), html: await readFile(f, 'utf8') })));
  const astro = join(dist, '_astro');
  const scripts = (await readdir(astro).catch(() => [])).filter((f) => f.endsWith('.js'));
  const chunks = await Promise.all(scripts.map(async (f) => ({ file: `_astro/${f}`, js: await readFile(join(astro, f), 'utf8') })));
  const root = fileURLToPath(new URL('..', import.meta.url));
  const wdir = join(root, 'worker', 'src');
  const wfiles = await Promise.all((await readdir(wdir).catch(() => [])).filter((f) => f.endsWith('.ts')).map(async (f) => ({ file: `worker/src/${f}`, ts: await readFile(join(wdir, f), 'utf8') })));
  const worker = workerViolations(wfiles);
  let strings = 0;
  for (const c of chunks) { try { strings += scriptStrings(c.js).filter((x) => x.trim().split(/\s+/).length > 1).length; } catch { /* reported below */ } }
  const own = spawnSync('git', ['ls-files'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\n').filter((f) => SOURCE.test(f));
  const written = await Promise.all(own.map(async (file) => ({ file, text: await readFile(join(root, file), 'utf8') })));
  const asked = [...sourceQuestions(written), ...sourceLabels(written), ...plainViolations(written)];
  // Each built sample's pages, measured from its file by pdf.js, against every count the site states for it.
  const samples = join(dist, 'samples'), built = {};
  const { pdfPages } = await import('./read-doc.mjs');
  for (const f of (await readdir(samples, { recursive: true }).catch(() => [])).filter((x) => x.endsWith('.pdf'))) built[`/samples/${f.split(sep).join('/')}`] = (await pdfPages(new Uint8Array(await readFile(join(samples, f))))).length;
  const v = [...slopViolations(pages), ...bundleViolations(chunks), ...worker.v, ...asked, ...pageCountViolations(pages, built)];
  const read = `${pages.length} pages, ${chunks.length} scripts (${strings} strings of two words or more), ${worker.read} replies of the Worker, the labels of ${own.length} source files, the page counts of ${Object.keys(built).length} built samples`;
  if (v.length) { console.error(`slop: ${v.length} finding${v.length === 1 ? '' : 's'} in ${read} (skill no-slop says how to fix each):\n- ${v.join('\n- ')}`); process.exit(1); }
  for (const n of answerNotes(pages)) console.log(`slop, info: ${n}`);
  console.log(`slop: read ${read}; none reads as machine copy.`);
}
