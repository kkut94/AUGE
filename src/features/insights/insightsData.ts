import type { BarDatum, HBarDatum } from '@/components/BarChart';
import { sampleUsageFor } from '@/features/sample/sampleUsage';
import type { FocusSessionRecord } from '@/types/domain';

export type InsightsRange = 'today' | 'yesterday' | 'week' | 'month';

export type InsightsInputApp = { id: string; appName: string; packageName: string; dailyBudgetSeconds: number; usedSeconds: number };

export type InsightsResult = {
  totalSeconds: number;
  /** Average per day across the range (equals total for single days). */
  dailyAverageSeconds: number;
  days: number;
  topApp: { name: string; seconds: number } | null;
  focusSessionsCompleted: number;
  /** Share of app-days that stayed within budget, 0..1. */
  adherence: number | null;
  chart: BarDatum[];
  chartKind: 'hourly' | 'daily';
  breakdown: HBarDatum[];
  adherenceBars: HBarDatum[];
};

const DAY_MS = 86_400_000;
const weekday = (d: Date) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]!;
const hourLabel = (h: number) => (h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`);

/** Local midnight for the given time. */
export function startOfLocalDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Build every Insights number from app usage. Today the per-app history comes
 * from the SAMPLE generator; in Phase 3 the same shape is filled from SQLite
 * `usage_records`, so screens don't change.
 */
export function buildInsights(apps: InsightsInputApp[], focus: FocusSessionRecord[], range: InsightsRange, now: number): InsightsResult {
  const currentHour = new Date(now).getHours();
  const todayStart = startOfLocalDay(now);
  const days = range === 'week' ? 7 : range === 'month' ? 30 : 1;

  // Per app: seconds for each day in range, oldest first (last entry = today unless range is 'yesterday').
  const perAppDaily = apps.map((app) => {
    const usage = sampleUsageFor(app.packageName);
    if (range === 'today') return [app.usedSeconds];
    if (range === 'yesterday') return [Math.round(usage.dailyFractions[29]! * app.dailyBudgetSeconds)];
    const past = usage.dailyFractions.slice(30 - (days - 1)).map((f) => Math.round(f * app.dailyBudgetSeconds));
    return [...past, app.usedSeconds];
  });

  const perAppTotal = perAppDaily.map((d) => d.reduce((a, b) => a + b, 0));
  const totalSeconds = perAppTotal.reduce((a, b) => a + b, 0);

  let chart: BarDatum[];
  let chartKind: 'hourly' | 'daily';
  if (range === 'today' || range === 'yesterday') {
    chartKind = 'hourly';
    const lastHour = range === 'today' ? currentHour : 23;
    chart = Array.from({ length: 24 }, (_, h) => {
      let value = 0;
      apps.forEach((app, i) => {
        const share = sampleUsageFor(app.packageName).hourShare;
        if (h > lastHour) return;
        const visibleShare = share.slice(0, lastHour + 1).reduce((a, b) => a + b, 0) || 1;
        value += (perAppDaily[i]![0]! * share[h]!) / visibleShare;
      });
      return { key: `h${h}`, label: `${hourLabel(h)}–${hourLabel((h + 1) % 24)}`, value: Math.round(value), axisLabel: h % 6 === 0 ? hourLabel(h) : '' };
    });
  } else {
    chartKind = 'daily';
    chart = Array.from({ length: days }, (_, i) => {
      const dayStart = todayStart - (days - 1 - i) * DAY_MS;
      const date = new Date(dayStart);
      const value = perAppDaily.reduce((sum, d) => sum + (d[i] ?? 0), 0);
      const label = i === days - 1 ? 'Today' : `${weekday(date)} ${date.getDate()}`;
      const axisLabel = days === 7 ? weekday(date).charAt(0) : i % 7 === 0 || i === days - 1 ? String(date.getDate()) : '';
      return { key: `d${i}`, label, value, axisLabel };
    });
  }

  const breakdown = apps
    .map((app, i) => ({ key: app.id, label: app.appName, value: perAppTotal[i]! }))
    .sort((a, b) => b.value - a.value);

  const adherenceBars = apps.map((app, i) => ({
    key: app.id,
    label: app.appName,
    value: Math.round(perAppTotal[i]! / days),
    reference: app.dailyBudgetSeconds,
  }));

  let within = 0;
  let total = 0;
  apps.forEach((app, i) => {
    for (const d of perAppDaily[i]!) {
      total++;
      if (d <= app.dailyBudgetSeconds) within++;
    }
  });

  const rangeStart = range === 'yesterday' ? todayStart - DAY_MS : todayStart - (days - 1) * DAY_MS;
  const rangeEnd = range === 'yesterday' ? todayStart : now + 1;
  const focusSessionsCompleted = focus.filter((f) => f.status === 'completed' && f.endedAt >= rangeStart && f.endedAt < rangeEnd).length;

  const top = breakdown[0];
  return {
    totalSeconds,
    dailyAverageSeconds: Math.round(totalSeconds / days),
    days,
    topApp: top && top.value > 0 ? { name: top.label, seconds: top.value } : null,
    focusSessionsCompleted,
    adherence: total > 0 ? within / total : null,
    chart,
    chartKind,
    breakdown,
    adherenceBars,
  };
}
