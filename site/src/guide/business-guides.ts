/**
 * SEO3 (docs/SEO-PLAN.md T3, D-BIZ-69): the business pages, /project-report/<business>/, one a checked public model
 * (engine/businesses.ts). Each page shows the scheme's own figures at its own year's prices, says the year, and runs
 * the model through the project report's engine from GUIDE_MONTH; the report opens with the same model for the reader
 * to put today's prices in. No figure is typed here: the scheme's are read from its dated file, ours from the engine,
 * and each printed one is worked again by hand in tests/businesses.test.ts. Only types come from report-guides.ts,
 * which lists these pages with its own guides.
 */
import type { Guide, Row, Table } from './report-guides';
import { businessModels, type BusinessModel } from '../../../engine/businesses';
import { projectReport, type Report } from '../../../engine/report';
import { castReport, castWithTotal } from '../../../engine/cast';
import { breakEven } from '../../../engine/guide-schemes';
import { soldBy } from '../../../engine/sold-by';
import { inr } from '../../../engine/util';
import { businessState } from '../report/business';
import { inputOf } from '../report/model';
import { GUIDE_MONTH } from './cases';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => `${inr(n, Number.isInteger(n) ? 0 : 2)}%`;
const ratio = (n?: number) => (n === undefined ? 'Not counted' : n.toFixed(2));
const dmy = (iso: string) => iso.split('-').reverse().join('-');
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const [GY, GM] = GUIDE_MONTH.split('-').map(Number);
const TODAY = new Date(Date.UTC(GY, GM - 1, 1));
const HEAD_NAMES: Record<string, string> = { land: 'Land', building: 'Building and civil works', machinery: 'Plant and machinery', furniture: 'Furniture and fixtures', otherAssets: 'Other fixed assets', preliminary: 'Preliminary expenses' };

/** A model run through the report as the page's example: the exact report, and the one printed in whole rupees. */
export function businessReport(m: BusinessModel) {
  const s = businessState(m, TODAY), r = projectReport(inputOf(s));
  if (!('years' in r)) throw new Error(`The ${m.id} model did not make a report: ${JSON.stringify(r)}`);
  const k = r.years.findIndex((y) => y.months === 12);
  // The scheme's year 1 is the report's first full year of sales: the years from there are the scheme's, in order.
  if (k < 0 || r.years.length - k < m.years.length) throw new Error(`The ${m.id} model's years do not fit the report's`);
  return { s, exact: r, printed: castReport(r), first: k };
}

/** The break-even of the first full year, worked on the parts cast to the rupee, as the break-even guide works it. */
function firstBreakEven(y: Report['years'][number], price: number) {
  const parts = castWithTotal([y.fixed, y.depreciation, y.preliminary, y.tlInterest + y.wcInterest + y.guaranteeFee]), paper = castWithTotal([y.depreciation, y.preliminary]);
  const be = breakEven({ sales: Math.round(y.sales), contribution: Math.round(y.contribution), fixed: parts.total, cashFixed: parts.total - paper.total, price });
  if (!be || Math.abs(be.bepSales - (y.bepSales as number)) > 2) throw new Error('A business page’s break-even drifts from the engine’s');
  return { parts, be };
}

