import { useMemo } from 'react';

import type { InsightsInputApp } from '@/features/insights/insightsData';
import { sampleUsageFor } from '@/features/sample/sampleUsage';
import { useNow } from '@/hooks/useNow';
import { deriveLimitStatus, remainingSeconds } from '@/services/budgets/budgetEngine';
import type { AppEntry } from '@/services/database/repositories/appsRepository';
import { useDataStore } from '@/stores/dataStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import type { LimitStatus } from '@/types/domain';
import { lastLocalDateKeys, localDateKey } from '@/utils/localDate';

/**
 * The single read path screens use for limits and usage.
 *
 * - `recorded`: usage from SQLite `usage_records`. Until Phase 5 nothing
 *   writes there, so used time is honestly 0 and the status says why.
 * - `sample`: labelled sample usage, only when the user turns it on.
 */
export type UsageMode = 'recorded' | 'sample';

/** No native monitoring/enforcement yet. Never fake these as true. */
export const MONITORING_AVAILABLE = false;
export const ENFORCEMENT_AVAILABLE = false;

export function useUsageMode(): UsageMode {
  return usePreferencesStore((s) => (s.showSampleUsage ? 'sample' : 'recorded'));
}

export type LimitView = AppEntry & {
  usedSeconds: number;
  remainingSeconds: number;
  status: LimitStatus;
  emergencyExpiresAt: number | null;
};

/** Sample "used today": derived, never stored, never presented as real. */
export function sampleUsedSeconds(app: Pick<AppEntry, 'packageName' | 'dailyBudgetSeconds'>): number {
  return Math.round(sampleUsageFor(app.packageName).todayFraction * app.dailyBudgetSeconds);
}

export function useLimitViews(): LimitView[] {
  const apps = useDataStore((s) => s.apps);
  const grants = useDataStore((s) => s.emergencyGrants);
  const usageDaily = useDataStore((s) => s.usageDaily);
  const mode = useUsageMode();
  const now = useNow(30_000);
  const today = localDateKey(now);

  return useMemo(() => {
    const recordedToday = new Map<string, number>();
    for (const r of usageDaily) if (r.localDate === today) recordedToday.set(r.appId, r.seconds);

    return apps.map((app) => {
      const used = mode === 'sample' ? sampleUsedSeconds(app) : (recordedToday.get(app.id) ?? 0);
      const latest = grants
        .filter((g) => g.appId === app.id)
        .reduce<number | null>((max, g) => (max === null || g.expiresAt > max ? g.expiresAt : max), null);
      return {
        ...app,
        usedSeconds: used,
        remainingSeconds: remainingSeconds(app.dailyBudgetSeconds, used),
        emergencyExpiresAt: latest,
        status: deriveLimitStatus({
          dailyBudgetSeconds: app.dailyBudgetSeconds,
          usedSeconds: used,
          warningThresholdSeconds: app.warningThresholdSeconds,
          isPaused: app.isPaused,
          emergencyExpiresAt: latest,
          now,
          // Sample mode stands in for monitoring so every state can be previewed.
          monitoringAvailable: mode === 'sample' || MONITORING_AVAILABLE,
          enforcementAvailable: ENFORCEMENT_AVAILABLE,
          enforcementEnabled: app.enforcementEnabled,
        }),
      };
    });
  }, [apps, grants, usageDaily, mode, now, today]);
}

export function useLimitView(id: string | undefined): LimitView | undefined {
  return useLimitViews().find((v) => v.id === id);
}

const zeros = () => Array.from({ length: 24 }, () => 0);

/** Per-app usage series for Insights and charts, in the current usage mode. */
export function useUsageSeries(): InsightsInputApp[] {
  const views = useLimitViews();
  const usageDaily = useDataStore((s) => s.usageDaily);
  const hourlyToday = useDataStore((s) => s.hourlyToday);
  const hourlyYesterday = useDataStore((s) => s.hourlyYesterday);
  const mode = useUsageMode();
  const now = useNow(60_000);

  return useMemo(() => {
    const keys = lastLocalDateKeys(now, 30);
    const currentHour = new Date(now).getHours();
    if (mode === 'sample') {
      return views.map((v) => {
        const s = sampleUsageFor(v.packageName);
        const daily = [...s.dailyFractions.slice(1).map((f) => Math.round(f * v.dailyBudgetSeconds)), v.usedSeconds];
        const spread = (total: number, lastHour: number) => {
          const visible = s.hourShare.slice(0, lastHour + 1).reduce((a, b) => a + b, 0) || 1;
          return s.hourShare.map((share, h) => (h > lastHour ? 0 : Math.round((total * share) / visible)));
        };
        return { id: v.id, appName: v.appName, dailyBudgetSeconds: v.dailyBudgetSeconds, daily, hourlyToday: spread(v.usedSeconds, currentHour), hourlyYesterday: spread(daily[28]!, 23) };
      });
    }
    const byKey = new Map<string, number>();
    for (const r of usageDaily) byKey.set(`${r.appId}|${r.localDate}`, r.seconds);
    return views.map((v) => ({
      id: v.id,
      appName: v.appName,
      dailyBudgetSeconds: v.dailyBudgetSeconds,
      daily: keys.map((k) => byKey.get(`${v.id}|${k}`) ?? 0),
      hourlyToday: hourlyToday[v.id] ?? zeros(),
      hourlyYesterday: hourlyYesterday[v.id] ?? zeros(),
    }));
  }, [views, usageDaily, hourlyToday, hourlyYesterday, mode, now]);
}
