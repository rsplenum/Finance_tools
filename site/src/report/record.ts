/**
 * The project report's record on this device (REC1, D-DOC-26): for each report, its number and each version's date,
 * answers fingerprint and edition. Only those: never the answers themselves, which stay in the draft. Kept under a
 * fingerprint of the business's name, never the name itself, so a new name is a new report and the record, which outlives
 * Clear all, holds no word of the borrower's (the name stayed in plain words until the REC1 review). Storage blocked or
 * absent (a test, a private window): the paper is still stamped, as version 1 of a number made from its own answers, and
 * nothing is kept. For a client's project (SUBS3) the record is the project's (`site/src/record.ts`).
 */
import type { ReportRecord, Stamp } from '../../../engine/report-record';
import type { Doc } from '../doc/doc';
import { keyOf as keyOfName, readBook, stampPaper as stampTool } from '../record';

export const RECORD_KEY = 'records:report:v1';

/** The key a report is kept under: a fingerprint of its name, spaces and capitals set aside. */
export const keyOf = keyOfName;

/**
 * The stamp for this paper, kept with the report's record when the paper is final; a provisional draft is stamped but not
 * kept. The paper, when given, is what a client's project keeps of it (its digest, SUBS3).
 */
export const stampPaper = (name: string, answers: string, edition: string, today: string, keep: boolean, d?: Doc): Stamp =>
  stampTool('report', name, answers, edition, today, keep, d);

/** Every report's record on this device, by the fingerprint of its name, for the list of reports (CASE1). */
export const records = (): Record<string, ReportRecord> => readBook('report');

/** One report's record, found by its name as typed. */
export const recordOf = (name: string): ReportRecord | undefined => readBook('report')[keyOf(name)];
