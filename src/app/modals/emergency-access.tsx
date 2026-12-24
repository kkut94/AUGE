import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertTriangle, ShieldOff, Timer } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AugeText,
  DurationPicker,
  EmptyState,
  GlassCard,
  InfoBanner,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SectionHeader,
  TextField,
} from '@/components';
import { useLimitView } from '@/features/app-limits/useLimits';
import { startOfLocalDay } from '@/features/insights/insightsData';
import { useSampleStore } from '@/features/sample/sampleStore';
import { useNow } from '@/hooks/useNow';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { spacing, useTheme } from '@/theme';
import { formatDuration } from '@/utils/duration';

const commitmentCopy = {
  flexible: 'Flexible: extensions are granted straight away.',
  balanced: 'Balanced: you’ll be asked to confirm.',
  strict: 'Strict: confirm, then wait a moment before it’s granted.',
} as const;

/**
 * Emergency extension (spec §11). Never erases the original rule; records
 * app, time, duration and optional reason. Commitment mode adds friction.
 */
export default function EmergencyAccessModal() {
  const { appId } = useLocalSearchParams<{ appId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const view = useLimitView(appId);
  const mode = usePreferencesStore((s) => s.commitmentMode);
  const enabled = usePreferencesStore((s) => s.emergencyAccessEnabled);
  const defaultMinutes = usePreferencesStore((s) => s.defaultExtensionMinutes);
  const waitSeconds = usePreferencesStore((s) => s.strictWaitSeconds);
  const grant = useSampleStore((s) => s.grantEmergency);
  const grants = useSampleStore((s) => s.emergencyGrants);

  const [extension, setExtension] = useState(defaultMinutes * 60);
  const [reason, setReason] = useState('');
  const [stage, setStage] = useState<'choose' | 'confirm' | 'waiting'>('choose');
  const [waitStartedAt, setWaitStartedAt] = useState<number | null>(null);
  const now = useNow(stage === 'waiting' ? 250 : 60_000);

  if (!enabled) {
    return (
      <Screen withTabBar={false}>
        <ScreenHeader title="Emergency access" variant="close" />
        <EmptyState icon={ShieldOff} title="Emergency access is off" message="You turned extensions off in Settings → Commitment." />
      </Screen>
    );
  }
  if (!view) {
    return (
      <Screen withTabBar={false}>
        <ScreenHeader title="Emergency access" variant="close" />
        <EmptyState icon={ShieldOff} title="App not found" message="This app is no longer monitored." />
      </Screen>
    );
  }

  const todayCount = grants.filter((g) => g.appId === view.id && g.grantedAt >= startOfLocalDay(now)).length;
  const waitLeft = waitStartedAt ? Math.max(0, waitSeconds - Math.floor((now - waitStartedAt) / 1000)) : waitSeconds;

  const doGrant = () => {
    grant(view.id, extension, reason, Date.now());
    router.dismissTo(`/app-details/${view.id}`);
  };

  const onPrimary = () => {
    if (extension <= 0) return;
    if (mode === 'flexible') return doGrant();
    if (stage === 'choose') return setStage('confirm');
    if (stage === 'confirm' && mode === 'strict') {
      setWaitStartedAt(Date.now());
      return setStage('waiting');
    }
    if (stage === 'confirm' || (stage === 'waiting' && waitLeft === 0)) return doGrant();
  };

  const primaryLabel =
    stage === 'choose'
      ? `Get ${formatDuration(extension)} more`
      : stage === 'confirm'
        ? mode === 'strict'
          ? 'Yes, start the wait'
          : `Yes, give me ${formatDuration(extension)}`
        : waitLeft > 0
          ? `Wait ${waitLeft}s…`
          : `Grant ${formatDuration(extension)}`;

  return (
    <Screen withTabBar={false}>
      <ScreenHeader title="Emergency access" subtitle={view.appName} variant="close" />
      <InfoBanner icon={AlertTriangle} title="For genuine needs" message={commitmentCopy[mode]} />

      {stage === 'choose' ? (
        <>
          <SectionHeader title="How much extra time?" />
          <GlassCard>
            <DurationPicker testIDPrefix="extension" presets={[5 * 60, 10 * 60, 15 * 60]} valueSeconds={extension} onChange={setExtension} />
          </GlassCard>
          <SectionHeader title="Reason" subtitle="Optional — only stored on this phone" />
          <View style={styles.row}>
            <TextField testID="emergency-reason" placeholder="e.g. Replying to a group project" value={reason} onChangeText={setReason} maxLength={120} />
          </View>
        </>
      ) : (
        <GlassCard style={styles.gapTop} contentStyle={styles.confirm}>
          <Timer size={28} color={colors.primary} />
          <AugeText variant="subheading" align="center">
            {stage === 'waiting' ? 'Take a breath' : `Unlock ${view.appName} for ${formatDuration(extension)}?`}
          </AugeText>
          <AugeText variant="body" color="textSecondary" align="center">
            {stage === 'waiting'
              ? 'Strict mode adds a short pause so the choice is deliberate.'
              : 'Your daily budget stays the same — this is a one-time extension.'}
          </AugeText>
        </GlassCard>
      )}

      <View style={styles.actions}>
        <PrimaryButton testID="emergency-primary" label={primaryLabel} size="lg" fullWidth disabled={extension <= 0 || (stage === 'waiting' && waitLeft > 0)} onPress={onPrimary} />
        <PrimaryButton label="Never mind" variant="ghost" fullWidth onPress={() => router.back()} />
        <AugeText variant="caption" color="textSecondary" align="center">
          {todayCount === 0 ? 'No extensions used for this app today.' : `${todayCount} extension${todayCount === 1 ? '' : 's'} used for this app today.`}
        </AugeText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  gapTop: { marginTop: spacing.xl },
  confirm: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  actions: { gap: spacing.sm, marginTop: spacing.xxl },
});
