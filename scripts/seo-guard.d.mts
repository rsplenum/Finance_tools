/** Types for scripts/seo-guard.mjs (D-TECH-150, D-BIZ-82), read by tests/seo-guard.test.ts. */
export const CREDENTIAL: RegExp;
export const REAL_FIRMS: RegExp;
export interface GuardEntry { path: string; parent: string; index: boolean; status: string; archetype: string; refTable?: boolean }
export function dataProblems(html: string): string[];
export const LEAKS: RegExp[];
export function leaksIn(html: string): string[];
export function blanksIn(html: string): string[];
export function seoGuardViolations(input: { pages: { path: string; html: string }[]; entries: GuardEntry[]; site: string; address: string; sitemap: string[] }): string[];
