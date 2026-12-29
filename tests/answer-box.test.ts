/**
 * The Answer Boxes of the twenty guides, and the first paragraph of the older ones (Rahul, 29-12-2026, D-UX-463 to D-UX-465;
 * skill plain-finance-copy, Rules A and B): no paragraph runs over 75 words, and the box has no limit of its own, so no step of the
 * reason is cut to pass (D-UX-466). They stand alone when a search page quotes them: no pointer to the page's layout, no figure from the page's worked
 * example, no invented name; a rule's limit quoted in one is the data file's.
 */
import { describe, expect, it } from 'vitest';
import { rulePages } from '../site/src/guide/rule-pages';
import { industryPages } from '../site/src/guide/industry-pages';
import { dscrExcel } from '../site/src/guide/dscr-excel';
import { guidesUnder } from '../site/src/guide/report-guides';
import { oneLine } from '../site/src/seo';
import { readProblems } from './readable';
import eligibility from '../engine/data/eligibility.json';

const BOXES = [...rulePages(), ...industryPages(), { path: '/dscr/excel/', answer: dscrExcel().answer }].map((p) => ({ path: p.path, answer: p.answer }));
const box = (path: string) => BOXES.find((b) => b.path === path)!.answer;
/** The page's own layout, which a quoted answer leaves behind. A DSCR "below the usual 1.25 floor" is a level, not a place. */
const LAYOUT = /\b(?:(?:shown|worked|table|calculator|example|figures?|loan|farm|case|see|listed|given) (?:below|above)|(?:below|above)[.,;]|this page|the calculator|the table|the example)/i;
/** A worked output: whole rupees with commas, or lakhs and percentages of two digits carried to two places. Shishu’s ₹50,000, the ₹7,500 room of GST’s 5% rate and CGTMSE’s fee are rules. */
const OUTPUT = /₹(?!50,000,|7,500 a night)\d{1,3}(?:,\d{2,3})+|₹\d+\.\d+ (?:lakh|crore)|\d{2}\.\d{2}%/;
/** A figure the reader cannot place: "That is ₹40,000" after two things were named (the No Orphan Numbers test, D-UX-465). */
const ORPHAN = /\b(?:That|This|It) (?:is|means|comes to|works out to|equals|leaves) (?:about )?(?:₹|\d)/;
const NAMES = /\b(?:Iyer|Divya|Karthik|Patil|Noor Fabrics|Vega|Bhatia|Lakshmi|Nirmala|Ravi|Sana|Kiran|Meena|Shree|Kaveri|Asha|Meera|Tarang)\b/;

/** The step each answer must not skip, in Rahul's words of 29-12-2026: the cause beside the figure, the second of two limits. */
const STEPS: Record<string, RegExp[]> = {
  '/repayment-schedule/business-loan-emi/': [/fee is usually deducted before the loan reaches your account, so you receive less cash\. You still repay the full sanctioned amount, with interest on all of it/, /annual percentage rate \(APR\), higher than the stated interest rate/],
  '/break-even/': [/variable costs/, /contribution per unit, goes towards fixed costs/, /principal, which takes cash but is not an expense/, /usually higher than the accounting break-even, unless the year’s depreciation is larger than its EMIs/],
  '/eligibility/by-salary/': [/40% to 60%/, /existing EMI/, /90%.*80%.*75%/],
  '/repayment-schedule/prepayment/': [/keeping your EMI unchanged saves far more interest than lowering the EMI/, /more of every instalment goes toward the principal/, /balance falls faster/],
  '/dscr/average-or-lowest/': [/total cash available over the tenure by the total debt service/, /near 1\.50 and at least 1\.25 in every year: ₹1\.25 of cash for every ₹1 due/, /healthy average can hide one tight year\. When a moratorium ends, full EMIs begin/, /smaller loan or ask for a longer tenure/],
  '/dscr/gross-and-net/': [/outside the business/, /income tax/, /drawings/, /existing loans/],
  '/project-report/cgtmse/': [/amount in default/, /protects the lender, not you/],
  '/project-report/pmegp/': [/holds the subsidy for 3 years/],
  '/project-report/dairy-farm/': [/must still be fed/, /two batches/, /cash still covers the EMIs in the dry months/],
  '/project-report/poultry-farm/': [/about five months before its first egg/, /cash goes out while no sales come in/],
  '/project-report/hotel/': [/₹7,500 a night carry 5% GST/, /cannot claim back the GST it pays on their interiors, furniture and equipment/],
  '/project-report/restaurant/': [/charges 5% GST and cannot claim input tax credit, so/, /kitchen equipment and interiors adds to the project cost/, /commercial rent adds to every month’s expenses/],
  '/project-report/pmfme/': [/grant of 35% of its eligible project cost, up to ₹10 lakh/, /credit-linked, which means it comes only with a bank loan/, /at least 10%/, /separate account for 3 years and charges no interest/, /set off against the loan/],
};
/** The older guides, whose first paragraph is their lead. */
const LEADS = (['cma', 'schedule', 'estimate', 'report', 'eligibility', 'projections'] as const).flatMap((hub) => guidesUnder(hub).map((g) => ({ path: `${hub}/${g.slug}`, answer: g.lead }))).filter((g) => !BOXES.some((b) => b.path === `/project-report/${g.path.split('/')[1]}/`));

