import { buildInsights, type InsightsInputApp } from '../insightsData';

const NOW = new Date(2026, 11, 23, 15, 30).getTime(); // 3:30 pm local
const hours = (map: Record<number, number>) => Array.from({ length: 24 }, (_, h) => map[h] ?? 0);
const series = (today: number, yesterday: number, older = 600): number[] => [...Array.from({ length: 28 }, () => older), yesterday, today];

const apps: InsightsInputApp[] = [
  { id: 'a', appName: 'Alpha', dailyBudgetSeconds: 3600, daily: series(1800, 1200), hourlyToday: hours({ 9: 600, 14: 1200 }), hourlyYesterday: hours({ 20: 1200 }) },
  { id: 'b', appName: 'Beta', dailyBudgetSeconds: 1800, daily: series(2000, 300), hourlyToday: hours({ 15: 2000 }), hourlyYesterday: hours({ 8: 300 }) },
];
const focus = [
  { id: 'f1', startedAt: NOW - 3_600_000, endedAt: NOW - 2_100_000, plannedDurationSeconds: 1500, completedDurationSeconds: 1500, status: 'completed' as const },
  { id: 'f2', startedAt: NOW - 1_000_000, endedAt: NOW - 900_000, plannedDurationSeconds: 1500, completedDurationSeconds: 100, status: 'ended_early' as const },
];

describe('buildInsights', () => {
  it('today: totals equal the sum of app usage and the hourly chart matches exactly', () => {
    const r = buildInsights(apps, focus, 'today', NOW);
    expect(r.totalSeconds).toBe(3800);
    expect(r.chartKind).toBe('hourly');
    expect(r.chart).toHaveLength(24);
    expect(r.chart.reduce((a, b) => a + b.value, 0)).toBe(3800);
    expect(r.chart[14]!.value).toBe(1200);
    expect(r.topApp).toEqual({ name: 'Beta', seconds: 2000 });
  });

  it('yesterday uses yesterday’s numbers only', () => {
    const r = buildInsights(apps, focus, 'yesterday', NOW);
    expect(r.totalSeconds).toBe(1500);
    expect(r.chart[20]!.value).toBe(1200);
    expect(r.focusSessionsCompleted).toBe(0);
  });

  it('only counts completed focus sessions', () => {
    expect(buildInsights(apps, focus, 'today', NOW).focusSessionsCompleted).toBe(1);
  });

  it('week: 7 daily bars ending today, average = total / 7', () => {
    const r = buildInsights(apps, focus, 'week', NOW);
    expect(r.chart).toHaveLength(7);
    expect(r.chart[6]!.label).toBe('Today');
    expect(r.chart[6]!.value).toBe(3800);
    expect(r.totalSeconds).toBe(3800 + 1500 + 5 * 1200);
    expect(r.dailyAverageSeconds).toBe(Math.round(r.totalSeconds / 7));
  });

  it('adherence = share of app-days within budget', () => {
    // Beta is over budget today only (2000 > 1800): 59 of 60 app-days within.
    const r = buildInsights(apps, [], 'month', NOW);
    expect(r.adherence).toBeCloseTo(59 / 60);
    expect(r.breakdown[0]!.value).toBeGreaterThanOrEqual(r.breakdown[1]!.value);
  });

  it('handles no apps without inventing numbers', () => {
    const r = buildInsights([], [], 'week', NOW);
    expect(r.totalSeconds).toBe(0);
    expect(r.topApp).toBeNull();
    expect(r.adherence).toBeNull();
  });
});
