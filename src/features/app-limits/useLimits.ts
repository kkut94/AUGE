import { useMemo } from 'react';

import { useNow } from '@/hooks/useNow';
import { deriveLimitStatus, remainingSeconds } from '@/services/budgets/budgetEngine';
import { sampleUsedSeconds, useSampleStore, type SampleAppEntry } from '@/features/sample/sampleStore';
import type { LimitStatus } from '@/types/domain';

/**
 * The single read path screens use for app limits. Today it is backed by
 * SAMPLE data; Phase 3 points it at SQLite and Phase 5 at real usage.
 */
export const DATA_SOURCE = 'sample' as const;
/** Phase 2: no native monitoring/enforcement yet. Never fake these as true. */
export const MONITORING_AVAILABLE = false;
export const ENFORCEMENT_AVAILABLE = false;

export type LimitView = SampleAppEntry & {
  usedSeconds: number;
  remainingSeconds: number;
  status: LimitStatus;
  emergencyExpiresAt: number | null;
};

export function useLimitViews(): LimitView[] {
  const apps = useSampleStore((s) => s.apps);
  const grants = useSampleStore((s) => s.emergencyGrants);
  const now = useNow(30_000);
  return useMemo(
    () =>
      apps.map((app) => {
        const used = sampleUsedSeconds(app);
        const latest = grants.filter((g) => g.appId === app.id).reduce<number | null>((max, g) => (max === null || g.expiresAt > max ? g.expiresAt : max), null);
        return {
          ...app,
          usedSeconds: used,
          remainingSeconds: remainingSeconds(app.dailyBudgetSeconds, used),
          emergencyExpiresAt: latest,
          // Sample numbers stand in for monitoring so the UI states can be reviewed.
          status: deriveLimitStatus({
            dailyBudgetSeconds: app.dailyBudgetSeconds,
            usedSeconds: used,
            warningThresholdSeconds: app.warningThresholdSeconds,
            isPaused: app.isPaused,
            emergencyExpiresAt: latest,
            now,
            monitoringAvailable: true,
            enforcementAvailable: ENFORCEMENT_AVAILABLE,
            enforcementEnabled: app.enforcementEnabled,
          }),
        };
      }),
    [apps, grants, now],
  );
}

export function useLimitView(id: string | undefined): LimitView | undefined {
  const views = useLimitViews();
  return views.find((v) => v.id === id);
}
