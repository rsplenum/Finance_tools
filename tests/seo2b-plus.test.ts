/**
 * The scheme guide pages (SEO2b+): every figure a page quotes, worked again apart from the engine (rule 15).
 * The EMI from the closed form; PMEGP's margin money, PMFME's grant and its building cap, the Mudra level and the PMEGP
 * list's counts by hand from the guidelines' own rules; each page's sums and its year table read back from what it prints.
 */
import { describe, expect, it } from 'vitest';
import { loanEmi, mudraFit, pmegpList, pmegpSplit, pmfmeSplit } from '../engine/guide-schemes';
import LIST from '../engine/data/pmegp-list.json';
import { CASES, EMI_CASE, caseReport, reportGuides, pathOf, type Guide } from '../site/src/guide/report-guides';
import { termOf } from '../site/src/guide/Eq';

const g = Object.fromEntries(reportGuides().map((x) => [x.slug, x])) as Record<string, Guide>;
/** The last figure in a printed term: "machinery ₹9,00,000" → 900000; "₹10,28,571.43" → 1028571.43. */
const amount = (t: string) => { const m = t.match(/(-?[\d,]+(?:\.\d+)?)(?!.*\d)/); return m ? Number(m[1].replace(/,/g, '')) : NaN; };
/** A printed term's value: "75% × ₹54,00,000" is the share of the figure; any other term its last figure. */
const value = (t: string) => { const m = t.match(/^([\d.]+)% × ₹([\d,]+)$/); return m ? (Number(m[1]) / 100) * Number(m[2].replace(/,/g, '')) : amount(t); };
const fact = (x: Guide, label: RegExp) => [...x.answer, ...x.facts].find((a) => label.test(a.label))?.value;

