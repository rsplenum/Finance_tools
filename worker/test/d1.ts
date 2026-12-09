/**
 * D1 for tests, over Node's own SQLite, so a test runs the Worker's real SQL against the real migrations: prepare, bind,
 * first, all, run, and batch as one transaction (D1's batch rolls back whole). Results are D1's shape ({ results }).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type Row = Record<string, unknown>;

/**
 * D1 binds "?1", "?2" by position. Node's SQLite in CI's Node (22.19, `.node-version`) names them and will not bind them
 * by position ("column index out of range"), so each "?N" becomes "?" with its argument: the Worker's own SQL, as D1 runs it.
 */
function positional(sql: string, args: unknown[]): [string, unknown[]] {
  if (!/\?\d/.test(sql)) return [sql, args];
  if (/\?(?!\d)/.test(sql)) throw new Error('fake D1: a statement mixes "?" and "?N"');
  const out: unknown[] = [];
  return [sql.replace(/\?(\d+)/g, (_, n: string) => { out.push(args[Number(n) - 1]); return '?'; }), out];
}
export interface FakeD1 { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ results: Row[] }[]>; raw: DatabaseSync }
interface Stmt { sql: string; args: unknown[]; bind(...a: unknown[]): Stmt; first<T = Row>(): Promise<T | null>; all(): Promise<{ results: Row[] }>; run(): Promise<{ results: Row[] }> }

/** `before`: apply only the migrations named below it, as a live database not yet migrated (LOGS1). */
export function d1(dir: string, before?: string): FakeD1 {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(dir).filter((n: string) => n.endsWith('.sql') && (before === undefined || n < before)).sort()) db.exec(readFileSync(join(dir, f), 'utf8'));
  const exec = (text: string, given: unknown[]): Row[] => {
    const [sql, args] = positional(text, given);
    const p = db.prepare(sql), a = args as (string | number | null)[];
    if (/^\s*(SELECT|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql)) return p.all(...a) as Row[];
    p.run(...a);
    return [];
  };
  const stmt = (sql: string, args: unknown[] = []): Stmt => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    first: async <T>() => (exec(sql, args)[0] ?? null) as T | null,
    all: async () => ({ results: exec(sql, args) }),
    run: async () => ({ results: exec(sql, args) }),
  });
  return {
    prepare: (sql) => stmt(sql),
    batch: async (stmts) => {
      db.exec('BEGIN');
      try {
        const out = stmts.map((s) => ({ results: exec(s.sql, s.args) }));
        db.exec('COMMIT');
        return out;
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    raw: db,
  };
}
