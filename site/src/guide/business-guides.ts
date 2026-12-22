/**
 * SEO3 (docs/SEO-PLAN.md T3, D-BIZ-76): the business pages, /project-report/<business>/, one a checked public model
 * (engine/businesses.ts). Each page shows the scheme's own figures at its own year's prices, says the year, and runs
 * the model through the project report's engine from GUIDE_MONTH; the report opens with the same model for the reader
 * to put today's prices in. No figure is typed here: the scheme's are read from its dated file, ours from the engine,
 * and each printed one is worked again by hand in tests/businesses.test.ts. Only types come from report-guides.ts,
 * which lists these pages with its own guides.
 */
import type { Guide } from './report-guides';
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
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const [GY, GM] = GUIDE_MONTH.split('-').map(Number);
const TODAY = new Date(Date.UTC(GY, GM - 1, 1));

/** A model run through the report as the page's example: the exact report, and the one printed in whole rupees. */
export function businessReport(m: BusinessModel) {
  const s = businessState(m, TODAY), r = projectReport(inputOf(s));
  if (!('years' in r)) throw new Error(`The ${m.id} model did not make a report: ${JSON.stringify(r)}`);
  const k = r.years.findIndex((y) => y.months === 12);
  // The scheme's year 1 is the report's first full year of sales: the years from there are the scheme's, in order, as many as the loan runs.
  if (k < 0 || r.years.length - k < Math.min(m.years.length, m.walk.years)) throw new Error(`The ${m.id} model's years do not fit the report's`);
  return { s, exact: r, printed: castReport(r), first: k };
}

/** The break-even of the first full year, worked on the parts cast to the rupee, as the break-even guide works it. */
function firstBreakEven(y: Report['years'][number], price: number) {
  const parts = castWithTotal([y.fixed, y.depreciation, y.preliminary, y.tlInterest + y.wcInterest + y.guaranteeFee]), paper = castWithTotal([y.depreciation, y.preliminary]);
  const be = breakEven({ sales: Math.round(y.sales), contribution: Math.round(y.contribution), fixed: parts.total, cashFixed: parts.total - paper.total, price });
  if (!be || Math.abs(be.bepSales - (y.bepSales as number)) > 2) throw new Error('A business page’s break-even drifts from the engine’s');
  return { parts, be };
}

/** The dairy's entry among the report's guides: its own page (site/src/pages/project-report/dairy-farm.astro) draws the
 * working case; this keeps it on the hub's list, in the site map and in the share card, with the words its head carries.
 * NABARD's model gives the herd's cycle and the farm's layout; the prices are our illustrative 2026 figures (DAIRY2), and
 * nothing here reviews or quotes the model's own working (D-BIZ-76). */
