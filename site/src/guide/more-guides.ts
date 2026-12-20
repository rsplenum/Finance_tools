/**
 * The SEO2c guides (rows 5 to 10 of "The cut" in docs/SEO-PLAN.md): a prepayment and the three ways to repay under the
 * repayment schedule, the cost a sq ft under the estimate, a loan against property and eligibility by salary under the
 * eligibility, and what CMA data holds. Each is one fictional case worked by the engine at build time (engine/guide-more.ts,
 * engine/cma.ts); no figure is typed here but the case's own facts, and each printed figure is worked again by hand in
 * tests/seo2c.test.ts. Only types come from report-guides.ts, which lists these guides with its own.
 */
import type { Guide, Row } from './report-guides';
import { prepayment, threeWays, salaryLoan, propertyLoan, sqftCost, sqftLevels, SQFT_CITIES, SQFT_CHECKED, TAKE_HOME, ROUND_TO, LEVEL_NAMES, type SalaryCase, type PropertyCase } from '../../../engine/guide-more';
import { cma, yearName, type Cma } from '../../../engine/cma';
import { WC_RULES, workingCapital } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import { GUIDE_MONTH } from './cases';
import { RBI_WC } from './rbi';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => { const x = Math.round(n * 10) / 10; return `${Number.isInteger(x) ? x : x.toFixed(1)}%`; };
const lakh = (n: number) => `₹${inr(n / 1e5, n % 1e5 ? 1 : 0)} lakh`;
const monthName = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const yearsOf = (months: number) => `${Math.floor(months / 12)} years${months % 12 ? ` ${months % 12} months` : ''}`;
const TODAY = `${GUIDE_MONTH}-01`;
const dmy = (iso: string) => iso.split('-').reverse().join('-');
const need = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`The ${what} guide’s case did not work out`); return x; };

/** The cases: each one's own facts, as a reader types them. */
export const MORE_CASES = {
  prepay: { amount: 4000000, ratePct: 8.5, years: 20, start: GUIDE_MONTH, at: 36, lump: 500000, others: [12, 36, 60, 120, 180] },
  ways: { amount: 1200000, ratePct: 10, years: 5, start: GUIDE_MONTH, flatPct: 5.5 },
  sqft: { city: 'bengaluru', area: 1000, floors: 1, level: 2 as const },
  salary: { gross: 85000, deductions: 12000, age: 32, retireAge: 60, running: 8000, ratePct: 8.5, value: 7500000, marginPct: 20, today: TODAY } satisfies SalaryCase,
  salaries: [30000, 50000, 75000, 100000, 150000, 200000],
  property: { profit: 2400000, depreciation: 150000, tax: 420000, age: 45, running: 20000, ratePct: 10, years: 15, value: 12000000, marginPct: 40, today: TODAY } satisfies PropertyCase,
  tenures: [5, 10, 15],
  /** Om Plastics' books in lakh, oldest first: three audited years, this year's estimate, next year's projection. */
  cma: { startYear: 2026, existingLimit: 4500000, lakh: {
    sales: [220, 250, 285, 330, 380], otherIncome: [1, 1, 1.5, 1.5, 2], materials: [127.6, 145, 165.3, 191.4, 220.4], otherDirect: [19.8, 22.5, 25.6, 29.7, 34.2],
    employees: [16, 18, 20, 23, 26], sga: [11, 12, 14, 16, 18], depreciation: [5, 5.5, 6, 6.5, 8], wcInterest: [4, 4.5, 5, 6, 7], tlInterest: [2.5, 2, 1.5, 1, 2.5],
    tax: [10.5, 12.4, 14.7, 17.4, 19.8], drawings: [8, 20, 22, 25, 28], capital: [40, 40, 40, 40, 40], reserves: [0, 9.1, 21.5, 37, 55.1], promoterLoans: [10, 10, 10, 10, 10],
    termLoans: [25, 20, 15, 10, 30], tlDue12: [5, 5, 5, 5, 6], bankWc: [35, 40, 45, 52, 55], creditors: [20, 23, 26, 30, 34], otherCl: [6, 6.5, 7, 8, 9],
    netBlock: [55, 52, 50, 48, 80], nonCurrent: [4, 4, 4, 4, 4], stock: [30, 38, 46, 56, 66], debtors: [32, 40, 50, 62, 72], cash: [10, 9.1, 8.5, 10, 3.1], otherCa: [5, 5.5, 6, 7, 8],
  } as Record<string, number[]> },
};

