/* The figures of the project report's film: an invented unit that stitches school uniforms, worked by our own engine before and after the mend.
   Run: node scripts/thread-figures.mjs (writes src/thread/figures.json, and works each figure on screen a second way first). */
import { projectReport } from '../../engine/report';
import { EMPTY, inputOf, preview, workView, type ReportState } from '../../site/src/report/model';

const CASE = { building: '4 L', machinery: '16 L', loan: '14 L', shirts: '2,000', shirtPrice: '280', trousers: '1,400', trouserPrice: '360', variable: '62', fixed: '1.5 L', drawings: '25,000' };
const state = (tenure: string): ReportState => ({ ...EMPTY, asOf: '2027-01', mode: 'simple', borrower: 'proprietor', purpose: 'new', kind: 'making', scheme: '', cost: { ...EMPTY.cost, building: CASE.building, machinery: CASE.machinery }, products: [{ name: 'School shirts', units: CASE.shirts, price: CASE.shirtPrice, unit: 'piece' }, { name: 'School trousers', units: CASE.trousers, price: CASE.trouserPrice, unit: 'piece' }], sellFrom: '2027-04', variablePct: CASE.variable, fixedMonth: CASE.fixed, drawings: CASE.drawings, loan: { ...EMPTY.loan, amount: CASE.loan, ratePct: '' }, tenure, wcBy: 'worked', security: 'cgtmse', doc: { ...EMPTY.doc, activity: 'Stitching school uniforms' } } as unknown as ReportState);
const one = (tenure: string) => {
  const s = state(tenure), r = projectReport(inputOf(s) as never) as any, p = preview(s) as any, n = Math.round;
  const last = r.years.length - 1;
  return { tenure: +tenure, emi: n(r.firstInstalment), interest: n(r.loanInterest), average: r.average,
    cost: { total: n(r.projectCost), building: 400000, machinery: 1600000, interest: n(r.interestBeforeStart?.total ?? r.interestBeforeStart), fee: n(r.guarantee?.beforeStart ?? r.guarantee?.upfront ?? NaN), margin: n(r.marginMoney) }, loan: n(r.finance.termLoan), promoter: n(r.finance.promoter), total: n(r.finance.total),
    missed: p.misses ?? '', checks: (p.ratios as any[]).map((c) => ({ id: c.id, label: c.label, level: c.level, at: c.at, verdict: c.verdict, worst: c.years.length ? (c.at === 'least' ? Math.min : Math.max)(...c.years.map((y: any) => y.value)) : null })),
    years: r.years.map((y: any) => ({ fy: y.fy, utilisation: y.utilisationPct, sales: n(y.sales), variable: n(y.variable), fixed: n(y.fixed), depreciation: n(y.depreciation), preliminary: n(y.preliminary), tlInterest: n(y.tlInterest), wcInterest: n(y.wcInterest), fee: n(y.guaranteeFee), pbt: n(y.pbt), tax: n(y.tax), pat: n(y.pat), cash: n(y.cash), available: n(y.available), service: n(y.service), dscr: y.dscr, assets: n(y.assets), owed: n(y.liabilities) })), last,
    raw: { interestBeforeStart: r.interestBeforeStart, guarantee: r.guarantee, marginMoney: r.marginMoney },
    ways: tenure === '24' ? [...(workView(s) as any).keep, ...(workView(s) as any).change].map((c: any) => ({ head: c.head, text: c.text })) : [] };
};
console.log(JSON.stringify({ case: CASE, before: one('24'), after: one('60') }));
