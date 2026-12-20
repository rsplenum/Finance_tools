/** Types for site/sitemap.mjs (MAP1, SEO6, D-TECH-150), for the tests that import it. */
export const CATALOG_IN_BUILD: string;
export const CATALOG_KEPT: URL;
export const UNLISTED: string[];
export function sitemapPaths(pathnames: string[], unlisted?: string[]): string[];
export function registerGaps(built: string[], entries: { path: string; status: string }[]): string[];
export default function sitemap(): { name: string; hooks: Record<string, unknown> };
