/** The few Node parts the Worker's tests use (the Worker itself has none): its tests run in Node, its code on Workers. */
declare module 'node:fs' { export function readFileSync(path: string, enc: 'utf8'): string; export function readdirSync(path: string): string[]; }
declare module 'node:path' { export function join(...parts: string[]): string; }
declare module 'node:sqlite' {
  interface Statement { all(...a: unknown[]): unknown[]; get(...a: unknown[]): unknown; run(...a: unknown[]): unknown }
  export class DatabaseSync { constructor(path: string); exec(sql: string): void; prepare(sql: string): Statement }
}
interface ImportMeta { url: string }
