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
import REPORT from './data/report.json';
import PMEGP_LIST from './data/pmegp-list.json';
import { round2 } from './util';
import { poultryCase } from './poultry';
import { restaurantCase } from './restaurant';
import { hotelCase } from './hotel';

/** 'stock': bought before the first sale and held at that level ever after, never depreciated (a layer farm's flock, UX-72). */
export type CostHead = 'land' | 'building' | 'machinery' | 'furniture' | 'otherAssets' | 'contingency' | 'preliminary' | 'stock';

export interface BusinessSource { by: string; title: string; file: string; posted: string; postedFrom: string; pages: string; prices: string; note: string }
export interface Slip { line: string; year: number; printed: number; worked: number; why: string }
/** A year of the model, worked from its parameters: the output, the sales, the costs that move with it, the rest. */
export interface ModelYear { output: number; sales: number; variable: number; fixed: number; surplus: number;
  /** The lines, each worked from the parameters: they add up to `variable` and `fixed`. */
  lines: { variable: { line: string; amount: number }[]; fixed: { line: string; amount: number }[] } }
export interface Walk {
  product: { name: string; unit: string; price: number; perMonthFull: number; perYearFull: number };
  /** Further products sold with each unit of the first, at the same use of the capacity (a hotel's restaurant, priced on
   * each room night sold): the report lists each beside the first. */
  also?: { name: string; unit: string; price: number; perMonthFull: number; perYearFull: number }[];
  /** The use of the capacity each year, the model's output over its best year's. */
  utilisationPct: number[];
  /** The costs that move with output as a share of sales, exact and as typed (two places). */
  variableExact: number; variablePct: number;
  /** Every other cost, year by year at the model's own figures (whole rupees). */
  fixedYears: number[];
  cost: { head: CostHead; amount: number; lines: string[] }[];
  projectCost: number; marginPct: number; loan: number; ratePct: number; years: number;
  /** UX-72 (Rahul, 21-12-2026): a stock held from the start (a layer farm's first flock) is funded by a cash-credit limit
   * at the same margin and the term loan's rate, never the term loan: a loan as long as the asset it buys. */
  cashCredit?: { limit: number; ratePct: number };
  /** How the loan is repaid: monthly instalments of equal principal unless 'emi' (the 2026 dairy, DAIRY2). */
  repayment?: 'emi';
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
  /** A poultry farm's own facts, for its page: broiler or layer, the birds the sheds hold. */
  flock?: { kind: 'broiler' | 'layer'; birds: number };
  /** The full-time workers it hires (a part-time helper not counted), for PMEGP's fixed capital a worker (para 9). */
  jobs?: number;
  /** What it does, for the report's kind and PMEGP's ceiling: a farm or a factory makes (the default); a restaurant serves. */
  kind?: 'making' | 'service';
  /** Months of building before the first sale, beyond the report's usual start (a hotel in its own new building): the first
   * sale moves that much later, so the interest until then goes into the assets' cost. */
  buildMonths?: number;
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
  const walk = walkOf(years, lines, product, variableExact, { marginPct: l.marginPct, ratePct: l.ratePct, years: l.years }, 4);
  // A use of the capacity is typed to four places: each must give its year's sales to the rupee.
  if (checked) years.forEach((y, k) => { if (Math.abs((walk.product.perYearFull * product.price * walk.utilisationPct[k]) / 100 - y.sales) >= 0.5) fail(id, `year ${k + 1}'s use of the capacity misses its sales`); });
  if (checked && walk.fixedYears.some((f) => !Number.isInteger(f))) fail(id, 'a year\'s fixed costs are not whole rupees');
  return { id, business: d.business, unit: d.unit, source: d.source, capital: { page: c.page, lines, total }, years, slips, leftOut: d.leftOut, quoted: d.quoted, cover, walk };
}

/** The report's answers from a model's years and capital lines: the cost by head, one product at the best year, the use of
 * the capacity each year (to `places`), the feed in milk as a share of sales, and the rest as each year's fixed costs. */
