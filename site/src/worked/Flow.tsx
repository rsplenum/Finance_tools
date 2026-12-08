/**
 * The flow every tool has, said once (FLOW2; Rahul, 04-12-2026, ledger UX-9: "why can't we come up with a general design
 * of workflow and then tailor or adapt it to each module"). Every tool collects answers, works them out and hands a
 * report, so every tool's page stands at one of four places, in one of two ways, with a count of the answers its figures
 * still wait on. The parts were already shared; where and when each one shows was each page's own choice, so a fix made
 * in one tool never reached the next (UX-2.1's switch reached Professional's steps and never Simple's questions). Now a
 * page asks `may` and draws `FlowMark`, and the journeys (`npm run journeys`, `scripts/journeys.mjs`) walk every tool
 * both ways, hundreds of times, holding each rule below against what is on the screen. `docs/DESIGN.md`, "The flow's rules".
 *
 * MODE1 (Rahul, ledger UX-20.4: "one screen with a toggle, not two different flows"): both ways walk the same questions.
 * The switch turns in place. Since MODE3 to MODE2 each tool is one form in heads, Professional its assumed boxes in place
 * (`ProSlot` in `worked/Assumed.tsx`); MODE1's panel of fields under each question is gone (MODE2b).
 */
/** Where the reader stands: the first screen, one question a screen (either way), the form of every field, or the answer. */
export type FlowAt = 'door' | 'ask' | 'edit' | 'form' | 'answer';
export type FlowWay = 'simple' | 'pro';
export interface Flow { tool: string; at: FlowAt; way: FlowWay; /** Answers the figures still wait on. */ left: number }

/** What a page may show, by where the reader stands. A page never decides these by itself. */
export const may = {
  /** Simple | Professional: on every screen past the first, in both ways, so either way leads to the other. */
  switch: (f: Flow) => f.at !== 'door' && f.at !== 'edit',
  /** The way to the report and its files: only once the figures stand. Before that, a count and what is left. */
  report: (f: Flow) => f.left === 0,
  /** What the page filled in for the reader, and how it adds up: nothing is "filled in" before the reader's own answers. */
  working: (f: Flow) => f.left === 0,
};

/** The page's place, for the journeys and the checks: one on a page, never seen. */
export function FlowMark({ f }: { f: Flow }) {
  return <i hidden data-flow={f.tool} data-flow-at={f.at} data-flow-way={f.way} data-flow-left={f.left} />;
}

/** The switch as a page hands it to a shared screen (`Ask`'s still screen): the two ways, the one in use, what a tap does. */
export interface FlowSwitch { ways: readonly (readonly [string, string])[]; at: string; onPick: (m: string) => void; label?: string }
