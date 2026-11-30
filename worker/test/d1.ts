/**
 * D1 for tests, over Node's own SQLite, so a test runs the Worker's real SQL against the real migrations: prepare, bind,
 * first, all, run, and batch as one transaction (D1's batch rolls back whole). Results are D1's shape ({ results }).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type Row = Record<string, unknown>;
export interface FakeD1 { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ results: Row[] }[]>; raw: DatabaseSync }
interface Stmt { sql: string; args: unknown[]; bind(...a: unknown[]): Stmt; first<T = Row>(): Promise<T | null>; all(): Promise<{ results: Row[] }>; run(): Promise<{ results: Row[] }> }

export function d1(dir: string): FakeD1 {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(dir).filter((n: string) => n.endsWith('.sql')).sort()) db.exec(readFileSync(join(dir, f), 'utf8'));
  const exec = (sql: string, args: unknown[]): Row[] => {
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
