/* The figures of the project report's film: an invented unit that stitches school uniforms, worked by our own engine before and after the mend.
   Run: node scripts/thread-figures.mjs (writes src/thread/figures.json, and works each figure on screen a second way first). */
import { projectReport } from '../../engine/report';
import { inputOf, preview, workView } from '../../site/src/report/model';
import { CASE, state } from './thread-case';
import defaults from '../../engine/data/defaults.json';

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
console.log(JSON.stringify({ case: CASE, benchmark: (Object.values(defaults).flat() as any[]).find((d) => d?.id === 'target').value, before: one('24'), after: one('60') }));
