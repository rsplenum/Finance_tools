/**
 * The project report's own cases, beside the three levels in tests/papers.ts: the sample on /samples/ (Kiran Packaging,
 * seven years), a restaurant (five), a hotel (ten), a café that falls short of its benchmarks, the sample over ten years
 * and a salon. The voice tests, the grammar test and the counts read them (tests/paper-voice.test.ts,
 * tests/report-grammar.test.ts, tests/prove/paper-counts.run.test.ts); a hotel and a restaurant are here so that what a
 * service sells is never printed "by the piece" again.
 */
import type { Doc } from '../site/src/doc/doc';
import { reportSample } from '../site/src/guide/samples';
import { carriedCase } from '../site/src/report/carry';
import { reportDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { preview, type ReportState } from '../site/src/report/model';

const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
const made = (s: ReportState) => reportDoc(s, preview(s), TODAY)!;
const named = (s: ReportState, name: string): ReportState => ({ ...s, doc: { ...s.doc, name: s.doc.name || name, address: s.doc.address || 'Pune', lender: 'Example Bank' } });
const example = (id: string, name: string, x: Partial<ReportState> = {}) => made(named({ ...REPORT_EXAMPLES.find((e) => e.case.id === id)!.make(DAY), ...x }, name));

export const REPORT_CASES: Record<string, () => Doc> = {
  'report kiran': () => reportSample(DAY).doc,
  'report kiran ten years': () => made(named({ ...carriedCase('cgtmse', '?years=10', DAY) }, 'Kiran Packaging')),
  'report restaurant': () => example('restaurant', 'Example Restaurant'),
  'report hotel': () => example('small-hotel', 'Example Hotel'),
  'report cafe, short of its benchmarks': () => example('cafe', 'Tulsi Café'),
  'report salon': () => example('salon', 'Kavya Beauty Studio'),
};

/** The three a lender's reader meets most, built once: the sample, a restaurant and a hotel. */
export const reportCases = (ids = ['report kiran', 'report restaurant', 'report hotel']): [string, Doc][] => ids.map((id) => [id, REPORT_CASES[id]()]);