function prepayGuide(): Guide {
  const c = MORE_CASES.prepay, p = need(prepayment(c.amount, c.ratePct, c.years, c.start, c.at, c.lump), 'prepayment');
  const others = c.others.map((at) => ({ at, p: need(prepayment(c.amount, c.ratePct, c.years, c.start, at, c.lump), 'prepayment') }));
  return {
    slug: 'prepayment', hub: 'schedule',
    question: 'Home loan prepayment, worked on one ₹40 lakh loan',
    title: 'Home loan prepayment calculator: ₹5 lakh paid early, the EMI kept or lowered',
    description: 'A ₹5 lakh prepayment on a ₹40 lakh home loan at 8.5% over 20 years: the interest saved and the instalments saved when the EMI stays, the lower EMI when the end stays, and the same sum paid in other years.',
    lead: `Paying ${rs(c.lump)} into a ${rs(c.amount)} home loan with its ${c.at}th instalment saves ${rs(p.sooner.saves)} of interest if the EMI stays at ${rs(p.emi)}: the loan ends ${p.sooner.fewer} instalments sooner. Lowering the EMI instead, to ${rs(p.smaller.emi)}, keeps the end date and saves ${rs(p.smaller.saves)}.`,
    notes: [],
    who: { name: 'Divya and Karthik', line: `A couple paying a bonus and savings into their home loan in its third year, with the ${c.at}th instalment.` },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Rate', value: `${c.ratePct}% a year, monthly rest` },
      { label: `Tenure, ${p.months} instalments`, value: `${c.years} years` },
      { label: 'Drawn', value: monthName(c.start) },
      { label: 'Prepaid', value: `${rs(c.lump)} with instalment ${c.at}` },
      { label: 'Balance before the prepayment', value: rs(p.balance) },
    ],
    answer: [
      { label: 'Interest saved, shorter tenure', value: rs(p.sooner.saves) },
      { label: 'Instalments saved', value: String(p.sooner.fewer) },
      { label: 'New EMI, same tenure', value: rs(p.smaller.emi) },
      { label: 'Interest saved, lower EMI', value: rs(p.smaller.saves) },
      { label: 'Interest with no prepayment', value: rs(p.interest) },
    ],
    blocks: [
      { head: 'After the prepayment', equations: [
        { name: 'Balance left', op: '−', terms: [`balance ${rs(p.balance)}`, `prepaid ${rs(c.lump)}`], result: rs(p.balance - c.lump) },
        { name: 'Interest saved, shorter tenure', op: '−', terms: [`interest at today’s EMI ${rs(p.interest)}`, `interest, shorter tenure ${rs(p.sooner.interest)}`], result: rs(p.sooner.saves) },
        { name: 'Interest saved, lower EMI', op: '−', terms: [`interest at today’s EMI ${rs(p.interest)}`, `interest, lower EMI ${rs(p.smaller.interest)}`], result: rs(p.smaller.saves) },
      ], text: [`After ${c.at} instalments ${rs(p.balance)} is still owed, and the ${rs(c.lump)} comes straight off it. With the EMI kept at ${rs(p.emi)}, more of each instalment goes to the principal from then on, so the balance falls faster and the last instalment, ${rs(p.sooner.last)}, falls due ${yearsOf(p.sooner.fewer)} early.`] },
      { head: 'Shorter tenure or lower EMI', table: { caption: 'The loan with no prepayment and the two choices after it', head: ['', 'No prepayment', 'Shorter tenure', 'Lower EMI'], rows: [
        { cells: ['EMI', rs(p.emi), rs(p.emi), `${rs(p.emi)}, then ${rs(p.smaller.emi)}`] },
        { cells: ['Instalments', String(p.months), String(p.sooner.count), String(p.months)] },
        { cells: ['Interest over the loan', rs(p.interest), rs(p.sooner.interest), rs(p.smaller.interest)] },
        { cells: ['Interest saved', '', rs(p.sooner.saves), rs(p.smaller.saves)], kind: 'total' },
      ] }, text: [`The shorter tenure saves ${rs(p.sooner.saves - p.smaller.saves)} more, because the balance stays smaller for longer. The lower EMI frees ${rs(p.emi - p.smaller.emi)} a month for the ${p.months - c.at} instalments left, for a household whose budget is tight.`] },
      { head: `The same ${lakh(c.lump)} in other years`, table: { caption: `${rs(c.lump)} prepaid with different instalments`, head: ['Prepaid with instalment', 'Interest saved, shorter tenure', 'Instalments saved', 'New EMI, same tenure'], rows: others.map(({ at, p: q }): Row => ({
        cells: [`${at} (year ${Math.ceil(at / 12)})`, rs(q.sooner.saves), String(q.sooner.fewer), rs(q.smaller.emi)], ...(at === c.at ? { kind: 'mark' as const } : {}),
      })) }, text: [`Early instalments are mostly interest, so a rupee prepaid early saves more interest: paid in year 1 the ${lakh(c.lump)} saves ${rs(others[0].p.sooner.saves)}, in year ${Math.ceil(c.others[c.others.length - 1] / 12)} only ${rs(others[others.length - 1].p.sooner.saves)}.`] },
    ],
    calc: { kind: 'prepay', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start, at: c.at, lump: c.lump },
    source: `Divya and Karthik’s loan is drawn in ${monthName(c.start)}. The repayment schedule’s engine works both ways month by month, each checked against the closed form (the balance by the loan formula, the instalments left by its logarithm, the new EMI on the months left), and again by hand in the site’s tests.`,
    own: { text: 'Your own loan: a prepayment in any month, several of them, a rate change or a step-up, with the schedule for the lender.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

function waysGuide(): Guide {
  const c = MORE_CASES.ways, w = need(threeWays(c.amount, c.ratePct, c.years, c.start, c.flatPct), 'EMI or equal principal');
  const monthInterest = w.principal.first - w.principal.share, onBalance = `${w.flat.onBalancePct.toFixed(2)}%`;
  const eqYears = new Map(w.principal.years.map((y) => [y.year, y]));
  return {
    slug: 'emi-or-equal-principal', hub: 'schedule',
    question: 'EMI, equal principal or a flat rate: one loan, three methods',
    title: 'Flat rate EMI calculator: one ₹12 lakh loan by EMI, equal principal and flat rate',
    description: 'A ₹12 lakh loan at 10% over 5 years, three repayment methods: one EMI, equal principal with falling instalments, and a 5.5% flat rate, which costs about what 10% on the balance does.',
    lead: `${rs(c.amount)} at ${c.ratePct}% over ${c.years} years costs ${rs(w.emi.interest)} in interest as one EMI of ${rs(w.emi.emi)}, and ${rs(w.principal.interest)} as equal principal, starting at ${rs(w.principal.first)} and falling to ${rs(w.principal.last)}. A ${c.flatPct}% flat rate sounds like half the rate, yet its EMI of ${rs(w.flat.emi)} is ${onBalance} on the balance.`,
    notes: [],
    who: { name: 'Sunrise Diagnostics', line: 'A pathology lab buying an analyser on a five-year loan, setting a bank’s offer beside a dealer’s flat-rate scheme.' },
    facts: [
      { label: 'Loan', value: rs(c.amount) },
      { label: 'Bank’s rate', value: `${c.ratePct}% a year on the balance` },
      { label: 'Dealer’s rate', value: `${c.flatPct}% a year flat` },
      { label: `Tenure, ${w.months} instalments`, value: `${c.years} years` },
      { label: 'Drawn', value: monthName(c.start) },
    ],
    answer: [
      { label: 'EMI', value: rs(w.emi.emi) },
      { label: 'Equal principal, first', value: rs(w.principal.first) },
      { label: 'Equal principal, last', value: rs(w.principal.last) },
      { label: 'Interest, one EMI', value: rs(w.emi.interest) },
      { label: 'Interest, equal principal', value: rs(w.principal.interest) },
      { label: 'Flat rate on the balance', value: onBalance },
    ],
    blocks: [
      { head: 'Equal principal', equations: [
        { name: 'Principal each month', op: '÷', terms: [rs(c.amount), String(w.months)], result: rs(w.principal.share) },
        { name: 'First instalment', op: '+', terms: [`principal ${rs(w.principal.share)}`, `interest ${rs(monthInterest)}`], result: rs(w.principal.first) },
        { name: 'Interest over the loan', op: '×', terms: [rs(monthInterest), `(${w.months} + 1) ÷ 2`], result: rs(w.principal.interest) },
      ], text: [`Each month repays the same ${rs(w.principal.share)} of the loan and the interest on what is left, so the instalment falls by about ${rs(monthInterest / w.months)} a month; the first month’s interest is a month’s at ${pct(c.ratePct)} on the whole ${rs(c.amount)}. The first instalments are ${rs(w.principal.first - w.emi.emi)} above the EMI; a business whose cash is strong early pays ${rs(w.emi.interest - w.principal.interest)} less interest this way.`] },
      { head: 'The flat rate', equations: [
        { name: 'Interest', op: '×', terms: [rs(c.amount), `${c.flatPct}%`, `${c.years} years`], result: rs(w.flat.interest) },
        { name: 'Total paid', op: '+', terms: [`loan ${rs(c.amount)}`, `interest ${rs(w.flat.interest)}`], result: rs(w.flat.paid) },
        { name: 'Flat EMI', op: '÷', terms: [rs(w.flat.paid), String(w.months)], result: rs(w.flat.emi) },
      ], text: [`A flat rate charges interest on the whole ${rs(c.amount)} for all ${c.years} years, though part of it is repaid every month. Worked on the balance still owed, as a bank charges, the dealer’s ${c.flatPct}% is ${onBalance} a year: the flat EMI is ${rs(w.flat.emi - w.emi.emi)} above the bank’s.`] },
      { head: 'The three side by side', table: { caption: `${rs(c.amount)} over ${c.years} years, three repayment methods`, head: ['', 'One EMI', 'Equal principal', 'Flat rate'], rows: [
        { cells: ['First instalment', rs(w.emi.emi), rs(w.principal.first), rs(w.flat.emi)] },
        { cells: ['Last instalment', rs(w.emi.last), rs(w.principal.last), rs(w.flat.emi)] },
        { cells: ['Interest', rs(w.emi.interest), rs(w.principal.interest), rs(w.flat.interest)] },
        { cells: ['Total paid', rs(w.emi.paid), rs(w.principal.paid), rs(w.flat.paid)], kind: 'total' },
        { cells: ['Rate on the balance', pct(c.ratePct), pct(c.ratePct), onBalance], kind: 'muted' },
      ] } },
      { head: 'Each year, EMI against equal principal', table: { caption: 'What each method pays each financial year', head: ['Year', 'One EMI', 'Equal principal', 'Balance, one EMI', 'Balance, equal principal'], rows: w.emi.years.map((y) => {
        const q = eqYears.get(y.year);
        return { cells: [y.year, rs(y.paid), q ? rs(q.paid) : '', rs(y.closing), q ? rs(q.closing) : ''] };
      }) } },
    ],
    calc: { kind: 'ways', amount: c.amount, ratePct: c.ratePct, years: c.years, start: c.start, flatPct: c.flatPct },
    source: `Sunrise Diagnostics’ loan is drawn in ${monthName(c.start)}. The EMI and equal principal are the repayment schedule’s, month by month, checked against their formulas; the flat rate’s rate on the balance is the rate at which its EMIs repay the loan, checked by the EMI formula. Each figure is worked again by hand in the site’s tests.`,
    own: { text: 'Your own loan: one EMI, equal principal, a step-up or a balloon, month by month, with the schedule in PDF or Excel.', href: '/repayment-schedule/', cta: 'Open the repayment schedule' },
  };
}

function sqftGuide(): Guide {
  const c = MORE_CASES.sqft, e = need(sqftCost(c.city, c.area, c.floors, c.level), 'cost per sq ft');
  const levels = need(sqftLevels(c.city, c.area, c.floors), 'cost per sq ft');
  const cities = SQFT_CITIES.map((x) => ({ x, e: need(sqftCost(x.id, c.area, c.floors, c.level), 'cost per sq ft') }));
  const apart = ['kitchen', 'outside', 'water', 'decor'], house = e.sections.filter((s) => !apart.includes(s.id)), rest = e.sections.filter((s) => apart.includes(s.id));
  const houseSum = house.reduce((t, s) => t + s.amount, 0), restSum = rest.reduce((t, s) => t + s.amount, 0), rep = e.reported!;
  const band = `₹${inr(rep[0])}–${inr(rep[1])}`, level = LEVEL_NAMES[c.level - 1];
  return {
    slug: 'cost-per-sq-ft', hub: 'estimate',
    question: 'Construction cost per sq ft, worked on one 1,000 sq ft house',
    title: 'House construction cost per sq ft in 2026: a 1,000 sq ft house in six cities',
    description: 'House construction cost per sq ft worked on a 1,000 sq ft 2BHK in Bengaluru at a standard finish: each part’s cost, the figure set beside the city’s reported rate, and the same house in six cities and at five finishes.',
    lead: `A ${inr(c.area)} sq ft 2BHK house on one floor in ${e.cityName}, built to a ${level.toLowerCase()} finish, comes to ${rs(e.total)}: ${rs(e.perSqft)} per sq ft of built-up area. Houses in ${e.cityName} are reported at ${band} per sq ft; without the kitchen, the outside works, the water and the lights, this one is ${rs(houseSum / c.area)}.`,
    notes: [`The cities’ rates are as reported by one cost site, checked ${SQFT_CHECKED_DMY}, and the estimate flags a house outside its city’s band. Not in the estimate yet: a borewell, the plan’s approval fees, the labour cess and the electricity and water connections.`],
    who: { name: 'The Gowda family', line: `Building a 2BHK house on their own plot in ${e.cityName}, ground floor only, at the ${level} level.` },
    facts: [
      { label: 'Built-up area', value: `${inr(c.area)} sq ft` },
      { label: 'Floors', value: c.floors === 1 ? 'Ground only' : `${c.floors}` },
      { label: 'Rooms', value: '2 bedrooms, hall, kitchen' },
      { label: 'Finish', value: level },
      { label: 'City', value: e.cityName },
    ],
    answer: [
      { label: 'Cost per sq ft', value: rs(e.perSqft) },
      { label: 'Total cost', value: rs(e.total) },
      { label: 'The house alone, per sq ft', value: rs(houseSum / c.area) },
      { label: 'Kitchen, outside works, water and lights', value: rs(restSum) },
      { label: `Reported in ${e.cityName}, per sq ft`, value: band },
    ],
    blocks: [
      { head: 'Part by part', table: { caption: `The ${inr(c.area)} sq ft house’s cost by part`, head: ['Part', 'Cost', 'Per sq ft'], rows: [
        ...house.map((s): Row => ({ cells: [s.name, rs(s.amount), rs(s.amount / c.area)] })),
        { cells: ['The house alone', rs(houseSum), rs(houseSum / c.area)], kind: 'total' },
        ...rest.map((s): Row => ({ cells: [s.name, rs(s.amount), rs(s.amount / c.area)], kind: 'muted' })),
        { cells: ['Total', rs(e.total), rs(e.perSqft)], kind: 'total' },
      ] }, text: [`The structure, ${rs(e.sections.find((s) => s.id === 'structure')!.amount)}, is the largest part: foundation, columns, beams, slab and walls. A rate per sq ft rarely says which of the parts below the line it counts: the kitchen’s counter and cabinets, the compound wall, gate and paving, the sump and the overhead tank. Ask a builder for the line their rate stops at.`] },
      { head: 'Six cities', table: { caption: `The same house in six cities, at the ${level} level`, head: ['City', 'Reported per sq ft', 'This house per sq ft', 'This house, total'], rows: cities.map(({ x, e: k }): Row => ({
        cells: [x.name, `₹${inr(x.cost[0])}–${inr(x.cost[1])}`, rs(k.perSqft), rs(k.total)], ...(x.id === c.city ? { kind: 'mark' as const } : {}),
      })) }, text: [`Labour and the work fitted on site cost more where wages are higher, so each city’s rates are scaled by its reported band against the six cities’ average: ${e.cityName}’s by ${e.cityFactor.toFixed(3)}. Cement, steel, tiles and fittings cost about the same across India, which is why ${cities.find((k) => k.x.id === 'mumbai')!.x.name} is dearest by less than its band suggests.`] },
      { head: 'Five finishes', table: { caption: `The same house in ${e.cityName} at each level`, head: ['Level', 'Total', 'Per sq ft'], rows: levels.map((t, i): Row => ({
        cells: [LEVEL_NAMES[i], rs(t), rs(t / c.area)], ...(i === c.level - 1 ? { kind: 'mark' as const } : {}),
      })) }, text: [`The level sets the finish of every part at once: tiles or granite, the doors’ wood, the fittings in the bathrooms. Builders’ guides read a city’s reported rate as a standard finish’s, so Premium and above come out higher than it.`] },
    ],
    calc: { kind: 'sqft', city: c.city, area: c.area, floors: c.floors, level: c.level },
    source: `The Gowda family’s home is worked by the construction estimate’s engine from its rates library, each figure worked twice there. The cities’ bands: homecostcalculator.in’s 2026 city rates, checked ${SQFT_CHECKED_DMY}; the finishes’ bands: Brick&Bolt’s 2026 guide to house construction cost.`,
    own: { text: 'Your own house: its plot, floors, rooms and finish, every part priced line by line, with the estimate in PDF for the lender.', href: '/estimate/', cta: 'Open the construction estimate' },
  };
}
const SQFT_CHECKED_DMY = dmy(SQFT_CHECKED);

function propertyGuide(): Guide {
  const c = MORE_CASES.property, f = need(propertyLoan(c), 'loan against property');
  const tenures = MORE_CASES.tenures.map((y) => ({ y, f: need(propertyLoan({ ...c, years: y }), 'loan against property') }));
  // The tenure text says the income sets the shortest tenure's loan and the property the next one's.
  if (!(tenures[0].f.carries < tenures[0].f.cap && tenures[1].f.carries >= tenures[1].f.cap)) throw new Error('loan against property: the tenure text no longer fits the figures');
  const year = c.profit + c.depreciation - c.tax;
  if (Math.abs(year / 12 - f.counted) > 0.5) throw new Error('The loan against property guide’s income is not the engine’s');
  return {
    slug: 'loan-against-property', hub: 'eligibility',
    question: 'Loan against property: eligibility and EMI, worked on one shop owner',
    title: 'Loan against property EMI calculator: eligibility on the profit and on the property',
    description: 'A loan against property worked on a hardware shop owner with ₹24 lakh of profit and a ₹1.2 crore property: the income counted, the loan it carries, the property’s limit, and the loan over 5, 10 or 15 years.',
    lead: `A shop owner with ${rs(c.profit)} of profit a year could repay ${rs(f.carries)} over ${c.years} years at ${c.ratePct}%, but a property worth ${rs(c.value)} holds the loan to ${rs(f.largest)}, at an EMI of ${rs(f.emi)}.`,
    notes: [],
    who: { name: 'Bhatia Hardware', line: `A proprietor of ${c.age} borrowing against a shop owned outright, for the family’s own needs, on last year’s income tax return.` },
    facts: [
      { label: 'Profit, last return', value: rs(c.profit) },
      { label: 'Depreciation', value: rs(c.depreciation) },
      { label: 'Income tax', value: rs(c.tax) },
      { label: 'EMIs running', value: `${rs(c.running)} a month` },
      { label: 'Property’s value', value: rs(c.value) },
      { label: 'Lender’s margin', value: pct(c.marginPct) },
      { label: 'Rate and tenure', value: `${c.ratePct}%, ${c.years} years` },
    ],
    answer: [
      { label: 'Largest loan', value: rs(f.largest) },
      { label: 'EMI', value: rs(f.emi) },
      { label: 'Loan the income can repay', value: rs(f.carries) },
      { label: 'In hand income a month', value: rs(f.counted) },
      { label: 'Share of income on EMIs', value: pct(f.foirPct) },
    ],
    blocks: [
      { head: 'The income counted', equations: [
        { name: 'Profit and depreciation', op: '+', terms: [`profit ${rs(c.profit)}`, `depreciation ${rs(c.depreciation)}`], result: rs(c.profit + c.depreciation) },
        { name: 'After tax', op: '−', terms: [`profit and depreciation ${rs(c.profit + c.depreciation)}`, `tax ${rs(c.tax)}`], result: rs(year) },
        { name: 'A month', op: '÷', terms: [rs(year), '12'], result: rs(f.counted) },
      ], text: [`Depreciation is a cost in the books that takes no cash, so it is added back to the profit; the tax on the return is cash gone, so it comes off.`] },
      { head: 'What the income repays', equations: [
        { name: 'Surplus for the new EMI', op: '−', terms: [`income ${rs(f.counted)}`, `kept ${rs(f.keep)}`, `EMIs running ${rs(f.running)}`], result: rs(f.room) },
      ], text: [`Above ${lakh(TAKE_HOME.upToYear)} of income a year, the owner keeps ${rs(TAKE_HOME.aboveMonth)} a month for the household and the rest may go to EMIs. ${rs(f.room)} a month for ${f.months} months at ${c.ratePct}% repays ${rs(f.carries)}, rounded down to the ₹${inr(ROUND_TO)}.`] },
      { head: 'The property’s limit', equations: [
        { name: 'Limit', op: '×', terms: [`value ${rs(c.value)}`, `${100 - c.marginPct}%`], result: rs(f.cap) },
        { name: 'Share of income on EMIs', op: '÷', terms: [`EMIs ${rs(f.emi + f.running)}`, `income ${rs(f.counted)}`], result: pct(f.foirPct) },
      ], text: [`The lender keeps a ${c.marginPct}% margin on the property, so the loan is the lower of ${rs(f.carries)} and ${rs(f.cap)}. With the property the limit, the EMI on ${rs(f.largest)} is ${rs(f.emi)}, ${rs(f.room - f.emi)} within the surplus.`] },
      { head: 'Over 5, 10 or 15 years', table: { caption: `The loan by tenure, the property’s limit ${rs(f.cap)} at each`, head: ['Tenure', 'Loan', 'EMI'], rows: tenures.map(({ y, f: t }): Row => ({
        cells: [`${y} years`, rs(t.largest), rs(t.emi)], ...(y === c.years ? { kind: 'mark' as const } : {}),
      })) }, text: [`Over ${tenures[0].y} years the income sets the loan; from ${tenures[1].y} years the property does, and a longer tenure only lowers the EMI.`] },
    ],
    calc: { kind: 'elig-lap', ...c },
    source: `Bhatia Hardware is worked on the eligibility’s engine, its rules as of ${monthName(GUIDE_MONTH)}: income from the return after tax, depreciation added back; the household keeps 40% of income up to ₹15 lakh a year and ₹50,000 a month above. Each figure is worked twice by the engine and again by hand in the site’s tests.`,
    own: { text: 'Your own case: more incomes, a co-applicant, the loans you run and when they end, with the eligibility in PDF.', href: '/eligibility/', cta: 'Open the eligibility calculator' },
  };
}

function salaryGuide(): Guide {
  const c = MORE_CASES.salary, f = need(salaryLoan(c), 'salary');
  const rows = MORE_CASES.salaries.map((net) => ({ net, f: need(salaryLoan({ ...c, gross: net, deductions: 0, running: 0 }), 'salary') }));
  return {
    slug: 'by-salary', hub: 'eligibility',
    question: 'Home loan eligibility by salary, worked on one ₹85,000 salary',
    title: 'Home loan eligibility based on salary: ₹85,000 a month worked, and a table by take-home',
    description: 'Home loan eligibility worked on a gross salary of ₹85,000 a month: the income counted, the share kept for the household, the surplus for EMIs, the tenure to retirement, the loan, and a table by take-home salary.',
    lead: `On a gross salary of ${rs(c.gross)} a month, with ${rs(c.deductions)} deducted and an ${rs(c.running)} EMI running, a buyer of ${c.age} can borrow ${rs(f.largest)} at ${c.ratePct}% over ${yearsOf(f.months)}: an EMI of ${rs(f.emi)}.`,
    notes: [],
    who: { name: 'Rohan Iyer', line: `A salaried software tester of ${c.age}, retiring at ${c.retireAge}, buying a ready flat priced at ${rs(c.value)}.` },
    facts: [
      { label: 'Gross salary', value: `${rs(c.gross)} a month` },
      { label: 'Deductions on the salary slip', value: rs(c.deductions) },
      { label: 'EMIs running', value: rs(c.running) },
      { label: 'Age and retirement', value: `${c.age}, at ${c.retireAge}` },
      { label: 'Rate', value: `${c.ratePct}% a year` },
      { label: 'Flat’s price', value: rs(c.value) },
      { label: 'Lender’s margin', value: pct(c.marginPct) },
    ],
    answer: [
      { label: 'Largest loan', value: rs(f.largest) },
      { label: 'EMI', value: rs(f.emi) },
      { label: `Tenure, ${f.months} instalments`, value: yearsOf(f.months) },
      { label: 'In hand income', value: rs(f.counted) },
      { label: 'Share of income on EMIs', value: pct(f.foirPct) },
      { label: 'The flat’s limit', value: rs(f.cap) },
    ],
    blocks: [
      { head: 'From salary to EMI', equations: [
        { name: 'In hand income', op: '−', terms: [`gross ${rs(c.gross)}`, `deductions ${rs(c.deductions)}`], result: rs(f.counted) },
        { name: 'Kept for the household', op: '×', terms: [pct(TAKE_HOME.pct), rs(f.counted)], result: rs(f.keep) },
        { name: 'Surplus for the new EMI', op: '−', terms: [`income counted ${rs(f.counted)}`, `kept ${rs(f.keep)}`, `EMIs running ${rs(f.running)}`], result: rs(f.room) },
      ], text: [`The lender counts the salary after the slip’s deductions, provident fund and tax among them. Up to ${lakh(TAKE_HOME.upToYear)} a year, ${pct(TAKE_HOME.pct)} of it is left for living; the running EMI and the new one share the rest.`] },
      { head: 'From EMI to loan', equations: [
        { name: 'Tenure', op: '−', terms: [`retirement ${c.retireAge}`, `age ${c.age}`], result: `${yearsOf(f.months)}` },
        { name: 'Flat’s limit', op: '×', terms: [rs(c.value), `${100 - c.marginPct}%`], result: rs(f.cap) },
      ], text: [`The salary stops at retirement, so the loan must be repaid by then: ${f.months} instalments. ${rs(f.room)} a month over them at ${c.ratePct}% repays ${rs(f.largest)}, rounded down to the ₹${inr(ROUND_TO)}, which is below the flat’s limit of ${rs(f.cap)}: the salary, not the flat, sets the loan. The buyer brings ${rs(c.value - f.largest)} of the price.`] },
      { head: 'By take-home salary', table: { caption: `What each take-home salary repays at ${c.ratePct}% over ${yearsOf(rows[0].f.months)}`, head: ['Take-home a month', 'Surplus for EMIs', 'Loan it repays'], rows: rows.map(({ net, f: t }): Row => ({
        cells: [rs(net), rs(t.room), rs(t.carries)],
      })) }, text: [`Each row is a salaried buyer of ${c.age} retiring at ${c.retireAge}, with no other EMI, the take-home being the income counted. Above ${lakh(TAKE_HOME.upToYear)} a year the household keeps ${rs(TAKE_HOME.aboveMonth)} a month rather than ${pct(TAKE_HOME.pct)}, so the surplus grows faster than the salary.`] },
    ],
    calc: { kind: 'elig-salary', ...c },
    source: `Rohan Iyer is worked on the eligibility’s engine, its rules as of ${monthName(GUIDE_MONTH)}: the share of income kept for the household and the loan ending at retirement are common rules of Indian banking practice. Each figure is worked twice by the engine and again by hand in the site’s tests.`,
    own: { text: 'Your own case: a co-applicant, a bonus, rent, loans that end soon, a home under construction, with the eligibility in PDF.', href: '/eligibility/', cta: 'Open the eligibility calculator' },
  };
}

/** Om Plastics' CMA, worked by the CMA's engine (and its own check, engine/cma-check.ts). */
export function cmaCase(): Cma {
  const c = MORE_CASES.cma, ids = ['a1', 'a2', 'a3', 'est', 'proj'] as const;
  const figures = Object.fromEntries(ids.map((id, i) => [id, Object.fromEntries(Object.entries(c.lakh).map(([k, v]) => [k, Math.round(v[i] * 1e5)]))]));
  const r = cma({ startYear: c.startYear, figures, existingLimit: c.existingLimit } as Parameters<typeof cma>[0]);
  if (!('years' in r)) throw new Error('The CMA guide’s case did not work out');
  return r;
}

function cmaGuide(): Guide {
  const r = cmaCase(), c = MORE_CASES.cma, last = r.years[r.years.length - 1], t = r.turnover[r.turnover.length - 1], first = r.years[0], a3 = r.years[2];
  const ratio = (n?: number) => (n === undefined ? 'Not counted' : n.toFixed(2));
  const f = last.f, rule = WC_RULES.turnover;
  const wc = workingCapital(f.sales, f.stock, f.debtors, f.creditors, t.nwc);
  if (!wc || Math.abs(wc.turnover.limit - r.limit) > 0.5) throw new Error('The CMA guide’s calculator does not give the CMA’s limit');
  return {
    slug: 'what-it-holds', hub: 'cma',
    question: 'CMA data: what the six forms hold, worked on one firm',
    title: 'Credit monitoring arrangement (CMA) data: the six forms worked on one plastics firm',
    description: 'CMA data worked on a plastics moulding firm: three audited years, this year’s estimate and next year’s projection, the ratios a bank checks, and the limit by the turnover method in Form V.',
    lead: `Om Plastics asks its bank for a cash credit of ${rs(r.proposed)} next year. Its CMA data, five years of its books set out in six forms, allows ${rs(r.limit)} by the turnover method: ${rs(r.over)} less than it asks.`,
    notes: [],
    who: { name: 'Om Plastics', line: 'A firm moulding plastic crates and containers, renewing its cash credit with three audited years behind it.' },
    facts: [
      { label: `Sales, ${a3.fy}`, value: rs(a3.f.sales) },
      { label: `Sales, ${last.fy}`, value: rs(f.sales) },
      { label: 'Cash credit now', value: rs(r.existingLimit) },
      { label: 'Cash credit asked', value: rs(r.proposed) },
      { label: `Net worth, ${last.fy}`, value: rs(last.netWorth) },
    ],
    answer: [
      { label: 'Limit by turnover', value: rs(r.limit) },
      { label: 'Asked', value: rs(r.proposed) },
      { label: 'Asked above the limit', value: rs(r.over) },
      { label: `Current ratio, ${last.fy}`, value: ratio(last.currentRatio) },
      { label: `Debt to net worth, ${last.fy}`, value: ratio(last.tolTnw) },
      { label: `DSCR, ${last.fy}`, value: ratio(last.dscr) },
    ],
    blocks: [
      { head: 'The six forms', list: [
        `Form I. The working-capital limit: the ${rs(r.existingLimit)} held now and the ${rs(r.proposed)} asked.`,
        `Form II. Operating statement: sales from ${rs(first.f.sales)} in ${first.fy} to ${rs(f.sales)} in ${last.fy}, the costs, and the net profit, ${rs(first.netProfit)} to ${rs(last.netProfit)}.`,
        `Form III. Analysis of balance sheet: the firm’s liabilities and assets each year; its net worth grows from ${rs(first.netWorth)} to ${rs(last.netWorth)} as profit stays in.`,
        `Form IV. Current assets and current liabilities: stock of ${rs(f.stock)}, debtors of ${rs(f.debtors)} and creditors of ${rs(f.creditors)} in ${last.fy}, and the days each is held.`,
        `Form V. The limit by the turnover method: ${rs(r.limit)} for ${last.fy}.`,
        `Form VI. Funds flow: where each year’s money came from and went, the ${rs(r.flow[r.flow.length - 1].termUp)} of new term loan in ${last.fy} among it.`,
      ], text: [`The first three years are audited, ${r.years[3].fy} is the firm’s estimate for the year it is in, and ${last.fy} is its projection: the year the limit is for.`] },
      { head: 'Year by year', table: { caption: 'Sales, profit and the ratios a bank checks each year', head: ['Year', 'Sales', 'Net profit', 'Current ratio', 'Debt to net worth', 'DSCR', 'Stock days', 'Debtor days'], rows: r.years.map((y): Row => ({
        cells: [yearName(y.fy, y.kind), rs(y.f.sales), rs(y.netProfit), ratio(y.currentRatio), ratio(y.tolTnw), ratio(y.dscr), y.stockDays === undefined ? '' : y.stockDays.toFixed(0), y.debtorDays === undefined ? '' : y.debtorDays.toFixed(0)],
        ...(y === last ? { kind: 'mark' as const } : {}),
      })) }, text: [`The current ratio climbs from ${ratio(first.currentRatio)} to ${ratio(last.currentRatio)} and debt to net worth falls from ${ratio(first.tolTnw)} to ${ratio(last.tolTnw)}. Stock and debtors are held longer each year, ${first.stockDays!.toFixed(0)} days of stock in ${first.fy} against ${last.stockDays!.toFixed(0)} in ${last.fy}: the line a bank questions first. The first year has no DSCR: the instalments it repays fell due in a year before the CMA starts.`] },
      { head: 'Form V, worked', equations: [
        { name: 'Working capital needed', op: '×', terms: [pct(rule.needPct), `sales ${rs(t.turnover)}`], result: rs(t.need) },
        { name: 'On the margin', op: '−', terms: [`working capital needed ${rs(t.need)}`, `margin, ${pct(rule.marginPct)} of sales ${rs(t.margin)}`], result: rs(t.onMargin) },
        { name: 'On net working capital', op: '−', terms: [`working capital needed ${rs(t.need)}`, `net working capital ${rs(t.nwc)}`], result: rs(t.onNwc) },
        { name: 'Asked above the limit', op: '−', terms: [`asked ${rs(r.proposed)}`, `limit ${rs(r.limit)}`], result: rs(r.over) },
      ], text: [`Net working capital, ${rs(t.nwc)}, is more than the ${pct(rule.marginPct)} margin, so the bank lends the need less net working capital: the lower figure, ${rs(r.limit)}. To ask for ${rs(r.proposed)}, the firm shows why its stock and debtors need more; the calculator works the second method on them.`] },
    ],
    calc: { kind: 'wc', sales: f.sales, stock: f.stock, debtors: f.debtors, creditors: f.creditors, own: t.nwc },
    source: `Om Plastics’ years from ${first.fy} to ${last.fy} are worked by the CMA data’s engine. The turnover method’s ${rule.needPct}% and ${rule.marginPct}%: ${RBI_WC.name}, ${RBI_WC.turnover}, read ${RBI_WC.read}. Each figure is worked again by hand in the site’s tests.`,
    cite: { text: RBI_WC.link, href: RBI_WC.href },
    own: { text: 'Your own books: three audited years, the estimate and the projection, with Forms I to VI in PDF and Excel for the bank.', href: '/cma/', cta: 'Open the CMA data' },
  };
}

/** The SEO2c guides, in the cut's order. */
export const moreGuides = (): Guide[] => [prepayGuide(), waysGuide(), sqftGuide(), propertyGuide(), salaryGuide(), cmaGuide()];
