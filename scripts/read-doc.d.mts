/** Types for read-doc.mjs. */
export function pdfPages(bytes: Uint8Array): Promise<string[]>;
export function pdfLines(bytes: Uint8Array): Promise<{ text: string; y: number; size: number; left: number; right: number }[][]>;
export function pdfRepeats(bytes: Uint8Array, most?: number): Promise<string[]>;
export function workbook(bytes: Uint8Array): Promise<{ sheet: string; data: (string | number | boolean | Date | null)[][] }[]>;
export function docxLines(bytes: Uint8Array): Promise<{ lines: string[]; messages: { type: string; message: string }[] }>;
export function docxPart(bytes: Uint8Array, name: string): Promise<string | undefined>;
export function zipPart(bytes: Uint8Array, name: string): Promise<string | undefined>;
export function formulaParts(bytes: Uint8Array): Promise<string[]>;
export function proofs(bytes: Uint8Array): Promise<{ part: string; sheet: string; cell: string; formula: string; value?: number; kind?: 'check' | 'total' | 'ratio'; worked?: number; why?: string }[]>;
