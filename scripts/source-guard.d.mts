export interface SourceFile { name: string; text: string }
export const BLOG_PATH: RegExp;
export const BLOG_HOST: RegExp;
export const SECONDARY: Record<string, string[]>;
export const SOVEREIGN: RegExp;
export const PRICE_BLOGS: string[];
export function urlsIn(text: string): string[];
export function secondaryOf(url: string): string | undefined;
export function sourceProblems(files: SourceFile[], prices?: string[]): { bad: string[]; signoff: [string, string[]][]; sovereign: number; priced: number; services: string[] };
export function filesUnder(dir: string, re: RegExp, name?: string): Promise<SourceFile[]>;
export function sourceFiles(root: string): Promise<SourceFile[]>;
export function priceList(root: string): Promise<string[]>;
