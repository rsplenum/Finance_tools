/**
 * The project report's record on this device (REC1, D-DOC-26): for each report, its number and each version's date,
 * answers fingerprint and edition. Only those: never the answers themselves, which stay in the draft. Kept under a
 * fingerprint of the business's name, never the name itself, so a new name is a new report and the record, which outlives
 * Clear all, holds no word of the borrower's (the name stayed in plain words until the REC1 review). Storage blocked or
 * absent (a test, a private window): the paper is still stamped, as version 1 of a number made from its own answers, and
 * nothing is kept.
 */
import { sha256, stampFor, type ReportRecord, type Stamp } from '../../../engine/report-record';

export const RECORD_KEY = 'records:report:v1';

type Book = Record<string, ReportRecord>;
/** The key a report is kept under: a fingerprint of its name, spaces and capitals set aside. */
export const keyOf = (name: string) => sha256(name.trim().replace(/\s+/g, ' ').toLowerCase());

function read(): Book {
  try {
    const raw = localStorage.getItem(RECORD_KEY), got = raw ? JSON.parse(raw) : {};
    return got && typeof got === 'object' && !Array.isArray(got) ? (got as Book) : {};
  } catch { return {}; }
}

/** The stamp for this paper, kept with the report's record when the paper is final; a provisional draft is stamped but not kept. */
export function stampPaper(name: string, answers: string, edition: string, today: string, keep: boolean): Stamp {
  const book = read(), key = keyOf(name);
  const { stamp, record } = stampFor(book[key], answers, edition, today);
  if (keep && record !== book[key]) {
    try { localStorage.setItem(RECORD_KEY, JSON.stringify({ ...book, [key]: record })); } catch { /* storage blocked: stamped, not kept */ }
  }
  return stamp;
}

/** Every report's record on this device, by the fingerprint of its name, for the list of reports (CASE1). */
export const records = (): Book => read();

/** One report's record, found by its name as typed. */
export const recordOf = (name: string): ReportRecord | undefined => read()[keyOf(name)];
