import AsyncStorage from '@react-native-async-storage/async-storage';

import { newId } from './ids';
import type { SqlDatabase } from './types';
import { localDateKey } from '@/utils/localDate';

/**
 * One-time move of Phase 2 data (AsyncStorage key `auge.sample.v1`) into
 * SQLite, so apps and limits set up while testing Phase 2 are kept.
 * Runs in one transaction; the old key is removed only after it commits.
 */
export const LEGACY_SAMPLE_KEY = 'auge.sample.v1';

type LegacyApp = {
  id: string;
  packageName: string;
  appName: string;
  dailyBudgetSeconds: number;
  warningThresholdSeconds: number;
  enforcementEnabled: boolean;
  isPaused: boolean;
  createdAt?: number;
};
type LegacyGrant = { appId: string; grantedAt: number; expiresAt: number; extensionSeconds: number; reason?: string };
type LegacyFocus = { startedAt: number; endedAt: number; plannedDurationSeconds: number; completedDurationSeconds: number; status: string };
type LegacyState = { apps?: LegacyApp[]; emergencyGrants?: LegacyGrant[]; focusHistory?: LegacyFocus[] };

export type LegacyImportResult = { imported: boolean; apps: number };

const clampBudget = (n: number) => Math.min(86_400, Math.max(60, Math.round(Number(n) || 1800)));

export async function importLegacySampleStore(db: SqlDatabase, now: number): Promise<LegacyImportResult> {
  const raw = await AsyncStorage.getItem(LEGACY_SAMPLE_KEY);
  if (!raw) return { imported: false, apps: 0 };

  let state: LegacyState;
  try {
    state = (JSON.parse(raw) as { state?: LegacyState }).state ?? {};
  } catch {
    // Unreadable leftovers: nothing to keep.
    await AsyncStorage.removeItem(LEGACY_SAMPLE_KEY);
    return { imported: false, apps: 0 };
  }

  const idMap = new Map<string, string>();
  await db.transaction(async (tx) => {
    for (const app of state.apps ?? []) {
      if (!app?.packageName || !app.appName) continue;
      const existing = await tx.first<{ id: string }>('SELECT id FROM monitored_apps WHERE package_name = ?', [app.packageName]);
      if (existing) {
        idMap.set(app.id, existing.id);
        continue;
      }
      const id = newId('app');
      idMap.set(app.id, id);
      const created = app.createdAt ?? now;
      const budget = clampBudget(app.dailyBudgetSeconds);
      const warning = Math.max(0, Math.round(Number(app.warningThresholdSeconds) || 0));
      await tx.run(
        'INSERT INTO monitored_apps (id, package_name, app_name, is_enabled, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)',
        [id, app.packageName, app.appName, created, now],
      );
      await tx.run(
        `INSERT INTO app_limits (id, monitored_app_id, daily_budget_seconds, warning_threshold_seconds, enforcement_enabled, is_paused, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId('limit'), id, budget, warning < budget ? warning : 0, app.enforcementEnabled ? 1 : 0, app.isPaused ? 1 : 0, created, now],
      );
    }
    for (const g of state.emergencyGrants ?? []) {
      const appId = idMap.get(g.appId);
      if (!appId || !(g.extensionSeconds > 0) || !(g.expiresAt > g.grantedAt)) continue;
      await tx.run(
        `INSERT INTO emergency_access (id, monitored_app_id, granted_at, expires_at, extension_seconds, reason, local_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId('grant'), appId, g.grantedAt, g.expiresAt, g.extensionSeconds, g.reason ?? null, localDateKey(g.grantedAt), now],
      );
    }
    for (const f of state.focusHistory ?? []) {
      if (!(f.plannedDurationSeconds > 0) || (f.status !== 'completed' && f.status !== 'ended_early')) continue;
      await tx.run(
        `INSERT INTO focus_sessions (id, started_at, ended_at, planned_duration_seconds, completed_duration_seconds, status, local_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId('focus'), f.startedAt, f.endedAt, f.plannedDurationSeconds, Math.max(0, Math.round(f.completedDurationSeconds)), f.status, localDateKey(f.endedAt), now],
      );
    }
  });
  await AsyncStorage.removeItem(LEGACY_SAMPLE_KEY);
  return { imported: true, apps: idMap.size };
}
