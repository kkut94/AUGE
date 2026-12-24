/**
 * Minimal database interface used by every repository. The app uses
 * expo-sqlite; tests use Node's built-in SQLite. Both run real SQL against a
 * real SQLite engine, so the schema and queries are tested for real.
 */
export type SqlValue = string | number | null;

export type RunResult = { changes: number; lastInsertRowId: number };

export interface SqlExecutor {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<RunResult>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
}

export interface SqlDatabase extends SqlExecutor {
  /** Runs `fn` atomically: every statement commits together or none do. */
  transaction<T>(fn: (tx: SqlExecutor) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
