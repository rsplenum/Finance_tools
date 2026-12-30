export interface Faulty { part: string; case: string; fault: string; line: string; times: number }
export interface DeckOptions { shortWords?: string; extra?: [RegExp, string][] }
type Said = Record<string, Record<string, string[]>>;
export function amountsOf(t: string): { value: number; step: number; text: string; at: number; end: number }[];
export function closes(t: string, gap: { value: number; step: number; at: number }): boolean;
export function faults(line: string, options?: DeckOptions): string[];
export function partsOf(line: string): { id: string; head?: string; says: string };
export function shapeOf(line: string): string;
export function sweep<T>(base: T, options?: { by?: number[]; skip?: RegExp }): Generator<[string, T]>;
export function deckOf(cases: Said, swept?: Said, title?: string): string;
export function faultsIn(all: Said, options?: DeckOptions): Faulty[];
