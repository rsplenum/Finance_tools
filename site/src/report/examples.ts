/**
 * The report's worked examples (UX-8.5, Rahul 04-12-2026: a worked-example library for each tool), in groups by the kind of
 * business: Meera Foods first, the page's own case (example.ts), then four more, all fictional, each a new business in
 * simple mode with its sales start set from today as Meera's is (`exampleSellFrom`), so that each passes every check
 * whichever month it is opened in, but the café, made to fall short (WS1). Then the public models the business pages
 * work (SEO3, engine/businesses.ts), each at its scheme's own prices, opened from its page by `?example=<id>`. tests/report-examples.test.ts works each new case's first year by hand.
 */
import type { ExampleCase } from '../LoadExample';
import { exampleSellFrom, reportExample } from './example';
import { EMPTY, withPurpose, type ReportState } from './model';
import { EXAMPLE } from './words';
import { businessModels, dairyCase, type BusinessModel } from '../../../engine/businesses';
import { dairyChangeOf } from './dairy-page';
import { poultryChangeOf } from './poultry-page';
import { restaurantChangeOf } from './restaurant-page';
import { hotelChangeOf } from './hotel-page';
import { inr } from '../../../engine/util';
import { poultryCase, poultryStart } from '../../../engine/poultry';
import { restaurantCase } from '../../../engine/restaurant';
import { hotelCase, hotelStart } from '../../../engine/hotel';
import { businessState } from './business';

export interface ReportExample { case: ExampleCase; make: (today: Date) => ReportState }

/** A new business in simple mode, every other answer as the page starts. */
const fresh = (kind: ReportState['kind'], x: Partial<ReportState>, today: Date): ReportState =>
  withPurpose({ ...EMPTY, mode: 'simple', kind, sellFrom: exampleSellFrom(today), wcBy: 'worked', security: 'neither', ...x }, 'new');

