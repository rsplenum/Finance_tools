/**
 * The loan eligibility's paper as a credit officer reads it (DESK-ELIG, site/src/eligibility/document.ts), read back from
 * the PDF (pdf.js), the Word copy (mammoth) and the Excel copy (read-excel-file) by `scripts/read-doc.mjs`, on the
 * fictional cases of tests/elig-cases.ts. The figures of the home purchase are worked by hand below.
 */
import { describe, expect, it } from 'vitest';
import { askedPlans, wayRows, type EligInput } from '../engine/eligibility';
import { checkedEligibility } from '../engine/eligibility-check';
import { eligDocuments } from '../engine/elig-documents';
import { eligRead, eligibleRead } from '../engine/elig-officer';
import { docText, once, type Doc } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { reportOf } from '../site/src/doc/sheets';
import { xlsxOf } from '../site/src/doc/xlsx';
import { eligibilityDoc } from '../site/src/eligibility/document';
import { GLANCE_TITLE, eligGlance } from '../site/src/eligibility/glance';
import { docxLines, formulaParts, pdfPages, proofs, workbook, zipPart } from '../scripts/read-doc.mjs';
import { loanName } from '../engine/loan-name';
import { paperReads } from './elig-reads';
import { ELIG_CASES, HOME_GAP, HOME_SPARE, LAP_SELF, LRD, PERSONAL, TIERS } from './elig-cases';

