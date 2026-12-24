import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon, AugeText, GlassCard, StatusPill, UsageProgress, type ProgressTone } from '@/components';
import { statusPresentation } from '@/services/budgets/budgetEngine';
import { spacing } from '@/theme';
import type { LimitStatus } from '@/types/domain';
import { formatDuration } from '@/utils/duration';

import type { LimitView } from './useLimits';

export function toneForStatus(status: LimitStatus): ProgressTone {
  if (status === 'exhausted' || status === 'restricted') return 'error';
  if (status === 'approaching') return 'warning';
  return 'primary';
}

/** One monitored app: icon, remaining time, progress and status (spec §6.2 App Usage). */
export function AppLimitCard({ view }: { view: LimitView }) {
  const router = useRouter();
  const p = statusPresentation[view.status];
  const remainingText = view.isPaused
    ? 'Limit paused'
    : view.remainingSeconds > 0
      ? `${formatDuration(view.remainingSeconds)} left`
      : 'No time left today';
  return (
    <GlassCard
      testID={`app-card-${view.packageName}`}
      onPress={() => router.push(`/app-details/${view.id}`)}
      accessibilityLabel={`${view.appName}. ${remainingText} of ${formatDuration(view.dailyBudgetSeconds)}. Status ${p.label}. Opens details.`}
      contentStyle={styles.row}>
      <AppIcon name={view.appName} uri={view.iconUri} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AugeText variant="subheading" numberOfLines={1} style={styles.flex}>
            {view.appName}
          </AugeText>
          <StatusPill label={p.label} tone={p.tone} />
        </View>
        <AugeText variant="caption" color="textSecondary">
          {remainingText} · {formatDuration(view.usedSeconds)} of {formatDuration(view.dailyBudgetSeconds)}
        </AugeText>
        <UsageProgress value={view.usedSeconds} total={view.dailyBudgetSeconds} tone={view.isPaused ? 'primary' : toneForStatus(view.status)} height={6} style={styles.bar} />
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  body: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  bar: { marginTop: spacing.xs },
});