export function walkOf(years: ModelYear[], lines: { line: string; amount: number; head: CostHead }[], product: { name: string; unit: string; price: number }, variableExact: number,
  l: { marginPct: number; ratePct: number; years: number }, places: number, repayment?: 'emi', also: { name: string; unit: string; price: number }[] = []): Walk {
  const heads: CostHead[] = [];
  lines.forEach((x) => { if (!heads.includes(x.head)) heads.push(x.head); });
  const cost = heads.map((head) => ({ head, amount: sum(lines.filter((x) => x.head === head).map((x) => x.amount)), lines: lines.filter((x) => x.head === head).map((x) => x.line) }));
  const best = Math.max(...years.map((y) => y.output)), k = 10 ** places, total = sum(lines.map((x) => x.amount));
  const stock = sum(lines.filter((x) => x.head === 'stock').map((x) => x.amount)), keep = 1 - l.marginPct / 100;
  return {
    product: { ...product, perYearFull: best, perMonthFull: best / 12 }, ...(also.length ? { also: also.map((p) => ({ ...p, perYearFull: best, perMonthFull: best / 12 })) } : {}), utilisationPct: years.map((y) => Math.round((y.output / best) * 100 * k) / k),
    // The NABARD reading types the share as a borrower would (35.77); the 2026 case keeps six places, as its use of the capacity.
    variableExact, variablePct: places > 4 ? Math.round(variableExact * k) / k : round2(variableExact), fixedYears: years.map((y) => y.fixed),
    cost, projectCost: total, marginPct: l.marginPct, loan: (total - stock) * keep, ratePct: l.ratePct, years: l.years, ...(repayment ? { repayment } : {}),
    ...(stock > 0 ? { cashCredit: { limit: stock * keep, ratePct: l.ratePct } } : {}),
  };
}

let memo: BusinessModel[] | undefined;
/** Every business with a checked model, in the order the pages list them. */
export const businessModels = (): BusinessModel[] => (memo ??= [dairyCase(), poultryCase(), restaurantCase(), hotelCase()]);
/** NABARD's dairy as published, at its 2016 prices: read from its file and checked cell by cell, never shown (DAIRY2). */
export const nabardDairy = (): BusinessModel => dairy(DAIRY);
export const businessModel = (id: string) => businessModels().find((b) => b.id === id);

/* DAIRY2 (Rahul, 19-12-2026): the dairy's page and report run on illustrative 2026 prices for a herd of 2 to 50 buffaloes.
 * NABARD's model gives only the cycle (270 days in milk, 150 dry, the second batch six months after the first) and the
 * structure (floor space, one chaff cutter, equipment and insurance a buffalo, the margin); its 2016 prices stay in its file,
 * read and checked above (`nabardDairy`), and are never shown. The herd's days come from a calendar month by month, so the
 * page's 24-month picture, the years the report counts and the table by herd size are one count. */
export type HerdMode = 'staggered' | 'together';
export type HerdState = 'none' | 'milk' | 'dry';
export interface Batch { animals: number; from: number }
const CYCLE = DAIRY.cycle, HERDS = DAIRY.herds, START = DAIRY.start;
export const HERD_SIZES: number[] = HERDS.sizes;
/** The cycle as the page says it: months in milk, months dry, months between the batches. */
export const DAIRY_CYCLE = { milk: CYCLE.lactationMonths, dry: CYCLE.dryMonths, stagger: CYCLE.staggerMonths, monthDays: CYCLE.monthDays, twoBatchesFrom: HERDS.twoBatchesFrom };
/** The years the 2026 case runs: the longest loan the page offers (7 years) and one more. */
const CASE_YEARS = 8;

/** The batches a herd of n is bought in: one below `twoBatchesFrom`, else the larger half first and the rest six months later
 * (or the same month, `together`, to show what staggering saves). */
export function herdBatches(n: number, mode: HerdMode = 'staggered'): Batch[] {
  if (!Number.isInteger(n) || n < 1) throw new Error(`A herd is a whole number of buffaloes, not ${n}`);
  if (n < HERDS.twoBatchesFrom) return [{ animals: n, from: 1 }];
  const first = Math.ceil(n / 2);
  return [{ animals: first, from: 1 }, { animals: n - first, from: mode === 'together' ? 1 : 1 + CYCLE.staggerMonths }];
}
/** A batch in month m (1 is the month the first batch is bought): not yet bought, in milk, or dry. Each batch calves on
 * arrival and then keeps NABARD's cycle: so many months in milk, then so many dry, and again. */
export function batchIn(b: Batch, m: number): HerdState {
  if (m < b.from) return 'none';
  return (m - b.from) % (CYCLE.lactationMonths + CYCLE.dryMonths) < CYCLE.lactationMonths ? 'milk' : 'dry';
}
export interface HerdMonth { m: number; states: HerdState[]; inMilk: number; litresDay: number }
/** The herd month by month: each batch's state, the buffaloes in milk and the milk a day they give. */
export function herdMonths(n: number, litresDay: number, months: number, mode: HerdMode = 'staggered') {
  const batches = herdBatches(n, mode);
  const rows: HerdMonth[] = Array.from({ length: months }, (_, i) => {
    const states = batches.map((b) => batchIn(b, i + 1)), inMilk = sum(batches.map((b, k) => (states[k] === 'milk' ? b.animals : 0)));
    return { m: i + 1, states, inMilk, litresDay: inMilk * litresDay };
  });
  // The months with no milk at all once every batch is bought, and the months that are, whatever the batches.
  const bought = Math.max(...batches.map((b) => b.from));
  return { batches, months: rows, dryAfterBought: rows.filter((r) => r.m >= bought && r.inMilk === 0).length, dry: rows.filter((r) => r.inMilk === 0).length };
}

