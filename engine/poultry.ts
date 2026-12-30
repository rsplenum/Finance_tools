/**
 * The poultry farm (SEO-TODO row 13): broilers or layers on one calendar, month by month from the first chick, priced at the
 * illustrative 2026 starting figures in engine/data/businesses/poultry-farm.json (`start`), turned into the project report's
 * answers as the dairy is (`walkOf` in engine/businesses.ts), so the page, its table by flock size and the report run one
 * engine.
 *
 * Broiler: a batch of day-old chicks every two months; its chicks and care are paid in its first month, its feed over both,
 * and it is sold in its second. Each year of sales holds six batches; the feed is the kilos sold × the feed conversion.
 * Layer: a chick is raised five months to its first egg, lays twelve and is sold as a spent hen; a month to clean the house,
 * while the next flock, raised in its own grower shed, waits to move in. Each flock's chicks, feed and care are paid in the
 * months it is raised (the 24-month picture shows the cash there) and its spent hens sold in the month the house is cleaned;
 * the years' profit and DSCR charge every flock, the first too, its raising less its spent hens over the twelve months it
 * lays, a twelfth a laying month (Rahul, UX-71.2 and UX-72.1), so no year earns a flock's eggs without its cost. The farm
 * always holds one flock, being raised or laying, so the first flock is a stock the project funds and the farm keeps
 * (`standingStock` in engine/report.ts), never a fixed asset that wears out over years. The years of sales count from the
 * first sale: month 2 for broilers, month 6 for layers.
 */
import P from './data/businesses/poultry-farm.json';
import { walkOf, type BusinessModel, type CostHead, type ModelYear } from './businesses';
import { round2 } from './util';

export type FlockKind = 'broiler' | 'layer';
export const FLOCK_KINDS: FlockKind[] = ['layer', 'broiler'];
/** What a reader sets on the poultry page: the kind, the birds, each kind's own figures and the loan. Mortality, the chick
 * and the feed are shared names; each kind starts them at its own figure. */
export interface PoultryInputs {
  kind: FlockKind; birds: number;
  salePrice: number; fcr: number; eggPrice: number; feedGrams: number;
  mortalityPct: number; chickPrice: number; feedPrice: number;
  marginPct: number; ratePct: number; years: number;
}
/** The figures each kind reads, beside the birds and the loan. */
export const KIND_KEYS: Record<FlockKind, (keyof PoultryInputs)[]> = {
  broiler: ['salePrice', 'fcr', 'mortalityPct', 'chickPrice', 'feedPrice'],
  layer: ['eggPrice', 'feedGrams', 'mortalityPct', 'chickPrice', 'feedPrice'],
};

const S = P.start, B = S.broiler, L = S.layer, DAYS = S.monthDays;
export const FLOCK_SIZES: number[] = P.birds.sizes;
const CASE_YEARS = 8;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The starting figures for a kind: its own, the other kind's kept so a switch back finds them. */
export function poultryStart(kind: FlockKind = S.kind as FlockKind): PoultryInputs {
  const own = kind === 'broiler' ? B : L;
  return { kind, birds: P.birds.default, salePrice: B.salePrice, fcr: B.fcr, eggPrice: L.eggPrice, feedGrams: L.feedGrams,
    mortalityPct: own.mortalityPct, chickPrice: own.chickPrice, feedPrice: own.feedPrice, marginPct: S.marginPct, ratePct: S.ratePct, years: own.years };
}
export const POULTRY_START = poultryStart();
/** The fixed facts of each kind, for the page's words. */
export const POULTRY_FACTS = {
  date: S.date, sure: S.sure, note: S.note, why: S.why, monthDays: DAYS,
  labourMonth: S.labourMonth,
  broiler: { weightKg: B.weightKg, batchMonths: B.batchMonths, batchesAYear: 12 / B.batchMonths, carePerChick: B.carePerChick, birdsPerWorker: B.birdsPerWorker, years: B.years, farmKit: B.farmKit },
  layer: { years: L.years, farmKit: L.farmKit, layRatePct: L.layRatePct, rearMonths: L.rearMonths, layMonths: L.layMonths, cleanMonths: L.cleanMonths, rearFeedKg: L.rearFeedKg, spentHenPrice: L.spentHenPrice, birdsPerWorker: L.birdsPerWorker },
};
export const POULTRY_SCHEMES = P.schemes;

/** The work the flock needs, in workers: the full-time ones, and a helper paid for the share of a month left over, so a
 * small farm pays for its work too and no flock size jumps a step in cost (Rahul, UX-69.3). */
export function labourOf(kind: FlockKind, birds: number) {
  const need = birds / (kind === 'broiler' ? B : L).birdsPerWorker, full = Math.floor(need + 1e-9), partPct = Math.round((need - full) * 100);
  return { need, full, partPct, yearly: need * S.labourMonth * 12 };
}

