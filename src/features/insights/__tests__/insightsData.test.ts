import { buildInsights } from '../insightsData';

const NOW = new Date(2026, 11, 23, 15, 30).getTime(); // 3:30 pm local
const apps = [
  { id: 'a', appName: 'Alpha', packageName: 'com.example.alpha', dailyBudgetSeconds: 3600, usedSeconds: 1800 },
  { id: 'b', appName: 'Beta', packageName: 'com.example.beta', dailyBudgetSeconds: 1800, usedSeconds: 2000 },
];
const focus = [
  { id: 'f1', startedAt: NOW - 3_600_000, endedAt: NOW - 2_100_000, plannedDurationSeconds: 1500, completedDurationSeconds: 1500, status: 'completed' as const },
  { id: 'f2', startedAt: NOW - 1_000_000, endedAt: NOW - 900_000, plannedDurationSeconds: 1500, completedDurationSeconds: 100, status: 'ended_early' as const },
];

describe('buildInsights', () => {
  it('today: totals equal the sum of app usage and the hourly chart adds up', () => {
    const r = buildInsights(apps, focus, 'today', NOW);
    expect(r.totalSeconds).toBe(3800);
    expect(r.chartKind).toBe('hourly');
    expect(r.chart).toHaveLength(24);
    const chartSum = r.chart.reduce((a, b) => a + b.value, 0);
    expect(Math.abs(chartSum - 3800)).toBeLessThanOrEqual(24); // rounding per bar
    // No usage is shown for hours that haven't happened yet.
    expect(r.chart.slice(16).every((b) => b.value === 0)).toBe(true);
  });

  it('only counts completed focus sessions', () => {
    expect(buildInsights(apps, focus, 'today', NOW).focusSessionsCompleted).toBe(1);
  });

  it('week: 7 daily bars ending today, average = total / 7', () => {
    const r = buildInsights(apps, focus, 'week', NOW);
    expect(r.chart).toHaveLength(7);
    expect(r.chart[6]!.label).toBe('Today');
    expect(r.dailyAverageSeconds).toBe(Math.round(r.totalSeconds / 7));
  });

  it('breakdown is sorted most-used first and adherence is a fraction', () => {
    const r = buildInsights(apps, [], 'month', NOW);
    expect(r.breakdown[0]!.value).toBeGreaterThanOrEqual(r.breakdown[1]!.value);
    expect(r.adherence).toBeGreaterThanOrEqual(0);
    expect(r.adherence).toBeLessThanOrEqual(1);
  });

  it('handles no apps without inventing numbers', () => {
    const r = buildInsights([], [], 'week', NOW);
    expect(r.totalSeconds).toBe(0);
    expect(r.topApp).toBeNull();
    expect(r.adherence).toBeNull();
  });
});
