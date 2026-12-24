import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  FlaskConical,
  Bell,
  BellRing,
  CalendarClock,
  Database,
  Download,
  Eye,
  FileText,
  Hourglass,
  Info,
  Palette,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Vibrate,
  Zap,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AugeText, Chip, ChipRow, GlassCard, ListRow, Screen, SectionHeader, SegmentedControl, StatusPill, type Segment } from '@/components';
import { ENFORCEMENT_AVAILABLE, MONITORING_AVAILABLE } from '@/features/app-limits/useLimits';
import { useDataStore } from '@/stores/dataStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { spacing } from '@/theme';
import type { ThemePreference } from '@/theme/types';
import type { CommitmentMode } from '@/types/domain';

const themeSegments: readonly Segment<ThemePreference>[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const commitmentSegments: readonly Segment<CommitmentMode>[] = [
  { value: 'flexible', label: 'Flexible' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'strict', label: 'Strict' },
];
const commitmentHelp: Record<CommitmentMode, string> = {
  flexible: 'Extensions are available straight away.',
  balanced: 'Extensions need an extra confirmation.',
  strict: 'Extensions need a confirmation and a short waiting period.',
};

export default function SettingsScreen() {
  const router = useRouter();
  const p = usePreferencesStore();
  const deleteAllData = useDataStore((s) => s.deleteAllData);
  const [resetArmed, setResetArmed] = useState(false);
  const [deleteState, setDeleteState] = useState<'idle' | 'deleting' | 'done' | 'failed'>('idle');
  // A second tap must follow soon after the first, or the action disarms.
  useEffect(() => {
    if (!resetArmed) return;
    const t = setTimeout(() => setResetArmed(false), 4000);
    return () => clearTimeout(t);
  }, [resetArmed]);
  const version = Constants.expoConfig?.version ?? '—';

  return (
    <Screen title="Settings" subtitle="Make AUGE yours.">
      <SectionHeader title="Appearance" />
      <GlassCard>
        <View style={styles.block}>
          <AugeText variant="bodyStrong">Theme</AugeText>
          <AugeText variant="caption" color="textSecondary">
            System follows your phone’s light or dark setting.
          </AugeText>
          <SegmentedControl accessibilityLabel="Theme" segments={themeSegments} value={p.themePreference} onChange={p.setThemePreference} />
        </View>
      </GlassCard>
      <GlassCard padded={false} style={styles.gap}>
        <ListRow icon={Vibrate} title="Haptic feedback" subtitle="Subtle vibration on taps" switchValue={p.hapticsEnabled} onSwitchChange={p.setHapticsEnabled} divider />
        <ListRow icon={Sparkles} title="Reduce motion" subtitle="Skip decorative animations" switchValue={p.reduceMotion} onSwitchChange={p.setReduceMotion} />
      </GlassCard>

      <SectionHeader title="Notifications" subtitle="Your choices are saved; notifications start in the next update" />
      <GlassCard padded={false}>
        <ListRow icon={Bell} title="Usage warnings" switchValue={p.notifications.usageWarnings} onSwitchChange={(v) => p.setNotification('usageWarnings', v)} divider />
        <ListRow icon={BellRing} title="Limit reached" switchValue={p.notifications.limitReached} onSwitchChange={(v) => p.setNotification('limitReached', v)} divider />
        <ListRow icon={Target} title="Focus reminders" switchValue={p.notifications.focusReminders} onSwitchChange={(v) => p.setNotification('focusReminders', v)} divider />
        <ListRow icon={FileText} title="Daily summary" switchValue={p.notifications.dailySummary} onSwitchChange={(v) => p.setNotification('dailySummary', v)} divider />
        <ListRow icon={CalendarClock} title="Schedule reminders" switchValue={p.notifications.scheduleReminders} onSwitchChange={(v) => p.setNotification('scheduleReminders', v)} />
      </GlassCard>

      <SectionHeader title="Usage & permissions" subtitle="What AUGE can and can't do on this phone" />
      <GlassCard padded={false}>
        <ListRow icon={Hourglass} title="Usage access" subtitle="Needed to measure app time" trailing={<StatusPill label="Not connected" tone="warning" />} divider />
        <ListRow icon={Bell} title="Notification permission" subtitle="Asked when notifications launch" trailing={<StatusPill label="Not requested" tone="paused" />} divider />
        <ListRow icon={Eye} title="Usage monitoring" subtitle="Reads real app usage" trailing={<StatusPill label={MONITORING_AVAILABLE ? 'Active' : 'Not available yet'} tone={MONITORING_AVAILABLE ? 'success' : 'warning'} />} divider />
        <ListRow
          icon={ENFORCEMENT_AVAILABLE ? ShieldCheck : ShieldAlert}
          title="App blocking"
          subtitle="Stops an app when its time is up"
          trailing={<StatusPill label={ENFORCEMENT_AVAILABLE ? 'Supported' : 'Not available yet'} tone={ENFORCEMENT_AVAILABLE ? 'success' : 'warning'} />}
        />
      </GlassCard>

      <SectionHeader title="Commitment" />
      <GlassCard>
        <View style={styles.block}>
          <SegmentedControl accessibilityLabel="Commitment level" segments={commitmentSegments} value={p.commitmentMode} onChange={p.setCommitmentMode} />
          <AugeText variant="caption" color="textSecondary">
            {commitmentHelp[p.commitmentMode]}
          </AugeText>
        </View>
      </GlassCard>
      <GlassCard padded={false} style={styles.gap}>
        <ListRow icon={Zap} title="Emergency access" subtitle="Allow short extensions when a limit is reached" switchValue={p.emergencyAccessEnabled} onSwitchChange={p.setEmergencyAccessEnabled} />
      </GlassCard>
      {p.emergencyAccessEnabled ? (
        <GlassCard style={styles.gap}>
          <View style={styles.block}>
            <AugeText variant="bodyStrong">Default extension</AugeText>
            <ChipRow>
              {[5, 10, 15].map((m) => (
                <Chip key={m} label={`${m} min`} selected={p.defaultExtensionMinutes === m} onPress={() => p.setDefaultExtensionMinutes(m)} />
              ))}
            </ChipRow>
          </View>
        </GlassCard>
      ) : null}

      <SectionHeader title="Data & privacy" />
      <GlassCard padded={false}>
        <ListRow icon={Database} title="Stored on this phone" subtitle="AUGE keeps your data on your device. Nothing is uploaded." divider />
        <ListRow
          icon={FlaskConical}
          title="Show sample usage"
          subtitle="Preview screens with clearly labelled made-up numbers until monitoring is connected"
          switchValue={p.showSampleUsage}
          onSwitchChange={p.setShowSampleUsage}
          divider
        />
        <ListRow icon={Download} title="Export data" subtitle="Coming in a later update" divider />
        <ListRow icon={RotateCcw} title="Replay onboarding" subtitle="Walk through setup again" onPress={() => { p.resetOnboarding(); router.push('/onboarding'); }} divider />
        <ListRow
          icon={Trash2}
          testID="settings-delete-all"
          title={resetArmed ? 'Tap again to delete everything' : 'Delete all AUGE data'}
          subtitle={
            deleteState === 'done'
              ? 'Done — all apps, limits, usage and sessions were deleted'
              : deleteState === 'failed'
                ? 'Couldn’t delete. Nothing was changed — try again'
                : 'Removes apps, limits, usage history, extensions and focus sessions from this phone'
          }
          destructive
          onPress={async () => {
            if (deleteState === 'deleting') return;
            if (!resetArmed) {
              setResetArmed(true);
              return;
            }
            setResetArmed(false);
            setDeleteState('deleting');
            try {
              await deleteAllData();
              p.setShowSampleUsage(false);
              setDeleteState('done');
            } catch {
              setDeleteState('failed');
            }
          }}
        />
      </GlassCard>

      <SectionHeader title="About" />
      <GlassCard padded={false}>
        <ListRow icon={Info} title="AUGE" subtitle="Keep an eye on your time." trailing={`v${version}`} divider />
        <ListRow icon={FileText} title="Build" subtitle={__DEV__ ? 'Development' : 'Release'} trailing="Phase 3 preview" />
      </GlassCard>

      {__DEV__ ? (
        <>
          <SectionHeader title="Developer" subtitle="Visible in development builds only" />
          <GlassCard padded={false}>
            <ListRow icon={Palette} title="Design system" subtitle="Preview every AUGE component" onPress={() => router.push('/design-system')} />
          </GlassCard>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
  gap: { marginTop: spacing.md },
});