/** One broiler batch at the reader's figures: birds sold, kilos, feed, and its money. */
export function broilerBatch(v: PoultryInputs) {
  const sold = v.birds * (1 - v.mortalityPct / 100), kg = sold * B.weightKg, feedKg = kg * v.fcr;
  const chicks = v.birds * v.chickPrice, care = v.birds * B.carePerChick, feed = feedKg * v.feedPrice, sales = kg * v.salePrice;
  return { sold, kg, feedKg, chicks, care, feed, cost: chicks + care + feed, sales, margin: sales - chicks - care - feed };
}

/** A layer flock's month in the laying house at the reader's figures: hens on average, eggs and feed. */
export function layerMonth(v: PoultryInputs) {
  const hens = v.birds * (1 - v.mortalityPct / 200), henDays = hens * DAYS, eggs = henDays * (L.layRatePct / 100), feedKg = (henDays * v.feedGrams) / 1000;
  return { hens, eggs, feedKg, feed: feedKg * v.feedPrice, sales: eggs * v.eggPrice };
}
/** Raising one layer flock from chick to first egg: chicks and care in its first month, its feed spread over five. */
export function layerRearing(v: PoultryInputs) {
  const chicks = v.birds * v.chickPrice, care = v.birds * L.rearCarePerBird, feed = v.birds * L.rearFeedKg * v.feedPrice;
  return { chicks, care, feed, total: chicks + care + feed, feedMonth: feed / L.rearMonths };
}
/** The spent hens a flock leaves, sold in the month the house is cleaned. */
export const spentHens = (v: PoultryInputs) => v.birds * (1 - v.mortalityPct / 100) * L.spentHenPrice;

export type FlockState = 'grow' | 'rear' | 'lay' | 'clean' | 'none';
/** A month of the farm from the first chick: what each shed holds, the money in and out, and for layers the eggs. */
export interface FlockMonth { m: number; house: FlockState; grower: FlockState; cashIn: number; cashOut: number;
  /** Layers: eggs; broilers: kilos sold. */
  output: number;
  /** The month's money by line: laying feed (or the batch's whole cost, put in its sale month, for the years) and the rest.
   * `rearing` is the cash paid raising the next flock this month; `raised` the twelfth of the laying flock's raising less
   * its spent hens charged in each month it lays (UX-72.1), which the years' profit reads; `spent` the cash from the spent
   * hens in the month the house is cleaned, for the cash picture. */
  laying: number; rearing: number; raised: number; spent: number }

const PERIOD = L.layMonths + L.cleanMonths;
/** Layer flock k (1, 2, …) lays from month `layFrom(k)`; it is raised in the five months before. */
export const layFrom = (k: number) => L.rearMonths + 1 + PERIOD * (k - 1);

/** The farm month by month, from the first chick, for `months` months. */
export function flockMonths(v: PoultryInputs, months: number): FlockMonth[] {
  if (!Number.isInteger(v.birds) || v.birds < 1) throw new Error(`A flock is a whole number of birds, not ${v.birds}`);
  if (v.kind === 'broiler') {
    const b = broilerBatch(v);
    return Array.from({ length: months }, (_, i) => {
      const m = i + 1, first = m % B.batchMonths === 1 % B.batchMonths;
      // The batch placed this month pays its chicks, care and half its feed; the one sold this month brings its sales and
      // the other half of its feed.
      const cashOut = first ? b.chicks + b.care + b.feed / 2 : b.feed / 2, cashIn = first ? 0 : b.sales;
      return { m, house: 'grow', grower: 'none', cashIn, cashOut, output: first ? 0 : b.kg, laying: first ? 0 : b.cost, rearing: 0, raised: 0, spent: 0 };
    });
  }
  const mo = layerMonth(v), r = layerRearing(v), spent = spentHens(v);
  return Array.from({ length: months }, (_, i) => {
    const m = i + 1, k = m < layFrom(1) ? 0 : Math.floor((m - layFrom(1)) / PERIOD) + 1, into = k ? m - layFrom(k) : -1;
    const house: FlockState = k === 0 ? 'none' : into < L.layMonths ? 'lay' : 'clean';
    // The grower shed raises flock j in months layFrom(j) − 5 to layFrom(j) − 1.
    const j = Math.floor((m - 1 + L.rearMonths) / PERIOD) + 1, rearing = m >= layFrom(j) - L.rearMonths && m < layFrom(j);
    const rearCost = rearing ? (m === layFrom(j) - L.rearMonths ? r.chicks + r.care : 0) + r.feedMonth : 0;
    const lay = house === 'lay', sold = house === 'clean' ? spent : 0;
    return { m, house, grower: rearing ? 'rear' : 'none', cashIn: (lay ? mo.sales : 0) + sold, cashOut: (lay ? mo.feed : 0) + rearCost,
      output: lay ? mo.eggs : 0, laying: lay ? mo.feed : 0, rearing: rearCost, raised: lay ? (r.total - spent) / L.layMonths : 0, spent: sold };
  });
}

