import { localDateKey, startOfNextLocalDay } from '@/utils/localDate';

import { newId } from '../ids';
import type { SqlDatabase, SqlExecutor } from '../types';

/**
 * Usage records. Phase 3 has no source that writes real usage yet; Phase 5's
 * native module calls `recordUsage`. Nothing in the app invents usage here.
 */
export type UsageInput = {
  appId: string;
  startedAt: number;
  endedAt: number;
  /** Where the number came from, e.g. `usage_stats` (Android). */
  source: string;
};

/**
 * A session that crosses local midnight counts toward BOTH days, split at
 * midnight, so yesterday's usage never eats into today's budget (spec §7.3).
 */
export function splitAtLocalMidnight(startedAt: number, endedAt: number): { startedAt: number; endedAt: number }[] {
  if (endedAt <= startedAt) return [{ startedAt, endedAt: startedAt }];
  const parts: { startedAt: number; endedAt: number }[] = [];
  let cursor = startedAt;
  while (cursor < endedAt) {
    const boundary = Math.min(startOfNextLocalDay(cursor), endedAt);
    parts.push({ startedAt: cursor, endedAt: boundary });
    cursor = boundary;
  }
  return parts;
}

/**
 * Store a usage interval. Re-sending the same interval is ignored, so the
 * native collector can safely retry (UNIQUE app + start + source).
 */
export async function recordUsage(db: SqlDatabase, input: UsageInput, now: number): Promise<number> {
  if (input.endedAt < input.startedAt) throw new Error('Usage cannot end before it starts.');
  return db.transaction(async (tx) => {
    let inserted = 0;
    for (const part of splitAtLocalMidnight(input.startedAt, input.endedAt)) {
      const r = await tx.run(
        `INSERT OR IGNORE INTO usage_records (id, monitored_app_id, started_at, ended_at, duration_seconds, local_date, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId('use'), input.appId, part.startedAt, part.endedAt, Math.round((part.endedAt - part.startedAt) / 1000), localDateKey(part.startedAt), input.source, now],
      );
      inserted += r.changes;
    }
    return inserted;
  });
}

export type DailyUsageRow = { appId: string; localDate: string; seconds: number };

/** Total seconds per app per local day, for dates in [fromDate, toDate]. */
export async function dailyUsage(db: SqlExecutor, fromDate: string, toDate: string): Promise<DailyUsageRow[]> {
  return db.all<DailyUsageRow>(
    `SELECT monitored_app_id AS appId, local_date AS localDate, SUM(duration_seconds) AS seconds
       FROM usage_records
      WHERE local_date BETWEEN ? AND ?
      GROUP BY monitored_app_id, local_date`,
    [fromDate, toDate],
  );
}

/**
 * Seconds per app for each of the 24 local hours of `localDate`, splitting
 * intervals that span an hour boundary.
 */
export async function hourlyUsage(db: SqlExecutor, localDate: string): Promise<Record<string, number[]>> {
  const rows = await db.all<{ appId: string; startedAt: number; endedAt: number }>(
    'SELECT monitored_app_id AS appId, started_at AS startedAt, ended_at AS endedAt FROM usage_records WHERE local_date = ?',
    [localDate],
  );
  const out: Record<string, number[]> = {};
  for (const r of rows) {
    const hours = (out[r.appId] ??= Array.from({ length: 24 }, () => 0));
    let cursor = r.startedAt;
    while (cursor < r.endedAt) {
      const d = new Date(cursor);
      const nextHour = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
      const end = Math.min(nextHour, r.endedAt);
      hours[d.getHours()]! += (end - cursor) / 1000;
      cursor = end;
    }
  }
  for (const k of Object.keys(out)) out[k] = out[k]!.map(Math.round);
  return out;
}