export const REPORT_EXAMPLES: ReportExample[] = [
  { case: { id: 'meera', group: 'Making goods', ...EXAMPLE }, make: (today) => reportExample(today) },
  {
    case: {
      id: 'salon', group: 'Services', name: 'Kavya Beauty Studio',
      line: 'Kavya Beauty Studio, a sample salon in Indore run by its owner, borrowing ₹9.5 lakh',
      hints: {
        'fld-rep-name': 'From the Udyam registration or the shop licence, in English letters.',
        'fld-rep-activity': 'What it offers, as the Udyam registration puts it.',
        'fld-rep-address': 'Where the salon runs: from the rent agreement.',
        'fld-purpose': 'A salon that does not run yet: start a new business.',
        'fld-kind': 'A salon sells a service.',
        'fld-borrower': 'One person running it in her own name: a proprietor.',
        'fld-drawings': 'What she takes home each month for the household, from her own budget: type 10,000.',
        'fld-cost-machinery': 'The suppliers’ quotations for the chairs, wash units, dryers and skin-care machines, added up: type 8 L.',
        'fld-cost-building': 'The contractor’s quotation for the fit-out of the rented space, plumbing and wiring: type 6 L.',
        'fld-tl-amount': 'The project’s cost less the owner’s own money, as the bank’s offer puts it: 9.5 L.',
        'fld-tl-rate': 'From the bank’s offer or sanction letter: type 10.5 for 10.5%.',
        'fld-years': 'From the sanction letter: the years to repay after the moratorium, 5 here.',
        'fld-security': 'From the bank’s offer: here nothing beyond the project’s own assets.',
        'fld-wcBy': 'Left to the page: it works the limit out from the days of stock, debtors and creditors.',
        'fld-product-0-name': 'Each service the salon will bill, as its bills will name it.',
        'fld-product-0-unit': 'How it is billed: by the appointment, one haircut or styling at a time.',
        'fld-product-0-units': 'A month’s appointments when every chair is busy: 900.',
        'fld-product-0-price': 'The average bill before GST, from the rate card: 250.',
        'fld-product-1-name': 'A second service: tap Add another product or service.',
        'fld-product-1-unit': 'How it is billed: by the appointment.',
        'fld-product-1-units': 'A month’s treatments when the rooms are full: 300.',
        'fld-product-1-price': 'The average bill before GST, from the rate card: 900.',
        'fld-sellFrom': 'The month the salon opens, once the fit-out is done.',
        'fld-variablePct': 'Products used, power and the stylists’ share as a part of sales: type 25.',
        'fld-fixedMonth': 'Salaries, rent and the other costs that come every month whatever is sold: 1.8 L.',
      },
    },
    make: (today) => fresh('service', {
      borrower: 'proprietor', drawings: '10,000',
      cost: { ...EMPTY.cost, machinery: '8 L', building: '6 L' },
      products: [{ name: 'Haircuts and styling', units: '900', price: '250', unit: 'appointment' }, { name: 'Skin and beauty treatments', units: '300', price: '900', unit: 'appointment' }],
      variablePct: '25', fixedMonth: '1.8 L',
      loan: { ...EMPTY.loan, amount: '9.5 L', ratePct: '10.5' }, years: '5',
      doc: { name: 'Kavya Beauty Studio', activity: 'Salon and beauty services', address: 'Example road, Indore', lender: '', preparedBy: '' },
    }, today),
  },
  {
    case: {
      id: 'wholesale', group: 'Buying and selling', name: 'Patil Grain Traders',
      line: 'Patil Grain Traders, a sample rice and pulses wholesaler in Kolhapur borrowing ₹10 lakh',
      hints: {
        'fld-rep-name': 'From the Udyam registration or the partnership deed, in English letters.',
        'fld-rep-activity': 'What it sells, as the Udyam registration puts it.',
        'fld-rep-address': 'Where the godown is: from the rent agreement or the property documents.',
        'fld-purpose': 'A wholesale business that does not run yet: start a new business.',
        'fld-kind': 'A wholesaler buys and sells.',
        'fld-borrower': 'From the partnership deed: a partnership or an LLP is a firm.',
        'fld-cost-building': 'The contractor’s quotation for the godown’s floor, shutters and civil work: type 10 L.',
        'fld-cost-furniture': 'The quotations for the racks, pallets, weighing scale and the counter, added up: type 4 L.',
        'fld-tl-amount': 'The project’s cost less the partners’ own money, as the bank’s offer puts it: 10 L.',
        'fld-tl-rate': 'From the bank’s offer or sanction letter: type 10 for 10%.',
        'fld-years': 'From the sanction letter: the years to repay after the moratorium, 5 here.',
        'fld-security': 'From the bank’s offer: here nothing beyond the project’s own assets.',
        'fld-wcBy': 'Left to the page: it works the limit out from the days of stock, debtors and creditors.',
        'fld-product-0-name': 'Each thing the business will sell, as its bills will name it.',
        'fld-product-0-unit': 'How it is billed: by the tonne here.',
        'fld-product-0-units': 'A month’s sales when the godown turns over in full: 20 tonnes.',
        'fld-product-0-price': 'The price to the shops before GST, from the market rates: 55,000 a tonne.',
        'fld-product-1-name': 'A second line: tap Add another product or service.',
        'fld-product-1-unit': 'How it is billed: by the tonne here.',
        'fld-product-1-units': 'A month’s sales in full: 10 tonnes.',
        'fld-product-1-price': 'The price to the shops before GST: 1,10,000 a tonne.',
        'fld-sellFrom': 'The month of the first bill, once the godown is ready.',
        'fld-variablePct': 'The goods bought, with freight and loading, as a share of sales: type 87.',
        'fld-fixedMonth': 'Salaries, rent and the other costs that come every month whatever is sold: 1.1 L.',
      },
    },
    make: (today) => fresh('trading', {
      borrower: 'firm',
      cost: { ...EMPTY.cost, building: '10 L', furniture: '4 L' },
      products: [{ name: 'Rice', units: '20', price: '55,000', unit: 'tonne' }, { name: 'Pulses', units: '10', price: '1,10,000', unit: 'tonne' }],
      variablePct: '87', fixedMonth: '1.1 L',
      loan: { ...EMPTY.loan, amount: '10 L', ratePct: '10' }, years: '5',
      doc: { name: 'Patil Grain Traders', activity: 'Wholesale of rice and pulses', address: 'Example market yard, Kolhapur', lender: '', preparedBy: '' },
    }, today),
  },
  {
    case: {
      id: 'studio', group: 'Own skill', name: 'Frameline Studios',
      line: 'Frameline Studios, a sample photo and video company in Kochi borrowing ₹15 lakh',
      hints: {
        'fld-rep-name': 'From the certificate of incorporation, in English letters.',
        'fld-rep-activity': 'What it does, as the Udyam registration puts it.',
        'fld-rep-address': 'Where the studio is: from the rent agreement.',
        'fld-purpose': 'A studio that does not run yet: start a new business.',
        'fld-kind': 'Photography and film are the founders’ own skill.',
        'fld-borrower': 'A private limited company.',
        'fld-cost-furniture': 'The contractor’s quotation for the studio’s fit-out, lights on the ceiling and furniture: type 5 L.',
        'fld-cost-otherAssets': 'The dealers’ quotations for the cameras, lenses, drones and editing computers, added up: type 15 L.',
        'fld-tl-amount': 'The project’s cost less the founders’ own money, as the bank’s offer puts it: 15 L.',
        'fld-tl-rate': 'From the bank’s offer or sanction letter: type 10.5 for 10.5%.',
        'fld-years': 'From the sanction letter: the years to repay after the moratorium, 5 here.',
        'fld-security': 'From the bank’s offer: here nothing beyond the project’s own assets.',
        'fld-wcBy': 'Left to the page: it works the limit out from the days of stock, debtors and creditors.',
        'fld-product-0-name': 'Each service the studio will bill, as its bills will name it.',
        'fld-product-0-unit': 'How it is billed: by the job, one wedding at a time.',
        'fld-product-0-units': 'A month’s weddings in a full season: 6.',
        'fld-product-0-price': 'The package before GST, from the rate card: 1,20,000.',
        'fld-product-1-name': 'A second service: tap Add another product or service.',
        'fld-product-1-unit': 'How it is billed: by the day.',
        'fld-product-1-units': 'A month’s studio days for products and portraits: 12.',
        'fld-product-1-price': 'The day’s rate before GST, from the rate card: 15,000.',
        'fld-sellFrom': 'The month of the first bill, once the studio is fitted out.',
        'fld-variablePct': 'The crew paid by the shoot, travel, albums and prints as a share of sales: type 35.',
        'fld-fixedMonth': 'Salaries, rent and the other costs that come every month whatever is sold: 2.8 L.',
      },
    },
    make: (today) => fresh('profession', {
      borrower: 'company',
      cost: { ...EMPTY.cost, furniture: '5 L', otherAssets: '15 L' },
      products: [{ name: 'Wedding shoots', units: '6', price: '1,20,000', unit: 'job' }, { name: 'Product and portrait shoots', units: '12', price: '15,000', unit: 'day' }],
      variablePct: '35', fixedMonth: '2.8 L',
      loan: { ...EMPTY.loan, amount: '15 L', ratePct: '10.5' }, years: '5',
      doc: { name: 'Frameline Studios', activity: 'Photography and video', address: 'Example lane, Kochi', lender: '', preparedBy: '' },
    }, today),
  },
  {
    // WS1 (UX-53.2): one case that falls short, so the verdict, why, how far, and the ways to make it work can be seen. Its
    // loan is too large for what it is built on (the fixed-asset cover), and in most months its first year carries too little.
    case: {
      id: 'cafe', group: 'One that falls short', name: 'Tulsi Café',
      line: 'Tulsi Café, a sample café in Pune run by two partners, borrowing ₹20 lakh: the loan is too large for it',
      hints: {
        'fld-rep-name': 'From the Udyam registration or the partnership deed, in English letters.',
        'fld-rep-activity': 'What it serves, as the Udyam registration puts it.',
        'fld-rep-address': 'Where the café runs: from the rent agreement.',
        'fld-purpose': 'A café that does not run yet: start a new business.',
        'fld-kind': 'A café sells a service: meals and drinks served at its tables.',
        'fld-borrower': 'From the partnership deed: a partnership or an LLP is a firm.',
        'fld-cost-machinery': 'The suppliers’ quotations for the kitchen, ovens, coffee machines and the cold room, added up: type 12 L.',
        'fld-cost-building': 'The contractor’s quotation for the fit-out of the rented space, seating and wiring: type 8 L.',
        'fld-tl-amount': 'The loan the partners ask for: 20 L, the whole cost of the kitchen and the fit-out, with none of their own money in them.',
        'fld-tl-rate': 'From the bank’s offer or sanction letter: type 11 for 11%.',
        'fld-years': 'From the sanction letter: the years to repay after the moratorium, 5 here.',
        'fld-security': 'From the bank’s offer: here nothing beyond the project’s own assets.',
        'fld-wcBy': 'Left to the page: it works the limit out from the days of stock, debtors and creditors.',
        'fld-product-0-name': 'Each thing the café will bill, as its bills will name it.',
        'fld-product-0-unit': 'How it is billed: by the plate.',
        'fld-product-0-units': 'A month’s plates when every table turns over: 2,400.',
        'fld-product-0-price': 'The average bill before GST, from the menu: 220.',
        'fld-product-1-name': 'A second line: tap Add another product or service.',
        'fld-product-1-unit': 'How it is billed: by the order.',
        'fld-product-1-units': 'A month’s orders at the counter in full: 4,500.',
        'fld-product-1-price': 'The average order before GST: 90.',
        'fld-sellFrom': 'The month the café opens, once the fit-out is done.',
        'fld-variablePct': 'Food, milk, gas and packing as a share of sales: type 40.',
        'fld-fixedMonth': 'Salaries, rent and the other costs that come every month whatever is sold: 2.8 L.',
      },
    },
    make: (today) => fresh('service', {
      borrower: 'firm',
      cost: { ...EMPTY.cost, machinery: '12 L', building: '8 L' },
      products: [{ name: 'Meals', units: '2,400', price: '220', unit: 'plate' }, { name: 'Coffee and snacks', units: '4,500', price: '90', unit: 'order' }],
      variablePct: '40', fixedMonth: '2.8 L',
      loan: { ...EMPTY.loan, amount: '20 L', ratePct: '11' }, years: '5',
      doc: { name: 'Tulsi Café', activity: 'Café and restaurant', address: 'Example street, Pune', lender: '', preparedBy: '' },
    }, today),
  },
  ...businessModels().map(modelExample),
];

