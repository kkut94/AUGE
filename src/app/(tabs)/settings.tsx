import { useRouter } from 'expo-router';
import { Palette, Sparkles, Vibrate } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AugeText, GlassCard, ListRow, Screen, SectionHeader, SegmentedControl, type Segment } from '@/components';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { spacing } from '@/theme';
import type { ThemePreference } from '@/theme/types';

const themeSegments: readonly Segment<ThemePreference>[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Only the Appearance group is live in Phase 1; other groups arrive with their features. */
export default function SettingsScreen() {
  const router = useRouter();
  const themePreference = usePreferencesStore((s) => s.themePreference);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);
  const hapticsEnabled = usePreferencesStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = usePreferencesStore((s) => s.setHapticsEnabled);
  const reduceMotion = usePreferencesStore((s) => s.reduceMotion);
  const setReduceMotion = usePreferencesStore((s) => s.setReduceMotion);

  return (
    <Screen title="Settings" subtitle="Make AUGE yours.">
      <SectionHeader title="Appearance" />
      <GlassCard>
        <View style={styles.themeBlock}>
          <AugeText variant="bodyStrong">Theme</AugeText>
          <AugeText variant="caption" color="textSecondary">
            System follows your phone's light or dark setting.
          </AugeText>
          <SegmentedControl
            accessibilityLabel="Theme"
            segments={themeSegments}
            value={themePreference}
            onChange={setThemePreference}
          />
        </View>
      </GlassCard>
      <GlassCard padded={false} style={styles.gap}>
        <ListRow icon={Vibrate} title="Haptic feedback" subtitle="Subtle vibration on taps" switchValue={hapticsEnabled} onSwitchChange={setHapticsEnabled} divider />
        <ListRow icon={Sparkles} title="Reduce motion" subtitle="Skip decorative animations" switchValue={reduceMotion} onSwitchChange={setReduceMotion} />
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
  themeBlock: { gap: spacing.sm },
  gap: { marginTop: spacing.md },
});
