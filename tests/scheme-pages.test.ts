/**
 * AIO1 and AIO2: the seven loan-route pages read back (docs/AI-OVERVIEW-TEMPLATE.md). Every figure in their tables and answers is worked
 * here a second time from the typed facts: the EMI by paying the loan down month by month to nil, the rest by plain
 * arithmetic. The rules' own figures are typed here from the official releases (28-12-2026), never read from the data file.
 */
import { describe, expect, it } from 'vitest';
import { rulePage } from '../site/src/guide/rule-pages';
import { cgtmseProps, msmeProps, mudraProps, pmegpProps, pmfmeProps, termProps } from '../site/src/guide/scheme-pages';
import { reportGuides } from '../site/src/guide/report-guides';
import { carriedOf, scheduleHref } from '../site/src/schedule/carry';

const n = (s: string) => Number(s.replace(/^[^\d₹-]*₹?/, '').replace(/[₹,]/g, ''));
const at = (path: string) => { const p = rulePage(path); if (!p) throw new Error(`no page ${path}`); return p; };
const rows = (path: string) => at(path).bench.table.rows.map((r) => r.cells);
const tab = (path: string, id: string) => { const t = at(path).tables.find((x) => x.id === id); if (!t) throw new Error(`no table ${id}`); return t.rows.map((r) => r.cells); };
/** The whole-rupee instalment that first pays a loan off in its months, found by paying the loan down. */
const emi = (P: number, pct: number, months: number) => {
  const left = (e: number) => { let b = P; for (let i = 0; i < months; i++) b = b * (1 + pct / 1200) - e; return b; };
  let lo = 0, hi = P * 2; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (left(m) <= 0) hi = m; else lo = m; }
  return hi;
};
const near = (a: number, b: number, d = 1) => expect(Math.abs(a - b), `${a} against ${b}`).toBeLessThanOrEqual(d);

describe('/project-report/mudra/', () => {
  const P = '/project-report/mudra/';
  it('works each level’s EMI and its cover before and after drawings', () => {
    const typed = at(P).bench.table.rows.map((r) => r.snap!.set as Record<string, number>);
    expect(typed.map((x) => x.loan)).toEqual([50000, 300000, 550000, 1500000]);
    rows(P).forEach(([, e, before, after], i) => {
      const x = typed[i], due = emi(x.loan, 11, x.years * 12) + (x.loan * 0.0075) / 12;
      near(n(e), emi(x.loan, 11, x.years * 12));
      near(Number(before), x.surplus / due, 0.006); near(Number(after), (x.surplus - x.drawings) / due, 0.006);
    });
    // The shop's surplus: 2027-28's cash of ₹2,08,954 with the report's own 1% fee put back, a month's share, and drawings of ₹15,000.
    const s = Number(mudraProps().start.surplus);
    expect(s).toBeGreaterThan(208954 / 12 + 15000); expect(s).toBeLessThan((208954 + 550000 * 0.0125) / 12 + 15000);
  });
  it('says the 2026 rules: four levels, ₹20 lakh, 0.75%, 31-03-2031, 01-04-2026, no subsidy', () => {
    const all = JSON.stringify(at(P));
    for (const w of ['Tarun Plus', '₹20,00,000', '0.75%', '31-03-2031', '₹5,000 crore', '01-04-2026', 'There is no subsidy']) expect(all).toContain(w);
  });
});

describe('/project-report/cgtmse/', () => {
  const P = '/project-report/cgtmse/';
  it('prices each slab at Circular 251’s standard rate', () => {
    const by = [[1000000, 0.37], [5000000, 0.55], [10000000, 0.6], [20000000, 0.85], [50000000, 1], [80000000, 1.1], [100000000, 1.2]];
    expect(rows(P).map((r) => r.map(n))).toEqual(by.map(([loan, pct]) => [loan, pct, Math.round((loan * pct) / 100)]));
  });
  it('covers 75% in general, 85% of a micro loan to ₹5 lakh and 90% for women', () => {
    expect(tab(P, 'cover').map((r) => r.slice(1).map(Number))).toEqual([[75, 75, 75], [85, 75, 75], [80, 80, 75], [85, 85, 85], [90, 90, 90]]);
    expect(at(P).tables.find((t) => t.id === 'cover')!.text).toContain('₹36,00,000 is covered and the bank carries ₹4,00,000');
    expect(cgtmseProps().start).toMatchObject({ loan: 4000000, group: 'women' });
  });
});

