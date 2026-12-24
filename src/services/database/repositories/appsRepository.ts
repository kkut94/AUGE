import type { AppLimit, MonitoredApp } from '@/types/domain';

import { newId } from '../ids';
import type { SqlDatabase, SqlExecutor } from '../types';

/** A monitored app together with its limit — what every screen works with. */
export type AppEntry = MonitoredApp &
  AppLimit & {
    category: string | null;
    createdAt: number;
  };

export type NewAppInput = { packageName: string; appName: string; category?: string | null };
export type LimitInput = Pick<AppLimit, 'dailyBudgetSeconds' | 'warningThresholdSeconds' | 'enforcementEnabled'>;
export type LimitPatch = Partial<Omit<AppLimit, 'appId'>>;

type Row = {
  id: string;
  package_name: string;
  app_name: string;
  category: string | null;
  icon_reference: string | null;
  created_at: number;
  daily_budget_seconds: number;
  warning_threshold_seconds: number;
  enforcement_enabled: number;
  is_paused: number;
};

const toEntry = (r: Row): AppEntry => ({
  id: r.id,
  appId: r.id,
  packageName: r.package_name,
  appName: r.app_name,
  category: r.category,
  iconUri: r.icon_reference,
  createdAt: r.created_at,
  dailyBudgetSeconds: r.daily_budget_seconds,
  warningThresholdSeconds: r.warning_threshold_seconds,
  enforcementEnabled: r.enforcement_enabled === 1,
  isPaused: r.is_paused === 1,
});

/** Monitored apps that have a limit, oldest first. Disabled (removed) apps are excluded. */
export async function listApps(db: SqlExecutor): Promise<AppEntry[]> {
  const rows = await db.all<Row>(
    `SELECT a.id, a.package_name, a.app_name, a.category, a.icon_reference, a.created_at,
            l.daily_budget_seconds, l.warning_threshold_seconds, l.enforcement_enabled, l.is_paused
       FROM monitored_apps a
       JOIN app_limits l ON l.monitored_app_id = a.id
      WHERE a.is_enabled = 1
      ORDER BY a.created_at, a.id`,
  );
  return rows.map(toEntry);
}

/**
 * Start monitoring an app with a limit, atomically (spec §17.3). If the app is
 * already monitored its id is returned unchanged (no duplicates, spec §22.2).
 * If it was removed earlier it is re-enabled, keeping its usage history.
 */
export async function addAppWithLimit(db: SqlDatabase, app: NewAppInput, limit: LimitInput, now: number): Promise<string> {
  return db.transaction(async (tx) => {
    const existing = await tx.first<{ id: string; is_enabled: number }>(
      'SELECT id, is_enabled FROM monitored_apps WHERE package_name = ?',
      [app.packageName],
    );
    if (existing?.is_enabled === 1) return existing.id;

    let id: string;
    if (existing) {
      id = existing.id;
      await tx.run('UPDATE monitored_apps SET is_enabled = 1, app_name = ?, updated_at = ? WHERE id = ?', [app.appName, now, id]);
    } else {
      id = newId('app');
      await tx.run(
        `INSERT INTO monitored_apps (id, package_name, app_name, category, is_enabled, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?)`,
        [id, app.packageName, app.appName, app.category ?? null, now, now],
      );
    }
    await tx.run(
      `INSERT INTO app_limits (id, monitored_app_id, daily_budget_seconds, warning_threshold_seconds, enforcement_enabled, is_paused, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [newId('limit'), id, limit.dailyBudgetSeconds, limit.warningThresholdSeconds, limit.enforcementEnabled ? 1 : 0, now, now],
    );
    return id;
  });
}

/** Change a limit. Usage already recorded today is untouched (spec §7.4). */
export async function updateLimit(db: SqlExecutor, appId: string, patch: LimitPatch, now: number): Promise<void> {
  const sets: string[] = [];
  const params: (string | number)[] = [];
  const add = (column: string, value: number | boolean | undefined) => {
    if (value === undefined) return;
    sets.push(`${column} = ?`);
    params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
  };
  add('daily_budget_seconds', patch.dailyBudgetSeconds);
  add('warning_threshold_seconds', patch.warningThresholdSeconds);
  add('enforcement_enabled', patch.enforcementEnabled);
  add('is_paused', patch.isPaused);
  if (sets.length === 0) return;
  const r = await db.run(`UPDATE app_limits SET ${sets.join(', ')}, updated_at = ? WHERE monitored_app_id = ?`, [...params, now, appId]);
  if (r.changes === 0) throw new Error('That app is no longer monitored.');
}

/**
 * Stop monitoring an app. Its limit, schedules and extensions go; its usage
 * history stays for Insights (spec §17.3), so an app with history is disabled
 * rather than deleted.
 */
export async function removeApp(db: SqlDatabase, appId: string, now: number): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.run('DELETE FROM app_limits WHERE monitored_app_id = ?', [appId]);
    await tx.run('DELETE FROM emergency_access WHERE monitored_app_id = ?', [appId]);
    await tx.run('DELETE FROM schedule_apps WHERE monitored_app_id = ?', [appId]);
    const usage = await tx.first<{ n: number }>('SELECT COUNT(*) AS n FROM usage_records WHERE monitored_app_id = ?', [appId]);
    if ((usage?.n ?? 0) > 0) {
      await tx.run('UPDATE monitored_apps SET is_enabled = 0, updated_at = ? WHERE id = ?', [now, appId]);
    } else {
      await tx.run('DELETE FROM monitored_apps WHERE id = ?', [appId]);
    }
  });
}
