/** The report's own page of assumptions on the officer's notepad: each line of the basis of the projections, with the box that
 * changes it. The page itself is the desk's (`../desk/pages.ts`). */
import { assumedLines as linesOf } from '../desk/pages';
import type { Doc } from '../doc/doc';

/** The box that changes each line of the basis of the projections, by the line's own name (engine/data/report/library/close.json). */
const LINE_BOX: [RegExp, string][] = [
  [/^Commencement of sales/, 'fld-sellFrom'], [/^Installed capacity/, 'fld-product-0-units'], [/^Capacity utilisation/, 'fld-utilisation'], [/^Selling prices/, 'fld-product-0-price'],
  [/^Annual sales/, 'fld-sales'], [/^Variable costs/, 'fld-variablePct'], [/^Annual fixed costs/, 'fld-fixedMonth'], [/^Holding periods/, 'fld-days-stock'], [/^Interest rate/, 'fld-tl-rate'], [/^Fixed assets/, 'fld-cost-machinery'],
];
export const assumedLines = (doc: Doc) => linesOf(doc, (what) => LINE_BOX.find(([re]) => re.test(what))?.[1]);
