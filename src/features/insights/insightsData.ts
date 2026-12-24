import type { BarDatum, HBarDatum } from '@/components/BarChart';
import type { FocusSessionRecord } from '@/types/domain';
import { DAY_MS, startOfLocalDay } from '@/utils/localDate';

export { startOfLocalDay };

export type InsightsRange = 'today' | 'yesterday' | 'week' | 'month';

/** One app's usage history. Filled from SQLite, or from labelled sample data. */
export type InsightsInputApp = {
  id: string;
  appName: string;
  dailyBudgetSeconds: number;
  /** Seconds per local day for the last 30 days, oldest first; index 29 = today. */
  daily: number[];
  /** Seconds in each local hour (0–23) of today / yesterday. */
  hourlyToday: number[];
  hourlyYesterday: number[];
};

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

const weekday = (d: Date) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]!;
const hourLabel = (h: number) => (h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`);

/** Build every Insights number from per-app usage series. Pure; no sample logic here. */
export function buildInsights(apps: InsightsInputApp[], focus: FocusSessionRecord[], range: InsightsRange, now: number): InsightsResult {
  const todayStart = startOfLocalDay(now);
  const days = range === 'week' ? 7 : range === 'month' ? 30 : 1;

  // Per app: seconds for each day in range, oldest first.
  const perAppDaily = apps.map((app) => {
    if (range === 'today') return [app.daily[29] ?? 0];
    if (range === 'yesterday') return [app.daily[28] ?? 0];
    return app.daily.slice(30 - days).map((v) => v ?? 0);
  });

  const perAppTotal = perAppDaily.map((d) => d.reduce((a, b) => a + b, 0));
  const totalSeconds = perAppTotal.reduce((a, b) => a + b, 0);

  let chart: BarDatum[];
  let chartKind: 'hourly' | 'daily';
  if (range === 'today' || range === 'yesterday') {
    chartKind = 'hourly';
    chart = Array.from({ length: 24 }, (_, h) => {
      const value = apps.reduce((sum, app) => sum + ((range === 'today' ? app.hourlyToday : app.hourlyYesterday)[h] ?? 0), 0);
      return { key: `h${h}`, label: `${hourLabel(h)}–${hourLabel((h + 1) % 24)}`, value: Math.round(value), axisLabel: h % 6 === 0 ? hourLabel(h) : '' };
    });
  } else {
    chartKind = 'daily';
    chart = Array.from({ length: days }, (_, i) => {
      const date = new Date(todayStart);
      date.setDate(date.getDate() - (days - 1 - i));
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

  const rangeStart = range === 'yesterday' ? todayStart - DAY_MS : new Date(todayStart).setDate(new Date(todayStart).getDate() - (days - 1));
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