/** What a reader sets on the dairy's page: the herd, the milk, the buffalo, the feed and the loan. */
export interface DairyInputs { herd: number; milkPrice: number; litresDay: number; animalCost: number; feedLactation: number; marginPct: number; ratePct: number; years: number }
export const DAIRY_START: DairyInputs = { herd: HERDS.default, milkPrice: START.milkPrice, litresDay: START.litresDay, animalCost: START.animalCost,
  feedLactation: START.feedDay.lactation, marginPct: START.marginPct, ratePct: START.ratePct, years: START.years };
/** The dry buffalo's feed moves with the feed in milk, in the starting figures' own proportion (₹90 to ₹150), to the paisa. */
export const dryFeedOf = (feedLactation: number) => round2((feedLactation * START.feedDay.dry) / START.feedDay.lactation);
/** The herd's work (UX-69.3): one worker for each ${START.animalsPerWorker} buffaloes, a smaller share of a worker's month paid to
 * a helper, so no herd runs on unpaid work and a larger one never pays a worker it does not need. */
export function labourOfHerd(n: number) {
  const need = n / START.animalsPerWorker, full = Math.floor(need + 1e-9), partPct = Math.round((need - full) * 100);
  return { need, full, partPct, yearly: round2(need * START.labourMonth * 12) };
}
/** The 2026 starting figures' dates and words, for the page's one line on where they come from. */
export const DAIRY_STARTING = { date: START.date, sure: START.sure, note: START.note, why: START.why, workers: (n: number) => labourOfHerd(n).full,
  animalsPerWorker: START.animalsPerWorker, animalsPerCutter: START.animalsPerCutter };

/** What the schemes' own texts say of a dairy, each with its source (dairy-farm.json `schemes`), for the page's section on schemes. */
export const DAIRY_SCHEMES = DAIRY.schemes;

/** The dairy at the reader's figures (DAIRY2): a herd of any size on the calendar above, priced at the 2026 starting figures
 * with the changed ones put in. Its days in milk and dry each year are the calendar's months × 30 days. */
export function dairyCase(c: Partial<DairyInputs> = {}): BusinessModel {
  const v = { ...DAIRY_START, ...c }, n = v.herd, S = START, batches = herdBatches(n), feedDry = dryFeedOf(v.feedLactation);
  const work = labourOfHerd(n), each = { vet: S.vetPerAnimal * n, labour: work.yearly, power: S.powerPerAnimal * n, insurance: (S.insurancePct / 100) * v.animalCost * n };
  const years: ModelYear[] = Array.from({ length: CASE_YEARS }, (_, y) => {
    // A batch's buffalo-days in milk and dry this year: its months in each state × 30 days × its buffaloes.
    const count = (state: HerdState) => sum(batches.map((b) => b.animals * CYCLE.monthDays * Array.from({ length: 12 }, (_, i) => batchIn(b, 12 * y + i + 1)).filter((x) => x === state).length));
    const milkDays = count('milk'), dryDays = count('dry'), litres = milkDays * v.litresDay;
    const variable = [{ line: 'Feed, buffaloes in milk', amount: milkDays * v.feedLactation }];
    const fixed = [{ line: 'Feed, dry buffaloes', amount: round2(dryDays * feedDry) }, { line: 'Veterinary aid and breeding', amount: each.vet },
      { line: 'Labour', amount: each.labour }, { line: 'Electricity and water', amount: each.power }, { line: 'Insurance', amount: each.insurance }];
    const vt = sum(variable.map((x) => x.amount)), fx = round2(sum(fixed.map((x) => x.amount))), sales = litres * v.milkPrice;
    return { output: litres, sales, variable: vt, fixed: fx, surplus: sales - vt - fx, lines: { variable, fixed } };
  });
  const lines: { line: string; amount: number; head: CostHead }[] = [
    { line: 'Cost of buffaloes', amount: v.animalCost * n, head: 'otherAssets' },
    { line: 'Transport of the buffaloes', amount: S.transportPerAnimal * n, head: 'otherAssets' },
    { line: 'Animal shed', amount: S.shedSqft * S.costPerSqft * n, head: 'building' },
    { line: 'Calf shed', amount: S.calfShedSqft * S.costPerSqft * n, head: 'building' },
    { line: 'Power chaff cutter', amount: S.chaffCutter * Math.ceil(n / S.animalsPerCutter), head: 'machinery' },
    { line: 'Milking pails, cans and equipment', amount: S.equipmentPerAnimal * n, head: 'machinery' },
  ];
  const share = (v.feedLactation / (v.litresDay * v.milkPrice)) * 100;
  const total = sum(lines.map((x) => x.amount));
  return {
    id: DAIRY.id, business: DAIRY.business, unit: `${n} graded Murrah buffaloes${batches.length > 1 ? `, bought in two batches of ${batches[0].animals} and ${batches[1].animals}` : ', bought together'}`,
    source: { ...DAIRY.source, prices: 'illustrative 2026' }, capital: { page: '', lines, total }, years, slips: [], leftOut: [],
    quoted: DAIRY.quoted, cover: { page: '', years: [] },
    walk: walkOf(years, lines, { name: 'Milk', unit: 'litre', price: v.milkPrice }, share, { marginPct: v.marginPct, ratePct: v.ratePct, years: v.years }, 6, 'emi'),
    herd: { animals: n, perBatch: batches[0].animals, animalCost: v.animalCost, litres: v.litresDay, lactation: CYCLE.lactationMonths * CYCLE.monthDays, dry: CYCLE.dryMonths * CYCLE.monthDays,
      feed: { lactation: v.feedLactation, dry: feedDry }, days: [], dryDays: [], printedMilk: [] },
    jobs: work.full,
  };
}

