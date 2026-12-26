/** The officer's three stances as every tool names them, from engine/data/officer.json: Conservative, Balanced, Aggressive,
 * each with what it is tested against said in words. Which figures a stance moves is the tool's (its engine finds them). */
import DATA from '../../../engine/data/officer.json';
import type { StanceId } from '../../../engine/officer';

/** What a stance is tested against, from its own figures in the data: "sales 10% lower, costs 10% higher or the rate 2 points higher". */
const testOf = (holds: { salesPct?: number; costsPct?: number; ratePoints?: number }[]) => holds.map((h) => (h.salesPct !== undefined ? `sales ${Math.abs(h.salesPct)}% lower` : h.costsPct !== undefined ? `costs ${h.costsPct}% higher`
  : `the rate ${h.ratePoints} point${h.ratePoints === 1 ? '' : 's'} higher`)).join(', ').replace(/, ([^,]*)$/, ' or $1');
export const STANCES = DATA.stances.map((d) => ({ id: d.id as StanceId, label: d.label, says: d.says, test: testOf(d.holds), shock: d.holds.find((h) => 'salesPct' in h)?.salesPct }));
