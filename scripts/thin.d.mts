/** Types for scripts/thin.mjs (SEO2a; the masked twin check, D-TECH-150), read by tests/thin.test.ts. */
export const MIN_FIGS: number;
export const MAX_SIMILAR: number;
export const HUBS: { under: string; hub: string }[];
export function maskedWords(html: string): string[];
export function similarity(a: string[], b: string[], n?: number): number;
export function siblingPairs(pages: { path: string; html: string }[]): { a: string; b: string; score: number }[];
export function thinViolations(pages: { path: string; html: string }[]): string[];