/** The month of the first sale: the years of sales count from it. */
export const firstSale = (kind: FlockKind) => (kind === 'broiler' ? B.batchMonths : layFrom(1));

/** One set a farm whatever its flock (a feed store, an egg room for layers, a generator): a larger farm spreads it wider. */
const kitOf = (kit: { line: string; amount: number; head: string }[]) => kit.map((k) => ({ line: k.line, amount: k.amount, head: k.head as CostHead }));

/** The poultry farm at the reader's figures, as a model the project report runs. */
export function poultryCase(c: Partial<PoultryInputs> = {}): BusinessModel {
  const v = { ...poultryStart(c.kind), ...c }, n = v.birds, broiler = v.kind === 'broiler';
  const labour = labourOf(v.kind, n).yearly, power = (broiler ? B : L).powerPerBird * n;
  const from = firstSale(v.kind), cal = flockMonths(v, from - 1 + 12 * CASE_YEARS);
  const years: ModelYear[] = Array.from({ length: CASE_YEARS }, (_, y) => {
    const ms = cal.slice(from - 1 + 12 * y, from - 1 + 12 * (y + 1));
    const output = sum(ms.map((x) => x.output)), price = broiler ? v.salePrice : v.eggPrice, sales = output * price;
    const variable = broiler ? [{ line: 'Chicks, feed and vaccines of the batches sold', amount: round2(sum(ms.map((x) => x.laying))) }] : [{ line: 'Feed, hens laying', amount: round2(sum(ms.map((x) => x.laying))) }];
    const fixed = [
      ...(broiler ? [] : [{ line: 'Cost of raising flocks, less spent hens sold, spread over the laying months', amount: round2(sum(ms.map((x) => x.raised))) }]),
      { line: 'Labour', amount: round2(labour) }, { line: 'Electricity and water', amount: power },
    ];
    const vt = sum(variable.map((x) => x.amount)), fx = round2(sum(fixed.map((x) => x.amount)));
    return { output, sales, variable: vt, fixed: fx, surplus: sales - vt - fx, lines: { variable, fixed } };
  });
  const lines: { line: string; amount: number; head: CostHead }[] = broiler ? [
    { line: 'Broiler shed', amount: n * B.shedSqft * B.costPerSqft, head: 'building' },
    { line: 'Feeders, drinkers and brooders', amount: n * B.equipmentPerBird, head: 'machinery' },
    ...kitOf(B.farmKit),
  ] : [
    { line: 'Laying house', amount: round2(n * L.shedSqft * L.costPerSqft), head: 'building' },
    { line: 'Grower shed', amount: round2(n * L.growerSqft * L.growerCostPerSqft), head: 'building' },
    { line: 'Cages', amount: n * L.cagePerBird, head: 'machinery' },
    { line: 'Feeders, drinkers and brooders', amount: n * L.equipmentPerBird, head: 'machinery' },
    ...kitOf(L.farmKit),
    { line: 'First flock, raised to its first egg', amount: layerRearing(v).total, head: 'stock' },
  ];
  // The costs that move with the sales, as a share of them: a broiler batch's whole cost over its sales; a laying hen's feed
  // a day over her eggs a day.
  const b = broilerBatch(v), share = broiler ? (b.cost / b.sales) * 100 : ((v.feedGrams / 1000) * v.feedPrice * 100) / ((L.layRatePct / 100) * v.eggPrice);
  const total = sum(lines.map((x) => x.amount));
  const unit = broiler ? `${n.toLocaleString('en-IN')} broilers a batch, six batches per year` : `${n.toLocaleString('en-IN')} layers in cages, the next flock raised in its own shed`;
  return {
    id: P.id, business: P.business, unit, source: P.source, capital: { page: '', lines, total }, years, slips: [],
    leftOut: [{ line: 'Manure and litter sold', amounts: [], why: S.why.leftOut }], quoted: { page: '', irrPct: 0, bcr: 0, npw: 0, discountPct: 0 }, cover: { page: '', years: [] },
    walk: walkOf(years, lines, broiler ? { name: 'Live birds', unit: 'kg', price: v.salePrice } : { name: 'Eggs', unit: 'piece', price: v.eggPrice }, share,
      { marginPct: v.marginPct, ratePct: v.ratePct, years: v.years }, 6, 'emi'),
    flock: { kind: v.kind, birds: n }, jobs: labourOf(v.kind, n).full,
  };
}