/** The order a bank appraises a case in (Rahul, 30-12-2026): one order, on the screen and on every copy. */
const SIX = ['1. Applicant & Case Particulars', '2. Loan Eligibility & Calculation Proof', '3. Repayment Options', '4. Sensitivity & Stress Analysis', '5. Loan Repayment Schedule', '6. Documents to Submit for Loan Appraisal'];
/** The PDF and the pages on screen set the number in the margin's own form: 01, 02. */
const NUMBERED = SIX.map((h) => `0${h.replace('.', '')}`);
const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
type Case = { i: EligInput; e: ReturnType<typeof checkedEligibility>; doc: Doc; text: string };
const made = new Map<EligInput, Case>();
const build = (i: EligInput): Case => {
  if (!made.has(i)) { const e = checkedEligibility(i), doc = eligibilityDoc(i, e, TODAY)!; made.set(i, { i, e, doc, text: docText(doc) }); }
  return made.get(i)!;
};
const flat = (s: string) => s.replace(/\s+/g, ' ');
const inr = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Every number and every sentence of the input and of the engine's results, however deep. */
function reach(x: unknown, n: Set<number>, s: string[], seen = new Set<unknown>()): void {
  if (typeof x === 'number') n.add(Math.abs(x));
  else if (typeof x === 'string') s.push(x);
  else if (x && typeof x === 'object' && !seen.has(x)) { seen.add(x); for (const v of Object.values(x)) reach(v, n, s, seen); }
}
/** The figures of a text that no input and no engine result holds: amounts, shares and anything with a decimal. */
function strangers({ i, e }: Case, text: string): string[] {
  const n = new Set<number>(), s: string[] = [];
  const { paid, ...reads } = paperReads(i, e)!;
  reach([i, e, eligRead(i, e), eligibleRead(i, eligRead(i, e)!), eligDocuments(i, e), wayRows(e), askedPlans(e, i.matters), reads], n, s);
  if (e.cap) n.add(100 - e.cap.marginPct); // the margin's other side, as a ceiling
  const forms = new Set<string>(), add = (v: number) => forms.add(v.toLocaleString('en-IN'));
  for (const v of n) { add(Math.round(v)); for (const by of [1, 1000, 100000, 10000000]) for (const p of [0, 1, 2]) { const x = v / by; forms.add(x.toFixed(p)); add(Number(x.toFixed(p))); } }
  // The schedule's hundreds of amounts print in whole rupees alone, so none of them lets a share or a lakh figure pass.
  const months = new Set<number>(); reach(paid, months, s); for (const v of months) add(Math.round(v));
  // The EMI of ₹1,00,000, the proof's own step, with the decimals it is worked to.
  forms.add('1,00,000');
  const per = paperReads(i, e)?.proof?.perLakh;
  if (per) for (const d of [2, 3, 4, 5, 6]) forms.add(per.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const said = s.join('\n');
  return [...new Set([...text.replace(/\d{2}-\d{2}-\d{4}/g, '').matchAll(/₹?(\d[\d,]*(?:\.\d+)?)(%?)/g)].filter((m) => m[0].startsWith('₹') || m[2] || /[,.]\d/.test(m[1])).map((m) => m[1].replace(/,$/, '')))]
    .filter((f) => !forms.has(f) && !said.includes(f));
}

describe.each(Object.entries(ELIG_CASES))('the eligibility paper, %s', (_name, input) => {
  const c = build(input);
  it('holds no figure the engine did not work out or the applicant did not state, in any file', async () => {
    const pdf = (await pdfPages(pdfOf(c.doc, DAY))).slice(1).join('\n'), word = (await docxLines(docxOf(c.doc, DAY))).lines.join('\n');
    expect([...c.text.matchAll(/₹[\d,]+/g)].length).toBeGreaterThan(15);
    for (const t of [c.text, pdf, word]) expect(strangers(c, t)).toEqual([]);
  });
  it('a figure of nobody’s is caught', () => { expect(strangers(c, 'EMI ₹12,34,567 at 613.7%')).toEqual(['12,34,567', '613.7']); });
  it('opens on the cover, then the six sections in the bank’s order, on the screen’s pages, the PDF and the Word copy', async () => {
    const pages = await pdfPages(pdfOf(c.doc, DAY)), r = eligRead(c.i, c.e)!, reads = paperReads(c.i, c.e)!;
    expect(pages[0]).toContain('LOAN ELIGIBILITY STATEMENT');
    expect(pages[1].split('\n')[1]).toBe(NUMBERED[0]);
    const heads = c.doc.parts.flatMap((p) => p.sheetOnly ? [] : p.section ?? []);
    expect(heads).toEqual(SIX);
    // Each head once as a line of its own after the cover's contents, in the same order in each file.
    const pdf = pages.slice(1).join('\n').split('\n'), word = (await docxLines(docxOf(c.doc, DAY))).lines;
    for (const [lines, names] of [[pdf, NUMBERED], [word, SIX]]) { const at = names.map((h) => lines.lastIndexOf(h)); expect(at.every((x) => x >= 0), JSON.stringify(names.filter((_, k) => at[k] < 0))).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at); }
    expect(reportOf(c.doc, true).sections.map(([said]) => said).filter((n) => SIX.includes(n))).toEqual(SIX);
    for (const s of reads.stress!.rows) for (const n of [s.emi, s.eligible]) expect(pdf.join('\n')).toContain(inr(n));
    expect(pdf.join('\n')).toContain(inr(r.eligible));
    expect(pages.at(-1)).toContain('Signature');
  });
  it('the glance is the screen’s alone: the paper opens on its sections', () => {
    expect(docText({ ...c.doc, parts: [eligGlance(c.i, c.e)!] })).toContain(GLANCE_TITLE);
    expect(c.text).not.toContain(GLANCE_TITLE);
  });
  it('names each loan, never "Loan 1"', () => {
    expect(c.text).not.toMatch(/(?:^|[^a-z] ?)Loan \d\b/m);
    for (const l of c.i.loans ?? []) if (l.type) expect(c.text).toContain(loanName(c.i.loans, c.i.loans!.indexOf(l)));
  });
  it('the maximum eligible loan is the lowest of its limits, proved in the workbook where two or more hold it', async () => {
    const r = eligRead(c.i, c.e)!, caps = [r.income, r.aged, ...(r.property !== undefined ? [r.property] : [])];
    expect(r.eligible).toBe(Math.min(...caps));
    const bytes = xlsxOf(c.doc, DAY), all = await proofs(bytes);
    expect(await formulaParts(bytes)).toEqual([]); // every formula there is a proof of an allowed form, and holds
    expect(all.filter((p) => /MIN\(/.test(p.formula)).length, JSON.stringify(all.map((p) => p.formula))).toBeGreaterThanOrEqual(r.ceilings.filter((x) => x.id !== 'own').length > 1 ? 1 : 0);
  });
  it('prints the documents the engine names for this applicant', () => {
    for (const g of eligDocuments(c.i, c.e).groups) for (const x of g.rows) expect(flat(c.text)).toContain(flat(x.what));
  });
});

describe('the home purchase short of money, by hand', () => {
  const c = build(HOME_GAP), r = eligRead(c.i, c.e)!;
  // Price 60,00,000 + charges 4,20,000 = 64,20,000. Own 12,00,000. Required: 52,20,000. Income: 90,000 less 60% to live on
  // and to the EMI running (18,000) = 90,000 × 60% − 18,000 = 36,000 a month for the EMI. Property: 60,00,000 × 80%.
  const v = (n: number, pct: number) => { const x = pct / 1200; return (36000 * (1 - (1 + x) ** -n)) / x; };
  it('the ceilings, the gap and the closure, worked a second way', () => {
    expect(r.property).toBe(4800000);
    expect(r.eligible).toBe(Math.floor(v(r.instalments, 8.5) / 1000) * 1000);
    expect([r.funding!.cost, r.funding!.gap]).toEqual([6420000, 6420000 - r.eligible - 1200000]);
    // Closed, the car's 18,000 goes to the EMI: 54,000 a month carries more than the property allows.
    expect(v(r.instalments, 8.5) * 1.5).toBeGreaterThan(4800000);
    expect(r.closeAll!.eligible).toBe(4800000);
  });
  it('prints them, in the PDF, the Word copy and the workbook', async () => {
    const pdf = flat((await pdfPages(pdfOf(c.doc, DAY))).join('\n')), word = (await docxLines(docxOf(c.doc, DAY))).lines.join('\n');
    for (const t of ['Shortfall to be arranged', 'Total means of finance', 'Eligible loan then', 'With the EMI held at']) for (const [k, x] of [['pdf', pdf], ['word', word]]) expect(x.includes(t), `${k}: ${t}`).toBe(true);
    for (const n of [r.funding!.cost, r.funding!.gap, 4800000, r.closeAll!.unlocks]) for (const x of [pdf, word]) expect(x).toContain(inr(n));
    // The charts keep their names in the Word copy, for a reader who cannot see them.
    const drawn = (await zipPart(docxOf(c.doc, DAY), 'word/document.xml'))!;
    for (const t of ['Loan supported at each step']) { expect(pdf).toContain(t); expect(drawn).toContain(`descr="${t}`); }
    const cells = (await workbook(xlsxOf(c.doc, DAY))).flatMap((s: { data: unknown[][] }) => s.data.flat());
    for (const n of [r.funding!.cost, r.funding!.gap, r.closeAll!.unlocks]) expect(cells).toContain(n);
  });
  it('the cost, the means of finance and the lowest limit are proved in the workbook', async () => {
    const all = await proofs(xlsxOf(c.doc, DAY)), funding = all.filter((p) => p.sheet === 'Eligibility');
    expect(funding.length, JSON.stringify(funding.map((p) => p.formula))).toBeGreaterThanOrEqual(3); // each total, and one against the other
    expect(all.some((p) => p.formula.includes('MIN('))).toBe(true);
  });
});

describe('a fact not given is not named', () => {
  const words = (i: EligInput) => build(i).text;
  it('no loan runs: no closure chapter, and no existing EMI in any working', () => {
    for (const i of [HOME_SPARE, PERSONAL, LRD]) expect(words(i)).not.toMatch(/Existing loans closed|existing loans closed|Less: existing EMIs|₹0 (?:existing|running) EMIs/);
    for (const i of [HOME_GAP, LAP_SELF]) expect(words(i)).toContain('Closure of existing loans: cost and benefit');
  });
  it('no money stated: no funding, no contribution, no shortfall', () => {
    for (const i of [LAP_SELF, PERSONAL, LRD, TIERS]) expect(words(i)).not.toMatch(/Means of finance|Shortfall|Borrower’s contribution|Funding of the purchase|own funds/);
  });
  it('the charges left blank: the paper says the cost leaves them out; typed, even as nil, it does not', () => {
    const left = build({ ...HOME_GAP, charges: undefined }), says = 'are not stated and are not included in the cost.';
    expect(eligRead(left.i, left.e)!.funding!.cost).toBe(6000000);
    expect(left.text).toContain(says);
    for (const i of [HOME_GAP, { ...HOME_GAP, charges: 0 }]) expect(words(i)).not.toContain(says);
  });
  it('no property: no loan-to-value', () => { expect(words(PERSONAL)).not.toMatch(/LTV|Loan-to-value|Loan to value|property/i); });
  it('an option that needs a figure not given', () => { for (const i of Object.values(ELIG_CASES)) expect(words(i).replace(/The balance outstanding on [^\n]* is not furnished/g, '')).not.toContain('not furnished'); });
});

describe('an instalment that changes, and a paper with no reading', () => {
  it('tiers: the first EMI is named so, its reading within the norm, and no tenure with one EMI held', () => {
    const c = build(TIERS), r = eligRead(c.i, c.e)!;
    expect(r.stepped).toBe(true);
    expect(c.text).toContain('First EMI (monthly)');
    expect(c.text).not.toContain('Tenure at the present EMI');
    expect(Math.round(r.foir * 10)).toBeLessThanOrEqual(Math.round(r.norm * 10));
  });
  it('while a fact is awaited the paper is as it was: provisional, with no glance', () => {
    const i = { ...HOME_GAP, applicants: [{ ...HOME_GAP.applicants[0], incomes: [] }] } as EligInput, e = checkedEligibility(i), doc = eligibilityDoc(i, e, TODAY);
    expect(eligRead(i, e)).toBeUndefined();
    expect(eligGlance(i, e)).toBeUndefined();
    if (doc) { expect(doc.mark).toBe('Provisional'); expect(docText(doc)).not.toContain(GLANCE_TITLE); }
  });
  it('the borrower, the bank and who prepared it stand on the cover when typed', () => {
    const c = build(PERSONAL), t = docText({ ...c.doc, parts: [once(eligibilityDoc(c.i, c.e, TODAY, { name: 'Meera Joshi', bank: 'Example Bank', by: 'R. Iyer' })!).parts[0]] });
    for (const x of ['Meera Joshi', 'Bank: Example Bank', 'R. Iyer']) expect(t).toContain(x);
    expect(docText({ ...c.doc, parts: [c.doc.parts[0]] })).not.toContain('Bank');
  });
});
