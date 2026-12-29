/** Types for scripts/table-clip.mjs (UX-102; the guides' tables on a phone), read by tests/table-clip.test.ts. */
export const PIN_MAX: number;
export const WINDOW_MIN: number;
export const SLACK: number;
export const YEAR_COLS: number;
export function GUIDE(path: string): boolean;
export function clipFaults(m: { over: number; scrolls: boolean; cols: number; box: number; pin: number; broken?: string; byYear?: boolean; cut?: string; cue?: boolean; spill?: string }): string[];
export function tableClips(page: unknown, wider?: boolean): Promise<string[]>;
