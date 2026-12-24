import { useRouter } from 'expo-router';
import { CheckCircle2, Clock, Hourglass, Plus, Settings, ShieldCheck, Target, Timer } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import {
  AugeText,
  EmptyState,
  GlassCard,
  IconButton,
  InfoBanner,
  PrimaryButton,
  SampleDataNotice,
  Screen,
  SectionHeader,
  StatCard,
  UsageProgress,
} from '@/components';
import { AppLimitCard } from '@/features/app-limits/AppLimitCard';
import { MONITORING_AVAILABLE, useLimitViews, useUsageMode } from '@/features/app-limits/useLimits';
import { useFocusStore } from '@/features/focus/focusStore';
import { remainingFocusSeconds } from '@/features/focus/focusTimer';
import { startOfLocalDay } from '@/features/insights/insightsData';
import { useDataStore } from '@/stores/dataStore';
import { useNow } from '@/hooks/useNow';
import { spacing, useTheme } from '@/theme';
import { formatClock, formatDuration, formatDurationLong } from '@/utils/duration';
import { greetingFor } from '@/utils/greeting';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const views = useLimitViews();
  const focusHistory = useDataStore((s) => s.focusHistory);
  const loadDemoApps = useDataStore((s) => s.loadDemoApps);
  const mode = useUsageMode();
  // Without monitoring (and outside sample mode) "on track" can't be known.
  const measuring = mode === 'sample' || MONITORING_AVAILABLE;
  const timer = useFocusStore((s) => s.timer);
  const now = useNow(timer.status === 'running' ? 1000 : 60_000);

  const active = views.filter((v) => !v.isPaused);
  const totalBudget = active.reduce((a, v) => a + v.dailyBudgetSeconds, 0);
  const totalUsed = active.reduce((a, v) => a + Math.min(v.usedSeconds, v.dailyBudgetSeconds), 0);
  const totalRemaining = Math.max(0, totalBudget - totalUsed);
  const reached = active.filter((v) => v.status === 'exhausted' || v.status === 'restricted').length;
  const onTrack = active.filter((v) => v.status === 'active').length;
  const todayStart = startOfLocalDay(now);
  const focusToday = focusHistory.filter((f) => f.status === 'completed' && f.endedAt >= todayStart).length;
  const hasApps = views.length > 0;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AugeText variant="label" color="primaryStrong" style={styles.wordmark}>
            AUGE
          </AugeText>
          <AugeText variant="title">{greetingFor(new Date(now))}.</AugeText>
          <AugeText variant="body" color="textSecondary">
            Make today intentional.
          </AugeText>
        </View>
        <IconButton icon={Settings} label="Settings" onPress={() => router.navigate('/settings')} />
      </View>

      {!MONITORING_AVAILABLE ? (
        <InfoBanner
          icon={Hourglass}
          tone="warning"
          title="Monitoring isn't connected yet"
          message={
            mode === 'sample'
              ? "AUGE can't read real app usage in this version. Numbers below are sample data so you can explore — turn them off in Settings."
              : "AUGE can't read app usage in this version, so used time shows 0. Your limits and focus sessions are saved on this phone."
          }
        />
      ) : null}

      {hasApps ? (
        <>
          <GlassCard tone="accent" size="lg" style={styles.gapTop} accessibilityLabel={`Available today: ${formatDurationLong(totalRemaining)} of ${formatDurationLong(totalBudget)}.${mode === 'sample' ? ' Sample data.' : ''}`}>
            <AugeText variant="caption" color="onPrimary">
              {mode === 'sample' ? 'Available today · sample' : 'Available today'}
            </AugeText>
            <AugeText variant="display" color="onPrimary" testID="home-remaining">
              {formatDuration(totalRemaining)}
            </AugeText>
            <AugeText variant="caption" color="onPrimary" style={styles.subtle}>
              of {formatDuration(totalBudget)} total budget · {formatDuration(totalUsed)} used
            </AugeText>
            <View style={[styles.heroTrack, { backgroundColor: colors.onPrimaryTrack }]}>
              <View style={[styles.heroFill, { width: `${totalBudget ? (totalUsed / totalBudget) * 100 : 0}%`, backgroundColor: colors.onPrimary }]} />
            </View>
          </GlassCard>

          <View style={styles.grid}>
            <StatCard icon={Clock} label="Monitored today" value={formatDuration(views.reduce((a, v) => a + v.usedSeconds, 0))} caption={mode === 'sample' ? 'sample' : measuring ? undefined : 'not recorded yet'} />
            <StatCard icon={ShieldCheck} label="Active limits" value={String(active.length)} caption={reached ? `${reached} reached` : 'none reached'} />
          </View>
          <View style={styles.grid}>
            <StatCard icon={Target} label="Focus sessions today" value={String(focusToday)} />
            <StatCard icon={CheckCircle2} label="Apps on track" value={measuring ? `${onTrack}/${active.length}` : '—'} caption={measuring ? undefined : 'needs usage access'} />
          </View>
        </>
      ) : null}

      {timer.status !== 'idle' ? (
        <GlassCard style={styles.gapTop} onPress={() => router.navigate('/focus')} accessibilityLabel="Focus session in progress. Opens Focus." contentStyle={styles.focusRow}>
          <Timer size={22} color={colors.primary} />
          <View style={styles.flex}>
            <AugeText variant="bodyStrong">{timer.status === 'paused' ? 'Focus paused' : 'Focusing'}</AugeText>
            <AugeText variant="caption" color="textSecondary">
              {formatClock(remainingFocusSeconds(timer, now))} remaining
            </AugeText>
          </View>
        </GlassCard>
      ) : null}

      <SectionHeader title="Your apps" subtitle={hasApps ? 'Tap an app for details' : undefined} actionLabel={hasApps ? 'Manage' : undefined} onAction={() => router.navigate('/limits')} />
      {hasApps ? (
        <View style={styles.stack}>
          {mode === 'sample' ? <SampleDataNotice /> : null}
          {views.map((v) => (
            <AppLimitCard key={v.id} view={v} />
          ))}
        </View>
      ) : (
        <View style={styles.stack}>
          <EmptyState icon={Plus} title="No apps yet" message="Choose the apps that distract you most and give each a daily budget." actionLabel="Add an app" onAction={() => router.push('/modals/add-app')} />
          <PrimaryButton label="Explore with sample apps" variant="ghost" onPress={loadDemoApps} style={styles.center} />
        </View>
      )}

      <SectionHeader title="Focus" />
      <PrimaryButton testID="home-start-focus" label={timer.status === 'idle' ? 'Start Focus Session' : 'Open Focus Session'} icon={Target} size="lg" fullWidth onPress={() => router.navigate('/focus')} />

      {hasApps && measuring ? (
        <>
          <SectionHeader title="Today so far" />
          <GlassCard contentStyle={styles.stack}>
            <AugeText variant="body">
              {onTrack} of {active.length} apps are on track{reached ? `, ${reached} reached ${reached === 1 ? 'its' : 'their'} limit` : ''}.
            </AugeText>
            <UsageProgress value={onTrack} total={Math.max(1, active.length)} tone="success" accessibilityLabel="Apps on track" />
            <AugeText variant="caption" color="textSecondary">
              {mode === 'sample' ? 'Based on sample data until monitoring is connected.' : 'Based on usage recorded on this phone.'}
            </AugeText>
          </GlassCard>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.xl },
  flex: { flex: 1, gap: 2 },
  wordmark: { letterSpacing: 4 },
  gapTop: { marginTop: spacing.md },
  subtle: { opacity: 0.9 },
  heroTrack: { height: 8, borderRadius: 999, marginTop: spacing.lg, overflow: 'hidden' },
  heroFill: { height: '100%', borderRadius: 999 },
  grid: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stack: { gap: spacing.md },
  focusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  center: { alignSelf: 'center' },
});
