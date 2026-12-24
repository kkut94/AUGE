import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, Pause, Pencil, Play, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AugeText,
  BarChart,
  ConfirmButton,
  EmptyState,
  GlassCard,
  ListRow,
  PrimaryButton,
  ProgressRing,
  Screen,
  ScreenHeader,
  SectionHeader,
  StatusPill,
} from '@/components';
import { UsageSourceNotice } from '@/features/app-limits/UsageSourceNotice';
import { ENFORCEMENT_AVAILABLE, MONITORING_AVAILABLE, useLimitView, useUsageMode, useUsageSeries } from '@/features/app-limits/useLimits';
import { buildInsights } from '@/features/insights/insightsData';
import { useNow } from '@/hooks/useNow';
import { useDataStore } from '@/stores/dataStore';
import { statusPresentation } from '@/services/budgets/budgetEngine';
import { spacing } from '@/theme';
import { formatDuration, progressFraction } from '@/utils/duration';

export default function AppDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const view = useLimitView(id);
  const series = useUsageSeries().find((s) => s.id === id);
  const updateLimit = useDataStore((s) => s.updateLimit);
  const removeApp = useDataStore((s) => s.removeApp);

  const now = useNow(60_000);
  const mode = useUsageMode();
  const week = useMemo(() => (series ? buildInsights([series], [], 'week', now) : null), [series, now]);

  if (!view || !week) {
    return (
      <Screen withTabBar={false}>
        <ScreenHeader title="App not found" />
        <EmptyState icon={Smartphone} title="This app isn't monitored" message="It may have been removed." actionLabel="Back to limits" onAction={() => router.replace('/limits')} />
      </Screen>
    );
  }

  const p = statusPresentation[view.status];
  const fraction = progressFraction(view.usedSeconds, view.dailyBudgetSeconds);

  return (
    <Screen withTabBar={false}>
      <ScreenHeader title={view.appName} subtitle={view.packageName} />

      <GlassCard size="lg" contentStyle={styles.hero}>
        <AppIcon name={view.appName} uri={view.iconUri} size={56} />
        <ProgressRing progress={fraction} size={190} accessibilityLabel={`${Math.round(fraction * 100)} percent of daily allowance used`}>
          <AugeText variant="display" testID="details-remaining">
            {formatDuration(view.remainingSeconds)}
          </AugeText>
          <AugeText variant="caption" color="textSecondary">
            left today
          </AugeText>
        </ProgressRing>
        <StatusPill label={p.label} tone={p.tone} />
        <View style={styles.statRow}>
          <Stat label="Allowance" value={formatDuration(view.dailyBudgetSeconds)} />
          <Stat label="Used" value={formatDuration(view.usedSeconds)} />
          <Stat label="Remaining" value={formatDuration(view.remainingSeconds)} />
        </View>
      </GlassCard>
      <View style={styles.gapTop}>
        <UsageSourceNotice />
      </View>

      {/* An empty chart would look broken; the notice above explains why there's no history yet. */}
      {mode === 'sample' || MONITORING_AVAILABLE || week.totalSeconds > 0 ? (
        <>
          <SectionHeader title="Last 7 days" />
          <GlassCard>
            <BarChart data={week.chart} referenceValue={view.dailyBudgetSeconds} referenceLabel="budget" accessibilityLabel={`Daily usage of ${view.appName} for the last 7 days`} />
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title="Settings" />
      <GlassCard padded={false}>
        <ListRow icon={Bell} title="Warning" subtitle={view.warningThresholdSeconds ? `${formatDuration(view.warningThresholdSeconds)} before time runs out` : 'Off'} divider />
        <ListRow
          icon={ENFORCEMENT_AVAILABLE ? ShieldCheck : ShieldAlert}
          title="When time is up"
          subtitle={
            !view.enforcementEnabled
              ? 'Show a reminder only'
              : ENFORCEMENT_AVAILABLE
                ? 'Restrict the app'
                : 'Restriction requested — not available in this version yet'
          }
        />
      </GlassCard>

      <View style={styles.actions}>
        <PrimaryButton testID="details-edit" label="Edit limit" icon={Pencil} fullWidth onPress={() => router.push({ pathname: '/modals/edit-limit', params: { appId: view.id } })} />
        <PrimaryButton
          testID="details-pause"
          label={view.isPaused ? 'Resume limit' : 'Pause limit'}
          icon={view.isPaused ? Play : Pause}
          variant="secondary"
          fullWidth
          onPress={() => void updateLimit(view.id, { isPaused: !view.isPaused })}
        />
        <PrimaryButton label="Preview limit-reached screen" variant="ghost" fullWidth onPress={() => router.push(`/limit-reached/${view.id}`)} />
        <ConfirmButton
          testID="details-delete"
          label="Remove app"
          confirmLabel="Tap again to remove"
          fullWidth
          onConfirm={async () => {
            await removeApp(view.id);
            router.back();
          }}
        />
        <AugeText variant="caption" color="textSecondary" align="center">
          Removing stops monitoring this app. Past usage history is kept.
        </AugeText>
      </View>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AugeText variant="subheading">{value}</AugeText>
      <AugeText variant="caption" color="textSecondary">
        {label}
      </AugeText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xl },
  statRow: { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-around' },
  stat: { alignItems: 'center', gap: 2 },
  gapTop: { marginTop: spacing.md },
  actions: { gap: spacing.md, marginTop: spacing.xxl },
});
