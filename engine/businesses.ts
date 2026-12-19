/**
 * SEO3 (docs/SEO-PLAN.md T3, D-BIZ-76): the business pages' models, read from public model schemes (NABARD's, KVIC's)
 * kept in dated files under engine/data/businesses/, each figure with its page. Each model is worked again here from its
 * own parameters (the herd, the days in milk, the feed a day) and checked against every cell the scheme prints: a cell
 * that disagrees stops the build unless it is listed as a slip, with the figure the scheme's own parameters give. A
 * business with no checked model has no page (rule 14: nothing is filled in).
 *
 * The figures are the scheme's, at its own year's prices, as Rahul decided (D-BIZ-76): the page says the year, and the
 * project report opens with the same model for the borrower to type today's prices. `walk` turns a model into the
 * report's simple answers: one product at the model's best year, the use of the capacity each year from the model's own
 * output, the costs that move with output as a share of sales, and the rest as each year's own fixed costs (the report's
 * fixed costs by year, `fixedShape`), so a year with half a herd carries half a herd's costs.
 */
import DAIRY from './data/businesses/dairy-farm.json';
import { round2 } from './util';

export type CostHead = 'land' | 'building' | 'machinery' | 'furniture' | 'otherAssets' | 'contingency' | 'preliminary';

export interface BusinessSource { by: string; title: string; file: string; posted: string; postedFrom: string; pages: string; prices: string; note: string }
export interface Slip { line: string; year: number; printed: number; worked: number; why: string }
/** A year of the model, worked from its parameters: the output, the sales, the costs that move with it, the rest. */
export interface ModelYear { output: number; sales: number; variable: number; fixed: number; surplus: number;
  /** The lines, each worked from the parameters: they add up to `variable` and `fixed`. */
  lines: { variable: { line: string; amount: number }[]; fixed: { line: string; amount: number }[] } }
