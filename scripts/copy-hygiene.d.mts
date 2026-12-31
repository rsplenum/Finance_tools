export const bankHits: (s: string) => string[];
export const hygieneHits: (s: string) => string[];
export const FILMED: RegExp;
export const sourceHygiene: (files: { file: string; text: string }[]) => string[];
export const pageLines: (html: string) => string[];
export const pageHygiene: (path: string, html: string) => string[];
export const hygiene: (root?: string, options?: { built?: boolean }) => { hits: string[]; read: string };
