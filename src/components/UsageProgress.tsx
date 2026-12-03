import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { usePreferencesStore } from '@/stores/preferencesStore';
import { radii, useTheme } from '@/theme';
import { progressFraction } from '@/utils/duration';

export type ProgressTone = 'primary' | 'success' | 'warning' | 'error';

export type UsageProgressProps = {
  /** Amount consumed (any unit — must match `total`). */
  value: number;
  total: number;
  tone?: ProgressTone;
  height?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Animated horizontal progress bar. Exposes progressbar semantics to screen readers. */
export function UsageProgress({ value, total, tone = 'primary', height = 10, accessibilityLabel, style }: UsageProgressProps) {
  const theme = useTheme();
  const reduceMotion = usePreferencesStore((s) => s.reduceMotion);
  const fraction = progressFraction(value, total);
  const animated = useSharedValue(reduceMotion ? fraction : 0);

  useEffect(() => {
    animated.value = reduceMotion ? fraction : withTiming(fraction, { duration: 600 });
  }, [fraction, reduceMotion, animated]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${animated.value * 100}%` }));

  const fillColors: readonly [string, string] =
    tone === 'primary'
      ? [theme.gradients.primary[0], theme.gradients.primary[1]]
      : [theme.colors[`${tone}Fill`], theme.colors[`${tone}Fill`]];

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      style={[styles.track, { height, backgroundColor: theme.colors.track }, style]}>
      <Animated.View style={[styles.fill, fillStyle]}>
        <LinearGradient colors={fillColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radii.pill, overflow: 'hidden', width: '100%' },
  fill: { height: '100%', borderRadius: radii.pill, overflow: 'hidden' },
});