/** The farms each page carries into the report (SEO3, DAIRY2, SEO-TODO row 13): the name, the line and the buyer in the
 * hints, and the model read back from the page's address, the reader's own figures (dairy-page.ts, poultry-page.ts). */
interface Farm { name: (m: BusinessModel) => string; line: (m: BusinessModel) => string; buyer: string; fromSearch: (search: string) => BusinessModel;
  /** The examples' group and the business in the hints' words; a farm's unless said. */
  group?: string; noun?: string; price?: string }
// A function, not a constant: the examples above are built when the module loads, before a constant here would exist.
function farmOf(id: string): Farm | undefined {
  const farms: Record<string, Farm> = {
  'dairy-farm': { name: (m) => `${m.business}, ${m.herd!.animals} buffaloes`, line: (m) => `${m.business}: ${m.unit}, on ${m.source.by}’s dairy cycle at illustrative 2026 prices`, buyer: 'your dairy or buyer', fromSearch: (q) => dairyCase(dairyChangeOf(q)) },
  'poultry-farm': {
    name: (m) => `${m.business}, ${inr(m.flock!.birds)} ${m.flock!.kind === 'layer' ? 'layers' : 'broilers'}`, line: (m) => `${m.business}: ${m.unit}, at illustrative 2026 prices`, buyer: 'your trader or buyer',
    fromSearch: (q) => { const c = poultryChangeOf(q); return poultryCase({ ...poultryStart(c.kind), ...c }); },
  },
  restaurant: {
    name: (m) => `${m.business}, ${m.unit.split(' ')[0]} seats`, line: (m) => `${m.business}: ${m.unit}, at illustrative 2026 figures`, buyer: '', group: 'Services', noun: 'restaurant', price: 'type the average bill a guest pays',
    fromSearch: (q) => restaurantCase(restaurantChangeOf(q)),
  },
  'small-hotel': {
    name: (m) => `${m.business}, ${m.unit.split(' ')[0]} rooms`, line: (m) => `${m.business}: ${m.unit}, at illustrative 2026 figures`, buyer: '', group: 'Services', noun: 'hotel', price: 'type the average room tariff a night',
    fromSearch: (q) => { const c = hotelChangeOf(q); return hotelCase({ ...hotelStart(c.kind), ...c }); },
  },
  };
  return farms[id];
}

