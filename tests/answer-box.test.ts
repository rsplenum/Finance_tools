/**
 * The Answer Boxes of the twenty guides (Rahul, 29-12-2026, D-UX-463; skill plain-finance-copy, rule 4): 45 to 60 words that
 * stand alone when a search page quotes them. No pointer to the page's layout, no figure from the page's worked example, no
 * invented name; a rule's limit quoted in one is the data file's.
 */
import { describe, expect, it } from 'vitest';
import { rulePages } from '../site/src/guide/rule-pages';
import { industryPages } from '../site/src/guide/industry-pages';
import { dscrExcel } from '../site/src/guide/dscr-excel';
import eligibility from '../engine/data/eligibility.json';

const BOXES = [...rulePages(), ...industryPages(), { path: '/dscr/excel/', answer: dscrExcel().answer }].map((p) => ({ path: p.path, answer: p.answer }));
const box = (path: string) => BOXES.find((b) => b.path === path)!.answer;
/** The page's own layout, which a quoted answer leaves behind. A DSCR "below the usual 1.25 floor" is a level, not a place. */
const LAYOUT = /\b(?:(?:shown|worked|table|calculator|example|figures?|loan|farm|case|see|listed|given) (?:below|above)|(?:below|above)[.,;]|this page|the calculator|the table|the example)/i;
/** A worked output: whole rupees with commas, or lakhs and percentages of two digits carried to two places. Shishu’s ₹50,000 and CGTMSE’s fee are rules. */
const OUTPUT = /₹(?!50,000,)\d{1,3}(?:,\d{2,3})+|₹\d+\.\d+ (?:lakh|crore)|\d{2}\.\d{2}%/;
const NAMES = /\b(?:Iyer|Divya|Karthik|Patil|Noor Fabrics|Vega|Bhatia|Lakshmi|Nirmala|Ravi|Sana|Kiran|Meena|Shree|Kaveri|Asha|Meera|Tarang)\b/;

/** Five texts Rahul wrote out, word for word. */
const EXACT: Record<string, string> = {
  '/eligibility/by-salary/': "Banks cap a home loan at the lower of two limits: your repayment capacity and the property's value. Lenders limit total EMIs to a share of net monthly salary (typically 40%–60% after existing loans), while RBI caps loan-to-value at 90% for loans up to ₹30 lakh, 80% up to ₹75 lakh, and 75% above ₹75 lakh.",
  '/dscr/average-or-lowest/': "Banks test both average DSCR (total cash available divided by total debt service across the loan) and the lowest single-year DSCR. A healthy average around 1.50 can hide one tight year—often right after a moratorium ends—where cash falls below the usual 1.25 floor and risks default, prompting lenders to cut the loan or extend tenure.",
  '/repayment-schedule/prepayment/': "When you prepay a loan, keeping your EMI unchanged saves far more interest than lowering the EMI. Prepayment cuts your principal immediately; keeping the same monthly payment puts more of every future instalment toward principal, shrinking the balance years faster instead of letting interest run over the original tenure.",
  '/project-report/dairy-farm/': "A dairy farm project report proves to a bank that milk sales can cover feed, upkeep, and EMIs even when animals go dry. Lenders focus on herd cost, staggered two-batch buying to keep milk flowing year-round, realistic yield and feed rates, and whether cash surplus holds a safe DSCR in the weakest year.",
  '/break-even/': "A business breaks even when sales cover all fixed and variable costs, leaving zero profit and zero loss—computed as fixed costs divided by contribution per unit (price minus variable cost). With a bank loan, accounting break-even is not enough: principal repayments drain cash without appearing as an expense, so true loan break-even is always higher."
};

describe('the Answer Boxes', () => {
  it('stand on twenty pages, one each', () => {
    expect(BOXES).toHaveLength(20); expect(new Set(BOXES.map((b) => b.answer)).size).toBe(20);
  });
  it('run 45 to 60 words in two to four sentences', () => {
    for (const { path, answer } of BOXES) {
      const n = answer.trim().split(/\s+/).length, sentences = answer.split(/(?<=\.)\s+(?=[A-Z])/).length;
      expect(n, `${path}: ${n} words`).toBeGreaterThanOrEqual(45); expect(n, `${path}: ${n} words`).toBeLessThanOrEqual(60);
      expect(sentences, path).toBeGreaterThanOrEqual(2); expect(sentences, path).toBeLessThanOrEqual(4);
    }
  });
  it('stand alone: no pointer to the page, no worked output, no invented name', () => {
    for (const { path, answer } of BOXES) {
      expect(answer, path).not.toMatch(LAYOUT); expect(answer, path).not.toMatch(OUTPUT); expect(answer, path).not.toMatch(NAMES);
    }
  });
  it('know a pointer, an output and a name when they meet one', () => {
    for (const s of ['the 10-buffalo farm below', 'as the calculator shows', 'Change the figures above.']) expect(s).toMatch(LAYOUT);
    for (const s of ['a loan of ₹49,54,000', '₹16.62 lakh', '58.02%']) expect(s).toMatch(OUTPUT);
    expect('falls below the usual 1.25 floor').not.toMatch(LAYOUT); expect('₹10 crore at a commercial bank').not.toMatch(OUTPUT);
  });
  it('carry Rahul’s five texts word for word', () => {
    for (const [path, text] of Object.entries(EXACT)) expect(box(path), path).toBe(text);
  });
  it('quote RBI’s home loan limits as the data file holds them', () => {
    const [a, b, c] = eligibility.rbiLtv.bands;
    expect(box('/eligibility/by-salary/')).toContain(`${a.pct}% for loans up to ₹${a.upTo! / 1e5} lakh, ${b.pct}% up to ₹${b.upTo! / 1e5} lakh, and ${c.pct}% above ₹${b.upTo! / 1e5} lakh`);
  });
});