export interface Walk {
  product: { name: string; unit: string; price: number; perMonthFull: number; perYearFull: number };
  /** The use of the capacity each year, the model's output over its best year's. */
  utilisationPct: number[];
  /** The costs that move with output as a share of sales, exact and as typed (two places). */
  variableExact: number; variablePct: number;
  /** Every other cost, year by year at the model's own figures (whole rupees). */
  fixedYears: number[];
  cost: { head: CostHead; amount: number; lines: string[] }[];
  projectCost: number; marginPct: number; loan: number; ratePct: number; years: number;
}
export interface BusinessModel {
  id: string; business: string; unit: string; source: BusinessSource;
  capital: { page: string; lines: { line: string; amount: number; head: CostHead }[]; total: number };
  years: ModelYear[]; slips: Slip[];
  leftOut: { line: string; amounts: number[]; why: string }[];
  quoted: { page: string; irrPct: number; bcr: number; npw: number; discountPct: number };
  /** The scheme's own repayment table, as printed and checked: each year's surplus, interest and principal, and the
   * times the surplus covers them (worked here from the printed cells). */
  cover: { page: string; years: { surplus: number; interest: number; principal: number; service: number; times: number }[] };
  walk: Walk;
  /** A herd's own facts, for a dairy's page: the parameters as printed, each batch's days in milk a year, the milk printed. */
  herd?: { animals: number; perBatch: number; animalCost: number; litres: number; lactation: number; dry: number; feed: { lactation: number; dry: number }; days: number[][]; dryDays: number[][]; printedMilk: number[] };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const fail = (id: string, what: string): never => { throw new Error(`Business model ${id}: ${what}`); };
/** A printed cell against the figure worked from the parameters: equal, or a slip listed with both figures. */
function agree(id: string, line: string, printed: number[], worked: number[], slips: Slip[]) {
  if (printed.length !== worked.length) fail(id, `${line} has ${printed.length} years printed and ${worked.length} worked`);
  worked.forEach((w, k) => {
    if (Math.abs(printed[k] - w) < 0.005) return;
    const slip = slips.find((s) => s.line === line && s.year === k + 1);
    if (!slip || slip.printed !== printed[k] || Math.abs(slip.worked - w) > 0.005) fail(id, `${line}, year ${k + 1}: printed ${printed[k]}, worked ${w}, and no slip in the data explains it`);
  });
}

type Dairy = typeof DAIRY;
/** NABARD's dairy: two batches of buffaloes, each in milk or dry for so many days a year. */
function dairy(d: Dairy, checked = true): BusinessModel {
  const { id, herd: h, fixed: f, printed: p } = d, animals = h.batches * h.perBatch, slips = d.slips as Slip[];
  if (h.lactationDays.length !== h.dryDays.length) fail(id, 'the lactation chart and the dry days differ in years');
  if (checked) (['lactation', 'dry'] as const).forEach((k) => { if (sum(h.feedDayParts[k]) !== h.feedDay[k]) fail(id, `the ${k} feed a day does not add up`); });
  const days = h.lactationDays.map(sum), dry = h.dryDays.map(sum);
  const litres = days.map((n) => n * h.perBatch * h.litresDay), milk = litres.map((l) => l * h.milkPrice);
  const feedLactation = days.map((n) => n * h.perBatch * h.feedDay.lactation), feedDry = dry.map((n) => n * h.perBatch * h.feedDay.dry);
  const each = { vet: f.vetPerAnimal * animals, labour: f.labourMonth * 12 * f.labourers, power: f.powerPerAnimal * animals, insurance: (f.insurancePct / 100) * h.animalCost * animals };
  const flat = (n: number) => days.map(() => n);
  if (checked) {
    agree(id, 'milk', p.milk, milk, slips);
    agree(id, 'feedLactation', p.feedLactation, feedLactation, slips);
    agree(id, 'feedDry', p.feedDry, feedDry, slips);
    (['vet', 'labour', 'power', 'insurance'] as const).forEach((k) => agree(id, k, p[k], flat(each[k]), slips));
    // The printed table with itself: its totals and surplus from its own cells, as printed.
    agree(id, 'income', p.income, p.milk.map((m, k) => m + p.bags[k]), []);
    agree(id, 'costs', p.costs, p.costs.map((_, k) => p.feedLactation[k] + p.feedDry[k] + p.vet[k] + p.labour[k] + p.power[k] + p.insurance[k]), []);
    agree(id, 'surplus', p.surplus, p.income.map((x, k) => x - p.costs[k]), []);
    const left = d.leftOut.find((x) => x.line === 'Sale of empty feed bags');
    if (!left) fail(id, 'the feed bags are neither counted nor left out');
    agree(id, 'bags', p.bags, left!.amounts, []);
  }
  const years: ModelYear[] = days.map((_, k) => {
    const variable = [{ line: 'Feed, buffaloes in milk', amount: feedLactation[k] }];
    const fixed = [{ line: 'Feed, dry buffaloes', amount: feedDry[k] }, { line: 'Veterinary aid and breeding', amount: each.vet }, { line: 'Labour', amount: each.labour },
      { line: 'Electricity and sundries', amount: each.power }, { line: 'Insurance', amount: each.insurance }];
    const v = sum(variable.map((x) => x.amount)), fx = sum(fixed.map((x) => x.amount));
    return { output: litres[k], sales: milk[k], variable: v, fixed: fx, surplus: milk[k] - v - fx, lines: { variable, fixed } };
  });
  // The feed in milk as a share of the milk sold: an animal in milk eats a day's feed for a day's litres, so the share is the
  // same in every year. Worked twice: the years' feed over the years' sales, and a day's feed over a day's milk. The dry
  // animals' feed follows the herd, not the milk (in year 1 the second batch has had no dry days), so it stays in its year.
  const share = (sum(feedLactation) / sum(milk)) * 100;
  if (years.some((y) => Math.abs((y.variable / y.sales) * 100 - share) > 1e-9) || Math.abs(share - (h.feedDay.lactation / (h.litresDay * h.milkPrice)) * 100) > 1e-9)
    fail(id, `the feed in milk is ${share}% of sales over the years and ${(h.feedDay.lactation / (h.litresDay * h.milkPrice)) * 100}% a day`);
  const herd = { animals, perBatch: h.perBatch, animalCost: h.animalCost, litres: h.litresDay, lactation: h.lactationLength, dry: h.dryLength, feed: h.feedDay, days: h.lactationDays, dryDays: h.dryDays, printedMilk: p.milk };
  return { ...finish(d, years, slips, { name: 'Milk', unit: 'litre', price: h.milkPrice }, share, checked), herd };
}

/** What every model shares: the capital cost by head, the loan the margin leaves, and the walk's answers. */
function finish(d: Dairy, years: ModelYear[], slips: Slip[], product: { name: string; unit: string; price: number }, variableExact: number, checked = true): BusinessModel {
  const { id, capital: c, loan: l } = d, lines = c.lines as { line: string; amount: number; head: CostHead }[];
  const total = sum(lines.map((x) => x.amount));
  const loan = total * (1 - l.marginPct / 100);
  if (checked) {
    if (total !== c.printedTotal) fail(id, `the capital cost adds up to ${total}, printed ${c.printedTotal}`);
    if (Math.abs(loan - l.printedAmount) > 0.005) fail(id, `the loan is ${loan} from the margin, printed ${l.printedAmount}`);
    if (Math.abs(l.printedAmount / l.years - l.printedPrincipal) > 0.005) fail(id, 'the yearly principal does not repay the loan');
    if (years.length !== l.years) fail(id, `the model runs ${years.length} years and the loan ${l.years}`);
    // The scheme's repayment table: interest on the balance at the year's start, principal in equal parts, and the two added.
    const balance = (k: number) => l.printedAmount - l.printedPrincipal * k;
    agree(id, 'printedInterest', l.printedInterest, l.printedInterest.map((_, k) => balance(k) * (l.ratePct / 100)), []);
    agree(id, 'printedService', l.printedService, l.printedInterest.map((i) => i + l.printedPrincipal), []);
  }
  const cover = { page: l.page, years: d.printed.surplus.map((surplus, k) => ({ surplus, interest: l.printedInterest[k], principal: l.printedPrincipal, service: l.printedService[k], times: surplus / l.printedService[k] })) };
  const heads: CostHead[] = [];
  lines.forEach((x) => { if (!heads.includes(x.head)) heads.push(x.head); });
  const cost = heads.map((head) => ({ head, amount: sum(lines.filter((x) => x.head === head).map((x) => x.amount)), lines: lines.filter((x) => x.head === head).map((x) => x.line) }));
  const best = Math.max(...years.map((y) => y.output));
  const utilisationPct = years.map((y) => Math.round((y.output / best) * 100 * 1e4) / 1e4);
  // A use of the capacity is typed to four places: each must give its year's sales to the rupee.
  if (checked) years.forEach((y, k) => { if (Math.abs((best * product.price * utilisationPct[k]) / 100 - y.sales) >= 0.5) fail(id, `year ${k + 1}'s use of the capacity misses its sales`); });
  const fixedYears = years.map((y) => y.fixed);
  if (checked && fixedYears.some((f) => !Number.isInteger(f))) fail(id, 'a year\'s fixed costs are not whole rupees');
  return {
    id, business: d.business, unit: d.unit, source: d.source, capital: { page: c.page, lines, total }, years, slips, leftOut: d.leftOut, quoted: d.quoted, cover,
    walk: {
      product: { ...product, perYearFull: best, perMonthFull: best / 12 }, utilisationPct,
      variableExact, variablePct: round2(variableExact), fixedYears,
      cost, projectCost: total, marginPct: l.marginPct, loan, ratePct: l.ratePct, years: l.years,
    },
  };
}

let memo: BusinessModel[] | undefined;
/** Every business with a checked model, in the order the pages list them. */
export const businessModels = (): BusinessModel[] => (memo ??= [dairy(DAIRY)]);
export const businessModel = (id: string) => businessModels().find((b) => b.id === id);

/** What a reader may change on the dairy's page: the herd's prices and yield, and the loan. Each left out keeps the model's. */
export interface DairyChange { milkPrice?: number; litresDay?: number; animalCost?: number; feedLactation?: number; marginPct?: number; ratePct?: number; years?: number }
/** The dairy worked again from the reader's figures (SEO3 rebuild): the same herd, the same days in milk and dry, the same
 * fixed costs a buffalo, with the changed figures put in. The feed of a dry buffalo moves with the feed of one in milk, in
 * the model's own proportion (₹54 to ₹93), an assumption the page states. The printed table is checked only for the model
 * as published; a changed case has no printed table to agree with. */
export function dairyWith(c: DairyChange): BusinessModel {
  const d = DAIRY, h = d.herd, f = c.feedLactation !== undefined ? c.feedLactation / h.feedDay.lactation : 1;
  const animalCost = c.animalCost ?? h.animalCost;
  const herd = { ...h, milkPrice: c.milkPrice ?? h.milkPrice, litresDay: c.litresDay ?? h.litresDay, animalCost, feedDay: { lactation: h.feedDay.lactation * f, dry: h.feedDay.dry * f } };
  const capital = { ...d.capital, lines: d.capital.lines.map((x) => (x.line === 'Cost of animals' ? { ...x, amount: animalCost * h.batches * h.perBatch } : x)) };
  const loan = { ...d.loan, marginPct: c.marginPct ?? d.loan.marginPct, ratePct: c.ratePct ?? d.loan.ratePct, years: c.years ?? d.loan.years };
  return dairy({ ...d, herd, capital, loan }, false);
}
