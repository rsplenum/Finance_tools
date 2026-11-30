/**
 * Every tool's paper its own record (SUBS3, on REC1's `engine/report-record.ts`): a number that stays, versions that only
 * ever add, and each version's date, on the paper's footer. For a client's project the record is the project's
 * (`clients/active.ts`), so the version printed is the dot on the client's card, and its next version is minted from the
 * record this device keeps under the project's id, read in the tap itself, so a tab behind another, or a page come back
 * to, never prints a version already printed (the copy in memory may be older); else this device keeps one record a
 * borrower, under a fingerprint of the name, never the name. A version is a paper: the same paper made again (the same
 * answers through the same rules and words, today's date set aside) is that version again, with its own date; a changed
 * paper is the next version, and the old ones stay. A provisional paper is stamped as the next version but never kept.
 * Storage blocked: stamped, not kept.
 */
import { fingerprint, sha256, stampFor, type ReportRecord, type Stamp } from '../../engine/report-record';
import { docText, type Doc } from './doc/doc';
import { digestOf } from './doc/digest';
import { activeFor } from './clients/active';

/** Each tool's two letters at the head of its paper's number; the project report keeps FS (REC1). */
export const PREFIX: Record<string, string> = { report: 'FS', dscr: 'DS', cma: 'CM', projections: 'PJ', eligibility: 'LE', est: 'ES', pl: 'ES', schedule: 'RS' };
/** The tool a download part stands for, from its test ids' start (`Downloads`' `pre`); the others are their own. */
export const TOOL_OF: Record<string, string> = { '': 'dscr', rep: 'report', cma: 'cma', proj: 'projections', elig: 'eligibility' };

type Book = Record<string, ReportRecord>;
/** Of two records of one paper, the one with more versions: versions only ever add, so the longer holds the other. */
const longer = (a?: ReportRecord, b?: ReportRecord) => (!a ? b : !b ? a : b.versions.length > a.versions.length ? b : a);
const putBook = (tool: string, book: Book) => { try { localStorage.setItem(storeOf(tool), JSON.stringify(book)); } catch { /* storage blocked: stamped, not kept */ } };
/** The key a borrower's record is kept under: a fingerprint of the name, spaces and capitals set aside. */
export const keyOf = (name: string) => sha256(name.trim().replace(/\s+/g, ' ').toLowerCase());
export const storeOf = (tool: string) => (tool === 'report' ? 'records:report:v1' : `records:${tool}:v1`);
export function readBook(tool: string): Book {
  try {
    const raw = localStorage.getItem(storeOf(tool)), got = raw ? JSON.parse(raw) : {};
    return got && typeof got === 'object' && !Array.isArray(got) ? (got as Book) : {};
  } catch { return {}; }
}

/** The stamp for this paper, kept with its record when `keep` (a final paper, not a preview); the project's record first. */
export function stampPaper(tool: string, name: string, answers: string, ed: string, today: string, keep: boolean, d?: Doc): Stamp {
  const a = activeFor(tool), prefix = PREFIX[tool] ?? 'FS';
  if (a) {
    const book = a.project ? readBook('project') : {}, was = longer(a.record, a.project ? book[a.project] : undefined);
    const { stamp, record } = stampFor(was, answers, ed, today, prefix);
    a.record = was;
    if (keep) a.last = stamp;
    if (keep && record !== was) {
      a.record = record;
      if (a.project) putBook('project', { ...book, [a.project]: record });
      a.kept(stamp, record, d && digestOf(d));
    }
    return stamp;
  }
  const book = readBook(tool), key = keyOf(name);
  const { stamp, record } = stampFor(book[key], answers, ed, today, prefix);
  if (keep && record !== book[key]) putBook(tool, { ...book, [key]: record });
  return stamp;
}

const dmy = (iso: string) => iso.split('-').reverse().join('-');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The paper's words with today's date in each way a paper writes it set aside, so a paper made again tomorrow is the same paper. */
export function printOf(d: Doc, today: string): string {
  const [y, m, dd] = today.split('-'), long = `${Number(dd)} ${MONTHS[Number(m) - 1]} ${y}`;
  return [today, dmy(today), `${dd}/${m}/${y}`, long].reduce((t, x) => t.split(x).join('·'), docText(d));
}
/** A paper still missing something says so on its mark or in a "Provisional" box. */
export const provisional = (d: Doc) => /provisional/i.test(d.mark ?? '') || d.parts.some((p) => p.blocks.some((b) => b.kind === 'box' && /^provisional/i.test(b.title)));

/** The paper with its number, version and that version's date at the head of its footer (REC1's footer, every tool). */
export function stamped(pre: string, d: Doc, name: string, today: string): Doc {
  const tool = TOOL_OF[pre] ?? pre, s = stampPaper(tool, name, fingerprint(printOf(d, today)), '', today, !provisional(d), d);
  return { ...d, footer: `No. ${s.no}, version ${s.version} of ${dmy(s.date)} · ${d.footer}` };
}
