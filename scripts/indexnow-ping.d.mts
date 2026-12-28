/** Types for scripts/indexnow-ping.mjs, read by tests/gate2-pages.test.ts. */
export const ENDPOINT: string;
export const MOST: number;
export function payload(xml: string, files: { name: string; text: string }[]): { host: string; key: string; keyLocation: string; urlList: string[] };
