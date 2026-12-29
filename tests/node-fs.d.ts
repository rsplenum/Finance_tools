// The node functions the tests use (tests/read.test.ts writes the fixtures the site check uploads; tests/privacy.test.ts
// reads the code the privacy page states; tests/map.test.ts writes the map under npm run map:take); no @types/node here.
declare module 'node:fs' {
  export function writeFileSync(path: URL | string, data: Uint8Array | string): void;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readFileSync(path: string): Uint8Array;
  export function readdirSync(path: string): string[];
  export function existsSync(path: string): boolean;
  export function statSync(path: string): { isDirectory(): boolean; size: number };
  export function mkdtempSync(prefix: string): string;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void;
}
/** Home's films (site/src/home/films.ts, tests/home-films.test.ts). */
declare module 'node:os' { export function tmpdir(): string; }
declare module 'node:path' { export function join(...parts: string[]): string; export function dirname(path: string): string; export function relative(from: string, to: string): string; }
/** The environment, read by tests/map.test.ts (MAP_TAKE). */
declare const process: { env: Record<string, string | undefined>; cwd(): string };
declare module 'node:child_process' {
  export function execSync(command: string, options: { encoding: 'utf8' }): string;
  export function spawnSync(command: string, args: string[], options: { cwd?: string; encoding: 'utf8' }): { status: number | null; stdout: string; stderr: string };
}