describe('who gets ₹10 crore under CGTMSE (UX-105)', () => {
  const P = '/project-report/cgtmse/';
  it('names each lender’s cap in the first table, and the enterprise it is for', () => {
    expect(at(P).tables[0].id).toBe('lenders');
    expect(tab(P, 'lenders').map((r) => n(r[1]))).toEqual([10, 5, 2, 0.5].map((cr) => cr * 1e7));
    expect(at(P).tables[0].text).toMatch(/micro or small enterprise registered on Udyam.*medium enterprise is not eligible/);
    expect(at(P).tables[0].note).toContain('₹25 crore in plant, machinery or equipment and a turnover of up to ₹100 crore');
  });
  it('says 90% holds for women to ₹10 crore, on what terms, and the micro rate in the North-East', () => {
    const w = JSON.stringify(tab(P, 'women'));
    for (const x of ['90% at every loan size up to ₹10 crore', 'at least 51%', 'investment grade', '10% less', 'share covered']) expect(w).toContain(x);
    expect(at(P).tables.find((t) => t.id === 'cover')!.note).toContain('gets 85% cover up to ₹5 lakh, the rate for any micro enterprise. It gets 80% above ₹5 lakh up to ₹50 lakh, and 75% above ₹50 lakh.');
  });
  it('never gives ₹10 crore without its lender, in either page’s answer', () => {
    for (const p of [P, '/project-report/msme-loan/']) expect(at(p).answer).toContain('₹10 crore at a commercial bank');
  });
});

describe('/project-report/pmegp/', () => {
  const P = '/project-report/pmegp/';
  it('splits one cost four ways', () => {
    const cost = Number(pmegpProps().start.cost);
    expect(cost).toBe(1342027);
    [[10, 15], [10, 25], [5, 25], [5, 35]].forEach(([own, sub], i) => {
      const [, o, s, l] = rows(P)[i];
      near(n(o), (cost * own) / 100); near(n(s), (cost * sub) / 100); near(n(l), cost * (1 - (own + sub) / 100), 2);
    });
  });
  it('carries one unit from its cost to the loan it repays, and the column adds', () => {
    const v = tab(P, 'case').map((r) => n(r[1]));
    expect([v[0], v[1], v[5]]).toEqual([300000, 900000, 1140000]);
    expect(v[0] + v[1] + v[2]).toBe(v[3]); expect(v[3] - v[4]).toBe(v[5]); expect(v[5] - v[6]).toBe(v[7]);
  });
  it('gives the present ceilings, calls the old ones old, and says what the portal showed', () => {
    const all = JSON.stringify(at(P)), g = reportGuides().find((x) => x.slug === 'pmegp')!;
    for (const w of ['₹50,00,000', '₹20,00,000', '₹1,00,00,000', '₹25,00,000', 'Older pages still show ceilings of ₹25 lakh and ₹10 lakh']) expect(all).toContain(w);
    expect(g.notes[0]).toMatch(/late December 2026.*paused.*pmegp\.msme\.gov\.in, the PMEGP 2\.0 portal.*kviconline\.gov\.in/);
    expect(at(P).source).toContain('pmegp.msme.gov.in'); expect(all.match(/pmegp\.msme\.gov\.in/g)!.length).toBeGreaterThan(2);
  });
});

describe('/project-report/msme-loan/', () => {
  const P = '/project-report/msme-loan/';
  it('sends five projects to their routes, each with its EMI', () => {
    const loans = [600000, 1800000, 3000000, 11000000, 90000000];
    expect(rows(P).map((r) => r[3])).toEqual(['Mudra', 'Bank’s own', 'CGTMSE', 'Collateral', 'CGTMSE']);
    rows(P).forEach((r, i) => { expect(n(r[1])).toBe(loans[i]); near(n(r[2]), emi(loans[i], 10.25, 84)); });
    expect(Number(msmeProps().start.outlay) - Number(msmeProps().start.own)).toBe(3000000);
  });
  it('leads to the pages it compares', () => {
    const all = JSON.stringify(at(P));
    for (const x of ['mudra', 'cgtmse', 'pmegp', 'dairy-farm', 'specimen']) expect(all).toContain(`/project-report/${x}/`);
  });
});

