/**
 * The project report guides' cases (SEO2b+), as a borrower types them on the project report's simple walk: made up, no
 * real firm, no bank, no PAN or GSTIN, their loans drawn from GUIDE_MONTH so the pages hold still between builds. Apart
 * from report-guides.ts so the project report can open on one (site/src/report/carry.ts, WB2) without the guides' pages.
 */
import { EMPTY, withPurpose, type ReportState } from '../report/model';
import { exampleSellFrom } from '../report/example';
import { GUIDE_MONTH } from './cases';

const [GY, GM] = GUIDE_MONTH.split('-').map(Number);
const TODAY = new Date(Date.UTC(GY, GM - 1, 1));
const fresh = (kind: ReportState['kind'], x: Partial<ReportState>): ReportState =>
  withPurpose({ ...EMPTY, mode: 'simple', kind, sellFrom: exampleSellFrom(TODAY), wcBy: 'worked', security: 'neither', ...x }, 'new');
const loan = (amount: string, ratePct: string) => ({ ...EMPTY.loan, amount, ratePct });

/** The guides' cases, as a borrower types them on the project report's simple walk. */
export const CASES = {
  /** Meena Leaf Plates: a woman's new unit in a village, PMEGP's special category, rural, manufacturing. */
  pmegp: fresh('making', { borrower: 'proprietor', drawings: '12,000', scheme: 'pmegp', category: 'special', area: 'rural', activity: 'manufacturing', pmegpConfirmed: true,
    cost: { ...EMPTY.cost, machinery: '9 L', building: '3 L' }, products: [{ name: 'Areca leaf plates', units: '60,000', price: '4', unit: 'piece' }],
    variablePct: '55', fixedMonth: '35,000', loan: loan('11.4 L', '10.5'), years: '6' }),
  /** Sana Tailoring: a proprietor's tailoring shop on Mudra, its term loan and limit together in Tarun. */
  mudra: fresh('service', { borrower: 'proprietor', drawings: '15,000', scheme: 'mudra',
    cost: { ...EMPTY.cost, machinery: '5.5 L', furniture: '1 L' }, products: [{ name: 'Tailoring and alterations', units: '420', price: '450', unit: 'order' }],
    variablePct: '35', fixedMonth: '40,000', loan: loan('5.5 L', '11'), years: '5' }),
  /** Shree Box Works: a partnership firm's corrugated box plant on a plain term loan, no scheme. */
  msme: fresh('making', { borrower: 'firm', scheme: '',
    cost: { ...EMPTY.cost, machinery: '28 L', building: '10 L', furniture: '2 L' }, products: [{ name: 'Corrugated boxes', units: '40,000', price: '28', unit: 'box' }],
    variablePct: '66', fixedMonth: '1.3 L', loan: loan('30 L', '10.25'), years: '7' }),
  /** Asha Fruit Products: a mango pulp unit whose building is more than PMFME counts and whose grant meets the ceiling. */
  pmfme: fresh('making', { borrower: 'proprietor', drawings: '20,000', scheme: 'pmfme', pmfmeConfirmed: true,
    cost: { ...EMPTY.cost, machinery: '24 L', building: '14 L' }, products: [{ name: 'Mango pulp', units: '9,000', price: '120', unit: 'kg' }],
    variablePct: '68', fixedMonth: '1.1 L', loan: loan('32 L', '10.5'), years: '7' }),
  /** Gita Raisins: a small new unit making its district's ODOP product, under PMFME. */
  odop: fresh('making', { borrower: 'proprietor', drawings: '12,000', scheme: 'pmfme', pmfmeConfirmed: true, district: 'Example district', odopProduct: 'Grapes', odop: true,
    cost: { ...EMPTY.cost, machinery: '8 L', building: '2 L' }, products: [{ name: 'Raisins', units: '1,300', price: '220', unit: 'kg' }],
    variablePct: '60', fixedMonth: '45,000', loan: loan('8 L', '10.5'), years: '6' }),
  /** Patil Namkeen: a proprietor's snack unit, the break-even guide's case. */
  breakEven: fresh('making', { borrower: 'proprietor', drawings: '15,000', scheme: '',
    cost: { ...EMPTY.cost, machinery: '12 L', building: '5 L' }, products: [{ name: 'Namkeen', units: '5,000', price: '180', unit: 'kg' }],
    variablePct: '70', fixedMonth: '60,000', loan: loan('14 L', '10.5'), years: '6' }),
  /** Kiran Packaging: a woman's pouch-printing unit, its loans guaranteed by CGTMSE in place of collateral. */
  cgtmse: fresh('making', { borrower: 'proprietor', drawings: '20,000', scheme: '', security: 'cgtmse', concessions: [true, false, false],
    cost: { ...EMPTY.cost, machinery: '38 L', building: '12 L' }, products: [{ name: 'Printed pouches', units: '5,00,000', price: '3.5', unit: 'piece' }],
    variablePct: '62', fixedMonth: '1.6 L', loan: loan('40 L', '10.25'), years: '7' }),
} satisfies Record<string, ReportState>;
/** Kaveri Engineering's term loan for a CNC machine, the EMI guide's case. */
export const EMI_CASE = { amount: 2500000, ratePct: 10.5, years: 7, start: GUIDE_MONTH } as const;
/** Noor Fabrics' business loan to stock up for a season, the business loan EMI guide's case; the rates and tenures it is set beside. */
export const BIZ_CASE = { amount: 1000000, ratePct: 16, years: 3, start: GUIDE_MONTH, rates: [12, 14, 16, 18, 20], tenures: [2, 3, 5] } as const;
/** Lakshmi Electricals, a distributor's year ahead as its CMA would project it: the working-capital guide's case. */
export const WC_CASE = { sales: 18000000, stock: 3000000, debtors: 2400000, creditors: 1400000, own: 700000 } as const;

