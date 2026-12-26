/** The credit officer's desk: what a tool imports to sit at it (docs/DESK-ROLLOUT.md). The answer's own controls (the stances,
 * the mixer, the benchmarks, the cushion, the versions) are `./Cockpit`, apart, so a tool with none of them loads none. */
export type * from './contract';
export { DeskFoot, officerSays, tabAt, useDesk, type DeskWalk, type EmptyBox } from './useDesk';
export { usePaid, viability } from './gate';
export { assumedLines, glancePart, padTabs, reportPages } from './pages';
export { brief, HintsTick, hintsOn, inLakhs, monthRead, monthSaid, monthsText } from './inputs';
export { OfficerAsks } from './OfficerAsks';
