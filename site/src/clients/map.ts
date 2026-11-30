/**
 * The one map from a client to each tool's answers (SUBS2), gathered: each tool's own map lives in `map-<tool>.ts` and
 * loads only when a client is picked there, and the light part every band reads in `books.ts`. Each map lays the client's
 * facts and books over the tool's own state and keeps every other answer as it was; a fact the client does not hold leaves
 * the tool's answer alone, and a figure is never made up (CLAUDE.md 14). Tested in tests/clients-map.test.ts.
 */
export { addsBooks, booksOfCma, booksOfProjections, brought, withBooks, type ToolId } from './books';
export { toCma } from './map-cma';
export { toProjections } from './map-projections';
export { toReport } from './map-report';
export { toDscr } from './map-dscr';
export { toEligibility } from './map-eligibility';
