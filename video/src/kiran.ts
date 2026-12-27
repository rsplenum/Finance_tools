import raw from './kiran.json';
import { unreconciled } from './reconcile';

/**
 * Kiran Packaging, the film's one worked case: every card in every act reads its figures here and nowhere else.
 * The figures come from the engine and the three real files (scripts/prepare-assets.mjs). When a sum does not hold, the
 * film does not open, so no frame of it can be rendered.
 */
const wrong = unreconciled(raw);
if (wrong.length) throw new Error(`Kiran Packaging does not reconcile: ${wrong.join('; ')}`);

const start = raw.stops[0], cell = raw.sheet;
export const kiran = {
  ...raw,
  name: 'Kiran Packaging', trade: 'Manufacturing',
  /** What the owner types at first: the case the engine then raises its query on. Building and machinery alone; the project's full cost adds what the engine works out. */
  asked: { outlay: cell.B17.v + cell.B18.v, loan: start.lakhs * 1e5, sales: start.pl.sales[0], fixed: start.fixed * 1e5, tenure: start.tenure, moratorium: raw.moratorium },
};
