/**
 * TEST-ONLY adapter backed by Node's built-in SQLite (`node:sqlite`).
 * Never imported by app code, so it is never bundled into the app.
 */
import type { RunResult, SqlDatabase, SqlExecutor, SqlValue } from '../types';

type NodeStatement = {
  run: (...p: SqlValue[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
  all: (...p: SqlValue[]) => unknown[];
  get: (...p: SqlValue[]) => unknown;
};
type NodeDb = { exec: (sql: string) => void; prepare: (sql: string) => NodeStatement; close: () => void };

export function openNodeDatabase(path = ':memory:'): SqlDatabase {
  const { DatabaseSync } = (
    process as unknown as { getBuiltinModule: (m: string) => { DatabaseSync: new (p: string) => NodeDb } }
  ).getBuiltinModule('node:sqlite');
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  const exec: SqlExecutor = {
    exec: async (sql) => db.exec(sql),
    run: async (sql, params = []): Promise<RunResult> => {
      const r = db.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    all: async <T,>(sql: string, params: SqlValue[] = []) => db.prepare(sql).all(...params) as T[],
    first: async <T,>(sql: string, params: SqlValue[] = []) =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
  };
  let depth = 0;
  return {
    ...exec,
    transaction: async (fn) => {
      if (depth > 0) return fn(exec); // nested: join the outer transaction
      depth++;
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(exec);
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        depth--;
      }
    },
    close: async () => db.close(),
  };
}