describe('the Answer Boxes', () => {
  it('stand on twenty pages, one each', () => {
    expect(BOXES).toHaveLength(20); expect(new Set(BOXES.map((b) => b.answer)).size).toBe(20);
  });
  /** One word over, and left as it is: Rahul paused every page but the five (UX-108). Split it in the sweep and drop this line. */
  const WAITS: Record<string, string[]> = { 'schedule/emi-or-equal-principal': ['a paragraph of 76 words'] };
  it('read on a phone: no paragraph over 75 words, whatever the box runs to', () => {
    for (const { path, answer } of [...BOXES, ...LEADS]) expect(readProblems(answer), path).toEqual(WAITS[path] ?? []);
    const w = (n: number) => Array(n).fill('word').join(' ');
    expect(readProblems(w(76))).toEqual(['a paragraph of 76 words']); expect(readProblems(`${w(75)}\n\n${w(75)}\n\n${w(75)}`)).toEqual([]);
    expect(readProblems(`${w(30)}\n\n- ${w(9)}\n- ${w(9)}`)).toEqual([]); expect(readProblems(`${w(30)}\n\n- one`)).toEqual(['a list of 1']);
    expect(oneLine('Lead.\n\n- One.\n- Two.\n\nEnd.')).toBe('Lead. One. Two. End.');
  });
  it('stand alone: no pointer to the page, no worked output, no invented name', () => {
    for (const { path, answer } of BOXES) {
      expect(answer, path).not.toMatch(LAYOUT); expect(answer, path).not.toMatch(OUTPUT); expect(answer, path).not.toMatch(NAMES);
    }
  });
  it('hold no orphan number: a figure never follows “That is” or “It means”', () => {
    for (const { path, answer } of [...BOXES, ...LEADS]) expect(answer, path).not.toMatch(ORPHAN);
    for (const s of ['That is ₹40,000 for the EMIs.', 'This leaves about ₹17,500.']) expect(s).toMatch(ORPHAN);
    expect('That leaves less for the new EMI.').not.toMatch(ORPHAN);
  });
  it('nor do the older guides’ leads point at the page or name an invented business', () => {
    expect(LEADS.length).toBeGreaterThan(10);
    for (const { path, answer } of LEADS) { expect(answer, path).not.toMatch(LAYOUT); expect(answer, path).not.toMatch(NAMES); }
  });
  it('know a pointer, an output and a name when they meet one', () => {
    for (const s of ['the 10-buffalo farm below', 'as the calculator shows', 'Change the figures above.']) expect(s).toMatch(LAYOUT);
    for (const s of ['a loan of ₹49,54,000', '₹16.62 lakh', '58.02%']) expect(s).toMatch(OUTPUT);
    expect('falls below the usual 1.25 floor').not.toMatch(LAYOUT); expect('₹10 crore at a commercial bank').not.toMatch(OUTPUT);
  });
  it('skip no step: each limit, fee and term has its cause beside it', () => {
    for (const [path, steps] of Object.entries(STEPS)) for (const re of steps) expect(box(path), path).toMatch(re);
  });
  it('quote RBI’s home loan limits as the data file holds them', () => {
    const [a, b, c] = eligibility.rbiLtv.bands;
    expect(box('/eligibility/by-salary/')).toContain(`${a.pct}% of the property’s value for loans up to ₹${a.upTo! / 1e5} lakh, ${b.pct}% up to ₹${b.upTo! / 1e5} lakh, and ${c.pct}% above that`);
  });
});
