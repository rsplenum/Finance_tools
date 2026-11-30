/**
 * The project a tool is open on, for its paper's record (SUBS3): set by the tool's client band (`useClientFor`) while it
 * is for a client, read by the stamp at download (`site/src/record.ts`), so the version a paper prints is the dot on the
 * client's card. Apart from the store, so the download part loads no IndexedDB code: one plain entry a tool.
 */
import type { ReportRecord, Stamp } from '../../../engine/report-record';
import type { Digest } from '../doc/digest';
import type { Doc } from '../doc/doc';

export interface Active {
  /** The project's id, once it is kept: its record is also kept on the device under it, for every tab (`site/src/record.ts`). */
  project?: string;
  /** The project's record so far, its number and versions; none before its first paper. */
  record?: ReportRecord;
  /** A final paper was stamped with a new version: keep it with the answers it was made from. */
  kept: (stamp: Stamp, record: ReportRecord, said?: Digest) => void;
  /** The stamp of the last final paper made, new or made again (`record.ts`), for its file; taken by the download. */
  last?: Stamp;
  /** A final paper as the lender is given it: keep its PDF as the project's latest, for the client's papers in one zip (SUBS6). */
  filed?: (d: Doc, stamp: Stamp) => void;
}
const live = new Map<string, Active>();
export const setActive = (tool: string, a?: Active) => void (a ? live.set(tool, a) : live.delete(tool));
export const activeFor = (tool: string): Active | undefined => live.get(tool);
