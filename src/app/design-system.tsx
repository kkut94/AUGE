import { useRouter } from 'expo-router';
import { ArrowLeft, Clock, Inbox, Play, ShieldCheck, Target, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AugeText,
  EmptyState,
  GlassCard,
  ListRow,
  PrimaryButton,
  ProgressRing,
  SampleDataNotice,
  Screen,
  SectionHeader,
  SegmentedControl,
  StatCard,
  StatusPill,
  UsageProgress,
} from '@/components';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { radii, spacing, useTheme, type ColorTokens, type TextVariant } from '@/theme';
import type { ThemePreference } from '@/theme/types';
import { formatClock } from '@/utils/duration';

const variants: TextVariant[] = ['display', 'title', 'heading', 'subheading', 'body', 'bodyStrong', 'caption', 'label'];
const swatches: (keyof ColorTokens)[] = ['background', 'backgroundSecondary', 'primary', 'secondary', 'card', 'text', 'textSecondary', 'textMuted', 'success', 'warning', 'error', 'divider'];

/**
 * Living catalogue of the AUGE design system (Phase 1 deliverable).
 * Every component here is the real component used by screens.
 */
export default function DesignSystemScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const themePreference = usePreferencesStore((s) => s.themePreference);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);
  const [loading, setLoading] = useState(false);
  const [ring, setRing] = useState(0.62);

  return (
    <Screen
      withTabBar={false}
      title="Design system"
      subtitle="Every AUGE building block."
      headerRight={
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12} style={[styles.back, { backgroundColor: colors.glassFill, borderColor: colors.glassBorder }]}>
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>
      }>
      <SegmentedControl<ThemePreference>
        accessibilityLabel="Theme"
        segments={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={themePreference}
        onChange={setThemePreference}
      />

      <SectionHeader title="Colour" />
      <View style={styles.swatches}>
        {swatches.map((key) => (
          <View key={key} style={styles.swatch}>
            <View style={[styles.swatchChip, { backgroundColor: colors[key], borderColor: colors.divider }]} />
            <AugeText variant="caption" color="textSecondary" numberOfLines={1}>
              {key}
            </AugeText>
          </View>
        ))}
      </View>

      <SectionHeader title="Typography" subtitle="Inter, four weights" />
      <GlassCard contentStyle={styles.stack}>
        {variants.map((v) => (
          <AugeText key={v} variant={v} numberOfLines={1}>
            {v === 'display' ? '2h 15m' : v.charAt(0).toUpperCase() + v.slice(1)}
          </AugeText>
        ))}
      </GlassCard>

      <SectionHeader title="Surfaces" />
      <View style={styles.stack}>
        <GlassCard>
          <AugeText variant="subheading">Glass card</AugeText>
          <AugeText variant="caption" color="textSecondary">Translucent fill, light border, top highlight.</AugeText>
        </GlassCard>
        <GlassCard tone="solid">
          <AugeText variant="subheading">Solid card</AugeText>
          <AugeText variant="caption" color="textSecondary">For dense content where translucency hurts legibility.</AugeText>
        </GlassCard>
        <GlassCard tone="accent">
          <AugeText variant="caption" color="onPrimary">Available today</AugeText>
          <AugeText variant="display" color="onPrimary">2h 15m</AugeText>
          <AugeText variant="caption" color="onPrimary">of 3h 30m budget</AugeText>
        </GlassCard>
      </View>

      <SectionHeader title="Buttons" />
      <View style={styles.stack}>
        <PrimaryButton label="Start Focus Session" icon={Play} onPress={() => {}} fullWidth size="lg" />
        <View style={styles.row}>
          <PrimaryButton label="Secondary" variant="secondary" onPress={() => {}} />
          <PrimaryButton label="Ghost" variant="ghost" onPress={() => {}} />
        </View>
        <View style={styles.row}>
          <PrimaryButton label="Delete" icon={Trash2} variant="danger" onPress={() => {}} />
          <PrimaryButton label="Disabled" onPress={() => {}} disabled />
          <PrimaryButton
            label="Load"
            loading={loading}
            onPress={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1200);
            }}
          />
        </View>
      </View>

      <SectionHeader title="Progress" />
      <GlassCard contentStyle={styles.stack}>
        <UsageProgress value={42} total={60} accessibilityLabel="Primary progress" />
        <UsageProgress value={50} total={60} tone="warning" accessibilityLabel="Warning progress" />
        <UsageProgress value={60} total={60} tone="error" accessibilityLabel="Exhausted progress" />
        <UsageProgress value={20} total={60} tone="success" accessibilityLabel="Success progress" />
        <View style={styles.ringWrap}>
          <ProgressRing progress={ring} size={180} accessibilityLabel="Focus progress">
            <AugeText variant="display">{formatClock((1 - ring) * 25 * 60)}</AugeText>
            <AugeText variant="caption" color="textSecondary">remaining</AugeText>
          </ProgressRing>
          <PrimaryButton label="Randomise" variant="secondary" onPress={() => setRing(Math.round(Math.random() * 100) / 100)} />
        </View>
      </GlassCard>

      <SectionHeader title="Status" subtitle="Icon + text, never colour alone" />
      <View style={styles.wrap}>
        <StatusPill label="Active" tone="success" />
        <StatusPill label="Approaching limit" tone="warning" />
        <StatusPill label="Limit reached" tone="error" />
        <StatusPill label="Paused" tone="paused" />
        <StatusPill label="Temporarily allowed" />
      </View>

      <SectionHeader title="Stats" />
      <View style={styles.row}>
        <StatCard icon={Clock} label="Monitored today" value="1h 15m" />
        <StatCard icon={ShieldCheck} label="Active limits" value="3" />
      </View>

      <SectionHeader title="App rows" />
      <GlassCard contentStyle={styles.appRow}>
        <AppIcon name="Example App" />
        <View style={styles.flex}>
          <AugeText variant="subheading">Example App</AugeText>
          <AugeText variant="caption" color="textSecondary">18m left of 1h</AugeText>
          <UsageProgress value={42} total={60} height={6} style={styles.smallGap} />
        </View>
      </GlassCard>

      <SectionHeader title="Lists" />
      <GlassCard padded={false}>
        <ListRow icon={Target} title="Navigation row" subtitle="With chevron" onPress={() => {}} divider />
        <ListRow icon={ShieldCheck} title="Switch row" switchValue onSwitchChange={() => {}} divider />
        <ListRow icon={Trash2} title="Destructive row" destructive onPress={() => {}} />
      </GlassCard>

      <SectionHeader title="Notices & empty states" />
      <View style={styles.stack}>
        <SampleDataNotice />
        <EmptyState icon={Inbox} title="No apps yet" message="Add an app to start setting daily budgets." actionLabel="Add app" onAction={() => {}} />
        <EmptyState icon={ShieldCheck} tone="error" title="Usage access needed" message="AUGE can't read app usage until you grant Usage Access." actionLabel="Open settings" onAction={() => {}} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: radii.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatch: { width: '30%', gap: spacing.xs },
  swatchChip: { height: 44, borderRadius: radii.xs + 4, borderWidth: 1 },
  stack: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ringWrap: { alignItems: 'center', gap: spacing.lg, marginTop: spacing.md },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  smallGap: { marginTop: spacing.sm },
});