describe('/repayment-schedule/term-loan-emi/', () => {
  const P = '/repayment-schedule/term-loan-emi/', L = 2500000, r = 10.5 / 1200;
  /** Seven years of months, paid as each row says; the interest and the first two years' payments counted as they go. */
  const walk = (holiday: number, added: boolean) => {
    let base = L; if (added) for (let m = 0; m < holiday; m++) base += Math.round(base * r);
    const e = emi(base, 10.5, 84 - holiday), due: number[] = [0, 0];
    let b = L, interest = 0;
    for (let m = 0; m < 84; m++) {
      const i = Math.round(b * r); interest += i; // interest charged in whole rupees each month
      const pay = m < holiday ? (added ? 0 : i) : Math.min(e, b + i);
      b = b + i - pay; if (m < 24) due[Math.floor(m / 12)] += pay;
    }
    return { e, interest, due };
  };
  const cases: [number, boolean][] = [[0, false], [6, false], [6, true], [12, false], [12, true]];
  it('works the EMI, the interest and what each moratorium adds', () => {
    const plain = walk(0, false).interest;
    rows(P).forEach(([, e, all, extra], i) => { const w = walk(...cases[i]); near(n(e), w.e); near(n(all), w.interest, 3); near(n(extra), w.interest - plain, 4); });
    expect(termProps().start).toMatchObject({ amount: L, rate: 10.5, years: 7, holiday: 6 });
  });
  it('shows the first two years’ debt service and DSCR on ₹6,90,000 a year, each at two decimals (UX-105)', () => {
    // By a separate month-by-month walk: EMIs of ₹42,151.68, 44,358.10, 46,738.44, 46,947.42 and 52,121.19.
    expect(tab(P, 'first-year').map((r) => [r[2], r[4]])).toEqual([['1.36', '1.36'], ['1.74', '1.30'], ['2.46', '1.23'], ['2.63', '1.22'], ['None due', '1.10']]);
    expect(JSON.stringify(at(P))).not.toMatch(/\b\d\.\d{3,}\b/);
    tab(P, 'first-year').forEach(([, d1, c1, d2, c2], i) => {
      const w = walk(...cases[i]);
      near(n(d1), w.due[0], 2); near(n(d2), w.due[1], 2); near(Number(c2), 690000 / w.due[1], 0.006);
      if (w.due[0]) near(Number(c1), 690000 / w.due[0], 0.006); else expect(c1).toBe('None due');
    });
  });
});

describe('the way into the repayment schedule (schedule/carry.ts)', () => {
  it('carries the loan and its moratorium there and back', () => {
    const href = scheduleHref({ amount: 2500000, rate: 10.5, tenure: 84, holiday: 6, treat: 'added' });
    expect(href).toBe('/repayment-schedule/?example=repay-example&amount=2500000&rate=10.5&tenure=84&holiday=6&holidayInterest=added');
    expect(carriedOf(href.split('?')[1])).toEqual({ amount: '25,00,000', rate: '10.5', tenure: '84', holiday: '6', holidayInterest: 'added' });
  });
  it('drops what does not read, and carries nothing without its sample', () => {
    expect(carriedOf('?example=repay-example&amount=12L&rate=abc&tenure=6&holiday=6&holidayInterest=never')).toEqual({});
    expect(carriedOf('?amount=2500000')).toBeUndefined();
  });
});