/** The words each business needs that its numbers do not give: a draft from the scheme's own parameters. */
function dairyGuide(m: BusinessModel): Guide {
  const { s, exact, printed, first } = businessReport(m), w = m.walk, u = soldBy(w.product.unit);
  const fy = (k: number) => printed.years[first + k].fy;
  const herd = herdOf(m);
  const y1 = exact.years[first], { parts, be } = firstBreakEven(y1, w.product.price);
  const slip = m.slips[0], terms = exact.loanTerms;
  const line = (y: BusinessModel['years'][number], name: string) => y.lines.fixed.find((x) => x.line === name)?.amount ?? 0;
  const costs: Table = {
    caption: 'Fixed costs each year in the report: the dry buffaloes’ feed and the other fixed costs',
    head: ['Year', 'Feed, dry buffaloes', 'Labour, veterinary care, electricity and insurance', 'Fixed costs'],
    rows: m.years.map((y, k) => ({ cells: [fy(k), rs(line(y, 'Feed, dry buffaloes')), rs(y.fixed - line(y, 'Feed, dry buffaloes')), rs(y.fixed)] })),
  };
  const scheme: Table = {
    caption: `NABARD’s capital cost, page ${m.capital.page}, and the head each line takes in the report`,
    head: ['Line', 'Amount', 'Head in the report'],
    rows: [...m.capital.lines.map((x) => ({ cells: [x.line, rs(x.amount), HEAD_NAMES[x.head]] })), { cells: ['Total', rs(m.capital.total), ''], kind: 'total' as const }],
  };
  const milk: Table = {
    caption: 'Milk each year, worked from NABARD’s lactation chart',
    head: ['Year', 'Days in milk, two batches', 'Litres', 'Milk sold', 'In NABARD’s table'],
    rows: m.years.map((y, k) => ({
      cells: [fy(k), `${herd.days[k][0]} + ${herd.days[k][1]}`, inr(y.output), rs(y.sales), rs(herd.printedMilk[k])],
      ...(slip && slip.year === k + 1 ? { kind: 'mark' as const } : {}),
    })),
  };
  const years: Table = {
    caption: 'The report’s years: sales, profit, the cash for the loan and what the loan takes',
    head: ['Year', 'Milk sold', 'Feed', 'Profit after tax', 'Cash for the loan', 'Loan due', 'DSCR'],
    rows: printed.years.map((y, k) => ({
      cells: [y.fy, rs(y.sales), rs(y.variable), rs(y.pat), rs(y.available), rs(y.service), ratio(exact.years[k].dscr)],
      ...(exact.lowest && y.fy === exact.lowest.fy ? { kind: 'mark' as const } : {}),
    })),
  };
  const theirs: Table = {
    caption: `NABARD’s own repayment table, page ${m.cover.page}: its surplus over the year’s interest and principal`,
    head: ['Year', 'Surplus', 'Interest', 'Principal', 'Repayment cover'],
    rows: m.cover.years.map((y, k) => ({ cells: [fy(k), rs(y.surplus), rs(y.interest), rs(y.principal), y.times.toFixed(2)] })),
  };
  const out: Row[] = m.leftOut.map((x) => ({ cells: [x.line, x.amounts.map(rs).join(', ')] }));
  return {
    slug: m.id, hub: 'report',
    question: 'Dairy farm project report, 10 buffaloes',
    title: 'Dairy farm project report: NABARD’s 10-buffalo model, year by year',
    description: `A dairy of 10 Murrah buffaloes from NABARD’s model: the ${rs(m.capital.total)} cost, the loan, milk and feed each year, the DSCR and the break-even, at ${m.source.prices} prices you can change.`,
    lead: `NABARD’s model dairy of 10 Murrah buffaloes costs ${rs(m.capital.total)} at ${m.source.prices} prices and borrows ${rs(w.loan)}. Run through the project report, it repays with an average DSCR of ${ratio(exact.average)}; the first year, with the second batch only starting, is the tightest at ${ratio(exact.lowest?.dscr)}.`,
    notes: [
      `These are NABARD’s figures at ${m.source.prices} prices: a buffalo at ${rs(herd.animalCost)} and milk at ${rs(w.product.price)} a litre. Open the model in the project report and put today’s prices in.`,
      ...(slip ? [`NABARD’s table prints ${rs(slip.printed)} of milk in year ${slip.year}. Its own lactation chart, and its feed for that year, give ${herd.days[slip.year - 1][0] + herd.days[slip.year - 1][1]} days in milk, which is ${rs(slip.worked)}. This page takes the chart.`] : []),
      'NABARD’s model leaves out the household’s drawings, so the report counts none. Enter your own when you open it.',
    ],
    who: { name: 'NABARD’s model dairy', line: `${m.unit}, the second batch bought later in the first year.` },
    facts: [
      { label: 'Buffaloes', value: `${herd.animals}, at ${rs(herd.animalCost)} each` },
      { label: 'Milk a day, a buffalo in milk', value: `${herd.litres} litres` },
      { label: 'Price of milk', value: `${rs(w.product.price)} a litre` },
      { label: 'Feed a day', value: `${rs(herd.feed.lactation)} in milk, ${rs(herd.feed.dry)} when dry` },
      { label: 'Margin money', value: pct(w.marginPct) },
      { label: 'Term loan', value: `${rs(w.loan)} at ${pct(w.ratePct)} a year` },
      { label: 'Repaid', value: `${terms.instalments} monthly instalments of equal principal, after a ${terms.moratoriumMonths}-month moratorium` },
    ],
    answer: [
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(printed.finance.termLoan) },
      { label: 'Average DSCR', value: ratio(exact.average) },
      { label: `Lowest DSCR${exact.lowest ? `, ${exact.lowest.fy}` : ''}`, value: ratio(exact.lowest?.dscr) },
      { label: `Break-even, ${y1.fy}`, value: `${pct(Math.round(be.bepPct * 10) / 10)} of sales` },
    ],
    blocks: [
      { head: 'The business', text: [
        `Ten buffaloes, bought as two batches of five so that some are in milk while others are dry. In NABARD’s model a buffalo gives ${herd.litres} litres a day for about ${herd.lactation} days after calving, then is dry for about ${herd.dry}. Milk is the income; feed is the largest cost, then the labourer’s wage and the insurance.`,
      ] },
      { head: 'Cost of the project', table: scheme, text: [
        `The report adds what the model leaves out: interest on the loan before the first milk is sold, and the margin money on the dairy’s working capital. Its cost of the project is ${rs(printed.projectCost)}.`,
      ] },
      { head: 'Milk each year', table: milk, text: [
        `Each year’s milk is the days in milk of both batches × ${herd.perBatch} buffaloes × ${herd.litres} litres × ${rs(w.product.price)}. The herd is at its best from year 4, at ${inr(w.product.perYearFull)} litres.`,
      ] },
      { head: 'The model in the report', equations: [
        { name: `${w.product.name} a month at full output`, op: '÷', terms: [`${inr(w.product.perYearFull)} litres in the best year`, '12'], result: `${inr(w.product.perMonthFull)} ${u.many}` },
        { name: `Use of the capacity, ${fy(0)}`, op: '÷', terms: [`${inr(m.years[0].output)} litres`, `${inr(w.product.perYearFull)} litres`], result: pct(w.utilisationPct[0]) },
        { name: 'Feed of buffaloes in milk, as a share of milk sold', op: '÷', terms: [`a day’s feed ${rs(herd.feed.lactation)}`, `a day’s milk ${rs(herd.litres * w.product.price)}`], result: pct(w.variablePct) },
      ], table: costs, text: [
        `A buffalo in milk eats for the milk it gives, so that feed is a share of sales. A dry buffalo eats whether or not the others are in milk, so its feed is a fixed cost of the year it falls in. Prices and costs stay at NABARD’s each year, as its table keeps them.`,
      ] },
      { head: 'Year by year', table: years, text: [
        `The first full year carries the whole year’s interest and principal while the second batch has only ${herd.days[0][1]} days in milk. NABARD’s own table is tightest in that year too: its surplus covers the year’s repayment ${m.cover.years[0].times.toFixed(2)} times. The report also counts the interest before the first milk and the dairy’s working capital, which is why its figure differs.`,
      ] },
      { head: 'NABARD’s own figures', table: theirs, text: [
        `NABARD works the model’s return over five years at a ${m.quoted.discountPct}% discount rate: a benefit-cost ratio of ${m.quoted.bcr.toFixed(2)}, a net present worth of ${rs(Math.round(m.quoted.npw))} and an internal rate of return of ${m.quoted.irrPct}% (page ${m.quoted.page}).`,
      ] },
      ...(out.length ? [{ head: 'Left out', table: { caption: 'Income in NABARD’s table this page leaves out, years 1 to 5', head: ['Line', 'Amount each year'], rows: out }, text: m.leftOut.map((x) => `${x.line}: ${x.why}.`) }] : []),
    ],
    calc: { kind: 'breakeven', sales: Math.round(y1.sales), variablePct: Number(s.variablePct), fixed: parts.total, price: w.product.price, unit: w.product.unit, many: u.many },
    source: `${m.source.by}, ${m.source.title}, posted ${dmy(m.source.posted)}, pages ${m.source.pages}. ${m.source.note} Worked by the project report’s engine on a loan drawn in ${monthName(terms.disbursed as string)}; every figure but NABARD’s own is the engine’s, and each is worked again by hand in the site’s tests.`,
    own: { text: 'The project report opens with this dairy filled in. Change the prices, the herd or the loan and every figure is worked again.', href: `/project-report/?example=${m.id}`, cta: 'Open this model in the project report' },
  };
}

/** The dairy's herd, as its data file holds it. */
function herdOf(m: BusinessModel) {
  const h = m.herd;
  if (!h) throw new Error('The dairy model has no herd');
  return h;
}

const PAGES: Record<string, (m: BusinessModel) => Guide> = { 'dairy-farm': dairyGuide };
export const businessGuides = (): Guide[] => businessModels().map((m) => {
  const page = PAGES[m.id];
  if (!page) throw new Error(`No page for the business model ${m.id}`);
  return page(m);
});