/** Fixed capital in PMEGP's sense (para 9: "the workshed, machinery and furniture"): the building, machinery and furniture
 * lines of a business's cost, never the animals, a first flock, land or working capital. */
export const fixedCapitalOf = (lines: { amount: number; head: CostHead }[]) => round2(sum(lines.filter((l) => l.head === 'building' || l.head === 'machinery' || l.head === 'furniture').map((l) => l.amount)));

/** The schemes a farm of this cost and loan usually goes to (DAIRY2, UX-69.2), read from the schemes' dated rules: Mudra by the
 * loan's level (up to ₹20 lakh in all, Tarun Plus only after a repaid Tarun loan), PMEGP while the whole outlay is within its ₹50 lakh
 * ceiling (PMEGP's project cost holds the working capital too, para 3.1's notes and 8.3, so a cash credit limit beside the cost counts:
 * UX-73.1) for a unit that makes things (dairy and poultry are allowed: \`pmegp-list.json\`, para 30(iv)) and while its fixed
 * capital over its full-time jobs stays within para 9's ₹3 lakh a worker in the plains (\`pmegp-list.json\` \`perWorker\`), and
 * past Mudra's limit a bank's own agricultural term loan. A farm that hires fewer full-time workers than its fixed capital
 * needs says the jobs PMEGP needs at least. A label for a table, never a sanction: the scheme's page has its rules. */
export function schemeFit(f: { projectCost: number; workingCapital?: number; loan: number; fixedCapital: number; jobs: number; service?: boolean }): { mudra?: string; pmegp: boolean; bank: boolean; jobsNeeded: number; text: string } {
  const M = REPORT.schemes.mudra, loan = f.loan, level = loan <= M.mostInAll ? M.levels.find((l) => loan <= l.upTo) : undefined;
  const jobsNeeded = Math.ceil(f.fixedCapital / PMEGP_LIST.perWorker.plains - 1e-9);
  const within = f.projectCost + (f.workingCapital ?? 0) <= REPORT.schemes.pmegp.ceiling[f.service ? 'service' : 'manufacturing'], perWorker = f.jobs >= jobsNeeded;
  const pmegp = within && perWorker, bank = !level;
  const after = !!level && 'onlyAfterTarun' in level && level.onlyAfterTarun;
  const mudra = level ? `Mudra ${level.label}${after ? ' (after a repaid Tarun loan)' : ''}` : undefined;
  const pm = !within ? undefined : perWorker ? 'PMEGP' : `PMEGP needs at least ${jobsNeeded} full-time job${jobsNeeded === 1 ? '' : 's'}`;
  const main = [mudra, bank ? (f.service ? 'a bank’s term loan' : 'a bank’s agri term loan') : undefined].filter(Boolean).join(' or ');
  const text = pmegp && after ? `PMEGP, or ${mudra}` : pm && !pmegp ? `${main}; ${pm}` : [main, pm].filter(Boolean).join(' or ');
  return { ...(mudra ? { mudra } : {}), pmegp, bank, jobsNeeded, text: text.charAt(0).toUpperCase() + text.slice(1) };
}
