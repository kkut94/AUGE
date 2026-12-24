import type { EmergencyGrant, FocusSessionRecord } from '@/types/domain';
import { localDateKey } from '@/utils/localDate';

import { newId } from '../ids';
import type { SqlDatabase, SqlExecutor } from '../types';

// ── Focus sessions ──────────────────────────────────────────────────────────

export async function insertFocusSession(db: SqlExecutor, s: Omit<FocusSessionRecord, 'id'>, now: number): Promise<string> {
  if (s.plannedDurationSeconds <= 0) throw new Error('A focus session needs a length.');
  const id = newId('focus');
  await db.run(
    `INSERT INTO focus_sessions (id, started_at, ended_at, planned_duration_seconds, completed_duration_seconds, status, local_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, s.startedAt, s.endedAt, s.plannedDurationSeconds, Math.max(0, Math.round(s.completedDurationSeconds)), s.status, localDateKey(s.endedAt), now],
  );
  return id;
}

/** Finished sessions that ended at or after `sinceMs`, newest first. */
export async function listFocusSessions(db: SqlExecutor, sinceMs: number): Promise<FocusSessionRecord[]> {
  return db.all<FocusSessionRecord>(
    `SELECT id, started_at AS startedAt, ended_at AS endedAt, planned_duration_seconds AS plannedDurationSeconds,
            completed_duration_seconds AS completedDurationSeconds, status
       FROM focus_sessions
      WHERE status IN ('completed', 'ended_early') AND ended_at >= ?
      ORDER BY ended_at DESC`,
    [sinceMs],
  );
}

// ── Emergency access (spec §11) ─────────────────────────────────────────────

export async function grantEmergency(
  db: SqlExecutor,
  input: { appId: string; extensionSeconds: number; reason?: string },
  now: number,
): Promise<EmergencyGrant> {
  if (!(input.extensionSeconds > 0)) throw new Error('An extension needs a length.');
  const grant: EmergencyGrant = {
    id: newId('grant'),
    appId: input.appId,
    grantedAt: now,
    expiresAt: now + input.extensionSeconds * 1000,
    extensionSeconds: input.extensionSeconds,
    reason: input.reason?.trim() || undefined,
  };
  await db.run(
    `INSERT INTO emergency_access (id, monitored_app_id, granted_at, expires_at, extension_seconds, reason, local_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [grant.id, grant.appId, grant.grantedAt, grant.expiresAt, grant.extensionSeconds, grant.reason ?? null, localDateKey(now), now],
  );
  return grant;
}

/** Grants made since `sinceMs`, plus any still running from before it. */
export async function listEmergencyGrants(db: SqlExecutor, sinceMs: number): Promise<EmergencyGrant[]> {
  const rows = await db.all<EmergencyGrant & { reason: string | null }>(
    `SELECT id, monitored_app_id AS appId, granted_at AS grantedAt, expires_at AS expiresAt, extension_seconds AS extensionSeconds, reason
       FROM emergency_access
      WHERE granted_at >= ? OR expires_at > ?
      ORDER BY granted_at`,
    [sinceMs, sinceMs],
  );
  return rows.map((r) => ({ ...r, reason: r.reason ?? undefined }));
}

// ── Everything ──────────────────────────────────────────────────────────────

/** Permanently delete all AUGE data on this phone (spec §17.3, §19). */
export async function deleteAllData(db: SqlDatabase): Promise<void> {
  await db.transaction(async (tx) => {
    for (const table of [
      'schedule_apps',
      'schedules',
      'emergency_access',
      'usage_records',
      'focus_sessions',
      'daily_summaries',
      'app_limits',
      'monitored_apps',
    ]) {
      await tx.run(`DELETE FROM ${table}`);
    }
  });
}