/** A farm model as an example, the hints saying where each figure comes from; its figures as the reader set them on its page. */
function modelExample(m: BusinessModel): ReportExample {
  const at = 'An illustrative 2026 figure', farm = farmOf(m.id);
  if (!farm) throw new Error(`No example words for the business model ${m.id}`);
  return {
    case: {
      id: m.id, group: farm.group ?? 'Farms', name: farm.name(m), line: farm.line(m),
      hints: {
        'fld-drawings': `The ${farm.noun ?? 'farm'}’s figures leave out the household’s drawings: type what the family needs each month.`,
        'fld-product-0-price': `${at}: ${farm.price ?? `type the price ${farm.buyer} pays`}.`,
        'fld-tl-amount': m.walk.cashCredit ? `The sheds, cages and equipment, less the ${m.walk.marginPct}% you bring.` : `The cost, less the ${m.walk.marginPct}% you bring.`,
        ...(m.walk.cashCredit ? {
          'fld-wcLimit': `The first flock’s raising cost, less the ${m.walk.marginPct}% you bring. Each flock is replaced from the egg money, so a cash credit limit funds it.`,
          'fld-standing': 'The cost of raising the first flock to its first egg. The farm keeps a flock in its sheds every year, so this stock is part of the working-capital gap.',
        } : {}),
        'fld-tl-rate': `${at}: type the rate your bank offers.`,
        'fld-years': `Repaid in ${m.walk.years} years.`,
      },
    },
    // The farm's page links here with the reader's figures in the address: the report opens on those.
    make: (today) => businessState(typeof location !== 'undefined' && new URLSearchParams(location.search).get('example') === m.id ? farm.fromSearch(location.search) : m, today),
  };
}
