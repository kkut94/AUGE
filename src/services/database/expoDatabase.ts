import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

import type { RunResult, SqlDatabase, SqlExecutor, SqlValue } from './types';

export const DATABASE_NAME = 'auge.db';

function wrap(db: SQLite.SQLiteDatabase): SqlExecutor {
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params: SqlValue[] = []): Promise<RunResult> => {
      const r = await db.runAsync(sql, params);
      return { changes: r.changes, lastInsertRowId: r.lastInsertRowId };
    },
    all: <T,>(sql: string, params: SqlValue[] = []) => db.getAllAsync<T>(sql, params),
    first: <T,>(sql: string, params: SqlValue[] = []) => db.getFirstAsync<T>(sql, params),
  };
}

/** Open (or create) AUGE's on-device database. */
export async function openExpoDatabase(name = DATABASE_NAME): Promise<SqlDatabase> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync('PRAGMA foreign_keys = ON;');
  return {
    ...wrap(db),
    transaction: async <T,>(fn: (tx: SqlExecutor) => Promise<T>) => {
      let result: T | undefined;
      if (Platform.OS === 'web') {
        // Exclusive transactions aren't supported on web (expo-sqlite docs).
        await db.withTransactionAsync(async () => {
          result = await fn(wrap(db));
        });
      } else {
        // Exclusive: unrelated queries can't slip into the transaction.
        await db.withExclusiveTransactionAsync(async (txn) => {
          result = await fn(wrap(txn));
        });
      }
      return result as T;
    },
    close: () => db.closeAsync(),
  };
}
