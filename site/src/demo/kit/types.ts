/** The kit's shapes: a module adapter describes its steps as fields; the kit draws them, asks them and reads them back. */

export type FieldKind = 'amount' | 'pct' | 'years' | 'age' | 'date' | 'month' | 'choice';
export interface Choice { id: string; label: string }
export interface Field {
  id: string;
  /** The question, ending in a question mark. */
  label: string;
  kind: FieldKind;
  /** What the value is: '' when unanswered. Amounts and numbers as typed text; a choice as its id. */
  value: string;
  /** For a choice. */
  choices?: Choice[];
  /** A tap that answers "none" (0), offered beside the box; never preselected. Its words, e.g. "None". */
  none?: string;
  /** Whether the none tap is the answer now. */
  isNone?: boolean;
  /** A short line under the box: what belongs there. */
  hint?: string;
  /** Unit after the box: "% a year", "years", "a month". */
  unit?: string;
  /** May be left blank: the engine's stated assumption stands. */
  optional?: string;
}
/** A stand-in the engine uses in place of a fact not asked, with its reason (engine/data/defaults.json). */
export interface StatedLine { id: string; shown: string; why: string; /** What the stand-in is for: "Losses from before these years". */ what?: string }
/** A stand-in in one line: what it is for, then what is taken. */
export const statedText = (x: StatedLine) => (x.what ? `${x.what}: ${x.shown}` : x.shown);
export interface StepView {
  id: string;
  title: string;
  fields: Field[];
  stated: StatedLine[];
  /** Every field that must be answered is answered. */
  done: boolean;
}
/** How a field is read back once answered: the typed text in the borrower's own words. */
export interface ReadBack { label: string; text: string; none?: boolean }
