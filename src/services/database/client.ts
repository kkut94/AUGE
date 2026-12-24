import { openExpoDatabase } from './expoDatabase';
import { migrate } from './migrations';
import type { SqlDatabase } from './types';

/**
 * The app's single database connection, opened and migrated once per launch.
 * If opening fails the next call retries instead of caching the failure.
 */
let pending: Promise<SqlDatabase> | null = null;

export function getDatabase(): Promise<SqlDatabase> {
  if (!pending) {
    pending = (async () => {
      const db = await openExpoDatabase();
      await migrate(db);
      return db;
    })();
    pending.catch(() => {
      pending = null;
    });
  }
  return pending;
}

/** Tests only: close and forget the connection so the next test starts empty. */
export async function resetDatabaseForTesting(): Promise<void> {
  const current = pending;
  pending = null;
  if (current) await (await current.catch(() => null))?.close();
}
