import { CheckCircle2, CircleSlash, Pause, Play, Square, Target } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AugeText,
  DurationPicker,
  EmptyState,
  GlassCard,
  InfoBanner,
  PrimaryButton,
  ProgressRing,
  Screen,
  SectionHeader,
  StatusPill,
} from '@/components';
import { useFocusStore } from '@/features/focus/focusStore';
import { elapsedSeconds, isTimerComplete, remainingFocusSeconds } from '@/features/focus/focusTimer';
import { startOfLocalDay } from '@/features/insights/insightsData';
import { useSampleStore } from '@/features/sample/sampleStore';
import { useNow } from '@/hooks/useNow';
import { spacing, useTheme } from '@/theme';
import { formatClock, formatDuration } from '@/utils/duration';

const presets = [15, 25, 30, 45, 60].map((m) => m * 60);

export default function FocusScreen() {
  const { colors } = useTheme();
  const timer = useFocusStore((s) => s.timer);
  const { start, pause, resume, finish } = useFocusStore();
  const history = useSampleStore((s) => s.focusHistory);
  const [planned, setPlanned] = useState(25 * 60);
  const now = useNow(timer.status === 'running' ? 250 : 30_000);

  // Complete automatically when the countdown reaches zero.
  useEffect(() => {
    if (timer.status === 'running' && isTimerComplete(timer, now)) finish('completed');
  }, [timer, now, finish]);

  const todayStart = startOfLocalDay(now);
  const today = history.filter((h) => h.endedAt >= todayStart);
  const focusedToday = today.reduce((a, h) => a + h.completedDurationSeconds, 0);
  const isIdle = timer.status === 'idle';
  const remaining = isIdle ? planned : remainingFocusSeconds(timer, now);
  const total = isIdle ? planned : timer.plannedSeconds;
  const progress = isIdle ? 0 : elapsedSeconds(timer, now) / total;

  return (
    <Screen title="Focus" subtitle="Protect time for what matters.">
      <GlassCard size="lg" contentStyle={styles.hero}>
        <ProgressRing progress={progress} size={240} strokeWidth={16} accessibilityLabel={`Focus timer, ${formatClock(remaining)} remaining`}>
          <AugeText variant="display" testID="focus-clock" accessibilityLiveRegion="none">
            {formatClock(remaining)}
          </AugeText>
          <AugeText variant="caption" color="textSecondary">
            {isIdle ? `${formatDuration(planned)} session` : timer.status === 'paused' ? 'Paused' : 'Focusing'}
          </AugeText>
        </ProgressRing>
        {!isIdle ? <StatusPill label={timer.status === 'paused' ? 'Paused' : 'In progress'} tone={timer.status === 'paused' ? 'paused' : 'success'} /> : null}

        {isIdle ? (
          <PrimaryButton testID="focus-start" label="Start focus" icon={Play} size="lg" fullWidth onPress={() => start(planned)} disabled={planned <= 0} />
        ) : (
          <View style={styles.controls}>
            {timer.status === 'running' ? (
              <PrimaryButton testID="focus-pause" label="Pause" icon={Pause} variant="secondary" onPress={pause} style={styles.flex} />
            ) : (
              <PrimaryButton testID="focus-resume" label="Resume" icon={Play} onPress={resume} style={styles.flex} />
            )}
            <PrimaryButton testID="focus-end" label="End" icon={Square} variant="danger" onPress={() => finish('ended_early')} style={styles.flex} />
          </View>
        )}
      </GlassCard>

      {isIdle ? (
        <>
          <SectionHeader title="Session length" />
          <GlassCard>
            <DurationPicker testIDPrefix="focus" presets={presets} valueSeconds={planned} onChange={setPlanned} />
          </GlassCard>
        </>
      ) : (
        <View style={styles.gapTop}>
          <InfoBanner icon={Target} title="Keep AUGE open for now" message="In this version a running session isn't saved if the app is closed. Saving across restarts arrives in the next phase." />
        </View>
      )}

      <SectionHeader title="Today" subtitle={today.length ? `${formatDuration(focusedToday)} focused` : undefined} />
      {today.length === 0 ? (
        <EmptyState icon={Target} title="No sessions yet today" message="Start a session above. Completed sessions show up here." />
      ) : (
        <GlassCard padded={false}>
          {today.map((h, i) => {
            const done = h.status === 'completed';
            const Icon = done ? CheckCircle2 : CircleSlash;
            return (
              <View key={h.id} style={[styles.historyRow, i < today.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }]} accessible accessibilityLabel={`${done ? 'Completed' : 'Ended early'}: ${formatDuration(h.completedDurationSeconds)} of ${formatDuration(h.plannedDurationSeconds)}`}>
                <Icon size={20} color={done ? colors.success : colors.textSecondary} />
                <View style={styles.flex}>
                  <AugeText variant="bodyStrong">{done ? 'Completed' : 'Ended early'}</AugeText>
                  <AugeText variant="caption" color="textSecondary">
                    {new Date(h.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {formatDuration(h.completedDurationSeconds)} of {formatDuration(h.plannedDurationSeconds)}
                  </AugeText>
                </View>
              </View>
            );
          })}
        </GlassCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xxl },
  controls: { flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' },
  flex: { flex: 1 },
  gapTop: { marginTop: spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
});
