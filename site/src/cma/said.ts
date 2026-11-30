/**
 * The reader's notes the reading page already says beside their answer (SUBS5): a sheet's units and its Cr, under their
 * pickers, and every cell not read (a formula, an error, a figure as text, two figures a year), each with its row under
 * its year. The page leaves these out of its notes, so each is said once. Its own file, so that a test holds the engine's
 * words to it without loading the page (tests/read-sheet-edges.test.ts).
 */
export const SAID_BESIDE = /^Sheet ‘.*’ (does not say its units|names two units|writes Cr after figures)|, so not read \(never taken as nil\)/;
