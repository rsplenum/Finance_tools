/**
 * The two fictional businesses the report's specimen is made for (LIB1): a two-partner snacks unit and a one-owner
 * laundry. Their figures are the site's own example (example.ts) and a laundry typed the same way; their stories are
 * SPEC4's (docs/design-reference/report-specimen-4/cases.cjs), carried over as specimen-stories.json. Every figure is
 * worked out by the engine from these; no figure is typed here.
 */
import STORIES from './specimen-stories.json';
import MANUFACTURING from '../../../engine/data/report/rules/manufacturing.json';
import SERVICE from '../../../engine/data/report/rules/service.json';
import { composeReport, type ComposeInput, type Composed, type Firmness, type ReportStory, type StatementId, type StatementTable, type TradeRules } from '../../../engine/report-compose';
import { projectReport } from '../../../engine/report';
import { TRADES } from '../../../engine/report-trades';
import { reportExample } from './example';
import { EMPTY, assumptionsOf, filingOf, inputOf, viewOf, type ReportState } from './model';
import { castReport } from '../../../engine/cast';

export type SpecimenId = 'snacks' | 'boxes' | 'laundry';
/** The day the specimen is made: fixed, so the specimen reads the same on every build. */
export const SPECIMEN_DAY = new Date(2026, 10, 16);

const example = reportExample(SPECIMEN_DAY);
export const SPECIMEN_STATES: Record<SpecimenId, ReportState> = {
  snacks: { ...example, sellFrom: '2027-04', loan: { ...example.loan, disbursed: '2026-11' } },
  laundry: {
    ...EMPTY, mode: 'simple', borrower: 'proprietor', drawings: '0', cost: { ...EMPTY.cost, building: '4 L', machinery: '30 L' },
    products: [
      { name: 'Hotel linen, washed and pressed', units: '9,000', price: '38', unit: 'kg' },
      { name: 'Hospital linen, washed and disinfected', units: '4,000', price: '48', unit: 'kg' },
    ],
    sellFrom: '2027-04', variablePct: '40', fixedMonth: '1.3 L', loan: { ...EMPTY.loan, amount: '26 L', ratePct: '10.5', disbursed: '2026-11' },
    years: '6', wcBy: 'worked', security: 'neither',
    doc: { name: 'Nirmal Linen Care', activity: 'Commercial laundry', address: 'Sanwer Road Industrial Area, Indore', lender: '', preparedBy: '' },
  },
  boxes: {
    ...EMPTY, mode: 'simple', borrower: 'firm', cost: { ...EMPTY.cost, building: '12 L', machinery: '36 L' },
    products: [
      { name: 'Three-layer boxes', units: '20,000', price: '50', unit: 'kg' },
      { name: 'Five-layer boxes', units: '10,000', price: '56', unit: 'kg' },
    ],
    sellFrom: '2027-04', variablePct: '68', fixedMonth: '1.6 L', loan: { ...EMPTY.loan, amount: '34 L', ratePct: '10.5', disbursed: '2026-11' },
    years: '6', wcBy: 'worked', security: 'neither',
    doc: { name: 'Sahyadri Corrugators', activity: 'Corrugated boxes', address: 'MIDC Industrial Area, Ahilyanagar', lender: '', preparedBy: '' },
  },
};
const TRADE: Record<SpecimenId, TradeRules> = { snacks: MANUFACTURING as TradeRules, boxes: MANUFACTURING as TradeRules, laundry: SERVICE as TradeRules };
/** Each specimen's trade pack (engine/data/report/trades/). */
const PACK: Record<SpecimenId, string> = { snacks: 'roasted-snacks', boxes: 'corrugated-boxes', laundry: 'laundry' };
const STATEMENTS: StatementId[] = ['pl', 'bs', 'cf', 'dscr', 'wc'];

type StoryFile = Omit<ReportStory, 'name' | 'address' | 'specimen' | 'assumed' | 'buyers'> & { buyers: { who: string; firm: string; said: string; date: string }[] };

/** What the compiler is given for a specimen: the engine's input, the story, the statements as the site lays them out. */
export function specimenInput(id: SpecimenId, s: ReportState = SPECIMEN_STATES[id]): ComposeInput {
  const x = inputOf(s), r = projectReport(x);
  if ('needs' in r || 'blocked' in r) throw new Error(`The ${id} specimen does not work out: ${JSON.stringify(r)}`);
  const tables = viewOf(castReport(r), x, r).tables, statements: Partial<Record<StatementId, StatementTable>> = {};
  for (const t of tables) if ((STATEMENTS as string[]).includes(t.id)) statements[t.id as StatementId] = { title: t.title, first: t.first, columns: t.columns, rows: t.rows.map((w) => ({ label: w.label, values: w.values, kind: w.kind })) };
  const told = (STORIES.stories as unknown as Record<SpecimenId, StoryFile>)[id];
  const story: ReportStory = {
    ...told, name: s.doc.name, address: s.doc.address, specimen: true,
    buyers: told.buyers.map((b) => ({ ...b, firm: b.firm as Firmness })),
    assumed: assumptionsOf(s).map((a) => a.id),
  };
  return { input: x, story, statements, trade: { rules: TRADE[id], pack: TRADES[PACK[id]] }, filing: filingOf(s) };
}

export function specimen(id: SpecimenId): Composed {
  const c = composeReport({ ...specimenInput(id), web: true });
  if ('needs' in c || 'blocked' in c) throw new Error(`The ${id} specimen does not compose: ${JSON.stringify(c)}`);
  return c;
}