function dairyGuide(m: BusinessModel): Guide {
  const { s, exact, printed, first } = businessReport(m), w = m.walk, herd = herdOf(m), terms = exact.loanTerms;
  const y1 = exact.years[first], { parts } = firstBreakEven(y1, w.product.price), u = soldBy(w.product.unit);
  return {
    slug: m.id, hub: 'report', at: `/project-report/${m.id}/`,
    question: 'Dairy farm project report',
    title: 'Dairy farm project report: cost, loan and DSCR for 2 to 50 buffaloes',
    description: `A 10-buffalo dairy at ${m.source.prices} prices: a ${rs(printed.finance.termLoan)} loan, an EMI of ${rs(Math.round(exact.firstInstalment))} and a lowest DSCR of ${ratio(exact.lowest?.dscr)}. Pick 2 to 50 buffaloes, change the milk price, yield and feed, and see every lender check.`,
    lead: `Ten Murrah buffaloes in two batches of five, a ${rs(printed.finance.termLoan)} loan and the checks a lender makes. Pick a herd of 2 to 50 and move any figure.`,
    notes: [],
    who: { name: 'A dairy of 10 buffaloes', line: `${m.unit}, six months apart.` },
    facts: [
      { label: 'Buffaloes', value: `${herd.animals}, at ${rs(herd.animalCost)} each` },
      { label: 'Milk a day, a buffalo in milk', value: `${herd.litres} litres` },
      { label: 'Price of milk', value: `${rs(w.product.price)} a litre` },
      { label: 'Feed a day', value: `${rs(herd.feed.lactation)} in milk, ${rs(herd.feed.dry)} when dry` },
      { label: 'Margin on funded items', value: pct(w.marginPct) },
      { label: 'Term loan', value: `${rs(w.loan)} at ${pct(w.ratePct)} a year, ${terms.instalments} monthly instalments` },
    ],
    answer: [
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(printed.finance.termLoan) },
      { label: 'Average DSCR', value: ratio(exact.average) },
      { label: `Lowest DSCR${exact.lowest ? `, ${exact.lowest.fy}` : ''}`, value: ratio(exact.lowest?.dscr) },
    ],
    blocks: [],
    calc: { kind: 'breakeven', sales: Math.round(y1.sales), variablePct: Number(s.variablePct), fixed: parts.total, price: w.product.price, unit: w.product.unit, many: u.many },
    source: `The herd’s cycle and the farm’s layout: ${m.source.by}, ${m.source.title}. Every figure on this page is worked by the project report’s engine, on a loan drawn in ${monthName(terms.disbursed as string)}.`,
    own: { text: 'The project report opens with this dairy filled in, at the figures you set here.', href: `/project-report/?example=${m.id}`, cta: 'Make the report' },
  };
}

/** The dairy's herd, as its data file holds it. */
function herdOf(m: BusinessModel) {
  const h = m.herd;
  if (!h) throw new Error('The dairy model has no herd');
  return h;
}

/** The poultry farm's entry among the report's guides (SEO-TODO row 13): its own page
 * (site/src/pages/project-report/poultry-farm.astro) draws the working case, layers or broilers; this keeps it on the hub's
 * list, in the site map and in the share card. It opens on the starting kind, a laying farm, at illustrative 2026 prices. */
function poultryGuide(m: BusinessModel): Guide {
  const { s, exact, printed, first } = businessReport(m), w = m.walk, f = m.flock, terms = exact.loanTerms;
  if (!f) throw new Error('The poultry model has no flock');
  const y1 = exact.years[first], { parts } = firstBreakEven(y1, w.product.price), u = soldBy(w.product.unit), birds = inr(f.birds);
  const kind = f.kind === 'layer' ? `${birds}-hen layer farm` : `${birds}-bird broiler farm`;
  return {
    slug: m.id, hub: 'report', at: `/project-report/${m.id}/`,
    question: 'Poultry farm project report',
    title: 'Poultry farm project report: cost, loan and DSCR for 1,000 to 20,000 birds',
    description: `A ${kind} at ${m.source.prices} prices: a ${rs(printed.finance.termLoan)} loan, an EMI of ${rs(Math.round(exact.firstInstalment))} and a lowest DSCR of ${ratio(exact.lowest?.dscr)}. Switch to broilers, pick 1,000 to 20,000 birds and see every lender check.`,
    lead: f.kind === 'layer'
      ? `A layer farm feeds its chicks for five months before the first egg. The egg money buys each next flock, so the money in the first flock stays tied up. The sheds and cages take a term loan; that flock takes a cash credit limit. At ${birds} hens the term loan is ${rs(printed.finance.termLoan)}, the limit ${rs(printed.wcLimit)}, and the weakest year’s cash covers its instalments ${ratio(exact.lowest?.dscr)} times.`
      : `A broiler farm pays for chicks, feed and vaccines, then sells the batch about six weeks later. With two weeks to clean the shed, that is six batches a year, and the margin on them repays the loan. At ${birds} birds a batch the loan is ${rs(printed.finance.termLoan)} and the weakest year’s cash covers its instalments ${ratio(exact.lowest?.dscr)} times.`,
    notes: [],
    who: { name: `A ${kind}`, line: `${m.unit}.` },
    facts: [
      { label: 'Birds', value: birds },
      { label: f.kind === 'layer' ? 'Price of an egg' : 'Price of a live bird, a kg', value: rs(w.product.price) },
      { label: 'Margin on funded items', value: pct(w.marginPct) },
      { label: 'Term loan', value: `${rs(w.loan)} at ${pct(w.ratePct)} a year, ${terms.instalments} monthly instalments` },
      ...(w.cashCredit ? [{ label: 'Cash credit limit', value: `${rs(w.cashCredit.limit)} at ${pct(w.cashCredit.ratePct)} a year, for the first flock` }] : []),
    ],
    answer: [
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(printed.finance.termLoan) },
      // UX-73.1: the cost's two parts together, the cash credit limit said apart from it.
      { label: 'Own money', value: rs(printed.finance.promoter) },
      ...(printed.wcLimit > 0.5 ? [{ label: 'Cash credit limit (working capital, outside the project cost)', value: rs(printed.wcLimit) }] : []),
      { label: 'Average DSCR', value: ratio(exact.average) },
      { label: `Lowest DSCR${exact.lowest ? `, ${exact.lowest.fy}` : ''}`, value: ratio(exact.lowest?.dscr) },
    ],
    blocks: [],
    calc: { kind: 'breakeven', sales: Math.round(y1.sales), variablePct: Number(s.variablePct), fixed: parts.total, price: w.product.price, unit: w.product.unit, many: u.many },
    source: `The flock’s cycle, the space and equipment for each bird and the prices are ${m.source.prices} figures for you to replace with local quotes. Every figure on this page is worked by the project report’s engine, on a loan drawn in ${monthName(terms.disbursed as string)}.`,
    own: { text: 'The project report opens with this poultry farm filled in, at the figures you set here.', href: `/project-report/?example=${m.id}`, cta: 'Make the report' },
  };
}

