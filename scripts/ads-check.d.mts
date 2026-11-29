/** Types for scripts/ads-check.mjs (ADS1), read by tests/ads.test.ts. */
export interface AdsSetting { publisher: string | null; adsTxt: string | null; named: string[] }
export function adsViolations(pages: { path: string; html: string }[], s: AdsSetting): string[];
export function neverAds(path: string, named: string[]): boolean;
export function namedHrefs(siteTs: string): string[];
export function checkBuiltAds(dist?: string): Promise<string[]>;
