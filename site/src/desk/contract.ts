/**
 * The credit officer's desk, one kit for every tool (docs/DESK-ROLLOUT.md): the steps on the left, the officer's notepad on
 * the right, the officer's bar on a phone. A tool gives a `DeskConfig` once and an `OfficerAdapter` at each drawing, and
 * `useDesk` does the rest: the walk, Smart Enter, Continue, the turning pages, the bar. No figure is worked out in this
 * folder; the adapter brings each one from the engine, already in words (rule 12).
 */
import type { ComponentChildren } from 'preact';
import type { CoverStyle, Trade } from '../doc/cover-art';
import type { Doc, Part } from '../doc/doc';
import type { Report } from '../doc/sheets';
import type { SheetFinPair, SheetKpi } from '../worked/LiveSheet';
import type { ReviewLine } from '../worked/Review';

/** The notepad's four pages, in their order. */
export type PadTab = 'notes' | 'glance' | 'assumed' | 'report';

/** What a tool is, said once. */
export interface DeskConfig<Id extends string = string> {
  /** What its test ids begin with: 'rep', 'cma'. */
  pre: string;
  /** Every step it can ask, in order; the first is where the reader starts. */
  steps: readonly Id[];
  /** Where the page opens when that is not the first step: a worked example opens at its answer. */
  start?: Id;
  /** The step that holds the answer: the notepad opens on At a glance there, and on Case notes everywhere else. */
  answer: Id;
  /** The notepad's page it opens on, where the page names one: the copy deck reads each in turn. */
  tab?: PadTab;
  /** The notepad's pages it keeps. A tool with no document leaves out 'report'; one that assumes nothing, 'assumed'. */
  pages: readonly PadTab[];
}

/** A figure's own editor, drawn where the figure stands; `done` closes it. */
export type Edit = (done: () => void) => ComponentChildren;

/** A question the officer would ask, tied to the box whose answer raised it. `brief` is the same in a phone's one line; `eq`, where the tool
 * gives one, the figures as an equation above it. */
export interface OfficerAsked<Id extends string = string, Q extends string = string> {
  id: Q; step: Id; box: string; tone: 'stop' | 'ask'; brief: string; eq?: string; says: string; question: string;
  /** Said again under the means of finance on At a glance: a limit on the loan's share that the case passes. */
  glance?: string;
  /** What puts it right, one tap each, before Change (UX-128). */
  fixes?: { label: string; go: () => void }[];
}
/** The query a tap on Review goes to: its card in the case notes, scrolled to and lit; `n` counts the taps. */
export interface Lit { id: string; n: number }
/** The same question under the step's own boxes. */
export interface OfficerNote { id: string; box: string; says?: string; question: string; tone: OfficerAsked['tone'] }

/** One answer in the case notes: changed where it stands, or by the step that asks it. */
export interface NoteLine extends ReviewLine { inline?: Edit; asks: OfficerAsked[];
  /** Not counted as an answer: worked out from the others (the estimate's rooms), or a figure no one can read, which is still asked. */
  told?: boolean }
/** A field left blank. `wanted`: the figures wait on it. */
export interface NoteBlank { key: string; label: string; wanted: boolean; inline?: Edit; go: () => void }
/** A part of the case notes; `steps` are the ones that ask its answers. */
export interface NotePart {
  id: string; name: string; steps: string[]; left: number; lines: NoteLine[]; blanks: NoteBlank[];
  added: { label: string; value: string }[]; total?: { label: string; value: string };
  /** The questions about a field left blank. */
  loose: OfficerAsked[];
}

/** One thing assumed until changed (D-UX-32): what, its value in a few words, the whole of it, why in one sentence (the
 * data file's `reason`) and why in full. */
export interface Assumption { id: string; what: string; brief?: string; shown: string; reason?: string; why: string; to?: string; go?: (e: Event) => void;
  /** The rest of it, one tap under the row: its source, or the figures it comes from drawn. */
  more?: ComponentChildren }
/** A line of the document's own page of assumptions, with the box that changes it. */
export interface AssumedLine { what: string; value: string; basis: string; box?: string }

/** A way into the document from the notepad's bar: the cover, the contents, the glance, each chapter and each annexure. */
export interface PadMark {
  /** The part's name; the contents, 'contents'. */
  id: string;
  /** Its bookmark: a word for the front pages, the chapter's number or the annexure's letter after them. */
  mark: string;
  /** The word on the chapter bar, where the heading is too long for a chip. */
  chip?: string;
  /** Its heading whole, as the contents and the page count name it. */
  title: string;
  name: string;
  /** The front of the report: free to read, and always in reach. */
  front: boolean;
  /** The page of the download it starts on, and whether that page is open here. */
  page: number;
  open: boolean;
}

export type CoverPicked = { style: CoverStyle; trade: Trade };

/** What a tool's officer knows of the case in hand. What a tool leaves out is not drawn. */
export interface OfficerAdapter {
  /** The officer's questions, the gravest first: that one is on the phone's bar. */
  queries: OfficerAsked[];
  /** The case notes, and how many answers are still to give. */
  parts: NotePart[]; left: number;
  /** The figures can be read. */
  figures: boolean;
  /** The engine's own reason when it gives none. */
  stuck?: string;
  /** The answer in a few words for the phone's bar, once the reader is at it. */
  verdict?: string;
  /** Said while the case does not stand: the report's pages are out of reach until it does. */
  gate?: string;
  /** The sliders hold changes not used yet: the queries are the changed case's, and so is `glance`, its one-page summary. The
   * forms and the files stay the case's own. */
  preview?: { glance?: Part };
  /** Goes to the next question left. */
  toNext: () => void;
  /** What is known before the figures are ready. */
  known: { kpis: SheetKpi[]; sides?: SheetFinPair };
  /** The Assumptions page. */
  assumed?: { lines: AssumedLine[]; rows: Assumption[]; editLine: (box: string) => Edit | undefined; editRow: (a: Assumption) => Edit | undefined };
  /** The document, once the figures are ready: the PDF's own pages (doc/sheets.ts), the ways into them, and the row with the download. `glance` is its
   * one-page summary when it is not laid out as the project report's (`glancePart`). */
  paper?: { doc: Doc; report: Report; marks: PadMark[]; files?: ComponentChildren; glance?: Part };
  /** What the case notes show while nothing is answered, in place of their one line; `leave` closes the pad on a phone first. */
  first?: (leave: (go: () => void) => void) => ComponentChildren;
  /** At a glance drawn from the case itself, at every step that has a figure, in place of the document's one page (the
   * estimate's plan, which the reader moves rooms on). Its `verdict` is then on the phone's bar at every step too. */
  live?: (leave: (go: () => void) => void) => ComponentChildren;
  /** The step in hand is read beside At a glance, so the notepad opens there, as it does at the answer. */
  lead?: boolean;
  /** The drawings the document's cover can wear; left out, the cover is its typeset page. */
  cover?: { picked?: CoverPicked; guess: Trade; /** What is typed onto the cover, over the choice of covers. */ details?: ComponentChildren; onPick: (c: CoverPicked | undefined) => void };
}
