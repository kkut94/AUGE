import { useLocalSearchParams, useRouter } from 'expo-router';
import { Hourglass, Info } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, AugeText, GlassCard, GradientBackground, InfoBanner, PrimaryButton } from '@/components';
import { ENFORCEMENT_AVAILABLE, useLimitView } from '@/features/app-limits/useLimits';
import { useNow } from '@/hooks/useNow';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { radii, screenPadding, spacing, useTheme } from '@/theme';
import { formatDuration } from '@/utils/duration';
import { nextResetLabel } from '@/utils/greeting';

/**
 * Calm, non-punitive limit-reached screen (spec §10.3). In Phase 6 the native
 * module shows this when a restricted app is opened; until then it is a preview.
 */
export default function LimitReachedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const view = useLimitView(id);
  const emergencyEnabled = usePreferencesStore((s) => s.emergencyAccessEnabled);
  const now = useNow(60_000);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const untilReset = Math.max(0, Math.round((midnight.getTime() - now) / 1000));

  return (
    <GradientBackground>
      <View style={[styles.wrap, { paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.center}>
          <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
            <Hourglass size={40} color={colors.primary} strokeWidth={1.8} />
          </View>
          <AugeText variant="title" align="center" accessibilityRole="header">
            Time’s up for now.
          </AugeText>
          <AugeText variant="body" color="textSecondary" align="center">
            You’ve reached your daily limit{view ? ` for ${view.appName}` : ''}. Nice work noticing — this is a good moment to do something else.
          </AugeText>
        </View>

        {view ? (
          <GlassCard contentStyle={styles.card}>
            <View style={styles.appRow}>
              <AppIcon name={view.appName} uri={view.iconUri} size={44} />
              <AugeText variant="subheading">{view.appName}</AugeText>
            </View>
            <Row label="Daily budget" value={formatDuration(view.dailyBudgetSeconds)} />
            <Row label="Used today" value={formatDuration(view.usedSeconds)} />
            <Row label="Resets" value={nextResetLabel(now)} />
            <Row label="Time until reset" value={formatDuration(untilReset)} />
          </GlassCard>
        ) : null}

        {!ENFORCEMENT_AVAILABLE ? (
          <InfoBanner icon={Info} title="Preview" message="AUGE can't block apps yet. This is the screen you'll see once blocking is available on your phone." />
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton testID="limit-reached-home" label="Return to AUGE" size="lg" fullWidth onPress={() => router.dismissTo('/home')} />
          {emergencyEnabled && view ? (
            <PrimaryButton
              testID="limit-reached-emergency"
              label="I need a few more minutes"
              variant="ghost"
              fullWidth
              onPress={() => router.push({ pathname: '/modals/emergency-access', params: { appId: view.id } })}
            />
          ) : null}
        </View>
      </View>
    </GradientBackground>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AugeText variant="body" color="textSecondary">
        {label}
      </AugeText>
      <AugeText variant="bodyStrong">{value}</AugeText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: screenPadding, gap: spacing.xl, justifyContent: 'space-between' },
  center: { alignItems: 'center', gap: spacing.md },
  badge: { width: 88, height: 88, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  card: { gap: spacing.md },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  actions: { gap: spacing.sm },
});