describe('/repayment-schedule/business-loan-emi/', () => {
  const P = '/repayment-schedule/business-loan-emi/', L = 1000000;
  /** The loan paid down month by month at the whole-rupee EMI: the interest and the balance after each month. */
  const run = (pct: number, months: number) => { const e = emi(L, pct, months), left: number[] = [], int: number[] = []; let b = L; for (let k = 0; k < months; k++) { const i = (b * pct) / 1200; int.push(i); b = Math.max(0, b + i - e); left.push(b); } return { e, left, int, sum: int.reduce((a, x) => a + x, 0) }; };
  /** The rate at which the EMIs are worth the loan less its fee. */
  const apr = (pct: number, months: number, fee: number) => { const e = emi(L, pct, months), got = L * (1 - fee / 100); let lo = 0.0001, hi = 0.1; for (let k = 0; k < 60; k++) { const i = (lo + hi) / 2; if ((e * (1 - (1 + i) ** -months)) / i > got) lo = i; else hi = i; } return lo * 1200; };
  it('is named for what people search, on the page and in its data', () => {
    expect(at(P).h1).toBe('Business loan EMI calculator');
    expect(reportGuides().find((g) => g.slug === 'business-loan-emi')!.title).toMatch(/^Business loan EMI calculator/);
  });
  it('works the EMI, the interest and the APR on every row', () => {
    const typed = at(P).bench.table.rows.map((r) => r.snap!.set as Record<string, number>);
    expect(typed.map((x) => [x.rate, x.years])).toEqual([[12, 3], [16, 1], [16, 2], [16, 3], [16, 5], [20, 3]]);
    rows(P).forEach(([, e, i, a], k) => { const { rate, years } = typed[k], r = run(rate, years * 12); near(n(e), r.e, 0); near(n(i), r.sum, 40); near(Number(a), apr(rate, years * 12, 2), 0.02); });
  });
  it('works the APR at each fee and the cost of closing early', () => {
    tab(P, 'apr').forEach(([f, fee, ...a]) => { expect(n(fee)).toBe((L * Number(f)) / 100); [1, 3, 5].forEach((y, k) => near(Number(a[k]), apr(16, y * 12, Number(f)), 0.02)); });
    const r = run(16, 36);
    tab(P, 'prepay').forEach(([y, bal, saved, one]) => { const m = Number(y) * 12; near(n(bal), r.left[m - 1], 20); near(n(saved), r.int.slice(m).reduce((s, x) => s + x, 0), 40); near(n(one), r.left[m - 1] / 100); });
  });
  it('names the RBI rules as they stand, and carries the loan to the schedule', () => {
    const all = JSON.stringify(at(P));
    for (const w of ['01-10-2024', '3 working days', '01-01-2026', '₹50 lakh', '₹20 lakh', 'RBI/2024-25/18', 'RBI/2025-26/64', 'RBI/2025-26/170', 'RBI/2025-26/206']) expect(all).toContain(w);
    expect(at(P).next.href).toBe(scheduleHref({ amount: L, rate: 16, tenure: 36, holiday: 0, treat: 'paid' }));
  });
});

describe('/project-report/pmfme/', () => {
  const P = '/project-report/pmfme/';
  it('splits each food business’s eligible cost: a tenth its own, 35% granted to the cap, the rest repaid', () => {
    const typed = at(P).bench.table.rows.map((r) => r.snap!.set as { unit: string; cost: number });
    // Asha's ₹24 lakh of machinery and a building of 30 ÷ 70 of it.
    expect(typed.map((x) => x.cost)).toEqual([600000, 1200000, 2000000, Math.round((2400000 * 100) / 70), 20000000]);
    rows(P).forEach(([, c, own, grant, e], k) => {
      const { unit, cost } = typed[k], g = Math.min(cost * 0.35, unit === 'group' ? 3e7 : 1e6);
      near(n(c), cost, 0); near(n(own), cost * 0.1); near(n(grant), g); near(n(e), emi(cost * 0.9 - g, 10.5, 84), 1);
    });
    expect(pmfmeProps().start).toMatchObject({ unit: 'unit', rate: 10.5, years: 7 });
    expect(pmfmeProps().base).toMatchObject({ machinery: 2400000, building: 1400000, loan: 3200000 });
  });
  it('says who gets how much, till when, and where to check', () => {
    const all = JSON.stringify(at(P));
    for (const w of ['₹3 crore', '₹40,000', '₹4,00,000', '31-03-2027', 'pmfme.mofpi.gov.in', '30% of the eligible cost', '₹28,57,143']) expect(all).toContain(w);
  });
});
