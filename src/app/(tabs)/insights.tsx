import { useRouter } from 'expo-router';
import { BarChart3, CheckCircle2, Clock, Target, TrendingUp } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  BarChart,
  EmptyState,
  GlassCard,
  HorizontalBars,
  ListRow,
  SampleDataNotice,
  Screen,
  SectionHeader,
  SegmentedControl,
  StatCard,
} from '@/components';
import { useLimitViews } from '@/features/app-limits/useLimits';
import { buildInsights, type InsightsRange } from '@/features/insights/insightsData';
import { useSampleStore } from '@/features/sample/sampleStore';
import { useNow } from '@/hooks/useNow';
import { spacing } from '@/theme';
import { formatDuration } from '@/utils/duration';

const ranges = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: '7 days' },
  { value: 'month', label: '30 days' },
] as const;

export default function InsightsScreen() {
  const router = useRouter();
  const [range, setRange] = useState<InsightsRange>('today');
  const [showTable, setShowTable] = useState(false);
  const views = useLimitViews();
  const focus = useSampleStore((s) => s.focusHistory);
  const now = useNow(60_000);
  const data = useMemo(() => buildInsights(views, focus, range, now), [views, focus, range, now]);
  const multiDay = data.days > 1;

  return (
    <Screen title="Insights" subtitle="Understand your digital habits.">
      <SegmentedControl accessibilityLabel="Time range" segments={ranges} value={range} onChange={setRange} />

      {views.length === 0 ? (
        <View style={styles.gapTop}>
          <EmptyState icon={BarChart3} title="Nothing to show yet" message="Insights appear once you have at least one monitored app." actionLabel="Add an app" onAction={() => router.push('/modals/add-app')} />
        </View>
      ) : (
        <>
          <View style={styles.gapTop}>
            <SampleDataNotice message="Sample data — charts will use your recorded usage once monitoring is connected. Focus sessions are real." />
          </View>
          <View style={styles.grid}>
            <StatCard icon={Clock} label={multiDay ? 'Total monitored' : 'Monitored usage'} value={formatDuration(data.totalSeconds)} />
            <StatCard icon={TrendingUp} label={multiDay ? 'Daily average' : 'Most used'} value={multiDay ? formatDuration(data.dailyAverageSeconds) : (data.topApp?.name ?? '—')} caption={!multiDay && data.topApp ? formatDuration(data.topApp.seconds) : undefined} />
          </View>
          <View style={styles.grid}>
            <StatCard icon={Target} label="Focus sessions completed" value={String(data.focusSessionsCompleted)} />
            <StatCard icon={CheckCircle2} label="Within budget" value={data.adherence === null ? '—' : `${Math.round(data.adherence * 100)}%`} caption={multiDay ? 'of app-days' : 'of apps'} />
          </View>

          <SectionHeader title={data.chartKind === 'hourly' ? 'Usage by hour' : 'Usage by day'} />
          <GlassCard>
            <BarChart data={data.chart} accessibilityLabel={data.chartKind === 'hourly' ? 'Monitored usage by hour' : 'Monitored usage by day'} />
          </GlassCard>

          <SectionHeader title="By app" subtitle={multiDay ? `Total over ${data.days} days` : undefined} />
          <GlassCard>
            <HorizontalBars data={data.breakdown} />
          </GlassCard>

          <SectionHeader title="Budget adherence" subtitle={multiDay ? 'Average per day vs. allowance' : 'Usage vs. allowance'} />
          <GlassCard>
            <HorizontalBars data={data.adherenceBars} showReference />
          </GlassCard>

          <View style={styles.gapTop}>
            <GlassCard padded={false}>
              <ListRow title={showTable ? 'Hide numbers' : 'Show numbers as a list'} subtitle="Every chart value as text" onPress={() => setShowTable((v) => !v)} />
              {showTable
                ? data.chart
                    .filter((d) => d.value > 0)
                    .map((d) => <ListRow key={d.key} title={d.label} trailing={formatDuration(d.value)} />)
                : null}
            </GlassCard>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gapTop: { marginTop: spacing.md },
  grid: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
});