function restaurantGuide(m: BusinessModel): Guide {
  const { s, exact, printed, first } = businessReport(m), w = m.walk, terms = exact.loanTerms;
  const y1 = exact.years[first], { parts } = firstBreakEven(y1, w.product.price), u = soldBy(w.product.unit), seats = m.unit.split(' ')[0];
  return {
    slug: m.id, hub: 'report', at: `/project-report/${m.id}/`,
    question: 'Restaurant project report',
    title: 'Restaurant project report for a bank loan: cost, EMI and DSCR for 20 to 150 seats',
    description: `A ${seats}-seat restaurant at ${m.source.prices} figures: a ${rs(printed.finance.termLoan)} loan, an EMI of ${rs(Math.round(exact.firstInstalment))} and a lowest DSCR of ${ratio(exact.lowest?.dscr)}. Set the seats, guests, bill, food cost and rent, and see every lender check.`,
    lead: `A restaurant pays for its fit-out and kitchen before the first guest. Each bill then pays for the food, then the staff, rent and power, due whether the tables fill or not; what is left repays the loan. At ${seats} seats the loan is ${rs(printed.finance.termLoan)} and the weakest year’s cash covers its instalments ${ratio(exact.lowest?.dscr)} times.`,
    notes: [],
    who: { name: `A ${seats}-seat restaurant`, line: `${m.unit}.` },
    facts: [
      { label: 'Seats', value: seats },
      { label: 'Average bill per guest', value: rs(w.product.price) },
      { label: 'Margin on funded items', value: pct(w.marginPct) },
      { label: 'Term loan', value: `${rs(w.loan)} at ${pct(w.ratePct)} a year, ${terms.instalments} monthly instalments` },
    ],
    answer: [
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(printed.finance.termLoan) },
      { label: 'Own money', value: rs(printed.finance.promoter) },
      { label: 'Average DSCR', value: ratio(exact.average) },
      { label: `Lowest DSCR${exact.lowest ? `, ${exact.lowest.fy}` : ''}`, value: ratio(exact.lowest?.dscr) },
    ],
    blocks: [],
    calc: { kind: 'breakeven', sales: Math.round(y1.sales), variablePct: Number(s.variablePct), fixed: parts.total, price: w.product.price, unit: w.product.unit, many: u.many },
    source: `The space for each seat, the fit-out, the kitchen and the running costs are ${m.source.prices} figures for you to replace with the place’s own quotes. Every figure on this page is worked by the project report’s engine, on a loan drawn in ${monthName(terms.disbursed as string)}.`,
    own: { text: 'The project report opens with this restaurant filled in, at the figures you set here.', href: `/project-report/?example=${m.id}`, cta: 'Make the report' },
  };
}