describe('the term-loan EMI, by the closed form', () => {
  const { amount: P, ratePct, years } = EMI_CASE, r = ratePct / 1200, n = years * 12;
  const exact = (P * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const E = Math.ceil(exact); // banks round the EMI up to the rupee
  /** The balance after k level instalments of E: P(1 + r)^k − E((1 + r)^k − 1)/r. */
  const balance = (k: number) => P * (1 + r) ** k - (E * ((1 + r) ** k - 1)) / r;
  const last = balance(n - 1) * (1 + r);
  const e = loanEmi(P, ratePct, years, EMI_CASE.start)!;
  /** The lender’s way, month by month: each month’s interest rounded to the rupee, the last instalment what is left. */
  const lender: { interest: number; principal: number; left: number }[] = [];
  for (let k = 0, b = P; k < n; k++) {
    const i = Math.round((b * ratePct) / 1200), pay = k === n - 1 ? b + i : E;
    b = b + i - pay;
    lender.push({ interest: i, principal: pay - i, left: b });
  }
  const lastPaid = lender[n - 1].interest + lender[n - 1].principal;

  it('the EMI is the exact one rounded up: 42,152', () => {
    expect(E).toBe(42152);
    expect(e.emi).toBe(E);
  });
  it('the last instalment is what is left, and the interest is all paid less the loan', () => {
    expect(lastPaid).toBe(42106);
    expect(E * (n - 1) + lastPaid).toBe(3540722);
    expect(e.paid).toBe(3540722);
    expect(e.interest).toBe(1040722);
    // The closed form, unrounded, lands within a rupee an instalment of the lender’s rounded months.
    expect(Math.abs(E * (n - 1) + last - e.paid)).toBeLessThanOrEqual(n);
  });
  it('each year’s balance is the closed form after that many instalments, and its interest what was paid less what was repaid', () => {
    let k = 0;
    for (const y of e.years) {
      const months = lender.slice(k, k + y.instalments);
      k += y.instalments;
      expect(y.closing, y.year).toBe(lender[k - 1].left);
      expect(y.interest, y.year).toBe(months.reduce((t, m) => t + m.interest, 0));
      expect(y.principal, y.year).toBe(months.reduce((t, m) => t + m.principal, 0));
      expect(Math.abs(y.closing - (k === n ? 0 : balance(k))), y.year).toBeLessThanOrEqual(n);
    }
    expect(k).toBe(n);
    // Drawn as November 2026 opens, the first instalment at its end: five instalments in 2026-27.
    expect(e.years[0].year).toBe('2026-27');
    expect(e.years[0].instalments).toBe(5);
    expect(lender.slice(0, 5).reduce((t, m) => t + m.interest, 0)).toBe(107586);
    expect(lender[4].left).toBe(2396826);
  });
  it('the page prints the same EMI and total interest', () => {
    const x = g['term-loan-emi'];
    expect(x.answer.map((a) => a.value).join(' ')).toContain('₹42,152');
    expect(JSON.stringify(x)).toContain('₹10,40,722');
  });
});

describe('PMEGP, by the guidelines’ rule', () => {
  const { exact, printed } = caseReport(CASES.pmegp);
  const sc = exact.scheme!;
  it('the cost PMEGP counts is the building, machinery and the working capital, land out', () => {
    // Special category, rural, manufacturing: 35% margin money on the project cost (para 4.1 of the guidelines).
    const base = 300000 + 900000 + exact.cost.filter((c) => !/building|machinery|land/i.test(c.label)).reduce((t, c) => t + c.amount, 0);
    expect(base).toBeGreaterThan(1200000);
    const hand = pmegpSplit(base, 'special', 'rural', 'manufacturing')!;
    expect(hand.ratePct).toBe(35);
    expect(Math.abs(sc.subsidy! - 0.35 * sc.base!)).toBeLessThanOrEqual(1);
    expect(Math.round(0.35 * sc.base!)).toBe(469710);
  });
  it('the loan repaid is the loan sanctioned less the margin money, and the finance adds to the cost', () => {
    expect(Math.round(1140000 - sc.subsidy!)).toBe(670290);
    expect(Math.abs(exact.finance.termLoan - (1140000 - sc.subsidy!))).toBeLessThanOrEqual(1);
    const f = printed.finance;
    // A composite scheme: the working-capital loan is among the means, the whole requirement in the cost (PR-01).
    expect(f.wcLoan).toBe(106521);   // 75% of ₹1,42,027.40
    expect(f.promoter + (f.subsidy ?? 0) + f.termLoan + f.wcLoan + (f.unsecured ?? 0)).toBe(f.total);
    expect(f.total).toBe(printed.projectCost);
  });
});

describe('PMFME, the building cap and the grant cap', () => {
  it('Asha: the building is held to 30% of what is counted, and the grant to ₹10 lakh', () => {
    const allowed = Math.min(1400000, (0.3 / 0.7) * 2400000);
    expect(allowed.toFixed(2)).toBe('1028571.43');
    const worked = 0.35 * (2400000 + allowed);
    expect(Math.round(worked)).toBe(1200000);
    const p = pmfmeSplit(2400000, 1400000)!;
    expect(p.civil).toBeCloseTo(allowed, 2);
    expect(p.grant).toBe(Math.min(worked, 1000000));
    const { exact } = caseReport(CASES.pmfme);
    expect(exact.scheme!.subsidy).toBe(1000000);
    expect(exact.finance.termLoan).toBe(3200000 - 1000000);
    // The line under the case's name (UX-106): the whole ₹38,00,000, against 90% of the eligible cost, which is 24,00,000 ÷ 0.7.
    expect(Math.round((0.9 * 2400000) / 0.7)).toBe(3085714);
    const pmfme = reportGuides().find((x) => x.slug === 'pmfme')!;
    for (const w of ['₹32,00,000', '₹38,00,000', '30%', '₹34,28,571', '90%', '₹30,85,714']) expect(pmfme.who.line).toContain(w);
    for (const slug of ['pmfme', 'pmegp']) expect(reportGuides().find((x) => x.slug === slug)!.source, slug).not.toMatch(/rates:/); // said once, in the paragraph under it
  });
  it('Gita (ODOP): the building is within the 30%, so the grant is 35% of all of it', () => {
    expect(200000 / (800000 + 200000)).toBeLessThanOrEqual(0.3);
    const p = pmfmeSplit(800000, 200000)!;
    expect(p.grant).toBe(0.35 * 1000000);
    const { exact } = caseReport(CASES.odop);
    expect(exact.scheme!.subsidy).toBe(350000);
    expect(exact.finance.termLoan).toBe(800000 - 350000);
  });
  it('the ODOP and PMFME pages say the scheme runs to 31-03-2027, and ODOP where each district’s product comes from', () => {
    for (const s of ['pmfme', 'odop']) expect(g[s].notes.join(' ')).toMatch(/31-03-2027.*O\.M\. of 30-09-2026/);
    expect(g.odop.notes.join(' ')).toMatch(/district/i);
  });
});

describe('Mudra, the level by the loan and the limit together', () => {
  // Shishu to ₹50,000, Kishor to ₹5 lakh, Tarun to ₹10 lakh, Tarun Plus to ₹20 lakh (Union Budget 2024-25).
  const byHand = (t: number) => (t <= 50000 ? 'shishu' : t <= 500000 ? 'kishor' : t <= 1000000 ? 'tarun' : t <= 2000000 ? 'tarunPlus' : undefined);
  it('Sana: ₹5,50,000 and the limit the report works out fall in Tarun', () => {
    const limit = caseReport(CASES.mudra).printed.wcLimit;
    expect(limit).toBe(83885);
    const m = mudraFit(550000, limit)!;
    expect(m.total).toBe(550000 + limit);
    expect(byHand(m.total)).toBe('tarun');
    expect(m.level?.id).toBe('tarun');
    for (const t of [50000, 50001, 500000, 500001, 1000000, 1000001, 2000000]) expect(mudraFit(t, 0)!.level?.id).toBe(byHand(t));
    expect(mudraFit(2000001, 0)!.over).toBe(true);
  });
});

describe('the PMEGP list', () => {
  it('counts each fit from the data file itself', () => {
    const l = pmegpList();
    const count = (f: string) => LIST.activities.filter((a) => a.fit === f).length;
    expect(l.count).toEqual({ yes: count('yes'), condition: count('condition'), ask: count('ask'), no: count('no') });
    expect([count('yes'), count('condition'), count('ask'), count('no')]).toEqual([19, 9, 2, 5]);
    expect(l.rows.length).toBe(35);
  });
});

describe('every scheme page, read back from what it prints', () => {
  const all = reportGuides();
  it('each sum adds up and each product multiplies, within the rounding it prints', () => {
    for (const x of all) for (const b of x.blocks) for (const eq of b.equations ?? []) {
      // A term may carry its words apart (Eq.tsx): read the figure, and the sign it carries when it differs.
      const q = { ...eq, terms: eq.terms.map((x) => termOf(x).value) }, sign = eq.terms.map((x, i) => (i && (termOf(x).op ?? eq.op) === '−' ? -1 : 1));
      const t = q.terms.map(value), res = amount(q.result), dp = q.result.match(/\.(\d+)%$/)?.[1].length ?? 0;
      const tol = /%$/.test(q.result) ? 0.5 * 10 ** -dp + 1e-9 : /\.\d\d$/.test(q.result) ? 0.01 : 1;
      if (t.some(Number.isNaN) || q.terms.every((s) => !/[₹%]/.test(s))) continue; // a formula in letters (the EMI) or a "lower of" in words
      if (q.op === '+') expect(Math.abs(t.reduce((a, v, i) => a + sign[i] * v, 0) - res), `${x.slug}: ${q.name}`).toBeLessThanOrEqual(tol);
      if (q.op === '−' && t.length === 2) expect(Math.abs(t[0] - t[1] - res), `${x.slug}: ${q.name}`).toBeLessThanOrEqual(tol);
      if (q.op === '÷' && t.length === 2) {
        const d = /%$/.test(q.terms[1]) ? t[1] / 100 : t[1], r = t[0] / d;
        expect(Math.abs((/%$/.test(q.result) ? r * 100 : r) - res), `${x.slug}: ${q.name}`).toBeLessThanOrEqual(tol);
      }
      if (q.op === '×' && /%$/.test(q.terms[0])) expect(Math.abs((t[0] / 100) * t[1] - res), `${x.slug}: ${q.name}`).toBeLessThanOrEqual(tol);
    }
  });
  it('each year table’s DSCR is its cash over what is due, and the lowest year is marked', () => {
    for (const x of all) for (const b of x.blocks) {
      if (!b.table || b.table.head.at(-1) !== 'DSCR') continue;
      const col = (h: string) => b.table!.head.indexOf(h), [ca, cs, cd] = [col('Cash available'), col('Debt service'), col('DSCR')]; // a business page adds a column or two (SEO3)
      expect([ca, cs].every((i) => i > 0), x.slug).toBe(true);
      const rows = b.table.rows.map((r) => ({ fy: r.cells[0], a: amount(r.cells[ca]), s: amount(r.cells[cs]), d: r.cells[cd], mark: r.kind === 'mark' }));
      for (const r of rows) if (r.s > 0) expect(Math.abs(r.a / r.s - Number(r.d)), `${x.slug} ${r.fy}`).toBeLessThan(0.006);
      const counted = rows.filter((r) => r.s > 0), low = counted.reduce((p, q) => (q.a / q.s < p.a / p.s ? q : p));
      expect(rows.find((r) => r.mark)?.fy, x.slug).toBe(low.fy);
    }
  });
  it('the average DSCR is the total cash over the total due, never the mean of the years', () => {
    for (const [slug, s] of [['pmegp', CASES.pmegp], ['mudra', CASES.mudra], ['msme-loan', CASES.msme], ['pmfme', CASES.pmfme], ['odop', CASES.odop]] as const) {
      const { exact } = caseReport(s);
      const used = exact.years.filter((y) => y.dscr !== undefined);
      const hand = used.reduce((t, y) => t + y.available, 0) / used.reduce((t, y) => t + y.service, 0);
      expect(Math.abs(hand - exact.average!), slug).toBeLessThan(0.005);
      expect(fact(g[slug], /^Average DSCR/)).toBe(exact.average!.toFixed(2));
    }
  });
  it('each page has its own path, hub and a calculator, and none names a PAN or GSTIN', () => {
    const paths = all.map(pathOf);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(['/break-even/', '/repayment-schedule/business-loan-emi/', '/cma/working-capital/', '/cma/cc-limit/', '/projections/balance-sheet-for-bank-loan/', '/project-report/cgtmse/', '/repayment-schedule/term-loan-emi/', '/project-report/pmegp/', '/project-report/pmegp/list/', '/project-report/mudra/',
      '/project-report/msme-loan/', '/project-report/pmfme/', '/project-report/odop/',
      '/repayment-schedule/prepayment/', '/repayment-schedule/emi-or-equal-principal/', '/estimate/cost-per-sq-ft/', '/eligibility/loan-against-property/', '/eligibility/by-salary/', '/cma/what-it-holds/', '/project-report/dairy-farm/', '/project-report/poultry-farm/', '/project-report/restaurant/', '/project-report/hotel/']);
    for (const x of all) expect(JSON.stringify(x)).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b|\b\d{2}[A-Z]{5}\d{4}[A-Z]\dZ\w\b/);
  });
});