function hotelGuide(m: BusinessModel): Guide {
  const { s, exact, printed, first } = businessReport(m), w = m.walk, terms = exact.loanTerms;
  // A room night sells the room and the restaurant's share beside it, so the break-even counts room nights at both.
  const night = w.product.price + (w.also ?? []).reduce((a, p) => a + p.price, 0);
  const y1 = exact.years[first], { parts } = firstBreakEven(y1, night), u = soldBy(w.product.unit), rooms = m.unit.split(' ')[0];
  return {
    slug: m.id, hub: 'report', at: '/project-report/hotel/',
    question: 'Hotel project report',
    title: 'Hotel project report for a bank loan: cost, EMI and DSCR for 10 to 60 rooms',
    description: `A ${rooms}-room hotel in its own building at ${m.source.prices} figures: a ${rs(printed.finance.termLoan)} loan, an EMI of ${rs(Math.round(exact.firstInstalment))} and a lowest DSCR of ${ratio(exact.lowest?.dscr)}. Switch to a leased building, set the occupancy, tariff, restaurant and staff, and see every lender check.`,
    lead: `A hotel pays for its building, rooms and kitchen before the first guest. Each room sold pays its laundry and power; staff, upkeep and licences fall due in a lean month too. What is left repays the loan. At ${rooms} rooms in its own building the loan is ${rs(printed.finance.termLoan)} and the weakest year’s cash covers its instalments ${ratio(exact.lowest?.dscr)} times.`,
    notes: [],
    who: { name: `A ${rooms}-room hotel`, line: `${m.unit}.` },
    facts: [
      { label: 'Rooms', value: rooms },
      { label: 'Average room tariff a night', value: rs(w.product.price) },
      { label: 'Margin on funded items', value: pct(w.marginPct) },
      { label: 'Term loan', value: `${rs(w.loan)} at ${pct(w.ratePct)} a year, ${terms.instalments} monthly instalments` },
    ],
    answer: [
      { label: 'Cost of the project', value: rs(printed.projectCost) },
      { label: 'Term loan', value: rs(printed.finance.termLoan) },
      { label: 'Own money', value: rs(printed.finance.promoter) },
      { label: 'Average DSCR', value: ratio(exact.average) },
      { label: `Lowest DSCR${exact.lowest ? `, ${exact.lowest.fy}` : ''}`, value: ratio(exact.lowest?.dscr) },
    ],
    blocks: [],
    calc: { kind: 'breakeven', sales: Math.round(y1.sales), variablePct: Number(s.variablePct), fixed: parts.total, price: night, unit: w.product.unit, many: u.many },
    source: `The space for each room, the building, the interiors, the furnishing and the running costs are ${m.source.prices} figures for you to replace with the hotel’s own quotes. Every figure on this page is worked by the project report’s engine, on a loan drawn in ${monthName(terms.disbursed as string)}.`,
    own: { text: 'The project report opens with this hotel filled in, at the figures you set here.', href: `/project-report/?example=${m.id}`, cta: 'Make the report' },
  };
}

const PAGES: Record<string, (m: BusinessModel) => Guide> = { 'dairy-farm': dairyGuide, 'poultry-farm': poultryGuide, restaurant: restaurantGuide, 'small-hotel': hotelGuide };
export const businessGuides = (): Guide[] => businessModels().map((m) => {
  const page = PAGES[m.id];
  if (!page) throw new Error(`No page for the business model ${m.id}`);
  return page(m);
});
